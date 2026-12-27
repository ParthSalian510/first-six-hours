import { HOUR, LIMIT, day, time, toMs } from "./clock.ts";
import type { Reason } from "./sources.ts";

export const OTHERS = [
  { id: "bank", ask: "We are a commercial bank" },
  { id: "sebi", ask: "SEBI regulates us" },
  { id: "personal", ask: "Personal data is involved" },
] as const;
export type OtherId = (typeof OTHERS)[number]["id"];

/** Eighteen months after the rules were published in mid-November 2025. */
const PERSONAL_FROM = toMs("2027-05-13T00:00")!;

export function alsoOwed(id: OtherId, noticed: number | null, now: number): Reason {
  const by = (h: number) => noticed === null ? "" : `, by ${time(noticed + h * HOUR)} on ${day(noticed + h * HOUR)}`;
  if (id === "bank") return { text: `Also report to RBI on its DAKSH platform within ${LIMIT / HOUR} hours of detection${by(6)}. RBI counts from detection, CERT-In from noticing. If they differ, use the earlier time.`, source: "rbi", where: "Paragraph 182" };
  if (id === "sebi") return { text: `Also email SEBI at mkt_incidents@sebi.gov.in within 6 hours${by(6)}, and file on its incident portal within 24 hours${by(24)}. Stock brokers and depository participants must tell their exchange or depository within 6 hours too.`, source: "sebi", where: "Annexure-O, part B" };
  return now < PERSONAL_FROM
    ? { text: "From mid-May 2027 you will also have to tell the Data Protection Board and the people affected without delay, and give the Board details within 72 hours. That rule is not in force yet.", source: "dpdp", where: "Rules 1(4) and 7" }
    : { text: "You may also have to tell the Data Protection Board and the people affected without delay, and give the Board details within 72 hours. This rule was due to start in mid-May 2027. Check that it has.", source: "dpdp", where: "Rules 1(4) and 7" };
}
