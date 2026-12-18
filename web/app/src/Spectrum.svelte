<script>
  import { untrack } from 'svelte';
  import { trace, demoBand } from './lib/spectrum.js';
  import { nearestChannel } from './lib/channels.js';
  let { app, onclose, demo } = $props();
  const bands = [[5600, 5950], [5300, 5650], [5300, 5950]];
  let range = $state(0), selected = $state(5806), data = $state(null), error = $state('');
  const lo = $derived(bands[range][0]), hi = $derived(bands[range][1]);
  const pct = mhz => 100 * (mhz - lo) / (hi - lo);
  const channel = $derived(nearestChannel(app.channels, selected));

  $effect(() => {
    const start = lo, end = hi;
    let done = false, timer, pass = 0;
    data = null;
    error = '';
    async function request(op) {
      const r = await app.command(op + ' ' + start + ' ' + end);
      if (!r.ok) throw new Error(r.text);
      return r.text;
    }
    async function refresh() {
      try {
        if (!pass) await request('sweep');
        if (done) return;
        const frame = demo ? demoBand(start, end, pass) : JSON.parse(await request('spectrum'));
        if (done) return;
        data = frame;
        pass++;
        timer = setTimeout(refresh, 150);
      } catch (e) {
        if (!done) error = e.message;
      }
    }
    untrack(refresh);
    return () => { done = true; clearTimeout(timer); };
  });
</script>

<div class="scope" role="dialog" aria-modal="true" aria-label="Spectrum">
  <header>
    <strong>Spectrum</strong>
    <span>{demo ? 'Demo · ' : ''}{data?.sweeps ?? 0} sweeps</span>
    <button onclick={() => onclose()}>Back</button>
  </header>
  <nav>
    {#each bands as band, i}
      <button aria-pressed={i === range} onclick={() => { range = i; selected = i === 1 ? 5547 : 5806; }}>{band.join('–')} MHz</button>
    {/each}
  </nav>
  {#if error}<p role="alert">{error}</p>{/if}
  <div class="plot">
    {#each [60,45,30,15,0] as db}
      <div class="axis" style:top="{100 - db / .6}%">{db} dB</div>
    {/each}
    {#if data}
      {#each data.signals as s}
        <div class="span" style:left="{Math.max(0,pct(s.lo_mhz))}%" style:width="{Math.min(100,pct(s.hi_mhz))-Math.max(0,pct(s.lo_mhz))}%"></div>
      {/each}
      <svg viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true">
        <path d={trace(data,lo,hi)} fill="none" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke" />
      </svg>
      {#if data.at_mhz >= lo && data.at_mhz <= hi}<i style:left="{pct(data.at_mhz)}%"></i>{/if}
    {/if}
    <i class="cursor" style:left="{pct(selected)}%"></i>
    <input aria-label="Frequency in MHz" type="range" min={lo} max={hi} bind:value={selected} />
    <div class="ticks">{#each [0,1,2,3,4] as n}<span>{Math.round(lo+(hi-lo)*n/4)}</span>{/each}</div>
  </div>
  <div class="signals">
    {#each data?.signals ?? [] as s}
      <span>{s.label} · {Math.round(s.lo_mhz)}–{Math.round(s.hi_mhz)} MHz{s.active ? '' : ' · beacon'}</span>
    {/each}
    {#each data?.carriers ?? [] as c}
      <button onclick={() => selected = Math.max(lo,Math.min(hi,Math.round(c.mhz)))}>{c.mhz.toFixed(1)} MHz · {Math.round(c.snr)} dB</button>
    {/each}
  </div>
  <footer>
    <strong>{channel?.name ?? ''} {selected} MHz</strong>
    <button onclick={() => onclose({hz: selected * 1e6, kind: 0})}>Watch analog</button>
    <button onclick={() => onclose({hz: selected * 1e6, kind: 1})}>Watch HDZero</button>
  </footer>
</div>
<style>
  .scope { position:fixed; inset:0; z-index:100; background:var(--surface); color:var(--text); display:flex; flex-direction:column; gap:14px; padding:clamp(12px,3vw,40px); overflow:auto; }
  header,nav,footer,.signals,.ticks { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
  header strong { font-size:22px; }
  header span,.ticks,.axis { color:var(--text2); font:12px 'Plex Mono'; }
  header button { margin-left:auto; }
  button { padding:10px 14px; border:1px solid var(--button-line); border-radius:8px; color:var(--text); background:var(--raised); cursor:pointer; }
  button:hover,button[aria-pressed=true] { border-color:var(--accent); color:var(--accent); background:var(--selected); }
  .plot { position:relative; margin:14px 14px 30px 48px; min-height:130px; flex:1; background:var(--void); }
  svg,input { position:absolute; inset:0; width:100%; height:100%; margin:0; }
  input { opacity:0; cursor:crosshair; }
  .plot:focus-within { outline:1px solid var(--accent); }
  .span,i { position:absolute; top:0; bottom:0; background:#b9a6ff25; }
  i { width:1px; background:var(--text3); }
  .cursor { background:var(--caution); }
  .axis { position:absolute; width:100%; text-indent:-46px; border-top:1px solid var(--line); }
  .ticks { position:absolute; top:104%; width:100%; justify-content:space-between; }
  .signals { max-height:96px; overflow:auto; flex:none; color:var(--hdzero); font-size:13px; }
  footer strong { margin-right:auto; font:500 17px 'Plex Mono'; color:var(--caution); }
</style>
