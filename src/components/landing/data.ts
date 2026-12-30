import {
  BookOpen,
  Briefcase,
  CalendarDays,
  Clock,
  FileText,
  GraduationCap,
  Lightbulb,
  Megaphone,
  MessageCircleQuestionMark,
  PackageSearch,
  ShoppingBag,
  SquareCheck,
  TrendingUp,
  Trophy,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

export const REPO_URL = "https://github.com/anirxddh/paropkar.bitm";

// Names shown on the landing page. The ids used everywhere else are in src/lib/resources.ts.
export const campuses = ["Mesra", "Deoghar", "Jaipur", "Noida", "Patna"] as const;

export type Accent = "marigold" | "jade";

export type Feature = {
  icon: LucideIcon;
  name: string;
  desc: string;
  /** Large bento cell: the category's lead feature. */
  lead?: boolean;
  /** Spans two columns on desktop. */
  wide?: boolean;
  /** Spans the full row on desktop. */
  full?: boolean;
  /** Flip to true when the feature ships; removes the "coming soon" stamp. */
  live?: boolean;
  /** The feature's page, e.g. "/notes". Set it when the page exists; the card becomes a link. */
  href?: string;
};

export type Category = {
  id: string;
  label: string;
  tagline: string;
  accent: Accent;
  features: Feature[];
};

// Each category is one bento block. Lead first; the rest fill the grid in order.
// Desktop grid is 4 columns: lead = 2x2, wide = 2x1, full = 4x1, others = 1x1.
// Keep each block's cells adding up to full rows (multiples of 4).
export const categories: Category[] = [
  {
    id: "academics",
    label: "Academics",
    tagline: "For the syllabus, not just the marks.",
    accent: "marigold",
    features: [
      {
        icon: BookOpen,
        name: "Notes & PYQs",
        desc: "Find what your branch, semester and subject need, sorted and upvoted. Skip the group-chat scavenger hunt.",
        lead: true,
        live: true,
        href: "/learn",
      },
      {
        icon: FileText,
        name: "Syllabus",
        desc: "The current syllabus, not the one from three revisions ago.",
        live: true,
        href: "/learn",
      },
      { icon: GraduationCap, name: "Survival Guides", desc: "How to actually pass this subject, from someone who just did." },
      {
        icon: Clock,
        name: "Library Deadlines",
        desc: "See which book is due next, before the fine does the reminding.",
        wide: true,
        live: true,
        href: "/library",
      },
    ],
  },
  {
    id: "campus-life",
    label: "Campus Life",
    tagline: "The stuff that isn't in any prospectus.",
    accent: "jade",
    features: [
      {
        icon: UtensilsCrossed,
        name: "Mess Feed",
        desc: "This week's menu and timings for your campus, rated by the people actually eating it.",
        lead: true,
      },
      {
        icon: CalendarDays,
        name: "Timetable Maker",
        desc: "Build your week once. Stop asking your classmate every morning.",
        live: true,
        href: "/timetable",
      },
      {
        icon: SquareCheck,
        name: "Attendance Tracker",
        desc: "Know exactly how many classes you can still miss.",
        live: true,
        href: "/attendance",
      },
      { icon: Trophy, name: "Events & Hackathons", desc: "Every fest, workshop and hackathon on your campus." },
      {
        icon: TrendingUp,
        name: "Semester Timeline",
        desc: "Where you are in the semester, and what's coming next.",
        live: true,
        href: "/semester",
      },
    ],
  },
  {
    id: "community",
    label: "Community",
    tagline: "Built by whoever's around to help.",
    accent: "marigold",
    features: [
      {
        icon: MessageCircleQuestionMark,
        name: "Doubt Wall",
        desc: "Ask the question you didn't want to ask in class. No name attached, no one judging.",
        lead: true,
      },
      { icon: Lightbulb, name: "Things I Wish Someone Told Me", desc: "Advice from seniors that never makes it into the prospectus.", wide: true },
      { icon: ShoppingBag, name: "Marketplace", desc: "Sell the cycle, buy the drafter." },
      { icon: Briefcase, name: "Portfolio Hub", desc: "Anonymous feedback on your resume." },
      { icon: PackageSearch, name: "Resource Requests", desc: "Ask for what you can't find. Someone probably has it.", full: true },
    ],
  },
];

/** What the All tools overlay lists: the bento's cards, plus Updates, which has no card. */
export const toolGroups = categories.map((c) => ({
  ...c,
  features:
    c.id === "campus-life"
      ? [...c.features, { icon: Megaphone, name: "Updates", desc: "What's changing on your campus." } satisfies Feature]
      : c.features,
}));
