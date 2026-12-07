import { createI18n } from "vue-i18n";

import en from "./languages/en.json";
import ja from "./languages/ja.json";
import zhCN from "./languages/zh-CN.json";
import zhTW from "./languages/zh-TW.json";

const availableCodes = ["en", "zh-TW", "zh-CN", "ja"] as const;
type LocaleCode = (typeof availableCodes)[number];

function resolveLocale(raw: string): LocaleCode {
  if ((availableCodes as readonly string[]).includes(raw)) {
    return raw as LocaleCode;
  }
  const lower = raw.toLowerCase();
  if (
    lower.startsWith("zh-cn") ||
    lower.startsWith("zh-hans") ||
    lower.startsWith("zh-sg")
  ) {
    return "zh-CN";
  }
  if (lower.startsWith("zh")) return "zh-TW";
  if (lower.startsWith("en")) return "en";
  if (lower.startsWith("ja")) return "ja";
  return "zh-TW";
}

const languageCode: string =
  localStorage.getItem("lang") || navigator.language || "zh-TW";

const i18n = createI18n({
  locale: resolveLocale(languageCode),
  fallbackLocale: "zh-TW",
  legacy: false,
  globalInjection: true,
  messages: {
    "zh-TW": zhTW,
    "zh-CN": zhCN,
    en,
    ja,
  },
});

export default i18n;
