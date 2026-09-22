/** Single place for the admin page title scale, dark variant and action slot. */
export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold text-nairobi-deep dark:text-warm-sand">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted-stone">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
