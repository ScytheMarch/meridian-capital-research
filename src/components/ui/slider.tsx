"use client";

import * as React from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { cn } from "@/lib/utils";

export interface SliderProps
  extends React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> {
  label?: string;
  showValue?: boolean;
  formatValue?: (value: number) => string;
}

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  SliderProps
>(
  (
    {
      className,
      label,
      showValue = false,
      formatValue = (v) => String(v),
      ...props
    },
    ref
  ) => {
    const values = props.value ?? props.defaultValue ?? [0];

    return (
      <div className="w-full">
        {(label || showValue) && (
          <div className="flex items-center justify-between mb-2">
            {label && (
              <span className="text-sm font-medium text-surface-700 dark:text-surface-300">
                {label}
              </span>
            )}
            {showValue && (
              <span className="text-sm font-semibold text-brand-600 dark:text-brand-400 tabular-nums">
                {Array.isArray(values)
                  ? values.map(formatValue).join(" – ")
                  : formatValue(values as number)}
              </span>
            )}
          </div>
        )}
        <SliderPrimitive.Root
          ref={ref}
          className={cn(
            "relative flex w-full touch-none select-none items-center",
            className
          )}
          {...props}
        >
          <SliderPrimitive.Track
            className={cn(
              "relative h-1.5 w-full grow overflow-hidden rounded-full",
              "bg-surface-200 dark:bg-surface-700"
            )}
          >
            <SliderPrimitive.Range
              className="absolute h-full rounded-full bg-brand-600 dark:bg-brand-500"
            />
          </SliderPrimitive.Track>
          {(Array.isArray(values) ? values : [values]).map((_, i) => (
            <SliderPrimitive.Thumb
              key={i}
              className={cn(
                "block h-4 w-4 rounded-full border-2",
                "border-brand-600 bg-white shadow-md",
                "dark:border-brand-500 dark:bg-surface-100",
                "ring-offset-white dark:ring-offset-surface-950",
                "transition-all duration-150",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2",
                "hover:scale-110",
                "disabled:pointer-events-none disabled:opacity-50"
              )}
            />
          ))}
        </SliderPrimitive.Root>
      </div>
    );
  }
);
Slider.displayName = SliderPrimitive.Root.displayName;

export { Slider };
