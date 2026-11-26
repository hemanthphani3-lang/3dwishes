import { useId, type InputHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export function Input({
  label,
  helperText,
  error,
  id,
  className = '',
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-charcoal-800"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : helperText ? helperId : undefined}
        className={[
          'w-full h-10 px-3.5 rounded-md bg-ivory-50 text-charcoal-900 placeholder:text-charcoal-400',
          'border transition-colors duration-150 text-sm',
          'focus:outline-none focus:ring-2 focus:ring-accent-bronze/30',
          error
            ? 'border-status-error focus:border-status-error'
            : 'border-ivory-400 focus:border-accent-bronze',
          'disabled:bg-ivory-200 disabled:text-charcoal-500 disabled:cursor-not-allowed',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      />
      {error ? (
        <p id={errorId} role="alert" className="text-xs text-status-error">
          {error}
        </p>
      ) : helperText ? (
        <p id={helperId} className="text-xs text-charcoal-500">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
