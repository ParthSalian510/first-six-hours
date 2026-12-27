import { fromMs, toMs } from "../rules/clock.ts";
import { decide } from "../rules/decide.ts";
import { FIELDS, type Book, type Field, type FieldId } from "../rules/draft.ts";
import { POINTS, TYPES, type Kind, type Yes } from "../rules/list.ts";
import { alsoOwed, OTHERS } from "../rules/others.ts";
import { changes, followUp, write, type Letter } from "../rules/report.ts";
import { MAIL, PHONE } from "../rules/sources.ts";
import { el, reason } from "./el.ts";
import { inWords, strip } from "./strip.ts";

export interface Desk {
  node: HTMLElement;
  /** Draws the clock, the answer and the report again. The boxes are left alone, so typing is never lost. */
  refresh(): void;
}
interface Options { book: Book; now: () => number; changed(): void; sent(): void; practice: boolean; before?: Node }

const ANSWERS = {
  report: "Yes. Report it within six hours.",
  ask: "Not certain. Ask whoever decides on compliance, and do it now.",
  "not-listed": "It is not on the list.",
} as const;
const PARTS = [["what", "What happened"], ["you", "Who is reporting"], ["system", "The affected system"], ["more", "What else you have"]] as const;

export function desk(o: Options): Desk {
  const { book } = o, d = book.draft;
  const touch = () => { o.changed(); refresh(); };

  const clockBox = el("div", { class: "clock" });
  const noticed = el("input", { type: "datetime-local", id: "noticed", value: d.noticed, oninput: () => { d.noticed = noticed.value; touch(); } });
  const toldBy = el("input", { type: "text", id: "toldBy", value: d.toldBy, autocomplete: "off", oninput: () => { d.toldBy = toldBy.value; touch(); } });
  const nowButton = el("button", { type: "button", onclick: () => { noticed.value = d.noticed = fromMs(o.now()); touch(); } }, o.practice ? "Use the story's time" : "Now");

  const kind = el("select", { id: "kind", onchange: () => { d.kind = kind.value as Kind | ""; touch(); } },
    el("option", { value: "" }, "Choose the closest"),
    ...TYPES.map((t) => el("option", { value: t.id }, t.plain)),
    el("option", { value: "none" }, "None of these"), el("option", { value: "unsure" }, "Not sure"));
  kind.value = d.kind;
  const radios = POINTS.map((p) => el("fieldset", { class: "point" }, el("legend", {}, p.ask), p.help && el("p", { class: "help" }, p.help),
    el("div", { class: "choices" }, ...(["yes", "no", "unsure"] as Yes[]).map((v) => el("label", {},
      el("input", { type: "radio", name: `point-${p.id}`, value: v, checked: d.points[p.id] === v, onchange: () => { d.points[p.id] = v; touch(); } }), v === "unsure" ? "Not sure" : v === "yes" ? "Yes" : "No")))));
  const answer = el("div", { class: "answer", aria: { live: "polite" } });

  const owedList = el("ul", { class: "reasons" });
  const owed = OTHERS.map((x) => el("label", {}, el("input", { type: "checkbox", checked: d.owed.includes(x.id), onchange: (e) => {
    d.owed = (e.target as HTMLInputElement).checked ? [...d.owed, x.id] : d.owed.filter((id) => id !== x.id); touch();
  } }), x.ask));

  const report = el("pre", { id: "report", tabIndex: 0, aria: { label: "Your report", role: "region" } });
  const subject = el("p", { class: "subject" });
  const said = el("span", { class: "said", aria: { role: "status" } });
  let letter: Letter;
  const copy = async (text: string, node: Node, done: string) => {
    try { await navigator.clipboard.writeText(text); said.textContent = done; }
    catch { getSelection()?.selectAllChildren(node); said.textContent = "Selected. Press Ctrl+C or Cmd+C to copy."; }
  };
  const markSent = el("button", { type: "button", class: o.practice ? "main" : "", onclick: () => o.sent() }, o.practice ? "Send it, and see how you did" : "I have sent this");
  const sentNote = el("p", { class: "help" }), missing = el("p", { class: "missing" });

  const box = (f: Field): HTMLElement => {
    const id = f.id as FieldId, set = (v: string) => { d.fields[id] = v; touch(); }, help = f.help ? `${f.id}-help` : undefined;
    const aria: Record<string, string> = help ? { describedby: help } : {};
    const input = f.choices ? el("select", { id: `f-${id}`, aria, onchange: (e) => set((e.target as HTMLSelectElement).value) }, el("option", { value: "" }, "Not said"), ...f.choices.map((c) => el("option", { value: c }, c)))
      : f.long ? el("textarea", { id: `f-${id}`, rows: id === "description" ? 5 : 3, aria, oninput: (e) => set((e.target as HTMLTextAreaElement).value) })
      : el("input", { type: f.when ? "datetime-local" : "text", id: `f-${id}`, autocomplete: "off", aria, oninput: (e) => set((e.target as HTMLInputElement).value) });
    input.value = d.fields[id];
    return el("div", { class: f.long ? "box wide" : "box" }, el("label", { for: `f-${id}` }, f.ask), f.help && el("p", { class: "help", id: help }, f.help), input);
  };
  const part = ([id, title]: (typeof PARTS)[number]) => {
    const boxes = el("div", { class: "boxes" }, ...FIELDS.filter((f) => f.part === id).map(box));
    return id === "what" ? el("section", {}, el("h2", {}, title), boxes) : el("details", { open: id === "you" && !o.practice }, el("summary", {}, title), boxes);
  };

  const node = el("div", { class: "desk" }, clockBox,
    el("div", { class: "columns" },
      el("div", { class: "asks" },
        o.before,
        !o.practice && el("p", { class: "warn" }, "Do not write this on a computer that may be affected. Whoever is inside it could read along."),
        el("section", {}, el("h2", {}, "When did you notice?"),
          el("p", { class: "help" }, "The first moment you noticed, or were told. Not when you were sure, and not when it began. If two times are possible, the earlier one is safer."),
          el("div", { class: "boxes" },
            el("div", { class: "box wide" }, el("label", { for: "noticed" }, "Date and time, in India"), el("div", { class: "with" }, noticed, nowButton)),
            el("div", { class: "box wide" }, el("label", { for: "toldBy" }, "If someone told you, who?"), toldBy))),
        el("section", {}, el("h2", {}, "Does it count?"),
          el("div", { class: "box wide" }, el("label", { for: "kind" }, "What kind of incident is it?"), kind),
          ...radios, answer),
        ...PARTS.map(part),
        el("details", {}, el("summary", {}, "Who else you may owe a report"), el("div", { class: "choices" }, ...owed), owedList,
          el("p", { class: "help" }, "Insurers, listed companies and other firms under RBI have rules of their own that are not covered here."))),
      el("section", { class: "sheet", aria: { labelledby: "report-title" } },
        el("h2", { id: "report-title" }, "Your report"),
        el("p", { class: "to" }, "Email it to ", el("strong", {}, MAIL), ` or phone ${PHONE}.`),
        subject, report, missing,
        el("div", { class: "actions" },
          o.practice && markSent,
          el("button", { type: "button", class: o.practice ? "" : "main", onclick: () => copy(letter.text, report, "Report copied.") }, "Copy the report"),
          el("button", { type: "button", onclick: () => copy(letter.subject, subject, "Subject copied.") }, "Copy the subject"),
          el("button", { type: "button", onclick: () => print() }, "Print"), !o.practice && markSent, said),
        sentNote)));

  let lastAnswer = "", lastStrip = "";
  function refresh(): void {
    const now = o.now(), at = toMs(d.noticed), words = inWords(at, now);
    const key = JSON.stringify([words, at]);
    if (key !== lastStrip) {
      lastStrip = key;
      clockBox.replaceChildren(el("h1", { class: words.late ? "late" : "" }, words.main), el("p", {}, words.more), strip(at !== null && at <= now + 60_000 ? at : now, now, at !== null));
    }
    if (d.kind) {
      const r = decide(d.kind, d.points), text = JSON.stringify(r);
      if (text !== lastAnswer) answer.replaceChildren(el("p", { class: "verdict" }, ANSWERS[r.answer]), el("ul", { class: "reasons" }, ...r.reasons.map(reason)));
      lastAnswer = text;
    } else { answer.replaceChildren(); lastAnswer = ""; }
    owedList.replaceChildren(...d.owed.map((id) => reason(alsoOwed(id, at, now))));

    const gone = ([["name", "your name"], ["phone", "a phone number"], ["description", "what happened"]] as const).filter(([id]) => !d.fields[id].trim()).map(([, w]) => w);
    missing.textContent = gone.length ? `Before you send it, add ${gone.join(gone.length > 2 ? ", " : " and ").replace(/, ([^,]*)$/, " and $1")}.` : "";
    const last = book.sent.at(-1);
    letter = last ? followUp(last, d) : write(d);
    subject.textContent = `Subject: ${letter.subject}`;
    report.textContent = letter.text;
    if (last) {
      const n = changes(last.draft, d).length;
      sentNote.textContent = `You sent a report at ${last.at.slice(11)} on ${last.at.slice(8, 10)}/${last.at.slice(5, 7)}. This is the follow-up. ${n ? `${n} ${n === 1 ? "line has" : "lines have"} changed since.` : "Nothing has changed since."}`;
    } else sentNote.textContent = o.practice ? "Nothing is really sent." : "This page cannot send it. After you email it, press “I have sent this” and save the file. Open it later to write the follow-up.";
  }
  refresh();
  return { node, refresh };
}
