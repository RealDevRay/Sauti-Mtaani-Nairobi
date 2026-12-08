/** Shared copy for ballot + about + AI grounding (single source of truth). */
export type RubricLang = "en" | "sw";

export type NationalRatingKey =
  | "excellent"
  | "good"
  | "fair"
  | "poor"
  | "veryPoor"
  | "insufficient";

export const NATIONAL_RATING_RUBRIC: Record<
  RubricLang,
  { title: string; lead: string; aiNote: string; items: { key: NationalRatingKey; label: string; meaning: string }[] }
> = {
  en: {
    title: "What each rating means",
    lead: "Choose the option that best matches your overall view of the 2022–2026 term — Parliament, NGAAF and county projects, and impact for women, youth, and vulnerable groups.",
    aiNote:
      "Rankings count your choice only. This site does not auto-generate dossiers or evidence about individual MPs.",
    items: [
      {
        key: "excellent",
        label: "Excellent",
        meaning:
          "Strong delivery across representation, legislation/oversight, NGAAF-related work, and visible benefit in communities.",
      },
      {
        key: "good",
        label: "Good",
        meaning: "Generally effective performance with only minor gaps on the ground or in Parliament.",
      },
      {
        key: "fair",
        label: "Fair",
        meaning: "Mixed results — some visible impact but clear shortcomings in delivery or visibility.",
      },
      {
        key: "poor",
        label: "Poor",
        meaning: "Weak performance; limited impact from NGAAF/projects or weak representation in your view.",
      },
      {
        key: "veryPoor",
        label: "Very poor",
        meaning: "Serious failure on the mandate or on-the-ground delivery during the term.",
      },
      {
        key: "insufficient",
        label: "Insufficient information",
        meaning:
          "You do not know enough about this representative to judge — honest non-score (not counted in approval %).",
      },
    ],
  },
  sw: {
    title: "Maana ya kila chaguo",
    lead: "Chagua kinachoendana na tathmini yako ya muhula wa 2022–2026 — Bunge, NGAAF na miradi kauntini, na athari kwa wanawake, vijana na wanyonge.",
    aiNote:
      "Nafasi zinatokana na chaguo lako pekee. Tovuti hii haijengi kiotomatiki dossier au ushahidi kuhusu MBunge mmoja mmoja.",
    items: [
      {
        key: "excellent",
        label: "Nzuri sana",
        meaning:
          "Utendaji imara katika uwakilishi, sheria/ukaguzi, kazi za NGAAF, na manufaa yanayoonekana jamii.",
      },
      {
        key: "good",
        label: "Nzuri",
        meaning: "Utendaji mzuri kwa ujumla, na mapungufu madogo tu mashinani au Bungeni.",
      },
      {
        key: "fair",
        label: "Wastani",
        meaning: "Mchanganyiko — athari fulani lakini mapungufu wazi katika utoaji au kuonekana.",
      },
      {
        key: "poor",
        label: "Mbaya",
        meaning: "Utendaji dhaifu; athari ndogo kutoka NGAAF/miradi au uwakilishi dhaifu kwa maoni yako.",
      },
      {
        key: "veryPoor",
        label: "Mbaya sana",
        meaning: "Kushindwa kikubwa katika wajibu au utoaji mashinani wakati wa muhula.",
      },
      {
        key: "insufficient",
        label: "Taarifa haitoshi",
        meaning:
          "Hujui vya kutosha kumtathmini — uaminifu, si alama dhidi yake (haipo katika % ya kukubalika).",
      },
    ],
  },
};

/** Compact facts for Groq (full rubric lives on the ballot — keep under prompt size limits). */
export function nationalRubricFactsForAssist(lang: RubricLang): string[] {
  return lang === "sw"
    ? [
        "Kura ya Wanawake 2026: swali 1 — tathmini 2022–2026 (Bunge, NGAAF, miradi).",
        "Nzuri sana/Nzuri = utendaji imara/mzuri; Wastani = mchanganyiko; Mbaya/Mbaya sana = dhaifu; Taarifa haitoshi = hujui (haihesabiwi kwenye % ya kukubalika).",
        "Nafasi ni kutokana na kura tu, si dossier za AI.",
      ]
    : [
        "Women Reps 2026 poll: one overall 2022–2026 rating (Parliament, NGAAF, projects, community impact).",
        "Excellent/Good = strong/effective; Fair = mixed; Poor/Very poor = weak/failing; Insufficient information = can't judge (excluded from approval %).",
        "Rankings come from votes only, not AI-generated dossiers.",
      ];
}