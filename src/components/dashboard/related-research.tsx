"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpen, ArrowUpRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { research, type ResearchCategory } from "@/content/research";
import { cn } from "@/lib/utils";

interface RelatedResearchProps {
  /** Categories to include. Defaults to fixed-income-strategy + macro-strategy. */
  categories?: ResearchCategory[];
  /** Max articles to render. */
  limit?: number;
  className?: string;
}

/**
 * Related-research card for the rates dashboard — surfaces the most recent
 * fixed-income / macro research pieces from /research so the desk isn't an
 * orphan from the public site.
 */
export function RelatedResearch({
  categories = ["fixed-income-strategy", "macro-strategy"],
  limit = 3,
  className,
}: RelatedResearchProps) {
  const items = React.useMemo(() => {
    return research
      .filter((r) => categories.includes(r.category))
      .sort(
        (a, b) =>
          new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      )
      .slice(0, limit);
  }, [categories, limit]);

  if (items.length === 0) return null;

  return (
    <Card className={cn("bg-surface-900 border-surface-800", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="text-base text-surface-200 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-brand-400" />
          Related Research
        </CardTitle>
        <CardDescription className="text-surface-500 text-xs">
          Recent fixed-income and macro notes from our desk.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((r) => (
          <Link
            key={r.id}
            href={`/research/${r.slug}`}
            className={cn(
              "group block rounded-lg border border-surface-800 bg-surface-800/30 p-3",
              "hover:border-brand-500/30 hover:bg-surface-800/60 transition-all duration-150"
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5">
                  <Badge
                    variant="secondary"
                    className="text-[10px] capitalize bg-brand-500/10 text-brand-300 border-brand-500/20"
                  >
                    {r.category.replace("-", " ")}
                  </Badge>
                  <span className="text-[10px] text-surface-500">
                    {new Date(r.publishedAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                  <span className="text-[10px] text-surface-600">
                    · {r.readingTimeMinutes} min read
                  </span>
                </div>
                <p className="text-sm font-semibold text-surface-100 group-hover:text-brand-300 transition-colors line-clamp-2">
                  {r.title}
                </p>
                <p className="text-xs text-surface-500 mt-1 line-clamp-2">
                  {r.subtitle}
                </p>
              </div>
              <ArrowUpRight
                size={14}
                className="text-surface-600 group-hover:text-brand-400 transition-colors flex-shrink-0 mt-1"
              />
            </div>
          </Link>
        ))}
        <Link
          href="/research"
          className="inline-flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300 transition-colors pt-1"
        >
          Browse all research
          <ArrowUpRight size={12} />
        </Link>
      </CardContent>
    </Card>
  );
}
