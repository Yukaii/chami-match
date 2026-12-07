import { fileURLToPath } from "node:url";
import VueI18nPlugin from "@intlify/unplugin-vue-i18n/vite";
import tailwindcss from "@tailwindcss/vite";
import { unheadVueComposablesImports } from "@unhead/vue";
import vue from "@vitejs/plugin-vue";
import AutoImport from "unplugin-auto-import/vite";
import Components from "unplugin-vue-components/vite";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { VueRouterAutoImports } from "vue-router/unplugin";
import VueRouter from "vue-router/vite";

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
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        navigateFallback: "index.html",
        // Keep non-SPA paths (matching worker/index.ts for /.well-known/*)
        // from falling back to cached index.html.
        navigateFallbackDenylist: [
          /^\/\.well-known\//,
          /^\/(?:robots|llms)\.txt$/,
        ],
      },
      manifest: {
        name: "Chami Match",
        short_name: "Chami Match",
        description:
          "Use sliders to guess the color and improve your color recognition skills.",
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
  ],
}));
