"use client";

/** <select> fed by listPolls(), passed down from the server page — no client fetching. */
export function PollPicker({
  polls,
  value,
  onChange,
  id,
  label = "Poll",
}: {
  polls: { id: string; title: string; status: string }[];
  value: string;
  onChange: (id: string) => void;
  id: string;
  label?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)} required>
        {polls.length === 0 ? <option value="">No polls available</option> : null}
        {polls.map((p) => (
          <option key={p.id} value={p.id}>
            {p.title} ({p.status})
          </option>
        ))}
      </select>
      {value ? <p className="mt-1 font-mono text-xs text-muted-stone">{value}</p> : null}
    </div>
  );
}
