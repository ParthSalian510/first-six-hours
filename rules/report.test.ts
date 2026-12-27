import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyDraft, FIELDS, type Draft } from "./draft.ts";
import { open, save } from "./file.ts";
import { TYPES } from "./list.ts";
import { changes, followUp, lines, write } from "./report.ts";

function sample(): Draft {
  const d = emptyDraft();
  d.noticed = "2026-02-10T09:12"; d.kind = "v"; d.points.scale = "yes";
  Object.assign(d.fields, { organisation: "Example Textiles", name: "Arun, IT manager", description: "Files on two servers renamed.\nA note asks for money." });
  return d;
}

test("an empty report says what is not known, and is never blank", () => {
  const { subject, text } = write(emptyDraft());
  assert.equal(subject, "Cyber incident report");
  assert.match(text, /IP address: Not known yet/);
  assert.match(text, /Incident type: Not known yet/);
  assert.match(text, /We will send more/);
});
test("every box reaches the report", () => {
  for (const f of FIELDS) {
    const d = emptyDraft();
    d.fields[f.id] = "when" in f ? "2026-02-10T02:37" : "XYZZY";
    assert.match(write(d).text, "when" in f ? /10\/02\/2026 02:37 IST/ : /XYZZY/, f.id);
  }
});
test("the official form's boxes come in its order", () => {
  const want = ["Name and role", "Organisation", "Contact number", "Affected entity", "Incident type", "Critical to the organisation's mission", "Domain or URL", "IP address", "Operating system", "Make, model or cloud details", "Affected application", "Location (city, region, country)", "Network and name of ISP", "Occurrence date and time", "Detection date and time"];
  const have = lines(sample()).map(([l]) => l);
  assert.deepEqual(have.filter((l) => want.includes(l)), want);
});
test("uses the official type name, and the reporter's organisation when it is their own incident", () => {
  const { subject, text } = write(sample());
  assert.equal(subject, "Cyber incident report: Malicious code attacks, Example Textiles");
  assert.match(text, /Malicious code attacks such as .* \(Annexure I, v\)/);
  assert.match(text, /Affected entity: Example Textiles/);
  const d = sample(); d.fields.role = "Another organisation, which we are reporting for";
  assert.match(write(d).text, /Affected entity: Not known yet/);
});
test("a subject stays short for every type", () => {
  for (const { id } of TYPES) { const d = emptyDraft(); d.kind = id; assert.ok(write(d).subject.length <= 95, id); }
});
test("a subject stays on one line", () => {
  const d = sample(); d.fields.organisation = "Example\r\nBcc: someone@example.com";
  assert.doesNotMatch(write(d).subject, /[\r\n]/);
});
test("the follow-up shows what changed and what is still not known", () => {
  const before = sample(), after = structuredClone(before);
  after.fields.began = "2026-02-10T02:37"; after.fields.description = "It began with an old account.";
  assert.deepEqual(changes(before, after).map((c) => [c.label, c.was]), [["Occurrence date and time", "Not known yet"], ["Brief description of the incident", before.fields.description]]);
  const { subject, text } = followUp({ at: "2026-02-10T14:00", draft: before }, after);
  assert.equal(subject, "Follow-up: cyber incident report: Malicious code attacks, Example Textiles");
  assert.match(text, /follows our report of 10\/02\/2026 14:00 IST/);
  assert.match(text, /Occurrence date and time\n {2}Before: Not known yet\n {2}Now: 10\/02\/2026 02:37 IST/);
  assert.match(text.split("STILL NOT KNOWN")[1]!.split("THE FULL")[0]!, /IP address/);
  assert.match(followUp({ at: "2026-02-10T14:00", draft: before }, before).text, /Nothing has changed/);
});
test("a saved file opens the same", () => {
  const book = { draft: sample(), sent: [{ at: "2026-02-10T14:00", draft: sample() }] };
  assert.deepEqual(open(save(book)), book);
});
test("damaged and foreign files are refused in plain words", () => {
  for (const [text, says] of [["", /damaged/], ["[]", /not saved by/], ['{"app":"other"}', /not saved by/], ['{"app":"first-six-hours","version":9}', /newer version/], ['{"app":"first-six-hours","version":1}', /missing/], ['{"app":"first-six-hours","version":1,"draft":{},"sent":[{}]}', /no time/]] as const) assert.throws(() => open(text), says, text);
});
test("wrong values in a saved file are dropped", () => {
  const { draft } = open(JSON.stringify({ app: "first-six-hours", version: 1, draft: { noticed: "<b>", kind: "xxi", points: { data: "maybe", __proto__: { scale: "yes" } }, owed: ["bank", "x"], fields: { name: 7, began: "never", description: "y".repeat(50_000), extra: "z" } } }));
  assert.deepEqual([draft.noticed, draft.kind, draft.points.data, draft.points.scale, draft.owed, draft.fields.name, draft.fields.began, draft.fields.description.length, "extra" in draft.fields], ["", "", "unsure", "unsure", ["bank"], "", "", 20_000, false]);
});
