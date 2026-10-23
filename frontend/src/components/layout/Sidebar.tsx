import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  Sparkles,
  Wallet,
  Clock,
  Users2,
  Settings,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../features/auth/AuthContext';

export interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Overview', path: '/', icon: LayoutDashboard },
  { label: 'Celebrations', path: '/events', icon: CalendarDays },
  { label: 'AI Planner', path: '/planner', icon: Sparkles, badge: 'Studio' },
  { label: 'Budget & Expenses', path: '/budget', icon: Wallet },
  { label: 'Timeline & Tasks', path: '/timeline', icon: Clock },
  { label: 'Vendors', path: '/vendors', icon: Users2 },
  { label: 'Settings', path: '/settings', icon: Settings },
];

export interface SidebarProps {
  onNavClick?: () => void;
  className?: string;
}

export function Sidebar({ onNavClick, className }: SidebarProps) {
  const { user } = useAuth();

  return (
    <aside
      className={cn(
        'w-64 bg-surface-card border-r border-surface-border flex flex-col h-full select-none',
        className
      )}
      aria-label="Main Navigation"
    >
      {/* Brand Header */}
      <div className="p-6 border-b border-surface-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-800 text-white flex items-center justify-center shadow-sm">
            <Sparkles className="w-5 h-5 text-brand-200" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-navy-950 tracking-tight leading-none font-serif">
              Planova
            </h1>
            <p className="text-[11px] font-medium text-navy-500 mt-1 tracking-tight">
              Celebration Intelligence
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 text-[10px] font-bold text-navy-400 uppercase tracking-widest mb-2">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={onNavClick}
              className={({ isActive }) =>
                cn(
                  'flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 group',
                  isActive
                    ? 'bg-brand-50 text-brand-900 font-semibold border-l-2 border-brand-800'
                    : 'text-navy-600 hover:text-navy-950 hover:bg-surface-subtle'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3">
                    <Icon
                      className={cn(
                        'w-4 h-4 transition-colors',
                        isActive
                          ? 'text-brand-800'
                          : 'text-navy-400 group-hover:text-navy-700'
                      )}
                    />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={cn(
                        'text-[10px] font-semibold px-2 py-0.5 rounded uppercase tracking-wider',
                        isActive
                          ? 'bg-brand-200/80 text-brand-900'
                          : 'bg-surface-subtle text-navy-600'
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Sidebar Footer info */}
      <div className="p-4 border-t border-surface-border bg-surface-subtle/50">
        <div className="p-3 bg-white rounded-lg border border-surface-border">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-semibold text-navy-800 uppercase tracking-wider">
              Active Account
            </span>
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-600" />
          </div>
          <p className="text-xs text-navy-600 font-medium truncate">
            {user?.email || 'Authenticated'}
          </p>
        </div>
      </div>
    </aside>
  );
}
