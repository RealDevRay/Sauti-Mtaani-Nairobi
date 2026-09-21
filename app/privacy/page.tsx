import { CONSENT_TEXT, NO_EFFECT_NOTICE, METHODOLOGY_TEXT } from "@/lib/consent";

export default function PrivacyPage() {
  const controller =
    process.env.NEXT_PUBLIC_CONTROLLER_NAME ?? "Office of the Nairobi Woman Representative";
  return (
    <div className="card space-y-4">
      <h1 className="text-2xl font-extrabold text-nairobi-deep">Privacy Notice</h1>
      <p className="text-sm leading-relaxed">{CONSENT_TEXT}</p>
      <dl className="space-y-3 text-sm leading-relaxed">
        <div><dt className="font-bold">Controller</dt><dd>{controller}, Hon. Esther Passaris — NGAAF Patron, Nairobi County.</dd></div>
        <div><dt className="font-bold">What we collect</dt><dd>Ward, age band, gender, optional first name, poll answers, consent version and time, plus one-way salted network/browser digests for duplicate mitigation.</dd></div>
        <div><dt className="font-bold">What we never collect</dt><dd>Surname, national ID/passport, telephone, email, exact address, GPS, raw network addresses, or detailed device fingerprints.</dd></div>
        <div><dt className="font-bold">Purpose</dt><dd>Understand resident priorities and improve programmes and services. {NO_EFFECT_NOTICE}</dd></div>
        <div><dt className="font-bold">Retention</dt><dd>Default 24 months, then deleted or further anonymised.</dd></div>
        <div><dt className="font-bold">Your rights</dt><dd>Request deletion at any time via Delete My Data. Contact the Controller using the footer details.</dd></div>
        <div><dt className="font-bold">Results</dt><dd>{METHODOLOGY_TEXT} Groups smaller than 10 are hidden. Written answers are never published individually.</dd></div>
      </dl>
    </div>
  );
}
