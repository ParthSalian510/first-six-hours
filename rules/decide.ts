import { typeOf, type Kind, type PointId, type Points } from "./list.ts";
import type { Reason } from "./sources.ts";

/** There is no answer that says "do not report". */
export type Answer = "report" | "ask" | "not-listed";
export interface Decision { answer: Answer; reasons: Reason[] }

const MET: Record<PointId, string> = {
  data: "Data breaches and leaks are one of the kinds the FAQ says to report within six hours.",
  scale: "The FAQ names getting into computers and websites, and large-scale incidents, among those to report within six hours.",
  public: "The FAQ says to report severe incidents on public information infrastructure within six hours.",
  safety: "The FAQ says to report incidents that affect people's safety within six hours.",
};

/** Ours, not CERT-In's. */
const CAREFUL: Reason = { text: "If nobody can decide in time, reporting is the careful choice." };

export function decide(kind: Kind, points: Points): Decision {
  const type = typeOf(kind);
  // A breach (xi) or a leak (xii) is a listed type and also a point of FAQ 30.
  const data = points.data === "yes" || kind === "xi" || kind === "xii";
  const known = { ...points, data: data ? "yes" as const : points.data };
  const ids = Object.keys(MET) as PointId[];
  const met = ids.filter((p) => known[p] === "yes");
  const open = ids.some((p) => known[p] === "unsure");

  const listed: Reason[] = type
    ? [{ text: `It is on the list of incidents to report: “${type.official}”.`, source: "directions", where: `Annexure I, ${type.id}` }]
    : data ? [{ text: "Data that was taken or exposed is on the list as “Data Breach” or “Data Leak”.", source: "directions", where: "Annexure I, xi and xii" }] : [];
  const points30 = met.map((p): Reason => ({ text: MET[p], source: "faq", where: "Question 30" }));

  if (listed.length && met.length) return { answer: "report", reasons: [...listed, ...points30] };
  if (listed.length) return { answer: "ask", reasons: [
    ...listed,
    { text: "The Directions say to report every listed incident within six hours.", source: "directions", where: "Direction (ii)" },
    { text: open ? "The FAQ applies the six hours to certain cases only. From your answers, it is not yet certain that this is one."
      : "The FAQ applies the six hours to certain cases only. From your answers, this is not one.", source: "faq", where: "Question 30" },
    { text: "The FAQ also says it is not a legal document, so it does not settle the matter.", source: "faq", where: "Note on page 2" },
    CAREFUL,
  ] };
  if (kind === "none" && !met.length && !open) return { answer: "not-listed", reasons: [
    { text: "You chose none of the 20 listed types, and none of the FAQ's points apply.", source: "directions", where: "Annexure I" },
    { text: "Online platforms and other intermediaries may have to report incidents that are not on the list, depending on how serious they are.", source: "faq", where: "Question 10" },
    { text: "If you learn more, come back and answer again." },
  ] };
  return { answer: "ask", reasons: [
    { text: kind === "none" ? "No type on the list fits yet, but your other answers do not rule it out." : "You are not sure which type this is, so it may well be on the list.", source: "directions", where: "Annexure I" },
    ...points30,
    CAREFUL,
  ] };
}
