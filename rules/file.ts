import { toMs } from "./clock.ts";
import { emptyDraft, FIELDS, type Book, type Draft } from "./draft.ts";
import { KINDS, POINTS } from "./list.ts";
import { OTHERS } from "./others.ts";

const APP = "first-six-hours", VERSION = 1, LONGEST = 20_000;
export const MAX_FILE = 2_000_000;
export const save = (b: Book): string => JSON.stringify({ app: APP, version: VERSION, ...b }, null, 2) + "\n";

/** A saved file may come from anyone, so only known fields of the right kind are taken from it. */
export function open(text: string): Book {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new Error("This file is not a saved report, or it is damaged."); }
  if (!is(raw) || raw.app !== APP) throw new Error("This file was not saved by First Six Hours.");
  if (raw.version !== VERSION) throw new Error("This file was saved by a newer version of the page. Open it there.");
  const sent = Array.isArray(raw.sent) ? raw.sent : [];
  return {
    draft: readDraft(raw.draft),
    sent: sent.slice(0, 100).map((s) => {
      if (!is(s) || typeof s.at !== "string" || toMs(s.at) === null) throw new Error("This file is damaged: a sent report has no time.");
      return { at: s.at, draft: readDraft(s.draft) };
    }),
  };
}

const is = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v.slice(0, LONGEST) : "");
const moment = (v: unknown) => (toMs(str(v)) === null ? "" : str(v).slice(0, 16));

function readDraft(v: unknown): Draft {
  if (!is(v)) throw new Error("This file is damaged: the report is missing.");
  const d = emptyDraft(), points = is(v.points) ? v.points : {}, fields = is(v.fields) ? v.fields : {};
  d.noticed = moment(v.noticed);
  d.toldBy = str(v.toldBy);
  d.kind = KINDS.find((k) => k === v.kind) ?? "";
  for (const { id } of POINTS) if (points[id] === "yes" || points[id] === "no") d.points[id] = points[id];
  d.owed = OTHERS.map((o) => o.id).filter((id) => Array.isArray(v.owed) && v.owed.includes(id));
  for (const f of FIELDS) d.fields[f.id] = "when" in f ? moment(fields[f.id]) : str(fields[f.id]);
  return d;
}
