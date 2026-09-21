"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { NAIROBI_CONSTITUENCIES, AGE_BANDS, GENDERS } from "@/lib/nairobi-wards";

export default function RegisterPage() {
  const router = useRouter();
  const [ward, setWard] = useState("");
  const [search, setSearch] = useState("");
  const [ageBand, setAgeBand] = useState("");
  const [gender, setGender] = useState("");
  const [firstName, setFirstName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return NAIROBI_CONSTITUENCIES.map((c) => ({
      ...c,
      wards: c.wards.filter(
        (w) => !q || w.name.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
      ),
    })).filter((c) => c.wards.length > 0);
  }, [search]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!ward) return setError("Please select your ward.");
    if (!ageBand) return setError("Please select your age band.");
    if (!gender) return setError("Please select your gender.");
    setBusy(true);
    try {
      const voterUuid = localStorage.getItem("smn_voter") ?? crypto.randomUUID();
      localStorage.setItem("smn_voter", voterUuid);
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ voterUuid, wardSlug: ward, ageBand, gender, firstName: firstName.trim() || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message ?? "Could not save registration. Please try again.");
        return;
      }
      // Cookie mirror for server components
      document.cookie = `smn_voter=${voterUuid}; path=/; max-age=31536000; samesite=lax`;
      router.push("/polls");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-5">
      <h1 className="text-2xl font-extrabold text-nairobi-deep">Register (first time)</h1>
      <p className="text-sm text-muted-stone">
        We only ask for ward, age band and gender. No surname, ID, phone, email or address.
      </p>

      <div>
        <label htmlFor="ward-search" className="label">Find your ward</label>
        <input
          id="ward-search"
          className="input"
          placeholder="Type to search, e.g. Kangemi…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="ward" className="label">Ward *</label>
        <select id="ward" className="input" value={ward} onChange={(e) => setWard(e.target.value)} required>
          <option value="">— Select ward —</option>
          {filtered.map((c) => (
            <optgroup key={c.slug} label={c.name}>
              {c.wards.map((w) => (
                <option key={w.slug} value={w.slug}>
                  {w.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      <fieldset>
        <legend className="label">Age band *</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {AGE_BANDS.map((a) => (
            <label key={a} className={`flex min-h-[48px] cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm ${ageBand === a ? "border-civic-green bg-civic-green/5" : "border-stone-300"}`}>
              <input type="radio" name="age" value={a} checked={ageBand === a} onChange={() => setAgeBand(a)} className="h-5 w-5 accent-[#1F6B52]" required />
              {a}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Gender *</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {GENDERS.map((g) => (
            <label key={g} className={`flex min-h-[48px] cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm ${gender === g ? "border-civic-green bg-civic-green/5" : "border-stone-300"}`}>
              <input type="radio" name="gender" value={g} checked={gender === g} onChange={() => setGender(g)} className="h-5 w-5 accent-[#1F6B52]" required />
              {g}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="fname" className="label">First name (optional)</label>
        <input
          id="fname"
          className="input"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          maxLength={60}
          autoComplete="given-name"
        />
        <p className="mt-1 text-xs text-muted-stone">
          Optional. Never shown publicly. Used only where necessary to address you respectfully.
        </p>
      </div>

      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}

      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? "Saving…" : "Save and view polls"}
      </button>
    </form>
  );
}
