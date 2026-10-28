import { useNavigate } from 'react-router-dom';
import { Home, Compass, LayoutDashboard } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../features/auth/AuthContext';

export function NotFoundPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-surface-base dark:bg-[#101411] flex flex-col items-center justify-center p-4">
      <div className="py-12 px-6 text-center max-w-md mx-auto space-y-5 bg-surface-card dark:bg-[#191F1A] border border-surface-border dark:border-[#303A32] rounded-2xl shadow-card">
        <div className="w-16 h-16 rounded-2xl bg-brand-50 dark:bg-[#24392B] border border-brand-200 dark:border-[#303A32] text-brand-700 dark:text-[#7FA88A] flex items-center justify-center mx-auto">
          <Compass className="w-8 h-8" />
        </div>
        <div>
          <h1 className="text-4xl font-extrabold text-navy-950 dark:text-[#F2F4EF] tracking-tight font-serif">404</h1>
          <h2 className="text-base font-semibold text-navy-800 dark:text-[#F2F4EF] mt-1">Page not found</h2>
          <p className="text-xs text-navy-600 dark:text-[#A7B2A8] mt-2 leading-relaxed">
            The celebration planning page you are looking for does not exist or has been relocated.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
          {isAuthenticated ? (
            <Button
              onClick={() => navigate('/dashboard')}
              variant="primary"
              size="md"
              className="w-full sm:w-auto"
              leftIcon={<LayoutDashboard className="w-4 h-4" />}
            >
              Go to Dashboard
            </Button>
          ) : (
            <Button
              onClick={() => navigate('/')}
              variant="primary"
              size="md"
              className="w-full sm:w-auto"
              leftIcon={<Home className="w-4 h-4" />}
            >
              Return Home
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
