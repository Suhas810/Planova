import { forwardRef, SelectHTMLAttributes, useId } from 'react';
import { cn } from '../../lib/utils';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className,
      label,
      error,
      helperText,
      options,
      placeholder,
      id: customId,
      disabled,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = customId || generatedId;
    const errorId = `${selectId}-error`;
    const helperId = `${selectId}-helper`;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-xs font-semibold text-navy-800 dark:text-[#A7B2A8] uppercase tracking-wider mb-1.5"
          >
            {label}
            {props.required && <span className="text-rose-600 dark:text-rose-400 ml-0.5">*</span>}
          </label>
        )}
        <div className="relative">
          <select
            id={selectId}
            ref={ref}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-describedby={
              error ? errorId : helperText ? helperId : undefined
            }
            className={cn(
              'w-full h-10 pl-3.5 pr-10 py-2 text-sm bg-surface-card border rounded-lg appearance-none transition-all duration-150',
              'text-navy-900 dark:text-[#F2F4EF] font-normal',
              'border-input-border dark:border-surface-border',
              'hover:border-brand-600 dark:hover:border-[#7FA88A]/60',
              'focus:outline-none focus:ring-2 focus:ring-brand-600/25 focus:border-brand-600 dark:focus:ring-[#7FA88A]/30 dark:focus:border-[#7FA88A]',
              'disabled:bg-surface-subtle disabled:text-navy-400 dark:disabled:text-[#828E83] disabled:cursor-not-allowed disabled:opacity-75',
              error && 'border-rose-500 bg-rose-50/40 dark:bg-[#271415] dark:border-rose-800 text-rose-950 dark:text-rose-200 focus:ring-rose-500/25 focus:border-rose-500',
              className
            )}
            {...props}
          >
            {placeholder && (
              <option value="" disabled className="text-navy-500 dark:text-[#828E83] bg-surface-card dark:bg-[#191F1A]">
                {placeholder}
              </option>
            )}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-surface-card dark:bg-[#191F1A] text-navy-900 dark:text-[#F2F4EF]">
                {opt.label}
              </option>
            ))}
          </select>
          <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-navy-500 dark:text-[#828E83]">
            <ChevronDown className="w-4 h-4" />
          </div>
        </div>
        {error ? (
          <p id={errorId} className="mt-1.5 text-xs text-rose-700 dark:text-rose-400 font-medium">
            {error}
          </p>
        ) : helperText ? (
          <p id={helperId} className="mt-1.5 text-xs text-navy-600 dark:text-[#828E83]">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

Select.displayName = 'Select';
