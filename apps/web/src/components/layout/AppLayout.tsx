import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Box, Compass, LayoutDashboard, Layers, User, LogOut, Menu, X } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { Button } from '../ui';

const navLinks = [
  { to: '/dashboard', label: 'My Experiences', icon: LayoutDashboard },
  { to: '/templates', label: 'Templates', icon: Layers },
  { to: '/engine-sandbox', label: '3D Sandbox', icon: Box },
  { to: '/profile', label: 'Profile & Avatar', icon: User },
];

export function AppLayout({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { profile, user, signOut } = useAuthStore();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const displayName = profile?.displayName || user?.email || 'Curator';
  const avatarBg = profile?.avatarConfig?.clothingColor || '#46372A';

  return (
    <div className="min-h-screen bg-ivory-100 text-charcoal-900 flex flex-col">
      <header className="border-b border-ivory-300 bg-ivory-50 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Link to="/dashboard" className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-charcoal-900 text-ivory-50 flex items-center justify-center shadow-soft">
                <Compass className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="font-serif text-lg font-bold tracking-tight text-charcoal-900">
                Memory Museum
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
              {navLinks.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    [
                      'inline-flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-ivory-200 text-charcoal-900'
                        : 'text-charcoal-600 hover:text-charcoal-900 hover:bg-ivory-200/60',
                    ].join(' ')
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <Link
              to="/profile"
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-ivory-200/80 border border-ivory-300 hover:bg-ivory-200 transition-colors"
            >
              <span
                className="h-5 w-5 rounded-full border border-white/60 shrink-0"
                style={{ backgroundColor: avatarBg }}
                aria-hidden="true"
              />
              <span className="text-xs font-medium text-charcoal-800 max-w-[140px] truncate">
                {displayName}
              </span>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              leftIcon={<LogOut className="h-4 w-4" />}
            >
              Sign Out
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-md text-charcoal-700 hover:bg-ivory-200"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-ivory-300 bg-ivory-50 px-4 py-4 space-y-2">
            <div className="flex items-center gap-2.5 px-3 py-2 bg-ivory-200/70 rounded-lg mb-3">
              <span
                className="h-6 w-6 rounded-full border border-white/60 shrink-0"
                style={{ backgroundColor: avatarBg }}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-sm font-medium text-charcoal-900 truncate">{displayName}</p>
                <p className="text-xs text-charcoal-500 truncate">{user?.email}</p>
              </div>
            </div>

            {navLinks.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium',
                    isActive
                      ? 'bg-ivory-200 text-charcoal-900'
                      : 'text-charcoal-700 hover:bg-ivory-200/60',
                  ].join(' ')
                }
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}

            <div className="pt-2 border-t border-ivory-200">
              <Button
                variant="secondary"
                size="sm"
                fullWidth
                onClick={handleSignOut}
                leftIcon={<LogOut className="h-4 w-4" />}
              >
                Sign Out
              </Button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">{children}</main>
    </div>
  );
}
