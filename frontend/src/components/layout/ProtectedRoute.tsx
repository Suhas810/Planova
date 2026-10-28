import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { Loader2 } from 'lucide-react';

export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-base flex flex-col items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-brand-700 dark:text-brand-400 animate-spin" aria-hidden="true" />
          <p className="text-xs font-medium text-navy-600 dark:text-navy-400 tracking-wide">
            Verifying secure session...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}

const AUTH_ROUTES = ['/login', '/signup', '/register', '/forgot-password', '/'];

function getSafeRedirectTarget(locationState: unknown): string {
  if (!locationState || typeof locationState !== 'object') {
    return '/dashboard';
  }
  const state = locationState as { from?: { pathname?: string; search?: string; hash?: string } | string };
  if (!state.from) {
    return '/dashboard';
  }
  let target = '/dashboard';
  if (typeof state.from === 'string') {
    target = state.from;
  } else if (typeof state.from === 'object' && state.from.pathname) {
    target = `${state.from.pathname}${state.from.search || ''}${state.from.hash || ''}`;
  }
  if (!target || AUTH_ROUTES.includes(target)) {
    return '/dashboard';
  }
  return target;
}

export function PublicOnlyRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-base flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-brand-700 dark:text-brand-400 animate-spin" aria-hidden="true" />
      </div>
    );
  }

  if (isAuthenticated) {
    const target = getSafeRedirectTarget(location.state);
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
