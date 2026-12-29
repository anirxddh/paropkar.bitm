import type { NextRequest } from "next/server";
import { SEMESTER } from "@/data/calendar";
import { getChanges } from "@/lib/date-changes";
import { addDays, datesFor, describe } from "@/lib/dates";
import { CAMPUSES } from "@/lib/resources";

// "Add to my calendar": every exam, holiday and class date as all-day events.
export async function GET(request: NextRequest) {
  const campus = CAMPUSES.find((c) => c.id === request.nextUrl.searchParams.get("campus"))?.id;
  const { changes } = await getChanges();
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");

  const events = datesFor(campus, changes)
    .filter((d) => !d.staffOnly) // Classes run as usual, so it isn't a day off.
    .flatMap((d) => [
      "BEGIN:VEVENT",
      // The same id each time, so adding it again updates dates instead of repeating them.
      `UID:${d.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${d.from.slice(0, 4)}@paropkar`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(d.from)}`,
      `DTEND;VALUE=DATE:${compact(addDays(d.to, 1))}`, // The day after the last one.
      `SUMMARY:${escape(d.title)}`,
      `DESCRIPTION:${escape(d.change?.status === "new" ? `${describe(d)} (Not checked yet)` : describe(d))}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    ]);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Paropkar//Semester Timeline//EN",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:BIT Mesra ${SEMESTER.name}`,
    ...events,
    "END:VCALENDAR",
  ];
  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": 'inline; filename="bit-semester.ics"',
      "cache-control": "public, max-age=300",
    },
  });
}

const compact = (day: string) => day.replaceAll("-", "");
const escape = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");

/** Calendar files allow 75 bytes a line. Longer ones continue after a space. */
function fold(line: string) {
  let out = "";
  let size = 0;
  for (const ch of line) {
    const bytes = Buffer.byteLength(ch);
    if (size + bytes > 74) {
      out += "\r\n ";
      size = 1;
    }
    out += ch;
    size += bytes;
  }
  return out;
}
