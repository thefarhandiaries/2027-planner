// Saving. Everything a person types stays in their own browser. If they sign in, sync.js also keeps an encrypted copy online.
// Docs: profile, goals, money, content, vision, jar, letters, kitchen, trips, home, library, and one m-YYYY-MM per month.
const S = {}, KEY = 'planner27', BKEY = 'planner27backup';
let mode = 'wait', flushT = 0, waiting = false;
const isO = v => v && typeof v === 'object' && !Array.isArray(v);
const dm = (a, b) => { const o = { ...(isO(a) ? a : {}) }; for (const k in b) o[k] = isO(b[k]) ? dm(o[k], b[k]) : b[k]; return o; };
const loadS = () => { let o = {}; try { o = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {} for (const k in S) delete S[k]; Object.assign(S, o); };

function put(id, patch) {
  S[id] = dm(S[id], patch); waiting = true;
  saved('busy', 'Saving'); clearTimeout(flushT); flushT = setTimeout(flush, 350); render();
}
function saved(c, t) { const e = document.getElementById('saved'); if (e) { e.className = c; e.textContent = t; } }
function flush() {
  clearTimeout(flushT); if (demo) { waiting = false; saved('', 'Sample planner'); return; } if (!waiting) return;
  try { localStorage.setItem(KEY, JSON.stringify(S)); waiting = false; if (S.profile?.setup) markMine(); if (syncOn()) { if (!syBusy) saved('busy', 'Saved. Syncing soon'); syncSoon(); } else saved('', 'Saved in this browser'); touched(); }
  catch { saved('bad', 'Not saved. This browser is out of space'); }
}
addEventListener('pagehide', flush); addEventListener('visibilitychange', () => document.hidden && flush());
// The planner open in two tabs: take the other tab's version so neither overwrites the other.
addEventListener('storage', e => { if (demo) { if (e.key === KEY && !asked() && ownSaved()) location.reload(); return; } if (e.key === KEY && !waiting) { loadS(); render(); } if (e.key === BKEY) { safe = readSafe(); render(); } });

async function openStore(ready) {
  mode = 'local'; loadS();
  try { const t = '__t'; localStorage.setItem(t, t); localStorage.removeItem(t); } catch { return ready('This browser is blocking saving, perhaps because it is a private window. Anything you type will be lost when you close it.'); }
  ready('');
}
async function replaceAll(data) { if (demo) demoOff(); for (const k in S) delete S[k]; Object.assign(S, data); waiting = true; flush(); if (waiting) throw new Error('full'); }

// Backups. Remembers when the last one was made and whether anything changed since.
const readSafe = () => { try { return JSON.parse(localStorage.getItem(BKEY)) || {}; } catch { return {}; } };
let safe = readSafe();
const setSafe = p => { safe = { ...safe, ...p }; try { localStorage.setItem(BKEY, JSON.stringify(safe)); } catch {} };
const touched = () => { if (S.profile?.setup) setSafe({ since: safe.since || Date.now(), n: (safe.n || 0) + 1 }); };
const DAY = 864e5;
const safeText = () => !safe.at ? 'No backup yet' : (d => d < 1 ? 'Backed up today' : d < 2 ? 'Backed up yesterday' : `Backed up ${Math.floor(d)} days ago`)((new Date().setHours(23, 59, 59, 999) - safe.at) / DAY);
// Remind after the first day of use or 30 changes, then weekly, and only if something changed since the last backup.
const safeDue = () => !demo && !!safe.since && Date.now() > (safe.later || 0) && (safe.at ? Date.now() - safe.at > 7 * DAY : Date.now() - safe.since > DAY || safe.n >= 30);
const safeBar = () => safeDue() ? `<div class="banner safe" role="status"><span><b>${safe.at ? 'Time for a fresh backup' : 'Keep your planner safe'}</b>${syncOn() ? 'Syncing copies deletions too.' : 'Your planner lives only in this browser.'} Save a backup file so you can always get it back.</span><span class="row">${btn('backup', '', ic('save') + 'Back up now')}${btn('safelater', '', 'Tomorrow', 'btn alt')}</span></div>` : '';
async function makeBackup() {
  flush(); const name = `planner-2027-backup-${today()}.json`, text = JSON.stringify({ planner: 1, data: S }), f = new File([text], name, { type: 'application/json' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return true;
}
