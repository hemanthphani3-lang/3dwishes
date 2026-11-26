import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Lock, Sparkles, Users } from 'lucide-react';
import { PublicLayout } from '../components/layout/PublicLayout';
import { Badge, Card, CardContent, getButtonClassName } from '../components/ui';
import { checkSupabaseConnection, type SupabaseConnectionStatus } from '../lib/supabase';
import { useAuthStore } from '../stores/useAuthStore';

export function LandingPage() {
  const user = useAuthStore((s) => s.user);
  const [dbStatus, setDbStatus] = useState<SupabaseConnectionStatus | null>(null);

  useEffect(() => {
    let mounted = true;
    void checkSupabaseConnection().then((status) => {
      if (mounted) setDbStatus(status);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <PublicLayout>
      <section className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-14 sm:py-20">
        <div className="max-w-3xl space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Flagship Template: Memory Museum</Badge>
            {dbStatus && (
              <Badge variant={dbStatus.connected ? 'published' : 'draft'}>
                {dbStatus.connected
                  ? 'Platform Services Connected'
                  : dbStatus.configured
                    ? 'Platform Offline'
                    : 'Local Preview'}
              </Badge>
            )}
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight text-charcoal-900 leading-[1.14]">
            Transform cherished memories into shared, spatial 3D sanctuaries.
          </h1>

          <p className="text-base sm:text-lg text-charcoal-600 leading-relaxed max-w-2xl">
            Curate photographs, voice reflections, and personal stories inside an architectural
            Memory Museum. Invite loved ones with private codes to explore together in real time.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to={user ? '/dashboard' : '/register'}
              className={getButtonClassName({ size: 'lg' })}
            >
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{user ? 'Go to My Experiences' : 'Create Your Account'}</span>
            </Link>
            {!user && (
              <Link
                to="/login"
                className={getButtonClassName({ variant: 'secondary', size: 'lg' })}
              >
                Sign In to Explore
              </Link>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16">
          <Card>
            <CardContent className="p-6 space-y-3">
              <div className="h-10 w-10 rounded-lg bg-ivory-200 border border-ivory-300 flex items-center justify-center text-accent-bronze">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="font-serif text-xl font-semibold text-charcoal-900">
                Curated Architecture
              </h2>
              <p className="text-sm text-charcoal-600 leading-relaxed">
                Start from warm ivory gallery templates designed for calm, focused storytelling
                without needing technical 3D modeling skills.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 space-y-3">
              <div className="h-10 w-10 rounded-lg bg-ivory-200 border border-ivory-300 flex items-center justify-center text-accent-bronze">
                <Users className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="font-serif text-xl font-semibold text-charcoal-900">
                Shared Presence
              </h2>
              <p className="text-sm text-charcoal-600 leading-relaxed">
                Walk alongside family and friends using customizable preset avatars, live text chat,
                and spatial proximity voice.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 space-y-3">
              <div className="h-10 w-10 rounded-lg bg-ivory-200 border border-ivory-300 flex items-center justify-center text-accent-bronze">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="font-serif text-xl font-semibold text-charcoal-900">
                Private by Design
              </h2>
              <p className="text-sm text-charcoal-600 leading-relaxed">
                No public feeds or marketplaces. Access is strictly controlled through authenticated
                accounts and revocable invitation codes.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>
    </PublicLayout>
  );
}
