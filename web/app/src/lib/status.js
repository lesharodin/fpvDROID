// Status.kt: the radio's status JSON (Radio::status_json) as the UI reads it
import { ANALOG, HDZERO } from './kinds.js';

const kindOf = (s) => (s === 'hdzero' ? HDZERO : ANALOG);
const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** json: the status text, or the object already parsed */
export function parseStatus(json) {
  const o = typeof json === 'string' ? JSON.parse(json) : json;
  // fpvDROID reports the decoder and both receive paths separately.
  const bars = db => db >= 35 ? 4 : db >= 25 ? 3 : db >= 15 ? 2 : db > 0 ? 1 : 0;
  const a = o.antennas;
  const w = o.watch ?? (o.mode === 'watch' && o.video ? {
    ...o.video, kind: o.kind, mhz: o.watch_hz / 1e6, bars: bars(o.snr_db),
    antennas: a?.diversity === 'off' ? 1 : 2, dropped: o.hdz?.dropped ?? o.decode_dropped,
    usb: o.wedged || o.usb_unstable ? 'unstable' : o.fallback ? 'fallback' : 'ok',
    picture: (o.picture_poor ?? o.video.holding) ? 'poor' : 'ok',
  } : null);
  const paths = o.ant_snr_db ?? (a ? [a.snr_a, a.snr_b] : []);
  const watch = w ? {
    kind: kindOf(w.kind), mhz: num(w.mhz), name: w.name ?? '', locked: w.locked === true, fps: num(w.fps),
    bars: num(w.bars), antennas: num(w.antennas, 1), latencyMs: num(w.latency_ms), dropped: num(w.dropped), usb: w.usb ?? 'ok',
    poor: w.picture === 'poor', // the decoder calls the picture hard to fly on; missing (an older radio): no
  } : null;
  // the status packet's byte: bit 7 = the VTX has a sensor, bit 6 = heat protect, bits 3..0 = level 0..8 (hdzero-vtx)
  const t = num(o.link?.vtx_temp);
  const age = o.video?.frame_age_ms ?? o.hdz?.frame_age_ms;
  return {
    mode: o.mode ?? 'idle', freqHz: num(o.freq_hz), scanStep: num(o.scan_step), scanSteps: num(o.scan_steps), watch,
    antSnrDb: Array.isArray(paths) ? paths.map((x) => (typeof x === 'number' ? x : NaN)) : [],
    snrDb: 'snr_db' in o && o.snr_db != null ? num(o.snr_db, NaN) : null,
    frameAgeMs: typeof age === 'number' && age >= 0 ? age : null, // -1: no frame yet
    pilots: (o.pilots ?? []).map((p) => ({ kind: kindOf(p.kind), mhz: num(p.mhz), name: p.name ?? '', std: p.std ?? '', bars: num(p.bars, bars(p.snr)), ageS: num(p.age_s) })),
    dspLoad: num(o.dsp_load), dropped: num(o.dropped), decodeDropped: num(o.decode_dropped), gainDb: num(o.gain_db),
    latency: o.latency ?? {}, chip: o.chip ?? '', usb3: o.usb3 === true,
    vtxTemp: t & 0x80 ? Math.min(t & 0xf, 8) : null, vtxHot: (t & 0xc0) === 0xc0,
    antActive: typeof o.ant_active === 'number' ? o.ant_active : a?.diversity === 'best' ? a.active : null, // Diversity "Best": the antenna receiving now (0 = A)
    // HDZero: the shape the VTX says its picture has (null: not known), and the mode it says it is in when that is
    // one the decoder does not take (then no picture comes)
    aspect: o.aspect === '4:3' || o.aspect === '16:9' ? o.aspect : null,
    undecoded: (o.hdz_decoded ?? o.hdz?.decoded) === false ? (o.hdz_format ?? o.hdz?.mode ?? '') : null,
  };
}

/** The shape the picture is shown at: HDZero's as the VTX says it (kept while it is not known), analog 4:3. */
export function pictureAspect(s, last) {
  if (s.watch?.kind !== HDZERO) return 4 / 3;
  return s.aspect === '16:9' ? 16 / 9 : s.aspect === '4:3' ? 4 / 3 : last;
}
