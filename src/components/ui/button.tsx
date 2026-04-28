import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium",
    "transition-all duration-150 ease-out",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-surface-950",
    "disabled:pointer-events-none disabled:opacity-40",
    "select-none cursor-pointer",
  ],
  {
    variants: {
      variant: {
        default: [
          "bg-brand-600 text-white shadow-sm",
          "hover:bg-brand-700 active:bg-brand-800",
          "dark:bg-brand-500 dark:hover:bg-brand-600 dark:active:bg-brand-700",
        ],
        secondary: [
          "bg-surface-100 text-surface-900 shadow-sm border border-surface-200",
          "hover:bg-surface-200 active:bg-surface-300",
          "dark:bg-surface-800 dark:text-surface-100 dark:border-surface-700",
          "dark:hover:bg-surface-700 dark:active:bg-surface-600",
        ],
        outline: [
          "border border-surface-300 bg-transparent text-surface-900",
          "hover:bg-surface-100 active:bg-surface-200",
          "dark:border-surface-700 dark:text-surface-100",
          "dark:hover:bg-surface-800 dark:active:bg-surface-700",
        ],
        ghost: [
          "bg-transparent text-surface-700",
          "hover:bg-surface-100 active:bg-surface-200",
          "dark:text-surface-300 dark:hover:bg-surface-800 dark:active:bg-surface-700",
        ],
        destructive: [
          "bg-red-600 text-white shadow-sm",
          "hover:bg-red-700 active:bg-red-800",
          "dark:bg-red-500 dark:hover:bg-red-600 dark:active:bg-red-700",
        ],
        brand: [
          "bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md shadow-brand-500/25",
          "hover:from-brand-700 hover:to-brand-600 hover:shadow-lg hover:shadow-brand-500/30",
          "active:from-brand-800 active:to-brand-700",
          "dark:from-brand-500 dark:to-brand-400",
        ],
      },
      size: {
        sm: "h-8 px-3 text-xs rounded-md",
        md: "h-10 px-4 text-sm",
        lg: "h-12 px-6 text-base rounded-xl",
        icon: "h-10 w-10 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
