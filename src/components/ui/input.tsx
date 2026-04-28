import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  /** Full width wrapper layout */
  wrapperClassName?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type = "text",
      label,
      error,
      hint,
      leftIcon,
      rightIcon,
      id: idProp,
      wrapperClassName,
      disabled,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const id = idProp ?? generatedId;

    const hasWrapper = label || error || hint || leftIcon || rightIcon;

    const inputEl = (
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3 flex items-center text-surface-400 dark:text-surface-500">
            {leftIcon}
          </span>
        )}
        <input
          id={id}
          type={type}
          ref={ref}
          disabled={disabled}
          className={cn(
            "flex h-10 w-full rounded-lg border bg-white px-3 py-2 text-sm",
            "text-surface-900 placeholder:text-surface-400",
            "border-surface-300 shadow-sm",
            "transition-colors duration-150",
            "focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500",
            "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-surface-50",
            "dark:bg-surface-900 dark:border-surface-700 dark:text-surface-100",
            "dark:placeholder:text-surface-500",
            "dark:focus:border-brand-500 dark:focus:ring-brand-500/20",
            "dark:disabled:bg-surface-800",
            error && [
              "border-red-400 focus:ring-red-400/30 focus:border-red-500",
              "dark:border-red-500/70 dark:focus:border-red-500",
            ],
            leftIcon && "pl-9",
            rightIcon && "pr-9",
            className
          )}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={
            error ? `${id}-error` : hint ? `${id}-hint` : undefined
          }
          {...props}
        />
        {rightIcon && (
          <span className="pointer-events-none absolute right-3 flex items-center text-surface-400 dark:text-surface-500">
            {rightIcon}
          </span>
        )}
      </div>
    );

    if (!hasWrapper) return inputEl;

    return (
      <div className={cn("flex flex-col gap-1.5", wrapperClassName)}>
        {label && (
          <label
            htmlFor={id}
            className="text-sm font-medium text-surface-700 dark:text-surface-300"
          >
            {label}
          </label>
        )}
        {inputEl}
        {error && (
          <p
            id={`${id}-error`}
            role="alert"
            className="text-xs text-red-500 dark:text-red-400 flex items-center gap-1"
          >
            {error}
          </p>
        )}
        {!error && hint && (
          <p
            id={`${id}-hint`}
            className="text-xs text-surface-500 dark:text-surface-400"
          >
            {hint}
          </p>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";

export { Input };
