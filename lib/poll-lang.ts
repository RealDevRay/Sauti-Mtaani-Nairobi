/**
 * Pure, client-safe accessors for poll bilingual fields. Deliberately kept
 * separate from lib/polls.ts, which also wires up lib/supabase-server.ts
 * (next/headers) for data fetching — importing that from a "use client"
 * component would bundle server-only code into the browser.
 */
import type { Lang } from "./i18n";
import type { Poll, PollOption, PollQuestion } from "./polls";

export function pollTitle(poll: Poll, lang: Lang): string {
  return lang === "sw" && poll.titleSw ? poll.titleSw : poll.title;
}
export function pollDescription(poll: Poll, lang: Lang): string {
  return lang === "sw" && poll.descriptionSw ? poll.descriptionSw : poll.description;
}
export function pollIntro(poll: Poll, lang: Lang): string {
  return lang === "sw" && poll.introSw ? poll.introSw : poll.intro;
}
export function questionPrompt(q: PollQuestion, lang: Lang): string {
  return lang === "sw" && q.promptSw ? q.promptSw : q.prompt;
}
export function optionLabel(o: PollOption, lang: Lang): string {
  return lang === "sw" && o.labelSw ? o.labelSw : o.label;
}
