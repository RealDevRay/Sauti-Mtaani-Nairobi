/**
 * Minimal, dependency-free bilingual support for the highest-traffic public
 * screens (consent, registration, the voting flow, result caveats).
 *
 * Scope note (v1): the interface chrome is bilingual; poll prompts, options and
 * server-authored error messages are stored in the database and stay in whatever
 * language staff authored them. Full content i18n is deliberately deferred —
 * see README "Localisation".
 *
 * Consent comprehension is a legal/ethical requirement, not a cosmetic one, so
 * the consent notice itself is fully translated (lib/consent.ts).
 */

export type Lang = "en" | "sw";

export const LANGS: { code: Lang; label: string; ariaLabel: string }[] = [
  { code: "en", label: "English", ariaLabel: "Switch language to English" },
  { code: "sw", label: "Kiswahili", ariaLabel: "Badilisha lugha kwenda Kiswahili" },
];

export const DEFAULT_LANG: Lang = "en";

export function isLang(value: unknown): value is Lang {
  return value === "en" || value === "sw";
}

const STRINGS: Record<string, { en: string; sw: string }> = {
  // --- shared ---
  "common.language": { en: "Language", sw: "Lugha" },
  "common.optional": { en: "optional", sw: "si lazima" },
  "common.required": { en: "required", sw: "lazima" },
  "common.optionalLong": {
    en: "This question is optional — you can skip it.",
    sw: "Swali hili si lazima — unaweza kuruka.",
  },

  // --- consent ---
  "consent.heading": { en: "Before you take part", sw: "Kabla ya kushiriki" },
  "consent.agree": { en: "I agree", sw: "Nakubali" },
  "consent.saving": { en: "Saving…", sw: "Inahifadhi…" },
  "consent.mustTick": {
    en: "Please tick the consent checkbox to continue.",
    sw: "Tafadhali weka alama kwenye kisanduku cha idhini ili kuendelea.",
  },
  "consent.checkbox": {
    en: "I have read the notice above and I agree to take part voluntarily. I understand participation has no effect on bursaries, NGAAF programmes, services or benefits.",
    sw: "Nimesoma taarifa hapo juu na nakubali kushiriki kwa hiari yangu. Naelewa kwamba kushiriki hakuna athari yoyote kwa masomo (bursari), programu za NGAAF, huduma au manufaa.",
  },

  // --- registration ---
  "register.heading": { en: "Register (first time)", sw: "Jisajili (mara ya kwanza)" },
  "register.sub": {
    en: "We only ask for ward, age band and gender. No surname, ID, phone, email or address.",
    sw: "Tunaomba kata (ward), kikundi cha umri na jinsia tu. Hatuombi jina la ukoo, kitambulisho, simu, barua pepe au anwani.",
  },
  "register.ageLegend": { en: "Age band", sw: "Kikundi cha umri" },
  "register.genderLegend": { en: "Gender", sw: "Jinsia" },
  "register.firstName": { en: "First name (optional)", sw: "Jina la kwanza (si lazima)" },
  "register.firstNameNote": {
    en: "Optional. Never shown publicly. Used only where necessary to address you respectfully.",
    sw: "Si lazima. Hatuonyeshi hadharani. Inatumika tu inapohitajika kukuhutubia kwa heshima.",
  },
  "register.submit": { en: "Save and view polls", sw: "Hifadhi na uone kura" },
  "register.saving": { en: "Saving…", sw: "Inahifadhi…" },
  "register.errWard": { en: "Please select your ward.", sw: "Tafadhali chagua kata yako." },
  "register.errAge": { en: "Please select your age band.", sw: "Tafadhali chagua kikundi cha umri." },
  "register.errGender": { en: "Please select your gender.", sw: "Tafadhali chagua jinsia." },
  "register.errNetwork": { en: "Network error. Please try again.", sw: "Hitilafu ya mtandao. Tafadhali jaribu tena." },

  // --- ward combobox ---
  "ward.label": { en: "Ward", sw: "Kata" },
  "ward.placeholder": { en: "Type to search, e.g. Kangemi…", sw: "Andika kutafuta, mf. Kangemi…" },
  "ward.hint": {
    en: "Start typing your ward or constituency name, then choose from the list.",
    sw: "Anza kuandika jina la kata au eneo lako, kisha chagua kwenye orodha.",
  },
  "ward.noResults": { en: "No ward matches that search.", sw: "Hakuna kata inayolingana na utafutaji huo." },
  "ward.results": { en: "{n} matching wards", sw: "Kata {n} zinazolingana" },
  "ward.selected": { en: "Selected ward: {name}", sw: "Kata iliyochaguliwa: {name}" },
  "ward.clear": { en: "Clear selection", sw: "Ondoa chaguo" },
  "ward.listLabel": { en: "Matching wards", sw: "Kata zinazolingana" },

  // --- voting flow ---
  "poll.progressLabel": { en: "Your progress", sw: "Maendeleo yako" },
  "poll.progress": {
    en: "{answered} of {total} questions answered",
    sw: "Maswali {answered} kati ya {total} yamejibiwa",
  },
  "poll.progressComplete": {
    en: "All required questions answered — you can submit now.",
    sw: "Maswali yote yanayohitajika yamejibiwa — unaweza kutuma sasa.",
  },
  "poll.optionalHint": {
    en: "Questions marked “optional” can be skipped.",
    sw: "Maswali yaliyoandikwa “si lazima” yanaweza kurukwa.",
  },
  "poll.requiredError": { en: "Please answer: {prompt}", sw: "Tafadhali jibu: {prompt}" },
  "poll.submit": { en: "Submit answers", sw: "Tuma majibu" },
  "poll.submitting": { en: "Submitting…", sw: "Inatuma…" },
  "poll.alreadyTitle": { en: "Already participated", sw: "Umeshashiriki" },
  "poll.alreadyBody": {
    en: "Thank you. This browser shows that you have already participated in this poll.",
    sw: "Asante. Kivinjari hiki kinaonyesha kuwa umeshiriki kwenye kura hii.",
  },
  "poll.alreadyLink": { en: "View live results", sw: "Ona matokeo ya sasa" },
  "poll.receiptNote": {
    en: "One submission per browser per poll. Clearing storage does not bypass duplicate detection.",
    sw: "Uwasilishaji mmoja kwa kila kivinjari kwa kura hii. Kufuta kumbukumbu hakuepuki ukaguzi wa marudio.",
  },

  // --- results ---
  "results.suppressedNote": {
    en: "Some results are hidden to protect privacy — see Methodology.",
    sw: "Baadhi ya matokeo yamefichwa kulinda faragha — ona Mbinu.",
  },
  "results.suppressedInline": {
    en: "hidden (fewer than 10)",
    sw: "imefichwa (chini ya 10)",
  },
};

export function t(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  const entry = STRINGS[key];
  if (!entry) return key; // Missing keys surface loudly in review, never crash a resident flow.
  let out = entry[lang] ?? entry.en;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      out = out.split(`{${k}}`).join(String(v));
    }
  }
  return out;
}

/** All keys, for the i18n completeness test. */
export function i18nKeys(): string[] {
  return Object.keys(STRINGS);
}

export function stringsFor(lang: Lang): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(STRINGS)) out[k] = v[lang] ?? v.en;
  return out;
}
