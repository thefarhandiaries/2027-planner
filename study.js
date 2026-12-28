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
const sKeep = () => { try { ui.study.end ? localStorage.setItem('planner27study', JSON.stringify(ui.study)) : localStorage.removeItem('planner27study'); } catch {} };
try { const o = JSON.parse(localStorage.getItem('planner27study')); if (o?.end > Date.now()) ui.study = { ...ui.study, ...o }; else localStorage.removeItem('planner27study'); } catch {}

function sTick() {
  const s = ui.study; if (!s.end) return;
  s.left = Math.max(0, Math.round((s.end - Date.now()) / 1000));
  if (s.left) { // light touch each second instead of redrawing the page
    const c = document.getElementById('sclock'), n = document.getElementById('navt');
    if (c) { c.textContent = sClock(); document.getElementById('sbar').style.width = sDone() * 100 + '%'; document.getElementById('smoon').style.transform = sMoon(); }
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

// ---- The desk ----
const books = (x, y, list) => { let o = ''; for (const [w, h, c, r = 0] of list) { o += `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0h${w}v${-h}h${-w}Z" fill="${c}"/><path d="M0 ${-h + 9}h${w}M0 ${-h + 14}h${w}" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><path d="M0 0h4v${-h}h-4Z" fill="#000" opacity=".14"/></g>`; x += w + 2; } return o; };
function desk() {
  const s = ui.study, on = s.end > 0, rest = s.kind === 'rest', o = sset(), wet = o.amb.rain, cat = '#e9a765', cd = '#cf8747';
  const bulbs = Array.from({ length: 15 }, (_, i) => { const x = 400 + i * 57, y = 30 + Math.sin((i % 5) / 4 * Math.PI) * 24; return `<circle class="bulb" style="animation-delay:${(i * .37 % 2.2).toFixed(2)}s" cx="${x}" cy="${y + 7}" r="5" fill="${['#ffd98a', '#ffb98f', '#ffe9b8'][i % 3]}"/>`; }).join('');
  return `<svg class="desk ${on ? 'on' : ''}" viewBox="0 0 1200 540" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><defs><linearGradient id="sky2" x2="0" y2="1"><stop offset="0" style="stop-color:var(--s1)"/><stop offset=".6" style="stop-color:var(--s2)"/><stop offset="1" style="stop-color:var(--s3)"/></linearGradient><radialGradient id="glow"><stop offset="0" stop-color="#ffd58a" stop-opacity=".75"/><stop offset=".5" stop-color="#ffbe6b" stop-opacity=".25"/><stop offset="1" stop-color="#ffbe6b" stop-opacity="0"/></radialGradient><linearGradient id="beam" x2="0" y2="1"><stop offset="0" stop-color="#ffe3a3" stop-opacity=".6"/><stop offset="1" stop-color="#ffe3a3" stop-opacity="0"/></linearGradient><clipPath id="pane"><rect x="462" y="78" width="336" height="272" rx="10"/></clipPath></defs>
<rect width="1200" height="540" fill="#2c4a49"/><path d="M0 0h1200v540H0Z" fill="#1d3436" opacity=".35"/><path d="${Array.from({ length: 21 }, (_, i) => `M${i * 60} 0v440`).join('')}" stroke="#3a5b58" stroke-width="2" opacity=".5"/>
<g clip-path="url(#pane)"><rect x="462" y="78" width="336" height="272" fill="url(#sky2)"/><g class="vs" fill="#fff"><circle cx="500" cy="112" r="2"/><circle cx="560" cy="146" r="1.500"/><circle cx="604" cy="100" r="1.800"/><circle cx="668" cy="134" r="1.400"/><circle cx="724" cy="104" r="2"/><circle cx="766" cy="158" r="1.600"/><circle cx="530" cy="190" r="1.400"/></g><g id="smoon" style="transform:${sMoon()}"><circle r="34" style="fill:var(--sun)" opacity=".25"/><circle r="20" style="fill:var(--sun)"/></g><path d="M440 300 520 214 580 270 650 196 740 280 820 230V360H440Z" style="fill:var(--m2)"/><path d="M440 306Q540 262 640 300T820 286V360H440Z" style="fill:var(--h2)"/><path d="M440 330Q560 300 680 326T820 318V360H440Z" style="fill:var(--h3)"/>${wet ? `<g class="srain" stroke="#e6f1ff" stroke-width="2" stroke-linecap="round" opacity=".5">${Array.from({ length: 46 }, (_, i) => `<path d="M${450 + (i * 83) % 370} ${10 + (i * 57) % 340}l-4 16"/>`).join('')}</g>` : ''}</g>
<g fill="none" stroke="#8b5b3d" stroke-width="13"><rect x="456" y="72" width="348" height="284" rx="14"/><path d="M630 74v280M458 212h344" stroke-width="8"/></g><path d="M440 356h380v14H440Z" fill="#a06b48"/>
<path d="M432 58Q470 180 440 352H410V58Z" fill="#c9705a"/><path d="M828 58Q790 180 820 352H850V58Z" fill="#c9705a"/><path d="M420 58v294M840 58v294" stroke="#a95545" stroke-width="5"/><path d="M398 54h464" stroke="#6b4430" stroke-width="9" stroke-linecap="round"/>
<path d="M880 214h270v12H880Z" fill="#8b5b3d"/>${books(896, 214, [[18, 74, '#d8745a'], [14, 62, '#e8c069'], [22, 80, '#6f9fb0'], [16, 68, '#efe2c6'], [20, 76, '#8a6aa0'], [15, 60, '#79a878', 9]])}
<g transform="translate(1090 214)"><path d="M-24 0-19-34H19L24 0Z" transform="translate(0 0)" fill="#e2a27f"/><g fill="none" stroke-width="7" stroke-linecap="round"><path d="M-12-34C-30-40-42-20-38 14M10-34C34-42 44-14 38 30M0-34C-4-60 10-70 18-78" stroke="#5f9a6d"/></g><g fill="#7ab886"><ellipse cx="-40" cy="16" rx="9" ry="13"/><ellipse cx="-36" cy="-14" rx="10" ry="8"/><ellipse cx="39" cy="32" rx="9" ry="13"/><ellipse cx="36" cy="-8" rx="10" ry="9"/><ellipse cx="20" cy="-80" rx="12" ry="8"/><ellipse cx="0" cy="-58" rx="9" ry="7"/></g></g>
<path d="M396 30Q452 72 512 30T628 30 744 30 860 30 976 30 1092 30 1208 30" fill="none" stroke="#17292a" stroke-width="2.500" opacity=".7"/>${bulbs}
<path d="M0 436h1200v104H0Z" fill="#9a6644"/><path d="M0 436h1200v12H0Z" fill="#b57d57"/><path d="M0 478h520M640 496h560M120 516h380" stroke="#875637" stroke-width="3" opacity=".6"/>
<g class="lampl"><circle cx="1090" cy="330" r="300" fill="url(#glow)"/><path d="M1046 336h88l74 110H930Z" fill="url(#beam)"/></g>
<path d="M1090 330v104" stroke="#e8c069" stroke-width="7"/><ellipse cx="1090" cy="438" rx="44" ry="9" fill="#c99a45"/><path d="M1060 268h60l28 70h-116Z" fill="#f0c988"/><path d="M1032 338h116l-3-8h-110Z" fill="#fff0c4"/>
<g transform="translate(500 440)"><ellipse cx="0" cy="4" rx="52" ry="8" fill="#6e432b" opacity=".5"/><path d="M-30-52H30V-14Q30 4 12 4H-12Q-30 4-30-14Z" fill="#f4ead6"/><path d="M30-42q24 0 20 18t-24 14" fill="none" stroke="#f4ead6" stroke-width="8"/><ellipse cx="0" cy="-52" rx="30" ry="7" fill="#8a5a3a"/><path d="M-9-30q9-11 9 0 0-11 9 0 0 8-9 14-9-6-9-14Z" fill="#d8745a"/><g class="steam" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M-10-64q-9-12 0-24t0-24"/><path d="M10-66q-9-12 0-24t0-20"/></g></g>
<g transform="translate(672 446)"><path d="M-92 6Q-46-14 0 4 46-14 92 6L76-30Q38-42 0-26-38-42-76-30Z" fill="#fbf4e4"/><path d="M0 4V-26" stroke="#cdbf9f" stroke-width="3"/><path d="M-64-22q28-7 52 3M-68-12q30-7 56 3M14-19q26-9 50-3M14-9q28-9 54-3" stroke="#b9ab8c" stroke-width="2.500" fill="none" stroke-linecap="round"/><path d="m44-46 34 42 6 4-2-8-34-41Z" fill="#e8b04c"/></g>
<g transform="translate(890 438)" class="cat"><ellipse cx="0" cy="6" rx="98" ry="9" fill="#6e432b" opacity=".5"/><g class="breath"><path d="M-70 4C-82-46-36-74 14-70 64-66 92-34 84 4Z" fill="${cat}"/><path d="M6-70q-6 14 2 25M30-68q-4 14 4 25M54-58q-4 12 2 22" stroke="${cd}" stroke-width="7" fill="none" stroke-linecap="round"/></g><path class="tail" d="M80-2C60 10-4 8-30 2" stroke="${cd}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M-94-46l2-30 22 14ZM-42-54l10-26 12 26Z" fill="${cat}"/><path d="M-89-52l1-14 11 7ZM-37-57l5-13 6 13Z" fill="#f3c7a2"/><ellipse cx="-58" cy="-30" rx="40" ry="33" fill="${cat}"/><path d="M-62-62v11M-52-62v9M-72-60v9" stroke="${cd}" stroke-width="5" stroke-linecap="round"/><ellipse cx="-60" cy="-17" rx="17" ry="12" fill="#fbe6cd"/>${rest ? '<g fill="#3a2a22"><circle cx="-74" cy="-33" r="5"/><circle cx="-44" cy="-33" r="5"/></g><g fill="#fff"><circle cx="-72" cy="-35" r="1.700"/><circle cx="-42" cy="-35" r="1.700"/></g>' : '<path d="M-81-32q7 6 14 0M-51-32q7 6 14 0" stroke="#5a3a26" stroke-width="3.500" fill="none" stroke-linecap="round"/>'}<path d="M-63-23h7l-3.500 4Z" fill="#d8745a"/>${on && !rest ? '<g class="zz" fill="#fff4d8" font-family="Fraunces,serif" font-weight="600"><text x="-102" y="-88" font-size="22">z</text><text x="-120" y="-108" font-size="30">z</text></g>' : ''}</g>
</svg>`;
}

PG.study = () => {
  const s = ui.study, o = sset(), on = s.end > 0, rest = s.kind === 'rest', mine = list('timings'), logs = list('study', today()), sum = k => list('study', k).reduce((a, x) => a + num(x.m), 0);
  const days = Array.from({ length: 7 }, (_, i) => add(monday(today()), i)), mins = days.map(sum), mx = Math.max(60, ...mins), wk = mins.reduce((a, b) => a + b, 0), hrs = n => n < 60 ? `${n} min` : `${Math.floor(n / 60)}h${n % 60 ? ' ' + n % 60 + 'm' : ''}`;
  const mute = btn('smute', '', ic(o.mute ? 'quiet' : 'vol'), 'ib', `aria-pressed="${o.mute}" aria-label="Mute music" title="${o.mute ? 'Turn music on' : 'Mute music'}"`);
  return head('Study room', rest ? 'Break time. Stretch, sip something, look out of the window.' : on ? 'Phone away. The cat will keep you company.' : 'Make a warm drink, pick a timer and settle in.') + `<div class="flex"><section class="card w12 room">${desk()}<div class="panel">
<div class="hd"><b>${rest ? 'Break' : s.round ? `Session ${s.round + 1}` : 'Focus'}</b>${mute}</div>
<div class="sclock" id="sclock" role="timer">${sClock()}</div><div class="bar" aria-hidden="true"><i id="sbar" style="width:${sDone() * 100}%"></i></div>
<div class="seg" role="group" aria-label="Timer length">${[...SETS, ...mine].map(p => btn('sset', p.id, `${num(p.w)} min`, '', `data-k="${esc(p.id)}" aria-pressed="${s.id === p.id}" title="${esc(p.t)}: ${num(p.w)} minutes of focus, ${num(p.b)} off"`)).join('')}</div>
<input id="study-t" value="${esc(s.t)}" maxlength="60" placeholder="What are you studying?" aria-label="What are you studying?" autocomplete="off">
<div class="row wrap">${btn('sgo', '', on ? 'Pause' : sFresh() ? rest ? 'Start break' : 'Start studying' : 'Carry on')}${rest ? btn('sskip', '', 'Skip break', 'btn alt') : sFresh() ? '' : btn('sreset', '', 'Start over', 'btn alt')}</div>
<p class="mute">${plural(s.w, 'minute')} of focus${s.b ? `, then ${plural(s.b, 'minute')} off` : ', no break'}</p></div></section>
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
