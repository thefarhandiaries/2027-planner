// Drawing, clicks, typing and the small moments.
const $ = s => document.querySelector(s), page = $('#page'), dlg = $('#dlg');
let booted = false, note = '', obStep = 0;

// Patch the page in place, so typing, focus and animations survive every update.
function kids(a, b) {
  const want = [...b.childNodes], keys = new Set(want.map(n => n.dataset?.k).filter(Boolean)), have = new Map();
  for (const n of [...a.childNodes]) { const k = n.dataset?.k; if (k) keys.has(k) ? have.set(k, n) : n.remove(); }
  let cur = a.firstChild;
  for (const n of want) {
    const k = n.dataset?.k; let m = k ? have.get(k) : cur;
    if (!k) while (m && m.dataset?.k) m = m.nextSibling;
    if (m && m.nodeName === n.nodeName && (m.id || '') === (n.id || '') && m.nodeType === n.nodeType) {
      if (m === cur) cur = cur.nextSibling; else a.insertBefore(m, cur);
      if (n.nodeType !== 1) { if (m.nodeValue !== n.nodeValue) m.nodeValue = n.nodeValue; } else patch(m, n);
    } else a.insertBefore(n, cur);
  }
  while (cur) { const x = cur.nextSibling; cur.remove(); cur = x; }
}
function patch(a, b) {
  for (const t of [...a.attributes]) if (!b.hasAttribute(t.name)) a.removeAttribute(t.name);
  for (const t of b.attributes) if (a.getAttribute(t.name) !== t.value) a.setAttribute(t.name, t.value);
  if (a.nodeName === 'TEXTAREA') { if (a.dataset.i && a !== document.activeElement && a.value !== b.value) a.value = b.value; return; }
  kids(a, b);
  if (a.dataset?.i && a !== document.activeElement) { const v = a.nodeName === 'SELECT' ? a.dataset.val : b.getAttribute('value') ?? ''; if (a.value !== v) a.value = v; }
}
const into = (el, html) => { const t = el.cloneNode(false); t.innerHTML = html; kids(el, t); };

const sceneNow = () => { if (wallTone()) return wallTone(); const s = prof().scene || 'auto', h = new Date().getHours(); return s !== 'auto' ? s : h < 5 ? 'night' : h < 9 ? 'dawn' : h < 16 ? 'day' : h < 19 ? 'gold' : h < 21 ? 'dusk' : 'night'; };
function look() {
  const sc = sceneNow(), t = THEMES[prof().theme] || THEMES.alpine, r = document.documentElement.style;
  document.body.dataset.scene = sc; document.body.dataset.page = ui.page; document.body.dataset.mood = D(ui.day).mood || '';
  ['--g1', '--g2', '--g3', '--ac'].forEach((v, i) => r.setProperty(v, t[i + 1])); r.colorScheme = sc === 'dusk' || sc === 'night' ? 'dark' : 'light'; applyLook();
}
function render() {
  if (!booted || drag || hold) return;
  look();
  into(page, (note ? `<div class="banner">${note}</div>` : safeBar()) + PG[ui.page]());
  into($('#side'), `<div class="brand"><svg viewBox="0 0 30 40" aria-hidden="true"><path d="M10 37 12 14h6l2 23Z" fill="#2f7f80"/><path d="M11.300 22h7.400l.6 7h-8.600Z" fill="#fdf6e8"/><path d="M11.500 8h7v6h-7Z" fill="#ffd36b"/><path d="M9.500 8.500 15 3l5.500 5.500Z" fill="#d9694f"/><path d="M2 8l7 2M28 8l-7 2" stroke="#ffd36b" stroke-width="2" stroke-linecap="round"/><path d="M4 38q3-3 5.500 0t5.500 0 5.500 0 5.500 0" fill="none" stroke="#63b9cb" stroke-width="2.200" stroke-linecap="round"/></svg><b>2027</b><span>${esc(prof().word || 'my year')}</span></div>${PAGES.map(([k, n, i]) => `<button class="nav" data-a="go" data-v="${k}" ${ui.page === k ? 'aria-current="page"' : ''}>${ic(i)}${n}${k === 'study' && ui.study.end ? `<span id="navt">${sClock()}</span>` : ''}</button>`).join('')}<div id="saved" class="${$('#saved')?.className || ''}">${demo ? 'Sample planner' : $('#saved')?.textContent || (syncOn() ? 'Syncing' : 'Saved in this browser')}</div>${demo ? (locked() ? btn('have', '', 'Already bought it?', 'btn alt sideback') : btn('own', '', ownSaved() ? 'Back to my planner' : 'Make my own', 'btn sideback') + signBtn('btn alt sideback')) : btn('backup', '', ic('save') + 'Back up', 'btn alt sideback') + `<small class="sidenote">${safeText()}</small>`}`);
  into($('#demo'), demoBar());
  const tabs = ['today', 'calendar', 'goals', 'money'];
  into($('#tabs'), PAGES.filter(p => tabs.includes(p[0])).map(([k, n, i]) => `<button data-a="go" data-v="${k}" ${ui.page === k ? 'aria-current="page"' : ''}>${ic(i)}${n}</button>`).join('') + `<button data-a="more" ${tabs.includes(ui.page) ? '' : 'aria-current="page"'}>${ic('more')}More</button>`);
  climb(total()); clock(); afterDraw(); paintThumbs();
}
function go(p) {
  if (!PG[p]) p = 'today';
  const fresh = ui.page !== p; ui.page = p; if (location.hash.slice(1) !== p) location.hash = p;
  if (dlg.open) dlg.close();
  if (fresh) { page.innerHTML = ''; page.classList.remove('enter'); void page.offsetWidth; page.classList.add('enter'); setTimeout(() => page.classList.remove('enter'), 900); scrollTo(0, 0); }
  render();
}
addEventListener('hashchange', () => booted && location.hash.slice(1) !== ui.page && go(location.hash.slice(1)));

let ac;
function sound(notes, gap = .07, type = 'sine') {
  if (prof().sound === false) return;
  try {
    ac ||= new AudioContext(); ac.resume();
    notes.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * gap; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .35); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .4); });
  } catch {}
}
const ding = () => sound([660, 880]), plop = () => sound([420, 300], .05), cheer = () => sound([523, 659, 784, 1047], .1, 'triangle');
let bits = [], fxOn = false;
function confetti() {
  cheer(); if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const c = $('#fx'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  for (let i = 0; i < 130; i++) bits.push({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .4, v: 2 + Math.random() * 3.5, s: 6 + Math.random() * 7, a: Math.random() * 6, w: Math.random() * .2 - .1, c: COL[i % 6] });
  if (fxOn) return; fxOn = true;
  (function f() { x.clearRect(0, 0, c.width, c.height); bits = bits.filter(b => b.y < c.height + 20); for (const b of bits) { b.y += b.v; b.x += Math.sin(b.y / 40) * 1.2; b.a += b.w; x.save(); x.translate(b.x, b.y); x.rotate(b.a); x.fillStyle = b.c; x.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); x.restore(); } bits.length ? requestAnimationFrame(f) : fxOn = false; })();
}
let toastT, undo, gone;
function toast(t, back, end) {
  gone?.(); clearTimeout(toastT); undo = back; gone = end;
  $('#toast').innerHTML = `<span>${esc(t)}</span>${back ? '<button data-a="undo">Undo</button>' : ''}`; $('#toast').classList.add('on');
  toastT = setTimeout(() => { $('#toast').classList.remove('on'); undo = null; gone?.(); gone = null; }, back ? 6500 : 3200);
}
function open(html) { into(dlg, html); if (!dlg.open) dlg.showModal(); }
const closeB = () => btn('close', '', 'Close', 'btn alt');

function clock() { const t = $('#time'); if (t) { const d = new Date(); t.textContent = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); } }
let lastDay = today(), lastScene = '';
setInterval(() => {
  if (!booted) return; clock();
  const n = today(); if (n !== lastDay) { if (ui.day === lastDay) ui.day = n; lastDay = n; render(); }
  if (sceneNow() !== lastScene) { lastScene = sceneNow(); look(); }
}, 5000);
function beat() {
  const t = ui.timer; if (!t.end) return;
  t.left = Math.max(0, Math.round((t.end - Date.now()) / 1000));
  if (!t.left) { t.end = 0; t.left = t.len * 60; putD(today(), { focus: num(D(today()).focus) + t.len, seeds: num(D(today()).seeds) + 1 }); confetti(); toast(`${t.len} minutes of focus done. A flower grew`); }
  if (ui.page === 'today') render();
}
setInterval(beat, 1000);

const A = {
  go, undo() { const u = undo; undo = null; gone = null; $('#toast').classList.remove('on'); u?.(); }, close() { dlg.close(); },
  more() { open(`<div class="col"><h2>All pages</h2><div class="two">${PAGES.map(([k, n, i]) => `<button class="nav" style="background:var(--field)" data-a="go" data-v="${k}">${ic(i)}${n}</button>`).join('')}</div><div class="row">${btn('find', '', ic('search') + 'Search', 'btn alt')}${demo ? ownBtn('Make my own') + (locked() ? btn('have', '', 'I already bought it', 'btn alt') : signBtn('btn alt')) : btn('backup', '', ic('save') + 'Back up')}${closeB()}</div></div>`); },
  day(v) { ui.day = +v ? add(ui.day, +v) : today(); render(); }, mon(v) { ui.month = +v ? addM(ui.month, +v) : today().slice(0, 7); render(); },
  pick(v) { ui.day = v; render(); }, jump(v) { ui.day = v; ui.month = v.slice(0, 7); if (dlg.open) dlg.close(); render(); }, dot(v) { ui.day = v; render(); },
  scene(v) { put('profile', { scene: v }); }, theme(v) { put('profile', { theme: v }); }, dots(v) { ui.dots = v; render(); }, pcol(v) { ui.pcol = +v; render(); },
  sound(v) { put('profile', { sound: v ? v === 'on' : prof().sound === false }); ding(); },
  habit(id) { const h = D(ui.day).habits || {}, on = !h[id]; putD(ui.day, { habits: { [id]: on } }); if (!on) return plop(); list('habits').every(x => D(ui.day).habits?.[x.id]) ? confetti() : ding(); },
  todo(id) { const x = at('todos', ui.day, id); edit('todos', ui.day, id, { done: !x.done }); if (x.done) return plop(); list('todos', ui.day).every(t => t.done) ? confetti() : ding(); },
  tog(v) { const [n, a, id] = v.split('|'), x = at(n, a, id); edit(n, a, id, { done: !x.done }); x.done ? plop() : ding(); },
  later() { const k = ui.day, t = list('todos', k), l = t.filter(x => !x.done), n = add(k, 1), was = list('todos', n); setL('todos', n, [...was, ...l]); setL('todos', k, t.filter(x => x.done)); toast(`${plural(l.length, 'to-do')} moved`, () => { setL('todos', n, list('todos', n).filter(x => !l.some(y => y.id === x.id))); setL('todos', k, [...list('todos', k), ...l]); }); },
  bring() { const y = add(ui.day, -1), l = list('todos', y).filter(x => !x.done); setL('todos', ui.day, [...list('todos', ui.day), ...l]); setL('todos', y, list('todos', y).filter(x => x.done)); ding(); },
  mood(v) { putD(ui.day, { mood: D(ui.day).mood === +v ? null : +v }); ding(); },
  step(v) { const [id, s] = v.split('|'), g = at('goals', '', id), was = pct(g), n = Math.max(0, +(num(g.now) + s * (num(g.by) || 1)).toFixed(2)); edit('goals', '', id, { now: n }); pct(at('goals', '', id)) === 1 && was < 1 ? (confetti(), toast('Goal reached')) : s > 0 ? ding() : plop(); },
  len(v) { ui.timer = { len: +v, left: v * 60, end: 0 }; render(); }, timer() { const t = ui.timer; if (t.end) { beat(); t.end = 0; } else { if (ui.study.end) { sPause(); sMusic(); } t.end = Date.now() + t.left * 1000; ding(); } render(); }, timer0() { A.len(ui.timer.len); },
  slip() { const n = list('grat').filter(x => x.id !== ui.slip); if (n.length) { ui.slip = n[Math.random() * n.length | 0].id; sound([700, 900, 1100], .05); render(); } },
  notes() { open(`<div class="col"><h2>Everything in the jar</h2><div class="stack">${[...list('grat')].reverse().map(x => `<div class="li" data-k="${x.id}">${F('grat', '', x.id, 't', x.t, 'class="bare" aria-label="Note"')}<span class="mute">${short(x.d)}</span>${ib('del', 'grat||' + x.id, 'x', 'Delete note')}</div>`).join('')}</div>${closeB()}</div>`); },
  prompt() { ui.prompt++; render(); }, unseal(id) { edit('letters', '', id, { open: true }); confetti(); },
  water(v) { const w = clamp(num(D(ui.day).water) + +v, 0, 30), g = num(prof().water) || 8; putD(ui.day, { water: w }); v > 0 ? (w === g ? confetti() : sound([500, 640, 520], .06)) : plop(); },
  steps(v) { putD(ui.day, { steps: Math.max(0, num(D(ui.day).steps) + +v) }); v > 0 ? ding() : plop(); }, sport(v) { ui.sport = v; render(); }, mins(v) { ui.mins = +v; render(); },
  workout() { push('sports', ui.day, { t: ui.sport, m: ui.mins }); ding(); toast(`${ui.sport} logged`); },
  foodclear() { const o = list('food'); setL('food', '', o.filter(x => !x.done)); toast('Ticked items cleared', () => setL('food', '', o)); },
  save(v) { const j = S.money?.jar || {}, was = num(j.now), n = Math.max(0, +(was + +v).toFixed(2)); put('money', { jar: { now: n } }); num(j.goal) && was < j.goal && n >= j.goal ? (confetti(), toast('Your jar is full')) : v > 0 ? sound([1200, 1600], .06, 'triangle') : plop(); },
  nospend(v) { const on = !M(ui.month).nospend?.[v]; put(mpath(), { nospend: { [v]: on } }); on ? ding() : plop(); },
  stage(v) { const [id, s] = v.split('|'), x = at('content', '', id); edit('content', '', id, { s, ...(s === 'out' && !x.d ? { d: today() } : {}) }); s === 'out' ? confetti() : ding(); },
  rate(v) { const [i, n] = v.split('|'), now = num(M(ui.month).review?.['a' + i]); put(mpath(), { review: { ['a' + i]: now === +n ? n - 1 : +n } }); }, clean(i) { put(mpath(), { review: { ['c' + i]: !M(ui.month).review?.['c' + i] } }); ding(); },
  hicon(id) { const h = at('habits', '', id); edit('habits', '', id, { i: HIC[(HIC.indexOf(h.i) + 1) % HIC.length] }); }, hcol(id) { const h = at('habits', '', id); edit('habits', '', id, { c: (h.c + 1) % 6 }); },
  move(v) { const [n, id] = v.split('|'), l = [...list(n)], i = l.findIndex(x => x.id === id); if (i > 0) { l.splice(i - 1, 0, l.splice(i, 1)[0]); setL(n, '', l); } },
  bshow(k) { put('profile', { blocks: blocks().map(b => b.k === k ? { ...b, on: !b.on } : b) }); }, bmove(v) { const [k, d] = v.split('|'), l = blocks(), i = l.findIndex(b => b.k === k), j = i + +d; if (j >= 0 && j < l.length) { l.splice(j, 0, l.splice(i, 1)[0]); put('profile', { blocks: l }); } },
  del(v) {
    const [n, a, id] = v.split('|'), l = list(n, a), i = l.findIndex(x => x.id === id), x = l[i]; if (!x) return;
    if (ui.sel === id) ui.sel = null; setL(n, a, l.filter(y => y.id !== id)); plop(); if (dlg.open && n === 'grat') A.notes();
    toast('Deleted', () => { const c = [...list(n, a)]; c.splice(Math.min(i, c.length), 0, x); setL(n, a, c); if (dlg.open && n === 'grat') A.notes(); });
  },
  pin(v) { const [k, i] = v.split(':'), n = list('vision').length, o = { id: uid(), k, x: 12 + (n * 17) % 58, y: 12 + (n * 23) % 52, w: k === 'stick' ? 9 : k === 'text' ? 26 : 19, r: (n * 7) % 13 - 6, c: n % 6, t: k === 'text' ? prof().word || 'Word' : '' }; if (i) o.i = i; ui.sel = o.id; setL('vision', '', [...list('vision'), o]); ding(); },
  vz(v) { const x = at('vision', '', ui.sel); edit('vision', '', ui.sel, { w: clamp(+(x.w * v).toFixed(1), 5, 80) }); }, vr(v) { edit('vision', '', ui.sel, { r: num(at('vision', '', ui.sel).r) + +v }); }, vc() { edit('vision', '', ui.sel, { c: (num(at('vision', '', ui.sel).c) + 1) % 6 }); },
  front() { const x = at('vision', '', ui.sel); setL('vision', '', [...list('vision').filter(y => y !== x), x]); }, unsel() { ui.sel = null; render(); },
  shuffle() { const o = list('vision'); setL('vision', '', o.map(x => ({ ...x, x: 3 + Math.random() * (92 - x.w), y: 4 + Math.random() * 58, r: Math.round(Math.random() * 16 - 8) }))); toast('Shuffled', () => setL('vision', '', o)); },
  find() { open(`<div class="col"><h2>Search my planner</h2><input id="find" type="search" placeholder="A plan, to-do, note or goal" aria-label="Search" autocomplete="off"><div class="stack" id="hits"></div>${closeB()}</div>`); $('#find').focus(); },
  open(v) { const [p, k] = v.split('|'); if (k) { ui.day = k; ui.month = k.slice(0, 7); } go(p); render(); },
  async backup() { if (demo) return toast('This is the sample, so there is nothing to back up'); try { if (await makeBackup()) { setSafe({ at: Date.now(), n: 0, since: 0, later: 0 }); ding(); toast('Backup saved. Keep the file somewhere safe'); render(); } } catch { toast('The backup was not saved. Try again'); } },
  safelater() { setSafe({ later: Date.now() + DAY }); render(); },
  wipe() { open(`<div class="col"><h2>Clear everything?</h2><p>Your goals, plans, notes and moods will be deleted${syncOn() ? ' from this device, and it will sign out. Your online copy stays in your account' : ''}. This cannot be undone.</p><div class="row wrap">${btn('wipe2', '', 'Delete it all')}${closeB()}</div></div>`); },
  async wipe2() { dlg.close(); if (sy) { await syBusy; if (sy) ask('/signout', {}).catch(() => {}); signOut(); } localStorage.removeItem('planner27last'); try { await replaceAll({}); go('today'); welcome(); } catch { toast('Not everything was cleared. Try again'); go('today'); } },
  ob(v) { obStep = clamp(obStep + +v, 0, 3); welcomeStep(); }, obtheme(v) { $('#ob-theme').value = v; const t = THEMES[v]; ['--g1', '--g2', '--g3', '--ac'].forEach((n, i) => document.documentElement.style.setProperty(n, t[i + 1])); welcomeStep(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a]?.(b.dataset.v ?? '', b); });

const val = id => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
const Fm = {
  todo() { const t = val('new-todo'); if (t) push('todos', ui.day, { t }); }, grat() { const t = val('new-grat'); if (t) { ui.slip = null; push('grat', '', { t, d: today() }); sound([900, 700, 500], .06); } }, food() { const t = val('new-food'); if (t) push('food', '', { t }); },
  letter() { const t = val('new-letter'), on = val('new-letter-on'); if (!t || !on) { toast(t ? 'Choose a date to open it' : 'Write your letter first'); return false; } push('letters', '', { t, on }); cheer(); toast('Sealed until ' + short(on)); },
  plan() { const t = val('new-plan'); if (t) push('plans', ui.day.slice(0, 7), { t, d: ui.day, h: val('new-plan-h'), c: ui.pcol }); }, gstep(f) { const t = f.querySelector('input').value.trim(); if (t) push('steps', f.dataset.v, { t }); },
  goal() { const t = val('new-goal'); if (!t) { toast('Name your goal first'); return false; } push('goals', '', { t, target: num(val('new-goal-n')) || 100, unit: val('new-goal-u'), now: 0, by: 1 }); ding(); },
  save(f, b) { const n = num(val('new-save')); if (n) A.save(b?.value === 'out' ? -n : n); }, cash() { const n = num(val('new-cash-n')), [k, b] = val('new-cash-k').split('|'); if (!n) { toast('Add an amount'); return false; } push('cash', ui.month, { t: val('new-cash') || (k === 'in' ? 'Income' : 'Spending'), n, k, b, d: ui.month === today().slice(0, 7) ? today() : ui.month + '-01' }); ding(); },
  budget() { const t = val('new-budget'); if (t) push('budgets', '', { t, n: num(val('new-budget-n')) }); }, idea() { const t = val('new-idea'); if (t) push('content', '', { t, s: 'idea', p: PLACES[0], d: '', n: '' }); },
  habit() { const t = val('new-habit'), n = list('habits').length; if (t) push('habits', '', { t, i: HIC[n % HIC.length], c: n % 6 }); },
  welcome() {
    if (obStep < 3) { A.ob(1); return false; }
    if (locked()) { dlg.close(); return false; } if (demo) { if (ownSaved()) return location.reload(), false; }
    const goals = [1, 2, 3].map(i => ({ id: uid(), t: val('ob-g' + i), target: num(val('ob-n' + i)) || 100, unit: val('ob-u' + i), now: 0, by: 1 })).filter(g => g.t);
    const habits = [1, 2, 3, 4].map((i, n) => ({ id: uid(), t: val('ob-h' + i), i: HIC[n], c: n })).filter(h => h.t), me = { name: val('ob-name'), word: val('ob-word'), cur: val('ob-cur'), theme: val('ob-theme') };
    if (demo) demoOff();
    put('profile', { setup: true, ...me, habits }); if (goals.length) put('goals', { list: goals });
    dlg.close(); go('today'); confetti(); navigator.storage?.persist?.();
  }
};
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target; if (Fm[f.dataset.f]?.(f, e.submitter) !== false && f.dataset.f !== 'welcome') f.reset(); });

const setPath = (path, v) => { const k = path.split('|'); put(k[0], k.slice(1).reduceRight((o, x) => ({ [x]: o }), v)); };
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'find') return find(t.value);
  if (t.dataset.i === 'p') setPath(t.dataset.v, t.value);
  else if (t.dataset.i === 'n') setPath(t.dataset.v, Math.max(0, num(t.value)));
  else if (t.dataset.i === 'f') { const [n, a, id, f] = t.dataset.v.split('|'); if (at(n, a, id)) edit(n, a, id, { [f]: t.type === 'number' ? num(t.value) : t.value }); }
});
document.addEventListener('focusout', () => setTimeout(() => booted && render(), 0));
function find(q) {
  q = q.trim().toLowerCase(); const r = [], hit = (t, where, go) => t && r.length < 30 && String(t).toLowerCase().includes(q) && r.push([t, where, go]);
  if (q.length > 1) {
    list('goals').forEach(g => hit(g.t, 'Goal', 'goals')); list('trips').forEach(t => hit(t.t, 'Trip', 'trips')); list('books').forEach(b => hit(b.t, 'Book', 'library')); list('bdays').forEach(b => hit(b.t, 'Birthday', 'home')); list('content').forEach(c => hit(c.t, 'Content', 'content')); list('grat').forEach(n => hit(n.t, 'Gratitude, ' + short(n.d), 'today|' + n.d));
    for (const id of Object.keys(S).filter(k => k.startsWith('m-')).sort()) { const m = id.slice(2); (S[id].plans || []).forEach(p => hit(p.t, 'Plan, ' + short(p.d), 'calendar|' + p.d)); for (const [d, x] of Object.entries(S[id].days || {})) { const k = m + '-' + d; (x.todos || []).forEach(t => hit(t.t, 'To-do, ' + short(k), 'today|' + k)); hit(x.journal, 'Journal, ' + short(k), 'today|' + k); } }
  }
  into($('#hits'), r.map(([t, w, g]) => `<button class="hit" data-a="open" data-v="${g}"><small>${w}</small><b>${esc(t.slice(0, 120))}</b></button>`).join('') || (q.length > 1 ? '<p class="empty">Nothing found.</p>' : ''));
}

// Photos: shrink first, then keep them with the rest of the planner.
const shrink = (f, max) => new Promise((ok, no) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { const s = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * s; c.height = i.height * s; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c); }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error('That file could not be read as a photo')); }; i.src = u; });
document.addEventListener('change', async e => {
  if (e.target.id === 'photos') {
    const fs = [...e.target.files]; e.target.value = ''; toast('Adding ' + plural(fs.length, 'photo'));
    for (const f of fs) try {
      const c = await shrink(f, 420), o = { src: c.toDataURL('image/jpeg', .7) };
      const n = list('vision').length; push('vision', '', { k: 'photo', x: 8 + (n * 21) % 62, y: 7 + (n * 17) % 48, w: 23, r: (n * 5) % 11 - 5, t: '', ...o });
    } catch (x) { toast(x?.message || 'That photo could not be added'); }
  }
  if (e.target.id === 'restore') {
    const f = e.target.files[0]; e.target.value = '';
    try { const j = JSON.parse(await f.text()); if (j.planner !== 1 || !isO(j.data)) throw 0; const was = demo, old = { ...S }; try { await replaceAll(j.data); } catch (x) { if (was) demoOn(); else await replaceAll(old); throw x; } if (!prof().setup) put('profile', { setup: true }); if (dlg.open) dlg.close(); setSafe({ at: Date.now(), n: 0, since: 0 }); render(); toast('Backup restored', was ? null : () => replaceAll(old).then(render)); } catch { toast('That file is not a planner backup'); }
  }
});
let drag;
document.addEventListener('pointerdown', e => {
  const i = e.target.closest?.('.it'); if (!i) { if (e.target.id === 'board' && ui.sel) A.unsel(); return; }
  const b = $('#board').getBoundingClientRect(), x = at('vision', '', i.dataset.id); drag = { id: x.id, i, b, dx: e.clientX - b.left - x.x / 100 * b.width, dy: e.clientY - b.top - x.y / 100 * b.height, x: x.x, y: x.y, sx: e.clientX, sy: e.clientY };
  i.setPointerCapture(e.pointerId);
});
document.addEventListener('pointermove', e => { if (!drag) return; if (!drag.on && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 4) return; drag.on = true; drag.x = clamp((e.clientX - drag.b.left - drag.dx) / drag.b.width * 100, -8, 96); drag.y = clamp((e.clientY - drag.b.top - drag.dy) / drag.b.height * 100, -8, 94); drag.i.style.left = drag.x + '%'; drag.i.style.top = drag.y + '%'; });
const drop = () => { if (!drag) return; const d = drag; drag = null; ui.sel = d.id; d.on ? edit('vision', '', d.id, { x: +d.x.toFixed(1), y: +d.y.toFixed(1) }) : render(); };
document.addEventListener('pointerup', drop); document.addEventListener('pointercancel', drop);
document.addEventListener('keydown', e => { const i = e.target.closest?.('.it'); if (!i) return; const x = at('vision', '', i.dataset.id), m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m) { e.preventDefault(); ui.sel = x.id; edit('vision', '', x.id, { x: x.x + m[0], y: x.y + m[1] }); } else if (e.key === 'Enter') { ui.sel = x.id; render(); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); A.del('vision||' + x.id); } });

function welcome(d = {}) {
  obStep = d.step || 0; const v = k => esc(d.f?.['ob-' + k] || '');
  dlg.innerHTML = `<form data-f="welcome" autocomplete="off"><div class="steps"><i></i><i></i><i></i><i></i></div>
<section><h2>Welcome to your 2027</h2><p>Four quick questions and the planner builds itself around you.</p><label class="lab">What should I call you?<input id="ob-name" value="${v('name')}" placeholder="Your name"></label><label class="lab">One word for your year<input id="ob-word" value="${v('word')}" maxlength="18" placeholder="Focus, steady, brave"></label></section>
<section hidden><h2>Three goals to sail to</h2><p>Give each a number, so every step sails you closer to the light.</p>${[['Read more', '24', 'books'], ['Save money', '5000', 'saved'], ['Run further', '100', 'km']].map((x, i) => `<div class="g3"><input id="ob-g${i + 1}" value="${v('g' + (i + 1))}" placeholder="${x[0]}" aria-label="Goal ${i + 1}"><input id="ob-n${i + 1}" value="${v('n' + (i + 1))}" type="number" step="any" inputmode="decimal" placeholder="${x[1]}" aria-label="Target"><input id="ob-u${i + 1}" value="${v('u' + (i + 1))}" placeholder="${x[2]}" aria-label="Unit"></div>`).join('')}</section>
<section hidden><h2>Four small daily habits</h2><p>Small enough to do on a bad day.</p>${['Make my bed', 'Drink enough water', 'Study 25 minutes', 'Call someone I love'].map((x, i) => `<input id="ob-h${i + 1}" value="${v('h' + (i + 1))}" placeholder="${x}" aria-label="Habit ${i + 1}">`).join('')}</section>
<section hidden><h2>Pick your colours</h2><input type="hidden" id="ob-theme" value="${v('theme') || 'alpine'}"><div class="themes">${Object.entries(THEMES).map(([k, t]) => btn('obtheme', k, `<i style="background:linear-gradient(120deg,${t[1]},${t[2]},${t[3]})"></i>${t[0]}`, 'theme')).join('')}</div><label class="lab">Currency<select id="ob-cur">${CUR.map(c => `<option ${c === v('cur') ? 'selected' : ''}>${c}</option>`).join('')}</select></label></section>
<div class="row" style="justify-content:space-between">${btn('ob', -1, 'Back', 'btn alt', 'id="ob-back"')}<button class="btn" id="ob-next">Next</button></div><p class="mute">Leave anything blank. You can change it all later. ${syncOn() || sy ? 'Your answers will appear on all your devices.' : 'Everything stays in this browser.'}</p><div>${sy ? '' : signBtn('btn alt')} <label class="btn alt" style="cursor:pointer">I have a backup<input id="restore" class="filein" type="file" accept=".json,application/json"></label>${demo ? btn('close', '', 'Keep looking around', 'btn alt') : ''}</div></form>`;
  if (!dlg.open) dlg.showModal(); welcomeStep();
}
function welcomeStep() {
  dlg.querySelectorAll('section').forEach((s, i) => s.hidden = i !== obStep); dlg.querySelectorAll('.steps i').forEach((s, i) => s.className = i <= obStep ? 'on' : '');
  $('#ob-back').style.visibility = obStep ? 'visible' : 'hidden'; $('#ob-next').textContent = obStep === 3 ? 'Start my 2027' : 'Next';
  dlg.querySelectorAll('.theme').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === $('#ob-theme').value)); if (obStep < 3) dlg.querySelector('section:not([hidden]) input')?.focus();
}
dlg.addEventListener('cancel', e => { if (dlg.querySelector('[data-f=welcome]') && !demo) e.preventDefault(); });
dlg.addEventListener('close', () => { if (demo && booted && !dlg.open) { dlg.innerHTML = ''; look(); render(); } });

Object.assign(A, MA); Object.assign(Fm, MF);
const start = d => {
  d = d || {}; if (d.ui) Object.assign(ui, d.ui); look(); climb(0);
  openStore(why => {
    booted = true; note = esc(why); if (prof().setup || sy) markMine(); if (asked() || !prof().setup) demoOn(); lastScene = sceneNow(); go(location.hash.slice(1) || ui.page); syncNow();
    for (const [k, v] of Object.entries(d.f || {})) { const e = document.getElementById(k); if (e && !e.value) e.value = v; }
  }).catch(() => { $('#wait').textContent = "Your saved pages couldn't be opened. Close the planner and open it again."; });
};
start();
