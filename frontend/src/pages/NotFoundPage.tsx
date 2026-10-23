import { useNavigate } from 'react-router-dom';
import { Home, Compass } from 'lucide-react';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="py-20 text-center max-w-md mx-auto space-y-5">
      <div className="w-16 h-16 rounded-2xl bg-brand-50 border border-brand-200 text-brand-600 flex items-center justify-center mx-auto">
        <Compass className="w-8 h-8" />
      </div>
      <div>
        <h1 className="text-3xl font-extrabold text-navy-950 tracking-tight">404</h1>
        <h2 className="text-base font-semibold text-navy-800 mt-1">Page not found</h2>
        <p className="text-xs text-navy-500 mt-2 leading-relaxed">
          The celebration planning page you are looking for does not exist or has moved.
        </p>
      </div>

      <div className="pt-2">
        <Button
          onClick={() => navigate('/')}
          variant="primary"
          leftIcon={<Home className="w-4 h-4" />}
        >
          Return to Overview
        </Button>
      </div>
    </div>
  );
}
