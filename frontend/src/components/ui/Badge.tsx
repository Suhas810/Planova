import React from 'react';
import { cn } from '../../lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'brand' | 'success' | 'warning' | 'neutral';
  size?: 'sm' | 'md';
}

export function Badge({
  className,
  variant = 'default',
  size = 'md',
  children,
  ...props
}: BadgeProps) {
  const variants = {
    default: 'bg-navy-100 text-navy-800 border-navy-200 dark:bg-[#202821] dark:text-[#F2F4EF] dark:border-[#303A32]',
    brand: 'bg-brand-50 text-brand-700 border-brand-200 dark:bg-[#24392B] dark:text-[#7FA88A] dark:border-[#7FA88A]/30',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-[#1E3325] dark:text-[#7FA88A] dark:border-[#7FA88A]/40',
    warning: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-[#332A1D] dark:text-[#D6B887] dark:border-[#D6B887]/30',
    neutral: 'bg-surface-subtle text-navy-700 border-surface-border dark:bg-[#202821] dark:text-[#A7B2A8] dark:border-[#303A32]',
  };

  const sizes = {
    sm: 'text-[11px] px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center font-medium rounded-full border',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
