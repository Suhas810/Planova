import React from 'react';
import { Button } from './Button';
import { CalendarX } from 'lucide-react';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon = <CalendarX className="w-10 h-10 text-navy-400" aria-hidden="true" />,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      role="region"
      aria-label={title}
      className={`text-center py-12 px-6 border-2 border-dashed border-surface-border rounded-card bg-surface-card/60 flex flex-col items-center justify-center max-w-lg mx-auto ${className || ''}`}
    >
      <div className="w-14 h-14 rounded-full bg-brand-50 dark:bg-brand-950/50 border border-brand-200 dark:border-brand-800 flex items-center justify-center mb-4 text-brand-700 dark:text-brand-300">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-navy-950 dark:text-navy-50 font-serif mb-1.5">{title}</h3>
      <p className="text-sm text-navy-600 dark:text-navy-400 max-w-sm mb-6 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button onClick={onAction} variant="primary" size="md">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
