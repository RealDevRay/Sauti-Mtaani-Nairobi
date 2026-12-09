import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import satori from "satori";
import type { ReactNode } from "react";
import type { Lang } from "./i18n";
import { ogRowsFromRanked } from "./og-national-leaderboard";
import type { NationalAggregatePayload } from "./national-aggregates";
import { womenRepByCountyCode, womenRepLocalWebpPath } from "./women-reps-directory";

const fontWeights = [400, 700, 800] as const;
let fonts: Promise<{ name: string; data: Buffer; weight: typeof fontWeights[number] }[]> | undefined;

export async function renderNationalGraphic(element: ReactNode, dimensions: { width: number; height: number }) {
  fonts ??= Promise.all(fontWeights.map(async (weight) => ({
    name: "Source Sans 3",
    data: await readFile(path.join(process.cwd(), "node_modules", "@fontsource/source-sans-3", "files", `source-sans-3-latin-${weight}-normal.woff`)),
    weight,
  })));
  const svg = await satori(element, { ...dimensions, fonts: await fonts });
  return new Uint8Array(await sharp(Buffer.from(svg)).png().toBuffer());
}

export async function nationalGraphicData(aggregate: NationalAggregatePayload, lang: Lang, limit = aggregate.rows.length) {
  const rows = await Promise.all(ogRowsFromRanked(aggregate.rows, limit).map(async (row) => {
    let portraitUrl: string | undefined;
    const entry = row.countyCode && womenRepByCountyCode(row.countyCode);
    if (entry) {
      try {
        const source = path.join(process.cwd(), "public", womenRepLocalWebpPath(entry).slice(1));
        const jpeg = await sharp(await readFile(source)).resize(150, 192, { fit: "cover" }).jpeg({ quality: 88 }).toBuffer();
        portraitUrl = `data:image/jpeg;base64,${jpeg.toString("base64")}`;
      } catch {
        // A missing thumbnail leaves the representative's initials on the card.
      }
    }
    return { ...row, portraitUrl };
  }));

  const asOfDate = new Intl.DateTimeFormat(lang === "sw" ? "sw-KE" : "en-KE", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Nairobi",
  }).format(new Date(aggregate.updatedAt));

  return { acceptedCount: aggregate.acceptedCount, rows, asOfDate, lang };
}
