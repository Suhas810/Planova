import { Sun, Moon, Laptop } from 'lucide-react';
import { useTheme, Theme } from './ThemeContext';
import { cn } from '../../lib/utils';

export interface ThemeToggleProps {
  variant?: 'compact' | 'segmented';
  className?: string;
}

export function ThemeToggle({ variant = 'compact', className }: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme } = useTheme();

  if (variant === 'segmented') {
    const options: { value: Theme; label: string; icon: typeof Sun }[] = [
      { value: 'light', label: 'Light', icon: Sun },
      { value: 'dark', label: 'Dark', icon: Moon },
      { value: 'system', label: 'System', icon: Laptop },
    ];

    return (
      <div
        role="radiogroup"
        aria-label="Theme selection"
        className={cn('inline-flex p-1 rounded-xl bg-surface-subtle border border-surface-border', className)}
      >
        {options.map((opt) => {
          const Icon = opt.icon;
          const isSelected = theme === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setTheme(opt.value)}
              className={cn(
                'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150',
                isSelected
                  ? 'bg-surface-card text-brand-800 dark:text-[#7FA88A] shadow-xs font-semibold border border-surface-border'
                  : 'text-navy-700 dark:text-[#A7B2A8] hover:text-navy-950 dark:hover:text-[#F2F4EF]'
              )}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  // Compact toggle: cycles between light -> dark -> system
  const cycleTheme = () => {
    if (theme === 'light') setTheme('dark');
    else if (theme === 'dark') setTheme('system');
    else setTheme('light');
  };

  const getLabel = () => {
    if (theme === 'system') return 'Theme: System';
    return theme === 'dark' ? 'Theme: Dark' : 'Theme: Light';
  };

  return (
    <button
      type="button"
      onClick={cycleTheme}
      className={cn(
        'p-2 rounded-lg text-navy-700 dark:text-[#A7B2A8] hover:text-navy-950 dark:hover:text-[#F2F4EF] hover:bg-surface-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600',
        className
      )}
      title={getLabel()}
      aria-label={getLabel()}
    >
      {theme === 'system' ? (
        <Laptop className="w-4 h-4" />
      ) : resolvedTheme === 'dark' ? (
        <Moon className="w-4 h-4 text-[#7FA88A]" />
      ) : (
        <Sun className="w-4 h-4 text-amber-600" />
      )}
    </button>
  );
}
