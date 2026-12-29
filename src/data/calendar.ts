// Class dates, exams and holidays, copied from the college notices. Used by
// Semester Timeline, Timetable and Attendance. Each semester, replace the dates
// below, name the notice they came from, and update SEMESTER.
// Students' own updates are laid over these: see src/lib/dates.ts.

import type { Campus } from "@/lib/resources";

export type DateKind = "term" | "exam" | "holiday" | "event";

export type CalendarDate = {
  title: string;
  /** The title once the day has passed. Leave out if it reads the same. */
  past?: string;
  /** First day, as YYYY-MM-DD (India time). */
  from: string;
  /** Last day, included. Leave out for a single day. */
  to?: string;
  /** "term" is anything else on the academic calendar: leave, results, last day. */
  kind: DateKind;
  /** Only for this campus. Leave out when it applies to all five. */
  campus?: Campus;
  /** A short line under the title. */
  note?: string;
  /** Exams only: what the countdown calls it, as in "20 days to mid-sems". */
  short?: string;
  /** Dates the site does sums with. Keep exactly one of each. */
  role?: "classes-begin" | "classes-end" | "mid-sems" | "end-sems";
  /** Set by the moon, so it can still shift by a day. */
  moon?: true;
  /** Holiday for staff only. Classes still run, so never cancel one for it. */
  staffOnly?: true;
};

/** The months the Timeline covers. Later holidays show only under Holidays.
 *  Each timetable is saved under `from`, so keep it on 1 January or 1 July. */
export const SEMESTER = { name: "Spring 2027", from: "2027-01-01", to: "2027-06-30" };

// Spring 2027, undergraduate. Academic calendar APO/2026-27/31, 6 November 2026.
// Registration opened on 15 December (26 December for 2nd semester).
export const SEMESTER_DATES: CalendarDate[] = [
  { title: "Course registration closes", past: "Course registration closed", from: "2027-01-03", kind: "term", note: "On the ERP portal" },
  { title: "Classes begin", past: "Classes began", from: "2027-01-05", kind: "term", role: "classes-begin" },
  { title: "First quiz", from: "2027-02-02", to: "2027-02-09", kind: "exam", short: "the first quiz" },
  { title: "Mid-sem exams", from: "2027-02-23", to: "2027-03-02", kind: "exam", short: "mid-sems", role: "mid-sems", note: "Classes resume the day after yours end." },
  { title: "Second quiz or assignment", from: "2027-04-01", to: "2027-04-08", kind: "exam", short: "the second quiz" },
  { title: "Last day of classes", from: "2027-04-22", kind: "term", role: "classes-end" },
  { title: "Preparatory leave", from: "2027-04-23", to: "2027-04-26", kind: "term", note: "Attendance shortage lists go up on Fri 23." },
  { title: "End-sem exams", from: "2027-04-27", to: "2027-05-06", kind: "exam", short: "end-sems", role: "end-sems" },
  { title: "Answer scripts shown", from: "2027-05-10", kind: "term", note: "On or before this date" },
  { title: "End-sem results", from: "2027-05-17", kind: "term", note: "Same day as Eid-ul-Zoha, so they may come a day later." },
  { title: "Make-up exam registration", from: "2027-05-19", to: "2027-05-21", kind: "term" },
  { title: "Make-up exams", from: "2027-05-24", to: "2027-05-28", kind: "exam", short: "make-up exams" },
  { title: "Make-up answer scripts shown", from: "2027-06-01", kind: "term", note: "On or before this date" },
  { title: "Make-up results", from: "2027-06-05", kind: "term" },

  // Fests and sports
  { title: "Annual Sports Meet", from: "2027-01-30", to: "2027-02-01", kind: "event", campus: "mesra" },
  { title: "Chetan Devraj cricket tournament", from: "2027-02-11", to: "2027-02-15", kind: "event", campus: "mesra" },
  { title: "BITOTSAV", from: "2027-03-26", to: "2027-03-28", kind: "event", campus: "mesra" },
];

// Holiday list, Notice 30, 16 December 2026. Off-campus centres may swap regional
// holidays: add that day with a `campus`.
export const HOLIDAYS: CalendarDate[] = [
  { title: "New Year’s Day", from: "2027-01-01", kind: "holiday" },
  { title: "Sohrai", from: "2027-01-12", kind: "holiday", staffOnly: true },
  { title: "Makar Sankranti", from: "2027-01-14", kind: "holiday" },
  { title: "Republic Day", from: "2027-01-26", kind: "holiday" },
  { title: "Basant Panchami", from: "2027-02-11", kind: "holiday" },
  { title: "Maha Shivaratri", from: "2027-03-06", kind: "holiday" },
  { title: "Eid-ul-Fitr", from: "2027-03-10", kind: "holiday", moon: true },
  { title: "Holi", from: "2027-03-22", to: "2027-03-23", kind: "holiday" },
  { title: "Good Friday", from: "2027-03-26", kind: "holiday" },
  { title: "Sarhul", from: "2027-04-09", kind: "holiday" },
  { title: "Dr. B. R. Ambedkar Jayanti", from: "2027-04-14", kind: "holiday" },
  { title: "Rama Navami", from: "2027-04-15", kind: "holiday" },
  { title: "Mahavir Jayanti", from: "2027-04-19", kind: "holiday" },
  { title: "Eid-ul-Zoha", from: "2027-05-17", kind: "holiday", moon: true },
  { title: "Buddha Purnima", from: "2027-05-20", kind: "holiday" },
  { title: "Muharram", from: "2027-06-16", kind: "holiday", moon: true },
  { title: "Rath Yatra", from: "2027-07-05", kind: "holiday" },
  { title: "Independence Day, Id-e-Milad-un-Nabi", from: "2027-08-15", kind: "holiday" },
  { title: "Raksha Bandhan", from: "2027-08-17", kind: "holiday", staffOnly: true },
  { title: "Janmashtami", from: "2027-08-25", kind: "holiday" },
  { title: "Karma Puja", from: "2027-09-11", kind: "holiday" },
  { title: "Vishwakarma Puja", from: "2027-09-17", kind: "holiday", staffOnly: true },
  { title: "Gandhi Jayanti", from: "2027-10-02", kind: "holiday" },
  { title: "Durga Puja", from: "2027-10-06", to: "2027-10-08", kind: "holiday" },
  { title: "Dusshera", from: "2027-10-09", kind: "holiday" },
  { title: "Deepawali", from: "2027-10-29", kind: "holiday" },
  { title: "Govardhan Puja", from: "2027-10-30", kind: "holiday", staffOnly: true },
  { title: "Chhath Puja", from: "2027-11-04", to: "2027-11-05", kind: "holiday" },
  { title: "Guru Nanak Jayanti", from: "2027-11-14", kind: "holiday" },
  { title: "Birsa Jayanti, Jharkhand Foundation Day", from: "2027-11-15", kind: "holiday" },
  { title: "Christmas", from: "2027-12-25", kind: "holiday" },
];
