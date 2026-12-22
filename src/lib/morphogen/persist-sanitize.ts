import {
  DEFAULT_PARAMS,
  DEFAULT_PRESET,
  DEFAULT_WAVEFORM,
  PALETTES,
  PRESETS,
  WAVEFORMS,
  type ImageMode,
  type SimParams,
  type WaveformId,
} from "./presets.ts";
import {
  DEFAULT_KEY,
  DEFAULT_MODE,
  DEFAULT_PITCH_MAX,
  DEFAULT_PITCH_MIN,
  KEYS,
  MODES,
  clampPitchRange,
  type KeyId,
  type ModeId,
} from "./theory.ts";
const DEFAULT_VIBRATO_RATE = 5.2;
const DEFAULT_VIBRATO_DEPTH = 0;
const DEFAULT_ORBIT_RATE = 0;
const DEFAULT_LISTEN = 0.55;

const IMAGE_MODES = new Set<ImageMode>(["develop", "inoculate", "resist", "palette"]);
const PALETTE_IDS = new Set(PALETTES.map((p) => p.id).concat("image"));
const PRESET_IDS = new Set(PRESETS.map((p) => p.id).concat("custom"));
const WAVE_IDS = new Set(WAVEFORMS.map((w) => w.id));
const KEY_IDS = new Set(KEYS.map((k) => k.id));
const MODE_IDS = new Set(MODES.map((m) => m.id));

export function finiteNumber(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

export function safeFixed(value: unknown, digits: number, fallback = 0): string {
  return finiteNumber(value, fallback).toFixed(digits);
}

function clamp(value: unknown, fallback: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, finiteNumber(value, fallback)));
}

export function sanitizeSimParams(raw: unknown): SimParams {
  const src = raw && typeof raw === "object" ? (raw as Partial<SimParams>) : {};
  const imageMode = IMAGE_MODES.has(src.imageMode as ImageMode)
    ? (src.imageMode as ImageMode)
    : DEFAULT_PARAMS.imageMode;
  const paletteId =
    typeof src.paletteId === "string" && PALETTE_IDS.has(src.paletteId)
      ? src.paletteId
      : DEFAULT_PARAMS.paletteId;
  return {
    feed: clamp(src.feed, DEFAULT_PARAMS.feed, 0.01, 0.09),
    kill: clamp(src.kill, DEFAULT_PARAMS.kill, 0.03, 0.08),
    du: clamp(src.du, DEFAULT_PARAMS.du, 0.2, 1.25),
    dv: clamp(src.dv, DEFAULT_PARAMS.dv, 0.1, 0.65),
    speed: clamp(src.speed, DEFAULT_PARAMS.speed, 0.35, 1.2),
    brushSize: clamp(src.brushSize, DEFAULT_PARAMS.brushSize, 0.008, 0.12),
    brushStrength: clamp(src.brushStrength, DEFAULT_PARAMS.brushStrength, 0, 1),
    imageMix: clamp(src.imageMix, DEFAULT_PARAMS.imageMix, 0, 1),
    imageMode,
    paletteId,
    glow: clamp(src.glow, DEFAULT_PARAMS.glow, 0.2, 2.6),
    vignette: clamp(src.vignette, DEFAULT_PARAMS.vignette, 0, 1),
    steps: Math.round(clamp(src.steps, DEFAULT_PARAMS.steps, 4, 40)),
  };
}

export type PersistPatch = {
  id: string;
  name: string;
  savedAt: number;
  presetId: string;
  params: SimParams;
};

export type PersistTrack = {
  id: string;
  title: string;
  origin: unknown;
  url: string;
};

export type SanitizedPersist = {
  params: SimParams;
  presetId: string;
  waveform: WaveformId;
  keyId: KeyId;
  modeId: ModeId;
  compassKey: boolean;
  pitchMinHz: number;
  pitchMaxHz: number;
  vibratoRate: number;
  vibratoDepth: number;
  orbitRate: number;
  listen: number;
  volume: number;
  tdUrl: string;
  tdGrid: boolean;
  gyroOn: boolean;
  audioOn: boolean;
  patches: PersistPatch[];
  artistName: string;
  artistUrl: string;
  artistIg: string;
  artistX: string;
  audioName: string;
  audioUrl: string;
  audioIg: string;
  audioX: string;
  releaseTitle: string;
  trackTitle: string;
  tracks: PersistTrack[];
};

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function sanitizePatches(raw: unknown): PersistPatch[] {
  if (!Array.isArray(raw)) return [];
  const out: PersistPatch[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const p = item as Partial<PersistPatch>;
    if (typeof p.id !== "string" || !p.id) continue;
    out.push({
      id: p.id,
      name: asString(p.name, "Patch"),
      savedAt: finiteNumber(p.savedAt, Date.now()),
      presetId: typeof p.presetId === "string" && PRESET_IDS.has(p.presetId) ? p.presetId : DEFAULT_PRESET.id,
      params: sanitizeSimParams(p.params),
    });
    if (out.length >= 12) break;
  }
  return out;
}

function sanitizeTracks(raw: unknown): PersistTrack[] {
  if (!Array.isArray(raw)) return [];
  const out: PersistTrack[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const t = item as Partial<PersistTrack>;
    if (typeof t.id !== "string" || !t.id) continue;
    out.push({
      id: t.id,
      title: asString(t.title, "Track"),
      origin: t.origin ?? null,
      url: "",
    });
    if (out.length >= 12) break;
  }
  return out;
}

/** Coerce a persisted instrument blob into playable factory-safe values. */
export function sanitizePersistedInstrument(raw: unknown): SanitizedPersist {
  const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const params = sanitizeSimParams(src.params);
  const presetId =
    typeof src.presetId === "string" && PRESET_IDS.has(src.presetId) ? src.presetId : DEFAULT_PRESET.id;
  const waveform = WAVE_IDS.has(src.waveform as WaveformId)
    ? (src.waveform as WaveformId)
    : DEFAULT_WAVEFORM;
  const keyId = KEY_IDS.has(src.keyId as KeyId) ? (src.keyId as KeyId) : DEFAULT_KEY;
  const modeId = MODE_IDS.has(src.modeId as ModeId) ? (src.modeId as ModeId) : DEFAULT_MODE;
  const range = clampPitchRange(
    finiteNumber(src.pitchMinHz, DEFAULT_PITCH_MIN),
    finiteNumber(src.pitchMaxHz, DEFAULT_PITCH_MAX),
  );
  return {
    params,
    presetId,
    waveform,
    keyId,
    modeId,
    compassKey: asBool(src.compassKey, false),
    pitchMinHz: range.min,
    pitchMaxHz: range.max,
    vibratoRate: clamp(src.vibratoRate, DEFAULT_VIBRATO_RATE, 0.5, 12),
    vibratoDepth: clamp(src.vibratoDepth, DEFAULT_VIBRATO_DEPTH, 0, 1),
    orbitRate: clamp(src.orbitRate, DEFAULT_ORBIT_RATE, 0, 8),
    listen: clamp(src.listen, DEFAULT_LISTEN, 0, 1),
    volume: clamp(src.volume, 0.7, 0, 1),
    tdUrl: asString(src.tdUrl, "ws://127.0.0.1:9980"),
    tdGrid: asBool(src.tdGrid, true),
    gyroOn: asBool(src.gyroOn, true),
    audioOn: asBool(src.audioOn, true),
    patches: sanitizePatches(src.patches),
    artistName: asString(src.artistName),
    artistUrl: asString(src.artistUrl),
    artistIg: asString(src.artistIg),
    artistX: asString(src.artistX),
    audioName: asString(src.audioName),
    audioUrl: asString(src.audioUrl),
    audioIg: asString(src.audioIg),
    audioX: asString(src.audioX),
    releaseTitle: asString(src.releaseTitle),
    trackTitle: asString(src.trackTitle),
    tracks: sanitizeTracks(src.tracks),
  };
}
