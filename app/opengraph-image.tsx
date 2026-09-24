import { ImageResponse } from "next/og";

/**
 * Branded social preview card.
 *
 * A civic platform gets shared through SMS/WhatsApp links far more than through
 * a browser home screen, so a readable preview card matters. Generated at build
 * time as a static route — no image files, no runtime cost, and no photographs
 * (DECISIONS.md #5).
 */
export const alt = "Sauti Mtaani Nairobi — Your voice. Your ward. Your Nairobi.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const runtime = "edge";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px",
          background: "#0A2342",
          color: "#F5F0E8",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 96, fontWeight: 800, letterSpacing: 2, color: "#FFFFFF" }}>
          SAUTI MTAANI
        </div>
        <div style={{ fontSize: 64, fontWeight: 800, letterSpacing: 12, color: "#F97316" }}>
          NAIROBI
        </div>
        <div style={{ marginTop: 24, fontSize: 34, fontStyle: "italic" }}>
          Your voice. Your ward. Your Nairobi.
        </div>
        <div style={{ marginTop: 40, fontSize: 26, color: "#F5F0E8" }}>
          Office of the Nairobi Woman Representative · Hon. Esther Passaris
        </div>
        <div style={{ marginTop: 12, fontSize: 24, color: "#F28C28" }}>
          NGAAF Patron, Nairobi County · Official resident feedback platform
        </div>
      </div>
    ),
    size
  );
}
