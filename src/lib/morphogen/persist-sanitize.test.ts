import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PARAMS, DEFAULT_PRESET } from "./presets.ts";
import { DEFAULT_KEY, DEFAULT_MODE } from "./theory.ts";
import { sanitizePersistedInstrument, sanitizeSimParams, safeFixed } from "./persist-sanitize.ts";

describe("sanitizeSimParams", () => {
  it("replaces missing or non-numeric chemistry with factory Living values", () => {
    const p = sanitizeSimParams({ feed: "bad", kill: null, du: undefined });
    assert.equal(p.feed, DEFAULT_PARAMS.feed);
    assert.equal(p.kill, DEFAULT_PARAMS.kill);
    assert.equal(p.du, DEFAULT_PARAMS.du);
    assert.equal(p.dv, DEFAULT_PARAMS.dv);
    assert.equal(p.paletteId, DEFAULT_PARAMS.paletteId);
  });

  it("keeps a valid older Living snapshot", () => {
    const p = sanitizeSimParams({
      feed: 0.045,
      kill: 0.06,
      du: 1,
      dv: 0.4,
      speed: 1,
      brushSize: 0.03,
      brushStrength: 1,
      imageMix: 0.35,
      imageMode: "inoculate",
      paletteId: "morpho",
      glow: 1.45,
      vignette: 0.16,
      steps: 22,
    });
    assert.equal(p.feed, 0.045);
    assert.equal(p.kill, 0.06);
    assert.equal(p.dv, 0.4);
    assert.equal(p.paletteId, "morpho");
  });
});

describe("sanitizePersistedInstrument", () => {
  it("recovers from a corrupt blob that would crash the HUD", () => {
    const s = sanitizePersistedInstrument({
      presetId: "living",
      params: { feed: "bad", kill: null },
      waveform: 9,
      keyId: "nope",
      volume: "x",
    });
    assert.equal(s.params.feed, DEFAULT_PARAMS.feed);
    assert.equal(s.presetId, DEFAULT_PRESET.id);
    assert.equal(s.keyId, DEFAULT_KEY);
    assert.equal(s.modeId, DEFAULT_MODE);
    assert.equal(s.volume, 0.7);
    assert.equal(safeFixed(s.params.feed, 4), DEFAULT_PARAMS.feed.toFixed(4));
  });

  it("drops unreadable patches and tracks", () => {
    const s = sanitizePersistedInstrument({
      patches: [null, { id: "p1", name: "Keep", params: { feed: 0.03 } }, { name: "no-id" }],
      tracks: ["x", { id: "t1", title: "Song" }],
    });
    assert.equal(s.patches.length, 1);
    assert.equal(s.patches[0]?.id, "p1");
    assert.equal(s.tracks.length, 1);
    assert.equal(s.tracks[0]?.title, "Song");
  });
});
