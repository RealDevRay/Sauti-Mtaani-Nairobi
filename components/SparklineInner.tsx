"use client";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

export interface TrendPoint {
  /** ISO date (YYYY-MM-DD) or a short label. */
  day: string;
  n: number;
}

/**
 * Compact 7-day submission trend for the staff overview. Admin-only and lazily
 * loaded, so Recharts never enters the public voting bundle (see design.md §4).
 */
export function SparklineInner({ data }: { data: TrendPoint[] }) {
  const total = data.reduce((sum, d) => sum + d.n, 0);
  return (
    <div>
      <div className="mt-2 h-28" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <XAxis dataKey="day" tick={{ fontSize: 10 }} tickFormatter={(v: string) => v.slice(5)} />
            <YAxis allowDecimals={false} tick={{ fontSize: 10 }} width={28} />
            <Tooltip />
            <Line type="monotone" dataKey="n" stroke="#1F6B52" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="sr-only">
        Responses in the last 7 days: {data.map((d) => `${d.day} ${d.n}`).join("; ")}. Total {total}.
      </p>
    </div>
  );
}
