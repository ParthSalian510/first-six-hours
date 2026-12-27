import type { Kind, Points } from "./list.ts";
import type { OtherId } from "./others.ts";

/** The boxes to fill in. `label` is the official form's wording, `ask` is ours. In the form's order. */
export const FIELDS = [
  { id: "role", part: "you", label: "Reporting as", ask: "Whose incident is it?", choices: ["Our own organisation", "Another organisation, which we are reporting for"] },
  { id: "name", part: "you", label: "Name and role", ask: "Your name and role" },
  { id: "organisation", part: "you", label: "Organisation", ask: "Your organisation" },
  { id: "phone", part: "you", label: "Contact number", ask: "Phone number that will be answered" },
  { id: "email", part: "you", label: "Email", ask: "Email", help: "Not a mailbox that may be affected." },
  { id: "address", part: "you", label: "Address", ask: "Address" },
  { id: "affected", part: "you", label: "Affected entity", ask: "Whose systems or data are affected?", help: "Leave empty if it is your own organisation." },
  { id: "description", part: "what", label: "Brief description of the incident", ask: "What has happened so far?", help: "A few plain sentences. Say what you know and what you only suspect.", long: true },
  { id: "began", part: "what", label: "Occurrence date and time", ask: "When did it begin, if you know?", when: true },
  { id: "critical", part: "what", label: "Critical to the organisation's mission", ask: "Is the affected system critical to your work?", choices: ["Yes", "No"] },
  { id: "criticalWhy", part: "what", label: "Brief details", ask: "What is it used for?" },
  { id: "domain", part: "system", label: "Domain or URL", ask: "Domain or web address" },
  { id: "ip", part: "system", label: "IP address", ask: "IP address of the affected system" },
  { id: "os", part: "system", label: "Operating system", ask: "Operating system" },
  { id: "make", part: "system", label: "Make, model or cloud details", ask: "Make, model or cloud service" },
  { id: "application", part: "system", label: "Affected application", ask: "Application" },
  { id: "place", part: "system", label: "Location (city, region, country)", ask: "City, region and country" },
  { id: "isp", part: "system", label: "Network and name of ISP", ask: "Internet provider" },
  { id: "source", part: "more", label: "Where it came from", ask: "Signs of the attacker", help: "Addresses, file names or accounts, if you have them.", long: true },
  { id: "done", part: "more", label: "Action taken so far", ask: "What have you done about it?", long: true },
  { id: "logs", part: "more", label: "Logs", ask: "Which logs do you have?", help: "The Directions say to keep 180 days of logs and give them with the report or when asked. Save them now, before they are overwritten.", long: true },
] as const satisfies readonly Field[];

export interface Field { id: string; part: "you" | "what" | "system" | "more"; label: string; ask: string; help?: string; long?: true; when?: true; choices?: readonly string[] }
export type FieldId = (typeof FIELDS)[number]["id"];

export interface Draft {
  /** Indian time, "2026-02-10T14:02", or "" when not set. */
  noticed: string;
  toldBy: string;
  kind: Kind | "";
  points: Points;
  owed: OtherId[];
  fields: Record<FieldId, string>;
}
export interface Sent { at: string; draft: Draft }
export interface Book { draft: Draft; sent: Sent[] }

export const emptyDraft = (): Draft => ({
  noticed: "", toldBy: "", kind: "", owed: [],
  points: { data: "unsure", scale: "unsure", public: "unsure", safety: "unsure" },
  fields: Object.fromEntries(FIELDS.map((f) => [f.id, ""])) as Record<FieldId, string>,
});
