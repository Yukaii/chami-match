// Native-app feel on phones: the page never zooms.
//
// Chrome and Android honor `touch-action: pan-x pan-y` on <html> (set in
// style.css), which already rules out pinch and double-tap zoom. iOS Safari
// doesn't apply touch-action to pinch, so its proprietary gesture events are
// cancelled here.
//
// The viewport meta deliberately doesn't use `user-scalable=no` or
// `maximum-scale=1`: iOS has ignored them since iOS 10, and Lighthouse's
// accessibility audit fails pages that set them.
export function lockZoom(): void {
  const block = (event: Event) => event.preventDefault();
  for (const type of ["gesturestart", "gesturechange", "gestureend"]) {
    document.addEventListener(type, block, { passive: false });
  }
}
