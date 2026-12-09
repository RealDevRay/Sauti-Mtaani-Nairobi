import { WomenRepSubnav } from "@/components/WomenRepSubnav";
import { WomenRepsSectionHeader } from "@/components/WomenRepsSectionHeader";

export default function WomenRepresentativesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-5">
      <header className="space-y-3">
        <WomenRepsSectionHeader />
        <WomenRepSubnav />
      </header>
      {children}
    </div>
  );
}
