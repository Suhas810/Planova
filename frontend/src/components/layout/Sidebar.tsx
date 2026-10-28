import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  Sparkles,
  Wallet,
  Clock,
  Users2,
  Settings,
  ChevronDown,
  Plus,
  Check,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Moon,
  Sun,
  Laptop,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../features/auth/AuthContext';
import { useTheme } from '../../features/theme/ThemeContext';
import { apiClient } from '../../services/apiClient';
import { EventResponse } from '../../types/event';

export interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Overview', path: '/dashboard', icon: LayoutDashboard },
  { label: 'My Events', path: '/events', icon: CalendarDays },
  { label: 'AI Planner', path: '/planner', icon: Sparkles, badge: 'Studio' },
  { label: 'Budget', path: '/budget', icon: Wallet },
  { label: 'Timeline', path: '/timeline', icon: Clock },
  { label: 'Vendors & Guests', path: '/vendors', icon: Users2 },
  { label: 'Settings', path: '/settings', icon: Settings },
];

export interface SidebarProps {
  onNavClick?: () => void;
  className?: string;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Sidebar({
  onNavClick,
  className,
  isCollapsed = false,
  onToggleCollapse,
}: SidebarProps) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  // Workspace switcher dropdown state
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [events, setEvents] = useState<EventResponse[]>([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState('Personal Workspace');

  const workspaceRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Close menus on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (workspaceRef.current && !workspaceRef.current.contains(event.target as Node)) {
        setWorkspaceMenuOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch user events for workspace switcher
  useEffect(() => {
    apiClient.getEvents()
      .then((data) => setEvents(data))
      .catch(() => {});
  }, [location.pathname]);

  const initials = user?.full_name
    ? user.full_name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'PL';

  return (
    <aside
      className={cn(
        'bg-surface-card border-r border-surface-border flex flex-col h-full select-none transition-all duration-200 relative',
        isCollapsed ? 'w-16' : 'w-64',
        className
      )}
      aria-label="Main Navigation"
    >
      {/* 1. Header & Workspace Switcher */}
      <div className="p-3 border-b border-surface-border relative" ref={workspaceRef}>
        {!isCollapsed ? (
          <div>
            {/* Top Logo & App Title */}
            <div className="flex items-center justify-between gap-2 px-1 py-1 mb-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-brand-600 dark:bg-[#202820] dark:border dark:border-[#88B394]/40 text-white dark:text-[#88B394] flex items-center justify-center shadow-xs">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h1 className="text-sm font-bold text-navy-950 dark:text-[#F3F4EF] tracking-tight leading-none font-serif">
                    Planova AI
                  </h1>
                  <p className="text-[10px] font-medium text-navy-600 dark:text-[#A5B0A6] mt-0.5 tracking-tight">
                    Workspace
                  </p>
                </div>
              </div>

              {onToggleCollapse && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  className="p-1 rounded-md text-navy-500 dark:text-[#A5B0A6] hover:bg-surface-subtle hover:text-navy-950 dark:hover:text-[#F3F4EF] transition-colors"
                  title="Collapse sidebar"
                  aria-label="Collapse sidebar"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Workspace Switcher Selector */}
            <button
              type="button"
              onClick={() => setWorkspaceMenuOpen(!workspaceMenuOpen)}
              className="w-full flex items-center justify-between p-2 rounded-lg bg-surface-subtle border border-surface-border hover:border-[#88B394]/40 text-left transition-colors group"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-[#88B394] shrink-0" />
                <span className="text-xs font-semibold text-navy-950 dark:text-[#F3F4EF] truncate">
                  {selectedWorkspace}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-navy-500 dark:text-[#A5B0A6] group-hover:text-navy-900 dark:group-hover:text-[#F3F4EF] shrink-0 transition-transform" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 py-1">
            <div className="w-9 h-9 rounded-lg bg-brand-600 dark:bg-[#202820] dark:border dark:border-[#88B394]/40 text-white dark:text-[#88B394] flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            {onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                className="p-1 rounded-md text-navy-500 dark:text-[#A5B0A6] hover:bg-surface-subtle hover:text-navy-950 dark:hover:text-[#F3F4EF] transition-colors"
                title="Expand sidebar"
                aria-label="Expand sidebar"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Workspace Switcher Popup Menu */}
        {workspaceMenuOpen && !isCollapsed && (
          <div className="absolute left-3 right-3 top-full mt-1 bg-surface-card border border-surface-border rounded-xl shadow-xl p-2 z-50 text-xs space-y-1 animate-fade-in">
            <p className="px-2 py-1 text-[10px] font-bold text-navy-500 dark:text-[#A5B0A6] uppercase tracking-wider">
              Switch Workspace
            </p>

            <button
              type="button"
              onClick={() => {
                setSelectedWorkspace('Personal Workspace');
                setWorkspaceMenuOpen(false);
              }}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left hover:bg-surface-subtle text-navy-900 dark:text-[#F3F4EF]"
            >
              <span className="font-semibold">Personal Workspace</span>
              {selectedWorkspace === 'Personal Workspace' && (
                <Check className="w-3.5 h-3.5 text-[#88B394]" />
              )}
            </button>

            {events.slice(0, 4).map((evt) => (
              <button
                key={evt.id}
                type="button"
                onClick={() => {
                  setSelectedWorkspace(evt.title);
                  setWorkspaceMenuOpen(false);
                  navigate('/events');
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left hover:bg-surface-subtle text-navy-800 dark:text-[#A5B0A6] hover:text-navy-950 dark:hover:text-[#F3F4EF] truncate"
              >
                <span className="truncate">{evt.title}</span>
                {selectedWorkspace === evt.title && (
                  <Check className="w-3.5 h-3.5 text-[#88B394] shrink-0" />
                )}
              </button>
            ))}

            <div className="pt-1.5 border-t border-surface-border">
              <button
                type="button"
                onClick={() => {
                  setWorkspaceMenuOpen(false);
                  navigate('/events/new');
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-[#88B394] hover:bg-surface-subtle font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create New Celebration</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 2. Navigation Links */}
      <nav className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto">
        {!isCollapsed && (
          <p className="px-2.5 text-[10px] font-bold text-navy-500 dark:text-[#A5B0A6] uppercase tracking-widest mb-1.5">
            Planning Suite
          </p>
        )}
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/dashboard'}
              onClick={onNavClick}
              title={isCollapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  'flex items-center rounded-lg text-xs font-semibold transition-colors duration-150 group relative',
                  isCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5',
                  isActive
                    ? 'bg-brand-50 dark:bg-[#202820] text-brand-900 dark:text-[#F3F4EF] border-l-2 border-[#88B394]'
                    : 'text-navy-700 dark:text-[#A5B0A6] hover:text-navy-950 dark:hover:text-[#F3F4EF] hover:bg-surface-subtle'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-2.5">
                    <Icon
                      className={cn(
                        'w-4 h-4 transition-colors shrink-0',
                        isActive
                          ? 'text-brand-700 dark:text-[#88B394]'
                          : 'text-navy-500 dark:text-[#A5B0A6] group-hover:text-navy-950 dark:group-hover:text-[#F3F4EF]'
                      )}
                    />
                    {!isCollapsed && <span>{item.label}</span>}
                  </div>
                  {!isCollapsed && item.badge && (
                    <span
                      className={cn(
                        'text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider',
                        isActive
                          ? 'bg-[#191F1A] border border-[#88B394]/30 text-[#88B394]'
                          : 'bg-surface-subtle text-navy-600 dark:text-[#A5B0A6]'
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

      {/* 3. Bottom Compact User Profile & Menu */}
      <div className="p-2.5 border-t border-surface-border relative" ref={userMenuRef}>
        <button
          type="button"
          onClick={() => setUserMenuOpen(!userMenuOpen)}
          className={cn(
            'w-full flex items-center rounded-lg p-2 hover:bg-surface-subtle transition-colors group text-left',
            isCollapsed ? 'justify-center' : 'justify-between'
          )}
          aria-expanded={userMenuOpen}
          aria-label="User account menu"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-8 h-8 rounded-full bg-brand-600 dark:bg-[#202820] dark:border dark:border-[#88B394]/40 text-white dark:text-[#88B394] flex items-center justify-center text-xs font-bold tracking-wider shrink-0 select-none shadow-xs"
              aria-hidden="true"
            >
              {initials}
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-navy-950 dark:text-[#F3F4EF] leading-tight truncate">
                  {user?.full_name || 'Event Planner'}
                </p>
                <p className="text-[11px] text-navy-600 dark:text-[#A5B0A6] leading-none mt-0.5 truncate">
                  {user?.email || 'user@planova.ai'}
                </p>
              </div>
            )}
          </div>
          {!isCollapsed && (
            <ChevronDown className="w-3.5 h-3.5 text-navy-500 dark:text-[#A5B0A6] group-hover:text-navy-950 dark:group-hover:text-[#F3F4EF] shrink-0" />
          )}
        </button>

        {/* User Account Popover */}
        {userMenuOpen && (
          <div
            className={cn(
              'absolute bottom-full mb-2 bg-surface-card border border-surface-border rounded-xl shadow-xl p-2 z-50 text-xs space-y-1 animate-fade-in',
              isCollapsed ? 'left-2 w-56' : 'left-2 right-2'
            )}
          >
            <div className="px-2 py-1.5 border-b border-surface-border">
              <p className="font-semibold text-navy-950 dark:text-[#F3F4EF] truncate">
                {user?.full_name || 'Event Planner'}
              </p>
              <p className="text-[11px] text-navy-500 dark:text-[#A5B0A6] truncate">
                {user?.email || 'user@planova.ai'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setUserMenuOpen(false);
                navigate('/settings');
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left hover:bg-surface-subtle text-navy-900 dark:text-[#F3F4EF]"
            >
              <Settings className="w-3.5 h-3.5 text-[#88B394]" />
              <span>Workspace Settings</span>
            </button>

            {/* Quick Theme Switch inside menu */}
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-navy-900 dark:text-[#F3F4EF]">
              <span className="text-[11px]">Theme</span>
              <div className="flex items-center gap-1 bg-surface-subtle p-0.5 rounded-md border border-surface-border">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={cn(
                    'p-1 rounded',
                    theme === 'light' ? 'bg-surface-card text-[#88B394]' : 'text-navy-400'
                  )}
                  title="Light mode"
                >
                  <Sun className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={cn(
                    'p-1 rounded',
                    theme === 'dark' ? 'bg-surface-card text-[#88B394]' : 'text-navy-400'
                  )}
                  title="Dark mode"
                >
                  <Moon className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('system')}
                  className={cn(
                    'p-1 rounded',
                    theme === 'system' ? 'bg-surface-card text-[#88B394]' : 'text-navy-400'
                  )}
                  title="System preference"
                >
                  <Laptop className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="pt-1 border-t border-surface-border">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(false);
                  logout();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-[#E47F79] hover:bg-rose-950/20 font-semibold"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
