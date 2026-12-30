// Library due dates: how long is left on a book, and the words for it.
import { addDays, daysBetween, shortDay } from "./dates";

/** One row of the library_books table. */
export type Book = { id: string; title: string; due: string };

/** The database refuses more than this per student. */
export const MAX_BOOKS = 30;
export const MAX_TITLE = 120;
/** From here on a book needs attention. */
const SOON = 3;

export function byDue(books: Book[]) {
  return [...books].sort((a, b) => a.due.localeCompare(b.due) || a.title.localeCompare(b.title));
}

/** The same date next month, or that month's last day: 31 January gives 28 February. */
export function monthAfter(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  // Day 0 of the month after next is the last day of next month.
  const last = new Date(Date.UTC(year, month + 1, 0));
  return `${last.toISOString().slice(0, 8)}${String(Math.min(date, last.getUTCDate())).padStart(2, "0")}`;
}

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** What the page says about a book's due date. */
export function dueIn(due: string, today: string) {
  const left = daysBetween(today, due);
  const late = left < 0;
  let tag = "Nothing urgent";
  if (late) tag = "Overdue";
  else if (left <= 1) tag = left ? "Due tomorrow" : "Last day";
  else if (left <= SOON) tag = `Due ${DAY_NAMES[new Date(`${due}T00:00:00Z`).getUTCDay()]}`;

  return {
    urgent: left <= SOON,
    late,
    tag,
    /** The big answer on top. */
    head: late ? `${days(-left)} late` : left ? `${days(left)} left` : "Due today",
    /** Short, for a row. */
    short: late ? `${days(-left)} late` : left ? days(left) : "Today",
    line: `${late ? "Was due" : "Due"} ${shortDay(due)}`,
  };
}

/** The first two answers under "Due back". */
export const DUE_CHOICES = {
  weeks: { text: "In 2 weeks", from: (today: string) => addDays(today, 14) },
  month: { text: "In a month", from: monthAfter },
};
