import type { Options } from "canvas-confetti";

// canvas-confetti is only needed after a correct first try, so keep it out of
// the startup bundle and load it on first use. The PWA precaches the chunk.
type Confetti = typeof import("canvas-confetti");
let confettiModule: Promise<Confetti> | undefined;
const loadConfetti = () =>
  (confettiModule ??= import("canvas-confetti").then((m) => m.default));

/**
 * Triggers a confetti celebration
 * @param options - Confetti options
 */
export function celebrate(options: Options = {}): void {
  const defaults = {
    particleCount: 100,
    spread: 70,
    origin: { y: 0.6 },
  };

  void loadConfetti().then((confetti) =>
    confetti({
      ...defaults,
      ...options,
    }),
  );
}

/**
 * Trigger a special celebration for first-try correct answers
 */
export function celebrateFirstTry(): void {
  // Fire multiple bursts of confetti for a more impressive effect

  // First burst from the center
  celebrate({
    particleCount: 80,
    spread: 100,
    origin: { y: 0.7 },
  });

  // Side bursts with short delay
  setTimeout(() => {
    celebrate({
      particleCount: 50,
      spread: 60,
      origin: { x: 0.1, y: 0.5 },
    });
  }, 250);

  setTimeout(() => {
    celebrate({
      particleCount: 50,
      spread: 60,
      origin: { x: 0.9, y: 0.5 },
    });
  }, 400);
}
