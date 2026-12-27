import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { clock, toMs } from "../rules/clock.ts";
import { decide } from "../rules/decide.ts";
import { FIELDS } from "../rules/draft.ts";
import { KINDS, POINTS, type Points } from "../rules/list.ts";
import { SOURCES } from "../rules/sources.ts";
import type { Story, Why } from "./story.ts";

const dir = new URL("./", import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
const field = (id: string) => FIELDS.some((f) => f.id === id);

test("there are practice incidents", () => assert.ok(files.length >= 5));
for (const file of files) {
  const text = readFileSync(new URL(file, dir), "utf8"), s: Story = JSON.parse(text);
  const why = (w: Why) => { assert.ok(w.why); assert.equal(!w.source, !w.where, w.why); if (w.source) assert.ok(SOURCES[w.source], w.source); };

  test(`${file}: messages are in order and inside the six hours`, () => {
    const at = s.messages.map((m) => toMs(m.at));
    assert.ok(at.length >= 3 && at.every((t) => t !== null));
    assert.deepEqual(at, at.toSorted((a, b) => a! - b!));
    for (const n of [s.expected.noticed.is, ...s.expected.noticed.alsoFine ?? []]) assert.equal(clock(toMs(n)!, at.at(-1)!).state, "running", n);
  });
  test(`${file}: the expected answers agree with the rules`, () => {
    const { kind, yes, decision, noticed } = s.expected;
    const points = Object.fromEntries(POINTS.map((p) => [p.id, yes.includes(p.id) ? "yes" : "no"])) as Points;
    for (const k of [kind.is, ...kind.alsoFine ?? []]) assert.ok(KINDS.includes(k), k);
    assert.equal(decide(kind.is, points).answer, decision.is);
    if (decision.is === "report") for (const k of kind.alsoFine ?? []) assert.equal(decide(k, points).answer, "report", k);
    [kind, decision, noticed, ...s.lessons].forEach(why);
  });
  test(`${file}: facts name real boxes and real messages`, () => {
    for (const id of Object.keys(s.you)) assert.ok(field(id), id);
    assert.ok(s.facts.some((f) => f.field === "description"));
    for (const f of s.facts) assert.ok(field(f.field) && f.value && Number.isInteger(f.known) && f.known >= 0 && f.known <= s.messages.length, f.field);
  });
  test(`${file}: only made-up names and addresses`, () => {
    for (const ip of text.match(/\b\d{1,3}(\.\d{1,3}){3}\b/g) ?? []) assert.match(ip, /^(192\.0\.2|198\.51\.100|203\.0\.113)\./);
    for (const host of text.match(/[\w.-]+\.(com|net|org|in|io)\b/g) ?? []) assert.match(host, /(^|\.)example\.(com|net|org)$/, host);
    assert.doesNotMatch(text.replaceAll("00000 00000", ""), /\b[6-9]\d{9}\b|\b\d{5} \d{5}\b/);
  });
}
