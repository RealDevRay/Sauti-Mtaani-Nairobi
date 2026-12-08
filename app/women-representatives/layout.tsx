import { WomenRepSubnav } from "@/components/WomenRepSubnav";
import { PageContextNav } from "@/components/PageContextNav";
import { WomenRepsSectionHeader } from "@/components/WomenRepsSectionHeader";

export default function WomenRepresentativesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-5">
      <header className="space-y-4">
        <PageContextNav
          backFallback="/"
          sectionHub={{ href: "/women-representatives", labelEn: "Women Reps 2026", labelSw: "Wanawake 2026" }}
        />
        <WomenRepsSectionHeader />
        <WomenRepSubnav />
      </header>
      {children}
    </div>
  );
}