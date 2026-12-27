/**
 * Times are typed and shown as Indian time, whatever the computer is set to. India has one zone and no
 * summer time, so the shift is always 5 h 30 min. A typed time looks like "2026-02-10T14:02".
 */
const SHIFT = 330 * 60_000;
export const HOUR = 3_600_000;
export const LIMIT = 6 * HOUR;

export function toMs(typed: string): number | null {
  const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(typed);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number) as [number, number, number, number, number];
  const ms = Date.UTC(y, mo - 1, d, h, mi) - SHIFT;
  return fromMs(ms) === typed.slice(0, 16) ? ms : null; // refuses 31 February and 25:00
}
export const fromMs = (ms: number): string => new Date(ms + SHIFT).toISOString().slice(0, 16);

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const time = (ms: number): string => fromMs(ms).slice(11);
export function day(ms: number): string {
  const [y, m, d] = fromMs(ms).slice(0, 10).split("-").map(Number) as [number, number, number];
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
/** As the official form asks for it: dd/mm/yyyy hh:mm. */
export function formTime(ms: number): string {
  const t = fromMs(ms);
  return `${t.slice(8, 10)}/${t.slice(5, 7)}/${t.slice(0, 4)} ${t.slice(11)} IST`;
}
export function length(ms: number): string {
  const all = Math.floor(ms / 60_000), d = Math.floor(all / 1440), h = Math.floor((all % 1440) / 60), m = all % 60;
  if (d) return `${d} day${d === 1 ? "" : "s"}${h ? ` ${h} h` : ""}`;
  return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
}

export type Clock = { state: "running" | "late"; due: number; gap: number } | { state: "future" };
export function clock(noticed: number, now: number): Clock {
  if (noticed > now + 60_000) return { state: "future" };
  const due = noticed + LIMIT;
  return now <= due ? { state: "running", due, gap: due - now } : { state: "late", due, gap: now - due };
}
