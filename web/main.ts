import { day, fromMs, HOUR, time, toMs } from "../rules/clock.ts";
import { emptyDraft, type Book } from "../rules/draft.ts";
import { MAX_FILE, open, save } from "../rules/file.ts";
import { SOURCES } from "../rules/sources.ts";
import { desk } from "./desk.ts";
import { el } from "./el.ts";
import { practise, STORIES } from "./practise.ts";
import { strip } from "./strip.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const main = $("main"), problem = $("problem"), file = $<HTMLInputElement>("file");
let unsaved = false, tick = () => {};

function show(node: HTMLElement): void {
  problem.hidden = true;
  main.replaceChildren(node);
  scrollTo(0, 0);
  main.focus({ preventScroll: true });
}
const mayLeave = () => !unsaved || confirm("Your report is not saved. Leave it?");

function home(): void {
  unsaved = false;
  const hero = el("section", { class: "hero" });
  const begin = el("button", { type: "button", class: "main", onclick: () => real({ draft: emptyDraft(), sent: [] }) }, "I have an incident now");
  const title = el("h1"), band = el("div");
  hero.append(title, el("p", { class: "lead" }, "India gives organisations six hours to tell CERT-In about a cyber incident. Practise on a made-up one while things are calm. When it is real, write the report here."),
    el("div", { class: "actions" }, begin, el("a", { href: "#practise", class: "button" }, "Practise first")), band);
  let shown = "";
  tick = () => {
    const now = Date.now(), t = time(now + 6 * HOUR);
    if (t === shown) return;
    shown = t;
    title.replaceChildren("Notice it now, ", el("span", {}, `report by ${t}.`));
    band.replaceChildren(strip(now, now, false));
  };
  tick();
  show(el("div", { class: "home" }, hero,
    el("section", { class: "practise", id: "practise", tabIndex: -1 }, el("h2", {}, "Practise"),
      el("p", {}, "Allow about ten minutes for each. Messages arrive, the clock moves, and you decide when to report and what to say. Everything in them is made up."),
      el("ul", {}, ...STORIES.map((s) => el("li", {}, el("button", { type: "button", onclick: () => { unsaved = false; tick = () => {}; practise(s, show, home); } }, el("strong", {}, s.title), el("span", {}, s.about))))),
      el("p", { class: "who" }, "The rule covers companies, small firms, service providers, data centres and government bodies. It does not cover private citizens."))));
}

function real(book: Book): void {
  unsaved = false;
  const saveNow = () => {
    const url = URL.createObjectURL(new Blob([save(book)], { type: "application/json" }));
    el("a", { href: url, download: `incident-${(book.draft.noticed || fromMs(Date.now())).slice(0, 10)}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    unsaved = false;
    note.textContent = "Saved as a file on this computer. Anyone who can open the file can read it.";
  };
  const note = el("span", { class: "help", aria: { role: "status" } }, "Nothing is kept unless you save it.");
  const d = desk({
    book, now: () => Date.now(), practice: false,
    changed: () => { unsaved = true; note.textContent = "Not saved."; },
    sent: () => { book.sent.push({ at: fromMs(Date.now()), draft: structuredClone(book.draft) }); unsaved = true; note.textContent = "Not saved. Save it now, so you can write the follow-up later."; d.refresh(); },
  });
  d.node.querySelector(".side")!.append(el("div", { class: "keep" }, el("button", { type: "button", onclick: saveNow }, "Save to a file"), note));
  tick = d.refresh;
  show(d.node);
}

$("open").addEventListener("click", () => file.click());
file.addEventListener("change", async () => {
  const f = file.files?.[0];
  file.value = "";
  if (!f || !mayLeave()) return;
  try {
    if (f.size > MAX_FILE) throw new Error("This file is too big to be a saved report.");
    real(open(await f.text()));
  } catch (e) { problem.textContent = (e as Error).message; problem.hidden = false; }
});
$("home-link").addEventListener("click", (e) => { e.preventDefault(); if (mayLeave()) home(); });
// Paper shows the report, whichever question is open.
addEventListener("beforeprint", () => { const r = document.querySelector<HTMLDetailsElement>(".step:last-child"); if (r) r.open = true; });
addEventListener("beforeunload", (e) => { if (unsaved) e.preventDefault(); });
$("read").textContent = day(toMs(`${Object.values(SOURCES).map((s) => s.read).sort()[0]}T00:00`)!);
if (location.protocol === "file:") $("keep").hidden = true;
setInterval(() => tick(), 15_000);
home();
