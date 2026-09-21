import { METHODOLOGY_TEXT } from "@/lib/consent";

export function MethodologyBlock() {
  return (
    <section className="card" aria-labelledby="methodology">
      <h2 id="methodology" className="font-bold text-nairobi-deep">Methodology & limitations</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed">
        <p><strong>Eligibility:</strong> Nairobi residents aged 18+ with a Nairobi ward.</p>
        <p><strong>Participation:</strong> voluntary, online and self-selected.</p>
        <p>
          <strong>Duplicate mitigation:</strong> one browser receipt per poll plus one-way
          salted network and browser digests. This makes repeat submissions harder but does
          not guarantee one human equals one response.
        </p>
        <p>
          <strong>Privacy:</strong> only salted digests are stored — never raw network
          addresses. Public results hide groups smaller than 10 and never show individual
          written answers (only staff-reviewed aggregate themes).
        </p>
        <blockquote className="rounded-lg bg-warm-sand p-3 font-semibold">
          {METHODOLOGY_TEXT}
        </blockquote>
      </div>
    </section>
  );
}
