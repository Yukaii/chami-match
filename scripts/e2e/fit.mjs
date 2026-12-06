// Viewport-fit check, per locale, route and viewport. Reports:
//   - any element that scrolls (the document or an overflow container)
//   - a Neutral Viewing Mat whose content spills past its border ("mat+N")
// usage: bun scripts/e2e/fit.mjs <base> [locale...]   (default: zh-TW en)
import { chromium } from "playwright-chromium";

const [base, ...argLocales] = process.argv.slice(2);
const locales = argLocales.length ? argLocales : ["zh-TW", "en"];
const sizes = [
  [1280, 720],
  [1366, 768],
  [1280, 650],
  [1440, 780],
  [1920, 1080],
  [390, 844],
  [390, 664],
  [430, 740],
  [360, 740],
  [375, 667],
  [375, 548],
  [768, 1024],
];
const pages = [
  "/",
  "/game",
  "/context-game",
  "/relative-game",
  "/recall-game",
  "/image-game",
];

const b = await chromium.launch();
for (const locale of locales) {
  console.log(`== ${locale}`);
  for (const [w, h] of sizes) {
    const ctx = await b.newContext({
      viewport: { width: w, height: h },
      locale,
    });
    await ctx.addInitScript((l) => localStorage.setItem("lang", l), locale);
    const p = await ctx.newPage();
    const row = [];
    for (const path of pages) {
      await p.goto(base + path, { waitUntil: "networkidle" });
      await p.waitForTimeout(path === "/image-game" ? 2500 : 600);
      const r = await p.evaluate(() => {
        const out = [];
        const all = [
          document.documentElement,
          ...document.body.querySelectorAll("*"),
        ];
        for (const el of all) {
          const cs = getComputedStyle(el);
          const scrollY =
            el === document.documentElement ||
            /(auto|scroll)/.test(cs.overflowY);
          if (scrollY && el.scrollHeight - el.clientHeight > 2) {
            const id =
              el === document.documentElement
                ? "doc"
                : `${el.tagName.toLowerCase()}.${[...el.classList].slice(0, 3).join(".")}`;
            out.push(`${id}+${el.scrollHeight - el.clientHeight}`);
          }
        }
        for (const mat of document.querySelectorAll(".neutral-mat")) {
          const box = mat.getBoundingClientRect();
          let bottom = box.top;
          for (const el of mat.querySelectorAll("*")) {
            const rect = el.getBoundingClientRect();
            if (rect.height) bottom = Math.max(bottom, rect.bottom);
          }
          const spill = Math.round(bottom - box.bottom);
          if (spill > 1) out.push(`mat+${spill}`);
        }
        return out.join(",");
      });
      row.push(`${path}:${r || "ok"}`);
    }
    console.log(`${w}x${h}`, row.join("  "));
    await ctx.close();
  }
}
await b.close();
