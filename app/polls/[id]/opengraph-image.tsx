import { ImageResponse } from "next/og";
import { getPoll, listPolls } from "@/lib/polls";
import { resolvePollRef } from "@/lib/poll-slug";
import { getPublicAggregate } from "@/lib/aggregates";
import { isNationalPerformancePoll } from "@/lib/national-constants";
import { buildNationalAggregate } from "@/lib/national-aggregates";
import { OgNationalLeaderboardLayout, ogRowsFromRanked } from "@/lib/og-national-leaderboard";
import { NATIONAL_PERFORMANCE_POLL_TITLE } from "@/lib/national-share";

export const dynamic = "force-dynamic";

export const alt = "Sauti Mtaani Nairobi — Official Resident Survey";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage({ params }: { params: { id: string } }) {
  let title = "Official Resident Survey";
  let leaderName = "";
  let leaderPct = 0;
  let totalVotes = 0;

  try {
    const polls = await listPolls();
    const resolved = resolvePollRef(params.id, polls);
    const poll = resolved ? (polls.find((p) => p.id === resolved) ?? (await getPoll(resolved))) : null;
    if (poll) {
      title = poll.title;
      if (isNationalPerformancePoll(poll)) {
        const national = await buildNationalAggregate(poll.id);
        const ogRows = ogRowsFromRanked(national.rows, 5);
        return new ImageResponse(
          (
            <OgNationalLeaderboardLayout
              title={NATIONAL_PERFORMANCE_POLL_TITLE}
              subtitle="Rate your county Woman Representative · Vote now"
              rows={ogRows}
              footer={`${national.acceptedCount.toLocaleString()} ratings · One vote per person`}
            />
          ),
          size
        );
      }
      const agg = await getPublicAggregate(poll.id, 1);
      if (agg && agg.acceptedCount > 0) {
        totalVotes = agg.acceptedCount;
        const q = poll.questions.find((quest) => quest.type === "single_choice") ?? poll.questions[0];
        if (q && q.options.length > 0) {
          const counts = agg.choiceCounts.filter((c) => c.questionId === q.id);
          counts.sort((a, b) => b.n - a.n);
          if (counts[0] && counts[0].n > 0) {
            const opt = q.options.find((o) => o.id === counts[0].optionId);
            if (opt) {
              leaderName = opt.label;
              leaderPct = Math.round((counts[0].n / totalVotes) * 100);
            }
          }
        }
      }
    }
  } catch {
    /* fallback to default */
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "54px 64px",
          background: "#0B2039",
          color: "#F5F0E8",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span style={{ fontSize: 30, fontWeight: 800, color: "#FFFFFF", letterSpacing: 2 }}>
              SAUTI MTAANI
            </span>
            <span style={{ fontSize: 30, fontWeight: 800, color: "#EA580C", letterSpacing: 2 }}>
              NAIROBI
            </span>
          </div>
          <div
            style={{
              padding: "8px 16px",
              borderRadius: "6px",
              background: "rgba(234, 88, 12, 0.15)",
              border: "2px solid #EA580C",
              color: "#FDBA74",
              fontSize: 17,
              fontWeight: 600,
            }}
          >
            Voting open
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "14px", margin: "12px 0" }}>
          <div style={{ fontSize: 19, fontWeight: 600, color: "#EA580C", letterSpacing: 1 }}>
            Voluntary resident survey
          </div>
          <div
            style={{
              fontSize: title.length > 45 ? 42 : 50,
              fontWeight: 800,
              lineHeight: 1.15,
              color: "#FFFFFF",
            }}
          >
            {title}
          </div>

          {leaderName ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                padding: "14px 20px",
                borderRadius: "8px",
                background: "rgba(255, 255, 255, 0.06)",
                border: "1px solid rgba(255, 255, 255, 0.2)",
                marginTop: "6px",
              }}
            >
              <span style={{ fontSize: 15, color: "#FDBA74", fontWeight: 600 }}>Leading response so far</span>
              <span style={{ fontSize: 26, fontWeight: 700, color: "#FFFFFF" }}>
                {leaderName} ({leaderPct}% of {totalVotes} responses)
              </span>
            </div>
          ) : (
            <div style={{ fontSize: 22, color: "#CBD5E1", lineHeight: 1.4 }}>
              Share your ward priorities · One response per browser · Nairobi County
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: "20px",
            borderTop: "1px solid rgba(255, 255, 255, 0.15)",
          }}
        >
          <div style={{ fontSize: 18, color: "#E2E8F0" }}>
            Office of the Nairobi Woman Representative · Hon. Esther Passaris
          </div>
          <div style={{ fontSize: 18, color: "#EA580C", fontWeight: 700 }}>
            sautimtaani.site
          </div>
        </div>
      </div>
    ),
    size
  );
}