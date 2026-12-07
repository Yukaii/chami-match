import { readonly, ref } from "vue";
import type { Router } from "vue-router";
import { useGameStore } from "../stores/game";

const SW_URL = "/sw.js";
const RELOAD_GUARD_KEY = "chami:pwa-reload-at";
const RELOAD_COOLDOWN_MS = 15_000;
const MIN_CHECK_INTERVAL_MS = 60_000;
const PERIODIC_CHECK_INTERVAL_MS = 60 * 60 * 1000;
const WAITING_SETTLE_MS = 250;
const SKIP_WAITING_FALLBACK_MS = 2_000;

/**
 * True when a newer service worker is ready, but we deferred reloading so we
 * don't interrupt an active game round or open modal.
 */
const updateAvailable = ref(false);

let initialized = false;
let preloadRecoveryInstalled = false;
let registration: ServiceWorkerRegistration | null = null;
let hadController = false;
let updatePending = false;
let reloading = false;
let forceReloadOnControllerChange = false;
let pendingNavigateUrl: string | null = null;
let lastCheckAt = 0;
let deferredCheck = false;

function canAutoReload(): boolean {
  try {
    const raw = sessionStorage.getItem(RELOAD_GUARD_KEY);
    if (!raw) return true;
    const last = Number(raw);
    return Number.isNaN(last) || Date.now() - last >= RELOAD_COOLDOWN_MS;
  } catch {
    return true;
  }
}

function markReloaded(): void {
  try {
    sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
  } catch {
    // Ignore storage failures in restricted contexts.
  }
}

function performReload(targetUrl?: string | null): void {
  if (reloading) return;
  reloading = true;
  markReloaded();
  const currentFullPath =
    window.location.pathname + window.location.search + window.location.hash;
  if (targetUrl && targetUrl !== currentFullPath) {
    window.location.assign(targetUrl);
  } else {
    window.location.reload();
  }
}

/**
 * Recover automatically if a dynamic route/component chunk fails to load after
 * a deploy replaces hashed assets. Guarded against reload loops.
 */
export function installPreloadErrorRecovery(): void {
  if (preloadRecoveryInstalled || typeof window === "undefined") return;
  preloadRecoveryInstalled = true;

  window.addEventListener("vite:preloadError", (event) => {
    if (!canAutoReload()) return;
    event.preventDefault();
    performReload();
  });
}

function sendSkipWaiting(worker: ServiceWorker): void {
  // ServiceWorker.postMessage takes (message, transfer?), not a targetOrigin.
  // oxlint-disable-next-line unicorn/require-post-message-target-origin
  worker.postMessage({ type: "SKIP_WAITING" });
}

export function usePwaUpdate() {
  function applyUpdate(): void {
    updateAvailable.value = false;
    const waiting = registration?.waiting;
    if (waiting) {
      forceReloadOnControllerChange = true;
      sendSkipWaiting(waiting);
      window.setTimeout(() => {
        performReload(pendingNavigateUrl);
      }, SKIP_WAITING_FALLBACK_MS);
      return;
    }
    performReload(pendingNavigateUrl);
  }

  function dismissUpdate(): void {
    updateAvailable.value = false;
  }

  return {
    updateAvailable: readonly(updateAvailable),
    applyUpdate,
    dismissUpdate,
  };
}

/**
 * Register the production service worker and coordinate updates:
 * - Idle on home/sketchbook with no dialogs open: reload seamlessly once the
 *   new service worker takes control.
 * - Mid-game or inside a dialog: show a non-intrusive toast instead of
 *   interrupting the session, then apply on the next navigation back to a
 *   non-game route (or immediately if the user clicks Update).
 */
export function initPwaUpdate(router: Router): void {
  if (initialized || !import.meta.env.PROD) return;
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  initialized = true;

  const store = useGameStore();

  function isGameRoute(path: string): boolean {
    const normalized = path.toLowerCase();
    return store.gameModes.some(
      (mode) => mode.route.toLowerCase() === normalized,
    );
  }

  function isBusy(): boolean {
    if (isGameRoute(router.currentRoute.value.path)) return true;
    if (
      store.recordPopupOpen ||
      store.settingsPopupOpen ||
      store.aboutPopupOpen ||
      store.resetPopupOpen ||
      store.createChallengePopupOpen ||
      store.challengePopupOpen ||
      store.leaderboardPopupOpen
    ) {
      return true;
    }
    return Boolean(document.querySelector('[role="dialog"], dialog[open]'));
  }

  function handleWaitingWorker(worker: ServiceWorker): void {
    if (!hadController) return;
    updatePending = true;
    if (!isBusy() && canAutoReload()) {
      forceReloadOnControllerChange = true;
      sendSkipWaiting(worker);
    } else {
      updateAvailable.value = true;
    }
  }

  function onControllerChange(): void {
    if (!hadController) {
      // First-time SW claim on an uncontrolled page: record that a controller
      // is now active so later updates in the same session still trigger.
      hadController = true;
      return;
    }

    updatePending = true;
    if (forceReloadOnControllerChange || (!isBusy() && canAutoReload())) {
      performReload(pendingNavigateUrl);
    } else {
      updateAvailable.value = true;
    }
  }

  async function checkForUpdate(force = false): Promise<void> {
    if (
      !registration ||
      !navigator.onLine ||
      registration.installing ||
      updatePending
    ) {
      return;
    }
    if (isBusy()) {
      deferredCheck = true;
      return;
    }
    const now = Date.now();
    if (!force && now - lastCheckAt < MIN_CHECK_INTERVAL_MS) return;

    lastCheckAt = now;
    deferredCheck = false;
    try {
      await registration.update();
    } catch {
      // Offline or transient network error; retry on the next trigger.
    }
  }

  function watchRegistration(reg: ServiceWorkerRegistration): void {
    registration = reg;
    lastCheckAt = Date.now();

    if (reg.waiting) {
      handleWaitingWorker(reg.waiting);
    }

    reg.addEventListener("updatefound", () => {
      const installing = reg.installing;
      if (!installing) return;
      installing.addEventListener("statechange", () => {
        if (installing.state !== "installed" || !hadController) return;
        // Our SW uses skipWaiting(), so it normally transitions straight to
        // activating. Only treat it as waiting if it actually stays there.
        window.setTimeout(() => {
          if (reg.waiting === installing) {
            handleWaitingWorker(installing);
          }
        }, WAITING_SETTLE_MS);
      });
    });
  }

  hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener(
    "controllerchange",
    onControllerChange,
  );

  async function register(): Promise<void> {
    try {
      const reg = await navigator.serviceWorker.register(SW_URL, {
        scope: "/",
        updateViaCache: "none",
      });
      watchRegistration(reg);
    } catch {
      // Registration can fail in private browsing or restricted origins.
    }
  }

  if (document.readyState === "complete") {
    void register();
  } else {
    window.addEventListener(
      "load",
      () => {
        void register();
      },
      { once: true },
    );
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      void checkForUpdate();
    }
  });

  window.addEventListener("online", () => {
    void checkForUpdate();
  });

  window.setInterval(() => {
    if (document.visibilityState === "visible") {
      void checkForUpdate();
    }
  }, PERIODIC_CHECK_INTERVAL_MS);

  // When an update arrived mid-game, apply it cleanly as soon as the player
  // navigates back to a non-game route (Home or Sketchbook).
  router.beforeEach((to) => {
    if (!updatePending || isGameRoute(to.path) || !canAutoReload()) return;

    const waiting = registration?.waiting;
    if (waiting) {
      pendingNavigateUrl = to.fullPath;
      forceReloadOnControllerChange = true;
      sendSkipWaiting(waiting);
      window.setTimeout(() => {
        performReload(to.fullPath);
      }, SKIP_WAITING_FALLBACK_MS);
      return false;
    }

    performReload(to.fullPath);
    return false;
  });

  router.afterEach((to) => {
    if (deferredCheck && !isGameRoute(to.path)) {
      void checkForUpdate();
    }
  });
}
