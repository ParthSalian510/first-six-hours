import { formTime, length, LIMIT, time, toMs } from "../rules/clock.ts";
import { decide } from "../rules/decide.ts";
import { emptyDraft, FIELDS, type Book } from "../rules/draft.ts";
import { typeOf, type Kind } from "../rules/list.ts";
import type { Story, Why } from "../practice/story.ts";
import { desk } from "./desk.ts";
import { cite, el } from "./el.ts";

const files = import.meta.glob<Story>("../practice/*.json", { eager: true, import: "default" });
export const STORIES = Object.keys(files).sort().map((f) => files[f]!);
const DECIDED = { report: "Report within six hours", ask: "Ask whoever decides on compliance", "not-listed": "Not on the list" } as const;

export function practise(story: Story, show: (n: HTMLElement) => void, leave: () => void): void {
  const book: Book = { draft: emptyDraft(), sent: [] };
  Object.assign(book.draft.fields, story.you);
  let step = 0;
  const now = () => toMs(story.messages[step]!.at)!;
  const log = el("ol", { class: "messages", aria: { live: "polite" } });
  const older = el("ol", { class: "messages" }), count = el("summary"), earlier = el("details", { class: "earlier", hidden: true }, count, older);
  const next = el("button", { type: "button", class: "next second", onclick: () => { step++; say(); d.refresh(); } });
  const left = el("span", { class: "help" });
  const say = () => {
    const m = story.messages[step]!, more = story.messages.length - step - 1;
    if (step) {
      older.append(log.lastElementChild!);
      count.textContent = step === 1 ? "1 earlier message" : `${step} earlier messages`;
      earlier.hidden = false;
    }
    log.append(el("li", {}, el("p", { class: "from" }, el("time", {}, time(toMs(m.at)!)), " ", m.from), el("p", {}, m.text)));
    next.hidden = more === 0;
    if (more) next.textContent = `What happens next? (${time(toMs(story.messages[step + 1]!.at)!)})`;
    left.textContent = more ? "You can send the report at any point." : "That is all you will hear for now. Finish the report and send it.";
  };
  const before = el("section", { class: "story" }, el("h2", {}, story.title), el("p", {}, story.scene), earlier, log, el("div", { class: "actions" }, next, left));
  const d = desk({ book, now, practice: true, before, changed: () => {}, sent: () => show(compare(story, book, step, leave)) });
  say();
  show(d.node);
}

/** On a phone the heading row is gone, so each cell carries its own heading. */
function cell(of: string, ...kids: (string | Node)[]): HTMLElement {
  const td = el("td", {}, ...kids);
  td.dataset.of = of;
  return td;
}
const kindName = (k: Kind | "") => typeOf(k)?.plain ?? (k === "none" ? "None of these" : k === "unsure" ? "Not sure" : "Nothing chosen");

function compare(story: Story, book: Book, step: number, leave: () => void): HTMLElement {
  const d = book.draft, e = story.expected, sent = toMs(story.messages[step]!.at)!;
  const was = (t: string) => { const ms = toMs(t); return ms === null ? "Not set" : formTime(ms).replace(" IST", ""); };
  const mine = d.kind ? decide(d.kind, d.points).answer : null;
  const row = (what: string, yours: string, ours: string, same: boolean, fine: boolean, why: Why) => el("li", {},
    el("h3", {}, what),
    el("dl", {}, el("div", {}, el("dt", {}, "You said"), el("dd", {}, yours)), el("div", {}, el("dt", {}, "We would say"), el("dd", {}, ours))),
    el("p", {}, same ? "The same. " : fine ? "Yours can be defended too. " : "", why.why, " ", cite(why)));

  const due = toMs(e.noticed.is)! + LIMIT, spare = due - sent;
  const unread = story.messages.length - step - 1;
  return el("div", { class: "compare" },
    el("h1", { tabIndex: -1 }, `You sent it at ${time(sent)}, with ${length(spare)} left.`),
    el("p", { class: "lead" }, `${unread ? `There ${unread === 1 ? "was one more message" : `were ${unread} more messages`} to come, and you did not have to wait for ${unread === 1 ? "it" : "them"}. ` : ""}There is no score. Compare your answers with ours, and look at the source where you disagree.`),
    el("ul", { class: "rows" },
      row("When the clock started", was(d.noticed), was(e.noticed.is), d.noticed === e.noticed.is, !!e.noticed.alsoFine?.includes(d.noticed), e.noticed),
      row("The kind of incident", kindName(d.kind), kindName(e.kind.is), d.kind === e.kind.is, !!d.kind && !!e.kind.alsoFine?.includes(d.kind), e.kind),
      row("Does it count?", mine ? DECIDED[mine] : "Not answered", DECIDED[e.decision.is], mine === e.decision.is, !!mine && !!d.kind && !!e.kind.alsoFine?.includes(d.kind) && mine === "ask", e.decision)),
    el("h2", {}, "What you could know by then"),
    el("p", { class: "help" }, "“Not known yet” is a good answer when it is true."),
    el("div", { class: "scroll", tabIndex: 0, aria: { role: "region", label: "What you could know by then" } }, el("table", {},
      el("thead", {}, el("tr", {}, el("th", {}, "Question"), el("th", {}, "You wrote"), el("th", {}, "In the story"))),
      el("tbody", {}, ...story.facts.map((f) => {
        const wrote = d.fields[f.field].trim(), shown = f.field === "began" && wrote ? was(wrote) : wrote;
        const when = f.known === 0 ? "Never learned in this story" : f.known <= step + 1 ? `Known at ${time(toMs(story.messages[f.known - 1]!.at)!)}` : `Not known until ${time(toMs(story.messages[f.known - 1]!.at)!)}`;
        return el("tr", {}, el("th", { scope: "row" }, FIELDS.find((x) => x.id === f.field)!.ask), cell("You wrote", shown || "Not known yet"), cell("In the story", f.value, el("span", { class: "help" }, when)));
      })))),
    el("h2", {}, "Worth remembering"),
    el("ul", { class: "reasons" }, ...story.lessons.map((l) => el("li", {}, l.why, " ", cite(l)))),
    el("div", { class: "actions" }, el("button", { type: "button", class: "main", onclick: leave }, "Try another")));
}
