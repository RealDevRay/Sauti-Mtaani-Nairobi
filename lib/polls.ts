import { createSupabaseServiceClient } from "./supabase-server";
import { isServiceRoleConfigured } from "./env";
import { logError, logInfo } from "./observability";

export interface PollOption { id: string; label: string; labelSw?: string; displayOrder: number }
export interface PollQuestion {
  id: string;
  type: "single_choice" | "multi_choice" | "star_rating" | "emoji_scale" | "open_text";
  prompt: string;
  promptSw?: string;
  isRequired: boolean;
  displayOrder: number;
  maxChoices: number | null;
  allowOther: boolean;
  options: PollOption[];
}
export interface Poll {
  id: string;
  title: string;
  titleSw?: string;
  description: string;
  descriptionSw?: string;
  intro: string;
  introSw?: string;
  status: "draft" | "live" | "closed";
  isPerennial: boolean;
  questions: PollQuestion[];
  ngaaf?: boolean;
}

/**
 * Kiswahili translations for the four core seed/production polls (fixed,
 * known UUIDs shared with supabase/seed.sql). Poll content authored later by
 * staff stays in whatever language it was written in — see lib/i18n.ts scope
 * note — but these four are core app content, so they get full translations.
 */
interface PollSwEntry {
  title?: string;
  description?: string;
  intro?: string;
  questions?: Record<string, { prompt?: string; options?: Record<string, string> }>;
}

const POLL_SW: Record<string, PollSwEntry> = {
  "55555555-5555-4555-8555-555555555555": {
    title: "Utafiti wa Mwakilishi wa Wanawake Nairobi 2027",
    description:
      "Nani afae kumwakilisha Nairobi kama Mwakilishi wa Wanawake? Chagua mgombea unayempendelea.",
    questions: {
      "e0000000-0000-4000-8000-000000000001": {
        prompt:
          "Ikiwa uchaguzi ungefanyika leo, ungemchagua nani kama Mwakilishi wa Wanawake wa Nairobi?",
      },
    },
  },
  "11111111-1111-4111-8111-111111111111": {
    title: "Je, Mhe. Esther Passaris anafanya kazi vipi?",
    description:
      "Mpe alama Mwakilishi wa Wanawake wa Nairobi na taja eneo la kipaumbele linalokuhusu zaidi.",
    questions: {
      "a0000000-0000-4000-8000-000000000001": {
        prompt:
          "Kwa ujumla, ungempa alama gani Mhe. Esther Passaris kwa utendaji wake kama Mwakilishi wako wa Wanawake wa Nairobi?",
      },
      "a0000000-0000-4000-8000-000000000002": {
        prompt: "Ni eneo lipi la vipaumbele vyake linalokuhusu zaidi?",
        options: {
          "a0000000-0000-4000-8000-000000001001": "Bursari na msaada wa elimu",
          "a0000000-0000-4000-8000-000000001002": "Programu za uwezeshaji kiuchumi",
          "a0000000-0000-4000-8000-000000001003": "Fursa za wanawake na vijana",
          "a0000000-0000-4000-8000-000000001004": "Upatikanaji wa huduma za afya",
          "a0000000-0000-4000-8000-000000001005": "Utetezi na uwakilishi",
          "a0000000-0000-4000-8000-000000001006": "Nyingine",
        },
      },
      "a0000000-0000-4000-8000-000000000003": {
        prompt:
          "Kwa maneno yako mwenyewe, ni jambo GANI moja anapaswa kulizingatia au kuliboresha mwaka ujao?",
      },
    },
  },
  "22222222-2222-4222-8222-222222222222": {
    title: "Ukaguzi wa kuridhika: mwitikio na upatikanaji",
    description: "Tuambie jinsi ilivyo rahisi kufikia ofisi na kama inasikiliza wakazi.",
    questions: {
      "b0000000-0000-4000-8000-000000000001": {
        prompt:
          "Umeridhika kiasi gani na jinsi ilivyo rahisi kufikia au kupata jibu kutoka ofisi ya Mwakilishi wa Wanawake?",
      },
      "b0000000-0000-4000-8000-000000000002": {
        prompt: "Ikiwa wewe au mtu unayemfahamu aliwahi kufikia ofisi kuomba msaada, ni nini kilitokea?",
        options: {
          "b0000000-0000-4000-8000-000000001001": "Alipata msaada haraka",
          "b0000000-0000-4000-8000-000000001002": "Alipata msaada baada ya kufuatilia",
          "b0000000-0000-4000-8000-000000001003": "Bado anasubiri",
          "b0000000-0000-4000-8000-000000001004": "Hakuwahi kupata msaada",
          "b0000000-0000-4000-8000-000000001005": "Hakuwahi kufikia ofisi",
        },
      },
      "b0000000-0000-4000-8000-000000000003": {
        prompt: "Umeridhika kiasi gani kwamba ofisi inawasikiliza wakazi wa kawaida kama wewe?",
      },
    },
  },
  "33333333-3333-4333-8333-333333333333": {
    title: "Programu na fedha za NGAAF: unajua nini, unahitaji nini?",
    description: "Ufahamu na uzoefu wa programu zinazoungwa mkono na NGAAF katika Kaunti ya Nairobi.",
    intro:
      "Mhe. Esther Passaris ni Mlezi wa NGAAF kwa Kaunti ya Nairobi. Kura hii inauliza wakazi wa Nairobi kuhusu ufahamu na uzoefu wao wa programu zinazoungwa mkono na NGAAF, na aina ya msaada ambao wakazi wanaamini unapaswa kupewa kipaumbele.",
    questions: {
      "c0000000-0000-4000-8000-000000000001": {
        prompt: "Kabla ya leo, ulikuwa umeshasikia kuhusu NGAAF?",
        options: {
          "c0000000-0000-4000-8000-000000001001": "Ndiyo",
          "c0000000-0000-4000-8000-000000001002": "Hapana",
          "c0000000-0000-4000-8000-000000001003": "Kwa kiasi fulani",
        },
      },
      "c0000000-0000-4000-8000-000000000002": {
        prompt: "Ni programu zipi zinazoungwa mkono na NGAAF ambazo umeshasikia au kunufaika nazo?",
        options: {
          "c0000000-0000-4000-8000-000000001011": "Bursari",
          "c0000000-0000-4000-8000-000000001012": "Vikundi vya uwezeshaji wanawake",
          "c0000000-0000-4000-8000-000000001013": "Msaada wa biashara za vijana",
          "c0000000-0000-4000-8000-000000001014": "Programu za msaada kwa watu wenye ulemavu",
          "c0000000-0000-4000-8000-000000001015": "Hakuna kati ya hizi",
        },
      },
      "c0000000-0000-4000-8000-000000000003": {
        prompt: "Wewe au familia yako mmewahi kuomba fursa ya NGAAF?",
        options: {
          "c0000000-0000-4000-8000-000000001021": "Ndiyo, tulipata msaada",
          "c0000000-0000-4000-8000-000000001022": "Ndiyo, bado tunasubiri",
          "c0000000-0000-4000-8000-000000001023": "Tuliomba na hatukufaulu",
          "c0000000-0000-4000-8000-000000001024": "Hatujawahi kuomba",
          "c0000000-0000-4000-8000-000000001025": "Hatukujua jinsi ya kuomba",
        },
      },
      "c0000000-0000-4000-8000-000000000004": {
        prompt: "Ni msaada gani NGAAF inapaswa kuupa kipaumbele kwa wakazi wa Nairobi mwaka ujao?",
      },
    },
  },
  "44444444-4444-4444-8444-444444444444": {
    title: "Nairobi inapaswa kutilia mkazo nini?",
    description: "Chagua masuala ya dharura zaidi katika kata yako. Kura hii inabaki wazi mwaka mzima.",
    questions: {
      "d0000000-0000-4000-8000-000000000001": {
        prompt: "Chagua masuala 3 ya dharura zaidi KATIKA kata yako:",
        options: {
          "d0000000-0000-4000-8000-000000001001": "Maji",
          "d0000000-0000-4000-8000-000000001002": "Barabara na mifereji",
          "d0000000-0000-4000-8000-000000001003": "Ajira na uchumi",
          "d0000000-0000-4000-8000-000000001004": "Huduma za afya",
          "d0000000-0000-4000-8000-000000001005": "Elimu na bursari",
          "d0000000-0000-4000-8000-000000001006": "Usalama",
          "d0000000-0000-4000-8000-000000001007": "Usafi wa mazingira",
          "d0000000-0000-4000-8000-000000001008": "Gharama ya maisha",
          "d0000000-0000-4000-8000-000000001009": "Fursa za vijana",
          "d0000000-0000-4000-8000-000000001010": "Nyingine",
        },
      },
      "d0000000-0000-4000-8000-000000000002": {
        prompt: "Kwa ujumla, mambo katika kata yako yanaelekea upande sahihi?",
      },
    },
  },
};

/** Merge Kiswahili translations (when known) into a poll fetched from any source. */
function withSw(poll: Poll): Poll {
  const sw = POLL_SW[poll.id];
  if (!sw) return poll;
  return {
    ...poll,
    titleSw: sw.title ?? poll.titleSw,
    descriptionSw: sw.description ?? poll.descriptionSw,
    introSw: sw.intro ?? poll.introSw,
    questions: poll.questions.map((q) => {
      const qSw = sw.questions?.[q.id];
      if (!qSw) return q;
      return {
        ...q,
        promptSw: qSw.prompt ?? q.promptSw,
        options: q.options.map((o) => ({ ...o, labelSw: qSw.options?.[o.id] ?? o.labelSw })),
      };
    }),
  };
}

/** Static fallback mirroring supabase/seed.sql (offline / unconfigured env). */
const RAW_SEED_POLLS: Poll[] = [
  {
    id: "55555555-5555-4555-8555-555555555555",
    title: "Nairobi Woman Representative 2027 Survey",
    description: "Who should represent Nairobi as Woman Representative? Pick your preferred candidate.",
    intro: "A live ranking poll of declared and potential contenders for the Nairobi Woman Representative seat. One submission per browser per poll. Results update live as residents vote.",
    status: "live",
    isPerennial: false,
    questions: [
      {
        id: "e0000000-0000-4000-8000-000000000001", type: "single_choice", prompt: "If elections were held today, who would you vote for as Nairobi Woman Representative?", isRequired: true, displayOrder: 0, maxChoices: null, allowOther: false,
        // Explicit id <-> label pairs: candidate UUIDs are foreign-keyed by
        // response_choices, so reordering the ballot must never renumber them.
        // Ballot order (office-requested): Passaris, Nguthu, Omanga, Nyamu,
        // Mutinda, Matara, Asige. Display-only — rankings sort by live votes.
        options: [
          { id: "e0000000-0000-4000-8000-000000001001", label: "Esther Passaris — ODM", displayOrder: 0 },
          { id: "e0000000-0000-4000-8000-000000001003", label: "Faith Nguthu — UDA", displayOrder: 1 },
          { id: "e0000000-0000-4000-8000-000000001004", label: "Millicent Omanga — DCP", displayOrder: 2 },
          { id: "e0000000-0000-4000-8000-000000001006", label: "Karen Nyamu — UDA", displayOrder: 3 },
          { id: "e0000000-0000-4000-8000-000000001007", label: "Tabitha Mutinda — Wiper", displayOrder: 4 },
          { id: "e0000000-0000-4000-8000-000000001002", label: "Chibeka Matara — KANU", displayOrder: 5 },
          { id: "e0000000-0000-4000-8000-000000001005", label: "Crystal Asige — Linda Mwananchi", displayOrder: 6 },
        ],
      },
    ],
  },
  {
    id: "11111111-1111-4111-8111-111111111111",
    title: "How is Hon. Esther Passaris performing?",
    description: "Rate the Nairobi Woman Representative and name the priority area that matters most to you.",
    intro: "",
    status: "live",
    isPerennial: false,
    questions: [
      { id: "a0000000-0000-4000-8000-000000000001", type: "emoji_scale", prompt: "Overall, how would you rate Hon. Esther Passaris's performance as your Nairobi Woman Representative?", isRequired: true, displayOrder: 0, maxChoices: null, allowOther: false, options: [] },
      {
        id: "a0000000-0000-4000-8000-000000000002", type: "multi_choice", prompt: "Which of her priority areas matters most to you?", isRequired: true, displayOrder: 1, maxChoices: 2, allowOther: false,
        options: ["Bursaries & education support","Economic empowerment programmes","Women & youth opportunities","Healthcare access","Advocacy & representation","Other"].map((label, i) => ({ id: `a0000000-0000-4000-8000-00000000100${i+1}`, label, displayOrder: i })),
      },
      { id: "a0000000-0000-4000-8000-000000000003", type: "open_text", prompt: "In your own words, what is the ONE thing she should focus on or improve in the next year?", isRequired: false, displayOrder: 2, maxChoices: null, allowOther: false, options: [] },
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    title: "Satisfaction check: responsiveness & accessibility",
    description: "Tell us how easy it is to reach the office and whether it listens to residents.",
    intro: "",
    status: "live",
    isPerennial: false,
    questions: [
      { id: "b0000000-0000-4000-8000-000000000001", type: "star_rating", prompt: "How satisfied are you with how easy it is to reach or get a response from the Woman Representative's office?", isRequired: true, displayOrder: 0, maxChoices: null, allowOther: false, options: [] },
      {
        id: "b0000000-0000-4000-8000-000000000002", type: "single_choice", prompt: "If you or someone you know has ever approached the office for help, what happened?", isRequired: true, displayOrder: 1, maxChoices: null, allowOther: false,
        options: ["Got help quickly","Got help after following up","Still waiting","Never got help","Never approached the office"].map((label, i) => ({ id: `b0000000-0000-4000-8000-00000000100${i+1}`, label, displayOrder: i })),
      },
      { id: "b0000000-0000-4000-8000-000000000003", type: "emoji_scale", prompt: "How satisfied are you that the office listens to ordinary residents like you?", isRequired: true, displayOrder: 2, maxChoices: null, allowOther: false, options: [] },
    ],
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    title: "NGAAF programmes & funds: what do you know, what do you need?",
    description: "Awareness and experience of NGAAF-supported programmes in Nairobi County.",
    intro: "Hon. Esther Passaris is the NGAAF Patron for Nairobi County. This poll asks Nairobi residents about their awareness and experience of NGAAF-supported programmes and the kinds of support residents believe should be prioritised.",
    status: "live",
    isPerennial: false,
    ngaaf: true,
    questions: [
      {
        id: "c0000000-0000-4000-8000-000000000001", type: "single_choice", prompt: "Before today, had you heard of NGAAF?", isRequired: true, displayOrder: 0, maxChoices: null, allowOther: false,
        options: [["c0000000-0000-4000-8000-000000001001","Yes"],["c0000000-0000-4000-8000-000000001002","No"],["c0000000-0000-4000-8000-000000001003","Vaguely"]].map(([id,label], i) => ({ id, label, displayOrder: i })),
      },
      {
        id: "c0000000-0000-4000-8000-000000000002", type: "multi_choice", prompt: "Which NGAAF-supported programmes have you heard of or benefited from?", isRequired: true, displayOrder: 1, maxChoices: null, allowOther: false,
        options: [["c0000000-0000-4000-8000-000000001011","Bursaries"],["c0000000-0000-4000-8000-000000001012","Women empowerment groups"],["c0000000-0000-4000-8000-000000001013","Youth enterprise support"],["c0000000-0000-4000-8000-000000001014","PWD support programmes"],["c0000000-0000-4000-8000-000000001015","None of these"]].map(([id,label], i) => ({ id, label, displayOrder: i })),
      },
      {
        id: "c0000000-0000-4000-8000-000000000003", type: "single_choice", prompt: "Have you or your family ever applied for an NGAAF opportunity?", isRequired: true, displayOrder: 2, maxChoices: null, allowOther: false,
        options: [["c0000000-0000-4000-8000-000000001021","Yes, received support"],["c0000000-0000-4000-8000-000000001022","Yes, still waiting"],["c0000000-0000-4000-8000-000000001023","Applied and was unsuccessful"],["c0000000-0000-4000-8000-000000001024","Never applied"],["c0000000-0000-4000-8000-000000001025","Didn't know how to apply"]].map(([id,label], i) => ({ id, label, displayOrder: i })),
      },
      { id: "c0000000-0000-4000-8000-000000000004", type: "open_text", prompt: "What support should NGAAF prioritise for Nairobi residents next year?", isRequired: false, displayOrder: 3, maxChoices: null, allowOther: false, options: [] },
    ],
  },
  {
    id: "44444444-4444-4444-8444-444444444444",
    title: "What should Nairobi prioritise?",
    description: "Pick the most urgent issues in your ward. This poll stays open all year.",
    intro: "Many of these issues are county-government services this office advocates for rather than delivers directly — your answers guide advocacy and NGAAF priorities.",
    status: "live",
    isPerennial: true,
    questions: [
      {
        id: "d0000000-0000-4000-8000-000000000001", type: "multi_choice", prompt: "Pick the 3 most urgent issues in YOUR ward:", isRequired: true, displayOrder: 0, maxChoices: 3, allowOther: false,
        options: ["Water","Roads & drainage","Jobs & economy","Healthcare","Education & bursaries","Security","Sanitation","Cost of living","Youth opportunities","Other"].map((label, i) => ({ id: `d0000000-0000-4000-8000-0000000010${String(i+1).padStart(2,"0")}`, label, displayOrder: i })),
      },
      { id: "d0000000-0000-4000-8000-000000000002", type: "emoji_scale", prompt: "Overall, are things in your ward heading in the right direction?", isRequired: true, displayOrder: 1, maxChoices: null, allowOther: false, options: [] },
    ],
  },
];

export const SEED_POLLS: Poll[] = (() => {
  const withLang = RAW_SEED_POLLS.map(withSw);
  // Same featured-first order as the DB path: the 2027 ranking poll leads.
  const RANKING_FIRST = "55555555-5555-4555-8555-555555555555";
  return [...withLang].sort((a, b) => {
    if (a.id === RANKING_FIRST && b.id !== RANKING_FIRST) return -1;
    if (b.id === RANKING_FIRST && a.id !== RANKING_FIRST) return 1;
    return 0;
  });
})();

/**
 * Canonical core-poll rows derived from RAW_SEED_POLLS, so the bootstrap below
 * can never drift from the content the app ships with (single source of truth).
 *
 * Deliberately omits `is_ngaaf`: that column only arrives with migration 006,
 * and provisioning must still work on a schema predating it — NGAAF detection
 * already falls back to the `3333…` id prefix.
 */
export function corePollRows(): {
  polls: { id: string; title: string; description: string; intro: string; status: string; is_perennial: boolean }[];
  questions: { id: string; poll_id: string; type: string; prompt: string; is_required: boolean; display_order: number; max_choices: number | null; allow_other: boolean }[];
  options: { id: string; question_id: string; label: string; display_order: number }[];
} {
  return {
    polls: RAW_SEED_POLLS.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      intro: p.intro,
      status: p.status,
      is_perennial: p.isPerennial,
    })),
    questions: RAW_SEED_POLLS.flatMap((p) =>
      p.questions.map((q) => ({
        id: q.id,
        poll_id: p.id,
        type: q.type,
        prompt: q.prompt,
        is_required: q.isRequired,
        display_order: q.displayOrder,
        max_choices: q.maxChoices,
        allow_other: q.allowOther,
      }))
    ),
    options: RAW_SEED_POLLS.flatMap((p) =>
      p.questions.flatMap((q) =>
        q.options.map((o) => ({
          id: o.id,
          question_id: q.id,
          label: o.label,
          display_order: o.displayOrder,
        }))
      )
    ),
  };
}

/** Set once every core poll is confirmed present, so the check costs nothing per request. */
let corePollsVerified = false;

/**
 * Self-healing content bootstrap for the core polls.
 *
 * Why it exists: `submitPollAtomic` refuses a poll that has no database row
 * ("This poll is not currently open"), so a display-only fallback would ship a
 * poll residents can see but never vote on. Hands-applied migrations are
 * therefore a silent single point of failure for the flagship 2027 ranking
 * poll — this closes that gap without any manual SQL.
 *
 * Safety properties (do not weaken without reading them):
 * - INSERT-only, with the fixed UUIDs of the shipped core polls. Nothing is
 *   ever updated or deleted, so staff edits and response history are untouched.
 * - Fires only when a core poll row is genuinely absent. The steady state is
 *   one cheap indexed id lookup, and once all rows are present the process
 *   stops checking entirely.
 * - `ignoreDuplicates` makes a concurrent request harmless: no error, no
 *   duplicate, no overwrite.
 * - Every failure is swallowed and logged: a read path must keep serving even
 *   when provisioning cannot run (missing service role, RLS change, schema drift).
 */
async function provisionCorePolls(
  sb: Awaited<ReturnType<typeof createSupabaseServiceClient>>
): Promise<void> {
  if (corePollsVerified) return;
  try {
    const { polls, questions, options } = corePollRows();
    const { data: existing, error } = await sb
      .from("polls")
      .select("id")
      .in("id", polls.map((p) => p.id));
    if (error) return;

    const present = new Set(((existing as { id: string }[] | null) ?? []).map((r) => r.id));
    const missingPolls = polls.filter((p) => !present.has(p.id));
    if (missingPolls.length === 0) {
      corePollsVerified = true;
      return;
    }

    const missingIds = new Set(missingPolls.map((p) => p.id));
    const missingQuestions = questions.filter((q) => missingIds.has(q.poll_id));
    const questionIds = new Set(missingQuestions.map((q) => q.id));
    const missingOptions = options.filter((o) => questionIds.has(o.question_id));

    // Order matters: questions reference polls, options reference questions.
    const results = [
      await sb.from("polls").upsert(missingPolls, { onConflict: "id", ignoreDuplicates: true }),
      await sb.from("questions").upsert(missingQuestions, { onConflict: "id", ignoreDuplicates: true }),
      await sb.from("question_options").upsert(missingOptions, { onConflict: "id", ignoreDuplicates: true }),
    ];
    const failure = results.find((r) => r.error);
    if (failure?.error) {
      logError("polls.core_provision_failed", failure.error, { missingPolls: missingPolls.length });
      return;
    }
    logInfo("polls.core_provisioned", "Inserted missing core polls", {
      polls: missingPolls.length,
      questions: missingQuestions.length,
      options: missingOptions.length,
    });
    corePollsVerified = true;
  } catch (err) {
    logError("polls.core_provision_failed", err);
  }
}

export async function listPolls(): Promise<Poll[]> {
  if (!isServiceRoleConfigured() && !process.env.NEXT_PUBLIC_SUPABASE_URL) return SEED_POLLS;
  try {
    const sb = await createSupabaseServiceClient();
    // Bootstrap before reading so a deployment whose database predates the
    // core polls still shows (and can accept votes for) all of them.
    await provisionCorePolls(sb);
    const { data: polls } = await sb.from("polls").select("*").in("status", ["live", "closed"]).order("created_at");
    const rows = (polls as unknown as { id: string; title: string; description: string; intro: string; status: string; is_perennial: boolean; is_ngaaf?: boolean | null; created_at?: string }[] | null) ?? [];
    if (rows.length === 0) return SEED_POLLS;
    const pollIds = rows.map((p) => p.id);
    // Three queries total, assembled in memory (was N+1: ~17 round trips for 4 polls).
    const { data: allQs } = await sb.from("questions").select("*").in("poll_id", pollIds).order("display_order");
    const qs = (allQs as unknown as { id: string; poll_id: string; type: PollQuestion["type"]; prompt: string; is_required: boolean; display_order: number; max_choices: number | null; allow_other: boolean }[] | null) ?? [];
    const qIds = qs.map((q) => q.id);
    const { data: allOpts } = qIds.length
      ? await sb.from("question_options").select("*").in("question_id", qIds).order("display_order")
      : { data: [] };
    const optsByQ = new Map<string, { id: string; label: string; display_order: number }[]>();
    for (const o of (allOpts as unknown as { id: string; question_id: string; label: string; display_order: number }[] | null) ?? []) {
      const list = optsByQ.get(o.question_id) ?? [];
      list.push({ id: o.id, label: o.label, display_order: o.display_order });
      optsByQ.set(o.question_id, list);
    }
    const qsByPoll = new Map<string, PollQuestion[]>();
    for (const q of qs) {
      const list = qsByPoll.get(q.poll_id) ?? [];
      list.push({
        id: q.id, type: q.type, prompt: q.prompt, isRequired: q.is_required,
        displayOrder: q.display_order, maxChoices: q.max_choices, allowOther: q.allow_other,
        options: (optsByQ.get(q.id) ?? []).map((o) => ({ id: o.id, label: o.label, displayOrder: o.display_order })),
      });
      qsByPoll.set(q.poll_id, list);
    }
    // Featured-first, then newest: the 2027 ranking poll always leads the
    // /polls page and the homepage hero; drafts never appear (query is
    // already live/closed only).
    const RANKING_FIRST = "55555555-5555-4555-8555-555555555555";
    const byDate = (a: (typeof rows)[number], b: (typeof rows)[number]) =>
      (b.created_at ?? "").localeCompare(a.created_at ?? "");
    const ordered = [...rows].sort((a, b) => {
      if (a.id === RANKING_FIRST && b.id !== RANKING_FIRST) return -1;
      if (b.id === RANKING_FIRST && a.id !== RANKING_FIRST) return 1;
      return byDate(a, b);
    });
    return ordered.map((p) =>
      withSw({ id: p.id, title: p.title, description: p.description, intro: p.intro, status: p.status as Poll["status"], isPerennial: p.is_perennial, ngaaf: typeof p.is_ngaaf === "boolean" ? p.is_ngaaf : p.id.startsWith("3333"), questions: qsByPoll.get(p.id) ?? [] })
    );
  } catch {
    return SEED_POLLS;
  }
}

export async function getPoll(id: string): Promise<Poll | null> {
  const all = await listPolls();
  return all.find((p) => p.id === id) ?? null;
}
