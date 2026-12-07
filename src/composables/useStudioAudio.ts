// Studio foley, synthesized with the Web Audio API: no audio files, no
// network. A typed port of the `StudioAudio` class in
// design/explorations/a-paint-studio/index.html (README section 6).
//
// One AudioContext for the whole app, created lazily on the first sound
// (always inside a user gesture: a click, a slider drag, or a round result
// that a click just produced) and resumed if the browser suspended it.
// Every call checks `store.soundMuted` first, so a muted player never
// creates a context at all.
import { useGameStore } from "../stores/game";

export type StudioSound =
  | "brush" // slider drag, mode swipe
  | "wood" // button press
  | "ceramic" // color space switch, mat tone toggle
  | "chime" // correct match
  | "firstTry" // first-try match (gold stamp)
  | "miss" // wrong guess
  | "combo" // streak milestone
  | "pageTurn" // story dialogue advance / scene open
  | "voiceAya" // soft syllable pip for Aya dialogue typewriter
  | "voiceYanagi" // cooler, lower pip for Yanagi-senpai dialogue typewriter
  | "tick" // wooden metronome tick for Recall countdown
  | "cardFlip" // crisp parchment flip when Recall hides the swatch
  | "swatchPin"; // delicate pin tap when inspecting a swatch

type AudioContextCtor = typeof AudioContext;

const BRUSH_THROTTLE_MS = 95;
const VOICE_THROTTLE_MS = 68;

let ctx: AudioContext | null = null;
let lastBrushAt = 0;
let lastVoiceAt = 0;

function getAudioContextCtor(): AudioContextCtor | undefined {
  if (typeof window === "undefined") return undefined;
  return (
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: AudioContextCtor })
      .webkitAudioContext
  );
}

function ensureCtx(): AudioContext | null {
  const Ctor = getAudioContextCtor();
  if (!Ctor) return null;
  if (!ctx) {
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

/** Pink-weighted noise (Paul Kellet's economy filter), mono. */
function makeNoiseBuffer(c: AudioContext, durationSec: number): AudioBuffer {
  const len = Math.max(1, Math.floor(c.sampleRate * durationSec));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    data[i] = (b0 + b1 + b2 + white * 0.18) * 0.85;
  }
  return buf;
}

function playBrush(c: AudioContext, now: number): void {
  const src = c.createBufferSource();
  src.buffer = makeNoiseBuffer(c, 0.14);
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.setValueAtTime(1.8, now);
  bp.frequency.setValueAtTime(620, now);
  bp.frequency.exponentialRampToValueAtTime(1850, now + 0.06);
  bp.frequency.exponentialRampToValueAtTime(920, now + 0.13);

  const gain = c.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.11, now + 0.028);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.135);

  src.connect(bp).connect(gain).connect(c.destination);
  src.start(now);
  src.stop(now + 0.14);
}

function playWood(c: AudioContext, now: number): void {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(385, now);
  osc.frequency.exponentialRampToValueAtTime(188, now + 0.048);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.18, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

  osc.connect(gain).connect(c.destination);
  osc.start(now);
  osc.stop(now + 0.07);

  // Tiny woody click transient
  const click = c.createBufferSource();
  click.buffer = makeNoiseBuffer(c, 0.02);
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(1350, now);
  bp.Q.setValueAtTime(2.5, now);
  const cg = c.createGain();
  cg.gain.setValueAtTime(0.07, now);
  cg.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
  click.connect(bp).connect(cg).connect(c.destination);
  click.start(now);
  click.stop(now + 0.02);
}

function playCeramic(c: AudioContext, now: number): void {
  [2150, 3290].forEach((freq, idx) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(idx === 0 ? 0.075 : 0.035, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(
      0.0008,
      now + (idx === 0 ? 0.095 : 0.065),
    );
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  });
}

function playChime(c: AudioContext, now: number): void {
  const notes = [523.25, 659.25, 783.99, 1174.66]; // C5 E5 G5 D6
  notes.forEach((freq, i) => {
    const t = now + i * 0.045;
    const osc = c.createOscillator();
    const over = c.createOscillator();
    const gain = c.createGain();
    const og = c.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t);
    over.type = "sine";
    over.frequency.setValueAtTime(freq * 2.756, t); // inharmonic glass partial

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.56);

    og.gain.setValueAtTime(0.001, t);
    og.gain.linearRampToValueAtTime(0.022, t + 0.005);
    og.gain.exponentialRampToValueAtTime(0.0005, t + 0.18);

    osc.connect(gain).connect(c.destination);
    over.connect(og).connect(c.destination);
    osc.start(t);
    over.start(t);
    osc.stop(t + 0.58);
    over.stop(t + 0.2);
  });
}

function playFirstTry(c: AudioContext, now: number): void {
  // Soft wooden stamp thump
  const thump = c.createOscillator();
  const tg = c.createGain();
  thump.type = "sine";
  thump.frequency.setValueAtTime(165, now);
  thump.frequency.exponentialRampToValueAtTime(78, now + 0.08);
  tg.gain.setValueAtTime(0.18, now);
  tg.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  thump.connect(tg).connect(c.destination);
  thump.start(now);
  thump.stop(now + 0.1);

  // Ascending glass arpeggio C5 E5 G5 B5 C6
  const arp = [523.25, 659.25, 783.99, 987.77, 1046.5];
  arp.forEach((freq, i) => {
    const t = now + 0.06 + i * 0.055;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.52);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.55);
  });
}

function playMiss(c: AudioContext, now: number): void {
  // Gentle 4-grain paper crumple
  const offsets = [0, 0.036, 0.082, 0.125];
  const freqs = [2400, 1750, 2900, 1500];
  offsets.forEach((off, idx) => {
    const t = now + off;
    const src = c.createBufferSource();
    src.buffer = makeNoiseBuffer(c, 0.055);
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(freqs[idx], t);
    bp.Q.setValueAtTime(2.2, t);
    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.085, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.052);
    src.connect(bp).connect(g).connect(c.destination);
    src.start(t);
    src.stop(t + 0.056);
  });

  // Soft warm low wooden drop
  const wood = c.createOscillator();
  const wg = c.createGain();
  wood.type = "triangle";
  wood.frequency.setValueAtTime(235, now + 0.02);
  wood.frequency.exponentialRampToValueAtTime(165, now + 0.18);
  wg.gain.setValueAtTime(0.001, now + 0.02);
  wg.gain.linearRampToValueAtTime(0.1, now + 0.03);
  wg.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
  wood.connect(wg).connect(c.destination);
  wood.start(now + 0.02);
  wood.stop(now + 0.22);
}

function playCombo(c: AudioContext, now: number): void {
  playBrush(c, now);
  const scale = [783.99, 880.0, 987.77, 1174.66, 1567.98]; // G5 A5 B5 D6 G6
  scale.forEach((freq, i) => {
    const t = now + 0.05 + i * 0.065;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.095, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.65);
    osc.connect(g).connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.68);
  });
}

function playPageTurn(c: AudioContext, now: number): void {
  const src = c.createBufferSource();
  src.buffer = makeNoiseBuffer(c, 0.11);
  const hp = c.createBiquadFilter();
  hp.type = "bandpass";
  hp.Q.setValueAtTime(1.4, now);
  hp.frequency.setValueAtTime(1400, now);
  hp.frequency.exponentialRampToValueAtTime(3200, now + 0.055);
  hp.frequency.exponentialRampToValueAtTime(1800, now + 0.1);

  const g = c.createGain();
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.065, now + 0.018);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.105);

  src.connect(hp).connect(g).connect(c.destination);
  src.start(now);
  src.stop(now + 0.11);
}

/** Cozy, barely-there marimba/wood syllable pip during typewriter text. */
function playVoicePip(c: AudioContext, now: number, baseHz: number): void {
  const jitter = 0.94 + Math.random() * 0.12;
  const freq = baseHz * jitter;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(freq * 1.04, now + 0.024);

  g.gain.setValueAtTime(0.0008, now);
  g.gain.linearRampToValueAtTime(0.028, now + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0005, now + 0.042);

  osc.connect(g).connect(c.destination);
  osc.start(now);
  osc.stop(now + 0.045);
}

function playVoiceAya(c: AudioContext, now: number): void {
  playVoicePip(c, now, 540);
}

function playVoiceYanagi(c: AudioContext, now: number): void {
  playVoicePip(c, now, 430);
}

function playTick(c: AudioContext, now: number): void {
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(680, now);
  osc.frequency.exponentialRampToValueAtTime(360, now + 0.025);
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.07, now + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);
  osc.connect(g).connect(c.destination);
  osc.start(now);
  osc.stop(now + 0.035);
}

function playCardFlip(c: AudioContext, now: number): void {
  const src = c.createBufferSource();
  src.buffer = makeNoiseBuffer(c, 0.13);
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.setValueAtTime(1.6, now);
  bp.frequency.setValueAtTime(900, now);
  bp.frequency.exponentialRampToValueAtTime(2600, now + 0.065);
  bp.frequency.exponentialRampToValueAtTime(1100, now + 0.125);
  const g = c.createGain();
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.095, now + 0.022);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.125);
  src.connect(bp).connect(g).connect(c.destination);
  src.start(now);
  src.stop(now + 0.13);
}

function playSwatchPin(c: AudioContext, now: number): void {
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(1480, now);
  osc.frequency.exponentialRampToValueAtTime(1920, now + 0.035);
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.055, now + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0008, now + 0.065);
  osc.connect(g).connect(c.destination);
  osc.start(now);
  osc.stop(now + 0.07);
}

/** Pitch multiplier gently lifted on streaks (max +5 semitones, musical). */
function streakLift(streak: number): number {
  const steps = Math.min(Math.max(0, streak - 1), 6);
  // Pentatonic-ish half-steps: 0, 0, 2, 2, 4, 5, 7 semitones
  const semis = [0, 0, 2, 2, 4, 5, 7][steps] ?? 0;
  return 2 ** (semis / 12);
}

function playChimeWithLift(c: AudioContext, now: number, lift = 1): void {
  const notes = [523.25, 659.25, 783.99, 1174.66]; // C5 E5 G5 D6
  notes.forEach((base, i) => {
    const freq = base * lift;
    const t = now + i * 0.045;
    const osc = c.createOscillator();
    const over = c.createOscillator();
    const gain = c.createGain();
    const og = c.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t);
    over.type = "sine";
    over.frequency.setValueAtTime(freq * 2.756, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.56);

    og.gain.setValueAtTime(0.001, t);
    og.gain.linearRampToValueAtTime(0.022, t + 0.005);
    og.gain.exponentialRampToValueAtTime(0.0005, t + 0.18);

    osc.connect(gain).connect(c.destination);
    over.connect(og).connect(c.destination);
    osc.start(t);
    over.start(t);
    osc.stop(t + 0.58);
    over.stop(t + 0.2);
  });
}

function playFirstTryWithLift(c: AudioContext, now: number, lift = 1): void {
  const thump = c.createOscillator();
  const tg = c.createGain();
  thump.type = "sine";
  thump.frequency.setValueAtTime(165, now);
  thump.frequency.exponentialRampToValueAtTime(78, now + 0.08);
  tg.gain.setValueAtTime(0.18, now);
  tg.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  thump.connect(tg).connect(c.destination);
  thump.start(now);
  thump.stop(now + 0.1);

  const arp = [523.25, 659.25, 783.99, 987.77, 1046.5];
  arp.forEach((base, i) => {
    const freq = base * lift;
    const t = now + 0.06 + i * 0.055;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.52);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.55);
  });
}

const RECIPES: Record<StudioSound, (c: AudioContext, now: number) => void> = {
  brush: playBrush,
  wood: playWood,
  ceramic: playCeramic,
  chime: playChime,
  firstTry: playFirstTry,
  miss: playMiss,
  combo: playCombo,
  pageTurn: playPageTurn,
  voiceAya: playVoiceAya,
  voiceYanagi: playVoiceYanagi,
  tick: playTick,
  cardFlip: playCardFlip,
  swatchPin: playSwatchPin,
};

/**
 * Plays studio sounds unless the player muted them in Settings. Call it in
 * a component's setup; the returned functions are safe to call anywhere.
 */
export function useStudioAudio() {
  const store = useGameStore();

  function play(sound: StudioSound, delayMs = 0): void {
    if (store.soundMuted) return;
    const c = ensureCtx();
    if (!c) return;
    try {
      RECIPES[sound](c, c.currentTime + delayMs / 1000);
    } catch {
      // A sound is never worth breaking the game over.
    }
  }

  /** Match/first-try chime gently lifted along a pentatonic curve by streak. */
  function playMatch(kind: "chime" | "firstTry", streak = 1): void {
    if (store.soundMuted) return;
    const c = ensureCtx();
    if (!c) return;
    try {
      const lift = streakLift(streak);
      if (kind === "firstTry") playFirstTryWithLift(c, c.currentTime, lift);
      else playChimeWithLift(c, c.currentTime, lift);
    } catch {
      // ignore
    }
  }

  /** Brush swish, at most once per 95ms (for continuous drags/swipes). */
  function playBrushThrottled(): void {
    const t = performance.now();
    if (t - lastBrushAt < BRUSH_THROTTLE_MS) return;
    lastBrushAt = t;
    play("brush");
  }

  /** Gentle dialogue voice pip, throttled so fast typing stays musical. */
  function playVoiceThrottled(speaker: "aya" | "yanagi"): void {
    const t = performance.now();
    if (t - lastVoiceAt < VOICE_THROTTLE_MS) return;
    lastVoiceAt = t;
    play(speaker === "yanagi" ? "voiceYanagi" : "voiceAya");
  }

  return { play, playMatch, playBrushThrottled, playVoiceThrottled };
}
