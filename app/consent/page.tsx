"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CONSENT_TEXT } from "@/lib/consent";

function ensureVoter(): string {
  let v = localStorage.getItem("smn_voter");
  if (!v) {
    v = crypto.randomUUID();
    localStorage.setItem("smn_voter", v);
  }
  return v;
}

export default function ConsentPage() {
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    ensureVoter();
  }, []);

  async function submit() {
    setError(null);
    if (!agreed) {
      setError("Please tick the consent checkbox to continue.");
      return;
    }
    setBusy(true);
    try {
      const voterUuid = ensureVoter();
      // Store consent locally first; server persists consent with registration.
      localStorage.setItem("smn_consent_v1", new Date().toISOString());
      const res = await fetch("/api/consent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ voterUuid, consentVersion: "v1", agreed: true }),
      });
      if (!res.ok) {
        // Offline / unconfigured: allow continuing; registration will persist consent server-side.
      }
      router.push("/register");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card space-y-4">
      <h1 className="text-2xl font-extrabold text-nairobi-deep">Before you take part</h1>
      <div className="rounded-lg bg-warm-sand p-4 text-sm leading-relaxed" tabIndex={0}>
        {CONSENT_TEXT}
      </div>
      <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-lg border border-stone-300 p-3 text-sm">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-1 h-5 w-5 accent-[#1F6B52]"
        />
        <span>
          I have read the notice above and I agree to take part voluntarily. I understand
          participation has no effect on bursaries, NGAAF programmes, services or benefits.
        </span>
      </label>
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      <button onClick={submit} disabled={busy || !agreed} className="btn-primary w-full">
        {busy ? "Saving…" : "I agree"}
      </button>
    </div>
  );
}
