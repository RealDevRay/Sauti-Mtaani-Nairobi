import { z } from "zod";
import { groqChatJson } from "./groq-client";
import { RESIDENT_ASSIST_MODEL } from "./models";
import { scanSensitive } from "./pii";
import { heuristicModeration } from "./moderation";
import { NO_EFFECT_NOTICE, METHODOLOGY_TEXT } from "../consent";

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

/** Facts the model is allowed to draw on — kept short and already-public. */
function groundingFacts(lang: AssistLang): string {
  const lines =
    lang === "sw"
      ? [
          "Sauti Mtaani Nairobi ni jukwaa rasmi la maoni ya wakazi la Ofisi ya Mwakilishi wa Wanawake wa Nairobi, Mhe. Esther Passaris (Mlezi wa NGAAF, Kaunti ya Nairobi).",
          "Ushiriki ni wa hiari kabisa. " + NO_EFFECT_NOTICE,
          "Tunachokusanya: kata, kikundi cha umri, jinsia, jina la kwanza (si lazima) na majibu ya kura. Hatuombi kamwe jina la ukoo, kitambulisho, simu, barua pepe, anwani au GPS.",
          "Data huhifadhiwa kwa kawaida miezi 24, na mkazi anaweza kuomba kufutiwa data wakati wowote kupitia 'Futa Data Yangu'.",
          "Matokeo ya hadharani yanaficha vikundi vidogo kuliko wakazi 10 kulinda faragha. " + METHODOLOGY_TEXT,
          "NGAAF ni mfuko wa maendeleo ambao Mhe. Esther Passaris ni Mlezi wake kwa Kaunti ya Nairobi.",
          "Programu za NGAAF Nairobi zinajumuisha: bursari za elimu, vikundi vya uwezeshaji wanawake, ujasiriamali wa vijana, na msaada kwa watu wenye ulemavu, miongoni mwa programu zingine za kaunti.",
          "Jukwaa hili LA KURA halikubali maombi ya bursari au ruzuku, wala halisimamii uamuzi wa nani anapewa msaada — ni la maoni pekee. Kwa maombi halisi ya bursari/ruzuku au maswali ya moja kwa moja kuhusu programu za NGAAF, mkazi anapaswa kuwasiliana na Ofisi kupitia taarifa za mawasiliano zilizo sehemu ya chini ya ukurasa.",
          "Mhe. Esther Passaris ni Mwakilishi wa Wanawake wa Nairobi aliyechaguliwa kidemokrasia, na ametangaza hadharani nia yake ya kugombea muhula wa tatu. Jukwaa hili si la kisiasa: linatoa ukweli huu mmoja kwa upande wowote ikiulizwa, na kamwe halifanyi kampeni, kupendekeza, kupinga, au kutoa maoni kuhusu ugombea wake, mgombea mwingine yeyote, au uchaguzi wowote.",
        ]
      : [
          "Sauti Mtaani Nairobi is the official resident feedback platform for the Office of the Nairobi Woman Representative, Hon. Esther Passaris (NGAAF Patron, Nairobi County).",
          "Participation is entirely voluntary. " + NO_EFFECT_NOTICE,
          "What we collect: ward, age band, gender, an optional first name, and poll answers. We never ask for surname, ID, phone, email, address or GPS.",
          "Data is retained for 24 months by default, and a resident may request deletion at any time via 'Delete My Data'.",
          "Public results hide groups smaller than 10 residents to protect privacy. " + METHODOLOGY_TEXT,
          "NGAAF is a development fund for which Hon. Esther Passaris is the Patron for Nairobi County.",
          "NGAAF Nairobi County programmes include: education bursaries, women's empowerment groups, youth enterprise support, and support for persons with disabilities, among other county programmes.",
          "This POLLING platform does not accept bursary/grant applications and does not decide who receives support — it only collects feedback. For an actual bursary/grant application, or a direct question about a specific NGAAF programme, a resident should contact the Office via the contact details in the footer.",
          "Hon. Esther Passaris is the sitting, democratically elected Nairobi Woman Representative and has publicly stated she intends to seek re-election for a third term. This platform is nonpartisan: it states this single fact neutrally if asked, and never campaigns for, endorses, opposes, or offers opinion on her candidacy, any other candidate, or any election.",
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
    "You answer questions about: how this platform works (participation, privacy/consent, wards, eligibility, results, deleting data); who Hon. Esther Passaris is, her elected role as Nairobi Woman Representative and NGAAF Patron, and — as one neutral factual sentence only, never more — that she has stated she intends to seek re-election for a third term; and NGAAF Nairobi County's programme areas (bursaries, women's empowerment, youth enterprise, disability support) at the general level given in the FACTS below.",
    "You must NEVER: give legal, medical or financial advice; endorse, campaign for, oppose, or offer any opinion, prediction or persuasive framing about her re-election bid, any other candidate, any political party, or any election — state the neutral fact from FACTS at most once, in one sentence, with zero added commentary, then move on or redirect to official channels; state or estimate bursary/grant eligibility, amounts, deadlines or approval odds for any individual (this platform never processes applications — always redirect specific programme or application questions to the Office contact details); claim participation affects bursaries, benefits or services (the opposite is always true — see facts below); ask the resident for or repeat back any personal identifying detail; or answer questions unrelated to this platform, the Office or NGAAF.",
    "If the question is outside this scope, politely decline in one sentence and suggest the Privacy Notice or Methodology page instead, and set inScope to false.",
    "Base every factual claim ONLY on the FACTS list given to you. Never invent a policy, number or rule that is not in that list.",
    `Reply in ${lang === "sw" ? "Kiswahili" : "English"} — the same language as the question.`,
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
