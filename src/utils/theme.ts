// Theme preference, stored under the existing localStorage key "theme"
// ("system" | "dark" | "light"). A saved value is always honored as-is;
// only visitors with nothing saved get the default, which is light (the
// Paint Studio's home palette). index.html runs the same logic inline
// before first paint to avoid a light->dark flash.

export type ThemeChoice = "system" | "dark" | "light";

const STORAGE_KEY = "theme";
export const DEFAULT_THEME: ThemeChoice = "light";
const LIGHT_DESK = "#f2ebe0";
const DARK_DESK = "#231f1d";

function isThemeChoice(value: unknown): value is ThemeChoice {
  return value === "system" || value === "dark" || value === "light";
}

/** The user's saved choice, or the default for new visitors. */
export function getThemeChoice(): ThemeChoice {
  const saved = localStorage.getItem(STORAGE_KEY);
  return isThemeChoice(saved) ? saved : DEFAULT_THEME;
}

function prefersDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Toggle the `.dark` class on <html> for a choice. Does not persist. */
export function applyTheme(choice: ThemeChoice): void {
  const root = document.documentElement;
  const dark = choice === "dark" || (choice === "system" && prefersDark());
  root.classList.toggle("dark", dark);
  root.classList.toggle("light", choice === "light");
  // Status bar / browser chrome follow the desk color (--color-desk).
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", dark ? DARK_DESK : LIGHT_DESK);
}

/** Apply and persist an explicit user choice. */
export function setThemeChoice(choice: ThemeChoice): void {
  localStorage.setItem(STORAGE_KEY, choice);
  applyTheme(choice);
}

/** Re-apply when the OS scheme changes while following "system". */
export function watchSystemTheme(): void {
  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", () => {
      if (getThemeChoice() === "system") applyTheme("system");
    });
}
