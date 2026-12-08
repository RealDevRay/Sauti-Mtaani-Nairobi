"use client";
import Link from "next/link";
import { methodologyText } from "@/lib/consent";
import { useLang } from "@/lib/use-lang";

export function RankingMethodology() {
  const [lang] = useLang();
  return (
    <p className="text-xs leading-relaxed text-text-secondary dark:text-stone-400">
      {methodologyText(lang)}{" "}
      <Link href="/methodology" className="font-semibold text-nairobi-deep underline dark:text-warm-sand">
        {lang === "sw" ? "Soma zaidi" : "Read more"}
      </Link>
    </p>
  );
}