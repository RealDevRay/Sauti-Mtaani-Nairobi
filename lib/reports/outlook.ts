import type { CombinedReportData } from "./report-data";

/**
 * Performance outlook + recommendations, computed deterministically from
 * already-suppressed aggregates (no AI, no network, fully auditable).
 *
 * Honesty contract — read before quoting these numbers anywhere:
 * - The input polls are self-selected online samples, never a representative
 *   electorate. The index below measures *expressed sentiment among
 *   participants*, not the probability of winning an election.
 * - Suppressed cells (null) are excluded, never treated as zero. An index is
 *   only published when its visible votes clear the suppression threshold.
 * - The formula is public (see outlookScore): rescaled rating averages,
 *   mean-averaged. Anyone can recompute it from the same report tables.
 */

export interface ServiceScore {
  pollTitle: string;
  questionPrompt: string;
  label: string;
  count: number;
  share: number;
  /** share of the poll's accepted responses, 0-100. */
  kind: "leader" | "average" | "awareness";
  detail: string;
}

export interface Recommendation {
  area: string;
  action: "improve" | "maintain" | "watch";
  reason: string;
}

export interface Outlook {
  /** 0-100 resident sentiment index, or null when too little is publishable. */
  index: number | null;
  band: string;
  method: string;
  perPoll: { pollTitle: string; score: number | null; responses: number }[];
  services: ServiceScore[];
}

/**
 * Probability scores for choice questions, computed from the published counts.
 *
 * Honesty contract (same posture as the outlook index):
 * - `share` is the raw share of published votes — an exact, auditable fact.
 * - `probability` is the Laplace-smoothed share: (count + 1) / (total + options).
 *   At large n it converges to the share; at small n it deliberately pulls
 *   toward 1/options so a 1-vote lead is never printed as "100% certain".
 * - `confidence` is a plain-language band on the published vote count, not a
 *   statistical test: low < 10, moderate < 40, high ≥ 40.
 * - Suppressed cells (null) are excluded from the denominator, never zero-filled.
 * - These are probabilities *within this self-selected sample*, not election
 *   predictions; every document carrying them prints that caveat.
 */
export interface ProbabilityRow {
  label: string;
  count: number | null;
  /** Raw share of published votes, 0-100. */
  share: number;
  /** Laplace-smoothed probability of a random vote landing here, 0-100. */
  probability: number;
  /** 95% Confidence Interval [min%, max%] via Wilson score method */
  ci95?: [number, number];
  /** Margin of error (±%) at 95% confidence level */
  marginOfError?: number;
}

export interface ProbabilityEntry {
  pollTitle: string;
  pollId: string;
  prompt: string;
  kind: "single_choice" | "multi_choice";
  /** Published (unsuppressed) votes behind this entry. */
  totalVotes: number;
  /** Published selections for multi_choice can exceed respondents; the note says which. */
  leader: string | null;
  leaderProbability: number;
  /** Leader minus runner-up, in raw votes. */
  margin: number;
  confidence: "low" | "moderate" | "high";
  /** Statistical assessment of lead robustness */
  leadSignificance?: "statistically_significant" | "competitive_lean" | "provisional_tossup";
  /** Margin of error on leader share (±%) */
  leaderMoe?: number;
  rows: ProbabilityRow[];
}

export interface ProbabilityReport {
  /** Printed wherever the scores appear — the caveat travels with the numbers. */
  note: string;
  /** The most-voted single-choice question — the survey's headline race. */
  headline: ProbabilityEntry | null;
  entries: ProbabilityEntry[];
}

export function confidenceFor(publishedVotes: number): ProbabilityEntry["confidence"] {
  if (publishedVotes < 10) return "low";
  if (publishedVotes < 40) return "moderate";
  return "high";
}

/** (count + 1) / (total + options), scaled to 0-100 and rounded. */
export function laplaceProbability(count: number, total: number, options: number): number {
  const denom = total + options;
  if (denom <= 0) return 0;
  return Math.round(((count + 1) / denom) * 100);
}

/**
 * Wilson score interval with 95% confidence level (z = 1.96).
 * Statistically robust for small n and proportions near 0 or 1.
 */
export function wilsonConfidenceInterval(count: number, total: number): { min: number; max: number; moe: number } {
  if (total <= 0 || count < 0) return { min: 0, max: 0, moe: 0 };
  const z = 1.96;
  const z2 = z * z;
  const p = Math.min(1, Math.max(0, count / total));
  const denom = 1 + z2 / total;
  const center = (p + z2 / (2 * total)) / denom;
  const spread = (z * Math.sqrt((p * (1 - p)) / total + z2 / (4 * total * total))) / denom;
  const min = Math.max(0, Math.round((center - spread) * 1000) / 10);
  const max = Math.min(100, Math.round((center + spread) * 1000) / 10);
  const moe = Math.round(spread * 1000) / 10;
  return { min, max, moe };
}

const PROBABILITY_NOTE =
  "Probability = share of published votes, Laplace-smoothed ((votes+1)/(total+options)) so small samples never read as certainty. " +
  "Confidence intervals are calculated at 95% confidence level (Wilson score). " +
  "Confidence bands on published vote count: low < 10, moderate < 40, high ≥ 40. " +
  "Self-selected online sample — these are probabilities within this sample, not election predictions.";

export function buildProbabilities(data: CombinedReportData): ProbabilityReport {
  const entries: ProbabilityEntry[] = [];
  for (const poll of data.polls) {
    for (const q of poll.questions) {
      if (q.choices.length === 0) continue;
      if (q.type !== "single_choice" && q.type !== "multi_choice") continue;
      const visible = q.choices.filter(
        (c): c is typeof c & { count: number } => typeof c.count === "number"
      );
      if (visible.length === 0) continue;
      const total = visible.reduce((s, c) => s + c.count, 0);
      if (total < data.suppressionThreshold || total <= 0) continue;
      const ranked = [...visible].sort((a, b) => b.count - a.count);
      const topCount = ranked[0].count;
      const runnerUpCount = ranked.length > 1 ? ranked[1].count : 0;
      const margin = ranked.length > 1 ? topCount - runnerUpCount : topCount;
      const leaderWilson = wilsonConfidenceInterval(topCount, total);

      // Determine statistical significance of lead
      let leadSignificance: ProbabilityEntry["leadSignificance"] = "provisional_tossup";
      if (total >= 40 && topCount > runnerUpCount) {
        // If runner-up's upper CI is below leader's lower CI, or lead exceeds margin of error
        const runnerWilson = wilsonConfidenceInterval(runnerUpCount, total);
        if (leaderWilson.min > runnerWilson.max) {
          leadSignificance = "statistically_significant";
        } else if (margin >= 3) {
          leadSignificance = "competitive_lean";
        }
      } else if (margin >= 2) {
        leadSignificance = "competitive_lean";
      }

      entries.push({
        pollTitle: poll.title,
        pollId: poll.pollId,
        prompt: q.prompt,
        kind: q.type === "multi_choice" ? "multi_choice" : "single_choice",
        totalVotes: total,
        leader: topCount > 0 ? ranked[0].label : null,
        leaderProbability: laplaceProbability(topCount, total, visible.length),
        margin,
        confidence: confidenceFor(total),
        leadSignificance,
        leaderMoe: leaderWilson.moe,
        rows: q.choices.map((c) => {
          const val = typeof c.count === "number" ? c.count : 0;
          const ci = wilsonConfidenceInterval(val, total);
          return {
            label: c.label,
            count: c.count,
            share: Math.round((val / total) * 100),
            probability: laplaceProbability(val, total, visible.length),
            ci95: [ci.min, ci.max],
            marginOfError: ci.moe,
          };
        }),
      });
    }
  }
  // Headline race: the single-choice question with the most published votes
  // (for this office that is the Woman Rep 2027 ranking poll).
  const single = entries.filter((e) => e.kind === "single_choice");
  const headline = single.length > 0
    ? single.reduce((a, b) => (b.totalVotes > a.totalVotes ? b : a))
    : null;
  return { note: PROBABILITY_NOTE, headline, entries };
}

function bandFor(index: number): string {
  if (index >= 75) return "Strong";
  if (index >= 60) return "Positive";
  if (index >= 45) return "Mixed";
  if (index >= 30) return "Weak";
  return "Critical";
}

/** Rescale a 1-5 average to 0-100. */
export function outlookScore(avg: number): number {
  return Math.round(((avg - 1) / 4) * 100);
}

export function buildOutlook(data: CombinedReportData): Outlook {
  const perPoll: Outlook["perPoll"] = [];
  const services: ServiceScore[] = [];

  for (const poll of data.polls) {
    const questionScores: number[] = [];
    for (const q of poll.questions) {
      if (q.ratings.length > 0) {
        const visible = q.ratings.filter((r): r is typeof r & { count: number } => typeof r.count === "number");
        const total = visible.reduce((s, r) => s + r.count, 0);
        if (total >= data.suppressionThreshold && total > 0) {
          const avg = visible.reduce((s, r) => s + r.value * r.count, 0) / total;
          questionScores.push(outlookScore(avg));
          const top = [...visible].sort((a, b) => b.count - a.count)[0];
          services.push({
            pollTitle: poll.title,
            questionPrompt: q.prompt,
            label: `Rating ${top.value} (average ${(avg).toFixed(1)}/5)`,
            count: top.count,
            share: Math.round((top.count / Math.max(1, poll.acceptedCount)) * 100),
            kind: "average",
            detail: `${total} published rating votes`,
          });
        }
      }
      if (q.choices.length > 0) {
        const visible = q.choices.filter((c): c is typeof c & { count: number } => typeof c.count === "number");
        const voted = visible.reduce((s, c) => s + c.count, 0);
        if (visible.length > 0 && voted >= data.suppressionThreshold && poll.acceptedCount > 0) {
          const top = [...visible].sort((a, b) => b.count - a.count)[0];
          services.push({
            pollTitle: poll.title,
            questionPrompt: q.prompt,
            label: top.label,
            count: top.count,
            share: Math.round((top.count / poll.acceptedCount) * 100),
            kind: q.type === "multi_choice" ? "awareness" : "leader",
            detail: `${top.count} of ${poll.acceptedCount} respondents`,
          });
        }
      }
    }
    perPoll.push({
      pollTitle: poll.title,
      score: questionScores.length > 0 ? Math.round(questionScores.reduce((s, x) => s + x, 0) / questionScores.length) : null,
      responses: poll.acceptedCount,
    });
  }

  const publishable = perPoll.filter((p): p is typeof p & { score: number } => typeof p.score === "number");
  const index = publishable.length > 0
    ? Math.round(publishable.reduce((s, p) => s + p.score, 0) / publishable.length)
    : null;

  return {
    index,
    band: index === null ? "Insufficient data" : bandFor(index),
    method:
      "Mean of per-poll rating-question scores; each score rescales that question's published 1-5 average to 0-100. Suppressed cells excluded, never zero-filled. Self-selected online sample — sentiment signal only, not an election prediction.",
    perPoll,
    services: services.sort((a, b) => b.share - a.share).slice(0, 12),
  };
}

/** Deterministic improve/maintain/watch list. The AI path may replace wording, never the facts. */
export function buildRuleRecommendations(data: CombinedReportData, outlook: Outlook): Recommendation[] {
  const recs: Recommendation[] = [];
  for (const poll of data.polls) {
    for (const q of poll.questions) {
      if (q.ratings.length > 0) {
        const visible = q.ratings.filter((r): r is typeof r & { count: number } => typeof r.count === "number");
        const total = visible.reduce((s, r) => s + r.count, 0);
        if (total >= data.suppressionThreshold && total > 0) {
          const avg = visible.reduce((s, r) => s + r.value * r.count, 0) / total;
          if (avg < 3) {
            recs.push({ area: q.prompt, action: "improve", reason: `Average ${avg.toFixed(1)}/5 across ${total} published votes is below the midpoint — needs attention.` });
          } else if (avg >= 4) {
            recs.push({ area: q.prompt, action: "maintain", reason: `Average ${avg.toFixed(1)}/5 across ${total} published votes — protect what is working.` });
          } else {
            recs.push({ area: q.prompt, action: "watch", reason: `Average ${avg.toFixed(1)}/5 is middling — track next cycle before acting.` });
          }
        } else {
          recs.push({ area: q.prompt, action: "watch", reason: `Too few published votes to judge yet — grow participation first.` });
        }
      }
      if (q.choices.length > 0 && poll.acceptedCount > 0) {
        // Candidate and voting preferences belong in the Electoral & Probability section,
        // not in operational service delivery recommendations.
        const isElectoralQuestion =
          /vote|election|candidate|who would you|leader|aspirant/i.test(q.prompt) ||
          /vote|election|candidate|survey/i.test(poll.title);

        if (!isElectoralQuestion) {
          const visible = q.choices.filter((c): c is typeof c & { count: number } => typeof c.count === "number");
          const top = visible.length ? [...visible].sort((a, b) => b.count - a.count)[0] : null;
          if (top && top.count / poll.acceptedCount >= 0.5) {
            const isIssue = /problem|challenge|issue|concern|priority|urgent/i.test(q.prompt);
            recs.push({
              area: q.prompt,
              action: isIssue ? "improve" : "maintain",
              reason: `"${top.label}" selected by ${top.count} of ${poll.acceptedCount} residents (${Math.round((top.count / poll.acceptedCount) * 100)}%) — prioritize intervention and resource allocation.`,
            });
          }
        }
      }
    }
  }
  for (const t of outlook.services.filter((s) => s.kind === "awareness").slice(0, 2)) {
    if (t.share < 30) {
      recs.push({ area: t.questionPrompt, action: "improve", reason: `Only ${t.share}% recognise "${t.label}" — community outreach and awareness campaign recommended.` });
    }
  }
  const order = { improve: 0, watch: 1, maintain: 2 };
  return recs.sort((a, b) => order[a.action] - order[b.action]).slice(0, 8);
}
