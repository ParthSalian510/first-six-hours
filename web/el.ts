import { SOURCES, type Reason } from "../rules/sources.ts";

type Child = Node | string | false | null | undefined;
type Props<T> = { [K in keyof T]?: T[K] | undefined } & { class?: string; for?: string; aria?: Record<string, string> };

/** Text always goes in as text, never as HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props<HTMLElementTagNameMap[K]> = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  const { class: cls, for: target, aria, ...rest } = props as Record<string, unknown> & { aria?: Record<string, string> };
  if (cls) node.className = cls as string;
  if (target) node.setAttribute("for", target as string);
  for (const [k, v] of Object.entries(aria ?? {})) node.setAttribute(k === "role" ? k : `aria-${k}`, v);
  Object.assign(node, Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)));
  node.append(...kids.filter((k): k is Node | string => k !== false && k !== null && k !== undefined));
  return node;
}

/** A reason with its source, or with "our advice" when no official text says it. */
export const reason = (r: Reason): HTMLLIElement => el("li", {}, r.text, " ", cite(r));
export function cite(r: Omit<Reason, "text">): HTMLElement {
  if (!r.source) return el("span", { class: "cite" }, "Our advice, not a rule.");
  const s = SOURCES[r.source];
  return el("a", { class: "cite", href: s.url, rel: "noreferrer", target: "_blank" }, `${s.name}, ${r.where}`);
}
