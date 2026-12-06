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
}) => {
  const internalRef = useRef<HTMLInputElement>(null);
  const resolvedRef = externalRef || internalRef;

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
      onValueChange(targetValue);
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
  }, [showPassword, resolvedRef, onValueChange]);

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
      onValueChange(domValue);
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
        onChange={(e) => onValueChange(e.target.value)}
        onCompositionEnd={(e) => onValueChange(e.currentTarget.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        data-lpignore="true"
        data-1p-ignore="true"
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
