import { cookies } from "next/headers";
import { NationalPollAbout } from "@/components/NationalPollAbout";
import { resolveLang, LANG_COOKIE } from "@/lib/lang-cookie";
import { getNationalRankingEligibilityThreshold } from "@/lib/national-threshold";

export default async function NationalPollAboutPage() {
  const initialLang = resolveLang(cookies().get(LANG_COOKIE)?.value);
  const threshold = await getNationalRankingEligibilityThreshold();
  return <NationalPollAbout initialLang={initialLang} threshold={threshold} />;
}
