import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import type { Profile } from '@experience-platform/shared-types';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import { fetchUserProfile } from '../services/profileService';

export interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  initialize: () => () => void;
  refreshProfile: () => Promise<void>;
  setProfile: (profile: Profile | null) => void;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  profile: null,
  isInitialized: false,
  isLoading: true,
  error: null,

  initialize: () => {
    if (!isSupabaseConfigured()) {
      set({
        session: null,
        user: null,
        profile: null,
        isInitialized: true,
        isLoading: false,
        error: 'Supabase configuration is missing.',
      });
      return () => {};
    }

    const supabase = getSupabaseClient();
    let mounted = true;

    const loadSessionAndProfile = async (session: Session | null) => {
      if (!mounted) return;
      if (!session?.user) {
        set({
          session: null,
          user: null,
          profile: null,
          isInitialized: true,
          isLoading: false,
          error: null,
        });
        return;
      }

      set({
        session,
        user: session.user,
        isLoading: true,
        error: null,
      });

      try {
        const profile = await fetchUserProfile(session.user.id);
        if (mounted) {
          set({
            profile,
            isInitialized: true,
            isLoading: false,
          });
        }
      } catch (err) {
        if (mounted) {
          set({
            profile: null,
            isInitialized: true,
            isLoading: false,
            error: err instanceof Error ? err.message : 'Failed to load profile',
          });
        }
      }
    };

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) {
        set({
          isInitialized: true,
          isLoading: false,
          error: error.message,
        });
        return;
      }
      void loadSessionAndProfile(data.session);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, nextSession) => {
      const currentState = get();
      if (
        currentState.isInitialized &&
        nextSession?.user?.id &&
        currentState.user?.id === nextSession.user.id &&
        (event === 'TOKEN_REFRESHED' || currentState.profile)
      ) {
        set({
          session: nextSession,
          user: nextSession.user,
        });
        return;
      }
      void loadSessionAndProfile(nextSession);
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  },

  refreshProfile: async () => {
    const user = get().user;
    if (!user) return;
    const profile = await fetchUserProfile(user.id);
    set({ profile });
  },

  setProfile: (profile) => {
    set({ profile });
  },

  signOut: async () => {
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient();
      await supabase.auth.signOut();
    }
    set({
      session: null,
      user: null,
      profile: null,
      error: null,
    });
  },
}));
