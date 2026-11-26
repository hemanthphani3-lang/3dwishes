import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { getButtonClassName } from '../ui';

export function PublicLayout({ children }: { children: ReactNode }) {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="min-h-screen bg-ivory-100 text-charcoal-900 flex flex-col">
      <header className="border-b border-ivory-300 bg-ivory-50/90 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="h-9 w-9 rounded-lg bg-charcoal-900 text-ivory-50 flex items-center justify-center shadow-soft">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="font-serif text-lg font-bold tracking-tight text-charcoal-900 block leading-none">
                Memory Museum
              </span>
              <span className="text-[11px] text-charcoal-500 tracking-wide uppercase">
                Spatial Experience Platform
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3" aria-label="Public navigation">
            {user ? (
              <Link to="/dashboard" className={getButtonClassName({ size: 'sm' })}>
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className={getButtonClassName({ variant: 'ghost', size: 'sm' })}
                >
                  Sign In
                </Link>
                <Link to="/register" className={getButtonClassName({ size: 'sm' })}>
                  Create Account
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1 flex flex-col">{children}</main>

      <footer className="border-t border-ivory-300 bg-ivory-50/60 py-6 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-charcoal-500">
          <p>Interactive 3D Personal Experience Platform — Memory Museum Flagship</p>
          <p>Private, Persistent &amp; Invitation-Only</p>
        </div>
      </footer>
    </div>
  );
}
