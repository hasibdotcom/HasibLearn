import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps {
  value: string;
  onValueChange: (nextValue: string) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  className?: string;
  leftIcon?: React.ReactNode;
  eyeButtonClassName?: string;
  eyeIconClassName?: string;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
  required?: boolean;
  minLength?: number;
  name?: string;
  id?: string;
  showAriaLabel?: string;
  hideAriaLabel?: string;
  onFocus?: React.FocusEventHandler<HTMLInputElement>;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
}

export const PasswordInput: React.FC<PasswordInputProps> = ({
  value,
  onValueChange,
  inputRef: externalRef,
  className = '',
  leftIcon,
  eyeButtonClassName = 'absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors cursor-pointer',
  eyeIconClassName = 'w-4 h-4',
  placeholder = 'Enter your password',
  autoComplete = 'off',
  disabled = false,
  required = false,
  minLength,
  name,
  id,
  showAriaLabel = 'Show password',
  hideAriaLabel = 'Hide password',
  onFocus,
  onBlur,
}) => {
  const internalRef = useRef<HTMLInputElement>(null);
  const resolvedRef = externalRef || internalRef;
  const onValueChangeRef = useRef(onValueChange);
  onValueChangeRef.current = onValueChange;

  const [showPassword, setShowPassword] = useState(false);
  const preservedValueRef = useRef<string | null>(null);
  const preservedSelectionRef = useRef<{ start: number | null; end: number | null } | null>(null);

  const supportsTextSecurity = useMemo(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    try {
      if (
        typeof CSS !== 'undefined' &&
        typeof CSS.supports === 'function' &&
        CSS.supports('-webkit-text-security', 'disc')
      ) {
        return true;
      }
      const style = document.documentElement?.style as CSSStyleDeclaration & {
        webkitTextSecurity?: string;
      };
      return Boolean(style && 'webkitTextSecurity' in style);
    } catch {
      return false;
    }
  }, []);

  useLayoutEffect(() => {
    const el = resolvedRef.current;
    if (!el || preservedValueRef.current === null) return;

    const targetValue = preservedValueRef.current;
    const selection = preservedSelectionRef.current;
    preservedValueRef.current = null;
    preservedSelectionRef.current = null;

    if (el.value !== targetValue) {
      el.value = targetValue;
      onValueChangeRef.current(targetValue);
    }

    if (document.activeElement === el && selection) {
      try {
        const start = selection.start ?? targetValue.length;
        const end = selection.end ?? targetValue.length;
        el.setSelectionRange(start, end);
      } catch {
        // Ignore selection errors on unsupported input types
      }
    }
  }, [showPassword, resolvedRef]);

  const handleToggleVisibility = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (disabled) return;

    const el = resolvedRef.current;
    const domValue = el?.value;
    const safeValue =
      typeof domValue === 'string' && domValue.length > 0 ? domValue : value;

    preservedValueRef.current = safeValue;
    if (el) {
      try {
        preservedSelectionRef.current = {
          start: el.selectionStart,
          end: el.selectionEnd,
        };
      } catch {
        preservedSelectionRef.current = null;
      }
    }

    if (typeof domValue === 'string' && domValue !== value) {
      onValueChangeRef.current(domValue);
    }

    setShowPassword((prev) => !prev);
  };

  const inputType = supportsTextSecurity ? 'text' : showPassword ? 'text' : 'password';
  const inputStyle = supportsTextSecurity
    ? ({
        WebkitTextSecurity: showPassword ? 'none' : 'disc',
      } as React.CSSProperties)
    : undefined;

  return (
    <div className="relative group">
      {leftIcon}
      <input
        ref={resolvedRef}
        id={id}
        name={name}
        type={inputType}
        style={inputStyle}
        value={value}
        onChange={(e) => onValueChangeRef.current(e.target.value)}
        onInput={(e) => {
          const domVal = e.currentTarget.value;
          if (domVal !== value) {
            onValueChangeRef.current(domVal);
          }
        }}
        onCompositionEnd={(e) => onValueChangeRef.current(e.currentTarget.value)}
        onFocus={onFocus}
        onBlur={(e) => {
          const domVal = e.currentTarget.value;
          if (domVal.length > 0 && domVal !== value) {
            onValueChangeRef.current(domVal);
          }
          onBlur?.(e);
        }}
        placeholder={placeholder}
        autoComplete={autoComplete}
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        data-lpignore="true"
        data-1p-ignore="true"
        data-bwignore="true"
        data-form-type="other"
        disabled={disabled}
        required={required}
        minLength={minLength}
        className={className}
      />
      <button
        type="button"
        tabIndex={-1}
        disabled={disabled}
        onPointerDown={(e) => e.preventDefault()}
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleToggleVisibility}
        aria-label={showPassword ? hideAriaLabel : showAriaLabel}
        className={eyeButtonClassName}
      >
        {showPassword ? (
          <EyeOff className={eyeIconClassName} />
        ) : (
          <Eye className={eyeIconClassName} />
        )}
      </button>
    </div>
  );
};
