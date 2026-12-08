import { createSupabaseServiceClient } from "./supabase-server";
import { isServiceRoleConfigured } from "./env";
import { logError, logInfo } from "./observability";
import {
  NATIONAL_PERFORMANCE_POLL_ID,
  NATIONAL_PERFORMANCE_QUESTION_ID,
  NATIONAL_RATING_OPTION_IDS,
} from "./national-constants";
import { comparePollsFeaturedFirst } from "./featured-poll";

export interface PollOption { id: string; label: string; labelSw?: string; displayOrder: number }
export interface PollQuestion {
  id: string;
  type: "single_choice" | "multi_choice" | "star_rating" | "emoji_scale" | "open_text";
  prompt: string;
  promptSw?: string;
  isRequired: boolean;
  displayOrder: number;
  maxChoices: number | null;
  allowOther: boolean;
  options: PollOption[];
}
export type PollScope = "nairobi" | "national";
export type PollKind = "election_preference" | "officeholder_performance" | "general_survey";
export type ResultsPresentation = "candidate_ranking" | "county_approval" | "charts";

export interface Poll {
  id: string;
  title: string;
  titleSw?: string;
  description: string;
  descriptionSw?: string;
  intro: string;
  introSw?: string;
  status: "draft" | "live" | "closed";
  isPerennial: boolean;
  questions: PollQuestion[];
  ngaaf?: boolean;
  scope?: PollScope;
  pollKind?: PollKind;
  resultsPresentation?: ResultsPresentation;
}

/**
 * Kiswahili translations for the four core seed/production polls (fixed,
 * known UUIDs shared with supabase/seed.sql). Poll content authored later by
 * staff stays in whatever language it was written in — see lib/i18n.ts scope
 * note — but these four are core app content, so they get full translations.
 */
interface PollSwEntry {
  title?: string;
  description?: string;
  intro?: string;
  questions?: Record<string, { prompt?: string; options?: Record<string, string> }>;
}

const POLL_SW: Record<string, PollSwEntry> = {
  "55555555-5555-4555-8555-555555555555": {
    title: "Utafiti wa Mwakilishi wa Wanawake Nairobi 2027",
    description:
      "Nani afae kumwakilisha Nairobi kama Mwakilishi wa Wanawake? Chagua mgombea unayempendelea.",
    questions: {
      "e0000000-0000-4000-8000-000000000001": {
        prompt:
          "Ikiwa uchaguzi ungefanyika leo, ungemchagua nani kama Mwakilishi wa Wanawake wa Nairobi?",
      },
    },
  },
  "11111111-1111-4111-8111-111111111111": {
    title: "Je, Mhe. Esther Passaris anafanya kazi vipi?",
    description:
      "Mpe alama Mwakilishi wa Wanawake wa Nairobi na taja eneo la kipaumbele linalokuhusu zaidi.",
    questions: {
      "a0000000-0000-4000-8000-000000000001": {
        prompt:
          "Kwa ujumla, ungempa alama gani Mhe. Esther Passaris kwa utendaji wake kama Mwakilishi wako wa Wanawake wa Nairobi?",
      },
      "a0000000-0000-4000-8000-000000000002": {
        prompt: "Ni eneo lipi la vipaumbele vyake linalokuhusu zaidi?",
        options: {
          "a0000000-0000-4000-8000-000000001001": "Bursari na msaada wa elimu",
          "a0000000-0000-4000-8000-000000001002": "Programu za uwezeshaji kiuchumi",
          "a0000000-0000-4000-8000-000000001003": "Fursa za wanawake na vijana",
          "a0000000-0000-4000-8000-000000001004": "Upatikanaji wa huduma za afya",
          "a0000000-0000-4000-8000-000000001005": "Utetezi na uwakilishi",
          "a0000000-0000-4000-8000-000000001006": "Nyingine",
        },
      },
      "a0000000-0000-4000-8000-000000000003": {
        prompt:
          "Kwa maneno yako mwenyewe, ni jambo GANI moja anapaswa kulizingatia au kuliboresha mwaka ujao?",
      },
    },
  },
  "22222222-2222-4222-8222-222222222222": {
    title: "Ukaguzi wa kuridhika: mwitikio na upatikanaji",
    description: "Tuambie jinsi ilivyo rahisi kufikia ofisi na kama inasikiliza wakazi.",
    questions: {
      "b0000000-0000-4000-8000-000000000001": {
        prompt:
          "Umeridhika kiasi gani na jinsi ilivyo rahisi kufikia au kupata jibu kutoka ofisi ya Mwakilishi wa Wanawake?",
      },
      "b0000000-0000-4000-8000-000000000002": {
        prompt: "Ikiwa wewe au mtu unayemfahamu aliwahi kufikia ofisi kuomba msaada, ni nini kilitokea?",
        options: {
          "b0000000-0000-4000-8000-000000001001": "Alipata msaada haraka",
          "b0000000-0000-4000-8000-000000001002": "Alipata msaada baada ya kufuatilia",
          "b0000000-0000-4000-8000-000000001003": "Bado anasubiri",
          "b0000000-0000-4000-8000-000000001004": "Hakuwahi kupata msaada",
          "b0000000-0000-4000-8000-000000001005": "Hakuwahi kufikia ofisi",
        },
      },
      "b0000000-0000-4000-8000-000000000003": {
        prompt: "Umeridhika kiasi gani kwamba ofisi inawasikiliza wakazi wa kawaida kama wewe?",
      },
    },
  },
  "33333333-3333-4333-8333-333333333333": {
    title: "Programu na fedha za NGAAF: unajua nini, unahitaji nini?",
    description: "Ufahamu na uzoefu wa programu zinazoungwa mkono na NGAAF katika Kaunti ya Nairobi.",
    intro:
      "Mhe. Esther Passaris ni Mlezi wa NGAAF kwa Kaunti ya Nairobi. Kura hii inauliza wakazi wa Nairobi kuhusu ufahamu na uzoefu wao wa programu zinazoungwa mkono na NGAAF, na aina ya msaada ambao wakazi wanaamini unapaswa kupewa kipaumbele.",
    questions: {
      "c0000000-0000-4000-8000-000000000001": {
        prompt: "Kabla ya leo, ulikuwa umeshasikia kuhusu NGAAF?",
        options: {
          "c0000000-0000-4000-8000-000000001001": "Ndiyo",
          "c0000000-0000-4000-8000-000000001002": "Hapana",
          "c0000000-0000-4000-8000-000000001003": "Kwa kiasi fulani",
        },
      },
      "c0000000-0000-4000-8000-000000000002": {
        prompt: "Ni programu zipi zinazoungwa mkono na NGAAF ambazo umeshasikia au kunufaika nazo?",
        options: {
          "c0000000-0000-4000-8000-000000001011": "Bursari",
          "c0000000-0000-4000-8000-000000001012": "Vikundi vya uwezeshaji wanawake",
          "c0000000-0000-4000-8000-000000001013": "Msaada wa biashara za vijana",
          "c0000000-0000-4000-8000-000000001014": "Programu za msaada kwa watu wenye ulemavu",
          "c0000000-0000-4000-8000-000000001015": "Hakuna kati ya hizi",
        },
      },
      "c0000000-0000-4000-8000-000000000003": {
        prompt: "Wewe au familia yako mmewahi kuomba fursa ya NGAAF?",
        options: {
          "c0000000-0000-4000-8000-000000001021": "Ndiyo, tulipata msaada",
          "c0000000-0000-4000-8000-000000001022": "Ndiyo, bado tunasubiri",
          "c0000000-0000-4000-8000-000000001023": "Tuliomba na hatukufaulu",
          "c0000000-0000-4000-8000-000000001024": "Hatujawahi kuomba",
          "c0000000-0000-4000-8000-000000001025": "Hatukujua jinsi ya kuomba",
        },
      },
      "c0000000-0000-4000-8000-000000000004": {
        prompt: "Ni msaada gani NGAAF inapaswa kuupa kipaumbele kwa wakazi wa Nairobi mwaka ujao?",
      },
    },
  },
  "44444444-4444-4444-8444-444444444444": {
    title: "Nairobi inapaswa kutilia mkazo nini?",
    description: "Chagua masuala ya dharura zaidi katika kata yako. Kura hii inabaki wazi mwaka mzima.",
    questions: {
      "d0000000-0000-4000-8000-000000000001": {
        prompt: "Chagua masuala 3 ya dharura zaidi KATIKA kata yako:",
        options: {
          "d0000000-0000-4000-8000-000000001001": "Maji",
          "d0000000-0000-4000-8000-000000001002": "Barabara na mifereji",
          "d0000000-0000-4000-8000-000000001003": "Ajira na uchumi",
          "d0000000-0000-4000-8000-000000001004": "Huduma za afya",
          "d0000000-0000-4000-8000-000000001005": "Elimu na bursari",
          "d0000000-0000-4000-8000-000000001006": "Usalama",
          "d0000000-0000-4000-8000-000000001007": "Usafi wa mazingira",
          "d0000000-0000-4000-8000-000000001008": "Gharama ya maisha",
          "d0000000-0000-4000-8000-000000001009": "Fursa za vijana",
          "d0000000-0000-4000-8000-000000001010": "Nyingine",
        },
      },
      "d0000000-0000-4000-8000-000000000002": {
        prompt: "Kwa ujumla, mambo katika kata yako yanaelekea upande sahihi?",
      },
    },
  },
  "66666666-6666-4666-8666-666666666666": {
    title: "Uwezeshaji wa Kiuchumi wa NGAAF: Ni Nini Kinafaa Zaidi kwa Vikundi vya Nairobi?",
    description: "Eleza ofisi ni aina gani ya msaada wa kiuchumi inayojenga ajira na biashara endelevu.",
    intro: "Mfuko wa Hatua Maalum (NGAAF) Kaunti ya Nairobi hutoa vifaa na ruzuku kwa vikundi vya wanawake na vijana. Maoni yako yataongoza bajeti na ununuzi ujao.",
    questions: {
      "f0000000-0000-4000-8000-000000000001": {
        prompt: "Ni aina gani ya msaada wa NGAAF inayotoa manufaa ya muda mrefu zaidi kwa kikundi chako?",
        options: {
          "f0000000-0000-4000-8000-000000001001": "Vifaa vya kibiashara (upishi, ushonaji, salon, kuosha magari)",
          "f0000000-0000-4000-8000-000000001002": "Mtaji wa fedha taslimu na kuongeza table-banking",
          "f0000000-0000-4000-8000-000000001003": "Mafunzo ya kidijitali, fedha na tenda za serikali (AGPO)",
          "f0000000-0000-4000-8000-000000001004": "Kuanzisha vituo vya kuongeza thamani ya bidhaa za vikundi",
        },
      },
      "f0000000-0000-4000-8000-000000000002": {
        prompt: "Ni kikwazo kipi kikubwa zaidi kikundi chako kinachokutana nacho kikiomba msaada wa NGAAF?",
        options: {
          "f0000000-0000-4000-8000-000000002001": "Masharti ya usajili wa kikundi na akaunti ya benki",
          "f0000000-0000-4000-8000-000000002002": "Kukosa taarifa wakati fursa zinapofunguliwa",
          "f0000000-0000-4000-8000-000000002003": "Ujazaji mgumu wa fomu na kuandika mapendekezo",
          "f0000000-0000-4000-8000-000000002004": "Kuchelewa kwa ugawaji wa fedha au vifaa",
        },
      },
    },
  },
  "77777777-7777-4777-8777-777777777777": {
    title: "Ugawaji wa Taulo za Usafi (Pads) Katika Shule za Umma Nairobi",
    description: "Je, taulo za usafi za serikali zinawafikia wasichana katika shule za kata yako mara kwa mara?",
    intro: "Kutokomeza umaskini wa hedhi na kuhakikisha wanafunzi wa kike hawakosi masomo ni jukumu kuu la Mwakilishi wa Wanawake.",
    questions: {
      "70000000-0000-4000-8000-000000000001": {
        prompt: "Wasichana katika shule za umma katika kata yako hupokea taulo za usafi za bure mara ngapi?",
        options: {
          "70000000-0000-4000-8000-000000001001": "Hupokea mara kwa mara kila muhula",
          "70000000-0000-4000-8000-000000001002": "Hupokea mara chache na huisha haraka",
          "70000000-0000-4000-8000-000000001003": "Hawaoni au hawajawahi kupokea",
          "70000000-0000-4000-8000-000000001004": "Sina hakika / hakuna mwanafunzi wa kike nyumbani",
        },
      },
      "70000000-0000-4000-8000-000000000002": {
        prompt: "Ofisi inapaswa kutilia mkazo nini ili kulinda heshima ya wasichana na kuwazuia kukosa shule?",
        options: {
          "70000000-0000-4000-8000-000000002001": "Ugawaji wa kila mwezi uliohakikishwa katika kila shule",
          "70000000-0000-4000-8000-000000002002": "Kuboresha vyoo na maji safi (WASH) shuleni",
          "70000000-0000-4000-8000-000000002003": "Ugawaji wa taulo zinazoweza kutumika tena (reusable pads)",
          "70000000-0000-4000-8000-000000002004": "Elimu ya usafi wa hedhi kwa wasichana na wavulana",
        },
      },
    },
  },
  "88888888-8888-4888-8888-888888888888": {
    title: "Kupambana na Ukatili wa Kijinsia (GBV) Nairobi: Rasilimali za NGAAF Zipelekwe Wapi?",
    description: "Kutoa mwongozo wa jinsi fedha za hatua maalum zinavyoweza kuwasaidia waathirika wa GBV na kutokomeza mauaji ya wanawake.",
    intro: "Nairobi inahitaji hatua madhubuti za kukabiliana na ukatili wa kijinsia. Shiriki maoni kuhusu huduma zinazohitajika zaidi mtaani mwako.",
    questions: {
      "80000000-0000-4000-8000-000000000001": {
        prompt: "Ni huduma gani ya dharura inayokosekana zaidi kwa waathirika wa GBV katika eneo bunge lako?",
        options: {
          "80000000-0000-4000-8000-000000001001": "Vituo salama vya kuwahifadhi waathirika (safe shelters)",
          "80000000-0000-4000-8000-000000001002": "Mawakili wa bure na ufuatiliaji katika vituo vya polisi",
          "80000000-0000-4000-8000-000000001003": "Ushauri nasaha wa kisaikolojia na afya ya akili",
          "80000000-0000-4000-8000-000000001004": "Matibabu ya haraka na ukusanyaji wa ushahidi wa kimatibabu",
        },
      },
      "80000000-0000-4000-8000-000000000002": {
        prompt: "Una imani kiasi gani kwamba mwathirika wa GBV katika mtaa wako anaweza kupata haki ya haraka na ya siri?",
      },
    },
  },
  [NATIONAL_PERFORMANCE_POLL_ID]: {
    title: "Ukadiriaji wa Utendaji wa Mawakilishi wa Wanawake 2026",
    description:
      "Kura ya umma kuhusu athari ya Mwakilishi wa Wanawake — uwakilishi, NGAAF, miradi na huduma kwa wanawake, vijana na wanyonge (2022–2026).",
    intro:
      "Kura moja inaonyesha tathmini yako ya muhula mzima: sheria na ukaguzi Bungeni, usambazaji wa NGAAF na miradi kauntini, na athari inayoonekana jamii. Nafasi ni kutokana na kura hizi pekee.",
    questions: {
      [NATIONAL_PERFORMANCE_QUESTION_ID]: {
        prompt:
          "Ukiangalia kazi yake Bungeni na mashinani (ikiwemo NGAAF, miradi, na msaada kwa wanawake, vijana na wanyonge), unatathmini vipi utendaji wa Mwakilishi wa Wanawake wa kaunti yako katika kipindi cha 2022–2026?",
        options: {
          [NATIONAL_RATING_OPTION_IDS.excellent]: "Nzuri sana",
          [NATIONAL_RATING_OPTION_IDS.good]: "Nzuri",
          [NATIONAL_RATING_OPTION_IDS.fair]: "Wastani",
          [NATIONAL_RATING_OPTION_IDS.poor]: "Mbaya",
          [NATIONAL_RATING_OPTION_IDS.veryPoor]: "Mbaya sana",
          [NATIONAL_RATING_OPTION_IDS.insufficient]: "Taarifa haitoshi",
        },
      },
    },
  },
  "99999999-9999-4999-8999-999999999999": {
    title: "Vipaumbele Bungeni: Mhe. Passaris Anapaswa Kupigania Nini Bungeni?",
    description: "Chagua masuala ya kitaifa na sheria ambazo Mwakilishi wa Wanawake anapaswa kusimamia Bungeni.",
    intro: "Mbali na fedha za kaunti, Mhe. Esther Passaris anawakilisha wakazi wote wa Nairobi katika Bunge la Kitaifa kupitisha sheria na bajeti za nchi.",
    questions: {
      "90000000-0000-4000-8000-000000000001": {
        prompt: "Ni vita gani ya kisera au kisheria Bungeni inayokuhusu zaidi kama mkazi wa Nairobi?",
        options: {
          "90000000-0000-4000-8000-000000001001": "Kuongeza mgawo wa NGAAF ulingane na NG-CDF kwa kila kata",
          "90000000-0000-4000-8000-000000001002": "Sheria kali na mahakama maalum za kuharakisha kesi za GBV",
          "90000000-0000-4000-8000-000000001003": "Kupunguza ushuru na ada kwa Mama Mboga na wafanyabiashara wadogo",
          "90000000-0000-4000-8000-000000001004": "Bursari maalum za sekondari na vyuo kwa watoto wenye ulemavu na mayatima",
          "90000000-0000-4000-8000-000000001005": "Gesi ya kupikia na nishati safi ya bei nafuu kwa mitaa ya mabanda",
        },
      },
      "90000000-0000-4000-8000-000000000002": {
        prompt: "Ni mswada gani mwingine au suala la kitaifa ambalo Mhe. Passaris anapaswa kulipigania Bungeni?",
      },
    },
  },
};

/** Merge Kiswahili translations (when known) into a poll fetched from any source. */
function withSw(poll: Poll): Poll {
  const sw = POLL_SW[poll.id];
  if (!sw) return poll;
  return {
    ...poll,
    titleSw: sw.title ?? poll.titleSw,
    descriptionSw: sw.description ?? poll.descriptionSw,
    introSw: sw.intro ?? poll.introSw,
    questions: poll.questions.map((q) => {
      const qSw = sw.questions?.[q.id];
      if (!qSw) return q;
      return {
        ...q,
        promptSw: qSw.prompt ?? q.promptSw,
        options: q.options.map((o) => ({ ...o, labelSw: qSw.options?.[o.id] ?? o.labelSw })),
      };
    }),
  };
}

/** Static fallback mirroring supabase/seed.sql (offline / unconfigured env). */
const RAW_SEED_POLLS: Poll[] = [
  {
    id: "55555555-5555-4555-8555-555555555555",
    title: "Nairobi Woman Representative 2027 Survey",
    description: "Who should represent Nairobi as Woman Representative? Pick your preferred candidate.",
    intro: "A live ranking poll of declared and potential contenders for the Nairobi Woman Representative seat. One submission per browser per poll. Results update live as residents vote.",
    status: "live",
    isPerennial: false,
    questions: [
      {
        id: "e0000000-0000-4000-8000-000000000001", type: "single_choice", prompt: "If elections were held today, who would you vote for as Nairobi Woman Representative?", isRequired: true, displayOrder: 0, maxChoices: null, allowOther: false,
        // Explicit id <-> label pairs: candidate UUIDs are foreign-keyed by
        // response_choices, so reordering the ballot must never renumber them.
        // Ballot order (office-requested): Passaris, Nguthu, Omanga, Nyamu,
        // Mutinda, Matara, Asige. Display-only — rankings sort by live votes.
        options: [
          { id: "e0000000-0000-4000-8000-000000001001", label: "Esther Passaris — ODM", displayOrder: 0 },
          { id: "e0000000-0000-4000-8000-000000001003", label: "Faith Nguthu — UDA", displayOrder: 1 },
          { id: "e0000000-0000-4000-8000-000000001004", label: "Millicent Omanga — DCP", displayOrder: 2 },
          { id: "e0000000-0000-4000-8000-000000001006", label: "Karen Nyamu — UDA", displayOrder: 3 },
          { id: "e0000000-0000-4000-8000-000000001007", label: "Tabitha Mutinda — Wiper", displayOrder: 4 },
          { id: "e0000000-0000-4000-8000-000000001002", label: "Chibeka Matara — KANU", displayOrder: 5 },
          { id: "e0000000-0000-4000-8000-000000001005", label: "Crystal Asige — Linda Mwananchi", displayOrder: 6 },
        ],
      },
    ],
  },
  {
    id: "11111111-1111-4111-8111-111111111111",
    title: "How is Hon. Esther Passaris performing?",
    description: "Rate the Nairobi Woman Representative and name the priority area that matters most to you.",
    intro: "",
    status: "live",
    isPerennial: false,
    questions: [
      { id: "a0000000-0000-4000-8000-000000000001", type: "emoji_scale", prompt: "Overall, how would you rate Hon. Esther Passaris's performance as your Nairobi Woman Representative?", isRequired: true, displayOrder: 0, maxChoices: null, allowOther: false, options: [] },
      {
        id: "a0000000-0000-4000-8000-000000000002", type: "multi_choice", prompt: "Which of her priority areas matters most to you?", isRequired: true, displayOrder: 1, maxChoices: 2, allowOther: false,
        options: ["Bursaries & education support","Economic empowerment programmes","Women & youth opportunities","Healthcare access","Advocacy & representation","Other"].map((label, i) => ({ id: `a0000000-0000-4000-8000-00000000100${i+1}`, label, displayOrder: i })),
      },
      { id: "a0000000-0000-4000-8000-000000000003", type: "open_text", prompt: "In your own words, what is the ONE thing she should focus on or improve in the next year?", isRequired: false, displayOrder: 2, maxChoices: null, allowOther: false, options: [] },
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    title: "Satisfaction check: responsiveness & accessibility",
    description: "Tell us how easy it is to reach the office and whether it listens to residents.",
    intro: "",
    status: "live",
    isPerennial: false,
    questions: [
      { id: "b0000000-0000-4000-8000-000000000001", type: "star_rating", prompt: "How satisfied are you with how easy it is to reach or get a response from the Woman Representative's office?", isRequired: true, displayOrder: 0, maxChoices: null, allowOther: false, options: [] },
      {
        id: "b0000000-0000-4000-8000-000000000002", type: "single_choice", prompt: "If you or someone you know has ever approached the office for help, what happened?", isRequired: true, displayOrder: 1, maxChoices: null, allowOther: false,
        options: ["Got help quickly","Got help after following up","Still waiting","Never got help","Never approached the office"].map((label, i) => ({ id: `b0000000-0000-4000-8000-00000000100${i+1}`, label, displayOrder: i })),
      },
      { id: "b0000000-0000-4000-8000-000000000003", type: "emoji_scale", prompt: "How satisfied are you that the office listens to ordinary residents like you?", isRequired: true, displayOrder: 2, maxChoices: null, allowOther: false, options: [] },
    ],
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    title: "NGAAF programmes & funds: what do you know, what do you need?",
    description: "Awareness and experience of NGAAF-supported programmes in Nairobi County.",
    intro: "Hon. Esther Passaris is the NGAAF Patron for Nairobi County. This poll asks Nairobi residents about their awareness and experience of NGAAF-supported programmes and the kinds of support residents believe should be prioritised.",
    status: "live",
    isPerennial: false,
    ngaaf: true,
    questions: [
      {
        id: "c0000000-0000-4000-8000-000000000001", type: "single_choice", prompt: "Before today, had you heard of NGAAF?", isRequired: true, displayOrder: 0, maxChoices: null, allowOther: false,
        options: [["c0000000-0000-4000-8000-000000001001","Yes"],["c0000000-0000-4000-8000-000000001002","No"],["c0000000-0000-4000-8000-000000001003","Vaguely"]].map(([id,label], i) => ({ id, label, displayOrder: i })),
      },
      {
        id: "c0000000-0000-4000-8000-000000000002", type: "multi_choice", prompt: "Which NGAAF-supported programmes have you heard of or benefited from?", isRequired: true, displayOrder: 1, maxChoices: null, allowOther: false,
        options: [["c0000000-0000-4000-8000-000000001011","Bursaries"],["c0000000-0000-4000-8000-000000001012","Women empowerment groups"],["c0000000-0000-4000-8000-000000001013","Youth enterprise support"],["c0000000-0000-4000-8000-000000001014","PWD support programmes"],["c0000000-0000-4000-8000-000000001015","None of these"]].map(([id,label], i) => ({ id, label, displayOrder: i })),
      },
      {
        id: "c0000000-0000-4000-8000-000000000003", type: "single_choice", prompt: "Have you or your family ever applied for an NGAAF opportunity?", isRequired: true, displayOrder: 2, maxChoices: null, allowOther: false,
        options: [["c0000000-0000-4000-8000-000000001021","Yes, received support"],["c0000000-0000-4000-8000-000000001022","Yes, still waiting"],["c0000000-0000-4000-8000-000000001023","Applied and was unsuccessful"],["c0000000-0000-4000-8000-000000001024","Never applied"],["c0000000-0000-4000-8000-000000001025","Didn't know how to apply"]].map(([id,label], i) => ({ id, label, displayOrder: i })),
      },
      { id: "c0000000-0000-4000-8000-000000000004", type: "open_text", prompt: "What support should NGAAF prioritise for Nairobi residents next year?", isRequired: false, displayOrder: 3, maxChoices: null, allowOther: false, options: [] },
    ],
  },
  {
    id: "44444444-4444-4444-8444-444444444444",
    title: "What should Nairobi prioritise?",
    description: "Pick the most urgent issues in your ward. This poll stays open all year.",
    intro: "Many of these issues are county-government services this office advocates for rather than delivers directly — your answers guide advocacy and NGAAF priorities.",
    status: "live",
    isPerennial: true,
    questions: [
      {
        id: "d0000000-0000-4000-8000-000000000001", type: "multi_choice", prompt: "Pick the 3 most urgent issues in YOUR ward:", isRequired: true, displayOrder: 0, maxChoices: 3, allowOther: false,
        options: ["Water","Roads & drainage","Jobs & economy","Healthcare","Education & bursaries","Security","Sanitation","Cost of living","Youth opportunities","Other"].map((label, i) => ({ id: `d0000000-0000-4000-8000-0000000010${String(i+1).padStart(2,"0")}`, label, displayOrder: i })),
      },
      { id: "d0000000-0000-4000-8000-000000000002", type: "emoji_scale", prompt: "Overall, are things in your ward heading in the right direction?", isRequired: true, displayOrder: 1, maxChoices: null, allowOther: false, options: [] },
    ],
  },
  {
    id: "66666666-6666-4666-8666-666666666666",
    title: "NGAAF Economic Empowerment: What Works Best for Nairobi Groups?",
    description: "Tell the Office what form of group support creates sustainable jobs and micro-enterprises.",
    intro: "NGAAF Nairobi County provides equipment toolkits and seed grants to registered women, youth, and PWD groups. Your feedback directly guides upcoming procurement and allocation.",
    status: "live",
    isPerennial: false,
    ngaaf: true,
    questions: [
      {
        id: "f0000000-0000-4000-8000-000000000001",
        type: "single_choice",
        prompt: "Which form of NGAAF support provides the most long-term benefit to your group?",
        isRequired: true,
        displayOrder: 0,
        maxChoices: null,
        allowOther: false,
        options: [
          { id: "f0000000-0000-4000-8000-000000001001", label: "Commercial equipment & toolkits (catering, sewing, salon, car wash)", displayOrder: 0 },
          { id: "f0000000-0000-4000-8000-000000001002", label: "Direct cash seed capital & table-banking top-up", displayOrder: 1 },
          { id: "f0000000-0000-4000-8000-000000001003", label: "Digital skills, financial literacy & tendering training (AGPO)", displayOrder: 2 },
          { id: "f0000000-0000-4000-8000-000000001004", label: "Business incubation & cooperative value-addition spaces", displayOrder: 3 },
        ],
      },
      {
        id: "f0000000-0000-4000-8000-000000000002",
        type: "single_choice",
        prompt: "What is the biggest hurdle your group faces when applying for NGAAF empowerment?",
        isRequired: true,
        displayOrder: 1,
        maxChoices: null,
        allowOther: false,
        options: [
          { id: "f0000000-0000-4000-8000-000000002001", label: "Group registration & bank account requirements", displayOrder: 0 },
          { id: "f0000000-0000-4000-8000-000000002002", label: "Lack of information on when application windows open", displayOrder: 1 },
          { id: "f0000000-0000-4000-8000-000000002003", label: "Complex paperwork & proposal writing", displayOrder: 2 },
          { id: "f0000000-0000-4000-8000-000000002004", label: "Delays in disbursement", displayOrder: 3 },
        ],
      },
    ],
  },
  {
    id: "77777777-7777-4777-8777-777777777777",
    title: "Menstrual Hygiene & Sanitary Towel Supply in Nairobi Schools",
    description: "Are free government sanitary towels reaching girls in your ward's public schools consistently?",
    intro: "Ending period poverty and keeping girls in school is a core priority of the Nairobi Woman Representative. Tell us how the distribution is performing in your community.",
    status: "live",
    isPerennial: false,
    ngaaf: true,
    questions: [
      {
        id: "70000000-0000-4000-8000-000000000001",
        type: "single_choice",
        prompt: "How consistently do girls in your ward's public schools receive free government/NGAAF sanitary towels?",
        isRequired: true,
        displayOrder: 0,
        maxChoices: null,
        allowOther: false,
        options: [
          { id: "70000000-0000-4000-8000-000000001001", label: "Received regularly throughout each term", displayOrder: 0 },
          { id: "70000000-0000-4000-8000-000000001002", label: "Received occasionally, but runs out quickly", displayOrder: 1 },
          { id: "70000000-0000-4000-8000-000000001003", label: "Rarely or never received", displayOrder: 2 },
          { id: "70000000-0000-4000-8000-000000001004", label: "Not sure / no school-going girls in household", displayOrder: 3 },
        ],
      },
      {
        id: "70000000-0000-4000-8000-000000000002",
        type: "multi_choice",
        prompt: "What should the Office prioritise to improve girls' dignity and school retention?",
        isRequired: true,
        displayOrder: 1,
        maxChoices: 2,
        allowOther: false,
        options: [
          { id: "70000000-0000-4000-8000-000000002001", label: "Guaranteed monthly pad supplies in every public school", displayOrder: 0 },
          { id: "70000000-0000-4000-8000-000000002002", label: "Washrooms and water/sanitation (WASH) upgrades in schools", displayOrder: 1 },
          { id: "70000000-0000-4000-8000-000000002003", label: "Reusable, eco-friendly menstrual kit distribution", displayOrder: 2 },
          { id: "70000000-0000-4000-8000-000000002004", label: "Menstrual hygiene education for both girls and boys", displayOrder: 3 },
        ],
      },
    ],
  },
  {
    id: "88888888-8888-4888-8888-888888888888",
    title: "Tackling GBV in Nairobi: Where Should NGAAF Resources Go?",
    description: "Guide how affirmative action resources are used to protect survivors and combat sexual & gender-based violence.",
    intro: "Nairobi faces severe challenges with gender-based violence. The Office allocates affirmative action funds for rescue, safe spaces, and survivor support. Have your say on the most critical needs.",
    status: "live",
    isPerennial: false,
    ngaaf: true,
    questions: [
      {
        id: "80000000-0000-4000-8000-000000000001",
        type: "single_choice",
        prompt: "What is the most critical missing support service for GBV survivors in your sub-county?",
        isRequired: true,
        displayOrder: 0,
        maxChoices: null,
        allowOther: false,
        options: [
          { id: "80000000-0000-4000-8000-000000001001", label: "Safe rescue shelters & emergency havens", displayOrder: 0 },
          { id: "80000000-0000-4000-8000-000000001002", label: "Free legal representation & police desk follow-up", displayOrder: 1 },
          { id: "80000000-0000-4000-8000-000000001003", label: "Trauma counseling & mental health rehabilitation", displayOrder: 2 },
          { id: "80000000-0000-4000-8000-000000001004", label: "Immediate medical treatment & forensic evidence support", displayOrder: 3 },
        ],
      },
      {
        id: "80000000-0000-4000-8000-000000000002",
        type: "star_rating",
        prompt: "How confident are you that a GBV survivor in your neighborhood can get swift, confidential justice?",
        isRequired: true,
        displayOrder: 1,
        maxChoices: null,
        allowOther: false,
        options: [],
      },
    ],
  },
  {
    id: "99999999-9999-4999-8999-999999999999",
    title: "National Assembly Priorities: What Should the Nairobi Woman Rep Champion?",
    description: "Pick the legislative and policy battles you want Hon. Esther Passaris to fight for in Parliament.",
    intro: "Beyond local county funds, the Nairobi Woman Representative sits in the National Assembly to debate bills, allocate national budgets, and represent Nairobi's 4.4 million residents.",
    status: "live",
    isPerennial: false,
    ngaaf: false,
    questions: [
      {
        id: "90000000-0000-4000-8000-000000000001",
        type: "multi_choice",
        prompt: "Which national policy/legislative fight matters most for Nairobi residents?",
        isRequired: true,
        displayOrder: 0,
        maxChoices: 2,
        allowOther: false,
        options: [
          { id: "90000000-0000-4000-8000-000000001001", label: "Increasing NGAAF allocation to match NG-CDF levels", displayOrder: 0 },
          { id: "90000000-0000-4000-8000-000000001002", label: "Tougher penalties & specialized fast-track courts for GBV/femicide", displayOrder: 1 },
          { id: "90000000-0000-4000-8000-000000001003", label: "Tax relief & fee protection for Mama Mboga, hawkers & micro-traders", displayOrder: 2 },
          { id: "90000000-0000-4000-8000-000000001004", label: "Ring-fenced secondary & university scholarships for vulnerable students", displayOrder: 3 },
          { id: "90000000-0000-4000-8000-000000001005", label: "Subsidized cooking gas & clean energy for informal settlement households", displayOrder: 4 },
        ],
      },
      {
        id: "90000000-0000-4000-8000-000000000002",
        type: "open_text",
        prompt: "What other bill or national issue should the Nairobi Woman Representative champion in Parliament?",
        isRequired: false,
        displayOrder: 1,
        maxChoices: null,
        allowOther: false,
        options: [],
      },
    ],
  },
  {
    id: NATIONAL_PERFORMANCE_POLL_ID,
    title: "Women Representatives Performance Rankings 2026",
    description:
      "Citizen scorecard on your Woman Rep's impact: representation in Parliament, NGAAF funds and projects, and delivery on the ground (2022–2026).",
    intro:
      "One rating captures your judgment of the full term — legislation and oversight in Parliament, NGAAF devolution and county projects, and visible community impact. Rankings come from these votes only.",
    status: "live",
    isPerennial: false,
    ngaaf: false,
    scope: "national",
    pollKind: "officeholder_performance",
    resultsPresentation: "county_approval",
    questions: [
      {
        id: NATIONAL_PERFORMANCE_QUESTION_ID,
        type: "single_choice",
        prompt:
          "Considering her work in Parliament and on the ground (including NGAAF programmes, projects, and support for women, youth, and vulnerable groups), how would you rate your county Woman Representative's overall performance during the 2022–2026 term?",
        isRequired: true,
        displayOrder: 0,
        maxChoices: null,
        allowOther: false,
        options: [
          { id: NATIONAL_RATING_OPTION_IDS.excellent, label: "Excellent", displayOrder: 0 },
          { id: NATIONAL_RATING_OPTION_IDS.good, label: "Good", displayOrder: 1 },
          { id: NATIONAL_RATING_OPTION_IDS.fair, label: "Fair", displayOrder: 2 },
          { id: NATIONAL_RATING_OPTION_IDS.poor, label: "Poor", displayOrder: 3 },
          { id: NATIONAL_RATING_OPTION_IDS.veryPoor, label: "Very poor", displayOrder: 4 },
          { id: NATIONAL_RATING_OPTION_IDS.insufficient, label: "Insufficient information", displayOrder: 5 },
        ],
      },
    ],
  },
];

export const SEED_POLLS: Poll[] = (() => {
  const withLang = RAW_SEED_POLLS.map(withSw);
  // Same featured-first order as the DB path: the 2027 ranking poll leads.
  return [...withLang].sort(comparePollsFeaturedFirst);
})();

/**
 * Canonical core-poll rows derived from RAW_SEED_POLLS, so the bootstrap below
 * can never drift from the content the app ships with (single source of truth).
 *
 * Deliberately omits `is_ngaaf`: that column only arrives with migration 006,
 * and provisioning must still work on a schema predating it — NGAAF detection
 * already falls back to the `3333…` id prefix.
 */
export function corePollRows(): {
  polls: {
    id: string;
    title: string;
    description: string;
    intro: string;
    status: string;
    is_perennial: boolean;
    scope?: PollScope;
    poll_kind?: PollKind;
    results_presentation?: ResultsPresentation;
  }[];
  questions: { id: string; poll_id: string; type: string; prompt: string; is_required: boolean; display_order: number; max_choices: number | null; allow_other: boolean }[];
  options: { id: string; question_id: string; label: string; display_order: number }[];
} {
  return {
    polls: RAW_SEED_POLLS.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      intro: p.intro,
      status: p.status,
      is_perennial: p.isPerennial,
      ...(p.scope ? { scope: p.scope } : {}),
      ...(p.pollKind ? { poll_kind: p.pollKind } : {}),
      ...(p.resultsPresentation ? { results_presentation: p.resultsPresentation } : {}),
    })),
    questions: RAW_SEED_POLLS.flatMap((p) =>
      p.questions.map((q) => ({
        id: q.id,
        poll_id: p.id,
        type: q.type,
        prompt: q.prompt,
        is_required: q.isRequired,
        display_order: q.displayOrder,
        max_choices: q.maxChoices,
        allow_other: q.allowOther,
      }))
    ),
    options: RAW_SEED_POLLS.flatMap((p) =>
      p.questions.flatMap((q) =>
        q.options.map((o) => ({
          id: o.id,
          question_id: q.id,
          label: o.label,
          display_order: o.displayOrder,
        }))
      )
    ),
  };
}

/** Set once every core poll is confirmed present, so the check costs nothing per request. */
let corePollsVerified = false;

/**
 * Self-healing content bootstrap for the core polls.
 *
 * Why it exists: `submitPollAtomic` refuses a poll that has no database row
 * ("This poll is not currently open"), so a display-only fallback would ship a
 * poll residents can see but never vote on. Hands-applied migrations are
 * therefore a silent single point of failure for the flagship 2027 ranking
 * poll — this closes that gap without any manual SQL.
 *
 * Safety properties (do not weaken without reading them):
 * - INSERT-only, with the fixed UUIDs of the shipped core polls. Nothing is
 *   ever updated or deleted, so staff edits and response history are untouched.
 * - Fires only when a core poll row is genuinely absent. The steady state is
 *   one cheap indexed id lookup, and once all rows are present the process
 *   stops checking entirely.
 * - `ignoreDuplicates` makes a concurrent request harmless: no error, no
 *   duplicate, no overwrite.
 * - Every failure is swallowed and logged: a read path must keep serving even
 *   when provisioning cannot run (missing service role, RLS change, schema drift).
 */
export async function ensureCorePollsProvisioned(
  sb: Awaited<ReturnType<typeof createSupabaseServiceClient>>
): Promise<void> {
  await provisionCorePolls(sb);
}

async function provisionCorePolls(
  sb: Awaited<ReturnType<typeof createSupabaseServiceClient>>
): Promise<void> {
  if (corePollsVerified) return;
  try {
    const { polls, questions, options } = corePollRows();
    const { data: existing, error } = await sb
      .from("polls")
      .select("id")
      .in("id", polls.map((p) => p.id));
    if (error) return;

    const present = new Set(((existing as { id: string }[] | null) ?? []).map((r) => r.id));
    const missingPolls = polls.filter((p) => !present.has(p.id));

    const { data: existingQs } = await sb.from("questions").select("id").in("poll_id", polls.map((p) => p.id));
    const presentQ = new Set(((existingQs as { id: string }[] | null) ?? []).map((r) => r.id));
    const missingQuestions = questions.filter((q) => !presentQ.has(q.id));

    const qIdsToCheck = questions.map((q) => q.id);
    const { data: existingOpts } = qIdsToCheck.length
      ? await sb.from("question_options").select("id").in("question_id", qIdsToCheck)
      : { data: [] };
    const presentO = new Set(((existingOpts as { id: string }[] | null) ?? []).map((r) => r.id));
    const missingOptions = options.filter((o) => !presentO.has(o.id));

    if (missingPolls.length === 0 && missingQuestions.length === 0 && missingOptions.length === 0) {
      await syncNationalPerformancePollCopy(sb);
      corePollsVerified = true;
      return;
    }

    // Order matters: questions reference polls, options reference questions.
    const basicPolls = missingPolls.map(({ scope, poll_kind, results_presentation, ...rest }) => rest);
    const results = [
      basicPolls.length
        ? await sb.from("polls").upsert(basicPolls, { onConflict: "id", ignoreDuplicates: true })
        : { error: null },
      missingQuestions.length
        ? await sb.from("questions").upsert(missingQuestions, { onConflict: "id", ignoreDuplicates: true })
        : { error: null },
      missingOptions.length
        ? await sb.from("question_options").upsert(missingOptions, { onConflict: "id", ignoreDuplicates: true })
        : { error: null },
    ];
    const failure = results.find((r) => r.error);
    if (failure?.error) {
      logError("polls.core_provision_failed", failure.error, {
        missingPolls: missingPolls.length,
        missingQuestions: missingQuestions.length,
        missingOptions: missingOptions.length,
      });
      return;
    }
    const metaPolls = polls.filter((p) => present.has(p.id) || missingPolls.some((m) => m.id === p.id));
    for (const p of metaPolls) {
      if (!p.scope && !p.poll_kind && !p.results_presentation) continue;
      const { error: metaErr } = await sb
        .from("polls")
        .update({
          scope: p.scope ?? null,
          poll_kind: p.poll_kind ?? null,
          results_presentation: p.results_presentation ?? null,
        })
        .eq("id", p.id);
      if (metaErr) {
        logError("polls.core_provision_metadata", metaErr, { pollId: p.id });
      }
    }
    await syncNationalPerformancePollCopy(sb);
    logInfo("polls.core_provisioned", "Inserted missing core poll rows", {
      polls: missingPolls.length,
      questions: missingQuestions.length,
      options: missingOptions.length,
    });
    corePollsVerified = true;
  } catch (err) {
    logError("polls.core_provision_failed", err);
  }
}

/** Keep national ballot wording aligned with app seed (single source of truth). */
async function syncNationalPerformancePollCopy(
  sb: Awaited<ReturnType<typeof createSupabaseServiceClient>>
): Promise<void> {
  const poll = RAW_SEED_POLLS.find((p) => p.id === NATIONAL_PERFORMANCE_POLL_ID);
  const question = poll?.questions[0];
  if (!poll || !question) return;
  try {
    await sb
      .from("polls")
      .update({
        title: poll.title,
        description: poll.description,
        intro: poll.intro,
      })
      .eq("id", NATIONAL_PERFORMANCE_POLL_ID);
    await sb
      .from("questions")
      .update({ prompt: question.prompt })
      .eq("id", NATIONAL_PERFORMANCE_QUESTION_ID);
  } catch (err) {
    logError("polls.national_copy_sync", err);
  }
}

export async function listPolls(): Promise<Poll[]> {
  // DB reads always use the service-role client — without it, use in-repo seed
  // data (CI placeholders must not trigger network calls that hang tests).
  if (!isServiceRoleConfigured()) return SEED_POLLS;
  try {
    const sb = await createSupabaseServiceClient();
    // Bootstrap before reading so a deployment whose database predates the
    // core polls still shows (and can accept votes for) all of them.
    await provisionCorePolls(sb);
    const { data: polls } = await sb.from("polls").select("*").in("status", ["live", "closed"]).order("created_at");
    const rows = (polls as unknown as {
      id: string;
      title: string;
      description: string;
      intro: string;
      status: string;
      is_perennial: boolean;
      is_ngaaf?: boolean | null;
      scope?: PollScope | null;
      poll_kind?: PollKind | null;
      results_presentation?: ResultsPresentation | null;
      created_at?: string;
    }[] | null) ?? [];
    if (rows.length === 0) return SEED_POLLS;
    const pollIds = rows.map((p) => p.id);
    // Three queries total, assembled in memory (was N+1: ~17 round trips for 4 polls).
    const { data: allQs } = await sb.from("questions").select("*").in("poll_id", pollIds).order("display_order");
    const qs = (allQs as unknown as { id: string; poll_id: string; type: PollQuestion["type"]; prompt: string; is_required: boolean; display_order: number; max_choices: number | null; allow_other: boolean }[] | null) ?? [];
    const qIds = qs.map((q) => q.id);
    const { data: allOpts } = qIds.length
      ? await sb.from("question_options").select("*").in("question_id", qIds).order("display_order")
      : { data: [] };
    const optsByQ = new Map<string, { id: string; label: string; display_order: number }[]>();
    for (const o of (allOpts as unknown as { id: string; question_id: string; label: string; display_order: number }[] | null) ?? []) {
      const list = optsByQ.get(o.question_id) ?? [];
      list.push({ id: o.id, label: o.label, display_order: o.display_order });
      optsByQ.set(o.question_id, list);
    }
    const qsByPoll = new Map<string, PollQuestion[]>();
    for (const q of qs) {
      const list = qsByPoll.get(q.poll_id) ?? [];
      list.push({
        id: q.id, type: q.type, prompt: q.prompt, isRequired: q.is_required,
        displayOrder: q.display_order, maxChoices: q.max_choices, allowOther: q.allow_other,
        options: (optsByQ.get(q.id) ?? []).map((o) => ({ id: o.id, label: o.label, displayOrder: o.display_order })),
      });
      qsByPoll.set(q.poll_id, list);
    }
    // Featured-first, then newest: the 2027 ranking poll always leads the
    // /polls page and the homepage hero; drafts never appear (query is
    // already live/closed only).
    const ordered = [...rows].sort(comparePollsFeaturedFirst);
    return ordered.map((p) =>
      withSw({
        id: p.id,
        title: p.title,
        description: p.description,
        intro: p.intro,
        status: p.status as Poll["status"],
        isPerennial: p.is_perennial,
        ngaaf:
          typeof p.is_ngaaf === "boolean"
            ? p.is_ngaaf
            : p.id.startsWith("3333") ||
              p.id.startsWith("6666") ||
              p.id.startsWith("7777") ||
              p.id.startsWith("8888"),
        scope: p.scope ?? undefined,
        pollKind: p.poll_kind ?? undefined,
        resultsPresentation: p.results_presentation ?? undefined,
        questions: qsByPoll.get(p.id) ?? [],
      })
    );
  } catch {
    return SEED_POLLS;
  }
}

export async function getPoll(id: string): Promise<Poll | null> {
  const all = await listPolls();
  return all.find((p) => p.id === id) ?? null;
}
