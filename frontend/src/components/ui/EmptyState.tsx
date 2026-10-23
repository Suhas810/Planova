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
      className={`text-center py-12 px-6 border-2 border-dashed border-navy-200 rounded-card bg-white/50 flex flex-col items-center justify-center max-w-lg mx-auto ${className || ''}`}
    >
      <div className="w-14 h-14 rounded-full bg-brand-50 border border-brand-100 flex items-center justify-center mb-4 text-brand-600">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-navy-900 mb-1.5">{title}</h3>
      <p className="text-sm text-navy-500 max-w-sm mb-6 leading-relaxed">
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
