"use client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import type { Poll } from "@/lib/polls";
import type { PollAggregate } from "@/lib/aggregates";
import { SuppressionNote, SuppressedValue } from "./SuppressionNote";

// Accessible, non-partisan categorical palette (never party colors for sentiment).
const PALETTE = ["#1F6B52", "#3A8FB7", "#7A6C5D", "#B08968", "#5C6B73", "#9DB4A0", "#C4B299", "#6D7C6E", "#8FA998", "#D6CFC2"];

export function ChartsInner({ poll, aggregate }: { poll: Poll; aggregate: PollAggregate }) {
  return (
    <div className="space-y-5">
      {poll.questions.map((q) => {
        if (q.type === "single_choice" || q.type === "multi_choice") {
          const data = q.options.map((o, i) => {
            const found = aggregate.choiceCounts.find(
              (c) => c.questionId === q.id && c.optionId === o.id
            );
            return {
              name: o.label.length > 22 ? o.label.slice(0, 21) + "…" : o.label,
              full: o.label,
              value: found?.suppressed ?? null,
              color: PALETTE[i % PALETTE.length],
            };
          });
          const suppressed = data.filter((d) => d.value === null).length;
          return (
            <section key={q.id} className="card" aria-label={q.prompt}>
              <h2 className="font-bold text-nairobi-deep">{q.prompt}</h2>
              {suppressed === data.length ? (
                <p className="mt-2 text-sm text-muted-stone">
                  Not enough responses yet to display (groups smaller than 10 are hidden).
                </p>
              ) : (
                <>
                  <div className="mt-3 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data} layout="vertical" margin={{ left: 90, right: 16 }}>
                        <XAxis type="number" allowDecimals={false} />
                        <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="value">
                          {data.map((d, i) => (
                            <Cell key={i} fill={d.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="mt-2 space-y-1 text-sm">
                    {data.map((d) => (
                      <li key={d.full}>
                        {d.full}:{" "}
                        <strong>{d.value === null ? <SuppressedValue /> : d.value}</strong>
                      </li>
                    ))}
                  </ul>
                  {suppressed > 0 && <SuppressionNote className="mt-2" />}
                  <p className="sr-only">
                    Chart summary for {q.prompt}:{" "}
                    {data.map((d) => `${d.full} ${d.value ?? "suppressed"}`).join("; ")}.
                  </p>
                </>
              )}
            </section>
          );
        }
        if (q.type === "star_rating" || q.type === "emoji_scale") {
          const data = [1, 2, 3, 4, 5].map((v, i) => {
            const found = aggregate.ratingCounts.find(
              (r) => r.questionId === q.id && r.ratingValue === v
            );
            return { name: String(v), value: found?.suppressed ?? null, color: PALETTE[i % PALETTE.length] };
          });
          const suppressed = data.filter((d) => d.value === null).length;
          return (
            <section key={q.id} className="card" aria-label={q.prompt}>
              <h2 className="font-bold text-nairobi-deep">{q.prompt}</h2>
              <div className="mt-3 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data}>
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="value">
                      {data.map((d, i) => (
                        <Cell key={i} fill={d.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 space-y-1 text-sm">
                {data.map((d) => (
                  <li key={d.name}>
                    Rating {d.name}: <strong>{d.value === null ? <SuppressedValue /> : d.value}</strong>
                  </li>
                ))}
              </ul>
              {suppressed > 0 && <SuppressionNote className="mt-2" />}
            </section>
          );
        }
        return (
          <section key={q.id} className="card" aria-label={q.prompt}>
            <h2 className="font-bold text-nairobi-deep">{q.prompt}</h2>
            <p className="mt-2 text-sm text-muted-stone">
              Individual written answers are never published. Staff-reviewed aggregate themes:
            </p>
            <ul className="mt-2 space-y-1 text-sm">
              {aggregate.themes.length === 0 && <li>No reviewed themes yet.</li>}
              {aggregate.themes.map((t) => (
                <li key={t.slug}>
                  {t.displayName}: <strong>{t.n === null ? <SuppressedValue /> : t.n}</strong>
                </li>
              ))}
            </ul>
            {aggregate.themes.some((t) => t.n === null) && <SuppressionNote className="mt-2" />}
          </section>
        );
      })}

      <section className="card" aria-label="Demographic breakdown">
        <h2 className="font-bold text-nairobi-deep">Who took part (groups of 10+ only)</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {aggregate.demographicBreakdown.map((d, i) => (
            <li key={i}>
              {d.dimension}: {d.key} — <strong>{d.n === null ? <SuppressedValue /> : d.n}</strong>
            </li>
          ))}
          {aggregate.demographicBreakdown.length === 0 && <li>No breakdown available yet.</li>}
        </ul>
        {aggregate.demographicBreakdown.some((d) => d.n === null) && <SuppressionNote className="mt-2" />}
      </section>
    </div>
  );
}
