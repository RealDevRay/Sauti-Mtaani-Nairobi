import { Document, Packer, Paragraph, Table, TableCell, TableRow, TextRun, HeadingLevel, WidthType } from "docx";
import type { CombinedReportData } from "./report-data";
import type { Outlook, Recommendation, ProbabilityReport, ProbabilityEntry } from "./outlook";

/**
 * .docx buffer builder (docx package, pure JS — Netlify-safe).
 *
 * Privacy: renders only the already-suppressed CombinedReportData. Suppressed
 * cells (null) render as an em-dash with a footnote; zero cells render "0".
 * These are different facts — see Stage 0b.
 */

function fmtCount(n: number | null): string {
  return n === null ? "—" : String(n);
}

function pct(n: number | null, total: number): string {
  if (n === null || total <= 0) return "—";
  return `${Math.round((n / total) * 100)}%`;
}

function leaderText(cells: { label: string; count: number | null }[], total: number): string | null {
  const visible = cells.filter((c): c is typeof c & { count: number } => typeof c.count === "number");
  if (visible.length === 0 || total <= 0) return null;
  const top = visible.reduce((a, b) => (b.count > a.count ? b : a));
  if (top.count <= 0) return null;
  return `Leading: ${top.label} — ${top.count} (${pct(top.count, total)})`;
}

function cell(text: string, bold = false): TableCell {
  return new TableCell({
    children: [new Paragraph({ children: [new TextRun({ text, bold, size: 20 })] })],
    width: { size: 33, type: WidthType.PERCENTAGE },
  });
}

/**
 * Horizontal bar as a 1-row nested table: the filled fraction is an orange
 * cell sized to the percentage, the remainder a transparent cell. Word renders
 * this as a clean bar chart without any image dependency.
 */
function barRow(label: string, percent: number, value: string): TableRow {
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  return new TableRow({
    children: [
      new TableCell({
        width: { size: 30, type: WidthType.PERCENTAGE },
        children: [new Paragraph({ children: [new TextRun({ text: label, size: 20 })] })],
      }),
      new TableCell({
        width: { size: 40, type: WidthType.PERCENTAGE },
        children: [
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: noBorders,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: p, type: WidthType.PERCENTAGE },
                    shading: p > 0 ? { fill: "EA580C" } : undefined,
                    children: [new Paragraph({ children: [new TextRun({ text: " ", size: 8 })] })],
                  }),
                  new TableCell({
                    width: { size: 100 - p, type: WidthType.PERCENTAGE },
                    shading: { fill: "F5F0E8" },
                    children: [new Paragraph({ children: [new TextRun({ text: " ", size: 8 })] })],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      new TableCell({
        width: { size: 30, type: WidthType.PERCENTAGE },
        children: [new Paragraph({ children: [new TextRun({ text: value, size: 20 })] })],
      }),
    ],
  });
}

const noBorders = {
  top: { style: "none" as const, size: 0, color: "FFFFFF" },
  bottom: { style: "none" as const, size: 0, color: "FFFFFF" },
  left: { style: "none" as const, size: 0, color: "FFFFFF" },
  right: { style: "none" as const, size: 0, color: "FFFFFF" },
  insideHorizontal: { style: "none" as const, size: 0, color: "FFFFFF" },
  insideVertical: { style: "none" as const, size: 0, color: "FFFFFF" },
};

function barTable(rows: TableRow[]): Table {
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: noBorders, rows });
}

/** Probability table for one question: option, votes, share, probability. */
function probabilityTable(entry: ProbabilityEntry): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({ children: [cell("Option", true), cell("Votes", true), cell("Share", true), cell("Probability", true)] }),
      ...entry.rows.map((r) =>
        new TableRow({
          children: [
            cell(r.label),
            cell(fmtCount(r.count)),
            cell(`${r.share}%`),
            cell(`${r.probability}%`),
          ],
        })
      ),
    ],
  });
}

export async function buildDocxReport(
  data: CombinedReportData,
  summary: { summary: string; source: "ai" | "fallback"; recommendations?: Recommendation[] },
  outlook?: Outlook | null,
  probabilities?: ProbabilityReport | null
): Promise<Buffer> {
  const date = data.generatedAt.slice(0, 10);
  const children: (Paragraph | Table)[] = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun("Sauti Mtaani Nairobi — Combined Report")] }),
    new Paragraph({ children: [new TextRun(`Office of the Nairobi Woman Representative · ${date}`)] }),
    new Paragraph({ children: [new TextRun({ text: data.methodology, italics: true, size: 20 })] }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Executive summary")] }),
    new Paragraph({
      children: [
        new TextRun({
          text: summary.source === "ai" ? "AI-drafted, reviewed by staff before circulation. " : "Generated from aggregate counts. ",
          italics: true,
          size: 20,
        }),
      ],
    }),
    ...summary.summary.split("\n\n").map(
      (p) => new Paragraph({ children: [new TextRun(p)] })
    ),
  ];
  if (outlook) {
    children.push(
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Performance outlook")] }),
      new Paragraph({
        children: [
          new TextRun({
            text: `Resident sentiment index: ${outlook.index === null ? "insufficient publishable data" : `${outlook.index}/100 (${outlook.band})`}`,
            bold: true,
            size: 20,
          }),
        ],
      }),
      new Paragraph({ children: [new TextRun({ text: outlook.method, italics: true, size: 20 })] }),
      barTable(
        outlook.perPoll.map(
          (p) => barRow(p.pollTitle, p.score ?? 0, p.score === null ? "insufficient data" : `${p.score}/100 (${p.responses})`)
        )
      )
    );
  }  const recs = summary.recommendations ?? [];
  if (recs.length > 0) {
    children.push(
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Recommendations — where to improve, maintain, watch")]}),
      ...recs.map(
        (r) => new Paragraph({ children: [new TextRun({ text: `[${r.action.toUpperCase()}] ${r.area} — ${r.reason}`, size: 20 })] })
      )
    );
  }
  if (probabilities && probabilities.entries.length > 0) {
    children.push(
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Probability scores")]}),
      new Paragraph({ children: [new TextRun({ text: probabilities.note, italics: true, size: 20 })] })
    );
    if (probabilities.headline) {
      const h = probabilities.headline;
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `Headline race: "${h.prompt}" — ${h.leader ?? "no leader yet"} at ${h.leaderProbability}% (${h.totalVotes} published votes, ${h.confidence} confidence, margin ${h.margin}).`,
              bold: true,
              size: 20,
            }),
          ],
        })
      );
    }
    for (const entry of probabilities.entries) {
      children.push(
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(`${entry.pollTitle} — ${entry.prompt} (${entry.totalVotes} published votes, ${entry.confidence} confidence)`)] }),
        barTable(
          [...entry.rows]
            .filter((r) => r.count !== null)
            .sort((a, b) => (b.count as number) - (a.count as number))
            .map((r) => barRow(r.label, r.probability, `${r.count} votes · ${r.probability}%`))
        )
      );
    }
  }
  for (const poll of data.polls) {
    children.push(
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(`${poll.title}${poll.isNgaaf ? " (NGAAF)" : ""}`)] }),
      new Paragraph({ children: [new TextRun(`Accepted responses: ${poll.acceptedCount} · Status: ${poll.status}`)] })
    );
    for (const q of poll.questions) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(q.prompt)] }));
      if (q.choices.length > 0) {
        children.push(
          barTable([
            barRow("Option", 0, "Count · Share"),
            ...q.choices.map(
              (c) => barRow(
                c.label,
                typeof c.count === "number" && poll.acceptedCount > 0 ? (c.count / poll.acceptedCount) * 100 : 0,
                `${fmtCount(c.count)} · ${pct(c.count, poll.acceptedCount)}`
              )
            ),
          ])
        );
        const lead = leaderText(q.choices, poll.acceptedCount);
        if (lead) children.push(new Paragraph({ children: [new TextRun({ text: lead, bold: true, size: 20 })] }));
      }
      if (q.ratings.length > 0) {
        children.push(
          barTable([
            barRow("Rating", 0, "Count · Share"),
            ...q.ratings.map(
              (r) => barRow(
                String(r.value),
                typeof r.count === "number" && poll.acceptedCount > 0 ? (r.count / poll.acceptedCount) * 100 : 0,
                `${fmtCount(r.count)} · ${pct(r.count, poll.acceptedCount)}`
              )
            ),
          ])
        );
        const lead = leaderText(
          q.ratings.map((r) => ({ label: `Rating ${r.value}`, count: r.count })),
          poll.acceptedCount
        );
        if (lead) children.push(new Paragraph({ children: [new TextRun({ text: lead, bold: true, size: 20 })] }));
      }
    }
    // Geography leads on constituency; ward detail only where unsuppressed.
    // Only unsuppressed rows are shown — a fully-suppressed dimension is
    // omitted rather than printed as a page of em-dashes.
    const constituency = poll.demographics.filter((d) => d.dimension === "constituency" && d.count !== null);
    if (constituency.length > 0) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("By constituency")] }));
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({ children: [cell("Constituency", true), cell("Count", true), cell("Share", true)] }),
            ...constituency.map((d) => new TableRow({ children: [cell(d.key), cell(fmtCount(d.count)), cell(pct(d.count, poll.acceptedCount))] })),
          ],
        })
      );
    }
    const whoTookPart = poll.demographics.filter(
      (d) => (d.dimension === "age_band" || d.dimension === "gender") && d.count !== null
    );
    if (whoTookPart.length > 0) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Who took part")] }));
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({ children: [cell("Group", true), cell("Count", true), cell("Share", true)] }),
            ...whoTookPart.map((d) => new TableRow({ children: [cell(d.key), cell(fmtCount(d.count)), cell(pct(d.count, poll.acceptedCount))] })),
          ],
        })
      );
    }
    if (poll.themes.length > 0) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Open-text themes (staff-reviewed counts only)")] }));
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({ children: [cell("Theme", true), cell("Count", true)] }),
            ...poll.themes.map((t) => new TableRow({ children: [cell(t.displayName), cell(fmtCount(t.count))] })),
          ],
        })
      );
    }
  }
  children.push(
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Methodology & suppression")] }),
    new Paragraph({ children: [new TextRun(`${data.methodology} Cells with fewer than ${data.suppressionThreshold} responses are hidden to protect privacy (shown as —). 0 means genuinely no responses. Data controller: ${data.controllerName}.`)] })
  );
  const doc = new Document({ sections: [{ children }] });
  return Packer.toBuffer(doc);
}
