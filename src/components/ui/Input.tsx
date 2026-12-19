import { useId } from 'react';
import { inputClass, labelClass } from './classes';

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string };

export function Input({ label, error, className = '', id, ...props }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const errorId = `${inputId}-error`;
  return (
    <div className="w-full">
      {label && <label htmlFor={inputId} className={`${labelClass} mb-1.5`}>{label}</label>}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`${inputClass} ${error ? 'border-bad focus:border-bad' : ''} ${className}`.trim()}
        {...props}
      />
      {error && <p id={errorId} className="mt-1 text-sm text-bad">{error}</p>}
    </div>
  );
}
