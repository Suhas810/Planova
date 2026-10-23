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
          <Loader2 className="w-8 h-8 text-brand-700 animate-spin" aria-hidden="true" />
          <p className="text-xs font-medium text-navy-600 tracking-wide">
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

export function PublicOnlyRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-base flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-brand-700 animate-spin" aria-hidden="true" />
      </div>
    );
  }

  if (isAuthenticated) {
    const fromPath = (location.state as { from?: Location })?.from?.pathname || '/';
    return <Navigate to={fromPath} replace />;
  }

  return <Outlet />;
}
