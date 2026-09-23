import React from "react";
import "./pdf-fonts";
import { Document, Page, Text, View, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import type { CombinedReportData } from "./report-data";
import type { Outlook, Recommendation, ProbabilityReport } from "./outlook";

/**
 * .pdf buffer builder (@react-pdf/renderer, server-side only — never rendered
 * to the DOM). Built-in Helvetica only: no Font.register network fetch inside
 * a Netlify function.
 *
 * Privacy: same contract as the DOCX builder — null renders as an em-dash
 * with a footnote, 0 renders as 0.
 */

const BRAND = {
  deep: "#0A2342",
  orange: "#EA580C",
  sand: "#F5F0E8",
  stone: "#66736D",
  pink: "#ED177F",
};

const styles = StyleSheet.create({
  page: { padding: 36, fontFamily: "Helvetica", fontSize: 10, color: "#222" },
  title: { fontSize: 22, color: BRAND.deep, marginBottom: 4 },
  subtitle: { fontSize: 10, color: BRAND.stone, marginBottom: 8 },
  method: { fontSize: 9, color: BRAND.stone, marginBottom: 12 },
  h1: { fontSize: 15, color: BRAND.deep, marginTop: 16, marginBottom: 6 },
  h2: { fontSize: 12, color: BRAND.orange, marginTop: 10, marginBottom: 4 },
  para: { marginBottom: 6, lineHeight: 1.4 },
  row: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#ddd", paddingVertical: 3, alignItems: "center" },
  cellLabel: { flex: 3, paddingRight: 6 },
  cellCount: { flex: 1, textAlign: "right" },
  cellBarHeader: { flex: 2 },
  headerRow: { flexDirection: "row", paddingVertical: 3, backgroundColor: BRAND.sand, alignItems: "center" },
  // Horizontal bar charts (share/probability visualisation).
  barTrack: { flex: 2, height: 8, backgroundColor: "#ECE7DD", borderRadius: 4, overflow: "hidden", marginHorizontal: 6 },
  barFill: { height: 8, backgroundColor: BRAND.orange },
  barFillSoft: { height: 8, backgroundColor: BRAND.pink },
  scoreRow: { flexDirection: "row", paddingVertical: 3, alignItems: "center" },
  // KPI summary cards at the top of the report.
  kpiRow: { flexDirection: "row", marginTop: 10, marginBottom: 12 },
  kpi: { flex: 1, backgroundColor: BRAND.sand, borderRadius: 6, padding: 10, marginRight: 8 },
  kpiValue: { fontSize: 20, color: BRAND.deep, fontWeight: 700 },
  kpiLabel: { fontSize: 7, color: BRAND.stone, marginTop: 2 },
  probCard: { marginBottom: 12, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: "#ddd" },
  footnote: { fontSize: 8, color: BRAND.stone, marginTop: 12 },
  badge: { color: BRAND.pink, fontSize: 9 },
});

function fmt(n: number | null): string {
  return n === null ? "—" : String(n);
}

function pct(n: number | null, total: number): string {
  if (n === null || total <= 0) return "—";
  return `${Math.round((n / total) * 100)}%`;
}

function leaderLine(
  cells: { label: string; count: number | null }[],
  total: number
): string | null {
  const visible = cells.filter((c): c is typeof c & { count: number } => typeof c.count === "number");
  if (visible.length === 0 || total <= 0) return null;
  const top = visible.reduce((a, b) => (b.count > a.count ? b : a));
  if (top.count <= 0) return null;
  return `Leading: ${top.label} — ${top.count} (${pct(top.count, total)})`;
}

/** Bar width style for a share of `total`; suppressed cells draw nothing. */
function shareWidth(count: number | null, total: number): { width: string } | { width: number } {
  if (count === null || total <= 0 || count <= 0) return { width: 0 };
  return { width: `${Math.min(100, Math.round((count / total) * 100))}%` };
}

function ReportDoc({
  data,
  summary,
  outlook,
  probabilities,
}: {
  data: CombinedReportData;
  summary: { summary: string; source: "ai" | "fallback"; recommendations?: Recommendation[] };
  outlook?: Outlook | null;
  probabilities?: ProbabilityReport | null;
}) {
  const date = data.generatedAt.slice(0, 10);
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Sauti Mtaani Nairobi — Combined Report</Text>
        <Text style={styles.subtitle}>Office of the Nairobi Woman Representative · {date}</Text>
        <Text style={styles.method}>{data.methodology}</Text>
        <View style={styles.kpiRow}>
          <View style={styles.kpi}>
            <Text style={styles.kpiValue}>{data.totals.polls}</Text>
            <Text style={styles.kpiLabel}>POLLS INCLUDED</Text>
          </View>
          <View style={styles.kpi}>
            <Text style={styles.kpiValue}>{data.totals.acceptedResponses}</Text>
            <Text style={styles.kpiLabel}>ACCEPTED RESPONSES</Text>
          </View>
          <View style={styles.kpi}>
            <Text style={styles.kpiValue}>{outlook && outlook.index !== null ? `${outlook.index}` : "—"}</Text>
            <Text style={styles.kpiLabel}>SENTIMENT INDEX{outlook && outlook.index !== null ? ` · ${outlook.band.toUpperCase()}` : ""}</Text>
          </View>
        </View>
        <Text style={styles.h1}>Executive summary</Text>
        <Text style={styles.para}>
          {summary.source === "ai"
            ? "AI-drafted, reviewed by staff before circulation. "
            : "Generated from aggregate counts. "}
        </Text>
        {summary.summary.split("\n\n").map((p, i) => (
          <Text key={i} style={styles.para}>
            {p}
          </Text>
        ))}
        <Text style={styles.h1}>Totals</Text>
        <Text style={styles.para}>
          {data.totals.polls} polls · {data.totals.acceptedResponses} accepted responses
        </Text>
        {outlook ? (
          <View>
            <Text style={styles.h1}>Performance outlook</Text>
            {outlook.index !== null ? (
              <View style={styles.scoreRow}>
                <Text style={styles.cellLabel}>Resident sentiment index ({outlook.band})</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${outlook.index}%` }]} />
                </View>
                <Text style={styles.cellCount}>{outlook.index}/100</Text>
              </View>
            ) : (
              <Text style={styles.para}>Resident sentiment index: insufficient publishable data</Text>
            )}
            <Text style={styles.method}>{outlook.method}</Text>
            {outlook.perPoll.map((p, i) => (
              <View key={i} style={styles.scoreRow}>
                <Text style={styles.cellLabel}>{p.pollTitle}</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, p.score !== null && p.score > 0 ? { width: `${p.score}%` } : { width: 0 }]} />
                </View>
                <Text style={styles.cellCount}>{p.score === null ? "insufficient data" : `${p.score}/100`}</Text>
              </View>
            ))}
          </View>
        ) : null}
        {(summary.recommendations ?? []).length > 0 ? (
          <View>
            <Text style={styles.h1}>Actionable Recommendations</Text>
            {(summary.recommendations ?? []).map((r, i) => (
              <Text key={i} style={styles.para}>
                <Text style={{ fontWeight: 700, color: r.action === "improve" ? BRAND.orange : BRAND.deep }}>
                  [{r.action.toUpperCase()}]
                </Text>{" "}
                <Text style={{ fontWeight: 700 }}>{r.area}:</Text> {r.reason}
              </Text>
            ))}
          </View>
        ) : null}
        {probabilities && probabilities.entries.length > 0 ? (
          <View>
            <Text style={styles.h1}>Probability scores</Text>
            <Text style={styles.method}>{probabilities.note}</Text>
            {probabilities.headline ? (
              <Text style={styles.para}>
                Headline race: &ldquo;{probabilities.headline.prompt}&rdquo; — {probabilities.headline.leader ?? "no leader yet"} at {probabilities.headline.leaderProbability}% ({probabilities.headline.totalVotes} published votes, {probabilities.headline.confidence} confidence, margin {probabilities.headline.margin}).
              </Text>
            ) : null}
            {probabilities.entries.map((e, i) => (
              <View key={i} style={styles.probCard}>
                <Text style={styles.h2}>
                  {e.pollTitle} — {e.prompt}
                </Text>
                <Text style={styles.method}>
                  {e.totalVotes} published votes · {e.confidence} confidence
                  {e.leader ? ` · leader: ${e.leader} (${e.leaderProbability}%)` : ""}
                </Text>
                {e.rows
                  .filter((r) => r.count !== null)
                  .sort((a, b) => (b.count as number) - (a.count as number))
                  .map((r, j) => (
                    <View key={j} style={styles.scoreRow}>
                      <Text style={styles.cellLabel}>{r.label}</Text>
                      <View style={styles.barTrack}>
                        <View style={[styles.barFillSoft, { width: `${r.probability}%` }]} />
                      </View>
                      <Text style={styles.cellCount}>{r.count} · {r.probability}%</Text>
                    </View>
                  ))}
              </View>
            ))}
          </View>
        ) : null}
      </Page>
      {data.polls.map((poll) => (
        <Page key={poll.pollId} size="A4" style={{ ...styles.page, paddingTop: 36 }} break>
          <Text style={styles.title}>{poll.title}</Text>
          {poll.isNgaaf ? <Text style={styles.badge}>NGAAF</Text> : null}
          <Text style={styles.subtitle}>
            Accepted responses: {poll.acceptedCount} · Status: {poll.status}
          </Text>
          {poll.questions.map((q) => (
            <View key={q.questionId}>
              <Text style={styles.h2}>{q.prompt}</Text>
              {q.choices.length > 0 ? (
                <View>
                  <View style={styles.headerRow}>
                    <Text style={styles.cellLabel}>Option</Text>
                    <Text style={styles.cellBarHeader}>Share of responses</Text>
                    <Text style={styles.cellCount}>Count</Text>
                    <Text style={styles.cellCount}>Share</Text>
                  </View>
                  {q.choices.map((c, i) => (
                    <View key={i} style={styles.row}>
                      <Text style={styles.cellLabel}>{c.label}</Text>
                      <View style={styles.barTrack}>
                        <View style={[styles.barFill, shareWidth(c.count, poll.acceptedCount)]} />
                      </View>
                      <Text style={styles.cellCount}>{fmt(c.count)}</Text>
                      <Text style={styles.cellCount}>{pct(c.count, poll.acceptedCount)}</Text>
                    </View>
                  ))}
                  {leaderLine(q.choices, poll.acceptedCount) ? (
                    <Text style={styles.para}>{leaderLine(q.choices, poll.acceptedCount)}</Text>
                  ) : null}
                </View>
              ) : null}
              {q.ratings.length > 0 ? (
                <View>
                  <View style={styles.headerRow}>
                    <Text style={styles.cellLabel}>Rating</Text>
                    <Text style={styles.cellBarHeader}>Share of responses</Text>
                    <Text style={styles.cellCount}>Count</Text>
                    <Text style={styles.cellCount}>Share</Text>
                  </View>
                  {q.ratings.map((r) => (
                    <View key={r.value} style={styles.row}>
                      <Text style={styles.cellLabel}>{String(r.value)}</Text>
                      <View style={styles.barTrack}>
                        <View style={[styles.barFill, shareWidth(r.count, poll.acceptedCount)]} />
                      </View>
                      <Text style={styles.cellCount}>{fmt(r.count)}</Text>
                      <Text style={styles.cellCount}>{pct(r.count, poll.acceptedCount)}</Text>
                    </View>
                  ))}
                  {leaderLine(
                    q.ratings.map((r) => ({ label: `Rating ${r.value}`, count: r.count })),
                    poll.acceptedCount
                  ) ? (
                    <Text style={styles.para}>
                      {leaderLine(
                        q.ratings.map((r) => ({ label: `Rating ${r.value}`, count: r.count })),
                        poll.acceptedCount
                      )}
                    </Text>
                  ) : null}
                </View>
              ) : null}
            </View>
          ))}
          {poll.demographics.filter((d) => d.dimension === "constituency" && d.count !== null).length > 0 ? (
            <View>
              <Text style={styles.h2}>By constituency</Text>
              {poll.demographics
                .filter((d) => d.dimension === "constituency" && d.count !== null)
                .map((d, i) => (
                  <View key={i} style={styles.row}>
                    <Text style={styles.cellLabel}>{d.key}</Text>
                    <Text style={styles.cellCount}>{fmt(d.count)}</Text>
                    <Text style={styles.cellCount}>{pct(d.count, poll.acceptedCount)}</Text>
                  </View>
                ))}
            </View>
          ) : null}
          {poll.demographics.filter((d) => (d.dimension === "age_band" || d.dimension === "gender") && d.count !== null).length > 0 ? (
            <View>
              <Text style={styles.h2}>Who took part</Text>
              {poll.demographics
                .filter((d) => (d.dimension === "age_band" || d.dimension === "gender") && d.count !== null)
                .map((d, i) => (
                  <View key={i} style={styles.row}>
                    <Text style={styles.cellLabel}>{d.key}</Text>
                    <Text style={styles.cellCount}>{fmt(d.count)}</Text>
                    <Text style={styles.cellCount}>{pct(d.count, poll.acceptedCount)}</Text>
                  </View>
                ))}
            </View>
          ) : null}
          {poll.themes.length > 0 ? (
            <View>
              <Text style={styles.h2}>Open-text themes (staff-reviewed counts only)</Text>
              {poll.themes.map((t, i) => (
                <View key={i} style={styles.row}>
                  <Text style={styles.cellLabel}>{t.displayName}</Text>
                  <Text style={styles.cellCount}>{fmt(t.count)}</Text>
                </View>
              ))}
            </View>
          ) : null}
          <Text style={styles.footnote}>
            — Hidden to protect privacy (fewer than {data.suppressionThreshold} responses). 0 means genuinely no responses.
          </Text>
        </Page>
      ))}
      <Page size="A4" style={styles.page} break>
        <Text style={styles.h1}>Methodology &amp; suppression</Text>
        <Text style={styles.para}>
          {data.methodology} Cells with fewer than {data.suppressionThreshold} responses are hidden to protect privacy (shown as —). 0 means
          genuinely no responses. Data controller: {data.controllerName}.
        </Text>
      </Page>
    </Document>
  );
}

export async function buildPdfReport(
  data: CombinedReportData,
  summary: { summary: string; source: "ai" | "fallback"; recommendations?: Recommendation[] },
  outlook?: Outlook | null,
  probabilities?: ProbabilityReport | null
): Promise<Buffer> {
  const buf = await renderToBuffer(<ReportDoc data={data} summary={summary} outlook={outlook} probabilities={probabilities} />);
  return Buffer.from(buf);
}
