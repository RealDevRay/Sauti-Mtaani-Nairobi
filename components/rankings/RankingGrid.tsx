import { RankingCard, type RankingCardRow } from "./RankingCard";

export function RankingGrid({
  rows,
  voteLabel,
}: {
  rows: RankingCardRow[];
  voteLabel: (n: number) => string;
}) {
  return (
    <ol className="grid list-none gap-3 sm:grid-cols-2">
      {rows.map((row) => (
        <li key={row.key}>
          <RankingCard row={row} voteLabel={voteLabel} />
        </li>
      ))}
    </ol>
  );
}