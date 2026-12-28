// Draws the illustrated valley once. Colours come from CSS variables per scene, so changing scene only recolours it.
{
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const P = a => a.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ');
  // One mountain: shadow on the left face, light on the right (the sun sits on the right).
  const peak = (x, t, h, b, l, s, snow = 0) => {
    const N = 12, L = [], M = [], R = [], j = h * .045;
    for (let i = 0; i <= N; i++) {
      const f = i / N, y = t + (b - t) * f, w = h * Math.pow(f, 1.06), k = i && i < N ? 1 : 0;
      L.push([x - w + (rnd() - .5) * 2 * j * k, y + (rnd() - .5) * j * k]);
      M.push([x + (i % 2 ? -1 : 1) * j * 1.25 * k + f * h * .1, y]);
      R.push([x + w + (rnd() - .5) * 2 * j * k, y + (rnd() - .5) * j * k]);
    }
    const poly = (p, c) => `<polygon points="${P(p)}" style="fill:var(--${c})" class="v"/>`;
    let o = poly([...L, ...[...M].reverse()], s) + poly([...R, ...[...M].reverse()], l);
    if (snow) {
      const cap = E => {
        const a = E[snow], m = M[snow], q = f => [a[0] + (m[0] - a[0]) * f, a[1] + (m[1] - a[1]) * f], d = (b - t) / N;
        return [...E.slice(0, snow + 1), [q(.2)[0], q(.2)[1] + d * .9], [q(.42)[0], q(.42)[1] - d * .5], [q(.64)[0], q(.64)[1] + d * 1.2], [q(.84)[0], q(.84)[1] - d * .2], ...M.slice(0, snow + 1).reverse()];
      };
      o += poly(cap(L), 'n2') + poly(cap(R), 'n1');
    }
    return o;
  };
  const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="-9" cy="1" rx="19" ry="4" fill="#0b1c30" opacity=".13"/><path d="M-3 0h6v-12h-6z" fill="#6b4d43"/><path class="v" style="fill:var(--t1)" d="M0-78C5-66 9-60 14-54L9-55C13-44 18-38 23-32L15-33C19-22 25-15 30-9Q0-3-30-9C-25-15-19-22-15-33L-23-32C-18-38-13-44-9-55L-14-54C-9-60-5-66 0-78Z"/><path class="v" style="fill:var(--t2)" d="M0-78L2-60-3-46 3-30-2-7Q-20-7-30-9C-25-15-19-22-15-33L-23-32C-18-38-13-44-9-55L-14-54C-9-60-5-66 0-78Z"/></g>`;
  const cloud = (x, y, s, o) => `<g class="cloud"><g transform="translate(${x} ${y}) scale(${s})" opacity="${o}"><path class="v" style="fill:var(--cl)" d="M-92 16C-112 16-112-10-90-10C-88-32-60-38-48-24C-38-54 8-56 18-26C34-40 62-30 62-10C92-14 98 16 74 16Z"/></g></g>`;
  const far = [[60, 330, 210], [250, 270, 230], [470, 310, 220], [690, 250, 220], [1080, 275, 240], [1300, 235, 250], [1530, 290, 240]].map(p => peak(p[0], p[1], p[2], 580, 'f1', 'f2')).join('');
  const mid = [[130, 300, 260, 3], [400, 350, 220, 2], [1240, 262, 290, 3], [1500, 325, 260, 3]].map(p => peak(p[0], p[1], p[2], 590, 'm1', 'm2', p[3])).join('');
  const line = []; for (let x = 10; x < 1600; x += 24 + rnd() * 26) line.push(tree(x, 566 + Math.sin(x / 130) * 9 + rnd() * 5, .34 + rnd() * .22));
  const near = [[70, 668, 1.05], [128, 690, .8], [452, 652, .7], [500, 668, .92], [556, 650, .6], [1050, 660, .85], [1100, 645, .6], [1290, 668, .8], [1440, 690, 1.15], [1500, 668, .9], [1565, 700, 1.3], [-4, 706, 1.4]].map(t => tree(...t)).join('');
  const stars = Array.from({ length: 95 }, () => `<circle cx="${(rnd() * 1600).toFixed()}" cy="${(rnd() * 500 - 180).toFixed()}" r="${(.7 + rnd() * 1.5).toFixed(1)}"/>`).join('');
  const drops = Array.from({ length: 70 }, () => { const x = rnd() * 1650, y = rnd() * 760 - 200; return `<path d="M${x.toFixed()} ${y.toFixed()}l-4 17"/>`; }).join('');
  const flowers = Array.from({ length: 60 }, () => `<circle cx="${(rnd() * 1600).toFixed()}" cy="${(628 + rnd() * 60).toFixed()}" r="${(1.4 + rnd() * 1.6).toFixed(1)}" fill="${['#fff6d8', '#f6b8a6', '#f7d36f'][rnd() * 3 | 0]}" opacity=".85"/>`).join('');
  const flag = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0V-30" stroke="#4b3b56" stroke-width="2.6" stroke-linecap="round"/><path class="live wave" d="M1-30C8-34 14-26 24-30L19-22 24-14C14-11 8-18 1-14Z" fill="${c}"/></g>`;
  const small = matchMedia('(max-width:620px)').matches;
  document.getElementById('scene').innerHTML = `<svg viewBox="0 ${small ? -190 : 0} 1600 ${small ? 890 : 700}" preserveAspectRatio="xMidYMax slice">
<defs><linearGradient id="sky" x2="0" y2="1"><stop style="stop-color:var(--s1)"/><stop offset=".55" style="stop-color:var(--s2)"/><stop offset="1" style="stop-color:var(--s3)"/></linearGradient>
<radialGradient id="halo"><stop style="stop-color:var(--sun)" stop-opacity=".85"/><stop offset="1" style="stop-color:var(--sun)" stop-opacity="0"/></radialGradient>
<linearGradient id="end" x2="0" y2="1"><stop style="stop-color:var(--bg)" stop-opacity="0"/><stop offset="1" style="stop-color:var(--bg)"/></linearGradient>
<linearGradient id="lake" x2="0" y2="1"><stop style="stop-color:var(--w2)"/><stop offset="1" style="stop-color:var(--w1)"/></linearGradient>
<linearGradient id="haze" x2="0" y2="1"><stop style="stop-color:var(--s3)" stop-opacity="0"/><stop offset="1" style="stop-color:var(--s3)" stop-opacity=".62"/></linearGradient>
<linearGradient id="aur" x2="1"><stop stop-color="#5ff0c0" stop-opacity="0"/><stop offset=".4" stop-color="#5ff0c0"/><stop offset=".75" stop-color="#7fa8ff"/><stop offset="1" stop-color="#b98bff" stop-opacity="0"/></linearGradient></defs>
<rect y="-300" width="1600" height="880" fill="url(#sky)"/>
<g class="va" fill="url(#aur)"><path d="M150 150C420 20 640 190 900 80S1330 60 1560-20L1540 110C1300 170 1130 130 920 190S450 170 170 290Z" opacity=".5"/><path d="M380 60C650-60 900 110 1300-40L1290 50C950 150 700 40 400 170Z" opacity=".45"/></g>
<g class="vs" fill="#fff">${stars}</g>
<g class="sunp"><circle cx="1130" cy="120" r="170" fill="url(#halo)"/><circle cx="1130" cy="120" r="46" class="v" style="fill:var(--sun)"/><g class="vmoon" fill="#d9d6bd"><circle cx="1115" cy="108" r="9"/><circle cx="1143" cy="130" r="13"/><circle cx="1146" cy="99" r="5"/></g></g>
<g>${cloud(610, 105, .85, .85)}${cloud(1330, 175, 1.15, .8)}${cloud(320, 215, .8, .6)}${cloud(1480, 70, .7, .7)}${cloud(1010, 215, .6, .75)}</g>
${far}<rect y="380" width="1600" height="210" fill="url(#haze)"/>${mid}
${peak(880, 112, 350, 600, 'p1', 'p2', 4)}${peak(640, 395, 170, 600, 'm1', 'm2')}
<rect y="450" width="1600" height="150" fill="url(#haze)" opacity=".7"/>
<path class="v" style="fill:var(--h1)" d="M0 560C220 520 420 572 640 556S1080 530 1290 556 1520 540 1600 548V720H0Z"/>${line.join('')}
<path d="M600 604C700 582 960 584 1040 602S1000 640 830 640 520 628 600 604Z" fill="url(#lake)"/><path d="M690 606h90M830 618h120M700 626h70" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
<path class="v" style="fill:var(--h2)" d="M0 610C190 580 420 606 600 632S1010 650 1190 616 1480 592 1600 610V720H0Z"/>
<path id="trail" d="M716 612C750 585 880 592 960 560S1000 505 900 482 770 440 800 400 935 372 930 336 838 300 846 268 912 240 902 208 872 160 880 118" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="1 11" stroke-linecap="round" opacity=".95"/>
<g id="flags">${flag(975, 541, '#f2c14e', .8)}${flag(800, 400, '#6fc3a4', .75)}${flag(846, 268, '#7fb0ee', .7)}</g>${flag(880, 118, '#e8553a', 1.35)}
<g transform="translate(1175 640)"><ellipse cx="0" cy="3" rx="78" ry="7" fill="#0b1c30" opacity=".15"/><path d="M-52 0V-42L0-80 52-42V0Z" fill="#a5674a"/><path d="M-52-42L0-80V0H-52Z" fill="#8a523d"/><path d="M-50-12H50M-51-24H51M-50-36H50" stroke="#6d3e30" stroke-width="1.6" opacity=".6"/><path d="M-68-32L0-86 68-32 60-24 0-70-60-24Z" class="v" style="fill:var(--n1)"/><path d="M28-60V-88H42V-48Z" fill="#765061"/><path d="M-10 0V-32H12V0Z" fill="#5c3529"/><rect x="-40" y="-32" width="20" height="18" rx="2" class="v" style="fill:var(--win)"/><rect x="24" y="-32" width="18" height="18" rx="2" class="v" style="fill:var(--win)"/><path d="M-30-32v18M33-32v18M-40-23h20M24-23h18" stroke="#6d3e30" stroke-width="1.8"/><g fill="#fff" opacity=".8"><circle class="live smoke" cx="36" cy="-96" r="7"/><circle class="live smoke" cx="36" cy="-96" r="9"/><circle class="live smoke" cx="36" cy="-96" r="6"/></g></g>
<g transform="translate(652 640)"><path d="M-36 0L0-46 40 0Z" fill="#e2765a"/><path d="M-36 0L0-46 6 0Z" fill="#c25a44"/><path d="M0-46L18 0H-2Z" class="v" style="fill:var(--win)"/></g>
<path class="v" style="fill:var(--h3)" d="M0 662C260 628 520 672 780 676S1310 640 1600 664V760H0Z"/>${flowers}${near}
<g id="climber"><g class="live bob"><g transform="scale(1.15)"><path d="M13-20L20 2" stroke="#5b4636" stroke-width="2.2" stroke-linecap="round"/><path d="M-5-14L-7-1M4-14L6-1" stroke="#2b3357" stroke-width="5.5" stroke-linecap="round"/><path d="M-10 0h7M4 0h7" stroke="#6d3e30" stroke-width="4.4" stroke-linecap="round"/><rect x="-16" y="-37" width="12" height="21" rx="5" fill="#f2c14e"/><rect x="-17" y="-41" width="13" height="6" rx="3" fill="#7fb0ee"/><path d="M-9-36Q0-41 9-36L10-13Q0-9-9-13Z" fill="#e8553a"/><path d="M5-32L14-21" stroke="#c9432b" stroke-width="5" stroke-linecap="round"/><circle cx="14" cy="-20" r="2.8" fill="#e9b48f"/><circle cx="1" cy="-46" r="9.5" fill="#e9b48f"/><path d="M-9-48C-10-62 12-62 11-48Q1-52-9-48Z" fill="#2f6f73"/><rect x="-10" y="-50.5" width="22" height="4.6" rx="2.3" fill="#fff3df"/><circle cx="1" cy="-60" r="3.4" fill="#fff3df"/><circle cx="5" cy="-44" r="1.3" fill="#2b2233"/><circle cx="9" cy="-44" r="1.2" fill="#2b2233"/><path class="live wave" d="M-7-37H9V-32H-4L-19-26-17-33Z" fill="#fff3df"/></g></g></g>
<g class="rain" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"><g class="live">${drops}</g></g>
<rect y="520" width="1600" height="181" fill="url(#end)"/></svg>`;
}
function climb(p) {
  const t = document.getElementById('trail'), q = t.getPointAtLength(t.getTotalLength() * Math.max(0, Math.min(1, p)));
  document.getElementById('climber').style.transform = `translate(${q.x}px,${q.y}px)`;
}
