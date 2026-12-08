import { z } from "zod";
import { groqChatJson } from "./groq-client";
import { RESIDENT_ASSIST_MODEL } from "./models";
import { scanSensitive } from "./pii";
import { heuristicModeration } from "./moderation";
import { NO_EFFECT_NOTICE, METHODOLOGY_TEXT } from "../consent";
import { nationalRubricFactsForAssist } from "../national-rating-rubric";

/**
 * "Ask Sauti Mtaani" — a resident-facing assistant, the primary AI surface
 * offered directly to the public (every other `lib/ai/*` module is staff-only).
 *
 * Design constraints (do not weaken):
 * - This is a grounded FAQ helper, not an open chatbot. The system prompt
 *   embeds the platform's actual, already-published facts (consent notice
 *   summary, methodology caveat, what is/isn't collected) so the model
 *   paraphrases known policy instead of inventing it — important because a
 *   hallucinated answer about bursaries/eligibility would be a real harm here.
 * - Input is ONLY the resident's typed question, scrubbed of obvious contact
 *   details first. No ward, age band, gender, voter id, digest or identity
 *   field is ever part of the payload, and nothing is persisted with the
 *   question text attached (see lib/assist-service.ts for the DB boundary).
 * - The model must refuse anything outside platform/civic-participation scope:
 *   no general chit-chat, no legal/medical/political advice, no partisan
 *   commentary on any candidate or party.
 * - Answers in the same language as the question (English or Kiswahili).
 */

export type AssistLang = "en" | "sw";

export interface AssistFailure {
  reason:
    | "not_configured"
    | "empty_question"
    | "question_too_long"
    | "flagged"
    | "ai_unavailable"
    | "invalid_output";
}

export type AssistResult =
  | { ok: true; answer: string; inScope: boolean; model: string }
  | ({ ok: false } & AssistFailure);

const MAX_QUESTION_CHARS = 300;

const modelOutputSchema = z.object({
  answer: z.string().max(2000),
  inScope: z.boolean().optional().default(true),
});

/**
 * Offline FAQ fallback — static answers drawn from the same public facts the
 * model is grounded on. Used when Groq is not configured, over budget, or
 * unreachable, so core questions (bursary / group grant / approval status —
 * the exact "Ask Sauti Mtaani" quick-question presets) always get a helpful
 * answer instead of "temporarily unavailable". Fully deterministic, no PII,
 * no network, no DB. Returns null when the question matches no known intent
 * (caller then falls through to the AI / unavailable path as before).
 */
export function offlineAssistAnswer(question: string, lang: AssistLang): string | null {
  const q = (question ?? "").toLowerCase();

  const has = (...terms: string[]) => terms.some((term) => q.includes(term));

  if (
    has("women rep", "woman rep", "mawakilishi wa wanawake", "national poll", "performance ranking", "ukadiriaji") ||
    has("what does excellent", "what does good mean", "maana ya nzuri", "maana ya kura") ||
    (has("excellent", "good", "fair", "poor", "insufficient", "nzuri sana", "wastani", "mbaya", "taarifa haitoshi") &&
      has("mean", "maana", "rating", "rate performance", "tathmini"))
  ) {
    return lang === "sw"
      ? "Kura ya kitaifa 2026 ni swali moja: tathmini ya utendaji 2022–2026 (Bunge, NGAAF, miradi, athari jamii). Nzuri sana = utoaji imara; Nzuri = mzuri kwa ujumla; Wastani = mchanganyiko; Mbaya/Mbaya sana = dhaifu/kushindwa; Taarifa haitoshi = hujui vya kutosha (haipo katika asilimia ya kukubalika). Angalia mwongozo kwenye chati ya kura. Tovuti haitengi dossier za AI kuhusu MBunge."
      : "The 2026 national poll is one overall rating for 2022–2026 (Parliament, NGAAF, projects, community impact). Excellent = strong delivery; Good = generally effective; Fair = mixed; Poor/Very poor = weak or serious failure; Insufficient information = you can't judge fairly (excluded from approval %). Use the rating guide on the ballot. This site does not AI-generate evidence dossiers about MPs.";
  }

  // Approval / status — checked first so "confirm my approval" wins over
  // generic bursary/grant wording.
  if (
    has(
      "approv",
      "confirm",
      "status",
      "sms",
      "kubali",
      "idhin",
      "hali ya ombi",
      "nitajuaje",
      "limekubaliwa",
      "imekubaliwa"
    )
  ) {
    return lang === "sw"
      ? "Idhini hujulishwa kwa SMS kwenye nambari iliyoandikwa kwenye fomu. Hali ya ombi binafsi haiangaliiwi kwenye jukwaa hili — WhatsApp ofisi +254 796 303 101 au tembelea ofisi ya Komarock (Calvary Covenant Center) na maelezo ya fomu yako."
      : "Approvals are communicated by SMS to the number written on the form. Individual application status can't be checked on this platform — WhatsApp the office on +254 796 303 101 or visit the Komarock office (Calvary Covenant Center) with your form details.";
  }

  // Group grants / Uwezo.
  if (has("group", "wee", "uwezo", "kikundi", "vikundi", "table banking", "wezesha", "ruzuku")) {
    return lang === "sw"
      ? "Kwa ruzuku za vikundi vya NGAAF (WEE, vijana, walemavu): chukua fomu ya kikundi kutoka ngaaf.go.ke au ofisini, jaza na nyaraka za kikundi, kisha rudisha ofisi ya Komarock — Calvary Covenant Center — kama fomu inavyoelekeza. Mfuko wa Uwezo ni tofauti: ona uwezo.go.ke na loans.uwezo.go.ke kupitia eCitizen. Jukwaa hili halipokei maombi."
      : "For NGAAF group grants (WEE, youth, disability groups): get the group form from ngaaf.go.ke or the office, complete it with the group's documents, and return it to the Komarock office — Calvary Covenant Center — as the form directs. Uwezo Fund is separate: see uwezo.go.ke and loans.uwezo.go.ke via eCitizen. This platform never receives applications.";
  }

  // Bursaries / scholarships.
  if (has("bursar", "bursari", "scholarship", "ufadhili", "masomo", "tvet", "orphan", "yatima", "school fees", "ada")) {
    return lang === "sw"
      ? "Kuomba bursari ya NGAAF (hatua za jumla): chukua fomu kutoka ngaaf.go.ke au ofisini, jaza na ambatanisha nyaraka zilizoandikwa kwenye fomu, kisha rudisha Ofisi ya Mwakilishi wa Wanawake, Komarock — Calvary Covenant Center, kama fomu inavyoelekeza. Jukwaa hili halipokei maombi. Idhini hujulishwa kwa SMS kwenye nambari iliyo kwenye fomu."
      : "To apply for an NGAAF bursary (general steps): get the form from ngaaf.go.ke or the office, complete it with the documents listed on the form, and return it to the Woman Representative's office in Komarock — Calvary Covenant Center, as the form directs. This platform never receives applications. Approvals come by SMS to the number on the form.";
  }

  // Office location / contact.
  if (
    has(
      "komarock",
      "calvary",
      "where",
      "office",
      "location",
      "map",
      "whatsapp",
      "wapi",
      "ofisi",
      "ramani",
      "mawasiliano",
      "contact",
      "address"
    )
  ) {
    return lang === "sw"
      ? "Ofisi ya Mwakilishi wa Wanawake iko Komarock — Calvary Covenant Center, Nairobi. WhatsApp: +254 796 303 101. Ramani: https://www.google.com/maps/search/?api=1&query=Calvary+Covenant+Center+Komarock+Nairobi"
      : "The Woman Representative's office is in Komarock — Calvary Covenant Center, Nairobi. WhatsApp: +254 796 303 101. Map: https://www.google.com/maps/search/?api=1&query=Calvary+Covenant+Center+Komarock+Nairobi";
  }

  return null;
}

/** Facts the model is allowed to draw on — kept short and already-public. */
function groundingFacts(lang: AssistLang): string {
  const ratingFacts = nationalRubricFactsForAssist(lang);

  const office =
    lang === "sw"
      ? "Ofisi: Komarock, Calvary Covenant Center, Nairobi. WhatsApp: +254 796 303 101. Ramani: https://www.google.com/maps/search/?api=1&query=Calvary+Covenant+Center+Komarock+Nairobi"
      : "Office: Komarock, Calvary Covenant Center, Nairobi. WhatsApp: +254 796 303 101. Map: https://www.google.com/maps/search/?api=1&query=Calvary+Covenant+Center+Komarock+Nairobi";
  const lines =
    lang === "sw"
      ? [
          "Sauti Mtaani ni jukwaa rasmi la maoni la Ofisi ya Mwakilishi wa Wanawake wa Nairobi, Mhe. Esther Passaris (Mlezi wa NGAAF, Kaunti ya Nairobi).",
          "Ushiriki ni wa hiari kabisa. " + NO_EFFECT_NOTICE,
          "Tunachokusanya: kata, kikundi cha umri, jinsia, jina la kwanza (si lazima) na majibu ya kura. Hatuombi kamwe jina la ukoo, kitambulisho, simu, barua pepe, anwani au GPS.",
          "Data huhifadhiwa miezi 24, na unaweza kuomba kufutwa wakati wowote kupitia 'Futa Data Yangu'.",
          "Matokeo ya hadharani yanaonyesha hesabu za jumla moja kwa moja. " + METHODOLOGY_TEXT,
          "NGAAF Nairobi: bursari/ufadhili (yatima, watoto wagumu, TVET); vikundi vya WEE; vijana; watu wenye ulemavu; kuongeza thamani; table banking. Fomu: ngaaf.go.ke na ofisini.",
          "Kuomba (kwa ujumla): jaza fomu na nyaraka zilizoandikwa, rudisha ofisi ya Komarock, Calvary Covenant Center, kama fomu inavyoelekeza. Jukwaa hili HALIPOKEL maombi.",
          "Idhini hujulishwa kwa SMS kwenye nambari iliyo kwenye fomu. Hali ya ombi binafsi haiangaliiwi hapa — WhatsApp +254 796 303 101 au tembelea ofisi.",
          "Uwezo Fund (tofauti, kwa vikundi vya wanawake/vijana/walemavu): uwezo.go.ke; mikopo mtandaoni loans.uwezo.go.ke kupitia eCitizen. Wezesha wa kwanza: Ksh 50,000–100,000 kwa vikundi vinavyokidhi vigezo.",
          office,
          ...ratingFacts,
        ]
      : [
          "Sauti Mtaani is the official resident feedback platform for the Office of the Nairobi Woman Representative, Hon. Esther Passaris (NGAAF Patron, Nairobi County).",
          "Participation is entirely voluntary. " + NO_EFFECT_NOTICE,
          "What we collect: ward, age band, gender, an optional first name, and poll answers. We never ask for surname, ID, phone, email, address or GPS.",
          "Data is retained 24 months; deletion anytime via 'Delete My Data'.",
          "Public results show aggregate counts live. " + METHODOLOGY_TEXT,
          "NGAAF Nairobi: bursaries/scholarships (orphans, vulnerable children, TVET); WEE groups; youth enterprise; disability support; value addition; table banking. Forms: ngaaf.go.ke and the office.",
          "Applying (general): complete the form with its listed documents and return it to the Komarock office, Calvary Covenant Center, as the form directs. This platform never receives applications.",
          "Approvals come by SMS to the number on the form. Individual application status can't be checked here — WhatsApp +254 796 303 101 or visit the office.",
          "Uwezo Fund (separate, for women/youth/disability groups): uwezo.go.ke; online loans at loans.uwezo.go.ke via eCitizen. First Wezesha loans Ksh 50,000–100,000 for qualifying groups.",
          office,
          ...ratingFacts,
        ];
  return lines.map((l) => `- ${l}`).join("\n");
}

/** Build the prompt pair. Exported so tests can assert the exact outbound payload. */
export function buildAssistPrompt(
  question: string,
  lang: AssistLang
): { system: string; user: string } {
  const system = [
    "You are a short, friendly help assistant embedded in Sauti Mtaani Nairobi, an official, nonpartisan resident feedback platform.",
    "You answer questions about: how this platform works (participation, privacy/consent, wards, eligibility, results, deleting data); the national 2026 Women Representatives performance poll — what each rating (Excellent through Insufficient information) means and that rankings come from votes only, never from AI-generated evidence about any MP; who Hon. Esther Passaris is, her elected role as Nairobi Woman Representative and NGAAF Patron, and — as one neutral factual sentence only, never more — that she has stated she intends to seek re-election for a third term; NGAAF Nairobi County's programme areas and, in general terms, how residents apply for bursaries or group grants, how approvals are communicated, and where the office is; and the separate Uwezo Fund (general process and official sites only).",
    "You must NEVER: give legal, medical or financial advice; endorse, campaign for, oppose, or offer any opinion, prediction or persuasive framing about her re-election bid, any other candidate, any political party, or any election — state the neutral fact from FACTS at most once, in one sentence, with zero added commentary, then move on or redirect to official channels; invent or auto-generate performance evidence, project lists, or NGAAF audit claims about any Woman Representative — if asked what a specific MP did, say the poll captures the resident's own rating only and direct them to official sources (Parliament, NGAAF, county channels); state or estimate any individual's bursary/grant eligibility, amounts, deadlines or approval odds, or claim to check a specific application's status (this platform never processes applications — give only the general process from FACTS, then direct the resident to WhatsApp +254 796 303 101 or the Komarock office for their own case); claim participation affects bursaries, benefits or services (the opposite is always true — see facts below); ask the resident for or repeat back any personal identifying detail; or answer questions unrelated to this platform, the Office, NGAAF or Uwezo Fund.",
    "If the question is outside this scope, politely decline in one sentence and suggest the Privacy Notice or Methodology page instead, and set inScope to false.",
    "Base every factual claim ONLY on the FACTS list given to you. Never invent a policy, number or rule that is not in that list.",
    lang === "sw"
      ? "The answer field must be entirely in Kiswahili sanifu — no English sentences (proper nouns and URLs may stay as given)."
      : "The answer field must be entirely in English.",
    "Be specific: cite steps, channels, or facts from FACTS; avoid vague reassurances.",
    "Keep the answer under 80 words.",
    'Reply with JSON only, exactly: {"answer":"<text>","inScope":<true|false>}',
  ].join(" ");

  const user = [
    "FACTS (the only source of truth you may use):",
    groundingFacts(lang),
    "",
    "RESIDENT QUESTION (already scrubbed of obvious contact details):",
    '"""',
    question,
    '"""',
    "",
    "Return the JSON object now.",
  ].join("\n");

  return { system, user };
}

export async function answerResidentQuestion(input: {
  question: string;
  lang: AssistLang;
  model?: string;
}): Promise<AssistResult> {
  const question = (input?.question ?? "").trim();
  if (question.length === 0) return { ok: false, reason: "empty_question" };
  if ([...question].length > MAX_QUESTION_CHARS) return { ok: false, reason: "question_too_long" };
  if (!process.env.GROQ_API_KEY) return { ok: false, reason: "not_configured" };

  // Cheap offline pre-filter: never spend a Groq call on abusive/PII-laden
  // input, and never let it echo back into the audit trail either.
  const heuristic = heuristicModeration(question);
  if (heuristic.flagged && !heuristic.categories.every((c) => c === "pii")) {
    return { ok: false, reason: "flagged" };
  }

  const safeQuestion = scanSensitive(question).redacted;
  const prompt = buildAssistPrompt(safeQuestion, input.lang);
  const model = input.model ?? RESIDENT_ASSIST_MODEL;

  const result = await groqChatJson<unknown>({
    model,
    system: prompt.system,
    user: prompt.user,
    maxTokens: 220,
    temperature: 0.2,
  });
  if (!result.ok) return { ok: false, reason: "ai_unavailable" };

  const parsed = modelOutputSchema.safeParse(result.data);
  if (!parsed.success) return { ok: false, reason: "invalid_output" };

  const answer = parsed.data.answer.trim();
  if (answer.length === 0) return { ok: false, reason: "invalid_output" };

  return { ok: true, answer: answer.slice(0, 900), inScope: parsed.data.inScope, model: result.model };
}

/** Bilingual, human-friendly fallback copy — always safe to show, never technical. */
export function assistMessage(reason: AssistFailure["reason"], lang: AssistLang): string {
  const en: Record<AssistFailure["reason"], string> = {
    not_configured: "This assistant isn't switched on for this deployment yet. See the Privacy Notice or Methodology page, or use the contact details in the footer.",
    empty_question: "Please type a question first.",
    question_too_long: "Please keep your question under 300 characters.",
    flagged: "Please rephrase your question without personal details or strong language.",
    ai_unavailable: "The assistant is temporarily unavailable. See the Privacy Notice or Methodology page, or use the contact details in the footer.",
    invalid_output: "Could not answer that just now — please try rephrasing your question.",
  };
  const sw: Record<AssistFailure["reason"], string> = {
    not_configured: "Msaidizi huyu bado hajawashwa kwenye mfumo huu. Ona Taarifa ya Faragha au ukurasa wa Mbinu, au tumia taarifa za mawasiliano zilizo sehemu ya chini ya ukurasa.",
    empty_question: "Tafadhali andika swali kwanza.",
    question_too_long: "Tafadhali fupisha swali lako chini ya herufi 300.",
    flagged: "Tafadhali andika upya swali lako bila maelezo binafsi au maneno makali.",
    ai_unavailable: "Msaidizi hapatikani kwa sasa. Ona Taarifa ya Faragha au ukurasa wa Mbinu, au tumia taarifa za mawasiliano zilizo sehemu ya chini ya ukurasa.",
    invalid_output: "Imeshindikana kujibu hilo kwa sasa — tafadhali jaribu kuandika swali lako tena.",
  };
  return (lang === "sw" ? sw : en)[reason];
}
