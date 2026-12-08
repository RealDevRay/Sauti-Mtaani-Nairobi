import { WomenRepSubnav } from "@/components/WomenRepSubnav";
import { PageContextNav } from "@/components/PageContextNav";

export default function WomenRepresentativesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-5">
      <header className="space-y-4">
        <PageContextNav
          backFallback="/"
          sectionHub={{ href: "/women-representatives", labelEn: "Women Reps 2026", labelSw: "Wanawake 2026" }}
        />
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-civic-orange">National · 2026</p>
          <h1 className="mt-1 font-serif text-2xl font-bold tracking-tight text-nairobi-deep dark:text-warm-sand sm:text-3xl">
            Women Representatives performance
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-text-secondary">
            One vote per person · All 47 counties · Parliament, NGAAF &amp; ground impact (2022–2027)
          </p>
        </div>
        <WomenRepSubnav />
      </header>
      {children}
    </div>
  );
}