"use client";
import { useLang } from "@/lib/use-lang";
import { OFFICE_ADDRESS_EN, OFFICE_ADDRESS_SW, OFFICE_MAP_URL, OFFICE_WHATSAPP_DISPLAY, officeWhatsAppLink } from "@/lib/office";

/**
 * Bursaries, grants and office visits — the answers residents actually come for.
 * Static, bilingual, no AI needed: programme list, general application steps,
 * SMS-approval note, office address with map link, and WhatsApp/call actions.
 * This platform never takes applications; this card says exactly where to go.
 */
export function OfficeHelp() {
  const [lang] = useLang();
  const sw = lang === "sw";
  const wa = officeWhatsAppLink(
    sw
      ? "Habari Ofisi ya Mwakilishi wa Wanawake Kaunti ya Nairobi, nina swali kuhusu bursari/ruzuku ya NGAAF."
      : "Hello Office of the Woman Rep Nairobi County, I have a question about an NGAAF bursary/grant."
  );

  const programmes = sw
    ? ["Bursari na ufadhili wa masomo", "Vikundi vya uwezeshaji wanawake (WEE)", "Ujasiriamali wa vijana", "Msaada kwa watu wenye ulemavu", "Kuongeza thamani na table banking"]
    : ["Bursaries and scholarships", "Women Economic Empowerment (WEE) groups", "Youth enterprise support", "Support for persons with disabilities", "Value addition and table banking"];

  return (
    <section className="card border-l-4 border-l-office-orange" aria-label={sw ? "Bursari na msaada wa ofisi" : "Bursaries and office help"}>
      <h2 className="font-bold text-nairobi-deep dark:text-warm-sand">
        {sw ? "Bursari, ruzuku na kutembelea ofisi" : "Bursaries, grants and visiting the office"}
      </h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
        {programmes.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <ol className="mt-3 space-y-2 text-sm leading-relaxed">
        <li>
          <strong>1. </strong>
          {sw
            ? "Chukua fomu ya bursari kutoka ngaaf.go.ke au ofisini, jaza na ambatanisha nyaraka zilizoandikwa."
            : "Get the bursary form from ngaaf.go.ke or the office, complete it with the documents listed on the form."}
        </li>
        <li>
          <strong>2. </strong>
          {sw
            ? "Rudisha ofisi ya Mwakilishi wa Wanawake, Komarock — Calvary Covenant Center, kama fomu inavyoelekeza."
            : "Return it to the Woman Representative's office in Komarock — Calvary Covenant Center, as the form directs."}
        </li>
        <li>
          <strong>3. </strong>
          {sw
            ? "Idhini hujulishwa kwa SMS kwenye nambari iliyoandikwa kwenye fomu. Hali ya ombi binafsi haiangaliiwi hapa — WhatsApp ofisi."
            : "Approvals come by SMS to the number on the form. Individual application status can't be checked here — WhatsApp the office."}
        </li>
      </ol>
      <p className="mt-3 text-sm text-muted-stone">
        {sw ? "Mfuko wa Uwezo (vikundi): " : "Uwezo Fund (groups): "}
        <a className="font-semibold underline" href="https://www.uwezo.go.ke" target="_blank" rel="noopener noreferrer">
          uwezo.go.ke
        </a>
        {" · "}
        <a className="font-semibold underline" href="https://loans.uwezo.go.ke" target="_blank" rel="noopener noreferrer">
          {sw ? "Maombi ya mikopo" : "Loan applications"}
        </a>
      </p>
      <p className="mt-3 text-sm font-semibold">{sw ? OFFICE_ADDRESS_SW : OFFICE_ADDRESS_EN}</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <a className="btn-primary" href={OFFICE_MAP_URL} target="_blank" rel="noopener noreferrer">
          {sw ? "Ona ramani" : "View map"}
        </a>
        <a className="btn-secondary" href={wa} target="_blank" rel="noopener noreferrer">
          WhatsApp {OFFICE_WHATSAPP_DISPLAY}
        </a>
      </div>
    </section>
  );
}
