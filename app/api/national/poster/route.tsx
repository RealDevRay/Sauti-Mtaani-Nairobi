import { ImageResponse } from "next/og";
import { buildNationalAggregate } from "@/lib/national-aggregates";
import { formatApprovalPct } from "@/lib/national-approval";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WIDTH = 1080;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const top = Math.min(20, Math.max(5, Number(url.searchParams.get("top") ?? 10) || 10));

  let rows: {
    rank: number | null;
    name: string;
    county: string;
    pct: string;
    votes: number;
  }[] = [];
  let asOf = new Date().toISOString();
  try {
    const agg = await buildNationalAggregate();
    asOf = agg.updatedAt;
    rows = agg.rows
      .filter((r) => r.rank != null && r.positiveApprovalPct != null)
      .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))
      .slice(0, top)
      .map((r) => ({
        rank: r.rank,
        name: r.representativeName,
        county: r.countyName,
        pct: formatApprovalPct(r.positiveApprovalPct),
        votes: r.substantive,
      }));
  } catch {
    rows = [];
  }

  const rowHeight = 88;
  const headerBlock = 280;
  const height = headerBlock + Math.max(1, rows.length) * rowHeight + 80;

  const filename = `sauti-women-reps-top-${top}.png`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#F5F0E8",
          color: "#0A2342",
          fontFamily: "sans-serif",
          padding: "48px 56px",
        }}
      >
        <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 4, color: "#F97316" }}>SAUTI MTAANI</div>
        <div style={{ fontSize: 42, fontWeight: 800, marginTop: 8, lineHeight: 1.1 }}>
          Women Representatives Performance Rankings 2026
        </div>
        <div style={{ fontSize: 20, marginTop: 8, color: "#475569" }}>
          Top {top} · Citizen poll · Positive approval %
        </div>
        <div style={{ marginTop: 28, display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
          {rows.map((r) => (
            <div
              key={`${r.rank}-${r.name}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                background: "#FFFFFF",
                borderRadius: 12,
                padding: "12px 18px",
                border: "2px solid #E2E8F0",
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 8,
                  background: "#0A2342",
                  color: "#F5F0E8",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  fontWeight: 800,
                }}
              >
                {r.rank}
              </div>
              <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                <div style={{ fontSize: 22, fontWeight: 700 }}>{r.name}</div>
                <div style={{ fontSize: 16, color: "#64748B" }}>{r.county}</div>
              </div>
              <div style={{ fontSize: 32, fontWeight: 800, color: "#DC2626" }}>{r.pct}</div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: 14, color: "#64748B", marginTop: 16 }}>
          Voluntary online poll · www.sautimtaani.site · {asOf.slice(0, 10)}
        </div>
      </div>
    ),
    {
      width: WIDTH,
      height,
      headers: {
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "public, max-age=60",
      },
    }
  );
}