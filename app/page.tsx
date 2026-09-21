import Link from "next/link";
import { NO_EFFECT_NOTICE } from "@/lib/consent";

export default function Home() {
  return (
    <div className="space-y-6">
      <section className="card">
        <h1 className="text-2xl font-extrabold text-nairobi-deep sm:text-3xl">
          Your voice. Your ward. Your Nairobi.
        </h1>
        <p className="mt-3 leading-relaxed">
          Sauti Mtaani Nairobi is the official resident feedback platform for the{" "}
          <strong>
            Office of the Nairobi Woman Representative, Hon. Esther Passaris
          </strong>{" "}
          (NGAAF Patron, Nairobi County). Share your priorities on representation,
          office responsiveness, NGAAF programmes and ward needs.
        </p>
        <p className="mt-3 rounded-lg bg-warm-sand p-3 text-sm font-semibold">
          {NO_EFFECT_NOTICE}
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Link href="/polls" className="btn-primary">
            Take part
          </Link>
          <Link href="/results" className="btn-secondary">
            See live results
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="card">
          <h2 className="font-bold text-nairobi-deep">How it works</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed">
            <li>Read the short consent notice.</li>
            <li>Register with ward, age band and gender.</li>
            <li>Answer a 2–4 question poll.</li>
            <li>See privacy-safe live results.</li>
          </ol>
        </div>
        <div className="card border-l-4 border-l-ngaaf-pink">
          <h2 className="font-bold text-nairobi-deep">NGAAF Nairobi County</h2>
          <p className="mt-2 text-sm leading-relaxed">
            Hon. Esther Passaris is the NGAAF Patron for Nairobi County. One poll asks
            about awareness and experience of NGAAF-supported programmes.
          </p>
          <Link href="/polls" className="mt-3 inline-block font-semibold text-ngaaf-pink underline">
            Find the NGAAF poll
          </Link>
        </div>
      </section>

      <section className="card">
        <h2 className="font-bold text-nairobi-deep">Your privacy</h2>
        <p className="mt-2 text-sm leading-relaxed">
          We collect the minimum needed: ward, age band, gender, optional first name
          and your answers. We never ask for surname, ID, phone, email, address or
          GPS. Repeat submissions are limited with one-way salted digests — never raw
          network addresses. Small groups (fewer than 10) are hidden in public results.
        </p>
        <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold">
          <Link className="underline" href="/privacy">Privacy Notice</Link>
          <Link className="underline" href="/methodology">Methodology</Link>
          <Link className="underline" href="/delete-data">Delete My Data</Link>
        </div>
      </section>
    </div>
  );
}
