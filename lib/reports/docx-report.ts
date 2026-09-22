import { Document, Packer, Paragraph, Table, TableCell, TableRow, TextRun, HeadingLevel, WidthType } from "docx";
import type { CombinedReportData } from "./report-data";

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

function cell(text: string, bold = false): TableCell {
  return new TableCell({
    children: [new Paragraph({ children: [new TextRun({ text, bold, size: 20 })] })],
    width: { size: 33, type: WidthType.PERCENTAGE },
  });
}

export async function buildDocxReport(
  data: CombinedReportData,
  summary: { summary: string; source: "ai" | "fallback" }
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
  for (const poll of data.polls) {
    children.push(
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(`${poll.title}${poll.isNgaaf ? " (NGAAF)" : ""}`)] }),
      new Paragraph({ children: [new TextRun(`Accepted responses: ${poll.acceptedCount} · Status: ${poll.status}`)] })
    );
    for (const q of poll.questions) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(q.prompt)] }));
      if (q.choices.length > 0) {
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({ children: [cell("Option", true), cell("Count", true)] }),
              ...q.choices.map((c) => new TableRow({ children: [cell(c.label), cell(fmtCount(c.count))] })),
            ],
          })
        );
      }
      if (q.ratings.length > 0) {
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({ children: [cell("Rating", true), cell("Count", true)] }),
              ...q.ratings.map((r) => new TableRow({ children: [cell(String(r.value)), cell(fmtCount(r.count))] })),
            ],
          })
        );
      }
    }
    // Geography leads on constituency; ward detail only where unsuppressed.
    const constituency = poll.demographics.filter((d) => d.dimension === "constituency");
    if (constituency.length > 0) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("By constituency")] }));
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({ children: [cell("Constituency", true), cell("Count", true)] }),
            ...constituency.map((d) => new TableRow({ children: [cell(d.key), cell(fmtCount(d.count))] })),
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
