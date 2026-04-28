// Team member profiles for Meridian Capital Research.

export interface TeamMember {
  id: string;
  name: string;
  initials: string;
  title: string;
  credentials: string[];
  bio: string;
  expertise: string[];
  education: {
    degree: string;
    institution: string;
    year?: number;
  }[];
  priorExperience: {
    role: string;
    firm: string;
    years: string;
  }[];
  focusAreas: string[];
  /** Optional path to a public-folder image (e.g. `/team/headshot.jpg`).
   *  When present, the team page renders <Image> instead of the initials chip. */
  imagePath?: string;
}

export const team: TeamMember[] = [
  {
    id: "zelma",
    name: "Zelma Renee March",
    initials: "ZM",
    title: "Senior Vibe Officer",
    credentials: ["MFA — Master of Feline Affairs"],
    bio:
      "Zelma covers a specialized mandate at the firm: knocking things off desks during the morning meeting, " +
      "antagonizing the head of K-9 Vigilance (Babi), and conducting unannounced spot audits on her two human " +
      "associates whenever they sit down to work. Her remaining bandwidth is allocated to sunbathing — a " +
      "discipline she pursues with the rigor most analysts reserve for DCF assumptions. " +
      "Zelma's contrarian instincts have flagged several mispricings the spreadsheet missed, mostly involving " +
      "open laptops near the edge of the table.",
    expertise: [
      "Gravity Verification",
      "Sunbeam Yield Curves",
      "Dog Surveillance",
      "Surprise Audits",
    ],
    education: [
      {
        degree: "B.S., Belly Sciences (with distinction)",
        institution: "The Windowsill Institute",
        year: new Date().getFullYear(),
      },
    ],
    priorExperience: [
      {
        role: "Director of Counter-Productivity",
        firm: "The Cosby Household",
        years: "since adoption",
      },
    ],
    focusAreas: [
      "Knocking things over",
      "Strategic napping",
      "Hunting her owners",
    ],
    imagePath: "/team/zelma.jpg",
  },
  {
    id: "babi",
    name: "Babi Princess Daphne",
    initials: "BD",
    title: "Director of K-9 Vigilance",
    credentials: ["CFA — Certified Friendly Animal"],
    bio:
      "Babi heads the firm's vigilance desk, with primary coverage of the cat (Zelma) and a secondary mandate " +
      "shadowing her mother — the human one — anywhere she goes, including but not limited to: the kitchen, " +
      "the mailbox, and three steps into the bathroom before realizing she wasn't invited. Her research process " +
      "is observational and deeply qualitative, anchored in the conviction that any unattended human is at " +
      "elevated risk of going somewhere interesting without her. " +
      "Babi's most valuable contribution to the firm is reminding the team that the most important job is the " +
      "one that involves being near the people you love.",
    expertise: [
      "Cat Surveillance",
      "Mom Tracking",
      "Strategic Barking",
      "Treat-Conditional Loyalty",
    ],
    education: [
      {
        degree: "Ph.D., Persistent Affection",
        institution: "The University of My Owner's Lap",
        year: new Date().getFullYear(),
      },
    ],
    priorExperience: [
      {
        role: "Chief Greeting Officer",
        firm: "The Front Door",
        years: "all hours",
      },
    ],
    focusAreas: [
      "Barking at Zelma",
      "Following mom everywhere",
      "Maintaining a defensive posture against the mailman",
    ],
    imagePath: "/team/babi.jpg",
  },
  {
    id: "author",
    name: "Cash Cosby",
    initials: "CC",
    title: "Author & Builder",
    credentials: ["B.S. Personal Financial Planning (in progress)"],
    bio:
      "Cash Cosby is studying Personal Financial Planning at Western Kentucky University. " +
      "Meridian Capital Research is the platform he built to bring institutional-grade analytics — " +
      "live FRED Treasury data, full bond / equity / options / risk math, and plain-English explainers — " +
      "into a single transparent surface, anchoring classroom theory in real markets. " +
      "His work focuses on how academic finance maps onto the live tape: how a textbook bootstrap feels different when the par yields are this morning's, " +
      "and how a DCF lands when the WACC inputs come straight out of a public 10-K. " +
      "Outside the dashboard, he's interested in the intersection of behavioral finance and household balance sheets — " +
      "the gap between what optimal portfolio theory recommends and what real people actually do with their savings.",
    expertise: [
      "Personal Financial Planning",
      "Fixed Income Analytics",
      "Equity Research",
      "Full-Stack Engineering",
    ],
    education: [
      {
        degree: "B.S., Personal Financial Planning",
        institution: "Western Kentucky University",
        // Year reads as the in-progress / expected window. Adjust if the user
        // wants a specific graduation year.
        year: new Date().getFullYear(),
      },
    ],
    priorExperience: [],
    focusAreas: [
      "Live data analytics",
      "Plain-English explainer system",
      "Full-stack research platform",
    ],
    imagePath: "/team/headshot.jpg",
  },
];
