"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function ThemeToggle({ className, size = "md" }: ThemeToggleProps) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const toggle = React.useCallback(() => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  }, [resolvedTheme, setTheme]);

  const sizeClasses = {
    sm: "h-7 w-7 rounded-md",
    md: "h-9 w-9 rounded-lg",
    lg: "h-10 w-10 rounded-lg",
  };

  const iconSize = {
    sm: 14,
    md: 16,
    lg: 18,
  };

  if (!mounted) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-transparent",
          sizeClasses[size],
          className
        )}
        aria-hidden="true"
      >
        <div className="h-4 w-4 rounded-full bg-surface-800 animate-pulse" />
      </div>
    );
  }

  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn(
        "relative flex items-center justify-center",
        "border border-white/10 bg-white/5 text-surface-400",
        "hover:border-white/20 hover:bg-white/10 hover:text-surface-200",
        "dark:border-white/10 dark:bg-white/5",
        "light:border-black/10 light:bg-black/5 light:text-surface-600",
        "light:hover:border-black/20 light:hover:bg-black/10 light:hover:text-surface-900",
        "transition-all duration-200 focus-visible:outline-none focus-visible:ring-2",
        "focus-visible:ring-brand-500/70 focus-visible:ring-offset-1",
        "focus-visible:ring-offset-transparent",
        sizeClasses[size],
        className
      )}
    >
      <span className="relative block overflow-hidden">
        <Sun
          size={iconSize[size]}
          className={cn(
            "absolute inset-0 m-auto transition-all duration-300",
            isDark
              ? "rotate-90 scale-0 opacity-0"
              : "rotate-0 scale-100 opacity-100"
          )}
          aria-hidden="true"
        />
        <Moon
          size={iconSize[size]}
          className={cn(
            "transition-all duration-300",
            isDark
              ? "rotate-0 scale-100 opacity-100"
              : "-rotate-90 scale-0 opacity-0"
          )}
          aria-hidden="true"
        />
      </span>
    </button>
  );
}
