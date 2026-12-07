import { createHead } from "@unhead/vue/client";
import { createPinia } from "pinia";
import { createApp } from "vue";
import { addGtag, createGtag } from "vue-gtag";
import { initializeStores } from "./stores";

import "./style.css";
import App from "./App.vue";
import {
  initPwaUpdate,
  installPreloadErrorRecovery,
} from "./composables/usePwaUpdate";
import i18n from "./internationalization/index";
import router from "./router";
import { lockZoom } from "./utils/appFeel";
import { installIosPwaBlurWorkaround } from "./utils/iosPwa";

installPreloadErrorRecovery();
installIosPwaBlurWorkaround();

const head = createHead();

const app = createApp(App);

app
  .use(i18n)
  .use(head)
  .use(router)
  .use(createPinia())
  .use(
    createGtag({
      tagId: import.meta.env.VITE_GA_MEASUREMENT_ID,
      appName: "Chami Match",
      pageTracker: { router, useScreenview: true },
      // Loaded below once the page is idle, so gtag.js stays off the
      // critical path.
      initMode: "manual",
    }),
  );

// Initialize all stores that need initialization
initializeStores();
initPwaUpdate(router);

app.mount("#app");
lockZoom();

// addGtag() loads gtag.js and starts router tracking (including the current
// page view). Wait for `load`, then for idle time where supported.
window.addEventListener(
  "load",
  () => {
    const start = () => void addGtag();
    if ("requestIdleCallback" in window) {
      requestIdleCallback(start, { timeout: 3000 });
    } else {
      setTimeout(start, 1);
    }
  },
  { once: true },
);
