// Viewport-fit check: reports any element that scrolls (document or inner
// overflow container) per route and viewport. usage: bun scripts/e2e/fit.mjs <base>
import { chromium } from "playwright-chromium";
const base = process.argv[2];
const b = await chromium.launch();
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
for (const [w, h] of sizes) {
  const ctx = await b.newContext({
    viewport: { width: w, height: h },
    locale: "zh-TW",
  });
  const p = await ctx.newPage();
  const row = [];
  for (const path of pages) {
    await p.goto(base + path, { waitUntil: "networkidle" });
    await p.waitForTimeout(path === "/image-game" ? 2500 : 600);
    const r = await p.evaluate(() => {
      const out = [];
      for (const el of [
        document.documentElement,
        ...document.body.querySelectorAll("*"),
      ]) {
        const cs = getComputedStyle(el);
        const scrollY =
          el === document.documentElement || /(auto|scroll)/.test(cs.overflowY);
        if (scrollY && el.scrollHeight - el.clientHeight > 2) {
          const id =
            el === document.documentElement
              ? "doc"
              : el.tagName.toLowerCase() +
                "." +
                [...el.classList].slice(0, 3).join(".");
          out.push(`${id}+${el.scrollHeight - el.clientHeight}`);
        }
      }
      return out.join(",");
    });
    row.push(`${path}:${r || "ok"}`);
  }
  console.log(`${w}x${h}`, row.join("  "));
  await ctx.close();
}
await b.close();
