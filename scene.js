// Draws the illustrated bay once: a small sailing boat crosses to the lighthouse as goals move. Colours come from CSS
// variables per scene, so changing scene only recolours it.
{
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const many_ = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const cloud = (x, y, s, o) => `<g class="cloud"><g transform="translate(${x} ${y}) scale(${s})" opacity="${o}"><path class="v" style="fill:var(--cl)" d="M-120 14Q-122-6-96-8-88-34-58-26-40-58-4-44 26-62 46-32 78-38 84-12 114-12 112 14Z"/></g></g>`;
  const stars = many_(95, () => `<circle cx="${(rnd() * 1600).toFixed()}" cy="${(rnd() * 500 - 180).toFixed()}" r="${(.7 + rnd() * 1.5).toFixed(1)}"/>`);
  const drops = many_(70, () => { const x = rnd() * 1650, y = rnd() * 760 - 200; return `<path d="M${x.toFixed()} ${y.toFixed()}l-4 17"/>`; });
  // Long, low headlands on the horizon.
  const land = (x, w, h, c) => `<path class="v" style="fill:var(--${c})" d="M${x} 352Q${x + w * .16} ${352 - h * .7} ${x + w * .3} ${352 - h * .62}T${x + w * .56} ${352 - h}T${x + w * .8} ${352 - h * .45}T${x + w} 352Z"/>`;
  // Little strokes of light on the water, wider the closer they are.
  const glint = many_(64, () => { const f = rnd(), y = 366 + f * f * 250, w = 12 + f * 70, x = rnd() * 1600; return `<path d="M${x.toFixed()} ${y.toFixed()}q${(w / 4).toFixed()}-${(2 + f * 4).toFixed(1)} ${(w / 2).toFixed()} 0t${(w / 2).toFixed()} 0" stroke-width="${(1.2 + f * 2.2).toFixed(1)}" opacity="${(.22 + rnd() * .4).toFixed(2)}"/>`; });
  const path = many_(17, i => { const y = 364 + i * 13, w = 26 + rnd() * 34 + i * 6; return `<rect x="${(1190 - w / 2 + (rnd() - .5) * 26).toFixed()}" y="${y}" width="${w.toFixed()}" height="${3 + i * .22}" rx="3" opacity="${(.75 - i * .035).toFixed(2)}"/>`; });
  const swell = (y, a, c, o = 1) => `<path class="v" style="fill:var(--${c})" opacity="${o}" d="M0 ${y}${many_(8, i => `Q${i * 200 + 50} ${y - a} ${i * 200 + 100} ${y}T${i * 200 + 200} ${y}`)}V760H0Z"/>`;
  const buoy = (x, y, c, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="3" rx="22" ry="5" fill="#0b1c30" opacity=".16"/><g class="live bob"><path d="M-13 0-7-24H7L13 0Z" fill="${c}"/><path d="M-10.500-10H10.500L9-17H-9Z" fill="#fff" opacity=".85"/><path d="M0-24v-11" stroke="#3b4358" stroke-width="3" stroke-linecap="round"/><circle cx="0" cy="-37" r="4" fill="#fff3c4"/></g></g>`;
  const sail = (x, y, s, o) => `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}"><path d="M-22 0H24L16 9H-14Z" class="v" style="fill:var(--o3)"/><path d="M0-4V-46L-20-4Z" fill="#fff" opacity=".95"/><path d="M4-4V-38L22-4Z" fill="#fff" opacity=".75"/></g>`;
  const gull = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-22-4Q-10-14 0 0 10-14 22-4" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/>`;
  const grass = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke-width="5" stroke-linecap="round"><path class="vg" d="M0 0Q-6-26-22-38M0 0Q-2-34-6-52M0 0Q6-30 16-46M0 0Q12-20 30-28"/></g>`;
  const small = matchMedia('(max-width:620px)').matches;
  // The lighthouse stands on its own rock. Its light comes on at night, and when every goal is done.
  const house = `<g transform="translate(905 372)"><ellipse cx="0" cy="18" rx="168" ry="13" fill="#fff" opacity=".4"/><path class="v" style="fill:var(--r2)" d="M-150 16Q-138-16-104-18-92-44-58-40-40-62 0-58 44-62 62-38 98-42 110-14 142-10 152 16Z"/><path class="v" style="fill:var(--r1)" d="M-104-18Q-92-44-58-40-40-62 0-58 44-62 62-38 30-46 8-40-22-44-40-28-70-32-84-16-94-20-104-18ZM62-38Q98-42 110-14 90-24 76-22 72-34 62-38Z"/>
<g transform="translate(78 -34)"><path d="M-24 0V-26H24V0Z" fill="#fbf1de"/><path d="M-31-24L0-46 31-24Z" fill="#d9694f"/><rect x="-6" y="-17" width="12" height="17" rx="2" fill="#2f6f73"/><rect x="10" y="-19" width="8" height="8" rx="1.500" class="v" style="fill:var(--win)"/></g>
<path d="M-27-52L-17-212H17L27-52Q0-44-27-52Z" fill="#fdf6e8"/><path d="M-24.500-92-22-132H22L24.500-92ZM-19.500-172-17-212H17L19.500-172Z" fill="#2f7f80"/><path d="M6-212H17L27-52Q18-48 8-47Z" fill="#0b1c30" opacity=".12"/><path d="M-8-50V-68Q0-80 8-68V-50Z" fill="#7b4a3a"/><circle cx="0" cy="-112" r="5" fill="#fdf6e8"/><circle cx="0" cy="-152" r="5" fill="#2f7f80"/>
<path d="M-25-212H25V-220H-25Z" fill="#3b4358"/><path d="M-25-220V-232M-13-220V-232M13-220V-232M25-220V-232M-25-232H25" stroke="#3b4358" stroke-width="2.500"/><rect x="-12" y="-246" width="24" height="26" class="v" style="fill:var(--lamp)"/><path d="M-12-246V-220M0-246V-220M12-246V-220" stroke="#3b4358" stroke-width="2"/><path d="M-19-244Q0-274 19-244Z" fill="#d9694f"/><circle cx="0" cy="-262" r="4" fill="#3b4358"/>
<g class="beam"><circle cx="0" cy="-233" r="120" fill="url(#glowl)"/><path d="M0-233L-780-330V-160Z" fill="url(#bl)"/><path d="M0-233L780-318V-172Z" fill="url(#br)"/></g></g>`;
  document.getElementById('scene').innerHTML = `<svg viewBox="0 ${small ? -190 : 0} 1600 ${small ? 890 : 700}" preserveAspectRatio="xMidYMax slice">
<defs><linearGradient id="sky" x2="0" y2="1"><stop style="stop-color:var(--s1)"/><stop offset=".45" style="stop-color:var(--s2)"/><stop offset=".78" style="stop-color:var(--s3)"/></linearGradient>
<radialGradient id="halo"><stop style="stop-color:var(--sun)" stop-opacity=".85"/><stop offset="1" style="stop-color:var(--sun)" stop-opacity="0"/></radialGradient>
<radialGradient id="glowl"><stop stop-color="#fff0b8" stop-opacity=".95"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient>
<linearGradient id="bl" x1="1" x2="0"><stop stop-color="#fff0b8" stop-opacity=".75"/><stop offset="1" stop-color="#fff0b8" stop-opacity="0"/></linearGradient><linearGradient id="br"><stop stop-color="#fff0b8" stop-opacity=".75"/><stop offset="1" stop-color="#fff0b8" stop-opacity="0"/></linearGradient>
<linearGradient id="sea" x2="0" y2="1"><stop style="stop-color:var(--o1)"/><stop offset=".6" style="stop-color:var(--o2)"/><stop offset="1" style="stop-color:var(--o3)"/></linearGradient>
<linearGradient id="end" x2="0" y2="1"><stop style="stop-color:var(--bg)" stop-opacity="0"/><stop offset="1" style="stop-color:var(--bg)"/></linearGradient></defs>
<rect y="-300" width="1600" height="700" fill="url(#sky)"/><g class="vs" fill="#fff">${stars}</g>
<g class="sunp"><circle cx="1190" cy="130" r="170" fill="url(#halo)"/><circle cx="1190" cy="130" r="44" class="v" style="fill:var(--sun)"/><g class="vmoon" fill="#d9d6bd"><circle cx="1176" cy="118" r="8"/><circle cx="1202" cy="140" r="12"/><circle cx="1204" cy="110" r="5"/></g></g>
<g>${cloud(600, 118, .8, .85)}${cloud(1390, 190, 1.05, .8)}${cloud(300, 226, .85, .65)}${cloud(1500, 80, .6, .7)}${cloud(1060, 236, .5, .7)}</g>
<g class="live gulls">${gull(700, 236, .62)}${gull(748, 262, .46)}${gull(1110, 176, .5)}</g>
${land(-80, 620, 92, 'f1')}${land(1080, 640, 104, 'f1')}${land(-160, 460, 62, 'm1')}${land(1290, 460, 70, 'm1')}
<rect y="350" width="1600" height="410" fill="url(#sea)"/><g class="sunw v" style="fill:var(--sun)">${path}</g>
<g fill="none" stroke="#fff" stroke-linecap="round">${glint}</g>
${sail(420, 372, .5, .9)}${sail(1330, 384, .7, .9)}${house}
<path id="trail" d="M640 598C760 596 930 604 1010 570S1010 512 890 508 690 496 690 462 800 432 880 430 960 416 930 398" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="1 12" stroke-linecap="round" opacity=".95"/>
<g id="flags">${buoy(1040, 552, '#f2a93b', 1)}${buoy(716, 494, '#d9694f', .8)}${buoy(842, 438, '#8a6fc0', .62)}</g>
${swell(618, 9, 'o2', .55)}${swell(642, 11, 'o3', .55)}
<g transform="translate(470 640)"><path d="M-240-6H92V8H-240Z" fill="#a87550"/><path d="M-240-6H92V-1H-240Z" fill="#c4906a"/><path d="M-200 8V60M-120 8V60M-40 8V60M40 8V60M82-26V60" stroke="#7d5439" stroke-width="11" stroke-linecap="round"/><path d="M-40-6V-34H-4V-6Z" fill="#d9694f"/><path d="M-40-34H-4V-28H-40Z" fill="#b9513a"/><path d="M82-26V-58" stroke="#3b4358" stroke-width="4"/><rect x="74" y="-76" width="16" height="20" rx="4" class="v" style="fill:var(--win)"/><path d="M71-76H93L82-86Z" fill="#3b4358"/></g>
<path class="v" style="fill:var(--b1)" d="M-10 626C120 596 220 640 330 668S420 720 440 760H-10Z"/><path class="v" style="fill:var(--b1)" d="M1610 612C1500 596 1400 640 1300 672S1200 720 1180 760H1610Z"/>${grass(60, 622, 1.1)}${grass(150, 628, .8)}${grass(1500, 616, 1)}${grass(1570, 620, 1.25)}
<g transform="translate(1440 640)"><ellipse cx="0" cy="4" rx="62" ry="6" fill="#0b1c30" opacity=".13"/><path d="M0 0L-8-86" stroke="#7d5439" stroke-width="5" stroke-linecap="round"/><path d="M-78-68Q-62-122-10-124 44-128 62-86Z" fill="#fbf1de"/><path d="M-52-73Q-44-118-10-124-14-96-12-79ZM30-90Q22-120-10-124 6-104 8-84Z" fill="#d9694f"/><path d="M18 0L36-22H62M36-22L48 0" stroke="#2f7f80" stroke-width="6" stroke-linecap="round" fill="none"/></g>
<g id="climber"><g class="live bob"><g class="hull"><ellipse cx="2" cy="6" rx="46" ry="6" fill="#0b1c30" opacity=".18"/><path d="M-2-14V-98" stroke="#7d5439" stroke-width="4" stroke-linecap="round"/><path class="live wave" d="M2-96Q40-62 42-22L2-18Z" fill="#fdf6e8"/><path d="M2-60Q24-52 36-46L42-22 2-18Z" fill="#f2a93b"/><path d="M-6-90L-36-22-6-18Z" fill="#fff" opacity=".92"/><path d="M-2-98L16-104-2-110Z" fill="#d9694f"/>
<g transform="translate(-22 -10)"><path d="M-11 0Q-13-22 0-23 13-22 11 0Z" fill="#2f7f80"/><path d="M8-16L22-8" stroke="#266a6b" stroke-width="6" stroke-linecap="round"/><circle cx="0" cy="-32" r="10.500" fill="#e9b48f"/><path d="M-11-31Q-13-46 0-46 13-46 11-33 6-39-2-38-8-38-11-31Z" fill="#1f1c28"/><circle cx="3" cy="-31" r="1.500" fill="#1f1c28"/><circle cx="8" cy="-31" r="1.400" fill="#1f1c28"/><path d="M2-26Q5-28 9-26" stroke="#1f1c28" stroke-width="1.800" fill="none" stroke-linecap="round"/></g>
<path d="M-46-12H48Q40 8 26 8H-28Q-42 8-46-12Z" fill="#d9694f"/><path d="M-46-12H48L46-5H-44Z" fill="#fdf6e8"/></g></g></g>
<g class="rain" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"><g class="live">${drops}</g></g>
<rect y="560" width="1600" height="141" fill="url(#end)"/></svg>`;
}
// The boat gets smaller as it sails away. At 100% the lighthouse lights up.
function climb(p) {
  p = Math.max(0, Math.min(1, p)); const t = document.getElementById('trail'), q = t.getPointAtLength(t.getTotalLength() * p), k = .62 + (q.y - 398) / 200 * .72;
  document.getElementById('climber').style.transform = `translate(${q.x}px,${q.y}px) scale(${k.toFixed(3)})`; document.getElementById('scene').classList.toggle('lit', p > .995);
}
