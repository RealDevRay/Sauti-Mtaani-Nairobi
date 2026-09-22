/** Friendly empty state for the lists that are empty most of the time. */
export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="card text-sm">
      <p className="font-semibold">{title}</p>
      {body ? <p className="mt-1 text-muted-stone">{body}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
