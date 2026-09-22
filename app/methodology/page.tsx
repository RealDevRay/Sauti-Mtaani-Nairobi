"use client";
import { MethodologyBlock } from "@/components/MethodologyBlock";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

export default function MethodologyPage() {
  const [lang] = useLang();
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-nairobi-deep dark:text-warm-sand">
        {t(lang, "home.methodology")}
      </h1>
      <MethodologyBlock />
    </div>
  );
}
