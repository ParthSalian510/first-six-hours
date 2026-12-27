import { formTime, toMs } from "./clock.ts";
import { FIELDS, type Draft, type Field, type FieldId, type Sent } from "./draft.ts";
import { typeOf } from "./list.ts";

export const UNKNOWN = "Not known yet";
const clean = (s: string) => s.replace(/\r\n?/g, "\n").trim();
const when = (s: string) => { const ms = toMs(s); return ms === null ? "" : formTime(ms); };

function kindText(d: Draft): string {
  const t = typeOf(d.kind);
  if (t) return `${t.official} (Annexure I, ${t.id})`;
  return d.kind === "none" ? "Other: see the description" : "";
}

/** Each line of the report as [label, value]. An empty value means it is not known. */
export function lines(d: Draft): [string, string][] {
  const one = (id: FieldId): [string, string] => {
    const f: Field = FIELDS.find((x) => x.id === id)!;
    return [f.label, f.when ? when(d.fields[id]) : clean(d.fields[id])];
  };
  return [
    one("role"), one("name"), one("organisation"), one("phone"), one("email"), one("address"),
    d.fields.affected.trim() || d.fields.role.startsWith("Another") ? one("affected") : ["Affected entity", clean(d.fields.organisation)],
    ["Incident type", kindText(d)],
    one("critical"), one("criticalWhy"),
    one("domain"), one("ip"), one("os"), one("make"), one("application"), one("place"),
    one("isp"), one("began"),
    ["Detection date and time", when(d.noticed)],
    ["Told by", clean(d.toldBy) || "Noticed by ourselves"],
    one("description"), one("source"), one("done"), one("logs"),
  ];
}

/** Nobody says "not known" about their own name. */
const OWN = new Set<string>(FIELDS.filter((f) => f.part === "you" && f.id !== "affected").map((f) => f.label));
const empty = (label: string) => (OWN.has(label) ? "Not given" : UNKNOWN);

const row = ([label, value]: [string, string]) => {
  const v = value || empty(label);
  return v.includes("\n") || v.length > 90 ? `${label}:\n${v}` : `${label}: ${v}`;
};
const oneLine = (s: string) => clean(s).replace(/\s+/g, " ");
/** The official name, unless it is too long for a subject. */
function short(d: Draft): string | undefined {
  const t = typeOf(d.kind), name = t?.official.split(/ such as | \(/)[0];
  return name && name.length > 60 ? t!.plain : name;
}
const about = (d: Draft) => [short(d), oneLine(d.fields.affected || d.fields.organisation)].filter(Boolean).join(", ");

const BREAK = new Set(["Affected entity", "Critical to the organisation's mission", "Domain or URL", "Network and name of ISP", "Brief description of the incident", "Where it came from", "Action taken so far", "Logs"]);
const body = (d: Draft) => lines(d).map((l) => (BREAK.has(l[0]) ? "\n" : "") + row(l)).join("\n");

export interface Letter { subject: string; text: string }

export function write(d: Draft): Letter {
  return {
    subject: `Cyber incident report${about(d) ? `: ${about(d)}` : ""}`,
    text: `To CERT-In,\n\nThis is our first report of a cyber incident. It gives what we know now. We will send more as we learn it.\n\n${body(d)}\n`,
  };
}

/** What was unknown or different in the report sent before. */
export function changes(before: Draft, after: Draft): { label: string; was: string; now: string }[] {
  const old = new Map(lines(before));
  return lines(after).filter(([label, now]) => old.get(label) !== now).map(([label, now]) => ({ label, was: old.get(label) || empty(label), now: now || empty(label) }));
}

export function followUp(last: Sent, now: Draft): Letter {
  const at = when(last.at), diff = changes(last.draft, now), open = lines(now).filter(([l, v]) => !v && !OWN.has(l)).map(([l]) => l);
  const changed = diff.length ? diff.map((c) => `${c.label}\n  Before: ${c.was.replaceAll("\n", "\n  ")}\n  Now: ${c.now.replaceAll("\n", "\n  ")}`).join("\n\n") : "Nothing has changed.";
  return {
    subject: `Follow-up: ${write(now).subject.replace(/^C/, "c")}`,
    text: `To CERT-In,\n\nThis follows our report of ${at}.\n\nWHAT HAS CHANGED\n\n${changed}\n\nSTILL NOT KNOWN\n\n${open.length ? open.join("\n") : "Nothing in this report."}\n\nTHE FULL REPORT AS IT STANDS\n\n${body(now)}\n`,
  };
}
