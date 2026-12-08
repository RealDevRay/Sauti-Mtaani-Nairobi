/** Standard label for rankings, directory, and poll UI: `047 · Nairobi`. */
export function formatCountyWithCode(code: string | undefined, countyName: string): string {
  const trimmed = code?.trim();
  if (trimmed && /^\d{3}$/.test(trimmed)) {
    return `${trimmed} · ${countyName}`;
  }
  return countyName;
}