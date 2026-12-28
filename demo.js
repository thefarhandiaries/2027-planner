// The sample planner new visitors see first. It lives in memory only: nothing in it is ever saved.
// It is built around today's date, so it always looks like someone is using it right now.
let demo = false;
const asked = () => new URLSearchParams(location.search).has('sample');
// Selling: with a shop address on the page, new visitors get only the sample. Anyone who already has a planner on this
// device, or who has signed in here before, keeps the full one.
const BUY = document.querySelector('meta[name=buy]')?.content || '', PRICE = '€6', OKEY = 'planner27mine';
const markMine = () => { try { localStorage.setItem(OKEY, '1'); } catch {} };
const locked = () => { try { return !!BUY && !sy && !localStorage.getItem(OKEY) && !ownSaved(); } catch { return !!BUY; } };
const buyBtn = (c = 'btn') => `<a class="${c}" href="${esc(BUY)}" target="_blank" rel="noopener">Get the planner, ${PRICE}</a>`;
const ownBtn = (t = 'Make my own planner', c = 'btn') => locked() ? buyBtn(c) : btn('own', '', ownSaved() ? 'Back to my planner' : t, c);
const ownSaved = () => { try { return !!JSON.parse(localStorage.getItem(KEY))?.profile?.setup; } catch { return false; } };

function sampleData() {
  const r = seeded(2027), T = today(), Y = '2027', o = {}, id = () => 'x' + r().toString(36).slice(2, 9), md = k => (o['m-' + k.slice(0, 7)] ||= {}), day = k => { const m = md(k); m.days ||= {}; return m.days[k.slice(8)] ||= {}; }, pick = a => a[r() * a.length | 0], ticked = (l, n) => l.map((t, i) => ({ id: id(), t, done: i < n }));
  const habits = [['Make my bed', 'home', 2], ['Study 25 minutes', 'book', 4], ['Vitamins', 'leaf', 3], ['Ten minutes of piano', 'music', 1], ['Phone away by 22:30', 'moon', 0]].map(([t, i, c]) => ({ id: id(), t, i, c }));
  o.profile = { setup: true, name: 'Maya', word: 'Steady', why: 'Small steps, every day, even on the grey ones. I would rather be steady than perfect.', cur: 'USD', theme: 'alpine', scene: 'auto', habits, look: { wall: 'valley', glass: 'liquid', face: 'buddy', font: 'classic', nums: 'dot' }, study: { room: 'blossom', timer: 'digits', pet: 'cat', light: 'auto', track: 'lofi', amb: { rain: true } }, timings: [{ id: id(), t: 'Spanish', w: 40, b: 8 }] };

  // Two months of ordinary days up to today, then moods across the year so Year in dots shows what it becomes.
  const JR = ['Slow start, good finish. The walk before breakfast really does change the whole day.', 'Said no to one thing today and felt lighter straight away.', 'Cooked the lemon pasta again. Called Mum while it simmered.', 'Tired, but I kept the small promises. That counts.', 'Finished the chapter I was avoiding. It was not that bad.'];
  const TD = ['Reply to Leo about Saturday', 'Book the dentist', 'Finish slide deck', 'Pick up the parcel', 'Change the bed sheets', 'Pay the phone bill', 'Send photos to Nana', 'Plan next week'];
  for (let i = -62; i <= 0; i++) {
    const k = add(T, i), d = day(k), wk = [0, 6].includes(dt(k).getDay());
    d.habits = {}; habits.forEach((h, n) => { if (i > -24 && n === 0 || r() < (i ? .78 - n * .07 : .5)) d.habits[h.id] = true; });
    d.mood = pick([1, 2, 2, 2, 3, 3, 4]); d.water = i ? 4 + r() * 6 | 0 : 5; d.steps = i ? 3800 + r() * 8200 | 0 : 6240; d.sleep = Math.round((6 + r() * 2.8) * 2) / 2; d.pages = r() < .8 ? 5 + r() * 30 | 0 : 0; d.seeds = r() < .7 ? 1 + r() * 3 | 0 : 0; d.focus = d.seeds * 25;
    if (r() < .5) d.journal = pick(JR); if (i % 3 === 0 && i) d.sports = [{ id: id(), t: pick(['Walk', 'Yoga', 'Run', 'Gym', 'Swim']), m: pick([30, 45, 60]) }];
    if (i && i > -30) { const n = 2 + r() * 3 | 0; d.todos = many(n, j => ({ id: id(), t: TD[(j * 3 - i) % TD.length], done: i < -1 || r() < .8 })); }
    if (!wk && i > -14) d.study = [{ id: id(), t: pick(['Spanish verbs', 'Design course', 'Exam notes', 'Reading for class']), m: pick([25, 25, 50, 40]) }];
  }
  const t = day(T); Object.assign(t, { mood: 2, why: 'Slept well and the sun came out.', seeds: 3, focus: 75, pages: 18, journal: 'A quiet, good day. Coffee with Leo, two focus sessions done before lunch, and the kitchen smells of bread.', sports: [{ id: id(), t: 'Yoga', m: 30 }], meals: { Breakfast: 'Yoghurt, berries and honey', Lunch: 'Tomato soup and toast', Dinner: 'Lemon pasta', Snack: 'Apple and almonds' }, study: [{ id: id(), t: 'Spanish verbs', m: 25 }, { id: id(), t: 'Design course', m: 50 }] });
  t.todos = ticked(['Send the invoice to Ana', 'Water the plants', 'Book train tickets for Lisbon', 'Buy a birthday card for Dad', 'Twenty minutes of Spanish'], 2);
  for (let i = 0; i < 365; i++) { const k = add(Y + '-01-01', i); if (k > add(T, 7) && r() < .94) { const s = Math.sin(i / 24) + r() * 2.4 - 1.2, d = day(k); d.mood = s > 1.2 ? 1 : s > .1 ? 2 : s > -.9 ? 3 : s > -1.7 ? 4 : 5; d.habits = {}; habits.forEach(h => { if (r() < .72) d.habits[h.id] = true; }); } }

  const plan = (n, tt, h, l, c) => { const k = add(T, n), m = md(k); (m.plans ||= []).push({ id: id(), t: tt, d: k, h, l, c }); };
  [['Morning walk', '07:30', 30, 2], ['Deep work', '09:00', 120, 3], ['Coffee with Leo', '11:30', 60, 1], ['Team call', '14:00', 60, 4], ['Yoga class', '18:00', 60, 5], ['Read by the window', '21:00', 30, 0]].forEach(p => plan(0, ...p));
  for (let i = -24; i <= 45; i++) if (i) { const w = dt(add(T, i)).getDay(); if (w === 1) plan(i, 'Plan the week', '09:00', 30, 3); if (w === 2 || w === 4) plan(i, 'Yoga class', '18:00', 60, 5); if (w === 3) plan(i, 'Spanish lesson', '19:00', 60, 1); if (w === 6 && r() < .7) plan(i, pick(['Farmers market', 'Long hike', 'Brunch with friends']), '10:30', 90, 2); if (w === 0 && r() < .6) plan(i, 'Call home', '17:00', 30, 0); }
  plan(1, 'Dentist', '10:00', 60, 0); plan(3, 'Dinner with the family', '19:00', 120, 5); plan(6, 'Concert', '20:00', 150, 4); plan(9, 'Haircut', '16:30', 60, 1); plan(16, 'Pottery workshop', '11:00', 120, 0);

  o.goals = { list: [
    { id: id(), t: 'Read more books', now: 15, target: 24, unit: 'books', by: 1, why: 'Because I sleep better after a chapter than after a screen.', steps: ticked(['Join the library', 'Keep a book in my bag', 'Start a book club with Leo'], 2) },
    { id: id(), t: 'Save for Lisbon', now: 1840, target: 2500, unit: 'saved', by: 50, why: 'Because I have talked about it for four years.', steps: ticked(['Open a travel pot', 'Set a monthly transfer', 'Book the flights'], 2) },
    { id: id(), t: 'Run 10 km', now: 7, target: 10, unit: 'km', by: .5, why: 'Because I want to feel strong.', steps: ticked(['Buy proper shoes', 'Run 5 km without stopping', 'Sign up for a race'], 2) } ] };

  const B = [['Food', 420], ['Home', 950], ['Getting around', 120], ['Fun', 180]].map(([tt, n]) => ({ id: id(), t: tt, n }));
  o.money = { jar: { name: 'Lisbon in spring', now: 1840, goal: 2500 }, budgets: B };
  for (const [a, last] of [[0, +T.slice(8)], [-1, 28]]) {
    const m = addM(T.slice(0, 7), a), c = (n, tt, amt, k, b) => ({ id: id(), t: tt, n: amt, k, b: b == null ? '' : B[b].id, d: m + '-' + p2(Math.min(n, last)) });
    md(m + '-01').cash = [c(1, 'Salary', 3200, 'in'), c(1, 'Rent', 850, 'out', 1), c(2, 'Groceries', 86.4, 'out', 0), c(4, 'Train pass', 64, 'out', 2), c(6, 'Cinema', 24, 'out', 3), c(8, 'Logo for Ana', 380, 'in'), c(9, 'Groceries', 72.15, 'out', 0), c(12, 'Electricity', 58, 'out', 1), c(14, 'Dinner out', 46, 'out', 3), c(17, 'Groceries', 91.3, 'out', 0), c(20, 'Plants and pots', 32, 'out'), c(23, 'Lisbon jar', 200, 'out')];
    const ns = md(m + '-01').nospend = {}; for (const d of [3, 5, 7, 10, 11, 13, 15, 18, 19, 22, 25, 26]) if (d <= last) ns[p2(d)] = true;
    md(m + '-01').review = { wins: 'Kept my morning walk going, even in the rain. Finished two books and said yes to the pottery class.', hard: 'The week of deadlines. I skipped sleep and felt it.', drop: 'Checking email in bed.', a0: 4, a1: 5, a2: 3, a3: 4, a4: 4, a5: 3, c0: true, c1: true, c2: true, c4: true, f1: 'Book the Lisbon flights', f2: 'Run 8 km without stopping', f3: 'One phone-free evening a week' };
  }
  o.content = { list: [['Five tiny habits that stuck', 'idea', 'Instagram', '', 'Open with the walk in the rain'], ['My 2027 desk tour', 'idea', 'YouTube', '', 'Show the lamp, the mug, the mess'], ['How I plan a calm week', 'make', 'TikTok', 5, 'Sunday reset, 40 seconds, no talking'], ['Lemon pasta in 15 minutes', 'ready', 'Instagram', 2, 'Caption: the recipe I make when I am tired'], ['What I read this month', 'out', 'Blog', -4, 'Four books, one favourite'], ['A morning by the lake', 'out', 'Instagram', -11, '']].map(([tt, s, p, d, n]) => ({ id: id(), t: tt, s, p, d: d === '' ? '' : add(T, d), n })) };

  const art = b => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">${b}</svg>`);
  const sea = art('<rect width="400" height="300" fill="#f7c9a9"/><circle cx="280" cy="120" r="42" fill="#fff1cf"/><path d="M0 160h400v140H0Z" fill="#3f8f9f"/><path d="M220 178h120M240 196h80M206 214h100" stroke="#ffe9c4" stroke-width="6" stroke-linecap="round" opacity=".7"/><path d="M110 176h70l-14 26h-42Z" fill="#fff"/><path d="M142 170V78l56 92ZM136 170V98l-38 72Z" fill="#fff6e4"/><path d="M0 244q110-30 200 0t200-8v64H0Z" fill="#f0dcae"/>');
  const town = art('<rect width="400" height="300" fill="#a9d7ef"/><circle cx="70" cy="62" r="26" fill="#ffe28f"/>' + [['#f2a48c', 10, 120], ['#f6d58a', 88, 90], ['#fbf3e2', 164, 134], ['#8fc4b0', 240, 80], ['#e88b78', 318, 112]].map(([c, x, y]) => `<path d="M${x} 300V${y}l36-34 36 34v210Z" fill="${c}"/><path d="M${x - 5} ${y}l41-39 41 39Z" fill="#b8553d"/>` + [0, 1, 2].map(q => `<rect x="${x + 14}" y="${y + 22 + q * 52}" width="16" height="28" rx="8" fill="#38607a"/><rect x="${x + 42}" y="${y + 22 + q * 52}" width="16" height="28" rx="8" fill="#38607a"/>`).join('')).join(''));
  const hill = art('<rect width="400" height="300" fill="#cbb9ec"/><circle cx="110" cy="92" r="34" fill="#fff1cf"/><path d="M0 230 110 110 190 200 280 80 400 220V300H0Z" fill="#6d66b0"/><path d="M280 80 318 126 292 142 272 126 250 142 246 126Z" fill="#fff"/><path d="M0 240Q200 190 400 244V300H0Z" fill="#4f8a72"/>');
  const nook = art('<rect width="400" height="300" fill="#f3e2d0"/><rect x="40" y="30" width="130" height="150" rx="8" fill="#9fd0e8"/><path d="M105 30v150M40 105h130" stroke="#fff" stroke-width="8"/><path d="M210 280q-10-130 70-130t70 130Z" fill="#d8745a"/><rect x="196" y="206" width="170" height="60" rx="26" fill="#e98f73"/><path d="M60 280l8-56h44l8 56Z" fill="#c98b5b"/><path d="M90 226q-50-20-40-70 40 10 40 70ZM90 226q50-26 36-80-40 20-36 80Z" fill="#5f9a6d"/>');
  o.vision = { items: [['photo', 5, 7, 27, -4, sea, 'Lisbon in spring'], ['photo', 64, 6, 27, 4, town, 'Colourful streets'], ['photo', 8, 55, 25, 3, hill, 'The view from the hill'], ['photo', 68, 54, 25, -3, nook, 'My own reading corner'], ['text', 37, 40, 26, 0, 0, 'Steady'], ['note', 39, 9, 18, 3, 0, 'More mornings outside, fewer screens', 1], ['note', 41, 64, 18, -4, 0, 'I finish what I start', 2], ['stick', 33, 30, 8, -10, 0, '', 5, 'heart'], ['stick', 60, 41, 8, 12, 0, '', 1, 'sun'], ['stick', 60, 78, 7, -6, 0, '', 3, 'plane']].map(([k, x, y, w, rr, src, tt, c, i]) => ({ id: id(), k, x, y, w, r: rr, t: tt, c: c || 0, ...(src ? { src } : {}), ...(i ? { i } : {}) })) };
  o.jar = { notes: ['The smell of bread in the kitchen', 'Leo made me laugh until I cried', 'Ten quiet minutes with my book', 'Dad called just to say hello', 'Sun on the balcony at lunch', 'A stranger held the door in the rain', 'My knees did not hurt on the run', 'New sheets', 'Nana remembered my exam', 'Finding the perfect mug', 'An honest talk with Ana', 'The first strawberries'].map((tt, i) => ({ id: id(), t: tt, d: add(T, -i * 3) })) };
  o.letters = { list: [{ id: id(), t: 'Dear me, I hope you went to Lisbon. I hope you ate the custard tart by the river.', on: add(T, 90) }, { id: id(), t: 'Dear me, you were so worried about that exam. Look at you now.', on: T }, { id: id(), t: 'Dear me, keep the morning walks. They are the glue.', on: add(T, -20), open: true }] };
  o.kitchen = { list: ticked(['Lemons', 'Pasta', 'Parmesan', 'Spinach', 'Oat milk', 'Dark chocolate', 'Eggs'], 3) };
  o.trips = { list: [{ id: id(), t: 'Lisbon in spring', d: add(T, 47), c: 0, pack: ticked(['Passport', 'Book the flat', 'Comfy shoes', 'Sunscreen', 'Film for the camera'], 2) }, { id: id(), t: 'Cabin weekend', d: add(T, 12), c: 1, pack: ticked(['Wool socks', 'Board games', 'Marshmallows'], 1) }, { id: id(), t: "Sara's wedding", d: add(T, 82), c: 2, pack: ticked(['Dress', 'Gift', 'Speech'], 1) }] };
  const bd = n => '19' + (62 + (n * 7) % 37) + add(T, n).slice(4).replace('-02-29', '-02-28');
  o.home = { bdays: [['Dad', 8], ['Leo', 21], ['Nana', 54], ['Sara', 130]].map(([tt, n]) => ({ id: id(), t: tt, d: bd(n) })), chores: ['Vacuum', 'Laundry', 'Bathroom', 'Take out bins', 'Dust shelves', 'Fridge clean'].map(tt => ({ id: id(), t: tt })), plants: [['Fernanda', 5, 2, 0], ['Spike', 14, 4, 1], ['Rosie', 4, 4, 2]].map(([tt, n, ago, c]) => ({ id: id(), t: tt, n, last: add(T, -ago), c })) };
  o.library = { goal: 24, books: [['Pride and Prejudice', 432, 'read', 5], ['The Secret Garden', 331, 'read', 5], ['Jane Eyre', 532, 'read', 4], ['Little Women', 449, 'reading', 0, 212], ['Around the World in Eighty Days', 252, 'read', 4], ['Persuasion', 249, 'read', 5], ['Treasure Island', 292, 'read', 3], ['Middlemarch', 880, 'want'], ['The Wind in the Willows', 259, 'read', 5], ['Emma', 474, 'want'], ['Dracula', 418, 'read', 4], ['A Room with a View', 200, 'want']].map(([tt, n, s, rr, at]) => ({ id: id(), t: tt, n, s, r: rr || 0, at: at ?? (s === 'read' ? n : 0) })) };
  return o;
}

let shown = '';
const stamp = () => JSON.stringify([prof().look, prof().study, S.wall?.src?.length]);
function demoOn() { for (const k in S) delete S[k]; Object.assign(S, sampleData()); demo = true; waiting = false; Object.assign(ui.study, { id: 'p25', w: 25, b: 5, kind: 'work', left: 1500, end: 0, round: 0, t: '' }); document.body.classList.add('demo'); shown = stamp(); }
// Leaves the sample behind. A style or study room the visitor picked while looking around comes with them.
function demoOff() {
  const look = stamp() !== shown ? { look: prof().look, study: prof().study } : null, w = S.wall;
  for (const k in S) delete S[k]; demo = false; waiting = false; document.body.classList.remove('demo');
  Object.assign(ui, { day: today(), month: today().slice(0, 7), sel: null, plan: null, book: null, flip: null, slip: null, won: '', timer: { len: 25, left: 1500, end: 0 } }); Object.assign(ui.study, { id: 'p25', w: 25, b: 5, kind: 'work', left: 1500, end: 0, round: 0, t: '', listen: false }); sKeep(); sMusic(); undo = null;
  if (asked()) history.replaceState(null, '', location.pathname + location.hash);
  if (look) { S.profile = look; if (w && look.look?.wall === 'photo') S.wall = w; }
}
const demoBar = () => demo ? `<span><b>This is a sample planner</b>${locked() ? btn('have', '', 'Already bought it?', 'plain') : '<small>Look around and try anything. Nothing here is saved.</small>'}</span>${ownBtn()}` : '';
Object.assign(MA, {
  have() { if (ui.study.zen) zen(false); open(`<div class="col"><h2>Open your planner</h2><p>Just bought it? Create your account with the key from your Gumroad receipt.</p><div>${btn('signup', '', 'Create my account')}</div><p>Already have an account?</p><div>${btn('signin', '', 'Sign in', 'btn alt')}</div><p>Have a backup file from this planner?</p><div class="row wrap"><label class="btn alt" style="cursor:pointer">Open my backup<input id="restore" class="filein" type="file" accept=".json,application/json"></label></div><p class="mute">Don't have the planner yet? <a href="${esc(BUY)}" target="_blank" rel="noopener">Get it for ${PRICE}</a></p>${closeB()}</div>`); },
  own() { if (locked()) return A.have(); if (ownSaved()) location.href = location.pathname; else { if (ui.study.zen) zen(false); welcome(); } }, sample() { flush(); location.href = location.pathname + '?sample'; } });
