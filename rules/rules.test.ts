import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { clock, day, formTime, fromMs, HOUR, length, time, toMs } from "./clock.ts";
import { decide } from "./decide.ts";
import { KINDS, POINTS, TYPES, type Kind, type PointId, type Points, type Yes } from "./list.ts";
import { alsoOwed } from "./others.ts";
import { SOURCES } from "./sources.ts";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
interface Case { what: string; type: Kind; yes?: PointId[]; no?: PointId[]; answer: string; from: string }
const cases: Case[] = JSON.parse(read("./cases.json"));
const points = (c: Pick<Case, "yes" | "no">): Points =>
  Object.fromEntries(POINTS.map(({ id }) => [id, c.yes?.includes(id) ? "yes" : c.no?.includes(id) ? "no" : "unsure"])) as Points;

test("every case gets the answer written from the official text", () => {
  assert.ok(cases.length >= 30);
  for (const c of cases) assert.equal(decide(c.type, points(c)).answer, c.answer, c.what);
});
test("the cases use each of the 20 types", () => {
  for (const t of TYPES) assert.ok(cases.some((c) => c.type === t.id), t.id);
});
test("the 20 types match the official list word for word", () => {
  assert.deepEqual(TYPES.map((t) => `${t.id}. ${t.official}`), read("./official/annexure-1.txt").trim().split(/\r?\n/));
});

const ANSWERS: Yes[] = ["yes", "no", "unsure"];
test("a listed type is never called unlisted, and no wording says not to report", () => {
  for (const kind of KINDS) for (const data of ANSWERS) for (const scale of ANSWERS) for (const pub of ANSWERS) for (const safety of ANSWERS) {
    const d = decide(kind, { data, scale, public: pub, safety });
    if (kind !== "none") assert.notEqual(d.answer, "not-listed");
    if (data === "yes") assert.equal(d.answer, "report");
    assert.ok(d.reasons.length > 0);
    for (const r of d.reasons) {
      assert.doesNotMatch(r.text, /(do not|don't|no) need to report/i);
      if (r.source) assert.ok(SOURCES[r.source] && r.where);
    }
  }
});

const T = (s: string) => toMs(s)!;
test("six hours, across midnight, month end, new year and a leap day", () => {
  for (const [from, to] of [["2026-02-10T09:12", "2026-02-10T15:12"], ["2026-02-10T20:30", "2026-02-11T02:30"], ["2026-04-30T22:00", "2026-05-01T04:00"], ["2026-12-31T23:59", "2027-01-01T05:59"], ["2028-02-28T19:00", "2028-02-29T01:00"]] as const) {
    const c = clock(T(from), T(from));
    assert.ok(c.state === "running");
    assert.equal(fromMs(c.due), to);
  }
});
test("running, exactly due, late and in the future", () => {
  const n = T("2026-02-10T09:00");
  assert.deepEqual(clock(n, n + 6 * HOUR), { state: "running", due: n + 6 * HOUR, gap: 0 });
  assert.deepEqual(clock(n, n + 7.5 * HOUR), { state: "late", due: n + 6 * HOUR, gap: 1.5 * HOUR });
  assert.deepEqual(clock(n, n - HOUR), { state: "future" });
});
test("typed time is Indian time on any computer", () => {
  const zone = process.env.TZ;
  for (const tz of ["Asia/Kolkata", "America/New_York", "Pacific/Auckland", "UTC"]) {
    process.env.TZ = tz;
    assert.equal(new Date(T("2026-03-29T01:30")).toISOString(), "2026-03-28T20:00:00.000Z");
    assert.equal(time(T("2026-03-29T01:30")), "01:30");
  }
  if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone;
});
test("impossible and unfinished times are refused", () => {
  for (const bad of ["", "2026-02-31T10:00", "2026-02-10T25:00", "2026-02-10", "soon"]) assert.equal(toMs(bad), null, bad);
});
test("times in words", () => {
  assert.equal(formTime(T("2026-02-10T09:05")), "10/02/2026 09:05 IST");
  assert.equal(day(T("2026-02-10T00:01")), "10 February 2026");
  assert.deepEqual([0, 59, 60, 218, 1440, 3000].map((m) => length(m * 60_000)), ["0 min", "59 min", "1 h", "3 h 38 min", "1 day", "2 days 2 h"]);
});

test("others: SEBI gets two deadlines, and the data rule says when it starts", () => {
  const n = T("2026-12-27T14:10");
  assert.match(alsoOwed("sebi", n, n).text, /by 20:10 on 27 December 2026.*by 14:10 on 28 December 2026/);
  assert.match(alsoOwed("bank", null, n).text, /within 6 hours of detection\./);
  assert.match(alsoOwed("personal", n, n).text, /not in force yet/);
  assert.match(alsoOwed("personal", n, T("2027-06-01T00:00")).text, /Check that it has/);
});

test("the watched documents are the ones the page cites, read on the same day", () => {
  const last = JSON.parse(read("./official/read.json"));
  assert.deepEqual(Object.keys(last.sha256).sort(), Object.values(SOURCES).map((s) => s.url).filter((u) => u.includes("cert-in.org.in")).sort());
  for (const s of Object.values(SOURCES)) if (s.url in last.sha256) assert.equal(s.read, last.read);
});
