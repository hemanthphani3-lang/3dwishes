import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AvatarConfig } from '@experience-platform/shared-types';
import { DEFAULT_AVATAR_CONFIG } from '@experience-platform/validation';
import { AppLayout } from '../components/layout/AppLayout';
import { AvatarPresetEditor } from '../components/profile/AvatarPresetEditor';
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '../components/ui';
import { upsertUserProfile } from '../services/profileService';
import { useAuthStore } from '../stores/useAuthStore';

export function ProfileOnboardingPage() {
  const { user, profile, setProfile } = useAuthStore();
  const navigate = useNavigate();

  const initialName =
    profile?.displayName ||
    (user?.user_metadata?.display_name as string | undefined) ||
    '';

  const [displayName, setDisplayName] = useState(initialName);
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(
    profile?.avatarConfig ?? DEFAULT_AVATAR_CONFIG
  );
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setError(null);
    setIsSaving(true);

    try {
      const saved = await upsertUserProfile(user.id, {
        displayName,
        avatarConfig,
      });
      setProfile(saved);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-bold text-charcoal-900">
            Complete Your Profile
          </h1>
          <p className="text-sm text-charcoal-600 mt-1">
            Set your display name and choose a preset avatar before entering experiences.
          </p>
        </div>

        <Card elevated>
          <CardHeader>
            <CardTitle>Identity &amp; Avatar</CardTitle>
            <CardDescription>
              Your display name and avatar represent you when visiting or hosting 3D spaces.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && <Alert variant="error">{error}</Alert>}

              <div className="max-w-md">
                <Input
                  label="Display name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  helperText="Between 2 and 30 characters."
                  placeholder="Enter your name"
                  required
                />
              </div>

              <AvatarPresetEditor value={avatarConfig} onChange={setAvatarConfig} />

              <div className="flex justify-end pt-4 border-t border-ivory-200">
                <Button type="submit" size="lg" isLoading={isSaving}>
                  Save Profile &amp; Continue
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
