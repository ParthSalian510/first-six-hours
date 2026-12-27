import { createHash } from "node:crypto";
import { defineConfig, type Plugin } from "vite";

/** Puts the script, styles, font and icon inside the page, so that one saved file is the whole thing. */
const oneFile = (): Plugin => ({
  name: "one-file",
  apply: "build",
  enforce: "post",
  generateBundle(_, bundle) {
    const page = bundle["index.html"];
    if (page?.type !== "asset") throw new Error("no index.html");
    const data = (name: string, type: string) => {
      const a = bundle[name];
      if (a?.type !== "asset") throw new Error(`no ${name}`);
      return `data:${type};base64,${Buffer.from(a.source).toString("base64")}`;
    };
    const names = Object.keys(bundle), one = (end: string) => {
      const found = names.filter((n) => n.endsWith(end));
      if (found.length !== 1) throw new Error(`expected one ${end}, found ${found.length}`);
      return found[0]!;
    };
    const js = bundle[one(".js")]!, css = bundle[one(".css")]!, font = one(".woff2"), icon = one(".svg");
    if (js.type !== "chunk" || css.type !== "asset") throw new Error("unexpected build output");
    const script = js.code.trim().replaceAll("</script", "<\\/script");
    const style = String(css.source).replace(/url\([^)]*\.woff2\)/, () => `url(${data(font, "font/woff2")})`).trim();
    const hash = (s: string) => `'sha256-${createHash("sha256").update(s).digest("base64")}'`;
    const policy = `default-src 'none'; script-src ${hash(script)}; style-src ${hash(style)}; style-src-attr 'none'; font-src data:; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'`;
    const html = String(page.source)
      .replace(/\s*<script type="module"[^>]*><\/script>/, "")
      .replace(/\s*<link rel="stylesheet"[^>]*>/, () => `\n  <style>${style}</style>`)
      .replace(/href="[^"]*\.svg"/, () => `href="${data(icon, "image/svg+xml")}"`)
      .replace('<meta charset="utf-8">', () => `<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="${policy}">`)
      .replace("</body>", () => `<script type="module">${script}</script>\n</body>`);
    for (const n of names) delete bundle[n];
    for (const fileName of ["index.html", "first-six-hours.html"]) this.emitFile({ type: "asset", fileName, source: html });
  },
});

export default defineConfig({
  root: "web",
  base: "./",
  server: { fs: { allow: [".."] } },
  build: { outDir: "../dist", emptyOutDir: true, target: "es2024", assetsInlineLimit: 0, modulePreload: { polyfill: false } },
  plugins: [oneFile()],
});
