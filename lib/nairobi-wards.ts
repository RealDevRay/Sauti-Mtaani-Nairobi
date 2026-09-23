/**
 * Nairobi wards organized by constituency.
 * Source: IEBC gazetted Nairobi County wards (85 County Assembly Wards
 * across 17 constituencies; 47 is Kenya's county count, not the ward count).
 * Codes below are stable local slugs — NOT official IEBC numeric codes
 * (we do not invent official electoral codes).
 * Verify against IEBC gazette before any official use.
 */

export interface Ward {
  slug: string;
  name: string;
}

export interface Constituency {
  slug: string;
  name: string;
  wards: Ward[];
}

export const NAIROBI_CONSTITUENCIES: Constituency[] = [
  {
    slug: "westlands",
    name: "Westlands",
    wards: [
      { slug: "kitisuru", name: "Kitisuru" },
      { slug: "parklands-highridge", name: "Parklands / Highridge" },
      { slug: "karura", name: "Karura" },
      { slug: "kangemi", name: "Kangemi" },
      { slug: "mountain-view", name: "Mountain View" },
    ],
  },
  {
    slug: "dagoretti-north",
    name: "Dagoretti North",
    wards: [
      { slug: "kilimani", name: "Kilimani" },
      { slug: "kawangware", name: "Kawangware" },
      { slug: "gatina", name: "Gatina" },
      { slug: "kileleshwa", name: "Kileleshwa" },
      { slug: "kabiro", name: "Kabiro" },
    ],
  },
  {
    slug: "dagoretti-south",
    name: "Dagoretti South",
    wards: [
      { slug: "mutuini", name: "Mutuini" },
      { slug: "ngando", name: "Ngando" },
      { slug: "riruta", name: "Riruta" },
      { slug: "uthiru-ruthimitu", name: "Uthiru / Ruthimitu" },
      { slug: "waithaka", name: "Waithaka" },
    ],
  },
  {
    slug: "langata",
    name: "Langata",
    wards: [
      { slug: "karen", name: "Karen" },
      { slug: "nairobi-west", name: "Nairobi West" },
      { slug: "mugumoini", name: "Mugumoini" },
      { slug: "south-c", name: "South C" },
      { slug: "nyayo-highrise", name: "Nyayo Highrise" },
    ],
  },
  {
    slug: "kibra",
    name: "Kibra",
    wards: [
      { slug: "laini-saba", name: "Laini Saba" },
      { slug: "lindi", name: "Lindi" },
      { slug: "makina", name: "Makina" },
      { slug: "saragombe", name: "Saragombe" },
      { slug: "woodley-kenya-golf", name: "Woodley / Kenya Golf" },
    ],
  },
  {
    slug: "roysambu",
    name: "Roysambu",
    wards: [
      { slug: "githurai", name: "Githurai" },
      { slug: "kahawa-west", name: "Kahawa West" },
      { slug: "zimmerman", name: "Zimmerman" },
      { slug: "roysambu-ward", name: "Roysambu" },
      { slug: "kahawa", name: "Kahawa" },
    ],
  },
  {
    slug: "kasarani",
    name: "Kasarani",
    wards: [
      { slug: "clay-city", name: "Clay City" },
      { slug: "mwiki", name: "Mwiki" },
      { slug: "kasarani-ward", name: "Kasarani" },
      { slug: "njiru", name: "Njiru" },
      { slug: "ruai", name: "Ruai" },
    ],
  },
  {
    slug: "ruaraka",
    name: "Ruaraka",
    wards: [
      { slug: "baba-dogo", name: "Baba Dogo" },
      { slug: "utalii", name: "Utalii" },
      { slug: "mathare-north", name: "Mathare North" },
      { slug: "lucky-summer", name: "Lucky Summer" },
      { slug: "korogocho", name: "Korogocho" },
    ],
  },
  {
    slug: "embakasi-south",
    name: "Embakasi South",
    wards: [
      { slug: "imara-daima", name: "Imara Daima" },
      { slug: "kwa-njenga", name: "Kwa Njenga" },
      { slug: "kwa-ruben", name: "Kwa Ruben" },
      { slug: "pipeline", name: "Pipeline" },
      { slug: "kware", name: "Kware" },
    ],
  },
  {
    slug: "embakasi-north",
    name: "Embakasi North",
    wards: [
      { slug: "kariobangi-north", name: "Kariobangi North" },
      { slug: "dandora-area-1", name: "Dandora Area I" },
      { slug: "dandora-area-2", name: "Dandora Area II" },
      { slug: "dandora-area-3", name: "Dandora Area III" },
      { slug: "dandora-area-4", name: "Dandora Area IV" },
    ],
  },
  {
    slug: "embakasi-central",
    name: "Embakasi Central",
    wards: [
      { slug: "kayole-north", name: "Kayole North" },
      { slug: "kayole-central", name: "Kayole Central" },
      { slug: "kayole-south", name: "Kayole South" },
      { slug: "komarock", name: "Komarock" },
      { slug: "matopeni-spring-valley", name: "Matopeni / Spring Valley" },
    ],
  },
  {
    slug: "embakasi-east",
    name: "Embakasi East",
    wards: [
      { slug: "upper-savannah", name: "Upper Savannah" },
      { slug: "lower-savannah", name: "Lower Savannah" },
      { slug: "embakasi-ward", name: "Embakasi" },
      { slug: "utawala", name: "Utawala" },
      { slug: "mihango", name: "Mihango" },
    ],
  },
  {
    slug: "embakasi-west",
    name: "Embakasi West",
    wards: [
      { slug: "umoja-i", name: "Umoja I" },
      { slug: "umoja-ii", name: "Umoja II" },
      { slug: "mowlem", name: "Mowlem" },
      { slug: "kariobangi-south", name: "Kariobangi South" },
    ],
  },
  {
    slug: "makadara",
    name: "Makadara",
    wards: [
      { slug: "maringo-hamza", name: "Maringo / Hamza" },
      { slug: "viwandani", name: "Viwandani" },
      { slug: "harambee", name: "Harambee" },
      { slug: "makongeni", name: "Makongeni" },
    ],
  },
  {
    slug: "kamukunji",
    name: "Kamukunji",
    wards: [
      { slug: "pumwani", name: "Pumwani" },
      { slug: "eastleigh-north", name: "Eastleigh North" },
      { slug: "eastleigh-south", name: "Eastleigh South" },
      { slug: "airbase", name: "Airbase" },
      { slug: "california", name: "California" },
    ],
  },
  {
    slug: "starehe",
    name: "Starehe",
    wards: [
      { slug: "nairobi-central", name: "Nairobi Central" },
      { slug: "ngara", name: "Ngara" },
      { slug: "ziwani-kariokor", name: "Ziwani / Kariokor" },
      { slug: "makadara-starehe", name: "Makadara (Starehe)" },
      { slug: "south-b", name: "South B" },
      { slug: "landimawe", name: "Landimawe" },
    ],
  },
  {
    slug: "mathare",
    name: "Mathare",
    wards: [
      { slug: "hospital-hill", name: "Hospital Hill" },
      { slug: "mabatini", name: "Mabatini" },
      { slug: "huruma", name: "Huruma" },
      { slug: "ngei", name: "Ngei" },
      { slug: "mlango-kubwa", name: "Mlango Kubwa" },
      { slug: "kiamaiko", name: "Kiamaiko" },
    ],
  },
];

export const ALL_WARDS: { slug: string; name: string; constituency: string; constituencySlug: string }[] =
  NAIROBI_CONSTITUENCIES.flatMap((c) =>
    c.wards.map((w) => ({
      ...w,
      constituency: c.name,
      constituencySlug: c.slug,
    }))
  );

export function isValidWardSlug(slug: string): boolean {
  return ALL_WARDS.some((w) => w.slug === slug);
}

export function getWardInfo(slug: string) {
  const direct = ALL_WARDS.find((w) => w.slug === slug) ?? null;
  if (direct) return direct;
  // Aliases for slugs corrected after launch — old submissions keep resolving
  // to their ward instead of falling into "unknown" constituency buckets.
  const alias = WARD_SLUG_ALIASES[slug];
  if (!alias) return null;
  return ALL_WARDS.find((w) => w.slug === alias) ?? null;
}

/** Old slug -> current slug, for rows written before the data corrections. */
const WARD_SLUG_ALIASES: Record<string, string> = {
  "linyani-sarini": "lindi",
  vihiga: "viwandani",
  ngenombe: "ngei",
};

export const AGE_BANDS = ["18–24", "25–34", "35–44", "45–54", "55+", "Prefer not to say"] as const;
export const GENDERS = ["Female", "Male", "Prefer not to say"] as const;
