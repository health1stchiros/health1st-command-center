import { addIsoDays, formatShort } from "./time";

export const CLOSING_ITEMS = [
  { key: "phone_forward", label: "Forward the office phone to Dr. Gina's phone", note: null },
  {
    key: "future_appointment",
    label: "Everyone seen today has a future appointment, or is on the recall list",
    note: "The bot checks this automatically.",
  },
  {
    key: "handoff_email",
    label: "Nightly Handoff email sent to Dr. Gina",
    note: "The bot sends this automatically.",
  },
  { key: "daily_stats", label: "Daily stats / fee slip entered", note: null },
] as const;

export type ClosingItemKey = (typeof CLOSING_ITEMS)[number]["key"];

export function isClosingItem(value: string): value is ClosingItemKey {
  return CLOSING_ITEMS.some((item) => item.key === value);
}

function weekday(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function saturdayNumber(iso: string): number {
  return Math.ceil(Number(iso.slice(8, 10)) / 7);
}

/** Mon, Wed, and Thu, plus the 1st, 3rd, and 5th Saturdays. */
export function isOpenDay(iso: string): boolean {
  const day = weekday(iso);
  if (day === 1 || day === 3 || day === 4) return true;
  if (day !== 6) return false;
  const nth = saturdayNumber(iso);
  return nth === 1 || nth === 3 || nth === 5;
}

export function closeLabel(iso: string): string {
  return weekday(iso) === 6 ? "Closes 10:30 AM" : "Closes 6 PM";
}

export function recentOpenDays(today: string, count: number, includeToday: boolean): string[] {
  const days: string[] = [];
  let cursor = includeToday ? today : addIsoDays(today, -1);
  while (days.length < count) {
    if (isOpenDay(cursor)) days.push(cursor);
    cursor = addIsoDays(cursor, -1);
  }
  return days;
}

export function openDayLabel(iso: string): string {
  return formatShort(iso);
}
