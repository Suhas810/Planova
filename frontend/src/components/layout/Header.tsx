import { useLocation } from 'react-router-dom';
import { Menu, LogOut, User as UserIcon } from 'lucide-react';
import { NAV_ITEMS } from './Sidebar';
import { useAuth } from '../../features/auth/AuthContext';

export interface HeaderProps {
  onToggleMobileNav: () => void;
}

export function Header({ onToggleMobileNav }: HeaderProps) {
  const location = useLocation();
  const { user, logout } = useAuth();

  // Determine current page title
  const currentNav = NAV_ITEMS.find((item) =>
    item.path === '/'
      ? location.pathname === '/'
      : location.pathname.startsWith(item.path)
  );

  let title = currentNav?.label || 'Overview';
  if (location.pathname === '/events/new') {
    title = 'Create an Event';
  }

  // Generate initials for avatar
  const initials = user?.full_name
    ? user.full_name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'PL';

  return (
    <header className="h-16 bg-surface-card border-b border-surface-border px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
      {/* Left: Mobile Menu Toggle & Title / Breadcrumb */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleMobileNav}
          className="lg:hidden p-2 rounded-lg text-navy-600 hover:text-navy-900 hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
          aria-label="Toggle navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <nav aria-label="Breadcrumbs" className="hidden sm:flex items-center gap-1.5 text-xs text-navy-400">
            <span>Planova</span>
            <span>/</span>
          </nav>
          <h2 className="text-base sm:text-lg font-semibold text-navy-950 tracking-tight font-serif">
            {title}
          </h2>
        </div>
      </div>

      {/* Right: Authenticated User Profile & Sign Out Action */}
      <div className="flex items-center gap-3">
        {user ? (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5 pl-2 py-1">
              <div
                className="w-8 h-8 rounded-full bg-brand-800 text-brand-100 flex items-center justify-center text-xs font-semibold tracking-wider select-none"
                aria-hidden="true"
              >
                {initials}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-navy-950 leading-tight">
                  {user.full_name}
                </p>
                <p className="text-[11px] text-navy-500 font-normal leading-none mt-0.5 max-w-[160px] truncate">
                  {user.email}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="p-1.5 text-navy-400 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              title="Sign out of Planova"
              aria-label="Sign out of Planova"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-navy-400" />
            <span className="text-xs text-navy-500">Guest</span>
          </div>
        )}
      </div>
    </header>
  );
}
