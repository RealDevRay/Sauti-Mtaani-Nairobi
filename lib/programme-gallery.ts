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

/** Six authorized photos registered; written consent confirmed for all identifiable subjects (DECISIONS.md #5). */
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
  {
    src: "/programmes/pumwani-visit.webp",
    width: 1200,
    height: 800,
    alt: {
      en: "Maternity ward visit with mama-pack supplies for new mothers",
      sw: "Ziara ya wodi ya wazazi na vifaa vya mama kwa akina mama wajawazito",
    },
    caption: {
      en: "Maternity visit and mama-pack distribution at Pumwani",
      sw: "Ziara ya wodi ya wazazi na ugawaji wa vifaa vya mama huko Pumwani",
    },
  },
  {
    src: "/programmes/esmanda-baby-shop.webp",
    width: 1200,
    height: 800,
    alt: {
      en: "Crowd gathered for the opening of a women-run baby shop",
      sw: "Umati uliohudhuria uzinduzi wa duka la watoto linaloendeshwa na wanawake",
    },
    caption: {
      en: "Opening of a women-run baby shop",
      sw: "Uzinduzi wa duka la watoto linaloendeshwa na wanawake",
    },
    programme: "wee",
  },
  {
    src: "/programmes/planting-trees.webp",
    width: 1200,
    height: 800,
    alt: {
      en: "Tree planting with schoolgirls and officers at a school",
      sw: "Upandaji miti na wanafunzi wa kike na maafisa shuleni",
    },
    caption: {
      en: "Tree planting with schoolgirls",
      sw: "Upandaji miti na wanafunzi wa kike",
    },
  },
];
