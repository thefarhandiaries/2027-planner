// Keeps one planner the same on every device a person signs in on with their email and password.
// Everything is encrypted here before it is sent, with a random content key. That key is kept online only in two locked
// copies: one opens with the password, the other with the licence key from the receipt, for when the password is lost.
// Off until the page names a sync address, so the planner works on its own without it.
const SYNC_URL = document.querySelector('meta[name=sync]')?.content || '', SKEY = 'planner27sync', LKEY = 'planner27last', KEYRE = /^[0-9A-F]{8}(-[0-9A-F]{8}){3}$/, REF = '@photo:';
const readSy = () => { try { const o = JSON.parse(localStorage.getItem(SKEY)); return o?.token && o.dk ? o : null; } catch { return null; } };
const writeSy = () => localStorage.setItem(SKEY, JSON.stringify(sy));
let sy = SYNC_URL ? readSy() : null, syT = 0, syBusy = null, syAgain = false, sySay = '', syBad = false, lastTouch = Date.now();
const syncOn = () => !!sy && !demo;

// Codes
const enc = new TextEncoder(), dec = new TextDecoder(), hexes = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), sha = async s => hexes(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }, unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let codes = null;
const aesOf = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function getCodes() { return codes?.dk === sy.dk ? codes : codes = { dk: sy.dk, salt: await sha('planner27-photo:' + sy.dk), aes: await aesOf(unb64(sy.dk)) }; }
async function seal(aes, id, text) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(id) }, aes, enc.encode(text))), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return b64(o); }
async function unseal(aes, id, data) { const u = unb64(data); return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12), additionalData: enc.encode(id) }, aes, u.subarray(12))); }
const lock = async (id, text) => seal((await getCodes()).aes, id, text), unlock = async (id, data) => unseal((await getCodes()).aes, id, data);
// The password is stretched here: half proves who you are, half opens the content key. The password itself is never sent.
async function fromPass(email, pass) { const k = await crypto.subtle.importKey('raw', enc.encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']), u = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('planner27:' + email), iterations: 600000 }, k, 512)); return { pass: hexes(u.subarray(0, 32)), aes: await aesOf(u.subarray(32)) }; }
async function fromKey(key) { const k = await crypto.subtle.importKey('raw', enc.encode(key), 'HKDF', false, ['deriveBits']); return aesOf(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: enc.encode('planner27-recover') }, k, 256)); }

class SyncStop extends Error { constructor(why) { super(why); this.why = why; } }
const KNOWN = ['badkey', 'refunded', 'gumroad', 'used', 'taken', 'wrong', 'wait', 'noaccount', 'signin'];
async function ask(path, body, retried) {
  let r, j;
  try { r = await fetch(SYNC_URL + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(sy ? { authorization: 'Bearer ' + sy.token } : {}) }, body: JSON.stringify(body) }); j = await r.json(); } catch { throw new SyncStop('offline'); }
  if (r.ok) return j;
  if (j.error === 'check' && !retried) { await ask('/check', { key: await unlock('box', sy.box) }, true); return ask(path, body, true); }
  throw new SyncStop(r.status === 413 ? 'full' : KNOWN.includes(j.error) ? j.error : 'server');
}

// Photos travel once, on their own. In a synced page a photo is only a short name.
const names = new Map(), pics = new Map(), isPic = v => typeof v === 'string' && v.length > 2000 && v.startsWith('data:image/');
const walk = (v, f) => typeof v === 'string' ? f(v) : Array.isArray(v) ? v.map(x => walk(x, f) ?? null) : isO(v) ? Object.fromEntries(Object.keys(v).filter(k => v[k] !== undefined).map(k => [k, walk(v[k], f)])) : v;
async function nameAll(v) { const l = []; walk(v, s => { if (isPic(s) && !names.has(s)) l.push(s); return s; }); for (const s of l) { const n = await sha((await getCodes()).salt + s); names.set(s, n); pics.set(n, s); } }
const slim = v => walk(v, s => { if (!isPic(s)) return s; const n = names.get(s); if (!n) throw new SyncStop('again'); return REF + n; });
const fat = v => walk(v, s => s.startsWith(REF) ? pics.get(s.slice(REF.length)) || s : s);
const refs = (v, o = new Set()) => { walk(v, s => { if (s.startsWith(REF)) o.add(s.slice(REF.length)); return s; }); return o; };
async function getPics(v) { for (const n of refs(v)) if (!pics.has(n)) { const r = await ask('/photo', { id: n }); if (r.data) { const s = await unlock(n, r.data); pics.set(n, s); names.set(s, n); } } }

// Merging. "base" is what both devices last agreed on, so a difference from it shows who changed what.
const same = (a, b) => { if (a === b) return true; if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i])); if (isO(a) && isO(b)) { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(x => x in b && same(a[x], b[x])); } return false; };
const ided = a => Array.isArray(a) && a.every(x => isO(x) && x.id), ADDS = new Set(['water', 'pages', 'seeds', 'focus']);
function merge(base, mine, theirs, name = '', up = '') {
  if (same(mine, theirs) || same(theirs, base)) return mine;
  if (same(mine, base)) return theirs;
  if (isO(mine) && isO(theirs)) {
    const b = isO(base) ? base : {}, o = {};
    for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) { const v = merge(b[k], mine[k], theirs[k], k, name); if (v !== undefined) o[k] = v; }
    return o;
  }
  if (ided(mine) && ided(theirs) && (ided(base) || base == null)) {
    const get = l => new Map((l || []).map(x => [x.id, x])), B = get(base), X = get(mine), Y = get(theirs), ids = l => (l || []).map(x => x.id), first = same(ids(mine), ids(base)) ? theirs : mine, rest = first === mine ? theirs : mine, out = [];
    for (const id of new Set([...ids(first), ...ids(rest)])) { const v = merge(B.get(id), X.get(id), Y.get(id)); if (v !== undefined) out.push(v); }
    return out;
  }
  // Changed on one device and deleted on the other: keep the words.
  if (mine === undefined) return theirs; if (theirs === undefined) return mine;
  if (typeof mine === 'number' && typeof theirs === 'number' && (ADDS.has(name) || name === 'now' && up === 'jar')) return typeof base === 'number' ? Math.max(0, +(mine + theirs - base).toFixed(2)) : Math.max(mine, theirs);
  if (name === 'journal' && typeof mine === 'string' && typeof theirs === 'string') return mine.includes(theirs) ? mine : theirs.includes(mine) ? theirs : theirs + '\n\n' + mine;
  return base === undefined ? theirs : mine;
}

// One round: send what changed here, take what changed elsewhere, save. Returns true if there is more to do.
async function round() {
  const now = readSy(); if (!now) { sy = null; return false; } sy = now;
  if (waiting) flush();
  await nameAll(S);
  const cur = slim(S), B = sy.base, drop = sy.drop || [], out = [], sent = {};
  for (const id of new Set([...Object.keys(cur), ...Object.keys(B)])) if (!same(cur[id] ?? null, B[id]?.v ?? null) && out.length < 20) { sent[id] = cur[id] ?? null; out.push({ id, base: B[id]?.r || 0 }); }
  const need = [...refs(sent)].filter(n => pics.has(n));
  if (need.length) for (const n of (await ask('/have', { ids: need })).missing) await ask('/addphoto', { id: n, data: await lock(n, pics.get(n)) });
  for (const d of out) d.data = await lock(d.id, JSON.stringify(sent[d.id]));
  const still = refs(cur), res = await ask('/sync', { since: sy.rev, docs: out, drop: drop.filter(n => !still.has(n)) });
  const news = res.docs.filter(d => B[d.id]?.r !== d.rev); for (const d of news) { d.v = JSON.parse(await unlock(d.id, d.data)); await getPics(d.v); }
  await nameAll(S); if (!sy) return false;
  // From here to the end nothing waits, so typing cannot slip in between.
  let changed = false; const old = refs(Object.values(B).map(b => b.v)), next = { ...B }, set = {};
  for (const id in res.done) next[id] = { r: res.done[id], v: sent[id] };
  for (const d of news) { const mine = S[d.id] === undefined ? undefined : slim(S[d.id]), v = merge(next[d.id]?.v ?? undefined, mine, d.v ?? undefined); next[d.id] = { r: d.rev, v: d.v }; if (!same(v ?? null, mine ?? null)) { set[d.id] = v; changed = true; } }
  if (changed) { for (const id in set) if (set[id] === undefined) delete S[id]; else S[id] = fat(set[id]); waiting = true; flush(); if (waiting) throw new SyncStop('space'); }
  const left = refs([slim(S), Object.values(next).map(b => b.v)]);
  Object.assign(sy, { base: next, rev: res.rev, at: Date.now(), drop: [...old].filter(n => !left.has(n)) });
  try { writeSy(); } catch { throw new SyncStop('space'); }
  if (changed) render();
  const l = slim(S); return res.more || sy.drop.length > 0 || [...new Set([...Object.keys(l), ...Object.keys(next)])].some(id => !same(l[id] ?? null, next[id]?.v ?? null));
}
const WHY = { offline: 'Offline. Will sync later', server: 'Sync is resting. Will try again', gumroad: 'Sync is resting. Will try again', full: 'Online space is full. Remove some photos', space: 'Not saved. This browser is out of space', badkey: 'Signed out. This purchase is no longer valid', refunded: 'Signed out. This purchase was refunded', signin: 'Signed out. Please sign in again' };
function say(t, bad) { sySay = t; syBad = !!bad; saved(bad && t !== WHY.offline ? 'bad' : t === 'Syncing' ? 'busy' : '', t); const e = document.getElementById('syncsay'); if (e) e.textContent = syncText(); }
const syncText = () => syBad ? sySay : sy?.at ? (m => m < 1 ? 'Synced just now' : m < 60 ? `Synced ${m} min ago` : 'Synced ' + new Date(sy.at).toLocaleString('en', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))(Math.floor((Date.now() - sy.at) / 6e4)) : 'Not synced yet';
// Remembers what was last agreed with the online copy, so signing in again on this device carries on instead of starting over.
function signOut() { if (sy?.acct) try { localStorage.setItem(LKEY, JSON.stringify({ acct: sy.acct, base: sy.base, rev: sy.rev })); } catch {} sy = null; codes = null; clearTimeout(syT); localStorage.removeItem(SKEY); }
const lastSync = acct => { try { const o = JSON.parse(localStorage.getItem(LKEY)); return o?.acct === acct && isO(o.base) ? o : null; } catch { return null; } };
function syncNow() {
  if (!syncOn()) return Promise.resolve(''); if (syBusy) { syAgain = true; return syBusy; }
  clearTimeout(syT);
  const go = async () => {
    say('Syncing');
    try { for (let i = 0; i < 12; i++) { syAgain = false; let m; try { m = await round(); } catch (e) { if (e.why !== 'again') throw e; m = true; } if (!sy || !m && !syAgain) break; } if (sy) say('Synced'); return ''; }
    catch (e) { const w = e.why || 'server'; if (!e.why) console.error(e); if (['badkey', 'refunded', 'signin'].includes(w)) { signOut(); toast(WHY[w] + '. Your planner is still on this device'); } say(WHY[w], true); render(); return w; }
  };
  // Two tabs of the same planner take turns.
  return syBusy = (navigator.locks ? navigator.locks.request(SKEY, go) : go()).finally(() => { syBusy = null; });
}
function syncSoon() { if (!syncOn()) return; if (syBusy) { syAgain = true; return; } clearTimeout(syT); syT = setTimeout(syncNow, 2500); }
addEventListener('online', syncNow); addEventListener('visibilitychange', () => { if (document.hidden) { if (syT) syncNow(); } else if (sy && Date.now() - (sy.at || 0) > 5000) syncNow(); });
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { lastTouch = Date.now(); }, { passive: true });
setInterval(() => { if (!document.hidden && Date.now() - lastTouch < 3e5) syncNow(); }, 45000);
addEventListener('storage', e => { if (e.key === SKEY && SYNC_URL) { const o = readSy(); if (!o !== !sy) { sy = o; render(); } else if (!syBusy) sy = o; } });

// Screens
const syncCard = () => !SYNC_URL ? '' : sy && !demo ? card(6, 'My account', '', `<p><b class="mailto">${esc(sy.email)}</b></p><p id="syncsay">${syncText()}</p><p>On another phone or computer, open the planner and press <b>Sign in</b>.</p><div class="row wrap">${btn('syncnow', '', 'Sync now')}${btn('syncout', '', 'Sign out', 'btn alt')}</div><p class="mute push">Your planner is encrypted before it leaves this device. <a href="privacy.html" target="_blank" rel="noopener">Privacy</a></p><div class="row wrap">${btn('forgot', '', 'Change email or password', 'btn alt')}${btn('syncdel', '', 'Delete my account', 'btn alt')}</div>`)
  : card(6, 'Use it on all your devices', '', `<p>Create an account and your planner stays the same on your phone, tablet and computer.</p><div class="row wrap">${btn('signup', '', 'Create my account')}${btn('signin', '', 'Sign in', 'btn alt')}</div>`);
const signBtn = c => SYNC_URL ? btn('signin', '', 'Sign in', c) : '';
let pend = null;
const signErr = t => { const e = document.getElementById('signerr'); if (e) e.textContent = t; };
const lockDlg = on => dlg.querySelectorAll('button,input').forEach(b => { b.disabled = on; });
const SIGNWHY = { badkey: "That key wasn't recognised. Copy the whole key from your Gumroad receipt.", refunded: 'This purchase was refunded, so its key no longer works.', offline: "Can't connect right now. Check your internet and try again.", used: 'This key already has an account. Press Sign in, or Forgot password if you need a new one.', taken: 'This email already has an account. Sign in, or use another email.', wrong: 'That email and password do not match. Check both and try again.', wait: 'Too many tries. Wait 15 minutes, or press Forgot password.', noaccount: 'This key has no account yet. Press Create my account.', space: 'This browser is out of space, so it cannot sign in.' };
const signWhy = w => SIGNWHY[w] || "Sign-in isn't working right now. Try again in a minute.";
async function openOnline() {
  // Bring the online planner down before letting go of anything here.
  const was = demo; if (demo) demoOff(); else { flush(); for (const k in S) delete S[k]; waiting = false; }
  sy = pend; writeSy(); booted = false; const w = await syncNow(); booted = true;
  if (w || !prof().setup) { sy = null; codes = null; localStorage.removeItem(SKEY); if (was) demoOn(); else loadS(); render(); return w || 'server'; }
  pend = null; dlg.close(); go('today'); toast('Signed in. Your planner is here'); return '';
}
// Signed in: decide what happens to the planner on this device and the one online.
async function arrive(l, aes) {
  const dk = await unseal(aes, 'content-key', l.wrap); pend = { token: l.token, acct: l.acct, email: l.email, box: l.box, dk, rev: 0, base: {} };
  const own = ownSaved(), keep = () => { markMine(); sy = pend; pend = null; writeSy(); localStorage.removeItem(LKEY); };
  if (l.empty) {
    if (demo && !own) { keep(); dlg.close(); welcome(); return; }
    if (demo) { keep(); location.href = location.pathname; return; }
    keep(); dlg.close(); render(); toast('Signed in'); syncNow(); return;
  }
  if (demo && own) { demoOff(); loadS(); }
  if (demo) { const w = await openOnline(); if (w) throw new SyncStop(w); return; }
  const old = lastSync(l.acct); if (old) { pend.base = old.base; pend.rev = old.rev; keep(); dlg.close(); render(); toast('Signed in'); syncNow(); return; }
  dlg.innerHTML = `<div class="col"><h2>You have two planners</h2><p>One is already online in your account, and another is on this device.</p><div class="col">${btn('syncjoin', '', 'Put them together')}<p class="mute">Keeps everything from both. You may see a few things twice.</p>${btn('syncopen', '', 'Use the online one', 'btn alt')}<p class="mute">Replaces what is on this device. Save a backup first if you want to keep it.</p>${btn('backup', '', ic('save') + 'Back up this device', 'btn alt')}</div><p id="signerr" role="status"></p>${closeB()}</div>`;
}
const cleanKey = v => v.toUpperCase().replace(/[^0-9A-F]/g, '').replace(/(.{8})(?=.)/g, '$1-');
// Reads and checks the form, then runs one of the three ways in.
function signForm(kind, run) {
  return () => {
    const email = val('sign-mail').toLowerCase(), pass = $('#sign-pass').value, key = kind === 'signin' ? '' : cleanKey(val('sign-key'));
    const bad = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Check your email address.' : !pass ? 'Type your password.' : kind !== 'signin' && pass.length < 10 ? 'Choose a password with at least 10 characters. A few words together work well.' : kind !== 'signin' && !KEYRE.test(key) ? 'A key looks like 1A2B3C4D-1A2B3C4D-1A2B3C4D-1A2B3C4D. Copy the whole key from your receipt.' : '';
    if (bad) { signErr(bad); return false; }
    signErr('One moment'); lockDlg(true);
    run(email, pass, key).catch(e => { if (!e.why) console.error(e); lockDlg(false); signErr(signWhy(e.why)); });
    return false;
  };
}
Object.assign(MF, {
  signin: signForm('signin', async (email, pass) => { const p = await fromPass(email, pass), l = await ask('/signin', { email, pass: p.pass }); await arrive(l, p.aes); }),
  signup: signForm('signup', async (email, pass, key) => {
    const dk = b64(crypto.getRandomValues(new Uint8Array(32))), p = await fromPass(email, pass);
    await arrive(await ask('/signup', { email, key, pass: p.pass, wrapp: await seal(p.aes, 'content-key', dk), wrapk: await seal(await fromKey(key), 'content-key', dk), box: await seal(await aesOf(unb64(dk)), 'box', key) }), p.aes);
  }),
  forgot: signForm('forgot', async (email, pass, key) => {
    const r = await ask('/recover', { key }), dk = await unseal(await fromKey(key), 'content-key', r.wrapk), p = await fromPass(email, pass);
    const l = await ask('/reset', { email, key, pass: p.pass, wrapp: await seal(p.aes, 'content-key', dk) });
    if (syncOn() && sy.acct === l.acct) { Object.assign(sy, { token: l.token, email: l.email }); writeSy(); dlg.close(); render(); toast('Saved. Other devices need to sign in again'); return; }
    if (sy) signOut(); await arrive(l, p.aes);
  }),
});
const signDlg = (kind, title, text, go2, foot) => { if (ui.study.zen) zen(false); const fresh = kind !== 'signin'; open(`<form class="col" data-f="${kind}"><h2>${title}</h2><p>${text}</p><label class="lab">Email<input id="sign-mail" name="email" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="200"></label><label class="lab">${kind === 'forgot' ? 'New password' : 'Password'}<span class="row"><input id="sign-pass" name="password" type="password" autocomplete="${fresh ? 'new-password' : 'current-password'}" maxlength="200" style="flex:1;min-width:0">${btn('peek', '', 'Show', 'btn alt')}</span></label>${fresh ? '<label class="lab">Key from your Gumroad receipt<input id="sign-key" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="60" placeholder="1A2B3C4D-1A2B3C4D-..."></label>' : ''}<p id="signerr" role="status"></p><div class="row wrap"><button class="btn">${go2}</button>${closeB()}</div>${foot}</form>`); $('#sign-mail').focus(); };
Object.assign(MA, {
  signin() { signDlg('signin', 'Sign in', 'Open your planner on this device.', 'Sign in', `<div class="row wrap">${btn('signup', '', 'Create my account', 'btn alt')}${btn('forgot', '', 'Forgot password', 'btn alt')}</div>`); },
  signup() { signDlg('signup', 'Create my account', 'You need your key once, here. After this you sign in with your email and password.', 'Create my account', `<p class="mute">Keep your receipt. Its key is the way back in if you forget your password. <a href="privacy.html" target="_blank" rel="noopener">Privacy</a></p>`); },
  forgot() { signDlg('forgot', syncOn() ? 'Change email or password' : 'Set a new password', 'Use the key from your Gumroad receipt. Your planner stays as it is, and your other devices will need to sign in again.', 'Save', ''); if (syncOn()) $('#sign-mail').value = sy.email; },
  peek() { const i = $('#sign-pass'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; dlg.querySelector('[data-a=peek]').textContent = on ? 'Hide' : 'Show'; i.focus(); },
  syncjoin() { sy = pend; pend = null; writeSy(); dlg.close(); render(); toast('Putting your planners together'); syncNow(); },
  async syncopen() { lockDlg(true); signErr('Opening your planner'); const p = pend, w = await openOnline(); if (w) { pend = p; lockDlg(false); signErr(signWhy(w)); } },
  syncnow() { syncNow().then(w => { if (!w) toast('Everything is up to date'); render(); }); },
  syncout() { open(`<div class="col"><h2>Sign out on this device?</h2><p>This device keeps its planner but stops syncing. If you share this device, clear the planner in Settings too.</p><div class="row wrap">${btn('syncout2', '', 'Sign out')}${closeB()}</div></div>`); },
  async syncout2() { dlg.close(); await syncNow(); if (sy) await ask('/signout', {}).catch(() => {}); signOut(); saved('', 'Saved in this browser'); render(); toast('Signed out'); },
  syncdel() { open(`<div class="col"><h2>Delete your account?</h2><p>This removes your email and your online planner for good and signs out every device. Each device keeps the copy it has now.</p><p id="signerr" role="status"></p><div class="row wrap">${btn('syncdel2', '', 'Delete my account')}${closeB()}</div></div>`); },
  async syncdel2() { lockDlg(true); try { await syBusy; await ask('/forget', {}); signOut(); localStorage.removeItem(LKEY); dlg.close(); saved('', 'Saved in this browser'); render(); toast('Your account is deleted'); } catch (e) { lockDlg(false); signErr(e.why === 'offline' ? "Can't connect right now. Try again when you are online." : 'That did not work. Try again in a minute.'); } },
});
