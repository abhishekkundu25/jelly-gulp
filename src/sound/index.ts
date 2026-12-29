import type { GameEvent, Truth } from "../contract.ts";
import type { score } from "./sea.ts";

const key = "jelly-gulp.muted";

/** A gesture may arrive before the loading screen has gone or the sound file is ready. */
export function createSound(hasBeats: boolean) {
  let ctx: AudioContext | undefined, music: ReturnType<typeof score> | undefined;
  let make: typeof score | undefined, button: HTMLButtonElement | undefined;
  let muted = false, paused = false;
  try { muted = localStorage.getItem(key) === "1"; } catch {}

  // Opening a desktop output device can block input for a tenth of a second.
  // Prepare it behind the loading screen. No graph is attached until a gesture.
  const open = () => new AudioContext({ latencyHint: "interactive" });
  let waiting: AudioContext | undefined;
  if (!muted && !document.hidden && matchMedia("(pointer: fine)").matches) {
    try {
      waiting = open();
      void waiting.suspend().catch(() => {});
    } catch {}
  }

  function wake() {
    if (paused || muted || document.hidden || ctx?.state === "running") return;
    try {
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
      if (session) session.type = "playback";
    } catch {}
    try {
      ctx ??= waiting ?? open();
      waiting = undefined;
      void ctx.resume().catch(() => {});
      if (make) music ??= make(ctx, hasBeats);
    } catch { /* Leave the game playable without an output device. */ }
  }

  function rest() {
    if (!ctx) return;
    music?.rest(ctx.currentTime);
    void ctx.suspend().catch(() => {});
  }

  function show() {
    if (!button) return;
    button.setAttribute("aria-pressed", String(muted));
    button.innerHTML = `<svg style="pointer-events:none" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path fill="currentColor" d="M3 10v4h4l5 4V6l-5 4z"/><path d="${muted ? "M16 10l5 5m0-5-5 5" : "M16 9q3 3 0 6m3-9q6 6 0 12"}"/></svg>`;
  }

  function toggle() {
    muted = !muted;
    try { localStorage.setItem(key, muted ? "1" : "0"); } catch {}
    show();
    if (muted) rest();
    else wake();
  }
  for (const name of ["pointerdown", "touchend"]) addEventListener(name, e => { if (e.target !== button) wake(); });
  addEventListener("keydown", e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.toLowerCase() === "m") toggle();
    else wake();
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) rest(); });
  addEventListener("pagehide", rest);

  return {
    load(page: HTMLElement) {
      void import("./sea.ts").then(module => {
        make = module.score;
        if (ctx && !muted) music = make(ctx, hasBeats);
      }).catch(() => {});
      button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", "Mute sound");
      button.style.cssText = "position:absolute;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));width:42px;height:42px;display:grid;place-items:center;border:0;border-radius:50%;color:white;background:#0b5a7a55;pointer-events:auto;cursor:pointer;touch-action:manipulation";
      button.addEventListener("click", e => { e.stopPropagation(); toggle(); });
      button.addEventListener("keydown", e => { if (e.code === "Space" || e.code === "Enter") e.stopPropagation(); });
      button.addEventListener("mousedown", e => e.preventDefault());
      show();
      page.append(button);
    },
    pause(value: boolean) {
      paused = value;
      if (value) rest();
      else if (ctx) wake();
    },
    hear(truth: Truth, events: readonly GameEvent[]) {
      if (ctx?.state !== "running" || !music || muted || paused || document.hidden) return;
      music.hear(ctx.currentTime + .003, truth, events);
    },
  };
}
