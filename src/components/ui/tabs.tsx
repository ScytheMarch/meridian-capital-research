"use client";

import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { cn } from "@/lib/utils";

const Tabs = TabsPrimitive.Root;

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List> & {
    variant?: "default" | "pills" | "underline";
  }
>(({ className, variant = "default", ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    data-variant={variant}
    className={cn(
      "inline-flex items-center",
      variant === "default" && [
        "h-10 rounded-lg p-1 gap-0.5",
        "bg-surface-100 dark:bg-surface-800",
      ],
      variant === "pills" && "gap-1",
      variant === "underline" && [
        "border-b border-surface-200 dark:border-surface-800",
        "w-full gap-0",
      ],
      className
    )}
    {...props}
  />
));
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "inline-flex items-center justify-center whitespace-nowrap",
      "text-sm font-medium transition-all duration-150",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-1",
      "disabled:pointer-events-none disabled:opacity-50",
      "select-none cursor-pointer",
      // default (inside pill list)
      "group-data-[variant=default]/list:rounded-md group-data-[variant=default]/list:px-3 group-data-[variant=default]/list:py-1.5",
      // fallback for default variant (applied directly)
      "rounded-md px-3 py-1.5",
      "text-surface-600 dark:text-surface-400",
      "data-[state=active]:bg-white data-[state=active]:text-surface-900 data-[state=active]:shadow-sm",
      "dark:data-[state=active]:bg-surface-900 dark:data-[state=active]:text-surface-100",
      "hover:text-surface-900 dark:hover:text-surface-100",
      className
    )}
    {...props}
  />
));
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-4 outline-none",
      "focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 rounded-lg",
      "data-[state=inactive]:hidden",
      className
    )}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

// Underline-style tabs for finance dashboards
const TabsUnderlineList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      "flex items-center border-b border-surface-200 dark:border-surface-800 gap-0",
      className
    )}
    {...props}
  />
));
TabsUnderlineList.displayName = "TabsUnderlineList";

const TabsUnderlineTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "relative px-4 py-2.5 text-sm font-medium",
      "text-surface-500 dark:text-surface-400",
      "border-b-2 border-transparent -mb-px",
      "transition-all duration-150",
      "hover:text-surface-900 dark:hover:text-surface-100",
      "data-[state=active]:text-brand-600 dark:data-[state=active]:text-brand-400",
      "data-[state=active]:border-brand-600 dark:data-[state=active]:border-brand-400",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500",
      "disabled:pointer-events-none disabled:opacity-50",
      "select-none cursor-pointer",
      className
    )}
    {...props}
  />
));
TabsUnderlineTrigger.displayName = "TabsUnderlineTrigger";

export {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  TabsUnderlineList,
  TabsUnderlineTrigger,
};
