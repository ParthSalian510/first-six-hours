import { clock, day, fromMs, HOUR, length, LIMIT, time } from "../rules/clock.ts";
import { el } from "./el.ts";

/** The light outside at each hour of an Indian day. */
const SKY: [number, number, number, number][] = [
  [0, 27, 38, 66], [4.5, 38, 52, 88], [5.7, 128, 104, 134], [6.4, 232, 160, 122], [7.5, 240, 214, 168], [9.5, 190, 216, 232], [12, 226, 238, 242],
  [15.5, 206, 226, 232], [17, 242, 214, 158], [18.2, 236, 150, 84], [18.9, 176, 86, 88], [19.8, 74, 62, 104], [21, 34, 44, 76], [24, 27, 38, 66],
];
function sky(ms: number): string {
  const t = fromMs(ms), h = Number(t.slice(11, 13)) + Number(t.slice(14, 16)) / 60;
  const i = SKY.findIndex(([at]) => at > h), a = SKY[i - 1]!, b = SKY[i]!, k = (h - a[0]) / (b[0] - a[0]);
  return `rgb(${[1, 2, 3].map((c) => Math.round(a[c]! + (b[c]! - a[c]!) * k)).join(" ")})`;
}

/** The brush's edge: the same uneven strokes every time. */
const EDGE = [0, 9, 3, 12, 6, 14, 2, 8, 0, 11, 5].map((x, i, all) => `calc(100% - ${x}px) ${(i / (all.length - 1)) * 100}%`).join(", ");

/** Six hours as a stripe of sky on the wall. Red paint covers the time that has gone. */
export function strip(from: number, now: number, set: boolean): HTMLElement {
  const stops = Array.from({ length: 25 }, (_, i) => `${sky(from + (i / 24) * LIMIT)} ${(i / 24) * 100}%`);
  const gone = Math.min(1, Math.max(0, (now - from) / LIMIT));
  const paint = el("div", { class: "paint" });
  if (set && gone > 0.01) { paint.style.width = `calc(${gone * 100}% + 7px)`; paint.style.clipPath = `polygon(0 0, ${EDGE}, 0 100%)`; }
  const sill = el("div", { class: "sky" }, paint);
  sill.style.backgroundImage = `linear-gradient(90deg, ${stops.join(", ")})`;
  return el("div", { class: "strip", aria: { hidden: "true" } }, sill,
    el("div", { class: "hours" }, ...Array.from({ length: 7 }, (_, i) => el("span", {}, time(from + i * HOUR)))));
}

/** The same in words, which is what screen readers get. */
export function inWords(noticed: number | null, now: number): { main: string; more: string; late?: boolean } {
  if (noticed === null) return { main: "When did you notice it?", more: "The six hours start when you noticed the incident, or when someone told you." };
  const c = clock(noticed, now);
  if (c.state === "future") return { main: "That time has not come yet", more: "Check the date and time you noticed it." };
  const other = day(c.due) !== day(now) ? ` on ${day(c.due)}` : "";
  return c.state === "running"
    ? { main: `Report by ${time(c.due)}${other.replace(/ \d{4}$/, "")}`, more: `${length(c.gap)} left. It is ${time(now)}, Indian time.` }
    : { main: "Report now", more: `The six hours ended at ${time(c.due)}${other}, ${length(c.gap)} ago. A late report is still better than none.`, late: true };
}
