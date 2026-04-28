import * as React from "react";
import { cn } from "@/lib/utils";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Animates the skeleton (default true) */
  animate?: boolean;
}

const Skeleton = React.forwardRef<HTMLDivElement, SkeletonProps>(
  ({ className, animate = true, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "rounded-md bg-surface-200 dark:bg-surface-800",
        animate && "animate-pulse",
        className
      )}
      aria-hidden="true"
      {...props}
    />
  )
);
Skeleton.displayName = "Skeleton";

/** Skeleton specifically shaped for a stat card */
const SkeletonStatCard = ({ className }: { className?: string }) => (
  <div
    className={cn(
      "rounded-xl border border-surface-200 dark:border-surface-800 p-6 space-y-3",
      "bg-white dark:bg-surface-900",
      className
    )}
  >
    <Skeleton className="h-3.5 w-24" />
    <Skeleton className="h-8 w-36" />
    <Skeleton className="h-3 w-20" />
  </div>
);

/** Skeleton for a data table row */
const SkeletonTableRow = ({
  columns = 5,
  className,
}: {
  columns?: number;
  className?: string;
}) => (
  <div className={cn("flex items-center gap-4 py-3 px-4", className)}>
    {Array.from({ length: columns }).map((_, i) => (
      <Skeleton
        key={i}
        className="h-4 flex-1"
        style={{ maxWidth: i === 0 ? 120 : undefined }}
      />
    ))}
  </div>
);

/** Full skeleton data table */
const SkeletonTable = ({
  rows = 5,
  columns = 5,
}: {
  rows?: number;
  columns?: number;
}) => (
  <div className="rounded-xl border border-surface-200 dark:border-surface-800 overflow-hidden">
    {/* Header */}
    <div className="flex items-center gap-4 px-4 py-3 border-b border-surface-200 dark:border-surface-800 bg-surface-50 dark:bg-surface-800/50">
      {Array.from({ length: columns }).map((_, i) => (
        <Skeleton key={i} className="h-3.5 flex-1" style={{ maxWidth: i === 0 ? 100 : undefined }} />
      ))}
    </div>
    {/* Rows */}
    {Array.from({ length: rows }).map((_, i) => (
      <div
        key={i}
        className="border-b border-surface-100 dark:border-surface-800/50 last:border-0"
      >
        <SkeletonTableRow columns={columns} />
      </div>
    ))}
  </div>
);

export { Skeleton, SkeletonStatCard, SkeletonTableRow, SkeletonTable };
