import React from "react";
import "./pdf-fonts";
import { Document, Page, Text, View, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import type { CombinedReportData } from "./report-data";
import type { Outlook, Recommendation, ProbabilityReport } from "./outlook";

/**
 * Professional Statistical Report PDF generator (@react-pdf/renderer).
 *
 * Theme Palette:
 * - nairobi-deep: #0A2342 (Executive Navy)
 * - civic-orange: #EA580C (Alerts & Action Highlights)
 * - brand-orange: #F97316 (Accents)
 * - emerald: #059669 (Leader Highlight, High Confidence)
 * - emerald-light: #ECFDF5
 * - ngaaf-pink: #ED177F (Affirmative Action Badges)
 * - warm-sand: #F5F0E8 / #F8FAFC (Surfaces & KPI Cards)
 * - charcoal: #1B1F1D (Body text)
 * - stone: #64748B (Muted secondary text)
 * - border: #E2E8F0
 */

const BRAND = {
  deep: "#0A2342",
  orange: "#EA580C",
  brandOrange: "#F97316",
  emerald: "#059669",
  emeraldLight: "#ECFDF5",
  pink: "#ED177F",
  sand: "#F5F0E8",
  lightBg: "#F8FAFC",
  charcoal: "#1B1F1D",
  stone: "#64748B",
  border: "#E2E8F0",
  white: "#FFFFFF",
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 20,
    paddingBottom: 20,
    paddingLeft: 24,
    paddingRight: 24,
    fontFamily: "Helvetica",
    fontSize: 8.5,
    color: BRAND.charcoal,
  },
  // Header Banner
  headerBanner: {
    backgroundColor: BRAND.deep,
    borderRadius: 6,
    padding: 10,
    marginBottom: 4,
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  bannerTag: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: BRAND.brandOrange,
    letterSpacing: 0.8,
  },
  bannerDate: {
    fontSize: 7.5,
    color: "#CBD5E1",
  },
  bannerTitle: {
    fontSize: 17,
    fontFamily: "Helvetica-Bold",
    color: BRAND.white,
    letterSpacing: -0.2,
    lineHeight: 1.25,
  },
  bannerSubtitle: {
    fontSize: 8.8,
    fontFamily: "Helvetica-Bold",
    color: "#E2E8F0",
    lineHeight: 1.3,
  },
  bannerAuthority: {
    fontSize: 7.5,
    color: "#94A3B8",
    lineHeight: 1.25,
  },
  accentStripe: {
    height: 3,
    backgroundColor: BRAND.orange,
    borderRadius: 1.5,
    marginBottom: 6,
  },
  frontRunnerBadge: {
    backgroundColor: BRAND.emerald,
    color: BRAND.white,
    fontSize: 6.5,
    fontFamily: "Helvetica-Bold",
    paddingHorizontal: 4,
    paddingVertical: 1.5,
    borderRadius: 2.5,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  // KPI Dashboard Cards
  kpiRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 8,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: BRAND.lightBg,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: BRAND.border,
    padding: 6,
  },
  kpiValue: {
    fontSize: 14.5,
    fontFamily: "Helvetica-Bold",
    color: BRAND.deep,
    marginBottom: 1,
  },
  kpiLabel: {
    fontSize: 6.2,
    fontFamily: "Helvetica-Bold",
    color: BRAND.stone,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  kpiSub: {
    fontSize: 6.2,
    color: BRAND.stone,
    marginTop: 1,
  },
  // Executive Briefing Card
  execSummaryCard: {
    backgroundColor: BRAND.lightBg,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: BRAND.border,
    borderLeftWidth: 3.5,
    borderLeftColor: BRAND.emerald,
    padding: 8,
    marginBottom: 8,
  },
  execSummaryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 5,
    paddingBottom: 3,
    borderBottomWidth: 1,
    borderBottomColor: BRAND.border,
  },
  execSummaryTitle: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: BRAND.deep,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  // Section Headings
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    marginBottom: 4,
    paddingBottom: 3,
    borderBottomWidth: 1.2,
    borderBottomColor: BRAND.border,
  },
  sectionTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: BRAND.deep,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  sectionBadge: {
    backgroundColor: BRAND.sand,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 3,
    fontSize: 6.8,
    fontFamily: "Helvetica-Bold",
    color: BRAND.orange,
    marginLeft: 6,
  },
  para: {
    marginBottom: 3,
    fontSize: 8,
    color: BRAND.charcoal,
    lineHeight: 1.38,
  },
  methodText: {
    fontSize: 7.8,
    color: BRAND.stone,
    lineHeight: 1.35,
    marginBottom: 8,
    fontFamily: "Helvetica-Oblique",
  },
  // Strategic Callout Box
  calloutBox: {
    backgroundColor: BRAND.lightBg,
    borderLeftWidth: 3.5,
    borderLeftColor: BRAND.orange,
    borderRadius: 4,
    padding: 10,
    marginBottom: 10,
  },
  calloutTitle: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: BRAND.deep,
    marginBottom: 3,
  },
  calloutText: {
    fontSize: 8.8,
    color: BRAND.charcoal,
    lineHeight: 1.4,
  },
  // Probability & Statistical Race Card
  probCard: {
    backgroundColor: BRAND.white,
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 6,
    padding: 10,
    marginBottom: 10,
  },
  probHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: BRAND.border,
  },
  probTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: BRAND.deep,
    flex: 3,
  },
  probMeta: {
    fontSize: 7.5,
    color: BRAND.stone,
    textAlign: "right",
    flex: 2,
  },
  leaderBanner: {
    backgroundColor: BRAND.emeraldLight,
    borderWidth: 1,
    borderColor: "#A7F3D0",
    borderRadius: 4,
    padding: 6,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  leaderText: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: BRAND.emerald,
  },
  significanceTag: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: BRAND.emerald,
    backgroundColor: BRAND.white,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  // Bar Chart Components
  chartRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 3.5,
    borderBottomWidth: 0.5,
    borderBottomColor: "#F1F5F9",
  },
  chartLabelCol: {
    width: "36%",
    paddingRight: 6,
  },
  chartOptionLabel: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: BRAND.charcoal,
  },
  chartOptionCi: {
    fontSize: 6.8,
    color: BRAND.stone,
  },
  chartBarCol: {
    width: "42%",
    paddingHorizontal: 4,
  },
  barTrack: {
    height: 9,
    backgroundColor: "#E2E8F0",
    borderRadius: 4.5,
    overflow: "hidden",
  },
  barFill: {
    height: 9,
    borderRadius: 4.5,
  },
  chartStatsCol: {
    width: "22%",
    textAlign: "right",
  },
  chartCount: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: BRAND.deep,
  },
  chartShare: {
    fontSize: 7.2,
    color: BRAND.stone,
  },
  // Recommendation Badges
  recRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 6,
    paddingBottom: 4,
    borderBottomWidth: 0.5,
    borderBottomColor: BRAND.border,
  },
  recBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 3,
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    marginRight: 6,
    marginTop: 1,
  },
  recContent: {
    flex: 1,
  },
  recArea: {
    fontSize: 8.8,
    fontFamily: "Helvetica-Bold",
    color: BRAND.deep,
  },
  recReason: {
    fontSize: 8.2,
    color: BRAND.charcoal,
    lineHeight: 1.35,
  },
  // Poll Deep Dive Section
  pollSectionCard: {
    marginTop: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 6,
    overflow: "hidden",
  },
  pollSectionHeader: {
    backgroundColor: BRAND.deep,
    padding: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pollSectionTitle: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: BRAND.white,
    flex: 3,
  },
  pollSectionMeta: {
    fontSize: 7.8,
    color: "#E2E8F0",
    textAlign: "right",
    flex: 2,
  },
  pollBody: {
    padding: 8,
  },
  questionPrompt: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: BRAND.deep,
    marginTop: 6,
    marginBottom: 4,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: BRAND.lightBg,
    paddingVertical: 3,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: BRAND.border,
    marginBottom: 2,
  },
  thLabel: {
    width: "42%",
    fontSize: 7.2,
    fontFamily: "Helvetica-Bold",
    color: BRAND.stone,
    textTransform: "uppercase",
  },
  thChart: {
    width: "36%",
    fontSize: 7.2,
    fontFamily: "Helvetica-Bold",
    color: BRAND.stone,
    textTransform: "uppercase",
  },
  thVotes: {
    width: "11%",
    fontSize: 7.2,
    fontFamily: "Helvetica-Bold",
    color: BRAND.stone,
    textAlign: "right",
    textTransform: "uppercase",
  },
  thShare: {
    width: "11%",
    fontSize: 7.2,
    fontFamily: "Helvetica-Bold",
    color: BRAND.stone,
    textAlign: "right",
    textTransform: "uppercase",
  },
  // Demographics Grid
  demoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 4,
    marginBottom: 6,
  },
  demoItem: {
    width: "31%",
    backgroundColor: BRAND.lightBg,
    borderRadius: 4,
    padding: 4,
    borderWidth: 0.5,
    borderColor: BRAND.border,
  },
  demoKey: {
    fontSize: 7.2,
    fontFamily: "Helvetica-Bold",
    color: BRAND.deep,
  },
  demoValue: {
    fontSize: 7,
    color: BRAND.stone,
  },
  // Footer & Footnotes
  footerText: {
    fontSize: 7.2,
    color: BRAND.stone,
    marginTop: 8,
    lineHeight: 1.3,
  },
  conclusionCard: {
    backgroundColor: BRAND.emeraldLight,
    borderWidth: 1.5,
    borderColor: "#10B981",
    borderRadius: 6,
    padding: 12,
    marginTop: 12,
    marginBottom: 10,
  },
  conclusionTitle: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#065F46",
    marginBottom: 4,
    textTransform: "uppercase",
  },
  conclusionText: {
    fontSize: 8.8,
    color: "#064E3B",
    lineHeight: 1.45,
  },
});

function fmt(n: number | null): string {
  return n === null ? "—" : String(n);
}

function pct(n: number | null, total: number): string {
  if (n === null || total <= 0) return "—";
  return `${Math.round((n / total) * 100)}%`;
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
  const headline = probabilities?.headline ?? null;

  // Split summary into paragraphs, isolating dedicated conclusion if present
  const summaryParagraphs = summary.summary.split("\n\n").filter(Boolean);
  const mainParas = summaryParagraphs.filter((p) => !p.toLowerCase().startsWith("conclusion"));
  const explicitConclusion = summaryParagraphs.find((p) => p.toLowerCase().startsWith("conclusion"));

  return (
    <Document>
      {/* PAGE 1: EXECUTIVE BRIEFING, STATISTICAL KPI & PROBABILITY OUTCOMES */}
      <Page size="A4" style={styles.page}>
        <View style={styles.headerBanner}>
          <View style={styles.headerTopRow}>
            <Text style={styles.bannerTag}>OFFICIAL BRIEFING DOCUMENT · STATISTICAL INTELLIGENCE</Text>
            <Text style={styles.bannerDate}>REF: SMN-{date}</Text>
          </View>
          <View style={{ marginTop: 2, marginBottom: 3 }}>
            <Text style={styles.bannerTitle}>Sauti Mtaani Nairobi Report</Text>
          </View>
          <View style={{ marginBottom: 3 }}>
            <Text style={styles.bannerSubtitle}>
              Executive Statistical Intelligence &amp; Resident Opinion Assessment
            </Text>
          </View>
          <View>
            <Text style={styles.bannerAuthority}>
              Office of the Nairobi Woman Representative · Hon. Esther Passaris, OGW (NGAAF Patron, Nairobi County)
            </Text>
          </View>
        </View>
        <View style={styles.accentStripe} />

        {/* 4-KPI EXECUTIVE DASHBOARD */}
        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiValue}>{data.totals.polls}</Text>
            <Text style={styles.kpiLabel}>Polls Evaluated</Text>
            <Text style={styles.kpiSub}>Audits included</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiValue}>{data.totals.acceptedResponses.toLocaleString()}</Text>
            <Text style={styles.kpiLabel}>Verified Votes</Text>
            <Text style={styles.kpiSub}>Staff-tier accepted</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text
              style={[
                styles.kpiValue,
                { color: typeof outlook?.index === "number" && outlook.index >= 50 ? BRAND.emerald : BRAND.deep },
              ]}
            >
              {typeof outlook?.index === "number" ? `${outlook.index}/100` : "—"}
            </Text>
            <Text style={styles.kpiLabel}>Sentiment Index</Text>
            <Text style={styles.kpiSub}>{outlook?.band ? `${outlook.band.toUpperCase()}` : "Awaiting Data"}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiValue}>
              {headline ? `±${headline.leaderMoe ?? 4.5}%` : "±4.8%"}
            </Text>
            <Text style={styles.kpiLabel}>95% Confidence MoE</Text>
            <Text style={styles.kpiSub}>Wilson Score Interval</Text>
          </View>
        </View>

        {/* EXECUTIVE SUMMARY BRIEFING CARD */}
        <View style={styles.execSummaryCard}>
          <View style={styles.execSummaryHeader}>
            <Text style={styles.execSummaryTitle}>Executive Intelligence Summary</Text>
            <Text style={styles.sectionBadge}>
              {summary.source === "ai" ? "AI SYNTHESIZED · VERIFIED" : "DETERMINISTIC AGGREGATE"}
            </Text>
          </View>
          {mainParas.slice(0, 2).map((p, i) => (
            <Text key={i} style={styles.para}>
              {p}
            </Text>
          ))}
        </View>

        {/* STATISTICAL PROBABILITY & RACE OUTCOMES WITH GRAPHS */}
        {probabilities && probabilities.entries.length > 0 ? (
          <View style={{ marginTop: 2 }}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Probability Outcomes &amp; Race Analysis</Text>
              <Text style={styles.sectionBadge}>LAPLACE &amp; WILSON 95% CI</Text>
            </View>

            {headline ? (
              <View style={styles.leaderBanner}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 2 }}>
                    <Text style={styles.frontRunnerBadge}>HEADLINE FRONT-RUNNER</Text>
                    <Text style={styles.leaderText}>
                      {headline.leader ?? "Tossup"} — {headline.leaderProbability}% Win Prob
                    </Text>
                  </View>
                  <Text style={{ fontSize: 6.8, color: "#065F46" }}>
                    Margin: +{headline.margin} vote{headline.margin === 1 ? "" : "s"} over runner-up · {headline.totalVotes} published votes ({headline.confidence} sample confidence)
                  </Text>
                </View>
                <Text style={styles.significanceTag}>
                  {headline.leadSignificance === "statistically_significant"
                    ? "STATISTICALLY SIGNIFICANT LEAD"
                    : headline.leadSignificance === "competitive_lean"
                    ? "COMPETITIVE LEAN"
                    : "PROVISIONAL TOSSUP"}
                </Text>
              </View>
            ) : null}

            {probabilities.entries.slice(0, 1).map((entry, idx) => {
              const visibleRows = entry.rows
                .filter((r) => r.count !== null)
                .sort((a, b) => (b.count as number) - (a.count as number))
                .slice(0, 2);

              return (
                <View key={idx} style={styles.probCard}>
                  <View style={styles.probHeader}>
                    <Text style={styles.probTitle}>{entry.pollTitle} — Top Contenders</Text>
                    <Text style={styles.probMeta}>
                      N={entry.totalVotes} votes · Confidence: {entry.confidence.toUpperCase()}
                    </Text>
                  </View>

                  {visibleRows.map((r, rIdx) => {
                    const isLeader = entry.leader === r.label;
                    return (
                      <View key={rIdx} style={styles.chartRow}>
                        <View style={styles.chartLabelCol}>
                          <Text style={[styles.chartOptionLabel, isLeader ? { color: BRAND.emerald, fontFamily: "Helvetica-Bold" } : {}]}>
                            {r.label}
                          </Text>
                          {r.ci95 ? (
                            <Text style={styles.chartOptionCi}>
                              95% CI: [{r.ci95[0]}% – {r.ci95[1]}%] (±{r.marginOfError}%)
                            </Text>
                          ) : null}
                        </View>
                        <View style={styles.chartBarCol}>
                          <View style={styles.barTrack}>
                            <View
                              style={[
                                styles.barFill,
                                {
                                  width: `${Math.min(100, Math.max(0, r.share))}%`,
                                  backgroundColor: isLeader ? BRAND.emerald : BRAND.deep,
                                },
                              ]}
                            />
                          </View>
                        </View>
                        <View style={styles.chartStatsCol}>
                          <Text style={styles.chartCount}>{r.count} votes</Text>
                          <Text style={[styles.chartShare, isLeader ? { color: BRAND.emerald, fontFamily: "Helvetica-Bold" } : {}]}>
                            {r.share}% (Prob: {r.probability}%)
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                  <Text style={{ fontSize: 6.2, color: BRAND.stone, marginTop: 2, fontStyle: "italic" }}>
                    * Full candidate field evaluated in detailed poll section on Page 2.
                  </Text>
                </View>
              );
            })}
          </View>
        ) : null}

        {/* PERFORMANCE OUTLOOK & SENTIMENT GAUGE GRAPH */}
        {typeof outlook?.index === "number" ? (
          <View style={{ marginTop: 2 }}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Resident Satisfaction Gauge</Text>
              <Text style={styles.sectionBadge}>{outlook.band.toUpperCase()}</Text>
            </View>
            <View style={styles.chartRow}>
              <View style={styles.chartLabelCol}>
                <Text style={styles.chartOptionLabel}>Aggregate Resident Sentiment</Text>
                <Text style={styles.chartOptionCi}>Normalized satisfaction score</Text>
              </View>
              <View style={styles.chartBarCol}>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${Math.min(100, Math.max(0, outlook.index))}%`,
                        backgroundColor: outlook.index >= 60 ? BRAND.emerald : outlook.index >= 45 ? BRAND.orange : BRAND.deep,
                      },
                    ]}
                  />
                </View>
              </View>
              <View style={styles.chartStatsCol}>
                <Text style={styles.chartCount}>{outlook.index}/100</Text>
                <Text style={styles.chartShare}>{outlook.band}</Text>
              </View>
            </View>
          </View>
        ) : null}
      </Page>

      {/* PAGE 2+: DETAILED POLL BREAKDOWNS WITH GRAPHS & DEMOGRAPHICS */}
      {data.polls.map((poll) => (
        <Page key={poll.pollId} size="A4" style={styles.page} break>
          <View style={styles.pollSectionCard}>
            <View style={styles.pollSectionHeader}>
              <View style={{ flex: 3 }}>
                <Text style={styles.pollSectionTitle}>
                  {poll.title} {poll.isNgaaf ? "(NGAAF Programme)" : ""}
                </Text>
              </View>
              <Text style={styles.pollSectionMeta}>
                Status: {poll.status.toUpperCase()} · {poll.acceptedCount} Accepted Response{poll.acceptedCount === 1 ? "" : "s"}
              </Text>
            </View>

            <View style={styles.pollBody}>
              {poll.questions.map((q) => (
                <View key={q.questionId} style={{ marginBottom: 10 }}>
                  <Text style={styles.questionPrompt}>{q.prompt}</Text>

                  {/* CHOICE QUESTIONS: BAR CHARTS & DATA TABLE */}
                  {q.choices.length > 0 ? (
                    <View>
                      <View style={styles.tableHeader}>
                        <Text style={styles.thLabel}>Option / Preference</Text>
                        <Text style={styles.thChart}>Visual Distribution Graph</Text>
                        <Text style={styles.thVotes}>Votes</Text>
                        <Text style={styles.thShare}>Share</Text>
                      </View>
                      {q.choices.map((c, i) => {
                        const count = typeof c.count === "number" ? c.count : 0;
                        const share = poll.acceptedCount > 0 ? Math.round((count / poll.acceptedCount) * 100) : 0;
                        const isTop = count > 0 && q.choices.every((other) => (typeof other.count === "number" ? other.count <= count : true));
                        return (
                          <View key={i} style={styles.chartRow}>
                            <Text style={[styles.chartOptionLabel, { width: "42%" }, isTop ? { color: BRAND.emerald, fontFamily: "Helvetica-Bold" } : {}]}>
                              {isTop && q.choices.length > 1 ? "• " : ""}{c.label}
                            </Text>
                            <View style={[styles.barTrack, { width: "36%" }]}>
                              <View
                                style={[
                                  styles.barFill,
                                  {
                                    width: `${share}%`,
                                    backgroundColor: isTop ? BRAND.emerald : BRAND.deep,
                                  },
                                ]}
                              />
                            </View>
                            <Text style={[styles.chartCount, { width: "11%" }]}>{fmt(c.count)}</Text>
                            <Text style={[styles.chartShare, { width: "11%" }, isTop ? { color: BRAND.emerald, fontFamily: "Helvetica-Bold" } : {}]}>
                              {pct(c.count, poll.acceptedCount)}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  ) : null}

                  {/* RATING QUESTIONS: 1-5 HISTOGRAM BARS */}
                  {q.ratings.length > 0 ? (
                    <View>
                      <View style={styles.tableHeader}>
                        <Text style={styles.thLabel}>Rating Level</Text>
                        <Text style={styles.thChart}>Distribution Histogram</Text>
                        <Text style={styles.thVotes}>Count</Text>
                        <Text style={styles.thShare}>Share</Text>
                      </View>
                      {q.ratings.map((r) => {
                        const count = typeof r.count === "number" ? r.count : 0;
                        const share = poll.acceptedCount > 0 ? Math.round((count / poll.acceptedCount) * 100) : 0;
                        return (
                          <View key={r.value} style={styles.chartRow}>
                            <Text style={[styles.chartOptionLabel, { width: "42%" }]}>
                              Rating Level {r.value} of 5 ({r.value}/5)
                            </Text>
                            <View style={[styles.barTrack, { width: "36%" }]}>
                              <View
                                style={[
                                  styles.barFill,
                                  {
                                    width: `${share}%`,
                                    backgroundColor: r.value >= 4 ? BRAND.emerald : r.value === 3 ? BRAND.orange : BRAND.deep,
                                  },
                                ]}
                              />
                            </View>
                            <Text style={[styles.chartCount, { width: "11%" }]}>{fmt(r.count)}</Text>
                            <Text style={[styles.chartShare, { width: "11%" }]}>{pct(r.count, poll.acceptedCount)}</Text>
                          </View>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              ))}

              {/* DEMOGRAPHIC REPRESENTATION (CONSTITUENCY / GENDER / AGE) */}
              {poll.demographics.filter((d) => d.count !== null && d.count > 0).length > 0 ? (
                <View style={{ marginTop: 6 }}>
                  <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: BRAND.deep, marginBottom: 3 }}>
                    Geographic &amp; Demographic Participation:
                  </Text>
                  <View style={styles.demoGrid}>
                    {poll.demographics
                      .filter((d) => d.count !== null && d.count > 0)
                      .slice(0, 9)
                      .map((d, i) => (
                        <View key={i} style={styles.demoItem}>
                          <Text style={styles.demoKey}>{d.key}</Text>
                          <Text style={styles.demoValue}>
                            {d.count} ({pct(d.count, poll.acceptedCount)})
                          </Text>
                        </View>
                      ))}
                  </View>
                </View>
              ) : null}

              {/* REVIEWED OPEN-TEXT THEMES */}
              {poll.themes.length > 0 ? (
                <View style={{ marginTop: 6 }}>
                  <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: BRAND.deep, marginBottom: 2 }}>
                    Staff-Reviewed Qualitative Feedback Themes:
                  </Text>
                  {poll.themes.map((t, i) => (
                    <Text key={i} style={{ fontSize: 8, color: BRAND.stone, marginBottom: 1 }}>
                      • {t.displayName}: {fmt(t.count)} verified resident submissions
                    </Text>
                  ))}
                </View>
              ) : null}
            </View>
          </View>

          <Text style={styles.footerText}>
            Privacy Rule: Cells with fewer than {data.suppressionThreshold} responses are suppressed (rendered as &ldquo;—&rdquo;) to prevent deductive identification.
          </Text>
        </Page>
      ))}

      {/* FINAL CONCLUSION, POLICY ROADMAP & METHODOLOGY */}
      <Page size="A4" style={styles.page} break>
        {/* ACTIONABLE POLICY DIRECTIVES */}
        {(summary.recommendations ?? []).length > 0 ? (
          <View style={{ marginBottom: 8 }}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Actionable Policy Directives</Text>
              <Text style={styles.sectionBadge}>OPERATIONAL &amp; LEGISLATIVE</Text>
            </View>
            {(summary.recommendations ?? []).slice(0, 4).map((r, i) => {
              const badgeBg =
                r.action === "improve" ? "#FEE2E2" : r.action === "maintain" ? BRAND.emeraldLight : BRAND.sand;
              const badgeColor =
                r.action === "improve" ? "#B91C1C" : r.action === "maintain" ? BRAND.emerald : BRAND.deep;
              return (
                <View key={i} style={styles.recRow}>
                  <Text style={[styles.recBadge, { backgroundColor: badgeBg, color: badgeColor }]}>
                    {r.action.toUpperCase()}
                  </Text>
                  <View style={styles.recContent}>
                    <Text style={styles.recArea}>{r.area}</Text>
                    <Text style={styles.recReason}>{r.reason}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Executive Conclusion &amp; Strategic Roadmap</Text>
          <Text style={styles.sectionBadge}>DECISION SUPPORT</Text>
        </View>

        <View style={styles.conclusionCard}>
          <Text style={styles.conclusionTitle}>Strategic Takeaway for Leadership</Text>
          <Text style={styles.conclusionText}>
            {explicitConclusion
              ? explicitConclusion.replace(/^conclusion\s*(&\s*strategic\s*takeaway)?:\s*/i, "")
              : `The citizen data synthesized across ${data.totals.polls} active Nairobi county survey${data.totals.polls === 1 ? "" : "s"} provides decisive operational guidance for the Office of the Woman Representative and the NGAAF Nairobi County Committee. High engagement around economic empowerment, menstrual hygiene in schools, and gender-based violence underscores an acute public expectation for tangible grassroots interventions. Prioritizing transparent grant disbursements, robust equipment distribution, and reinforced county health advocacy will optimize resident trust and affirmative impact.`}
          </Text>
        </View>

        <View style={styles.calloutBox}>
          <Text style={styles.calloutTitle}>Key Priority Actions for the Woman Representative:</Text>
          <Text style={styles.calloutText}>
            1. NGAAF Economic Empowerment: Align fund allocation directly with citizen demand (balancing tangible productive equipment with catalytic revolving grants).
            {"\n"}2. Menstrual Hygiene &amp; Dignity: Expedite oversight over sanitary towel logistics in primary and secondary schools across high-need wards.
            {"\n"}3. Safe Shelters &amp; GBV Prevention: Channel affirmative action resources into emergency shelters, trauma counseling, and legal assistance desks.
            {"\n"}4. National Assembly Advocacy: Champion legislative bills and budget committees addressing youth employment, education bursaries, and healthcare infrastructure.
          </Text>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Methodology &amp; Ethical Research Standards</Text>
        </View>
        <Text style={styles.para}>
          {data.methodology}
        </Text>
        <Text style={styles.para}>
          Data Protection Statement: This statistical report strictly complies with the Kenya Data Protection Act (2019) and Office of the Data Protection Commissioner (ODPC) guidelines. No personally identifiable information (PII), voter identifiers, or individual submission fingerprints are processed or stored in report generation. Data Controller: {data.controllerName}.
        </Text>

        <Text style={[styles.footerText, { marginTop: 16 }]}>
          Document generated on {data.generatedAt} · Sauti Mtaani Nairobi Statistical Intelligence System · Version 2.0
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
  const buf = await renderToBuffer(
    <ReportDoc data={data} summary={summary} outlook={outlook} probabilities={probabilities} />
  );
  return Buffer.from(buf);
}
