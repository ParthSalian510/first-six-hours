/**
 * Compares CERT-In's documents with the copies a person last read. Prints what differs, for an issue.
 * It never changes a rule: a person has to read the new text first.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const last: { read: string; page: string; listed: string[]; sha256: Record<string, string> } = JSON.parse(readFileSync(new URL("../rules/official/read.json", import.meta.url), "utf8"));

async function get(url: string): Promise<Buffer> {
  let why: unknown;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20_000), headers: { "user-agent": "first-six-hours rule check" } });
      if (!r.ok) throw new Error(`answered ${r.status}`);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) { why = e; await new Promise((ok) => setTimeout(ok, 1500)); }
  }
  throw why;
}
const said = (e: unknown) => { const x = e as Error & { cause?: { code?: string } }; return x.cause?.code ?? x.message; };

const found = (await Promise.all([
  ...Object.entries(last.sha256).map(async ([url, sum]) => {
    try {
      const file = await get(url);
      if (file.subarray(0, 5).toString() !== "%PDF-") return `- Not a PDF any more: ${url}`;
      return createHash("sha256").update(file).digest("hex") === sum ? null : `- Changed: ${url}`;
    } catch (e) { return `- Could not be read (${said(e)}): ${url}`; }
  }),
  (async () => {
    try {
      const html = (await get(last.page)).toString("latin1");
      const now = [...new Set([...html.matchAll(/href="([^"]+\.pdf)"/gi)].map((m) => m[1]!).filter((h) => /direction|70B/i.test(h)))].sort();
      const more = now.filter((h) => !last.listed.includes(h)), less = last.listed.filter((h) => !now.includes(h));
      return [...more.map((h) => `- New on the Directions page: ${h}`), ...less.map((h) => `- Gone from the Directions page: ${h}`)].join("\n") || null;
    } catch (e) { return `- Could not be read (${said(e)}): ${last.page}`; }
  })(),
])).filter(Boolean);

if (found.length) {
  console.log(`CERT-In's documents are not the same as on ${last.read}, when a person last read them.\n\n${found.join("\n")}\n\nPlease read them, correct \`rules/\` if needed, and then update \`rules/official/read.json\` and the dates in \`rules/sources.ts\`. If a document could only not be reached, open it by hand.`);
  process.exitCode = 1;
} else console.log(`All of CERT-In's documents are the same as on ${last.read}.`);
