import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-chromium";

// Get directory paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const screenshotsDir = path.join(__dirname, "..", "docs", "screenshots");
const baseUrl = (
  process.env.SCREENSHOT_BASE_URL || "http://localhost:5173"
).replace(/\/+$/, "");

// The routes should match the routes in the Vue router
const routes = [
  { path: "/", name: "welcome" },
  { path: "/game", name: "game" },
  { path: "/context-game", name: "context-game" },
  { path: "/relative-game", name: "relative-game" },
  { path: "/image-game", name: "image-game", waitMs: 2000 },
  { path: "/recall-game", name: "recall-game" },
  { path: "/mix-game", name: "mix-game", waitMs: 1200 },
  { path: "/sketchbook", name: "sketchbook" },
];

// Dimensions to capture
const dimensions = [{ width: 390, height: 844, name: "mobile" }];

// Color schemes to capture
const colorSchemes = [
  { name: "light", scheme: "light" },
  { name: "dark", scheme: "dark" },
];

// Languages to capture
const languages = [
  { code: "zh-TW", name: "Traditional Chinese" },
  { code: "en", name: "English" },
  { code: "ja", name: "Japanese" },
];

async function captureScreenshots() {
  console.log(`Starting screenshot generation against ${baseUrl}...`);
  await fs.mkdir(screenshotsDir, { recursive: true });

  const browser = await chromium.launch();

  try {
    for (const language of languages) {
      for (const colorScheme of colorSchemes) {
        for (const dimension of dimensions) {
          console.log(
            `Capturing ${language.code} (${colorScheme.name}, ${dimension.width}x${dimension.height})`,
          );

          const context = await browser.newContext({
            viewport: { width: dimension.width, height: dimension.height },
            deviceScaleFactor: 2,
            colorScheme: colorScheme.scheme,
            locale: language.code,
          });

          // Pin locale, explicit theme (new visitors default to light even
          // when prefers-color-scheme is dark), and mark the prologue seen so
          // the welcome screen isn't covered by the intro dialog.
          await context.addInitScript(
            ({ lang, theme }) => {
              localStorage.setItem("lang", lang);
              localStorage.setItem("theme", theme);
              localStorage.setItem(
                "storySeen",
                JSON.stringify({
                  prologue: true,
                  chapters: [1],
                  finale: false,
                }),
              );
            },
            { lang: language.code, theme: colorScheme.name },
          );

          const modeDir = path.join(
            screenshotsDir,
            language.code,
            colorScheme.name,
            dimension.name,
          );
          await fs.mkdir(modeDir, { recursive: true });

          const page = await context.newPage();

          for (const route of routes) {
            const url = `${baseUrl}${route.path}`;
            await page.goto(url, { waitUntil: "networkidle" });
            await page.waitForTimeout(route.waitMs ?? 800);

            const screenshotPath = path.join(modeDir, `${route.name}.png`);
            await page.screenshot({ path: screenshotPath });
            console.log(
              `  saved ${path.relative(screenshotsDir, screenshotPath)}`,
            );
          }

          await context.close();
        }
      }
    }
  } finally {
    await browser.close();
    console.log("Screenshot generation completed.");
  }
}

await captureScreenshots();
