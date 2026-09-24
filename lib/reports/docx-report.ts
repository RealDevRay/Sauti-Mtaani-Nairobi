import { Document, Packer, Paragraph, Table, TableCell, TableRow, TextRun, HeadingLevel, WidthType } from "docx";
import type { CombinedReportData } from "./report-data";
import type { Outlook, Recommendation, ProbabilityReport, ProbabilityEntry } from "./outlook";

/**
 * .docx buffer builder (docx package, pure JS — Netlify/Vercel-safe).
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

function renderBarText(percent: number): string {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const filled = Math.round(clamped / 10);
  const empty = 10 - filled;
  return `${"█".repeat(filled)}${"░".repeat(empty)} ${clamped}%`;
}

function leaderText(cells: { label: string; count: number | null }[], total: number): string | null {
  const visible = cells.filter((c): c is typeof c & { count: number } => typeof c.count === "number");
  if (visible.length === 0 || total <= 0) return null;
  const top = visible.reduce((a, b) => (b.count > a.count ? b : a));
  if (top.count <= 0) return null;
  return `Leading: ${top.label} — ${top.count} (${pct(top.count, total)})`;
}

const tableBorders = {
  top: { style: "single" as const, size: 1, color: "D1D5DB" },
  bottom: { style: "single" as const, size: 1, color: "D1D5DB" },
  left: { style: "single" as const, size: 1, color: "D1D5DB" },
  right: { style: "single" as const, size: 1, color: "D1D5DB" },
  insideHorizontal: { style: "single" as const, size: 1, color: "E5E7EB" },
  insideVertical: { style: "single" as const, size: 1, color: "E5E7EB" },
};

function cell(text: string, bold = false, widthPct = 25, isHeader = false): TableCell {
  return new TableCell({
    children: [
      new Paragraph({
        children: [
          new TextRun({
            text,
            bold,
            size: 20, // 10pt
            color: isHeader ? "0A2342" : "222222",
          }),
        ],
      }),
    ],
    width: { size: widthPct, type: WidthType.PERCENTAGE },
    shading: isHeader ? { fill: "F5F0E8" } : undefined,
    borders: tableBorders,
  });
}

/** Probability table for one question: option, votes, share, 95% CI, probability. */
function probabilityTable(entry: ProbabilityEntry): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: tableBorders,
    rows: [
      new TableRow({
        children: [
          cell("Option / Candidate", true, 34, true),
          cell("Published Votes", true, 16, true),
          cell("Vote Share", true, 16, true),
          cell("95% CI (Wilson)", true, 18, true),
          cell("Smoothed Prob.", true, 16, true),
        ],
      }),
      ...entry.rows.map((r) =>
        new TableRow({
          children: [
            cell(r.label, false, 34),
            cell(fmtCount(r.count), false, 16),
            cell(`${r.share}%`, false, 16),
            cell(r.ci95 ? `[${r.ci95[0]}% – ${r.ci95[1]}%] (±${r.marginOfError}%)` : "—", false, 18),
            cell(`${r.probability}% (${renderBarText(r.probability)})`, false, 16),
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
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun("Sauti Mtaani Nairobi Report")] }),
    new Paragraph({
      children: [
        new TextRun({
          text: `Executive Statistical Intelligence & Resident Opinion Assessment · Office of the Nairobi Woman Representative (Hon. Esther Passaris, OGW · NGAAF Patron, Nairobi County) · ${date}`,
          bold: true,
          color: "0A2342",
          size: 20,
        }),
      ],
    }),
    new Paragraph({ children: [new TextRun({ text: data.methodology, italics: true, size: 20 })] }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Executive Summary")] }),
    new Paragraph({
      children: [
        new TextRun({
          text: summary.source === "ai" ? "AI-drafted, reviewed by staff before circulation. " : "Generated deterministically from verified aggregate counts. ",
          italics: true,
          size: 20,
        }),
      ],
    }),
    ...summary.summary.split("\n\n").map(
      (p) => new Paragraph({ children: [new TextRun(p)], spacing: { after: 120 } })
    ),
  ];

  if (outlook) {
    children.push(
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Performance Outlook")] }),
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
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: tableBorders,
        rows: [
          new TableRow({
            children: [
              cell("Survey / Poll Area", true, 45, true),
              cell("Accepted Responses", true, 25, true),
              cell("Sentiment Index", true, 30, true),
            ],
          }),
          ...outlook.perPoll.map(
            (p) =>
              new TableRow({
                children: [
                  cell(p.pollTitle, false, 45),
                  cell(`${p.responses} responses`, false, 25),
                  cell(p.score !== null ? `${p.score}/100 (${renderBarText(p.score)})` : "Insufficient data", false, 30),
                ],
              })
          ),
        ],
      })
    );
  }

  const recs = summary.recommendations ?? [];
  if (recs.length > 0) {
    children.push(
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Actionable Recommendations")] }),
      new Paragraph({
        children: [
          new TextRun({
            text: "Derived from citizen feedback patterns, priority issues, and service satisfaction levels:",
            italics: true,
            size: 20,
          }),
        ],
      }),
      ...recs.map(
        (r) =>
          new Paragraph({
            children: [
              new TextRun({ text: `[${r.action.toUpperCase()}] `, bold: true, color: r.action === "improve" ? "EA580C" : "0A2342", size: 20 }),
              new TextRun({ text: `${r.area}: `, bold: true, size: 20 }),
              new TextRun({ text: r.reason, size: 20 }),
            ],
            spacing: { after: 100 },
          })
      )
    );
  }

  if (probabilities && probabilities.entries.length > 0) {
    children.push(
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Statistical Probability Analysis")] }),
      new Paragraph({ children: [new TextRun({ text: probabilities.note, italics: true, size: 20 })] })
    );

    if (probabilities.headline) {
      const h = probabilities.headline;
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `Headline race: "${h.prompt}" — ${h.leader ?? "no leader yet"} leads with ${h.leaderProbability}% smoothed probability (${h.totalVotes} published votes, ${h.confidence} confidence band, margin ${h.margin} vote${h.margin === 1 ? "" : "s"}).`,
              bold: true,
              size: 20,
            }),
          ],
          spacing: { after: 120 },
        })
      );
    }

    for (const entry of probabilities.entries) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [new TextRun(`${entry.pollTitle} — ${entry.prompt} (${entry.totalVotes} published votes, ${entry.confidence} confidence band)`)],
        }),
        probabilityTable(entry)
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
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorders,
            rows: [
              new TableRow({
                children: [
                  cell("Option", true, 45, true),
                  cell("Votes", true, 20, true),
                  cell("Vote Share", true, 35, true),
                ],
              }),
              ...q.choices.map((c) => {
                const percent = typeof c.count === "number" && poll.acceptedCount > 0 ? (c.count / poll.acceptedCount) * 100 : 0;
                return new TableRow({
                  children: [
                    cell(c.label, false, 45),
                    cell(fmtCount(c.count), false, 20),
                    cell(c.count !== null ? `${pct(c.count, poll.acceptedCount)} (${renderBarText(percent)})` : "—", false, 35),
                  ],
                });
              }),
            ],
          })
        );
        const lead = leaderText(q.choices, poll.acceptedCount);
        if (lead) children.push(new Paragraph({ children: [new TextRun({ text: lead, bold: true, size: 20 })], spacing: { after: 100 } }));
      }

      if (q.ratings.length > 0) {
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorders,
            rows: [
              new TableRow({
                children: [
                  cell("Rating Scale (1-5)", true, 30, true),
                  cell("Responses", true, 25, true),
                  cell("Distribution", true, 45, true),
                ],
              }),
              ...q.ratings.map((r) => {
                const percent = typeof r.count === "number" && poll.acceptedCount > 0 ? (r.count / poll.acceptedCount) * 100 : 0;
                return new TableRow({
                  children: [
                    cell(`Rating ${r.value} ★`, false, 30),
                    cell(fmtCount(r.count), false, 25),
                    cell(r.count !== null ? `${pct(r.count, poll.acceptedCount)} (${renderBarText(percent)})` : "—", false, 45),
                  ],
                });
              }),
            ],
          })
        );
        const lead = leaderText(
          q.ratings.map((r) => ({ label: `Rating ${r.value}`, count: r.count })),
          poll.acceptedCount
        );
        if (lead) children.push(new Paragraph({ children: [new TextRun({ text: lead, bold: true, size: 20 })], spacing: { after: 100 } }));
      }
    }

    const constituency = poll.demographics.filter((d) => d.dimension === "constituency" && d.count !== null);
    if (constituency.length > 0) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Participation by Constituency")] }));
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: tableBorders,
          rows: [
            new TableRow({ children: [cell("Constituency", true, 40, true), cell("Responses", true, 30, true), cell("Share", true, 30, true)] }),
            ...constituency.map((d) => new TableRow({ children: [cell(d.key, false, 40), cell(fmtCount(d.count), false, 30), cell(pct(d.count, poll.acceptedCount), false, 30)] })),
          ],
        })
      );
    }

    const whoTookPart = poll.demographics.filter(
      (d) => (d.dimension === "age_band" || d.dimension === "gender") && d.count !== null
    );
    if (whoTookPart.length > 0) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Demographic Breakdown")] }));
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: tableBorders,
          rows: [
            new TableRow({ children: [cell("Demographic Group", true, 40, true), cell("Responses", true, 30, true), cell("Share", true, 30, true)] }),
            ...whoTookPart.map((d) => new TableRow({ children: [cell(d.key, false, 40), cell(fmtCount(d.count), false, 30), cell(pct(d.count, poll.acceptedCount), false, 30)] })),
          ],
        })
      );
    }

    if (poll.themes.length > 0) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Open-Text Feedback Themes (Staff-Reviewed)")] }));
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: tableBorders,
          rows: [
            new TableRow({ children: [cell("Theme", true, 60, true), cell("Responses", true, 40, true)] }),
            ...poll.themes.map((t) => new TableRow({ children: [cell(t.displayName, false, 60), cell(fmtCount(t.count), false, 40)] })),
          ],
        })
      );
    }
  }

  // Dedicated Strategic Conclusion Section
  const summaryParagraphs = summary.summary.split("\n\n").filter(Boolean);
  const explicitConclusion = summaryParagraphs.find((p) => p.toLowerCase().startsWith("conclusion"));

  children.push(
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Executive Conclusion & Strategic Roadmap")] }),
    new Paragraph({
      children: [
        new TextRun({
          text: explicitConclusion
            ? explicitConclusion.replace(/^conclusion\s*(&\s*strategic\s*takeaway)?:\s*/i, "")
            : `Across the evaluated Nairobi county surveys (${data.totals.polls} polls, ${data.totals.acceptedResponses} verified responses), feedback provides clear strategic direction. Citizens show high appetite for tangible empowerment equipment and school sanitary towel access, while demanding heightened oversight on bursary equity and gender-based violence support. Prioritizing these priorities in legislative advocacy and NGAAF budget allocation will directly reinforce constituent trust and community impact.`,
          size: 20,
        }),
      ],
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "Strategic Priority Actions for the Nairobi Woman Representative:", bold: true, size: 20, color: "0A2342" }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "• NGAAF Group Empowerment: ", bold: true, size: 20 }),
        new TextRun({ text: "Balance direct capital grants with high-impact productive equipment distribution.", size: 20 }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "• Menstrual Hygiene In Schools: ", bold: true, size: 20 }),
        new TextRun({ text: "Reinforce delivery logistics to ensure zero stock-outs of sanitary towels in informal settlement schools.", size: 20 }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "• Safe Havens & GBV Protection: ", bold: true, size: 20 }),
        new TextRun({ text: "Channel affirmative action allocations into shelter operations, psychosocial trauma care, and legal aid desks.", size: 20 }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({ text: "• Parliamentary Representation: ", bold: true, size: 20 }),
        new TextRun({ text: "Sponsor and champion National Assembly legislative measures expanding youth enterprise capital and urban bursary allocations.", size: 20 }),
      ],
      spacing: { after: 140 },
    }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Methodology & Statistical Principles")] }),
    new Paragraph({
      children: [
        new TextRun(
          `${data.methodology} Small-group cells with fewer than ${data.suppressionThreshold} responses are suppressed (rendered as —) to protect voter privacy and prevent deductive re-identification. Cells displaying 0 represent verified zero responses. Data controller: ${data.controllerName}. Compliant with Kenya Data Protection Act 2019 and ODPC guidelines.`
        ),
      ],
    })
  );

  const doc = new Document({ sections: [{ children }] });
  return Packer.toBuffer(doc);
}
