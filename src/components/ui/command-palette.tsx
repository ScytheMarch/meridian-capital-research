"use client";

import * as React from "react";
import { Command as CommandPrimitive } from "cmdk";
import { Search, X, ArrowRight, Hash, TrendingUp, BarChart2, Settings, FileText, Home } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Base Command components ──────────────────────────────────────────────────

const Command = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive>
>(({ className, ...props }, ref) => (
  <CommandPrimitive
    ref={ref}
    className={cn(
      "flex h-full w-full flex-col overflow-hidden rounded-xl",
      "bg-white dark:bg-surface-900",
      "text-surface-900 dark:text-surface-100",
      className
    )}
    {...props}
  />
));
Command.displayName = CommandPrimitive.displayName;

const CommandInput = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Input>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Input>
>(({ className, ...props }, ref) => (
  <div
    className="flex items-center border-b border-surface-200 dark:border-surface-800 px-4"
    cmdk-input-wrapper=""
  >
    <Search className="mr-3 h-4 w-4 shrink-0 text-surface-400 dark:text-surface-500" />
    <CommandPrimitive.Input
      ref={ref}
      className={cn(
        "flex h-12 w-full bg-transparent py-3 text-sm",
        "text-surface-900 dark:text-surface-100",
        "placeholder:text-surface-400 dark:placeholder:text-surface-500",
        "outline-none",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  </div>
));
CommandInput.displayName = CommandPrimitive.Input.displayName;

const CommandList = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.List>
>(({ className, ...props }, ref) => (
  <CommandPrimitive.List
    ref={ref}
    className={cn(
      "max-h-[360px] overflow-y-auto overflow-x-hidden",
      "scroll-smooth",
      "[&::-webkit-scrollbar]:w-1.5",
      "[&::-webkit-scrollbar-track]:transparent",
      "[&::-webkit-scrollbar-thumb]:rounded-full",
      "[&::-webkit-scrollbar-thumb]:bg-surface-300",
      "dark:[&::-webkit-scrollbar-thumb]:bg-surface-700",
      className
    )}
    {...props}
  />
));
CommandList.displayName = CommandPrimitive.List.displayName;

const CommandEmpty = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Empty>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Empty>
>((props, ref) => (
  <CommandPrimitive.Empty
    ref={ref}
    className="py-12 text-center text-sm text-surface-400 dark:text-surface-500"
    {...props}
  />
));
CommandEmpty.displayName = CommandPrimitive.Empty.displayName;

const CommandGroup = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Group>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Group>
>(({ className, ...props }, ref) => (
  <CommandPrimitive.Group
    ref={ref}
    className={cn(
      "overflow-hidden p-2",
      "[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5",
      "[&_[cmdk-group-heading]]:text-2xs [&_[cmdk-group-heading]]:font-semibold",
      "[&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider",
      "[&_[cmdk-group-heading]]:text-surface-400 dark:[&_[cmdk-group-heading]]:text-surface-500",
      className
    )}
    {...props}
  />
));
CommandGroup.displayName = CommandPrimitive.Group.displayName;

const CommandSeparator = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <CommandPrimitive.Separator
    ref={ref}
    className={cn("-mx-1 h-px bg-surface-200 dark:bg-surface-800", className)}
    {...props}
  />
));
CommandSeparator.displayName = CommandPrimitive.Separator.displayName;

const CommandItem = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Item>
>(({ className, ...props }, ref) => (
  <CommandPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-3 py-2.5",
      "text-sm text-surface-700 dark:text-surface-300",
      "outline-none transition-colors duration-100",
      "aria-selected:bg-surface-100 aria-selected:text-surface-900",
      "dark:aria-selected:bg-surface-800 dark:aria-selected:text-surface-100",
      "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    )}
    {...props}
  />
));
CommandItem.displayName = CommandPrimitive.Item.displayName;

const CommandShortcut = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) => (
  <span
    className={cn(
      "ml-auto text-xs tracking-widest text-surface-400 dark:text-surface-500",
      className
    )}
    {...props}
  />
);
CommandShortcut.displayName = "CommandShortcut";

// ─── Command Palette (modal overlay) ────────────────────────────────────────

export interface CommandPaletteItem {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  shortcut?: string[];
  group?: string;
  keywords?: string[];
  onSelect: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items?: CommandPaletteItem[];
  placeholder?: string;
  /** Additional content rendered at the bottom */
  footer?: React.ReactNode;
}

const defaultItems: CommandPaletteItem[] = [
  {
    id: "home",
    label: "Go to Dashboard",
    description: "Portfolio overview",
    icon: <Home className="h-4 w-4" />,
    group: "Navigation",
    keywords: ["home", "dashboard", "overview"],
    onSelect: () => {},
  },
  {
    id: "portfolio",
    label: "Portfolio Analysis",
    description: "Asset allocation & performance",
    icon: <TrendingUp className="h-4 w-4" />,
    group: "Navigation",
    keywords: ["portfolio", "returns", "allocation"],
    onSelect: () => {},
  },
  {
    id: "charts",
    label: "Charts",
    description: "Performance & factor charts",
    icon: <BarChart2 className="h-4 w-4" />,
    group: "Navigation",
    keywords: ["charts", "graphs", "visualization"],
    onSelect: () => {},
  },
  {
    id: "metrics",
    label: "Metrics Glossary",
    description: "Explanations for all finance metrics",
    icon: <Hash className="h-4 w-4" />,
    group: "Reference",
    keywords: ["metrics", "glossary", "definitions"],
    onSelect: () => {},
  },
  {
    id: "reports",
    label: "Reports",
    description: "Download PDF & Excel reports",
    icon: <FileText className="h-4 w-4" />,
    group: "Reference",
    keywords: ["reports", "export", "pdf", "excel"],
    onSelect: () => {},
  },
  {
    id: "settings",
    label: "Settings",
    description: "Preferences, theme & account",
    icon: <Settings className="h-4 w-4" />,
    group: "App",
    keywords: ["settings", "preferences", "theme", "dark mode"],
    onSelect: () => {},
  },
];

function CommandPalette({
  open,
  onOpenChange,
  items = defaultItems,
  placeholder = "Search pages, metrics, and tools…",
  footer,
}: CommandPaletteProps) {
  // Group items by their group label
  const grouped = React.useMemo(() => {
    const map = new Map<string, CommandPaletteItem[]>();
    for (const item of items) {
      const group = item.group ?? "Commands";
      if (!map.has(group)) map.set(group, []);
      map.get(group)!.push(item);
    }
    return map;
  }, [items]);

  // Close on Escape — also handled by cmdk but belt-and-suspenders
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onOpenChange]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-start justify-center pt-[15vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        className={cn(
          "relative z-10 w-full max-w-xl",
          "rounded-2xl border border-surface-200 bg-white shadow-2xl",
          "dark:border-surface-800 dark:bg-surface-900",
          "animate-in fade-in-0 zoom-in-95 slide-in-from-top-4 duration-200"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <Command
          className="rounded-2xl"
          filter={(value, search, keywords) => {
            const term = search.toLowerCase();
            const combined = [value, ...(keywords ?? [])].join(" ").toLowerCase();
            return combined.includes(term) ? 1 : 0;
          }}
        >
          {/* Input row */}
          <div className="flex items-center">
            <CommandInput
              placeholder={placeholder}
              className="flex-1"
              autoFocus
            />
            <button
              onClick={() => onOpenChange(false)}
              className={cn(
                "mr-3 rounded-lg p-1.5",
                "text-surface-400 hover:text-surface-700",
                "dark:text-surface-500 dark:hover:text-surface-200",
                "hover:bg-surface-100 dark:hover:bg-surface-800",
                "transition-colors duration-150",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              )}
              aria-label="Close command palette"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <CommandList>
            <CommandEmpty>
              <div className="flex flex-col items-center gap-2">
                <Search className="h-8 w-8 text-surface-300 dark:text-surface-700" />
                <p>No results found.</p>
              </div>
            </CommandEmpty>

            {Array.from(grouped.entries()).map(([group, groupItems], gi) => (
              <React.Fragment key={group}>
                {gi > 0 && <CommandSeparator />}
                <CommandGroup heading={group}>
                  {groupItems.map((item) => (
                    <CommandItem
                      key={item.id}
                      value={item.label}
                      keywords={item.keywords}
                      onSelect={() => {
                        item.onSelect();
                        onOpenChange(false);
                      }}
                    >
                      {item.icon && (
                        <span className="shrink-0 rounded-md p-1 bg-surface-100 dark:bg-surface-800 text-surface-500 dark:text-surface-400">
                          {item.icon}
                        </span>
                      )}
                      <div className="flex flex-col min-w-0">
                        <span className="font-medium leading-tight text-surface-900 dark:text-surface-100">
                          {item.label}
                        </span>
                        {item.description && (
                          <span className="text-xs text-surface-500 dark:text-surface-400 truncate">
                            {item.description}
                          </span>
                        )}
                      </div>
                      {item.shortcut && item.shortcut.length > 0 ? (
                        <CommandShortcut>
                          {item.shortcut.map((k, i) => (
                            <kbd
                              key={i}
                              className="inline-flex items-center justify-center rounded border border-surface-200 dark:border-surface-700 px-1.5 py-0.5 text-2xs font-mono bg-surface-100 dark:bg-surface-800"
                            >
                              {k}
                            </kbd>
                          ))}
                        </CommandShortcut>
                      ) : (
                        <ArrowRight className="ml-auto h-3.5 w-3.5 text-surface-300 dark:text-surface-600 opacity-0 group-aria-selected:opacity-100 transition-opacity" />
                      )}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </React.Fragment>
            ))}
          </CommandList>

          {/* Footer */}
          {footer ? (
            <div className="border-t border-surface-200 dark:border-surface-800 px-4 py-2.5">
              {footer}
            </div>
          ) : (
            <div className="border-t border-surface-200 dark:border-surface-800 px-4 py-2.5 flex items-center gap-3">
              <span className="flex items-center gap-1 text-2xs text-surface-400 dark:text-surface-500">
                <kbd className="inline-flex items-center justify-center rounded border border-surface-200 dark:border-surface-700 px-1.5 py-0.5 font-mono bg-surface-100 dark:bg-surface-800">
                  ↑↓
                </kbd>
                Navigate
              </span>
              <span className="flex items-center gap-1 text-2xs text-surface-400 dark:text-surface-500">
                <kbd className="inline-flex items-center justify-center rounded border border-surface-200 dark:border-surface-700 px-1.5 py-0.5 font-mono bg-surface-100 dark:bg-surface-800">
                  ↵
                </kbd>
                Select
              </span>
              <span className="flex items-center gap-1 text-2xs text-surface-400 dark:text-surface-500">
                <kbd className="inline-flex items-center justify-center rounded border border-surface-200 dark:border-surface-700 px-1.5 py-0.5 font-mono bg-surface-100 dark:bg-surface-800">
                  Esc
                </kbd>
                Close
              </span>
            </div>
          )}
        </Command>
      </div>
    </div>
  );
}

// ─── Hook to manage command palette state + keyboard trigger ──────────────────

export function useCommandPalette(hotkey = "k") {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === hotkey) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [hotkey]);

  return { open, setOpen };
}

export {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
  CommandShortcut,
  CommandPalette,
};
