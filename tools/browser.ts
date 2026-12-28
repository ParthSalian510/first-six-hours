/**
 * Opens the built page in a real Chrome and uses it. Fails if the page makes any connection.
 * Usage: node tools/browser.ts [folder for pictures]. Set CHROME to use another browser.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { emptyDraft } from "../rules/draft.ts";
import { save } from "../rules/file.ts";

const page = new URL("../dist/first-six-hours.html", import.meta.url), html = readFileSync(page);
const pictures = process.argv[2];
if (pictures) mkdirSync(pictures, { recursive: true });
const chrome = [process.env.CHROME, "/usr/bin/google-chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) => p && existsSync(p));
if (!chrome) throw new Error("Chrome not found. Set CHROME to its path.");

const asked: string[] = [];
const server = createServer((q, r) => { asked.push(q.url!); r.setHeader("content-type", "text/html; charset=utf-8"); r.end(html); });
await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
const site = `http://127.0.0.1:${(server.address() as { port: number }).port}/`;

const profile = mkdtempSync(join(tmpdir(), "six-hours-"));
const child = spawn(chrome, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "--disable-background-networking", "--disable-component-update", ...(process.env.CI ? ["--no-sandbox"] : []), "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const address = await new Promise<string>((ok, no) => {
  let out = "";
  child.stderr.on("data", (b) => { out += b; const m = /ws:\/\/\S+/.exec(out); if (m) ok(m[0]); });
  child.on("exit", () => no(new Error(`Chrome stopped: ${out}`)));
  setTimeout(() => no(new Error("Chrome did not start")), 20_000).unref();
});

const ws = new WebSocket(address);
await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
let id = 0;
const waiting = new Map<number, { ok(v: any): void; no(e: Error): void }>();
const heard: { method: string; params: any; sessionId?: string }[] = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data as string);
  if (!m.id) { heard.push(m); if (m.method === "Page.javascriptDialogOpening") void send("Page.handleJavaScriptDialog", { accept: true }, m.sessionId); return; }
  const w = waiting.get(m.id)!;
  waiting.delete(m.id);
  if (m.error) w.no(new Error(m.error.message)); else w.ok(m.result);
};
function send(method: string, params: object = {}, sessionId?: string): Promise<any> {
  return new Promise((ok, no) => { waiting.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params, sessionId })); });
}

async function tab(url: string, { width = 1280, height = 900, zone = "", offline = false } = {}) {
  const { browserContextId } = await send("Target.createBrowserContext");
  const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const s = (m: string, p: object = {}) => send(m, p, sessionId);
  await Promise.all([s("Page.enable"), s("Runtime.enable"), s("Network.enable"), s("Log.enable")]);
  await s("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  if (zone) await s("Emulation.setTimezoneOverride", { timezoneId: zone });
  if (offline) await s("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  const run = async (code: string) => {
    const r = await s("Runtime.evaluate", { expression: `(async () => { ${HELP}; ${code} })()`, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  await s("Page.navigate", { url });
  for (let i = 0; i < 100 && !(await run("return !!document.querySelector('h1')")); i++) await new Promise((ok) => setTimeout(ok, 50));
  const mine = (method: string) => heard.filter((h) => h.sessionId === sessionId && h.method === method).map((h) => h.params);
  return {
    run, s,
    picture: async (name: string, full = false) => {
      if (!pictures) return;
      const { data } = await s("Page.captureScreenshot", { format: "png", captureBeyondViewport: full });
      writeFileSync(join(pictures, `${name}.png`), Buffer.from(data, "base64"));
    },
    requests: () => mine("Network.requestWillBeSent").map((p) => p.request.url as string).filter((u) => !/^(data|blob):/.test(u) && u !== url),
    errors: () => [...mine("Runtime.exceptionThrown").map((p) => p.exceptionDetails.exception?.description), ...mine("Log.entryAdded").filter((p) => p.entry.level === "error").map((p) => p.entry.text)],
  };
}
/** Small helpers that run inside the page. */
const HELP = `
  const $ = (q) => document.querySelector(q), all = (q) => [...document.querySelectorAll(q)];
  const press = (words) => { const b = all("button, a, summary").find((x) => x.textContent.includes(words) && !x.hidden); if (!b) throw new Error("No button: " + words); b.click(); };
  const set = (q, v) => { const n = $(q); if (!n) throw new Error("No box: " + q); n.value = v; n.dispatchEvent(new Event("input", { bubbles: true })); n.dispatchEvent(new Event("change", { bubbles: true })); };
  const pick = (p, v) => { const n = $('input[name="point-' + p + '"][value="' + v + '"]'); n.checked = true; n.dispatchEvent(new Event("change", { bubbles: true })); };
`;

const checks: [string, () => Promise<void>][] = [
  ["a real report, from the first page to the follow-up", async () => {
    const t = await tab(site);
    assert.match(await t.run("return $('h1').textContent"), /^Notice it now, report by \d\d:\d\d\.$/);
    await t.picture("home");
    await t.run(`press("I have an incident now"); press("Now"); set("#kind", "v"); pick("scale", "yes"); set("#f-organisation", "Example <b>Textiles</b>"); set("#f-description", "Files renamed. <img src=x onerror=alert(1)>");`);
    assert.match(await t.run("return $('h1').textContent + $('.clock p').textContent"), /^Report by \d\d:\d\d.*(6 h|5 h 59 min) left/);
    assert.match(await t.run("return $('.verdict').textContent"), /^Yes/);
    assert.match(await t.run("return $('.missing').textContent"), /add your name and a phone number\.$/);
    const report: string = await t.run("return $('#report').textContent");
    assert.ok(report.includes("Example <b>Textiles</b>") && report.includes("onerror=alert(1)"));
    assert.equal(await t.run("return all('#main img, #main b').length"), 0);
    await t.picture("real", true);
    await t.run(`press("I have sent this"); set("#f-ip", "192.0.2.10");`);
    assert.match(await t.run("return $('#report').textContent"), /WHAT HAS CHANGED\n\nIP address\n {2}Before: Not known yet\n {2}Now: 192\.0\.2\.10/);
    assert.deepEqual(t.requests(), []);
    assert.deepEqual(t.errors(), []);
  }],
  ["the page cannot send anything, even if its code tried", async () => {
    const t = await tab(site), before = asked.length;
    const got: string[] = await t.run(`
      const out = [];
      await fetch("/leak-fetch").then(() => out.push("fetch"), () => {});
      try { if (navigator.sendBeacon("/leak-beacon")) out.push("beacon said yes"); } catch {}
      await new Promise((ok) => { const i = new Image(); i.onload = () => { out.push("image"); ok(); }; i.onerror = ok; i.src = "/leak-image"; });
      await new Promise((ok) => { try { const w = new WebSocket(location.origin.replace("http", "ws")); w.onopen = () => { out.push("socket"); ok(); }; w.onerror = ok; } catch { ok(); } });
      await new Promise((ok) => { const x = document.createElement("script"); x.src = "/leak-script"; x.onload = () => { out.push("script"); ok(); }; x.onerror = ok; document.head.append(x); });
      return out;`);
    await t.run(`setTimeout(() => { const f = document.createElement("form"); f.action = "/leak-form"; document.body.append(f); f.submit(); }, 0);`);
    await new Promise((ok) => setTimeout(ok, 400));
    assert.deepEqual(got.filter((x) => x !== "beacon said yes"), []);
    assert.deepEqual(asked.slice(before).filter((u) => u.includes("leak")), []);
  }],
  ["every practice incident can be played to the end", async () => {
    const t = await tab(site), count: number = await t.run("return all('.practise li button').length");
    assert.ok(count >= 5);
    for (let i = 0; i < count; i++) {
      await t.run(`all('.practise li button')[${i}].click();`);
      if (i === 0) {
        await t.picture("practice-start");
        await t.run(`press("Use the story's time"); set("#toldBy", "Meera, accounts"); set("#kind", "v"); pick("scale", "yes"); set("#f-description", "Files on two servers, fs-01 and fs-02, are locked. A note asks for money. We do not know yet whether files were copied."); for (let n = 0; n < 3; n++) $(".story .next").click(); for (let n = 0; n < 2; n++) $(".step[open] .main").click(); document.activeElement.blur(); scrollTo(0, 0);`);
        await t.picture("readme");
      }
      await t.run(`press("Use the story's time"); set("#kind", "v"); while ($(".story .next:not([hidden])")) $(".story .next").click();`);
      if (i === 0) await t.picture("practice-end", true);
      await t.run(`press("Send it");`);
      const shown: string = await t.run("return $('.compare').innerText");
      assert.match(shown, /^You sent it at \d\d:\d\d, with .* left\./);
      assert.doesNotMatch(shown, /undefined|null|NaN|\[object/);
      if (i === 0) await t.picture("compare", true);
      await t.run(`press("Try another");`);
    }
    assert.deepEqual(t.requests(), []);
    assert.deepEqual(t.errors(), []);
  }],
  ["one question at a time, one red button, one message open", async () => {
    for (const [width, height] of [[1280, 900], [360, 740]] as const) for (const practice of [true, false]) {
      const t = await tab(site, { width, height });
      await t.run(practice ? "all('.practise li button')[0].click();" : 'press("I have an incident now");');
      const red = () => t.run("return all('#main button.main').filter((n) => n.checkVisibility()).map((n) => n.textContent).join('|')");
      const open = () => t.run("return all('.step[open] h2').map((n) => n.textContent).join('|')");
      assert.equal(await t.run("return !!$('.clock .strip')"), false, "no deadline before a time is set");
      if (practice) {
        const top = () => t.run("return Math.round($('.steps').getBoundingClientRect().top + scrollY)");
        await t.run("$('.story .next').click();");
        const second = await top();
        await t.run("$('.story .next').click(); $('.story .next').click();");
        assert.ok(Math.abs(await top() - second) <= 60, `the question moved from ${second} to ${await top()}`);
        assert.equal(await t.run("return all('.story li').filter((n) => n.checkVisibility()).length"), 1);
        assert.equal(await t.run("return $('.earlier summary').textContent"), "3 earlier messages");
      }
      await t.run(`set("#noticed", "2026-02-10T09:12"); set("#kind", "v"); pick("scale", "yes"); set("#f-description", "Files are locked."); set("#f-os", "Windows");`);
      const want = ["When did you notice?", "Does it count?", "What happened?", "The details", ...(practice ? [] : ["Who is reporting?"]), "Your report"];
      for (const title of want) {
        assert.equal(await open(), title);
        assert.equal(await red(), title !== "Your report" ? "Continue" : practice ? "Send it, and see how you did" : "Copy the report");
        const line = await t.run("return $('.step[open] summary').getBoundingClientRect().top");
        assert.ok(title === want[0] || (line >= 0 && line < height / 2 + 1), `${title} opens at ${line}`);
        if (title !== "Your report") { await t.run("$('.step[open] .main').click(); await new Promise((ok) => setTimeout(ok, 50));"); assert.equal(await t.run("return document.activeElement === $('.step[open] summary')"), true); }
      }
      assert.deepEqual(await t.run("return all('.now').map((n) => n.textContent)"), ["09:12", "Yes, within six hours", "Files are locked.", "1 filled in", ...(practice ? [] : [""]), ""]);
      await t.run("all('.step summary')[1].click(); await new Promise((ok) => setTimeout(ok, 50));");
      assert.equal(await open(), "Does it count?", "any question can be opened again");
      assert.deepEqual(t.errors(), []);
    }
  }],
  ["the saved copy works from a file with no internet", async () => {
    const t = await tab(pathToFileURL(join(import.meta.dirname, "../dist/first-six-hours.html")).href, { offline: true });
    await t.run(`press("I have an incident now"); set("#noticed", "2026-02-10T09:12"); set("#kind", "xii");`);
    assert.match(await t.run("return $('.clock').textContent"), /Report now.*ended at 15:12 on 10 February 2026/);
    assert.equal(await t.run("return $('#keep').hidden && document.fonts.check('16px \"Anek Latin\"')"), true);
    assert.deepEqual(t.requests(), []);
    assert.deepEqual(t.errors(), []);
  }],
  ["a computer in another time zone gets the same deadline", async () => {
    const t = await tab(site, { zone: "America/New_York" });
    await t.run(`press("I have an incident now"); set("#noticed", "2026-02-10T20:30"); set("#kind", "v");`);
    assert.match(await t.run("return $('.clock').textContent + $('#report').textContent"), /ended at 02:30 on 11 February 2026[^]*Detection date and time: 10\/02\/2026 20:30 IST/);
    await t.run(`set("#noticed", "2099-01-01T00:00");`);
    assert.match(await t.run("return $('h1').textContent"), /has not come yet/);
  }],
  ["a saved file opens, and a bad one is refused", async () => {
    const t = await tab(site), d = emptyDraft();
    d.noticed = "2026-02-10T09:12"; d.kind = "xi"; d.fields.name = "Meera";
    const give = async (text: string) => {
      const f = join(profile, "given.json");
      writeFileSync(f, text);
      const { root } = await t.s("DOM.getDocument"), { nodeId } = await t.s("DOM.querySelector", { nodeId: root.nodeId, selector: "#file" });
      await t.s("DOM.setFileInputFiles", { files: [f], nodeId });
      await new Promise((ok) => setTimeout(ok, 150));
    };
    await give("{}");
    assert.match(await t.run("return $('#problem').hidden ? '' : $('#problem').textContent"), /not saved by First Six Hours/);
    await give(save({ draft: d, sent: [{ at: "2026-02-10T14:00", draft: d }] }));
    assert.equal(await t.run("return $('#f-name').value + '|' + $('#kind').value + '|' + $('#noticed').value + '|' + $('#problem').hidden"), "Meera|xi|2026-02-10T09:12|true");
    assert.equal(await t.run("return $('.step[open] h2').textContent"), "Your report");
    assert.match(await t.run("return $('.subject').textContent"), /^Subject: Follow-up/);
  }],
  ["copy, print, and the warning before unsaved work is lost", async () => {
    const t = await tab(site);
    await t.run(`window.copied = []; Object.defineProperty(navigator, "clipboard", { value: { writeText: async (x) => { copied.push(x); } } }); press("I have an incident now"); set("#noticed", "2026-02-10T09:12"); set("#f-name", "Meera"); press("Your report"); press("Copy the report"); await new Promise((ok) => setTimeout(ok, 50));`);
    assert.equal(await t.run("return copied.length === 1 && copied[0].startsWith('To CERT-In,') && copied[0].includes('Meera')"), true);
    await t.s("Emulation.setEmulatedMedia", { media: "print" });
    assert.equal(await t.run("return $('.missing').offsetParent === null"), true);
    assert.deepEqual(await t.run("const r = $('#report'); return [r.offsetParent !== null, r.scrollHeight <= r.clientHeight + 1, all('input, select, textarea, button').filter((n) => n.offsetParent).length]"), [true, true, 0]);
    await t.s("Emulation.setEmulatedMedia", { media: "" });
    const { result } = await t.s("Runtime.evaluate", { expression: "const e = new Event('beforeunload', { cancelable: true }); dispatchEvent(e); e.defaultPrevented", returnByValue: true });
    assert.equal(result.value, true);
    const clean = await tab(site);
    assert.equal(await clean.run("const e = new Event('beforeunload', { cancelable: true }); dispatchEvent(e); return e.defaultPrevented"), false);
  }],
  ["phone: nothing is wider than the screen, and every box has a name", async () => {
    const t = await tab(site, { width: 360, height: 740 });
    const fits = async (where: string) => assert.equal(await t.run("return Math.max(document.documentElement.scrollWidth, innerWidth)"), 360, where);
    const wide = "return [...document.body.querySelectorAll('*')].filter((n) => !n.closest('.scroll, .paint') && n.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(n).visibility !== 'hidden').map((n) => n.tagName + '.' + n.className).slice(0, 5)";
    await t.picture("phone-home", true);
    assert.deepEqual(await t.run(wide), []);
    await fits("first page");
    await t.run(`press("I have an incident now"); set("#kind", "xix"); $(".owed").open = true;`);
    const small = "return all('button, select, summary, input[type=text]').filter((n) => n.checkVisibility() && n.getBoundingClientRect().height < 43).map((n) => n.textContent.slice(0, 30) + n.id)";
    for (let i = 0; i < 6; i++) {
      await t.run(`all(".step").forEach((d, n) => d.open = n === ${i}); await new Promise((ok) => setTimeout(ok, 50));`);
      await fits(`question ${i + 1}`);
      assert.deepEqual(await t.run(wide), []);
      assert.deepEqual(await t.run(small), []);
    }
    assert.deepEqual(await t.run("return all('input:not([hidden]), select, textarea').filter((n) => !n.labels.length).map((n) => n.id || n.name)"), []);
    await t.picture("phone-real", true);
    await t.run(`press("First Six Hours"); all('.practise li button')[0].click(); while ($(".story .next:not([hidden])")) $(".story .next").click(); press("Send it");`);
    await fits("comparison");
    assert.equal(await t.run("return all('td').filter((n) => n.getBoundingClientRect().right > 360).length"), 0);
    await t.picture("phone-compare", true);
  }],
  ["the keyboard reaches everything, in order", async () => {
    const t = await tab(site);
    const tab1 = async () => { for (const type of ["keyDown", "keyUp"]) await t.s("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 }); return t.run("return document.activeElement.textContent.trim().slice(0, 24)"); };
    await t.run("document.activeElement.blur();");
    const seen: string[] = [];
    for (let i = 0; i < 10; i++) seen.push(await tab1());
    for (const want of ["I have an incident now", "Practise first"]) assert.ok(seen.includes(want), `${want} not in ${seen.join(" | ")}`);
    assert.ok(seen.indexOf("I have an incident now") < seen.indexOf("Practise first"));
  }],
];

let failed = 0;
try {
  await Promise.all(checks.map(async ([name, check]) => {
    try { await check(); console.log(`ok    ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${(e as Error).message}`); }
  }));
} finally {
  await send("Browser.close").catch(() => {});
  await new Promise<void>((ok) => { if (child.exitCode !== null) ok(); else child.on("exit", () => ok()); setTimeout(ok, 5000).unref(); });
  server.close();
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Chrome may still hold a file. The system clears its own temporary folder. */ }
}
process.exit(failed ? 1 : 0);
