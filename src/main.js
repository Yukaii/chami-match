import { createHead } from "@unhead/vue/client";
import { createPinia } from "pinia";
import { createApp } from "vue";
import { createGtag } from "vue-gtag";
import { initializeStores } from "./stores";

import "./style.css";
import App from "./App.vue";
import i18n from "./internationalization/index";
import router from "./router";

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
    }),
  );

// Initialize all stores that need initialization
initializeStores();

app.mount("#app");
