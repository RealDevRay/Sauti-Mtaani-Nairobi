/**
 * Shared admin table. Count cells follow the report convention: suppressed
 * (null) renders as an em-dash with a footnote marker, genuine zero as 0 —
 * the same distinction the PDF makes, so staff read one language everywhere.
 */
export function CountCell({ value }: { value: number | null }) {
  if (value === null) {
    return (
      <span>
        —<sup aria-label="Hidden to protect privacy">†</sup>
      </span>
    );
  }
  return <span>{value}</span>;
}

export function DataTable({
  headers,
  rows,
  caption,
}: {
  headers: string[];
  rows: React.ReactNode[][];
  caption?: string;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-white/10">
      <table className="w-full text-sm">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead>
          <tr className="bg-warm-sand dark:bg-white/10">
            {headers.map((h, i) => (
              <th
                key={h}
                scope="col"
                className={`px-3 py-2 text-left font-semibold ${i > 0 ? "text-right tabular-nums" : ""}`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, r) => (
            <tr key={r} className={r % 2 === 1 ? "bg-black/[0.02] dark:bg-white/[0.03]" : undefined}>
              {cells.map((c, i) => (
                <td key={i} className={`px-3 py-2 ${i > 0 ? "text-right tabular-nums" : ""}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
