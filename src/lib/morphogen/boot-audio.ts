/** Shared boot flags for Enter before React hydrates. */

export type MorphosBootWindow = Window & {
  __morphosHydrated?: boolean;
  __morphosQueuedEnter?: boolean;
  __morphosAudioCtx?: AudioContext;
  webkitAudioContext?: typeof AudioContext;
};

export function bootWindow(): MorphosBootWindow | null {
  if (typeof window === "undefined") return null;
  return window as MorphosBootWindow;
}

export function markMorphosHydrated() {
  const w = bootWindow();
  if (w) w.__morphosHydrated = true;
}

export function consumeQueuedEnter(): boolean {
  const w = bootWindow();
  if (!w?.__morphosQueuedEnter) return false;
  w.__morphosQueuedEnter = false;
  return true;
}

export function takeBootAudioContext(): AudioContext | null {
  const w = bootWindow();
  const ctx = w?.__morphosAudioCtx ?? null;
  if (w) w.__morphosAudioCtx = undefined;
  return ctx;
}

export const MORPHOS_BOOT_SCRIPT = `(function(){
  var w = window;
  w.__morphosHydrated = false;
  w.__morphosQueuedEnter = false;
  document.addEventListener("pointerdown", function(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (!t.closest("[data-enter]")) return;
    try {
      var C = w.AudioContext || w.webkitAudioContext;
      if (C && !w.__morphosAudioCtx) w.__morphosAudioCtx = new C({ latencyHint: "interactive" });
      if (w.__morphosAudioCtx && w.__morphosAudioCtx.state !== "running") w.__morphosAudioCtx.resume();
    } catch (err) {}
    if (!w.__morphosHydrated) w.__morphosQueuedEnter = true;
  }, true);
})();`;
