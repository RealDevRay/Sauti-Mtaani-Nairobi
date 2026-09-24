import { ImageResponse } from "next/og";
import { getPoll, listPolls } from "@/lib/polls";
import { resolvePollRef } from "@/lib/poll-slug";

export const alt = "Sauti Mtaani Nairobi — Live Survey Results";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage({ params }: { params: { id: string } }) {
  let title = "Survey Results";
  try {
    const polls = await listPolls();
    const resolved = resolvePollRef(params.id, polls);
    const poll = resolved ? (polls.find((p) => p.id === resolved) ?? (await getPoll(resolved))) : null;
    if (poll) title = poll.title;
  } catch {
    /* fallback to default title */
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
          padding: "64px",
          background: "#0A2342",
          color: "#F5F0E8",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span style={{ fontSize: 32, fontWeight: 800, color: "#FFFFFF", letterSpacing: 2 }}>
              SAUTI MTAANI
            </span>
            <span style={{ fontSize: 32, fontWeight: 800, color: "#EA580C", letterSpacing: 3 }}>
              NAIROBI
            </span>
          </div>
          <div
            style={{
              padding: "8px 20px",
              borderRadius: "9999px",
              background: "rgba(16, 185, 129, 0.2)",
              border: "2px solid #10B981",
              color: "#34D399",
              fontSize: 20,
              fontWeight: 700,
              textTransform: "uppercase",
            }}
          >
            📊 Live Results & Rankings
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px", margin: "24px 0" }}>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#FB923C", textTransform: "uppercase", letterSpacing: 2 }}>
            Real-Time Resident Tally
          </div>
          <div
            style={{
              fontSize: title.length > 50 ? 50 : 60,
              fontWeight: 800,
              lineHeight: 1.15,
              color: "#FFFFFF",
            }}
          >
            {title}
          </div>
          <div style={{ fontSize: 28, color: "#94A3B8" }}>
            {"Live verified data across Nairobi's 17 Constituencies and 85 Wards"}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: "24px",
            borderTop: "1px solid rgba(255, 255, 255, 0.15)",
          }}
        >
          <div style={{ fontSize: 22, color: "#E2E8F0" }}>
            Office of the Nairobi Woman Representative · Hon. Esther Passaris
          </div>
          <div style={{ fontSize: 20, color: "#EA580C", fontWeight: 700 }}>
            sautimtaani.site
          </div>
        </div>
      </div>
    ),
    size
  );
}
