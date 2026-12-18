// Each null bin is an unvisited frequency. Start a new path after the gap.
export function trace(data, lo, hi) {
  let line = '', pen = 'M';
  data.db.forEach((v, i) => {
    const mhz = data.first_mhz + i * data.bin_mhz;
    if (!Number.isFinite(v) || mhz < lo || mhz > hi) { pen = 'M'; return; }
    line += pen + ((mhz - lo) * 1000 / (hi - lo)).toFixed(2) + ' ' + (240 - 4 * Math.max(0, Math.min(60, v))).toFixed(2);
    pen = 'L';
  });
  return line;
}

export function demoBand(lo, hi, pass) {
  const carriers = [{ mhz: 5658, snr: 36 }, { mhz: 5806, snr: 43, kind: 'hdzero' }]
    .filter(c => c.mhz >= lo && c.mhz <= hi);
  return { first_mhz: lo, bin_mhz: 1, sweeps: Math.floor(pass / 10), at_mhz: lo + (pass % 10) * (hi - lo) / 10,
    carriers, signals: hi > 5796 ? [{lo_mhz:5796, hi_mhz:5816, label:'HDZero', active:true}] : [],
    db: Array.from({length: hi - lo + 1}, (_, i) => 3 + Math.sin(i * 123 + pass) * 2 +
      carriers.reduce((v, c) => v + c.snr * Math.exp(-(((i + lo - c.mhz) / 8) ** 4)), 0)) };
}
