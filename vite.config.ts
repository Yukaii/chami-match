import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import VueI18nPlugin from "@intlify/unplugin-vue-i18n/vite";
import tailwindcss from "@tailwindcss/vite";
import { unheadVueComposablesImports } from "@unhead/vue";
import vue from "@vitejs/plugin-vue";
import AutoImport from "unplugin-auto-import/vite";
import Components from "unplugin-vue-components/vite";
import { defineConfig, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { VueRouterAutoImports } from "vue-router/unplugin";
import VueRouter from "vue-router/vite";
import {
  buildCanonicalUrl,
  buildStructuredData,
  INDEXABLE_ROUTES,
  SITE_NAME,
  SITE_URL,
} from "./src/utils/seo.ts";

interface LocaleSeoMessages {
  mainTitle: string;
  gameModes: Record<string, { name: string }>;
  sketchbook: { title: string };
  seo: {
    pages: Record<string, { title: string; description: string }>;
  };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function resolveDotKey(obj: unknown, key: string): string | undefined {
  let current: unknown = obj;
  for (const part of key.split(".")) {
    if (typeof current !== "object" || current === null || !(part in current)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === "string" ? current : undefined;
}

/**
 * Emits a static HTML shell for each indexable route (`dist/game.html`, etc.)
 * with route-specific `<title>`, meta description, canonical URL, Open Graph /
 * Twitter tags, and JSON-LD so non-JS crawlers and social preview bots get
 * accurate per-route metadata from Cloudflare Workers Static Assets.
 *
 * Runs after VitePWA's `closeBundle` so Workbox only precaches `index.html`
 * (which already serves offline routes via `navigateFallback`).
 */
function seoRouteHtmlPlugin(): Plugin {
  let outDir = "dist";
  const rootDir = fileURLToPath(new URL(".", import.meta.url));

  return {
    name: "chami-seo-route-html",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const indexPath = resolve(outDir, "index.html");
      const baseHtml = readFileSync(indexPath, "utf8");
      const messages = JSON.parse(
        readFileSync(
          resolve(rootDir, "src/internationalization/languages/zh-TW.json"),
          "utf8",
        ),
      ) as LocaleSeoMessages;

      for (const route of INDEXABLE_ROUTES) {
        if (route.htmlFile === "index.html") continue;
        const pageCopy = messages.seo.pages[route.pageKey];
        if (!pageCopy) continue;

        const canonicalUrl = buildCanonicalUrl(route.path, SITE_URL);
        const escapedTitle = escapeHtml(pageCopy.title);
        const escapedDesc = escapeHtml(pageCopy.description);
        const escapedUrl = escapeHtml(canonicalUrl);
        const breadcrumbName = route.breadcrumbKey
          ? resolveDotKey(messages, route.breadcrumbKey)
          : undefined;
        const jsonLd = buildStructuredData({
          pageKey: route.pageKey,
          title: pageCopy.title,
          description: pageCopy.description,
          canonicalUrl,
          locale: "zh-TW",
          siteName: messages.mainTitle || SITE_NAME,
          breadcrumbName,
          baseUrl: SITE_URL,
        });
        const safeJsonLd = JSON.stringify(jsonLd).replaceAll("<", "\\u003c");

        const html = baseHtml
          .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapedTitle}</title>`)
          .replace(
            /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
            `<meta name="description" content="${escapedDesc}" />`,
          )
          .replace(
            /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
            `<link rel="canonical" href="${escapedUrl}" />`,
          )
          .replace(
            /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
            `<meta property="og:url" content="${escapedUrl}" />`,
          )
          .replace(
            /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
            `<meta property="og:title" content="${escapedTitle}" />`,
          )
          .replace(
            /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
            `<meta property="og:description" content="${escapedDesc}" />`,
          )
          .replace(
            /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
            `<meta name="twitter:title" content="${escapedTitle}" />`,
          )
          .replace(
            /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
            `<meta name="twitter:description" content="${escapedDesc}" />`,
          )
          .replace(
            /<script id="chami-ld-json" type="application\/ld\+json">[\s\S]*?<\/script>/,
            `<script id="chami-ld-json" type="application/ld+json">${safeJsonLd}</script>`,
          )
          .replace(/<h1>[\s\S]*?<\/h1>/, `<h1>${escapedTitle}</h1>`);

        writeFileSync(resolve(outDir, route.htmlFile), html, "utf8");
      }
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  build: {
    rolldownOptions: {
      output: {
        // Vite 8 bundles with Rolldown + Oxc; this replaces the old `esbuild.drop`.
        minify: { compress: { dropConsole: true, dropDebugger: true } },
      },
    },
  },
  plugins: [
    // File-based routing from src/pages. Must run before vue().
    VueRouter({
      dts: "src/typed-router.d.ts",
      // Keep today's behavior (/Game == /game) when the default flips.
      caseSensitive: false,
      // Dev-only error-boundary playground.
      exclude: mode === "production" ? ["src/pages/test-error.vue"] : [],
    }),
    vue(),
    // Precompile locale JSON at build time and use vue-i18n's runtime-only
    // build, which drops the message compiler from the bundle (and the
    // `new Function` it needs).
    VueI18nPlugin({
      include: fileURLToPath(
        new URL("./src/internationalization/languages/**", import.meta.url),
      ),
      runtimeOnly: true,
      strictMessage: true,
    }),
    tailwindcss(),
    AutoImport({
      dts: "src/auto-imports.d.ts",
      imports: [
        "vue",
        VueRouterAutoImports,
        {
          "@vueuse/core": ["createGlobalState"],
        },
        unheadVueComposablesImports,
      ],
    }),
    Components({ dts: "src/components.d.ts" }),
    VitePWA({
      registerType: "autoUpdate",
      // Registered from app code (src/composables/usePwaUpdate.ts) after load
      // so there is no extra registerSW.js request or render-blocking script.
      // Note: vite-plugin-pwa only enables skipWaiting/clientsClaim
      // automatically when injectRegister is "auto", so set them explicitly.
      injectRegister: false,
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        // Only precache index.html (it serves offline SPA routes via
        // navigateFallback); the per-route HTML shells exist for crawlers.
        globPatterns: ["index.html", "**/*.{js,css,ico,png,svg,woff2}"],
        navigateFallback: "index.html",
        // Keep non-SPA paths (matching worker/index.ts for /.well-known/*)
        // from falling back to cached index.html.
        navigateFallbackDenylist: [
          /^\/\.well-known\//,
          /^\/(?:robots|llms)\.txt$/,
          /^\/sitemap\.xml$/,
        ],
      },
      manifest: {
        id: "/",
        start_url: "/",
        lang: "zh-TW",
        name: "Chami Match",
        short_name: "Chami Match",
        description:
          "Free browser-based color perception and pigment mixing training game across 6 modes: standard HSV/RGB/OKLAB matching, simultaneous contrast, value difference, image sampling, color recall, and real paint mixing.",
        categories: ["games", "education"],
        theme_color: "#f2ebe0",
        background_color: "#f2ebe0",
        display: "standalone",
        icons: [
          { src: "/icons/pwa-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/pwa-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/icons/maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
    }),
    seoRouteHtmlPlugin(),
  ],
}));
