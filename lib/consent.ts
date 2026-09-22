export const CONSENT_VERSION = "v1";

export const CONSENT_TEXT = `OFFICIAL CONSENT NOTICE — Sauti Mtaani Nairobi. Controller: Office of the Nairobi Woman Representative, Hon. Esther Passaris (NGAAF Patron, Nairobi County). We collect: your ward, age band, gender, optional first name, your poll answers, consent version and time. To limit repeat submissions we process a one-way salted network digest and a coarse browser signal (browser family, screen size class, timezone, language); we never store raw network addresses or detailed device fingerprints. Purpose: understand resident priorities and improve programmes and services. Participation is voluntary and has no effect on eligibility for bursaries, NGAAF programmes, government assistance, public services, opportunities, or benefits. Default retention is 24 months. You may request deletion at any time via Delete My Data. Contact the Controller via the details in the footer.`;
// ~150 words, plain language. Material changes require a new version row.

/**
 * Kiswahili translation of the consent notice. Consent comprehension is a
 * legal/ethical requirement for this audience, so the notice itself — not just
 * the UI chrome — is translated. Both versions describe identical processing;
 * any material change requires a NEW consent version row in the DB.
 */
export const CONSENT_TEXT_SW = `TANGAZO RASMI LA IDHINI — Sauti Mtaani Nairobi. Msimamizi wa data: Ofisi ya Mwakilishi wa Wanawake wa Nairobi, Mhe. Esther Passaris (Mlezi wa NGAAF, Kaunti ya Nairobi). Tunakusanya: kata yako, kikundi cha umri, jinsia, jina la kwanza (si lazima), majibu yako ya kura, toleo la idhini na muda wake. Ili kupunguza marudio tunatengeneza alama ya mtandao ya njia moja (salted digest) na ishara nyepesi ya kivinjari (aina ya kivinjari, ukubwa wa skrini, saa za eneo, lugha); hatuhifadhi anwani halisi za mtandao wala alama za kina za kifaa. Lengo: kuelewa vipaumbele vya wakazi na kuboresha programu na huduma. Kushiriki ni kwa hiari na hakuna athari yoyote kwa ustahiki wa masomo (bursari), programu za NGAAF, msaada wa serikali, huduma za umma, fursa au manufaa. Muda wa kawaida wa kuhifadhi data ni miezi 24. Unaweza kuomba kufutwa wakati wowote kupitia “Futa Data Yangu”. Wasiliana na Msimamizi kupitia taarifa zilizo sehemu ya chini ya ukurasa.`;

export interface ConsentSection {
  heading: string;
  body: string;
}

/**
 * The same notice chunked into short labelled sections. One dense paragraph is
 * harder to actually understand — especially for a low-literacy general public
 * audience — so the consent page renders these with the full text kept below.
 */
export const CONSENT_SECTIONS: Record<"en" | "sw", ConsentSection[]> = {
  en: [
    {
      heading: "What we collect",
      body: "Your ward, age band, gender, an optional first name, your poll answers, and the consent version and time.",
    },
    {
      heading: "Why, and how we limit repeats",
      body: "To understand resident priorities and improve programmes and services. To make repeat submissions harder we process a one-way salted network digest and a coarse browser signal (browser family, screen size class, timezone, language) — never your raw network address, and never a detailed device fingerprint.",
    },
    {
      heading: "What never happens",
      body: "Participation is voluntary and has no effect on eligibility for bursaries, NGAAF programmes, government assistance, public services, opportunities or benefits. Your name is never published, and written answers are never published individually.",
    },
    {
      heading: "Your rights",
      body: "Default retention is 24 months. You may request deletion at any time from Delete My Data. The Controller's contact details are in the footer.",
    },
  ],
  sw: [
    {
      heading: "Tunachokusanya",
      body: "Kata yako, kikundi cha umri, jinsia, jina la kwanza (si lazima), majibu yako ya kura, na toleo la idhini pamoja na muda wake.",
    },
    {
      heading: "Kwa nini, na jinsi tunavyopunguza marudio",
      body: "Ili kuelewa vipaumbele vya wakazi na kuboresha programu na huduma. Ili kufanya marudio kuwa magumu tunatengeneza alama ya mtandao ya njia moja na ishara nyepesi ya kivinjari (aina ya kivinjari, ukubwa wa skrini, saa za eneo, lugha) — hatuhifadhi anwani halisi ya mtandao, wala alama za kina za kifaa.",
    },
    {
      heading: "Kisichotokea kamwe",
      body: "Kushiriki ni kwa hiari na hakuna athari kwa ustahiki wa bursari, programu za NGAAF, msaada wa serikali, huduma za umma, fursa au manufaa. Jina lako haliwekwa hadharani, na majibu ya maandishi hayaonyeshwi moja moja.",
    },
    {
      heading: "Haki zako",
      body: "Muda wa kawaida wa kuhifadhi ni miezi 24. Unaweza kuomba kufutwa wakati wowote kupitia “Futa Data Yangu”. Taarifa za Msimamizi ziko sehemu ya chini ya ukurasa.",
    },
  ],
};

export function consentNotice(lang: "en" | "sw"): string {
  return lang === "sw" ? CONSENT_TEXT_SW : CONSENT_TEXT;
}

export function consentSections(lang: "en" | "sw"): ConsentSection[] {
  return CONSENT_SECTIONS[lang] ?? CONSENT_SECTIONS.en;
}

export const METHODOLOGY_TEXT = `These results come from an online, self-selected group of participants. They are not necessarily representative of the Nairobi population and should not be interpreted as a scientific opinion poll.`;

const METHODOLOGY_TEXT_SW = `Matokeo haya yanatokana na kundi la washiriki mtandaoni waliojichagulia wenyewe. Si lazima yawakilishe wakazi wote wa Nairobi na hayapaswi kutafsiriwa kama uchunguzi wa kisayansi wa maoni.`;

export const NO_EFFECT_NOTICE =
  "Participation in these polls has no effect on eligibility for bursaries, NGAAF programmes, government assistance, public services, opportunities, or benefits.";

const NO_EFFECT_NOTICE_SW =
  "Kushiriki kwenye kura hizi hakuna athari yoyote kwa ustahiki wa masomo (bursari), programu za NGAAF, msaada wa serikali, huduma za umma, fursa au manufaa.";

/** Lang-aware variants for the two short public-facing disclaimers above. */
export function noEffectNotice(lang: "en" | "sw"): string {
  return lang === "sw" ? NO_EFFECT_NOTICE_SW : NO_EFFECT_NOTICE;
}

export function methodologyText(lang: "en" | "sw"): string {
  return lang === "sw" ? METHODOLOGY_TEXT_SW : METHODOLOGY_TEXT;
}
