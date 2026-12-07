// Workaround for the iOS/iPadOS 26-27 standalone PWA bug where a blurred
// "scroll edge" shadow sits over the top of the screen under the status bar
// (same fix as garbage.yukai.dev). Two parts:
//
// 1. `html.ios-standalone` turns on an opaque, fixed top-edge cap (see
//    `.ios-pwa-top-cap` in style.css, at least 10px tall) and pads #app by
//    the same amount. WebKit's scroll-edge sampler anchors to that solid
//    strip instead of washing a blur over the UI.
// 2. html/body never scroll here (overflow hidden, full height), and iOS 27
//    keeps the initial portrait blur stuck until the root scroll view gets a
//    scroll update. So on launch, resume and rotation to portrait we make
//    the root scrollable for one frame and scroll it 1px and back, with #app
//    pinned in place so nothing visibly moves.

function isIosOrIpadOs(): boolean {
  if (/iPad|iPhone|iPod/.test(navigator.userAgent)) return true;
  // iPadOS 13+ reports itself as a Mac with multi-touch.
  return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
}

function isStandalone(): boolean {
  if (window.matchMedia("(display-mode: standalone)").matches) return true;
  return Boolean((navigator as { standalone?: boolean }).standalone);
}

function isEditableFocused(): boolean {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement)) return false;
  return (
    el.tagName === "INPUT" ||
    el.tagName === "TEXTAREA" ||
    el.tagName === "SELECT" ||
    el.isContentEditable
  );
}

/** Install once at startup. No-op outside iOS/iPadOS. */
export function installIosPwaBlurWorkaround(): void {
  if (typeof window === "undefined" || !isIosOrIpadOs()) return;

  const root = document.documentElement;
  let raf1 = 0;
  let raf2 = 0;

  const clearNudge = () => {
    cancelAnimationFrame(raf1);
    cancelAnimationFrame(raf2);
    raf1 = raf2 = 0;
    root.classList.remove("ios-pwa-scroll-nudge");
  };

  const nudge = () => {
    if (!isStandalone()) return;
    if (window.innerHeight < window.innerWidth) return; // portrait only
    if (isEditableFocused()) return; // don't fight the keyboard
    if (window.scrollY > 0) return;

    clearNudge();
    root.classList.add("ios-pwa-scroll-nudge");
    // Flush layout so WebKit sees the 2px scroll range before scrolling.
    void root.offsetHeight;
    window.scrollTo(0, 1);
    raf1 = requestAnimationFrame(() => {
      raf1 = 0;
      window.scrollTo(0, 0);
      raf2 = requestAnimationFrame(() => {
        raf2 = 0;
        root.classList.remove("ios-pwa-scroll-nudge");
      });
    });
  };

  const scheduleNudges = () => {
    if (!isStandalone()) return;
    setTimeout(nudge, 40); // right after paint
    setTimeout(nudge, 300); // after the launch/resume transition settles
  };

  const syncStandalone = () => {
    const standalone = isStandalone();
    root.classList.toggle("ios-standalone", standalone);
    if (standalone) scheduleNudges();
    else clearNudge();
  };

  syncStandalone();

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") scheduleNudges();
  });
  window.addEventListener("pageshow", scheduleNudges);
  window.addEventListener("orientationchange", scheduleNudges);
  window
    .matchMedia("(display-mode: standalone)")
    .addEventListener("change", syncStandalone);
  window
    .matchMedia("(orientation: portrait)")
    .addEventListener("change", (e) => {
      if (e.matches) scheduleNudges();
    });
}
