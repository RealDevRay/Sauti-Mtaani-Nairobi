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

/**
 * Three public-event photos registered. Three supplied files are held out until
 * written consent is confirmed (see DECISIONS.md #5): pumwani-visit (identifiable
 * patient + newborn in a maternity ward), esmanda-baby-shop (identifiable infants),
 * planting-trees (identifiable schoolchildren in uniform).
 */
export const PROGRAMME_PHOTOS: ProgrammePhoto[] = [
  {
    src: "/programmes/kenya-paddle-team.webp",
    width: 1200,
    height: 800,
    alt: {
      en: "Group photo with paddling athletes in helmets and numbered bibs at an outdoor event",
      sw: "Picha ya pamoja na wanamichezo wa makasia waliovaa helmeti na nambari katika tukio la nje",
    },
    caption: {
      en: "Supporting youth paddling teams at an outdoor sporting event",
      sw: "Kusaidia timu za vijana za makasia katika tukio la michezo la nje",
    },
    programme: "youth",
  },
  {
    src: "/programmes/volleyball-team.webp",
    width: 1200,
    height: 800,
    alt: {
      en: "Women's national volleyball team lined up with medals at the African Nations Championship",
      sw: "Timu ya taifa ya voliboli ya wanawake ikiwa na medali katika mashindano ya Afrika",
    },
    caption: {
      en: "Celebrating the women's national volleyball team at the African Nations Championship",
      sw: "Kusherehekea timu ya taifa ya voliboli ya wanawake katika mashindano ya Afrika",
    },
    programme: "youth",
  },
  {
    src: "/programmes/fashion-show-nita.webp",
    width: 1200,
    height: 800,
    alt: {
      en: "Designers walking a runway before an audience at a NITA fashion show",
      sw: "Wabunifu wakitembea jukwaani mbele ya hadhira katika maonyesho ya NITA",
    },
    caption: {
      en: "Trainee designers showcase their work at a NITA fashion show",
      sw: "Wanafunzi wabunifu wanaonyesha kazi zao katika maonyesho ya NITA",
    },
    programme: "youth",
  },
];
