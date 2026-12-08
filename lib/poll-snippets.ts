/**
 * Engaging snippets, badges, and calls-to-action for all 9 Nairobi polls.
 * Used for dynamic Next Poll recommendation cards on /thanks and /results pages.
 */

export interface PollSnippetMeta {
  badgeEn: string;
  badgeSw: string;
  snippetEn: string;
  snippetSw: string;
  actionEn: string;
  actionSw: string;
}

export const POLL_SNIPPETS: Record<string, PollSnippetMeta> = {
  "a1111111-1111-4111-8111-111111111101": {
    badgeEn: "🇰🇪 NATIONAL · 2026 PERFORMANCE",
    badgeSw: "🇰🇪 KITAIFA · UTENDAJI 2026",
    snippetEn: "Rate your county Woman Representative’s overall performance — voluntary ratings for all 47 counties.",
    snippetSw: "Tathmini utendaji wa Mwakilishi wa Wanawake wa kaunti yako — ukadiriaji wa hiari kwa kaunti 47.",
    actionEn: "Rate Your Woman Rep",
    actionSw: "Tathmini Mwakilishi wa Wanawake",
  },
  // Flagship 2027
  "55555555-5555-4555-8555-555555555555": {
    badgeEn: "🔥 HIGH PROFILE · 2027 SURVEY",
    badgeSw: "🔥 KURA MAARUFU · UTAFITI 2027",
    snippetEn: "Cast your vote for Nairobi Woman Rep 2027 — see live rankings and constituent sentiment across 17 sub-counties.",
    snippetSw: "Piga kura yako ya Mwakilishi wa Wanawake 2027 — tazama matokeo ya moja kwa moja katika maeneo bunge 17.",
    actionEn: "Vote in 2027 Survey",
    actionSw: "Piga Kura ya 2027",
  },
  // Performance
  "11111111-1111-4111-8111-111111111111": {
    badgeEn: "⭐ PERFORMANCE AUDIT",
    badgeSw: "⭐ TATHMINI YA UTENDAJI",
    snippetEn: "Rate Hon. Esther Passaris's overall delivery and voice what top priority her office should champion next year.",
    snippetSw: "Mpe alama Mhe. Esther Passaris kwa utendaji wake na taja kipaumbele kikuu anachopaswa kusimamia mwakani.",
    actionEn: "Rate Performance",
    actionSw: "Tathmini Utendaji",
  },
  // Access & Responsiveness
  "22222222-2222-4222-8222-222222222222": {
    badgeEn: "📋 CITIZEN ACCESS AUDIT",
    badgeSw: "📋 UKAGUZI WA UPATIKANAJI",
    snippetEn: "Tell the Office how accessible staff are and whether ordinary residents like you are genuinely being heard.",
    snippetSw: "Eleza ofisi jinsi ilivyo rahisi kufikia ofisi na kama wakazi wa kawaida wanasikilizwa kikweli.",
    actionEn: "Check Office Access",
    actionSw: "Kagua Upatikanaji",
  },
  // NGAAF Awareness
  "33333333-3333-4333-8333-333333333333": {
    badgeEn: "🌸 NGAAF AWARENESS & FUNDS",
    badgeSw: "🌸 UFAHAMU WA FEDHA ZA NGAAF",
    snippetEn: "Have you or your family applied for NGAAF bursaries or women enterprise grants? Tell us your experience.",
    snippetSw: "Wewe au familia yako mmewahi kuomba bursari au msaada wa NGAAF? Shiriki uzoefu wako nasi.",
    actionEn: "Review NGAAF Funds",
    actionSw: "Kagua Fedha za NGAAF",
  },
  // Ward Priorities
  "44444444-4444-4444-8444-444444444444": {
    badgeEn: "🗳️ WARD PRIORITIES",
    badgeSw: "🗳️ VIPAUMBELE VYA KATA",
    snippetEn: "Pick the 3 most urgent issues in YOUR ward — water, roads, jobs, health, or sanitation. Open all year.",
    snippetSw: "Chagua masuala 3 ya dharura zaidi KATIKA kata yako — maji, barabara, ajira, afya, au usafi.",
    actionEn: "Rank Ward Priorities",
    actionSw: "Panga Vipaumbele vya Kata",
  },
  // Economic Empowerment
  "66666666-6666-4666-8666-666666666666": {
    badgeEn: "✨ NEW NGAAF POLL",
    badgeSw: "✨ KURA MPYA YA NGAAF",
    snippetEn: "Equipment vs cash grants: what creates sustainable jobs and lasting wealth for Nairobi groups?",
    snippetSw: "Vifaa vya kazi dhidi ya ruzuku ya fedha: ni nini kinachojenga ajira na biashara endelevu kwa vikundi?",
    actionEn: "Vote on Group Support",
    actionSw: "Piga Kura ya Uwezeshaji",
  },
  // Menstrual Hygiene
  "77777777-7777-4777-8777-777777777777": {
    badgeEn: "✨ NEW POLL · SCHOOL HEALTH",
    badgeSw: "✨ KURA MPYA · AFYA YA SHULE",
    snippetEn: "Are free government sanitary towels reaching girls in your ward's schools? Help eliminate period poverty.",
    snippetSw: "Je, taulo za bure za serikali zinawafikia wasichana shuleni katika kata yako? Saidia kutokomeza umaskini wa hedhi.",
    actionEn: "Help Protect Schoolgirls",
    actionSw: "Saidia Wasichana Shuleni",
  },
  // Tackling GBV
  "88888888-8888-4888-8888-888888888888": {
    badgeEn: "✨ NEW NGAAF POLL · GBV RESCUE",
    badgeSw: "✨ KURA MPYA YA NGAAF · MSAADA WA GBV",
    snippetEn: "Where should emergency affirmative action funds go — safe shelters, legal aid, or trauma counseling?",
    snippetSw: "Rasilimali za dharura zipelekwe wapi — vituo salama vya waathirika, mawakili wa bure, au ushauri nasaha?",
    actionEn: "Direct GBV Resources",
    actionSw: "Elekeza Rasilimali za GBV",
  },
  // Parliamentary Priorities
  "99999999-9999-4999-8999-999999999999": {
    badgeEn: "✨ NEW POLL · PARLIAMENT",
    badgeSw: "✨ KURA MPYA · BUNGENI",
    snippetEn: "What national legislation, bills, and budget fights should Mhe. Passaris champion on the floor of Parliament?",
    snippetSw: "Ni miswada gani ya kitaifa na bajeti ambazo Mhe. Passaris anapaswa kuzipigania Bungeni?",
    actionEn: "Guide Parliamentary Bills",
    actionSw: "Ongoza Miswada ya Bunge",
  },
};

export function getPollSnippet(pollId: string, lang: "en" | "sw" = "en") {
  const meta = POLL_SNIPPETS[pollId];
  if (!meta) {
    return {
      badge: lang === "sw" ? "✨ KURA INAYOFUATA" : "✨ NEXT CIVIC POLL",
      snippet: lang === "sw" ? "Toa maoni yako kuhusu masuala ya Kaunti ya Nairobi." : "Share your views on essential Nairobi County civic issues.",
      action: lang === "sw" ? "Shiriki Kura Hii" : "Take This Poll",
    };
  }
  return {
    badge: lang === "sw" ? meta.badgeSw : meta.badgeEn,
    snippet: lang === "sw" ? meta.snippetSw : meta.snippetEn,
    action: lang === "sw" ? meta.actionSw : meta.actionEn,
  };
}
