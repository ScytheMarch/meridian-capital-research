"use client";

/**
 * ParCurveMiniChart — Section 2 of the relative-value drill-down.
 *
 * Shows the live FRED par-yield curve with a vertical reference line at the
 * specific bond's `yearsToMaturity`, so the user can see *where this bond
 * lives* on the curve at a glance. Compact (≈ 200 px tall) so it fits inside
 * the table-row drill-down without taking over the page.
 */

import * as React from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ReferenceLine,
  ReferenceDot,
} from "recharts";
import type { YieldCurvePoint } from "@/lib/providers/treasury/types";

interface ParCurveMiniChartProps {
  /** All par-curve nodes (e.g. the 11 FRED DGS points). */
  points: YieldCurvePoint[];
  /** Where on the x-axis to draw the highlight line (the bond's maturity). */
  highlightMaturity: number;
  /** Optional: the fitted yield at `highlightMaturity` (decimal). When given,
   *  a small dot is placed at (highlightMaturity, fittedYield) so the user
   *  sees exactly where the interpolated point lands on the curve. */
  highlightYield?: number;
  /** Optional label drawn next to the reference line. */
  highlightLabel?: string;
}

function CurveTip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="bg-surface-800 border border-surface-700 rounded-lg px-2.5 py-1.5 shadow-xl text-xs">
      <p className="text-surface-400 mb-0.5">{label}</p>
      <p className="text-surface-100 font-mono">
        {(p.value * 100).toFixed(3)}%
      </p>
    </div>
  );
}

export function ParCurveMiniChart({
  points,
  highlightMaturity,
  highlightYield,
  highlightLabel,
}: ParCurveMiniChartProps) {
  const data = React.useMemo(
    () =>
      [...points]
        .filter((p) => Number.isFinite(p.yield) && p.yield > 0)
        .sort((a, b) => a.maturityYears - b.maturityYears)
        .map((p) => ({
          maturity: p.maturityYears,
          label: p.label,
          yield: p.yield,
        })),
    [points],
  );

  if (data.length === 0) {
    return (
      <div className="h-32 flex items-center justify-center text-xs text-surface-600 italic">
        Curve unavailable.
      </div>
    );
  }

  return (
    <div className="h-44">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 8, right: 12, bottom: 4, left: -8 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis
            type="number"
            dataKey="maturity"
            domain={[0, "dataMax"]}
            tick={{ fill: "#71717a", fontSize: 10 }}
            axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
            tickLine={false}
            tickFormatter={(v) => `${v}y`}
          />
          <YAxis
            tick={{ fill: "#71717a", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${(v * 100).toFixed(1)}%`}
            width={48}
          />
          <RechartsTooltip content={<CurveTip />} />
          <Line
            type="monotone"
            dataKey="yield"
            stroke="#5c7cfa"
            strokeWidth={2}
            dot={{ fill: "#5c7cfa", r: 3, strokeWidth: 0 }}
            activeDot={{ r: 5, fill: "#748ffc" }}
            isAnimationActive={false}
          />
          <ReferenceLine
            x={highlightMaturity}
            stroke="#a78bfa"
            strokeDasharray="4 3"
            strokeWidth={1.5}
            label={
              highlightLabel
                ? {
                    value: highlightLabel,
                    fill: "#a78bfa",
                    fontSize: 10,
                    position: "insideTopRight",
                  }
                : undefined
            }
          />
          {highlightYield !== undefined && Number.isFinite(highlightYield) && (
            <ReferenceDot
              x={highlightMaturity}
              y={highlightYield}
              r={5}
              fill="#a78bfa"
              stroke="#0d1117"
              strokeWidth={2}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
