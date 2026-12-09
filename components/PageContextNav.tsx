import Link from "next/link";

export function PageContextNav({ href, label, mobileOnly = false }: {
  href: string;
  label: string;
  mobileOnly?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-11 items-center gap-1.5 rounded text-sm font-semibold text-text-secondary underline-offset-4 hover:underline${mobileOnly ? " md:hidden" : ""}`}
    >
      <span aria-hidden="true">←</span> {label}
    </Link>
  );
}
