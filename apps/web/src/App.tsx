import { useEffect, useState } from 'react';
import {
  checkSupabaseConnection,
  type SupabaseConnectionStatus,
} from './lib/supabase';

export function App() {
  const [dbStatus, setDbStatus] = useState<SupabaseConnectionStatus | null>(null);

  useEffect(() => {
    let active = true;
    void checkSupabaseConnection().then((status) => {
      if (active) {
        setDbStatus(status);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const badgeLabel = !dbStatus
    ? 'Supabase: Checking...'
    : !dbStatus.configured
      ? 'Supabase: Not Configured'
      : dbStatus.connected
        ? `Supabase: Connected (${dbStatus.authVersion ?? 'online'})`
        : `Supabase: Unreachable (${dbStatus.error ?? 'error'})`;

  return (
    <div className="min-h-screen bg-ivory-100 flex flex-col justify-between p-8">
      <header className="max-w-5xl mx-auto w-full flex items-center justify-between border-b border-ivory-300 pb-6">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-charcoal-900">
            Memory Museum
          </h1>
          <p className="text-sm text-charcoal-500 mt-1">
            Interactive 3D Personal Experience Platform
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-ivory-200 text-charcoal-800 border border-ivory-300">
            {badgeLabel}
          </span>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-ivory-200 text-charcoal-800 border border-ivory-300">
            M0 Technical Baseline
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto w-full my-auto py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-ivory-50 border border-ivory-300 rounded-lg p-6 shadow-soft">
            <h2 className="font-serif text-xl font-semibold text-charcoal-900 mb-2">
              Persistent Memory
            </h2>
            <p className="text-sm text-charcoal-600 leading-relaxed">
              Curate photographs, personal audio reflections, and text plaques in immutable spatial environments.
            </p>
          </div>

          <div className="bg-ivory-50 border border-ivory-300 rounded-lg p-6 shadow-soft">
            <h2 className="font-serif text-xl font-semibold text-charcoal-900 mb-2">
              Spatial Proximity
            </h2>
            <p className="text-sm text-charcoal-600 leading-relaxed">
              Explore together in real time with Colyseus multiplayer movement and LiveKit proximity voice.
            </p>
          </div>

          <div className="bg-ivory-50 border border-ivory-300 rounded-lg p-6 shadow-soft">
            <h2 className="font-serif text-xl font-semibold text-charcoal-900 mb-2">
              Secure Invitations
            </h2>
            <p className="text-sm text-charcoal-600 leading-relaxed">
              Private, cryptographically salted invitation codes and shareable links for family and friends.
            </p>
          </div>
        </div>
      </main>

      <footer className="max-w-5xl mx-auto w-full text-center text-xs text-charcoal-400 border-t border-ivory-300 pt-6">
        Platform Architecture Specification v1.0 • Built with Bun, React Three Fiber & Colyseus
      </footer>
    </div>
  );
}

export default App;
