"use client";

import * as React from "react";
import * as ToastPrimitive from "@radix-ui/react-toast";
import { cva, type VariantProps } from "class-variance-authority";
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

const ToastProvider = ToastPrimitive.Provider;

const ToastViewport = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Viewport>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Viewport
    ref={ref}
    className={cn(
      "fixed bottom-0 right-0 z-[100] flex max-h-screen w-full flex-col-reverse gap-2",
      "p-4 sm:bottom-4 sm:right-4 sm:top-auto sm:flex-col sm:max-w-sm",
      className
    )}
    {...props}
  />
));
ToastViewport.displayName = ToastPrimitive.Viewport.displayName;

const toastVariants = cva(
  [
    "group pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-xl p-4",
    "border shadow-lg shadow-black/10",
    "transition-all duration-300",
    "data-[swipe=cancel]:translate-x-0 data-[swipe=end]:translate-x-[var(--radix-toast-swipe-end-x)]",
    "data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)] data-[swipe=move]:transition-none",
    "data-[state=open]:animate-in data-[state=closed]:animate-out",
    "data-[swipe=end]:animate-out",
    "data-[state=closed]:fade-out-80 data-[state=closed]:slide-out-to-right-full",
    "data-[state=open]:slide-in-from-bottom-full data-[state=open]:sm:slide-in-from-bottom-full",
  ],
  {
    variants: {
      variant: {
        default: [
          "bg-white border-surface-200",
          "dark:bg-surface-900 dark:border-surface-800",
        ],
        success: [
          "bg-emerald-50 border-emerald-200",
          "dark:bg-emerald-950/60 dark:border-emerald-800",
        ],
        destructive: [
          "bg-red-50 border-red-200",
          "dark:bg-red-950/60 dark:border-red-800",
        ],
        warning: [
          "bg-amber-50 border-amber-200",
          "dark:bg-amber-950/60 dark:border-amber-800",
        ],
        info: [
          "bg-brand-50 border-brand-200",
          "dark:bg-brand-950/60 dark:border-brand-800",
        ],
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

const iconMap = {
  default: null,
  success: CheckCircle2,
  destructive: AlertCircle,
  warning: AlertTriangle,
  info: Info,
} as const;

const iconColorMap = {
  default: "",
  success: "text-emerald-500",
  destructive: "text-red-500",
  warning: "text-amber-500",
  info: "text-brand-500",
} as const;

type ToastVariant = "default" | "success" | "destructive" | "warning" | "info";

const Toast = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Root> &
    VariantProps<typeof toastVariants>
>(({ className, variant = "default", ...props }, ref) => {
  return (
    <ToastPrimitive.Root
      ref={ref}
      className={cn(toastVariants({ variant }), className)}
      {...props}
    />
  );
});
Toast.displayName = ToastPrimitive.Root.displayName;

const ToastAction = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Action>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Action>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Action
    ref={ref}
    className={cn(
      "inline-flex h-8 shrink-0 items-center justify-center rounded-md px-3",
      "text-xs font-medium",
      "border border-surface-200 bg-transparent",
      "text-surface-700 dark:text-surface-300",
      "hover:bg-surface-100 dark:hover:bg-surface-800",
      "transition-colors duration-150",
      "focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-1",
      "disabled:pointer-events-none disabled:opacity-50",
      className
    )}
    {...props}
  />
));
ToastAction.displayName = ToastPrimitive.Action.displayName;

const ToastClose = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Close>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Close>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Close
    ref={ref}
    className={cn(
      "ml-auto shrink-0 rounded-md p-0.5",
      "text-surface-400 hover:text-surface-900",
      "dark:text-surface-500 dark:hover:text-surface-100",
      "transition-colors duration-150",
      "focus:outline-none focus:ring-2 focus:ring-brand-500",
      "group-[.destructive]:text-red-300 group-[.destructive]:hover:text-red-100",
      className
    )}
    toast-close=""
    {...props}
  >
    <X className="h-4 w-4" />
    <span className="sr-only">Close</span>
  </ToastPrimitive.Close>
));
ToastClose.displayName = ToastPrimitive.Close.displayName;

const ToastTitle = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Title>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Title
    ref={ref}
    className={cn(
      "text-sm font-semibold leading-tight",
      "text-surface-900 dark:text-surface-100",
      className
    )}
    {...props}
  />
));
ToastTitle.displayName = ToastPrimitive.Title.displayName;

const ToastDescription = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Description>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Description
    ref={ref}
    className={cn(
      "text-xs leading-relaxed",
      "text-surface-500 dark:text-surface-400 mt-0.5",
      className
    )}
    {...props}
  />
));
ToastDescription.displayName = ToastPrimitive.Description.displayName;

// ─── useToast hook ────────────────────────────────────────────────────────────

type ToastInput = {
  title?: string;
  description?: string;
  variant?: ToastVariant;
  action?: React.ReactElement<typeof ToastAction>;
  duration?: number;
};

type ToastItem = ToastInput & {
  id: string;
  open: boolean;
};

type ToastContextValue = {
  toasts: ToastItem[];
  toast: (input: ToastInput) => string;
  dismiss: (id: string) => void;
};

const ToastContext = React.createContext<ToastContextValue | null>(null);

function ToastContextProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const toast = React.useCallback((input: ToastInput): string => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { ...input, id, open: true }]);
    return id;
  }, []);

  const dismiss = React.useCallback((id: string) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, open: false } : t))
    );
    // Remove after animation
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 400);
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, toast, dismiss }}>
      {children}
    </ToastContext.Provider>
  );
}

function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastContextProvider");
  }
  return ctx;
}

/** Drop this once near the root of your app (inside ToastContextProvider) */
function Toaster() {
  const { toasts, dismiss } = useToast();

  return (
    <ToastProvider>
      {toasts.map(({ id, title, description, variant, action, duration = 5000, open }) => {
        const Icon = iconMap[variant ?? "default"];
        const iconColor = iconColorMap[variant ?? "default"];

        return (
          <Toast
            key={id}
            variant={variant}
            open={open}
            onOpenChange={(v) => !v && dismiss(id)}
            duration={duration}
          >
            {Icon && (
              <Icon className={cn("h-5 w-5 shrink-0 mt-0.5", iconColor)} />
            )}
            <div className="flex-1 min-w-0">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        );
      })}
      <ToastViewport />
    </ToastProvider>
  );
}

export {
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastClose,
  ToastAction,
  ToastContextProvider,
  Toaster,
  useToast,
  type ToastInput,
};
