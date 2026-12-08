import { womenRepByCountyCode, womenRepEntries } from "./women-reps-directory";

const CODES = new Set(womenRepEntries().map((e) => e.code));

export function isValidCountyCode(code: string): boolean {
  return CODES.has(code);
}

export function representativeIdForCounty(code: string): string | null {
  return womenRepByCountyCode(code)?.repId ?? null;
}

export function assertFortySevenCounties(): void {
  if (womenRepEntries().length !== 47) {
    throw new Error(`Expected 47 counties, found ${womenRepEntries().length}`);
  }
  const codes = womenRepEntries().map((e) => e.code);
  if (new Set(codes).size !== 47) {
    throw new Error("Duplicate county codes in directory");
  }
}