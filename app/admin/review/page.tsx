import { createSupabaseServiceClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  let items: { id: string; text: string; poll: string; question: string; themes: string[] }[] = [];
  let themes: { id: string; slug: string; display_name: string }[] = [];
  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const sb = await createSupabaseServiceClient();
      const { data: t } = await sb.from("open_text_themes").select("id, slug, display_name").order("slug");
      themes = ((t as unknown as typeof themes) ?? []);
      // NOTE: respondent name / voter id / digests are NEVER selected alongside text.
      const { data: rows } = await sb
        .from("responses")
        .select("id, text_value, questions!inner(prompt, poll_id, polls!inner(title))")
        .not("text_value", "is", null)
        .limit(50);
      for (const r of (rows as unknown as { id: string; text_value: string; questions: { prompt: string; polls: { title: string } } }[] | null) ?? []) {
        const { data: assigned } = await sb.from("response_theme_assignments").select("theme_id").eq("response_id", r.id);
        items.push({
          id: r.id,
          text: r.text_value,
          poll: r.questions.polls.title,
          question: r.questions.prompt,
          themes: ((assigned as { theme_id: string }[] | null) ?? []).map((a) => a.theme_id),
        });
      }
    }
  } catch { /* preview */ }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-nairobi-deep">Open-text review</h1>
      <p className="card text-sm">
        Reviewer sees poll, question, text, review state and theme tags only — never
        respondent identity. Do not infer political affiliation, voting intention,
        ethnicity, religion or other sensitive attributes. Only aggregate themes appear
        publicly.
      </p>
      {items.length === 0 && (
        <p className="card text-sm text-muted-stone">No open-text responses to review yet (or backend not configured).</p>
      )}
      {items.map((it) => (
        <form key={it.id} action="/api/admin/themes" method="post" className="card space-y-2">
          <p className="text-xs text-muted-stone">{it.poll} — {it.question}</p>
          <blockquote className="rounded bg-warm-sand p-3 text-sm">{it.text}</blockquote>
          <ThemePicker responseId={it.id} themes={themes} assigned={it.themes} />
        </form>
      ))}
    </div>
  );
}

function ThemePicker({ responseId, themes, assigned }: { responseId: string; themes: { id: string; slug: string; display_name: string }[]; assigned: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {themes.map((t) => (
        <label key={t.id} className="flex items-center gap-1 rounded-full border px-3 py-1 text-xs">
          <input type="checkbox" name={`theme-${t.id}`} defaultChecked={assigned.includes(t.id)} data-response={responseId} data-theme={t.id} className="theme-check h-4 w-4" />
          {t.display_name}
        </label>
      ))}
      <button type="button" className="btn-secondary !min-h-[36px] !py-1 text-xs" data-save-themes={responseId}>
        Save tags
      </button>
      <script dangerouslySetInnerHTML={{ __html: `(function(){document.addEventListener('click',async function(e){var b=e.target.closest('[data-save-themes]');if(!b)return;var rid=b.getAttribute('data-save-themes');var checks=[...document.querySelectorAll('input.theme-check[data-response="'+rid+'"]')];var themeIds=checks.filter(function(c){return c.checked}).map(function(c){return c.getAttribute('data-theme')});var r=await fetch('/api/admin/themes',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({responseId:rid,themeIds:themeIds})});if(r.ok){b.textContent='Saved ✓'}else{b.textContent='Failed — retry'}})})()` }} />
    </div>
  );
}
