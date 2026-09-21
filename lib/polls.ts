import { createSupabaseServiceClient } from "./supabase-server";
import { isServiceRoleConfigured } from "./env";

export interface PollOption { id: string; label: string; displayOrder: number }
export interface PollQuestion {
  id: string;
  type: "single_choice" | "multi_choice" | "star_rating" | "emoji_scale" | "open_text";
  prompt: string;
  isRequired: boolean;
  displayOrder: number;
  maxChoices: number | null;
  allowOther: boolean;
  options: PollOption[];
}
export interface Poll {
  id: string;
  title: string;
  description: string;
  intro: string;
  status: "draft" | "live" | "closed";
  isPerennial: boolean;
  questions: PollQuestion[];
  ngaaf?: boolean;
}

/** Static fallback mirroring supabase/seed.sql (offline / unconfigured env). */
export const SEED_POLLS: Poll[] = [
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
        id: "a0000000-0000-4000-8000-000000000002", type: "single_choice", prompt: "Which of her priority areas matters most to you?", isRequired: true, displayOrder: 1, maxChoices: null, allowOther: false,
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
    intro: "",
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

export async function listPolls(): Promise<Poll[]> {
  if (!isServiceRoleConfigured() && !process.env.NEXT_PUBLIC_SUPABASE_URL) return SEED_POLLS;
  try {
    const sb = await createSupabaseServiceClient();
    const { data: polls } = await sb.from("polls").select("*").in("status", ["live", "closed"]).order("created_at");
    if (!polls || (polls as unknown[]).length === 0) return SEED_POLLS;
    const out: Poll[] = [];
    for (const p of polls as unknown as { id: string; title: string; description: string; intro: string; status: string; is_perennial: boolean }[]) {
      const { data: qs } = await sb.from("questions").select("*").eq("poll_id", p.id).order("display_order");
      const questions: PollQuestion[] = [];
      for (const q of (qs as unknown as { id: string; type: PollQuestion["type"]; prompt: string; is_required: boolean; display_order: number; max_choices: number | null; allow_other: boolean }[] | null) ?? []) {
        const { data: opts } = await sb.from("question_options").select("*").eq("question_id", q.id).order("display_order");
        questions.push({
          id: q.id, type: q.type, prompt: q.prompt, isRequired: q.is_required,
          displayOrder: q.display_order, maxChoices: q.max_choices, allowOther: q.allow_other,
          options: ((opts as unknown as { id: string; label: string; display_order: number }[] | null) ?? []).map((o) => ({ id: o.id, label: o.label, displayOrder: o.display_order })),
        });
      }
      out.push({ id: p.id, title: p.title, description: p.description, intro: p.intro, status: p.status as Poll["status"], isPerennial: p.is_perennial, ngaaf: p.id.startsWith("3333"), questions });
    }
    return out;
  } catch {
    return SEED_POLLS;
  }
}

export async function getPoll(id: string): Promise<Poll | null> {
  const all = await listPolls();
  return all.find((p) => p.id === id) ?? null;
}
