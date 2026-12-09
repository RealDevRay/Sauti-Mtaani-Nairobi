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
  "a11y.skipToMain": { en: "Skip to main content", sw: "Nenda moja kwa moja hadi maudhui" },
  "nav.scrollHint": { en: "More tabs — scroll sideways", sw: "Vichupo vingine — telezesha upande" },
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
  "register.errCounty": { en: "Please select your county.", sw: "Tafadhali chagua kaunti yako." },
  "register.subNational": {
    en: "We ask for your county (anywhere in Kenya), age band and gender. Nairobi County residents also pick their ward and constituency.",
    sw: "Tunaomba kaunti yako (popote Kenya), kikundi cha umri na jinsia. Wakazi wa Kaunti ya Nairobi pia huchagua kata na eneo bunge.",
  },
  "register.nationalCountyHint": {
    en: "Select your county. You will rate your county’s Woman Representative only — not a candidate from another county.",
    sw: "Chagua kaunti yako. Utataathmini Mwakilishi wa Wanawake wa kaunti hiyo pekee — si mgombea kutoka kaunti nyingine.",
  },
  "register.nationalNonNairobiWardNote": {
    en: "National participation does not require a Nairobi ward for counties outside Nairobi.",
    sw: "Huduma za taifa hazihitaji kata ya Nairobi kwa kaunti nyingine.",
  },
  "register.submitNational": { en: "Save and continue to the poll", sw: "Hifadhi na endelea kwenye kura" },
  "register.step": { en: "Step 2 of 2 — Register", sw: "Hatua ya 2 kati ya 2 — Usajili" },
  "register.rereadConsent": { en: "← Re-read the consent notice", sw: "← Soma tena taarifa ya idhini" },

  // --- county combobox (national) ---
  "county.label": { en: "County", sw: "Kaunti" },
  "county.placeholder": { en: "Search county or representative", sw: "Tafuta kaunti au mwakilishi" },
  "county.listLabel": { en: "Kenya counties", sw: "Kaunti za Kenya" },
  "county.selected": { en: "Selected: {county} — {rep}", sw: "Umechagua: {county} — {rep}" },

  // --- women reps 2026 section ---
  "womenReps.sectionLabel": { en: "National · 2026", sw: "Kitaifa · 2026" },
  "womenReps.sectionTitle": {
    en: "Women Representatives performance",
    sw: "Utendaji wa Mawakilishi wa Wanawake",
  },
  "womenReps.sectionSub": {
    en: "One vote per person · All 47 counties · Parliament, NGAAF & ground impact (2022–2027)",
    sw: "Kura moja kwa mtu · Kaunti 47 · Bunge, NGAAF na athari mashinani (2022–2027)",
  },
  "womenReps.nav.vote": { en: "Rate your Woman Rep", sw: "Tathmini Mwakilishi wako" },
  "womenReps.nav.rankings": { en: "Live rankings", sw: "Viwango hai" },
  "womenReps.nav.aria": {
    en: "Women Representatives poll 2026",
    sw: "Kura ya Mawakilishi wa Wanawake 2026",
  },
  "womenReps.hubNavHint": {
    en: "Rankings are built only from those votes (not from a separate research file on this site).",
    sw: "Nafasi zinatengenezwa kwa kura hizo tu (si faili tofauti ya utafiti kwenye tovuti hii).",
  },
  "womenReps.aboutLink": { en: "How the rankings are calculated", sw: "Jinsi nafasi zinavyohesabiwa" },
  "womenReps.hubIntro": {
    en: "One question, one vote per person — your judgment of the full 2022–2026 term: representation and Parliament, NGAAF funds and projects, and impact on the ground. The rankings are built only from those votes.",
    sw: "Swali moja, kura moja kwa mtu — tathmini yako ya muhula 2022–2026: uwakilishi na Bunge, fedha na miradi ya NGAAF, na athari mashinani. Nafasi zinatengenezwa kwa kura hizo tu.",
  },
  "womenReps.rankingsLink": { en: "rankings", sw: "nafasi" },
  "womenReps.directoryTitle": { en: "County directory", sw: "Orodha ya kaunti" },
  "womenReps.directoryNote": {
    en: "Names and photos for orientation only — not performance scores. Portraits courtesy of KEWOPA.",
    sw: "Majina na picha kwa mwongozo tu — si alama za utendaji. Picha kwa hisani ya KEWOPA.",
  },
  "womenReps.profile.role": { en: "County Woman Representative", sw: "Mwakilishi wa Wanawake wa Kaunti" },
  "womenReps.profile.parliament": { en: "Read the National Assembly profile", sw: "Soma wasifu wa Bunge la Kitaifa" },
  "womenReps.profile.results": { en: "Live poll results for {county}", sw: "Matokeo ya moja kwa moja ya {county}" },
  "womenReps.profile.rank": { en: "National rank", sw: "Nafasi ya kitaifa" },
  "womenReps.profile.unranked": { en: "This county has no published rank yet.", sw: "Kaunti hii bado haina nafasi iliyochapishwa." },
  "womenReps.profile.portraitCredit": { en: "Portrait by KEWOPA", sw: "Picha kutoka KEWOPA" },

  // --- national share & poster ---
  "national.share.sectionTitle": {
    en: "Share the leaderboard & invite votes",
    sw: "Shiriki viwango na mwaliko wa kura",
  },
  "national.share.sectionBody": {
    en: "Send a WhatsApp link with the top rankings — or invite others to rate their county Woman Rep.",
    sw: "Tuma kiungo cha WhatsApp chenye nafasi za mwanzo — au waalike wengine kutathmini Mwakilishi wa Wanawake wa kaunti yao.",
  },
  "national.share.whatsappRankings": {
    en: "Share rankings on WhatsApp",
    sw: "Shiriki viwango kwa WhatsApp",
  },
  "national.share.whatsappBallot": {
    en: "Invite to vote on WhatsApp",
    sw: "Alika kupiga kura kwa WhatsApp",
  },
  "national.share.copyLink": { en: "Copy link", sw: "Nakili kiungo" },
  "national.share.copied": { en: "Link copied!", sw: "Kimenakiliwa!" },
  "national.share.ballotInstead": { en: "Share ballot link instead →", sw: "Shiriki kiungo cha kura badala yake →" },
  "national.share.rankingsInstead": { en: "Share live rankings instead →", sw: "Shiriki viwango badala yake →" },
  "national.share.aria": { en: "Share and download", sw: "Shiriki na pakua" },
  "share.menu.more": { en: "More share options…", sw: "Chaguo zingine za kushiriki…" },
  "national.poster.title": { en: "Download rankings poster", sw: "Pakua bango la matokeo" },
  "national.poster.trigger": { en: "Download poster", sw: "Pakua bango" },
  "national.poster.downloadFailed": {
    en: "Could not download the poster. Please try again.",
    sw: "Bango halikuweza kupakuliwa. Tafadhali jaribu tena.",
  },
  "national.poster.topN": { en: "Top {n}", sw: "Bora {n}" },
  "national.rankings.search": {
    en: "Search representative or county",
    sw: "Tafuta mwakilishi au kaunti",
  },
  "national.rankings.tiedRank": { en: "Tied #{rank}", sw: "Sare #{rank}" },
  "national.rankings.approval": { en: "Positive approval", sw: "Asilimia ya kukubalika" },
  "national.rankings.countyProfile": { en: "Representative profile", sw: "Wasifu wa mwakilishi" },
  "national.rankings.live": { en: "Live", sw: "Moja kwa moja" },
  "national.rankings.order": {
    en: "Ranked by the percentage of ratings marked Excellent or Good. Counties with the same approval share a rank, with more ratings listed first.",
    sw: "Nafasi hupangwa kwa asilimia ya tathmini za Nzuri sana au Nzuri. Kaunti zenye asilimia sawa hupata nafasi moja, na kaunti yenye tathmini nyingi zaidi huonyeshwa kwanza.",
  },
  "national.rankings.positiveCount": {
    en: "{positive} of {total} rated Excellent or Good",
    sw: "{positive} kati ya {total} walichagua Nzuri sana au Nzuri",
  },
  "national.rankings.awaitingResponses": { en: "Awaiting responses", sw: "Tunasubiri majibu" },
  "national.rankings.formula": {
    en: "Positive approval (%) = (Excellent + Good) ÷ (Excellent + Good + Fair + Poor + Very poor) × 100",
    sw: "Asilimia ya kukubalika = (Nzuri sana + Nzuri) ÷ (Nzuri sana + Nzuri + Wastani + Mbaya + Mbaya sana) × 100",
  },
  "national.rankings.methodologyLink": { en: "Ranking methodology", sw: "Mbinu ya kupanga nafasi" },
  "national.rankings.temporarilyUnavailable": {
    en: "National results are temporarily unavailable.",
    sw: "Matokeo ya kitaifa hayapatikani kwa sasa.",
  },
  "national.rankings.refreshFailed": {
    en: "Could not refresh the rankings. Showing the last results loaded.",
    sw: "Matokeo mapya hayakupatikana. Matokeo yaliyopakiwa mara ya mwisho ndiyo yanayoonyeshwa.",
  },
  "national.rankings.retry": { en: "Retry", sw: "Jaribu tena" },

  "national.methodology.title": { en: "How this poll works", sw: "Jinsi kura hii inavyofanya kazi" },
  "national.methodology.intro": {
    en: "Give one overall rating for your county’s Woman Representative based on her work in Parliament and in your county during 2022–2026.",
    sw: "Toa tathmini moja ya jumla ya utendaji wa Mwakilishi wa Wanawake wa kaunti yako Bungeni na katika kaunti yako kati ya 2022 na 2026.",
  },
  "national.methodology.tallies": {
    en: "The results combine demo ratings added at launch with ratings from residents. Each rating is counted in the county recorded when it was submitted.",
    sw: "Matokeo yanajumuisha tathmini za majaribio zilizowekwa wakati wa uzinduzi pamoja na tathmini za wakazi. Kila tathmini huhesabiwa katika kaunti iliyorekodiwa ilipowasilishwa.",
  },
  "national.methodology.ratingGroups": {
    en: "Excellent and Good are positive ratings. Fair is neutral. Poor and Very poor are negative. All five count toward the total used for approval. “Insufficient information” counts toward participation only.",
    sw: "Nzuri sana na Nzuri ni tathmini chanya. Wastani ni tathmini ya kati. Mbaya na Mbaya sana ni tathmini hasi. Chaguo hizo tano hujumuishwa katika jumla inayotumika kukokotoa asilimia ya kukubalika. “Taarifa haitoshi” huhesabiwa katika idadi ya walioshiriki pekee.",
  },
  "national.methodology.example": {
    en: "For example, 2 positive ratings out of 3 give 66.7% approval. That ranks above 5 positive ratings out of 9, which give 55.6% approval.",
    sw: "Kwa mfano, tathmini chanya 2 kati ya 3 hutoa asilimia 66.7 ya kukubalika. Asilimia hiyo iko juu ya asilimia 55.6 inayotokana na tathmini chanya 5 kati ya 9.",
  },
  "national.methodology.threshold": {
    en: "The minimum number of substantive ratings a county needs to receive a rank is {threshold}.",
    sw: "Idadi ya chini ya tathmini zinazotumika kuipa kaunti nafasi ni {threshold}.",
  },
  "national.methodology.scopeTitle": { en: "What you are asked to judge", sw: "Unachotathmini" },
  "national.methodology.scopeIntro": {
    en: "Give one rating for the period as a whole, taking into account the following areas of work.",
    sw: "Toa tathmini moja kwa kipindi hicho chote kwa kuzingatia maeneo yafuatayo ya kazi.",
  },
  "national.methodology.parliament": {
    en: "Legislation, oversight, and representation in the National Assembly",
    sw: "Utungaji wa sheria, uangalizi na uwakilishi katika Bunge la Kitaifa",
  },
  "national.methodology.projects": {
    en: "NGAAF-related programmes, devolution of funds, and county projects you know about",
    sw: "Mipango inayohusiana na NGAAF, ugatuzi wa fedha na miradi ya kaunti unayoifahamu",
  },
  "national.methodology.impact": {
    en: "Visible impact for women, youth, and vulnerable groups in your community",
    sw: "Athari zinazoonekana kwa wanawake, vijana na makundi yaliyo katika mazingira magumu katika jamii yako",
  },
  "national.methodology.sourcesTitle": { en: "Other information on this site", sw: "Taarifa nyingine kwenye tovuti hii" },
  "national.methodology.profiles": {
    en: "County profiles provide names, photos, and links to parliamentary profiles for reference.",
    sw: "Wasifu wa kaunti una majina, picha na viungo vya wasifu wa Bunge kwa marejeleo.",
  },
  "national.methodology.aiHelp": {
    en: "Ask Sauti Mtaani can explain the rating options and poll rules. Each rating reflects the participant’s own judgment.",
    sw: "Uliza Sauti Mtaani inaweza kueleza chaguo za tathmini na kanuni za kura. Kila tathmini huonyesha maoni ya mshiriki mwenyewe.",
  },
  "national.methodology.otherPolls": {
    en: "Nairobi ward polls and the 2027 preference survey each publish their own results.",
    sw: "Kura za kata za Nairobi na utafiti wa mapendeleo wa 2027 huchapisha matokeo yao kando.",
  },
  "national.methodology.limitsTitle": { en: "Limitations", sw: "Mipaka ya matokeo" },
  "national.methodology.limits": {
    en: "Participants choose to take part online. Their views may differ from those of voters across Kenya. Each registered participant may submit one rating for this poll. Participation has no effect on bursaries, NGAAF programmes, or government services.",
    sw: "Washiriki hujiunga kwa hiari mtandaoni. Maoni yao yanaweza kutofautiana na maoni ya wapiga kura kote Kenya. Kila mshiriki aliyejisajili anaweza kutoa tathmini moja katika kura hii. Kushiriki hakuathiri ufadhili wa masomo, mipango ya NGAAF au huduma za serikali.",
  },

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
  "poll.duplicateBlockedNotice": {
    en: "Duplicate vote prevented: This browser or device has already submitted a response for this poll. Repeat votes are strictly rejected by the server to protect election integrity.",
    sw: "Kura ya marudio imezuiwa: Kivinjari au kifaa hiki kimeshawasilisha jibu kwa kura hii. Kura za marudio zinakataliwa kabisa na seva ili kulinda uadilifu wa uchaguzi.",
  },

  // --- results ---
  "results.suppressedNote": {
    en: "Counts update live as residents vote. Individual answers are never shown — see Methodology.",
    sw: "Hesabu hubadilika moja kwa moja wakazi wanapopiga kura. Majibu ya mtu mmoja mmoja hayaonyeshwi — ona Mbinu.",
  },
  "results.suppressedInline": {
    en: "hidden for privacy",
    sw: "imefichwa kwa faragha",
  },

  // --- header ---
  "header.tagline": {
    en: "Your voice. Your ward. Your Nairobi.",
    sw: "Sauti yako. Kata yako. Nairobi yako.",
  },
  "header.office": {
    en: "Office of the Nairobi Woman Representative",
    sw: "Ofisi ya Mwakilishi wa Wanawake Kaunti ya Nairobi",
  },
  "header.passaris": {
    en: "Hon. Esther Passaris",
    sw: "Mhe. Esther Passaris",
  },
  "header.ngaafPatron": {
    en: "NGAAF Patron, Nairobi County",
    sw: "Mlezi wa NGAAF, Kaunti ya Nairobi",
  },
  "nav.about": {
    en: "About",
    sw: "Kuhusu",
  },

  // --- homepage ---
  "home.heroOverline": {
    en: "Sauti Mtaani · National · 2026 · All 47 counties",
    sw: "Sauti Mtaani · Kitaifa · 2026 · Kaunti 47",
  },
  "home.heroTitle": {
    en: "Women Representatives Performance Rankings",
    sw: "Ukadiriaji wa Utendaji wa Mawakilishi wa Wanawake",
  },
  "home.heroBody": {
    en: "Rate your county Woman Representative’s overall performance (2022–2026). One voluntary rating per person, per county — separate from the documented achievements dashboard. Nairobi residents can also use ward and NGAAF polls below.",
    sw: "Tathmini utendaji wa Mwakilishi wa Wanawake wa kaunti yako (2022–2026). Kura moja ya hiari kwa mtu, kwa kaunti — tofauti na dashibodi ya mafanikio yaliyodokumentishwa. Wakazi wa Nairobi wanaweza pia kutumia kura za kata na NGAAF hapo chini.",
  },
  "home.takePart": { en: "Rate your Woman Representative", sw: "Tathmini Mwakilishi wako wa Wanawake" },
  "home.seeResults": { en: "National rankings", sw: "Nafasi za kitaifa" },
  "home.nairobi2027": {
    en: "Nairobi only: 2027 preference survey →",
    sw: "Nairobi pekee: utafiti wa mapendekezo 2027 →",
  },
  "home.howItWorks": { en: "How it works", sw: "Jinsi inavyofanya kazi" },
  "home.step1": { en: "Read the short consent notice.", sw: "Soma taarifa fupi ya idhini." },
  "home.step2": {
    en: "Register with your county (Nairobi wards only if your county is Nairobi), age band and gender.",
    sw: "Jisajili kwa kaunti yako (kata za Nairobi ikiwa uko Nairobi), kikundi cha umri na jinsia.",
  },
  "home.step3": { en: "Answer a 2–4 question poll.", sw: "Jibu kura yenye maswali 2–4." },
  "home.step4": {
    en: "See privacy-safe live results.",
    sw: "Ona matokeo ya sasa yaliyolindwa kifaragha.",
  },
  "home.ngaafFund": {
    en: "National Government Affirmative Action Fund",
    sw: "Mfuko wa Hatua Maalum wa Serikali ya Kitaifa (NGAAF)",
  },
  "home.ngaafCounty": {
    en: "NGAAF Nairobi County",
    sw: "NGAAF Kaunti ya Nairobi",
  },
  "home.ngaafBody": {
    en: "Hon. Esther Passaris is the NGAAF Patron for Nairobi County. One poll asks about awareness and experience of NGAAF-supported programmes.",
    sw: "Mhe. Esther Passaris ni Mlezi wa NGAAF kwa Kaunti ya Nairobi. Kura moja inauliza kuhusu ufahamu na uzoefu wa programu zinazoungwa mkono na NGAAF.",
  },
  "home.ngaafLink": { en: "Find the NGAAF poll", sw: "Tafuta kura ya NGAAF" },
  "home.privacyHeading": { en: "Your privacy", sw: "Faragha yako" },
  "home.privacyBody": {
    en: "We collect the minimum needed: ward, age band, gender, optional first name and your answers. We never ask for surname, ID, phone, email, address or GPS. Repeat submissions are limited with one-way salted digests — never raw network addresses. All aggregate counts are shown live; individual answers and identities are never published.",
    sw: "Tunakusanya kiwango cha chini kinachohitajika: kata, kikundi cha umri, jinsia, jina la kwanza (si lazima) na majibu yako. Hatuombi kamwe jina la ukoo, kitambulisho, simu, barua pepe, anwani au GPS. Uwasilishaji wa marudio unadhibitiwa kwa alama za njia moja (salted digests) — kamwe si anwani halisi za mtandao. Hesabu zote za jumla zinaonyeshwa moja kwa moja; majibu ya mtu mmoja mmoja na utambulisho hauonyeshwi kamwe.",
  },
  "home.privacyNotice": { en: "Privacy Notice", sw: "Taarifa ya Faragha" },
  "home.methodology": { en: "Methodology", sw: "Mbinu" },
  "home.deleteData": { en: "Delete My Data", sw: "Futa Data Yangu" },

  // --- polls listing ---
  "polls.heading": { en: "Open polls", sw: "Kura Zilizo Wazi" },
  "polls.body": {
    en: "Choose a poll. First-time participants complete a short consent notice and registration (ward, age band, gender).",
    sw: "Chagua kura. Wanaoshiriki kwa mara ya kwanza watajaza taarifa fupi ya idhini na usajili (kata, kikundi cha umri, jinsia).",
  },

  // --- poll card ---
  "pollcard.takePart": { en: "Take part", sw: "Shiriki" },
  "pollcard.liveResults": { en: "Live results", sw: "Matokeo ya sasa" },
  "pollcard.openAllYear": { en: "Open all year", sw: "Wazi mwaka mzima" },
  "pollcard.questionsStatus": {
    en: "{n} questions · Status: {status}",
    sw: "Maswali {n} · Hali: {status}",
  },
  // Singular form — "1 questions" reads as a bug on the 1-question ballot.
  "pollcard.questionsStatusOne": {
    en: "1 question · Status: {status}",
    sw: "Swali 1 · Hali: {status}",
  },
  "pollcard.statusLive": { en: "live", sw: "inaendelea" },
  "pollcard.statusClosed": { en: "closed", sw: "imefungwa" },
  "pollcard.statusDraft": { en: "draft", sw: "rasimu" },

  // --- privacy page ---
  "privacy.controllerHeading": { en: "Controller", sw: "Msimamizi wa data" },
  "privacy.controllerBody": {
    en: "{controller}, Hon. Esther Passaris — NGAAF Patron, Nairobi County.",
    sw: "{controller}, Mhe. Esther Passaris — Mlezi wa NGAAF, Kaunti ya Nairobi.",
  },
  "privacy.collectHeading": { en: "What we collect", sw: "Tunachokusanya" },
  "privacy.collectBody": {
    en: "Ward, age band, gender, optional first name, poll answers, consent version and time, plus one-way salted network/browser digests for duplicate mitigation.",
    sw: "Kata, kikundi cha umri, jinsia, jina la kwanza (si lazima), majibu ya kura, toleo la idhini na muda wake, pamoja na alama za njia moja za mtandao/kivinjari kwa ajili ya kuzuia marudio.",
  },
  "privacy.neverCollectHeading": { en: "What we never collect", sw: "Tusichokusanya kamwe" },
  "privacy.neverCollectBody": {
    en: "Surname, national ID/passport, telephone, email, exact address, GPS, raw network addresses, or detailed device fingerprints.",
    sw: "Jina la ukoo, kitambulisho cha taifa/pasipoti, simu, barua pepe, anwani kamili, GPS, anwani halisi za mtandao, au alama za kina za kifaa.",
  },
  "privacy.purposeHeading": { en: "Purpose", sw: "Lengo" },
  "privacy.purposeBody": {
    en: "Understand resident priorities and improve programmes and services.",
    sw: "Kuelewa vipaumbele vya wakazi na kuboresha programu na huduma.",
  },
  "privacy.retentionHeading": { en: "Retention", sw: "Muda wa kuhifadhi" },
  "privacy.retentionBody": {
    en: "Default 24 months, then deleted or further anonymised.",
    sw: "Kwa kawaida miezi 24, kisha kufutwa au kufichwa utambulisho zaidi.",
  },
  "privacy.rightsHeading": { en: "Your rights", sw: "Haki zako" },
  "privacy.rightsBody": {
    en: "Request deletion at any time via Delete My Data. Contact the Controller using the footer details.",
    sw: "Omba kufutiwa data wakati wowote kupitia Futa Data Yangu. Wasiliana na Msimamizi kwa kutumia taarifa za sehemu ya chini ya ukurasa.",
  },
  "privacy.resultsHeading": { en: "Results", sw: "Matokeo" },
  "privacy.resultsBody": {
    en: "All aggregate counts are shown. Written answers are never published individually.",
    sw: "Hesabu zote za jumla zinaonyeshwa. Majibu ya maandishi hayachapishwi kamwe moja moja.",
  },

  // --- methodology page ---
  "methodology.heading": { en: "Methodology & limitations", sw: "Mbinu na mipaka" },
  "methodology.eligibilityHeading": { en: "Eligibility:", sw: "Ustahiki:" },
  "methodology.eligibilityBody": {
    en: "Nairobi residents aged 18+ with a Nairobi ward.",
    sw: "Wakazi wa Nairobi wenye umri wa miaka 18+ wenye kata ya Nairobi.",
  },
  "methodology.participationHeading": { en: "Participation:", sw: "Ushiriki:" },
  "methodology.participationBody": {
    en: "voluntary, online and self-selected.",
    sw: "kwa hiari, mtandaoni na wa kujichagulia wenyewe.",
  },
  "methodology.duplicateHeading": { en: "Duplicate mitigation:", sw: "Kuzuia marudio:" },
  "methodology.duplicateBody": {
    en: "one browser receipt per poll plus one-way salted network and browser digests. This makes repeat submissions harder but does not guarantee one human equals one response.",
    sw: "risiti moja ya kivinjari kwa kila kura pamoja na alama za njia moja za mtandao na kivinjari. Hii inafanya marudio kuwa magumu lakini haihakikishi kwamba mtu mmoja ni sawa na jibu moja.",
  },
  "methodology.privacyHeading": { en: "Privacy:", sw: "Faragha:" },
  "methodology.privacyBody": {
    en: "only salted digests are stored — never raw network addresses. Public results show aggregate counts only and never show individual written answers (only staff-reviewed aggregate themes).",
    sw: "ni alama za njia moja tu zinazohifadhiwa — kamwe si anwani halisi za mtandao. Matokeo ya hadharani yanaonyesha hesabu za jumla tu na hayaonyeshi kamwe majibu ya maandishi ya mtu mmoja mmoja (ni mada za jumla zilizopitiwa na wafanyakazi tu).",
  },

  // --- resident AI assistant ("Ask Sauti Mtaani") ---
  "assist.heading": { en: "Ask Sauti Mtaani", sw: "Uliza Sauti Mtaani" },
  "assist.intro": {
    en: "Not sure how this works, or whether it's safe to take part? Ask in English or Kiswahili.",
    sw: "Huna uhakika jinsi hii inavyofanya kazi, au kama ni salama kushiriki? Uliza kwa Kiingereza au Kiswahili.",
  },
  "assist.placeholder": {
    en: "e.g. Will taking part affect my bursary?",
    sw: "mf. Je, kushiriki kutaathiri bursari yangu?",
  },
  "assist.button": { en: "Ask", sw: "Uliza" },
  "assist.thinking": { en: "Thinking…", sw: "Inafikiria…" },
  "assist.disclaimer": {
    en: "Answers are generated to help you understand this platform and are not legal advice. For complaints or anything urgent, use the contact details in the footer.",
    sw: "Majibu yanatengenezwa kukusaidia kuelewa jukwaa hili na si ushauri wa kisheria. Kwa malalamiko au jambo la dharura, tumia taarifa za mawasiliano zilizo sehemu ya chini ya ukurasa.",
  },
  "assist.errNetwork": {
    en: "Could not load a summary right now. Please try again.",
    sw: "Hatuwezi kupakia muhtasari sasa hivi. Tafadhali jaribu tena.",
  },
  "assist.errRateLimited": {
    en: "Too many requests. Please wait a moment and try again.",
    sw: "Maombi mengi sana. Tafadhali subiri kidogo kisha ujaribu tena.",
  },
  "assist.emptyQuestion": { en: "Please type a question.", sw: "Tafadhali andika swali." },

  // --- poll form extras ---
  "poll.selectUpTo": { en: "Select up to {n}.", sw: "Chagua hadi {n}." },
  "poll.openTextPlaceholder": {
    en: "Type your answer (max 500 characters)…",
    sw: "Andika jibu lako (herufi 500 zaidi zaidi)…",
  },
  "poll.charCount": {
    en: "{n} / 500 characters. Never include your name, phone or address.",
    sw: "Herufi {n} / 500. Usijumuishe jina lako, nambari ya simu au anwani.",
  },
  "poll.emojiVeryDissatisfied": { en: "Very dissatisfied", sw: "Sikuridhika kabisa" },
  "poll.emojiDissatisfied": { en: "Dissatisfied", sw: "Sikuridhika" },
  "poll.emojiNeutral": { en: "Neutral", sw: "Wastani" },
  "poll.emojiSatisfied": { en: "Satisfied", sw: "Nimeridhika" },
  "poll.emojiVerySatisfied": { en: "Very satisfied", sw: "Nimeridhika sana" },
  "poll.starRatingAria": { en: "{prompt} (1 to 5 stars)", sw: "{prompt} (nyota 1 hadi 5)" },
  "poll.starCount": { en: "{n} stars", sw: "Nyota {n}" },
  "poll.saveError": {
    en: "Could not save your answers. Please try again.",
    sw: "Imeshindikana kuhifadhi majibu yako. Tafadhali jaribu tena.",
  },
  "poll.networkError": { en: "Network error. Please try again.", sw: "Hitilafu ya mtandao. Tafadhali jaribu tena." },
  "poll.closedBody": {
    en: "This poll has closed. Thank you to everyone who took part.",
    sw: "Kura hii imefungwa. Asante kwa kila mtu aliyeshiriki.",
  },
  "poll.notYetOpenBody": { en: "This poll is not yet open.", sw: "Kura hii bado haijafunguliwa." },
  "poll.viewResults": { en: "View results", sw: "Ona matokeo" },
  "poll.backToAll": { en: "← All polls", sw: "← Kura Zote" },
  "poll.draftRestored": {
    en: "Your answers were kept — review and submit when ready.",
    sw: "Majibu yako yamehifadhiwa — pitia kisha utume ukiwa tayari.",
  },
  "pollcard.done": { en: "✓ Done", sw: "✓ Imekamilika" },
  "thanks.heading": { en: "Thank you — your answers were received.", sw: "Asante — majibu yako yamepokelewa." },
  "thanks.body": {
    en: "Your voice is part of Nairobi's record now. Results update live as more residents take part.",
    sw: "Sauti yako sasa ni sehemu ya rekodi ya Nairobi. Matokeo hubadilika moja kwa moja wakazi zaidi wanaposhiriki.",
  },
  "thanks.viewResults": { en: "See live results", sw: "Ona matokeo ya sasa" },
  "thanks.nextPoll": { en: "Proceed to next poll", sw: "Endelea na kura inayofuata" },
  "thanks.nextPollBadge": { en: "Next poll in sequence", sw: "Kura inayofuata kwa mfuatano" },
  "thanks.allDonePrompt": {
    en: "You have participated in all open polls. Thank you for making Nairobi heard!",
    sw: "Umeshiriki katika kura zote zilizo wazi. Asante kwa kutoa mchango wako kwa Nairobi!",
  },
  "thanks.allResults": { en: "View all poll results", sw: "Ona matokeo ya kura zote" },
  "thanks.browseAll": { en: "Or browse all polls", sw: "Au tazama kura zote" },
  "thanks.morePolls": { en: "Take another poll", sw: "Shiriki kura nyingine" },
  "results.beFirst": {
    en: "No responses yet — be the first to take part.",
    sw: "Hakuna majibu bado — kuwa wa kwanza kushiriki.",
  },
  "results.takePart": { en: "Take part", sw: "Shiriki" },

  // --- results pages ---
  "results.heading": { en: "Live results", sw: "Matokeo ya Sasa" },
  "results.privacyBody": {
    en: "Privacy-safe aggregates only. Individual answers are never shown.",
    sw: "Muhtasari ulio salama kifaragha tu. Majibu ya mtu mmoja mmoja hayaonyeshwi kamwe.",
  },
  "results.acceptedResponses": { en: "Accepted responses: {n}", sw: "Majibu yaliyokubaliwa: {n}" },
  "results.acceptedResponsesUnknown": { en: "Accepted responses: —", sw: "Majibu yaliyokubaliwa: —" },
  "results.viewBreakdown": { en: "View breakdown", sw: "Ona muhtasari" },
  "results.backToAll": { en: "← All results", sw: "← Matokeo Yote" },
  "results.unavailable": {
    en: "Detailed breakdowns are unavailable right now (backend not configured or no responses yet). Question structure is shown below.",
    sw: "Muhtasari wa kina haupatikani kwa sasa (mfumo wa nyuma haujawekwa au hakuna majibu bado). Muundo wa maswali umeonyeshwa hapa chini.",
  },

  // --- results charts ---
  "charts.loading": { en: "Loading charts…", sw: "Inapakia chati…" },
  "charts.notEnoughResponses": {
    en: "No responses to display yet.",
    sw: "Hakuna majibu ya kuonyesha bado.",
  },
  "charts.writtenAnswersNote": {
    en: "Individual written answers are never published. Staff-reviewed aggregate themes:",
    sw: "Majibu ya maandishi ya mtu mmoja mmoja hayachapishwi kamwe. Mada za jumla zilizopitiwa na wafanyakazi:",
  },
  "charts.noThemesYet": { en: "No reviewed themes yet.", sw: "Hakuna mada zilizopitiwa bado." },
  "charts.ratingLabel": { en: "Rating {n}:", sw: "Kiwango {n}:" },
  "charts.whoTookPart": { en: "Who took part", sw: "Walioshiriki" },
  "charts.noBreakdownYet": { en: "No breakdown available yet.", sw: "Hakuna muhtasari unaopatikana bado." },

  // --- footer ---
  "footer.tagline": { en: "Your voice. Your ward. Your Nairobi.", sw: "Sauti yako. Kata yako. Nairobi yako." },
  "footer.controller": { en: "Controller: {controller}", sw: "Msimamizi wa data: {controller}" },
  "footer.contact": { en: "Contact: {contact}", sw: "Mawasiliano: {contact}" },
  "footer.odpcLabel": { en: "ODPC status:", sw: "Hali ya ODPC:" },
  "footer.odpcRegistered": { en: "Registered — No. {n}", sw: "Imesajiliwa — Na. {n}" },
  "footer.odpcUnregistered": {
    en: "Registration details available from the Controller on request.",
    sw: "Maelezo ya usajili yanapatikana kwa Msimamizi ukiomba.",
  },
  "footer.about": { en: "About the Office & NGAAF", sw: "Kuhusu Ofisi na NGAAF" },
  "footer.staffSignIn": { en: "Staff sign-in", sw: "Ingia (wafanyakazi)" },
  "settings.allowlistHeading": { en: "Who can sign in as staff", sw: "Nani anaweza kuingia kama mfanyakazi" },
  "settings.allowlistBody": {
    en: "Only these email addresses can ever hold a staff role — and only staff can open reports, graphs and exports. Anyone else who signs in sees “Not authorized” and nothing else. Removing your own address locks you out, so keep at least two admins.",
    sw: "Ni anwani hizi za barua pepe pekee zinazoweza kuwa na wadhifa wa mfanyakazi — na ni wafanyakazi pekee wanaoweza kufungua ripoti, grafu na matokeo. Mtu mwingine yeyote akijiingiza ataona “Hauruhusiwi” na hakuna kingine. Ukijiondoa utajifungia nje, kwa hivyo weka wasimamizi wasiopungua wawili.",
  },
  "settings.allowlistEmail": { en: "Work email", sw: "Barua pepe ya kazi" },
  "settings.allowlistRole": { en: "Role", sw: "Wadhifa" },
  "settings.allowlistAdd": { en: "Add address", sw: "Ongeza anwani" },
  "settings.allowlistRemove": { en: "Remove", sw: "Ondoa" },
  "settings.allowlistEmpty": {
    en: "No addresses yet. A database owner inserts the first one with SQL, then the rest are managed here.",
    sw: "Hakuna anwani bado. Mmiliki wa hifadhidata anaingiza ya kwanza kwa SQL, kisha zingine zinasimamiwa hapa.",
  },
  "footer.navLabel": { en: "Footer", sw: "Sehemu ya chini" },
  "footer.resultsCaveat": {
    en: "Results come from a self-selected online group and are not a scientific opinion poll.",
    sw: "Matokeo yanatokana na kundi la mtandaoni lililojichagulia wenyewe na si uchunguzi wa kisayansi wa maoni.",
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
