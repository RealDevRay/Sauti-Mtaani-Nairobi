"use client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { type Poll } from "@/lib/polls";
import { optionLabel, questionPrompt } from "@/lib/poll-lang";
import type { PollAggregate } from "@/lib/aggregates";
import { SuppressionNote, SuppressedValue } from "./SuppressionNote";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

// ODM-inspired categorical scale: orange lead, navy anchor, warm neutrals.
const PALETTE = ["#EA580C", "#0A2342", "#F59E0B", "#38BDF8", "#94A3B8", "#F97316", "#1D4ED8", "#FB923C", "#64748B", "#FDBA74"];

export function ChartsInner({ poll, aggregate }: { poll: Poll; aggregate: PollAggregate }) {
  const [lang] = useLang();
  const total = aggregate.acceptedCount;
  const pct = (n: number | null): string | null =>
    n === null || total <= 0 ? null : `${Math.round((n / total) * 100)}%`;
  return (
    <div className="min-w-0 max-w-full space-y-5">
      {poll.questions.map((q) => {
        const prompt = questionPrompt(q, lang);
        if (q.type === "single_choice" || q.type === "multi_choice") {
          const ballotData = q.options.map((o, i) => {
            const found = aggregate.choiceCounts.find(
              (c) => c.questionId === q.id && c.optionId === o.id
            );
            const label = optionLabel(o, lang);
            // Absent aggregate row = true 0 (safe to publish). Present row
            // under threshold arrives as null (suppressed). Never conflate them.
            const value = found ? found.suppressed : 0;
            return {
              name: label.length > 22 ? label.slice(0, 21) + "…" : label,
              full: label,
              value,
              color: PALETTE[i % PALETTE.length],
            };
          });
          // Results rank by live votes, not ballot order — ties keep the ballot
          // order, suppressed rows sort last. The bar chart, tally list and
          // "Leading:" line therefore reorder themselves as tallies move, while
          // each option keeps its own colour (assigned from the ballot index).
          const data = ballotData
            .map((d, i) => ({ d, i }))
            .sort((a, b) => {
              const av = typeof a.d.value === "number" ? a.d.value : -1;
              const bv = typeof b.d.value === "number" ? b.d.value : -1;
              return bv - av || a.i - b.i;
            })
            .map((x) => x.d);
          const suppressed = data.filter((d) => d.value === null).length;
          const visible = data.filter((d): d is typeof d & { value: number } => typeof d.value === "number");
          const leader = visible.length ? visible.reduce((a, b) => (b.value > a.value ? b : a)) : null;
          return (
            <section key={q.id} className="card" aria-label={prompt}>
              <h2 className="font-bold text-nairobi-deep">{prompt}</h2>
              {suppressed === data.length ? (
                <p className="mt-2 text-sm text-muted-stone">{t(lang, "charts.notEnoughResponses")}</p>
              ) : (
                <>
                  <div className="mt-3 h-64 min-w-0 max-w-full overflow-x-auto">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                      <BarChart data={data} layout="vertical" margin={{ left: 72, right: 12 }}>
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
                        <strong>{d.value === null ? <SuppressedValue /> : `${d.value}${pct(d.value) ? ` (${pct(d.value)})` : ""}`}</strong>
                      </li>
                    ))}
                  </ul>
                  {leader && total > 0 && (
                    <p className="mt-2 text-sm font-semibold">
                      Leading: {leader.full} — {leader.value} ({pct(leader.value)})
                    </p>
                  )}
                  {suppressed > 0 && <SuppressionNote className="mt-2" />}
                  <p className="sr-only">
                    {prompt}: {data.map((d) => `${d.full} ${d.value ?? "suppressed"}`).join("; ")}.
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
            // Same absent-row-means-zero rule as choices: a missing rating
            // bucket got no votes, it is not suppressed.
            return { name: String(v), value: found ? found.suppressed : 0, color: PALETTE[i % PALETTE.length] };
          });
          const suppressed = data.filter((d) => d.value === null).length;
          const visible = data.filter((d): d is typeof d & { value: number } => typeof d.value === "number");
          const leader = visible.length ? visible.reduce((a, b) => (b.value > a.value ? b : a)) : null;
          const avg =
            visible.length && visible.reduce((s, d) => s + d.value, 0) > 0
              ? (visible.reduce((s, d) => s + Number(d.name) * d.value, 0) /
                Math.max(1, visible.reduce((s, d) => s + d.value, 0))).toFixed(1)
              : null;
          return (
            <section key={q.id} className="card" aria-label={prompt}>
              <h2 className="font-bold text-nairobi-deep">{prompt}</h2>
              {suppressed === data.length ? (
                <p className="mt-2 text-sm text-muted-stone">{t(lang, "charts.notEnoughResponses")}</p>
              ) : (
                <>
              <div className="mt-3 h-56 min-w-0 max-w-full overflow-x-auto">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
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
                    {t(lang, "charts.ratingLabel", { n: d.name })}{" "}
                    <strong>{d.value === null ? <SuppressedValue /> : `${d.value}${pct(d.value) ? ` (${pct(d.value)})` : ""}`}</strong>
                  </li>
                ))}
              </ul>
              {avg !== null && (
                <p className="mt-2 text-sm font-semibold">Average rating: {avg} / 5{leader ? ` · Most common: ${leader.name}` : ""}</p>
              )}
              {suppressed > 0 && <SuppressionNote className="mt-2" />}
              <p className="sr-only">
                {prompt}: {data.map((d) => `rating ${d.name} ${d.value ?? "suppressed"}`).join("; ")}.
              </p>
                </>
              )}
            </section>
          );
        }
        return (
          <section key={q.id} className="card" aria-label={prompt}>
            <h2 className="font-bold text-nairobi-deep">{prompt}</h2>
            <p className="mt-2 text-sm text-muted-stone">{t(lang, "charts.writtenAnswersNote")}</p>
            <ul className="mt-2 space-y-1 text-sm">
              {aggregate.themes.length === 0 && <li>{t(lang, "charts.noThemesYet")}</li>}
              {aggregate.themes.map((th) => (
                <li key={th.slug}>
                  {th.displayName}: <strong>{th.n === null ? <SuppressedValue /> : th.n}</strong>
                </li>
              ))}
            </ul>
            {aggregate.themes.some((th) => th.n === null) && <SuppressionNote className="mt-2" />}
          </section>
        );
      })}

      <section className="card" aria-label="Demographic breakdown">
        <h2 className="font-bold text-nairobi-deep">{t(lang, "charts.whoTookPart")}</h2>
        {aggregate.demographicBreakdown.length === 0 && (
          <p className="mt-2 text-sm text-muted-stone">{t(lang, "charts.noBreakdownYet")}</p>
        )}
        {(["constituency", "ward", "age_band", "gender"] as const).map((dim) => {
          const rows = aggregate.demographicBreakdown
            .filter((d) => d.dimension === dim)
            .sort((a, b) => (b.n ?? -1) - (a.n ?? -1));
          if (rows.length === 0) return null;
          const allSuppressed = rows.every((r) => r.n === null);
          if (allSuppressed) return null;
          const label =
            dim === "constituency" ? "By constituency"
            : dim === "ward" ? "By ward"
            : dim === "age_band" ? "By age"
            : "By gender";
          return (
            <div key={dim} className="mt-3">
              <h3 className="text-sm font-bold">{label}</h3>
              <ul className="mt-1 space-y-1 text-sm">
                {rows.map((d, i) => (
                  <li key={`${d.key}-${i}`}>
                    {d.key} —{" "}
                    <strong>{d.n === null ? <SuppressedValue /> : `${d.n}${pct(d.n) ? ` (${pct(d.n)})` : ""}`}</strong>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        {aggregate.demographicBreakdown.some((d) => d.n === null) && <SuppressionNote className="mt-2" />}
      </section>
    </div>
  );
}
