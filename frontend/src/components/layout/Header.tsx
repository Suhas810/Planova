import { useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { NAV_ITEMS } from './Sidebar';
import { useAuth } from '../../features/auth/AuthContext';
import { Button } from '../ui/Button';

export interface HeaderProps {
  onToggleMobileNav: () => void;
}

export function Header({ onToggleMobileNav }: HeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Determine current page title
  const currentNav = NAV_ITEMS.find((item) =>
    item.path === '/dashboard' || item.path === '/'
      ? location.pathname === '/dashboard' || location.pathname === '/' || location.pathname === '/app'
      : location.pathname.startsWith(item.path)
  );

  let title = currentNav?.label || 'Overview';
  if (location.pathname === '/events/new') {
    title = 'Create an Event';
  }

  // Determine contextual action button based on current route
  const getContextualAction = () => {
    const path = location.pathname;
    if (path === '/dashboard' || path === '/events') {
      return (
        <Button
          onClick={() => navigate('/events/new')}
          variant="primary"
          size="sm"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
        >
          Create Event
        </Button>
      );
    }
    if (path === '/planner') {
      return (
        <Button
          onClick={() => {
            const composer = document.getElementById('planner-prompt-input');
            if (composer) composer.focus();
          }}
          variant="primary"
          size="sm"
          leftIcon={<Sparkles className="w-3.5 h-3.5" />}
        >
          New Blueprint
        </Button>
      );
    }
    if (path === '/budget') {
      return (
        <Button
          onClick={() => {
            const btn = document.getElementById('open-add-expense-modal');
            if (btn) btn.click();
          }}
          variant="primary"
          size="sm"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
        >
          Add Expense
        </Button>
      );
    }
    if (path === '/timeline') {
      return (
        <Button
          onClick={() => {
            const input = document.getElementById('quick-add-task-input');
            if (input) input.focus();
          }}
          variant="primary"
          size="sm"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
        >
          Add Task
        </Button>
      );
    }
    if (path === '/vendors') {
      return (
        <Button
          onClick={() => {
            const btn = document.getElementById('open-add-vendor-guest-modal');
            if (btn) btn.click();
          }}
          variant="primary"
          size="sm"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
        >
          Add Partner
        </Button>
      );
    }
    return null;
  };

  const initials = user?.full_name
    ? user.full_name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'PL';

  return (
    <header className="h-14 bg-surface-card/90 backdrop-blur-md border-b border-surface-border px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 transition-colors">
      {/* Left: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleMobileNav}
          className="lg:hidden p-1.5 rounded-lg text-navy-600 dark:text-[#A5B0A6] hover:bg-surface-subtle focus-visible:outline-none"
          aria-label="Toggle navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <nav aria-label="Breadcrumbs" className="hidden sm:flex items-center gap-1.5 text-xs text-navy-500 dark:text-[#A5B0A6]">
            <span>Planova</span>
            <span>/</span>
            <span className="text-navy-700 dark:text-[#F3F4EF] font-medium">Workspace</span>
            <span>/</span>
          </nav>
          <h2 className="text-sm sm:text-base font-semibold text-navy-950 dark:text-[#F3F4EF] tracking-tight font-serif">
            {title}
          </h2>
        </div>
      </div>

      {/* Right: Quick Search + Contextual Action + ThemeToggle + Avatar */}
      <div className="flex items-center gap-2.5">
        {/* Quick Search Trigger */}
        <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-surface-subtle border border-surface-border text-navy-500 dark:text-[#A5B0A6] text-xs">
          <Search className="w-3.5 h-3.5" />
          <span>Quick Search</span>
          <kbd className="font-mono text-[10px] px-1 py-0.5 rounded bg-surface-card border border-surface-border">
            Ctrl+K
          </kbd>
        </div>

        {/* Contextual Action Button */}
        <div className="hidden sm:block">
          {getContextualAction()}
        </div>

        {/* Compact User Monogram Avatar */}
        <div
          onClick={() => navigate('/settings')}
          className="w-7 h-7 rounded-full bg-brand-600 dark:bg-[#202820] dark:border dark:border-[#88B394]/40 text-white dark:text-[#88B394] flex items-center justify-center text-[11px] font-bold tracking-wider cursor-pointer select-none shadow-xs hover:ring-2 hover:ring-[#88B394]/30 transition-all"
          title={user?.full_name ? `${user.full_name} (${user.email})` : 'User Profile'}
        >
          {initials}
        </div>
      </div>
    </header>
  );
}
