/** Status/role/flag badges — one vocabulary instead of ad-hoc spans. */
export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "live" | "draft" | "closed" | "warn";
  children: React.ReactNode;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-black/5 text-charcoal dark:bg-white/10 dark:text-warm-sand",
    live: "bg-civic-orange/10 text-civic-orange dark:text-[#FDBA74]",
    draft: "bg-black/5 text-muted-stone dark:bg-white/10 dark:text-warm-sand/70",
    closed: "bg-black/5 text-muted-stone dark:bg-white/10 dark:text-warm-sand/70",
    warn: "border-l-4 border-l-office-orange bg-office-orange/10 font-semibold",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}
