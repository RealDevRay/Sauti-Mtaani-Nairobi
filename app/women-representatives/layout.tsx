import { WomenRepSubnav } from "@/components/WomenRepSubnav";
import { PageContextNav } from "@/components/PageContextNav";

export default function WomenRepresentativesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-5">
      <PageContextNav backFallback="/polls" />
      <WomenRepSubnav />
      {children}
    </div>
  );
}