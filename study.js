// Study room: focus and break timer, a cozy desk, and study music made live in the browser (no audio files).
const SETS = [{ id: 'p25', t: 'Classic', w: 25, b: 5 }, { id: 'p50', t: 'Deep', w: 50, b: 10 }];
const TRACKS = [['lofi', 'Lo-fi beats'], ['piano', 'Soft piano'], ['pads', 'Slow and dreamy'], ['none', 'No music']];
const AMB = [['rain', 'Rain', 'drop'], ['fire', 'Fireplace', 'flame'], ['waves', 'Waves', 'loop'], ['night', 'Crickets', 'moon']];
IC.lamp = '<path d="M8 4h8l3.500 8h-15ZM12 12v7M8 20h8"/>'; IC.vol = '<path d="M4 10v4h3.500L12 18V6L7.500 10ZM15.500 9.500a3.500 3.500 0 0 1 0 5M18 7a7 7 0 0 1 0 10"/>'; IC.quiet = '<path d="M4 10v4h3.500L12 18V6L7.500 10ZM16 9.500l5 5M21 9.500l-5 5"/>';
L.timings = [() => prof().timings, (_, v) => put('profile', { timings: v })];
L.study = [k => D(k).study, (k, v) => putD(k, { study: v })];
ui.study = { id: 'p25', w: 25, b: 5, kind: 'work', left: 1500, end: 0, round: 0, t: '', listen: false };

const sset = () => ({ vol: 55, mute: false, track: 'lofi', ...prof().study, amb: { rain: true, ...prof().study?.amb } });
const sSpan = () => (ui.study.kind === 'work' ? ui.study.w : ui.study.b) * 60;
const sClock = () => `${p2(Math.floor(ui.study.left / 60))}:${p2(ui.study.left % 60)}`;
const sDone = () => clamp(1 - ui.study.left / (sSpan() || 1), 0, 1);
const sMoon = () => { const f = sDone(); return `translate(${(500 + f * 270).toFixed(1)}px,${(215 - Math.sin(f * Math.PI) * 105).toFixed(1)}px)`; };
const sFresh = () => ui.study.left === sSpan();
// A running session survives a page reload on this device.
const sKeep = () => { if (demo) return; try { ui.study.end ? localStorage.setItem('planner27study', JSON.stringify(ui.study)) : localStorage.removeItem('planner27study'); } catch {} };
try { const o = JSON.parse(localStorage.getItem('planner27study')); if (o?.end > Date.now()) ui.study = { ...ui.study, ...o }; else localStorage.removeItem('planner27study'); } catch {}

function sTick() {
  const s = ui.study; if (!s.end) return;
  s.left = Math.max(0, Math.round((s.end - Date.now()) / 1000));
  if (s.left) { // light touch each second instead of redrawing the page
    const m = document.getElementById('smoon'), n = document.getElementById('navt');
    if (m) { sPaint(); m.style.transform = sMoon(); }
    if (n) n.textContent = sClock(); return;
  }
  if (s.kind === 'work') {
    const k = today(), d = D(k); s.round++;
    putD(k, { focus: num(d.focus) + s.w, seeds: num(d.seeds) + 1, study: [...(d.study || []), { id: uid(), t: s.t.trim(), m: s.w }] });
    if (s.b) Object.assign(s, { kind: 'rest', left: s.b * 60, end: Date.now() + s.b * 60000 }); else Object.assign(s, { left: s.w * 60, end: 0 });
    confetti(); toast(`${plural(s.w, 'minute')} studied. ${s.b ? `Take ${plural(s.b, 'minute')} off` : 'A flower grew in your garden'}`);
  } else { Object.assign(s, { kind: 'work', left: s.w * 60, end: 0 }); sound([784, 659, 784, 988], .16, 'triangle'); toast('Break over. Start again when you are ready'); }
  sKeep(); sMusic(); render();
}
setInterval(sTick, 1000);
const sPause = () => { const s = ui.study; if (!s.end) return; sTick(); if (s.end) s.left = Math.max(1, Math.round((s.end - Date.now()) / 1000)); s.end = 0; sKeep(); };

// ---- Music. Every sound is synthesised here, so it works offline and belongs to the planner. ----
const hz = m => 440 * 2 ** ((m - 69) / 12), pickOf = a => a[Math.random() * a.length | 0];
const PROG = [[[50, 65, 69, 72, 76], [43, 65, 69, 71, 76], [48, 64, 67, 71, 74], [45, 64, 67, 71, 72]], [[41, 57, 60, 64, 67], [40, 59, 62, 64, 67], [50, 57, 60, 64, 65], [48, 59, 62, 64, 67]], [[45, 60, 64, 67, 71], [41, 57, 60, 64, 67], [48, 59, 62, 64, 67], [43, 59, 62, 65, 69]]];
const TUNE = [72, 74, 76, 79, 81, 84];
function noise(x, sec, fn) { const b = x.createBuffer(1, x.sampleRate * sec, x.sampleRate), d = b.getChannelData(0); fn(d, x.sampleRate); return b; }
const white = d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; };
function engine(x) {
  const e = { x, amb: {} }, G = (v, to) => { const g = x.createGain(); g.gain.value = v; g.connect(to); return g; }, B = (type, f, to, q = .7) => { const n = x.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const lim = x.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; lim.connect(x.destination);
  e.out = G(0, lim); e.room = x.createConvolver();
  e.room.buffer = (() => { const n = x.sampleRate * 2.2, b = x.createBuffer(2, n, x.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; } return b; })();
  e.room.connect(G(.22, e.out)); e.G = G; e.B = B; e.hiss = noise(x, 1, white);
  const loop = (name, buf, chain) => { const s = x.createBufferSource(); s.buffer = buf; s.loop = true; e.amb[name] = G(0, e.out); s.connect(chain(e.amb[name])); s.start(); };
  const long = noise(x, 6, white);
  loop('rain', long, to => { const hp = B('highpass', 500, to); return B('lowpass', 5200, hp); });
  loop('waves', long, to => { const swell = G(.5, to), o = x.createOscillator(), a = x.createGain(); o.frequency.value = .09; a.gain.value = .42; o.connect(a).connect(swell.gain); o.start(); return B('lowpass', 620, swell); });
  loop('fire', noise(x, 9, (d, r) => {
    let b = 0; for (let i = 0; i < d.length; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 1.6; }
    for (let n = 0; n < 75; n++) { const at = Math.random() * (d.length - 2000) | 0, v = .12 + Math.random() ** 3 * .7, len = r * (.002 + Math.random() * .012); for (let i = 0; i < len * 4 && at + i < d.length; i++) d[at + i] += (Math.random() * 2 - 1) * v * Math.exp(-i / len); }
  }), to => B('lowpass', 4200, to));
  loop('night', noise(x, 7, (d, r) => { for (const [f, gap, v, off] of [[4300, .9, .5, 0], [3700, 1.4, .3, .35], [4800, 2.3, .22, .8]]) for (let t = off; t < 6.6; t += gap) for (let p = 0; p < 4; p++) { const a = (t + p * .055) * r | 0, n = r * .034 | 0; for (let i = 0; i < n && a + i < d.length; i++) d[a + i] += Math.sin(6.2832 * f * i / r) * Math.sin(Math.PI * i / n) * v; } }), to => to);
  loop('vinyl', noise(x, 5, d => { for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * .035; for (let n = 0; n < 60; n++) { const a = Math.random() * d.length | 0; d[a] = (Math.random() - .5) * 1.5; } }), to => B('lowpass', 3800, to));
  return e;
}
const AMBV = { rain: .11, waves: .5, fire: .55, night: .07 };
function tone(e, to, t, f, len, v, type = 'sine', att = .008) {
  const o = e.x.createOscillator(), g = e.x.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0004, t + Math.max(len, att + .05)); o.connect(g).connect(to); o.start(t); o.stop(t + Math.max(len, att + .05) + .05); return o;
}
const keysV = (e, to, t, m, len, v) => { tone(e, to, t, hz(m), len, v); tone(e, to, t, hz(m) * 2.003, len * .5, v * .28); tone(e, to, t, hz(m) * 4, .12, v * .12); };
function hit(e, to, t, type, f, len, v) { const s = e.x.createBufferSource(), g = e.x.createGain(); s.buffer = e.hiss; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t + len); s.connect(e.B(type, f, g, .9)); g.connect(to); s.start(t, Math.random() * .7); s.stop(t + len + .02); }
// Writes one bar of music from time t and returns how long it lasts.
function bar(e, to, t, track, n) {
  if (n % 8 === 0) e.prog = pickOf(PROG); const c = e.prog[n % 4], beat = 60 / (track === 'lofi' ? 74 : track === 'piano' ? 62 : 48);
  if (track === 'lofi') {
    const sw = i => t + (Math.floor(i / 2) + (i % 2 ? .58 : 0)) * beat, late = () => Math.random() * .014, full = n % 16 > 1;
    c.slice(1).forEach((m, i) => { keysV(e, to, t + i * .018 + late(), m, 2.6, .085); if (n % 2) keysV(e, to, sw(5) + i * .012, m, 1.1, .045); });
    tone(e, to, t, hz(c[0]), 1.2, .2, 'triangle'); tone(e, to, sw(5), hz(c[0] + (n % 2 ? 7 : 12)), .6, .12, 'triangle');
    if (full) {
      for (const b of n % 4 === 3 ? [0, 3, 5] : [0, 5]) tone(e, to, sw(b), 105, .2, .42).frequency.exponentialRampToValueAtTime(44, sw(b) + .11);
      for (const b of [2, 6]) { hit(e, to, sw(b) + .012, 'bandpass', 1700, .13, .2); tone(e, to, sw(b) + .012, 190, .09, .07); }
      for (let i = 0; i < 8; i++) if (Math.random() > .12) hit(e, to, sw(i) + late(), 'highpass', 7600, .045, i % 2 ? .035 : .06);
    }
    if (n % 4 > 1 || Math.random() > .6) { let m = TUNE.indexOf(pickOf(TUNE)); for (const i of [2, 3, 5, 6]) if (Math.random() > .4) { keysV(e, to, sw(i) + late(), TUNE[m], 1, .05); m = clamp(m + pickOf([-1, 1, 1, -2]), 0, 5); } }
  } else if (track === 'piano') {
    tone(e, to, t, hz(c[0]), 4, .13, 'triangle'); const up = [1, 2, 3, 4, 3, 2, 4, 3];
    up.forEach((j, i) => Math.random() > .1 && keysV(e, to, t + i * beat / 2 + Math.random() * .03, c[j] + (i === 6 && n % 2 ? 12 : 0), 2.4, .07 + Math.random() * .03));
    if (n % 2) keysV(e, to, t + beat * pickOf([1, 2, 2.5]), pickOf(TUNE), 3, .07);
  } else {
    const L2 = beat * 4 + 2.4; tone(e, to, t, hz(c[0]), L2, .12, 'sine', 1.6); for (const m of c.slice(1)) for (const d of [.997, 1.003]) tone(e, to, t, hz(m) * d, L2, .045, 'triangle', 2.2);
    if (Math.random() > .35) keysV(e, to, t + beat * pickOf([1, 2, 3]), pickOf(TUNE) + 12, 3.5, .025);
  }
  return beat * 4;
}
let snd = null, tune = null, sndOff = 0;
function sMusic() {
  const o = sset(), on = (ui.study.end > 0 || ui.study.listen) && !o.mute && num(o.vol) > 0;
  if (!on) { if (!snd) return; const x = snd.x, t = x.currentTime; snd.out.gain.cancelScheduledValues(t); snd.out.gain.setTargetAtTime(0, t, .15); clearTimeout(sndOff); sndOff = setTimeout(() => { quiet(); x.suspend(); }, 900); return; }
  try {
    clearTimeout(sndOff); snd ||= engine(new AudioContext()); snd.x.resume(); const t = snd.x.currentTime, to = (p, v) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, .3); };
    to(snd.out.gain, (num(o.vol) / 100) ** 1.6 * 1.5); for (const [k] of AMB) to(snd.amb[k].gain, o.amb[k] ? AMBV[k] : 0); to(snd.amb.vinyl.gain, o.track === 'lofi' ? .5 : 0);
    if (tune?.k !== o.track) { quiet(); if (o.track !== 'none') { const bus = snd.G(1, snd.out), warm = snd.B('lowpass', o.track === 'lofi' ? 2600 : 3600, bus); warm.connect(snd.room); tune = { k: o.track, bus, warm, n: 0, at: t + .15 }; compose(); } }
  } catch {}
}
function quiet() { if (!tune) return; const b = tune; tune = null; b.bus.gain.setTargetAtTime(0, snd.x.currentTime, .12); setTimeout(() => { b.bus.disconnect(); b.warm.disconnect(); }, 700); }
function compose() { if (!tune || snd.x.state === 'suspended') return; const now = snd.x.currentTime; if (tune.at < now) tune.at = now + .1; while (tune.at < now + 3) tune.at += bar(snd, tune.warm, tune.at, tune.k, tune.n++); }
setInterval(compose, 400);
// Browsers only allow sound after a tap, so a session restored by a reload gets its music back on the first one.
document.addEventListener('pointerdown', () => { if (ui.study.end && (!snd || snd.x.state === 'suspended')) sMusic(); });
document.addEventListener('input', e => { if (e.target.id === 'svol') setTimeout(() => { if (sset().mute) put('profile', { study: { mute: false } }); sMusic(); }, 0); if (e.target.id === 'study-t') ui.study.t = e.target.value; });

PG.study = () => {
  const s = ui.study, o = sset(), on = s.end > 0, rest = s.kind === 'rest', mine = list('timings'), logs = list('study', today()), sum = k => list('study', k).reduce((a, x) => a + num(x.m), 0);
  const days = Array.from({ length: 7 }, (_, i) => add(monday(today()), i)), mins = days.map(sum), mx = Math.max(60, ...mins), wk = mins.reduce((a, b) => a + b, 0), hrs = n => n < 60 ? `${n} min` : `${Math.floor(n / 60)}h${n % 60 ? ' ' + n % 60 + 'm' : ''}`;
  const look = rset(), rm = ROOMS[look.room], mute = btn('smute', '', ic(o.mute ? 'quiet' : 'vol'), 'ib', `aria-pressed="${o.mute}" aria-label="Mute music" title="${o.mute ? 'Turn music on' : 'Mute music'}"`);
  return head('Study room', rest ? 'Break time. Stretch, sip something, look out of the window.' : on ? look.pet === 'none' ? 'Phone away. One thing at a time.' : `Phone away. The ${PETS[look.pet].toLowerCase()} will keep you company.` : 'Make a warm drink, pick a timer and settle in.') + `<div class="flex"><section class="card w12 room" data-k="room" style="--pn:${rm.pn};--tm:${rm.tm}">${desk()}<div class="panel">
<div class="hd"><b>${rest ? 'Break' : s.round ? `Session ${s.round + 1}` : 'Focus'}</b><span class="row">${mute}${ib('szen', '', s.zen ? 'small' : 'full', s.zen ? 'Leave full screen' : 'Full screen')}</span></div>
<div id="sface" class="sface" data-t="${look.timer}" role="timer" aria-label="${sClock()} left">${sFaceIn()}</div>
<div class="seg" role="group" aria-label="Timer length">${[...SETS, ...mine].map(p => btn('sset', p.id, `${num(p.w)} min`, '', `data-k="${esc(p.id)}" aria-pressed="${s.id === p.id}" title="${esc(p.t)}: ${num(p.w)} minutes of focus, ${num(p.b)} off"`)).join('')}</div>
<input id="study-t" value="${esc(s.t)}" maxlength="60" placeholder="What are you studying?" aria-label="What are you studying?" autocomplete="off">
<div class="row wrap">${btn('sgo', '', on ? 'Pause' : sFresh() ? rest ? 'Start break' : 'Start studying' : 'Carry on')}${rest ? btn('sskip', '', 'Skip break', 'btn alt') : sFresh() ? '' : btn('sreset', '', 'Start over', 'btn alt')}</div>
<p class="mute">${plural(s.w, 'minute')} of focus${s.b ? `, then ${plural(s.b, 'minute')} off` : ', no break'}</p></div></section>
${lookCard()}
${card(5, 'Study music', o.mute ? 'muted' : snd && (on || s.listen) ? 'playing' : '', `<div class="seg" role="group" aria-label="Music">${TRACKS.map(([k, n]) => btn('strack', k, n, '', `aria-pressed="${o.track === k}"`)).join('')}</div><h3>Around you</h3><div class="seg" role="group" aria-label="Background sounds">${AMB.map(([k, n, i]) => btn('samb', k, ic(i) + n, 'amb', `aria-pressed="${!!o.amb[k]}"`)).join('')}</div><label class="lab">Volume<input id="svol" type="range" min="0" max="100" step="5" data-i="p" data-v="profile|study|vol" value="${num(o.vol)}"></label><div class="row wrap push">${btn('smute', '', ic(o.mute ? 'vol' : 'quiet') + (o.mute ? 'Turn music on' : 'Mute'), 'btn alt')}${on ? '' : btn('slisten', '', ic('music') + (s.listen ? 'Stop listening' : 'Listen without a timer'), 'btn alt')}</div>`)}
${card(4, 'Your own timings', '', `${mine.length ? `<div class="stack">${mine.map(p => `<div class="li" data-k="${esc(p.id)}"><button type="button" class="tpick" data-a="sset" data-v="${esc(p.id)}"><b>${esc(p.t)}</b><small>${num(p.w)} min focus, ${num(p.b)} min break</small></button>${ib('del', 'timings||' + p.id, 'x', 'Delete ' + p.t)}</div>`).join('')}</div>` : '<p class="mute">Make a timer that fits you, such as 40 minutes of maths with 8 off.</p>'}<form class="tform push" data-f="timing"><label class="lab wide">Name<input id="tm-t" maxlength="24" placeholder="Maths" autocomplete="off"></label><label class="lab">Focus minutes<input id="tm-w" type="number" min="1" max="180" step="1" inputmode="numeric" placeholder="40" required></label><label class="lab">Break minutes<input id="tm-b" type="number" min="0" max="60" step="1" inputmode="numeric" placeholder="8"></label><button class="btn wide">Save timing</button></form>`)}
${card(3, 'Studied this week', hrs(wk), `<div class="bars wkb" role="img" aria-label="Minutes studied each day this week: ${days.map((k, i) => `${fmt(k, { weekday: 'long' })} ${mins[i]}`).join(', ')}">${days.map((k, i) => `<div title="${fmt(k, { weekday: 'long' })}: ${mins[i]} min"><i style="height:${mins[i] / mx * 100}%"></i></div>`).join('')}</div><div class="wkd mute" aria-hidden="true">${days.map(k => `<span>${fmt(k, { weekday: 'narrow' })}</span>`).join('')}</div><h3>Today, ${hrs(sum(today()))}</h3>${logs.length ? `<div class="stack">${logs.slice(-5).reverse().map(x => `<div class="row" data-k="${esc(x.id)}"><span style="flex:1;overflow-wrap:anywhere">${esc(x.t || 'Study session')}</span><b>${num(x.m)} min</b></div>`).join('')}</div>` : '<p class="mute">Finish a session and it is saved here. Each one plants a flower in your focus garden too.</p>'}`)}</div>`;
};
PAGES.splice(2, 0, ['study', 'Study', 'lamp']);

const sUse = p => { Object.assign(ui.study, { id: p.id, w: num(p.w), b: num(p.b), kind: 'work', left: num(p.w) * 60, end: 0 }); sKeep(); sMusic(); render(); };
const sSave = p => { put('profile', { study: p }); sMusic(); render(); };
Object.assign(MA, {
  sset(id) { const p = [...SETS, ...list('timings')].find(x => x.id === id), s = ui.study; if (!p) return; const old = { ...s }, busy = s.kind === 'work' && !sFresh(); if (busy) sPause(), old.left = s.left; sUse(p); ding(); if (busy) toast('Timer changed', () => { Object.assign(s, old, { end: 0 }); render(); }); },
  sgo() { const s = ui.study; if (s.end) sPause(); else { if (ui.timer.end) { beat(); ui.timer.end = 0; } s.listen = false; s.end = Date.now() + s.left * 1000; ding(); sKeep(); } sMusic(); render(); },
  sreset() { Object.assign(ui.study, { left: sSpan(), end: 0 }); sKeep(); sMusic(); render(); }, sskip() { Object.assign(ui.study, { kind: 'work', left: ui.study.w * 60, end: 0 }); sKeep(); sMusic(); render(); },
  smute() { sSave({ mute: !sset().mute }); }, strack(v) { sSave({ track: v }); }, samb(k) { sSave({ amb: { [k]: !sset().amb[k] } }); }, slisten() { const s = ui.study; s.listen = !s.listen; if (s.listen && sset().mute) sSave({ mute: false }); else { sMusic(); render(); } }
});
MF.timing = () => {
  const w = Math.round(num(val('tm-w'))), b = Math.round(num(val('tm-b'))); if (w < 1 || w > 180 || b < 0 || b > 60) { toast('Use 1 to 180 minutes of focus and up to 60 off'); return false; }
  push('timings', '', { t: val('tm-t') || `My ${w}`, w, b }); toast('Timing saved');
  if (!ui.study.end && ui.study.kind === 'work' && sFresh()) sUse(list('timings').at(-1));
};
