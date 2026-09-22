/**
 * Programme photo manifest. Content lives here (not in the component) so staff
 * add photos in one place and captions stay bilingual, consistent with
 * lib/consent.ts. See DECISIONS.md #5 and ui-modernization-plan.md §4 for the
 * consent/safeguarding rules that gate every entry.
 */
export interface ProgrammePhoto {
  /** Path under /public/programmes/. Pre-optimized, not raw camera output. */
  src: string;
  width: number;
  height: number;
  /** Describes the programme activity — not "Hon. Passaris smiling". */
  alt: { en: string; sw: string };
  caption: { en: string; sw: string };
  /** Ties the photo to a real NGAAF programme — see poll-content-review.md §2. */
  programme?: "education" | "wee" | "ineet" | "pwd" | "gbv" | "water" | "youth";
  /** ISO yyyy-mm. Rendered as "March 2026", never a precise date. */
  date?: string;
}

/** Empty until authorized, pre-optimized assets are supplied — the slideshow renders nothing. */
export const PROGRAMME_PHOTOS: ProgrammePhoto[] = [];
