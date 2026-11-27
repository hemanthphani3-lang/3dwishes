import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/useAuthStore';
import { Spinner } from '../ui';

export interface ProtectedRouteProps {
  children: ReactNode;
  requireCompletedProfile?: boolean;
}

export function ProtectedRoute({
  children,
  requireCompletedProfile = true,
}: ProtectedRouteProps) {
  const { user, profile, isInitialized, isLoading } = useAuthStore();
  const location = useLocation();

  if (!isInitialized || isLoading) {
    return (
      <div className="min-h-screen bg-ivory-100 flex items-center justify-center">
        <Spinner label="Verifying your session..." />
      </div>
    );
  }

  // Allow demo and preview studio routes and engine sandbox without forced login
  if (
    location.pathname.startsWith('/studio/demo') ||
    location.pathname.startsWith('/studio/preview') ||
    location.pathname.startsWith('/creator/demo') ||
    location.pathname.startsWith('/creator/preview') ||
    location.pathname === '/engine-sandbox'
  ) {
    return <>{children}</>;
  }

  if (!user) {
    const returnTo = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?returnTo=${returnTo}`} replace />;
  }

  if (requireCompletedProfile && !profile && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}
