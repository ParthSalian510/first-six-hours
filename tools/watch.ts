/**
 * Compares CERT-In's documents with the copies a person last read. Prints what differs, for an issue.
 * It never changes a rule: a person has to read the new text first.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const last: { read: string; page: string; listed: string[]; sha256: Record<string, string> } = JSON.parse(readFileSync(new URL("../rules/official/read.json", import.meta.url), "utf8"));

const PIECE = 64 * 1024;

/** One request, tried up to four times. */
async function ask(url: string, range?: string): Promise<{ status: number; total: number; body: Buffer }> {
  let why: unknown;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20_000), headers: { "user-agent": "first-six-hours rule check", ...(range && { range }) } });
      if (!r.ok) throw new Error(`answered ${r.status}`);
      return { status: r.status, total: Number(/\/(\d+)$/.exec(r.headers.get("content-range") ?? "")?.[1]), body: Buffer.from(await r.arrayBuffer()) };
    } catch (e) { why = e; await new Promise((ok) => setTimeout(ok, 1500)); }
  }
  throw why;
}

const get = async (url: string) => (await ask(url)).body;

/** A document, in small pieces: from GitHub the site is too slow to send a large file in one go. */
async function getFile(url: string): Promise<Buffer> {
  const first = await ask(url, `bytes=0-${PIECE - 1}`);
  if (first.status !== 206) return first.body;
  if (!first.total) throw new Error("did not say how long the file is");
  const parts = [first.body];
  for (let at = first.body.length; at < first.total;) {
    const next = await ask(url, `bytes=${at}-${Math.min(at + PIECE, first.total) - 1}`);
    if (next.status !== 206 || next.total !== first.total || !next.body.length) throw new Error("the file changed while it was being read");
    parts.push(next.body);
    at += next.body.length;
  }
  return Buffer.concat(parts);
}
const said = (e: unknown) => { const x = e as Error & { cause?: { code?: string } }; return x.cause?.code ?? x.message; };

/** One at a time: the site is slow, and several at once made it time out. */
const changed: string[] = [], missed: string[] = [];
for (const [url, sum] of Object.entries(last.sha256)) {
  try {
    const file = await getFile(url);
    if (file.subarray(0, 5).toString() !== "%PDF-") changed.push(`- Not a PDF any more: ${url}`);
    else if (createHash("sha256").update(file).digest("hex") !== sum) changed.push(`- Changed: ${url}`);
  } catch (e) { missed.push(`- ${url} (${said(e)})`); }
}
try {
  const html = (await get(last.page)).toString("latin1");
  const now = [...new Set([...html.matchAll(/href="([^"]+\.pdf)"/gi)].map((m) => m[1]!).filter((h) => /direction|70B/i.test(h)))].sort();
  if (!now.length) missed.push(`- ${last.page} (it opened, but listed no documents)`);
  else changed.push(...now.filter((h) => !last.listed.includes(h)).map((h) => `- New on the Directions page: ${h}`), ...last.listed.filter((h) => !now.includes(h)).map((h) => `- Gone from the Directions page: ${h}`));
} catch (e) { missed.push(`- ${last.page} (${said(e)})`); }

if (changed.length) console.log(`These are not the same as on ${last.read}, when a person last read them:\n\n${changed.join("\n")}\n\nPlease read them, correct \`rules/\` if needed, and then update \`rules/official/read.json\` and the dates in \`rules/sources.ts\`.\n`);
if (missed.length) console.log(`These could not be opened, so nobody knows whether they have changed. Please open them by hand:\n\n${missed.join("\n")}\n`);
if (changed.length || missed.length) process.exitCode = 1;
else console.log(`All of CERT-In's documents are the same as on ${last.read}.`);
