/* 배경과 물건 그림 (SVG). 실제 그림으로 바꿀 때는 이 파일만 고치면 된다.
   배경: 400×800 기준, 화면 비율에 맞춰 잘라서 꽉 채운다(slice).
   움직임은 CSS 애니메이션(style.css의 .bgs 부분)으로 돌아가고, 안 보이는 화면에서는 멈춘다. */
const Art = (() => {
  'use strict';
  let seed = 1, uid = 0;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rr = (a, b) => a + rnd() * (b - a);
  const O = 'stroke="#33261d" stroke-width="1.5" stroke-linejoin="round"';

  /* ---------- 공통 조각 ---------- */
  const grad = (id, stops, v = true) => `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  function cloud(x, y, s, d, dl, op = .95) {
    return `<g class="cl" style="--d:${d}s;--dl:-${dl}s"><g transform="translate(${x} ${y}) scale(${s})" opacity="${op}" fill="#fff">
      <ellipse cx="0" cy="0" rx="34" ry="12"/><circle cx="-14" cy="-8" r="13"/><circle cx="6" cy="-12" r="16"/><circle cx="22" cy="-5" r="11"/></g></g>`;
  }
  function clouds(y0, y1, n = 5) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const far = i < n / 2;
      s += cloud(0, rr(y0, y1), far ? rr(.5, .8) : rr(.9, 1.3), far ? rr(120, 170) : rr(60, 90), rr(0, 150), far ? .7 : .95);
    }
    return s;
  }
  function birds(y0, y1, n = 3) {
    let s = '';
    for (let i = 0; i < n; i++) s += `<g class="bird" style="--d:${rr(16, 26)}s;--dl:-${rr(0, 24)}s;--y:${rr(y0, y1)}px"><g transform="scale(${rr(.8, 1.2)})">
      <path class="w" d="M-9,0 Q-5,-6 0,0" stroke="#3a3a44" stroke-width="2" fill="none"/><path class="w" d="M0,0 Q5,-6 9,0" stroke="#3a3a44" stroke-width="2" fill="none"/></g></g>`;
    return s;
  }
  function waves(y0, y1, n, op = .45) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const y = y0 + (y1 - y0) * (i + .5) / n;
      s += `<path class="wv" style="--d:${rr(4, 8)}s;--dl:-${rr(0, 6)}s" d="M-40,${y.toFixed(1)} ${'q10,-4 20,0 t20,0 '.repeat(12)}" stroke="#fff" stroke-opacity="${op}" stroke-width="1.6" fill="none" stroke-dasharray="${rr(10, 20) | 0} ${rr(20, 40) | 0}"/>`;
    }
    return s;
  }
  const sw = (d, a, dl) => `style="--d:${d}s;--a:${a}deg;--dl:-${dl}s"`;
  function tree(x, y, s = 1, c = '#4f8a46') {
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3,0 L-2,-22 L2,-22 L3,0 Z" fill="#6a4a2a"/>
      <g class="sw" ${sw(rr(2.5, 4), 2.5, rr(0, 3))}><circle cx="0" cy="-30" r="14" fill="${c}"/><circle cx="-9" cy="-24" r="9" fill="${c}"/><circle cx="9" cy="-24" r="9" fill="${c}"/><circle cx="-3" cy="-36" r="6" fill="#fff" opacity=".12"/></g></g>`;
  }
  function tangerine(x, y, s = 1) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-2,0 L-2,-14 L2,-14 L2,0 Z" fill="#6a4a2a"/>
      <g class="sw" ${sw(rr(2.5, 4), 2, rr(0, 3))}><circle cx="0" cy="-22" r="14" fill="#3f7a3a"/>${[[-6, -24], [5, -18], [7, -28], [-4, -15], [0, -31]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="2.6" fill="#f39a2a"/>`).join('')}</g></g>`;
  }
  function grass(x, y, s = 1, c = '#4f8a3a') {
    return `<path class="sw" ${sw(rr(1.6, 3), 10, rr(0, 3))} transform="translate(${x} ${y}) scale(${s})" d="M0,0 q-3,-7 -7,-10 M0,0 q0,-9 1,-13 M0,0 q3,-7 7,-9" stroke="${c}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  }
  function flower(x, y, c, s = 1) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><g class="sw" ${sw(rr(1.8, 3.2), 9, rr(0, 3))}><path d="M0,0 Q-1,-8 0,-14" stroke="#3f7a35" stroke-width="1.8" fill="none"/><path d="M0,-6 q-6,-1 -7,-5 q5,0 7,5" fill="#4f8a3a"/>
      ${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-19" rx="3" ry="4.4" fill="${c}" transform="rotate(${a} 0 -15)"/>`).join('')}<circle cx="0" cy="-15" r="2.2" fill="#ffd34a"/></g></g>`;
  }
  function wall(x1, y1, x2, y2, s = 1) {
    const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / (9 * s)));
    let o = '';
    for (let i = 0; i <= n; i++) { const t = i / n; o += `<ellipse cx="${(x1 + (x2 - x1) * t).toFixed(1)}" cy="${(y1 + (y2 - y1) * t + rr(-1, 1)).toFixed(1)}" rx="${(rr(4.5, 6) * s).toFixed(1)}" ry="${(rr(3.5, 4.6) * s).toFixed(1)}" fill="${rnd() < .5 ? '#3d3d42' : '#4a4a50'}" stroke="#26262a" stroke-width=".8"/>`; }
    return o;
  }
  function house(x, y, s = 1) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><rect ${O} x="-22" y="-18" width="44" height="18" fill="#8a8580"/><rect x="-5" y="-14" width="10" height="14" fill="#6a4a2a"/>
      <path ${O} d="M-28,-16 Q-26,-38 0,-40 Q26,-38 28,-16 Z" fill="#d9b86a"/><path d="M-18,-34 L-22,-17 M-6,-39 L-7,-16 M6,-39 L7,-16 M18,-34 L22,-17 M-26,-26 Q0,-34 26,-26" stroke="#a68a46" stroke-width="1.2" fill="none"/></g>`;
  }
  function rock(x, y, s = 1) {
    return `<path transform="translate(${x} ${y}) scale(${s})" d="M-16,0 Q-18,-10 -8,-13 Q0,-18 9,-12 Q18,-8 16,0 Z" fill="#35353a" stroke="#1f1f24" stroke-width="1"/>`;
  }
  function flag(x, y, c, s = 1) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0,0 L0,-60" stroke="#6a4a2a" stroke-width="2.4"/><path class="flag" style="--d:${rr(.8, 1.3)}s;--dl:-${rr(0, 1)}s" d="M1,-60 L26,-55 L22,-50 L26,-45 L1,-42 Z" fill="${c}"/></g>`;
  }
  function shrineTree(x, y, s = 1) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-10,0 C-8,-30 -12,-50 -24,-64 L-16,-66 C-6,-56 -2,-46 0,-38 C2,-50 10,-62 20,-70 L26,-64 C14,-54 8,-36 10,0 Z" fill="#6a4a2a" ${O}/>
      ${[[-28, -76, 22], [6, -88, 26], [32, -72, 20], [-8, -100, 18], [22, -98, 16]].map(([a, b, r], i) => `<g class="sw" ${sw(rr(2.8, 4.2), 2.5, i)}><circle cx="${a}" cy="${b}" r="${r}" fill="${i % 2 ? '#3f7a3a' : '#4f8a46'}"/></g>`).join('')}
      <path class="flag" style="--d:1.1s" d="M-8,-30 L-30,-28 L-28,-24 L-8,-26 Z" fill="#c8302e"/><path class="flag" style="--d:1.4s;--dl:-.5s" d="M8,-34 L30,-30 L28,-26 L8,-30 Z" fill="#f2f2ea"/><path class="flag" style="--d:1.2s;--dl:-.2s" d="M6,-20 L24,-14 L22,-10 L6,-16 Z" fill="#3a6ab0"/>
      <path d="M-10,-34 Q0,-36 10,-34" stroke="#f2f2ea" stroke-width="3"/></g>`;
  }
  function hallasan(cx, by, w, h) {
    return `<path d="M${cx - w},${by} C${cx - w * .6},${by - h * .5} ${cx - w * .25},${by - h} ${cx},${by - h} C${cx + w * .25},${by - h} ${cx + w * .6},${by - h * .5} ${cx + w},${by} Z" fill="#5f8f55" stroke="#3f6a3a" stroke-width="1.5"/>
      <path d="M${cx - w * .2},${by - h * .9} Q${cx},${by - h * 1.04} ${cx + w * .2},${by - h * .9} Q${cx},${by - h * .84} ${cx - w * .2},${by - h * .9}" fill="#e8f0ea"/>
      <path d="M${cx - w * .5},${by - h * .3} Q${cx - w * .3},${by - h * .5} ${cx - w * .15},${by - h * .7} M${cx + w * .45},${by - h * .25} Q${cx + w * .3},${by - h * .5} ${cx + w * .12},${by - h * .72}" stroke="#4f7f48" stroke-width="2" fill="none"/>`;
  }
  function oreum(x, y, s = 1) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30,0 Q-22,-22 0,-24 Q22,-22 30,0 Z" fill="#6f9f5c" stroke="#4f7f44" stroke-width="1.2"/><path d="M-11,-20 Q0,-25 11,-20 Q0,-16 -11,-20 Z" fill="#567f46"/></g>`;
  }
  function boat(s = 1, c = '#8a5a32') {
    return `<g transform="scale(${s})"><path d="M-30,0 L30,0 L22,12 L-22,12 Z" fill="${c}" ${O}/><path d="M0,0 L0,-40" stroke="#5a3a1a" stroke-width="2.4"/><path d="M2,-38 Q20,-22 2,-4 Z" fill="#f4efe0" ${O}/></g>`;
  }
  function stars(n, y1) { let s = ''; for (let i = 0; i < n; i++) s += `<circle class="tw" style="--dl:-${rr(0, 3)}s" cx="${rr(0, 400)}" cy="${rr(10, y1)}" r="${rr(.8, 1.8)}" fill="#fff"/>`; return s; }
  const wrap = (body, defs = '') => `<svg class="bgs" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;
  const skyDefs = (id, night) => grad(id, night ? [[0, '#0d1a3a'], [1, '#3a3a6a']] : [[0, '#7cc4ec'], [1, '#d4eef8']]);

  /* ---------- 배경들 ---------- */
  const ISLE = 'M200,172 C300,176 372,248 380,380 C388,520 362,690 262,752 C200,786 138,780 88,742 C28,692 16,540 22,400 C28,258 100,168 200,172 Z';
  const BG = {
    /* 제주 전체: 가운데 한라산, 주변 오름, 섬을 둘러싼 바다 */
    jeju(o = {}) {
      seed = o.seed || 7; const id = 'g' + (++uid);
      let b = `<rect width="400" height="800" fill="url(#${id}s)"/><rect y="120" width="400" height="680" fill="url(#${id}w)"/>${waves(130, 800, 22, .35)}
        ${o.night ? stars(40, 110) : clouds(20, 100, 6)}${o.night ? '' : birds(30, 110, 3)}
        <path class="surge" d="${ISLE}" fill="none" stroke="#fff" stroke-width="10" stroke-opacity=".5"/>
        <path d="${ISLE}" fill="#e6d49c" stroke="#d6c08a" stroke-width="2" transform="translate(200 470) scale(1.02) translate(-200 -470)"/>
        <path d="${ISLE}" fill="url(#${id}l)"/>`;
      // 밭과 돌담
      for (let i = 0; i < 9; i++) { const x = rr(70, 330), y = rr(420, 700); b += `<path d="M${x},${y} l${rr(30, 50)},${rr(-6, 6)} l${rr(-4, 4)},${rr(22, 30)} l${-rr(30, 50)},${rr(-4, 4)} Z" fill="${['#f2d34a', '#9cc96e', '#c9a86a'][i % 3]}" opacity=".85" stroke="#3d3d42" stroke-width="2.2" stroke-dasharray="3 2"/>`; }
      if (o.halla !== false) b += hallasan(200, 330, 95, 130);
      if (o.oreum !== false) [[86, 380, .9], [318, 372, 1], [70, 560, .8], [336, 540, .9], [128, 470, .7], [282, 470, .75], [110, 690, .7], [300, 660, .8]].forEach(([x, y, s]) => { b += oreum(x, y, s); });
      for (let i = 0; i < 18; i++) b += tree(rr(60, 340), rr(360, 740), rr(.5, .75), rnd() < .5 ? '#4f8a46' : '#3f7a3a');
      for (let i = 0; i < 16; i++) b += grass(rr(50, 350), rr(400, 760));
      if (o.shrines) [[96, 300], [310, 290], [60, 480], [344, 470], [120, 650], [290, 690], [200, 560]].forEach(([x, y], i) => { b += `<g class="pulse" style="--dl:-${i * .4}s"><circle cx="${x}" cy="${y - 20}" r="16" fill="#ffe9a0" opacity=".45"/></g>${shrineTree(x, y, .42)}`; });
      return wrap(b, skyDefs(id + 's', o.night) + grad(id + 'w', [[0, '#3f93b8'], [1, '#1f6a8e']]) + grad(id + 'l', [[0, '#8cc070'], [1, '#6ea25a']]));
    },
    jejuField() { return BG.jeju({ seed: 11 }); },
    /* 제주 바닷가: 위쪽은 육지(한반도) 쪽 바다 */
    jejuCoast(o = {}) {
      seed = 21; const id = 'g' + (++uid);
      let b = `<rect width="400" height="800" fill="url(#${id}s)"/>${clouds(10, 80, 5)}${birds(20, 90, 3)}
        <path d="M0,104 Q60,92 120,100 Q180,88 260,98 Q330,90 400,100 L400,112 L0,112 Z" fill="#7a9a8a" opacity=".7"/>
        <rect y="110" width="400" height="200" fill="url(#${id}w)"/>${waves(118, 300, 10, .45)}
        ${o.bridge ? [60, 110, 160, 210, 260, 310].map((x, i) => `<ellipse class="bridge" style="--i:${i}" cx="${x + 20}" cy="${200 - i * 14}" rx="16" ry="6" fill="#3d3d42"/>`).join('') : ''}
        <path class="surge" d="M0,292 Q50,280 100,290 Q160,300 220,286 Q300,276 400,290" stroke="#fff" stroke-width="8" stroke-opacity=".6" fill="none"/>
        <path d="M0,296 Q50,284 100,294 Q160,304 220,290 Q300,280 400,294 L400,800 L0,800 Z" fill="#e6d49c"/>
        <path d="M0,326 Q60,312 120,322 Q200,334 280,318 Q340,310 400,322 L400,800 L0,800 Z" fill="url(#${id}l)"/>`;
      for (let i = 0; i < 12; i++) b += rock(rr(10, 390), rr(296, 318), rr(.5, .9));
      b += hallasan(200, 470, 120, 120);
      [[60, 440, 1], [340, 430, .9], [90, 620, .8], [320, 640, .9]].forEach(([x, y, s]) => { b += oreum(x, y, s); });
      for (let i = 0; i < 14; i++) b += tree(rr(30, 370), rr(480, 780), rr(.55, .8));
      for (let i = 0; i < 18; i++) b += grass(rr(20, 380), rr(340, 780));
      return wrap(b, skyDefs(id + 's') + grad(id + 'w', [[0, '#2f7fa8'], [1, '#4fa8c4']]) + grad(id + 'l', [[0, '#8cc070'], [1, '#6ea25a']]));
    },
    /* 서천꽃밭 */
    garden() {
      seed = 31; const id = 'g' + (++uid);
      let b = `<rect width="400" height="800" fill="url(#${id}s)"/>${clouds(10, 90, 5)}${birds(30, 100, 2)}
        <path d="M0,130 Q100,96 200,120 Q300,90 400,124 L400,800 L0,800 Z" fill="#a8d08a"/><path d="M0,160 Q120,140 220,156 Q320,140 400,154 L400,800 L0,800 Z" fill="url(#${id}l)"/>
        <g class="pulse"><circle cx="200" cy="130" r="60" fill="#fff6c8" opacity=".35"/></g>`;
      const cols = ['#f49ab8', '#f2d34a', '#e0464a', '#a8d8f0', '#c8a0f0', '#fff', '#f39a2a'];
      for (let i = 0; i < 70; i++) b += flower(rr(10, 390), rr(170, 790), cols[i % cols.length], rr(.9, 1.5));
      for (let i = 0; i < 14; i++) b += `<ellipse class="petal" style="--d:${rr(7, 12)}s;--dl:-${rr(0, 12)}s" cx="${rr(80, 460)}" cy="${rr(-40, 300)}" rx="3" ry="2" fill="${cols[i % 5]}"/>`;
      return wrap(b, grad(id + 's', [[0, '#f8d8e8'], [1, '#e8f4fc']]) + grad(id + 'l', [[0, '#9cd07e'], [1, '#78b462']]));
    },
    /* 제주 밭: 바람에 일렁이는 밭과 돌담 */
    farm(o = {}) {
      seed = 41; const id = 'g' + (++uid);
      let b = `<rect width="400" height="800" fill="url(#${id}s)"/>${clouds(10, 90, 6)}${birds(20, 100, 3)}${hallasan(200, 140, 150, 60)}
        <rect y="138" width="400" height="662" fill="${o.gold ? '#d9b04a' : '#8cbf6a'}"/>`;
      const rows = [140, 230, 340, 470, 610, 800];
      for (let r = 0; r < rows.length - 1; r++) {
        const y0 = rows[r], y1 = rows[r + 1];
        for (let c = 0; c < 3; c++) {
          const x0 = c * 134, fill = o.gold ? ['#e8c35a', '#d9a83a', '#f2d34a'][(r + c) % 3] : ['#9cc96e', '#f2d34a', '#7fb35a', '#c9a86a'][(r * 3 + c) % 4];
          b += `<rect x="${x0}" y="${y0}" width="134" height="${y1 - y0}" fill="${fill}"/>`;
          const n = Math.round((y1 - y0) / 18);
          for (let k = 1; k < n; k++) b += `<path class="crop" style="--d:${rr(2, 3)}s;--dl:-${(c * .4 + k * .15).toFixed(2)}s" d="M${x0 + 8},${y0 + k * 18} ${'l6,-7 l6,7 '.repeat(10)}" stroke="${o.gold ? '#b8862e' : '#5f8f3f'}" stroke-width="2" fill="none" opacity=".7"/>`;
        }
        b += wall(0, y1, 400, y1, 1);
      }
      b += wall(134, 140, 134, 800) + wall(268, 140, 268, 800);
      b += house(60, 210, .8) + house(340, 330, .8) + tangerine(300, 214, .9);
      return wrap(b, skyDefs(id + 's'));
    },
    /* 혼인지: 연못과 바닷가, 배가 들어오는 모습 */
    honinji() {
      seed = 51; const id = 'g' + (++uid);
      let b = `<rect width="400" height="800" fill="url(#${id}s)"/>${clouds(10, 70, 5)}${birds(20, 80, 3)}
        <rect y="90" width="400" height="140" fill="url(#${id}w)"/>${waves(100, 225, 7)}
        <g class="arrive"><g class="bob" style="--d:2.4s;--b:-3px"><g transform="translate(300 170)">${boat(1.1)}<rect x="-12" y="-14" width="24" height="16" fill="#8a6a3a" ${O}/></g></g></g>
        <path class="surge" d="M0,226 Q100,216 200,226 Q300,236 400,224" stroke="#fff" stroke-width="7" stroke-opacity=".6" fill="none"/>
        <path d="M0,230 Q100,220 200,230 Q300,240 400,228 L400,800 L0,800 Z" fill="#e6d49c"/><path d="M0,270 Q120,256 240,268 Q320,276 400,264 L400,800 L0,800 Z" fill="url(#${id}l)"/>
        <ellipse cx="200" cy="560" rx="78" ry="38" fill="#7a6a4a"/><ellipse cx="200" cy="556" rx="72" ry="33" fill="url(#${id}p)"/>
        ${[0, 1, 2].map(i => `<ellipse class="rip" style="--dl:-${i * 1.2}s" cx="${180 + i * 18}" cy="${552 + (i % 2) * 6}" rx="14" ry="5" fill="none" stroke="#e8f6ff" stroke-width="1.4"/>`).join('')}
        <path d="M150,540 q4,-14 2,-24 M156,540 q-4,-12 -2,-20 M250,560 q4,-14 2,-22" stroke="#4f8a3a" stroke-width="2" fill="none"/>`;
      for (let i = 0; i < 10; i++) b += tree(rr(20, 380), rr(300, 780), rr(.6, .85));
      for (let i = 0; i < 20; i++) b += grass(rr(10, 390), rr(290, 790));
      return wrap(b, skyDefs(id + 's') + grad(id + 'w', [[0, '#2f7fa8'], [1, '#5ab4cc']]) + grad(id + 'l', [[0, '#8cc070'], [1, '#6ea25a']]) + grad(id + 'p', [[0, '#5aa8c8'], [1, '#3a88a8']]));
    },
    /* 넓은 들판과 삼사석 */
    samsaseok(o = {}) {
      seed = 61; const id = 'g' + (++uid);
      let b = `<rect width="400" height="800" fill="url(#${id}s)"/>${o.night ? stars(50, 140) : clouds(10, 100, 6) + birds(30, 110, 3)}${hallasan(200, 170, 170, 70)}
        <path d="M0,168 Q100,150 200,166 Q300,150 400,164 L400,800 L0,800 Z" fill="url(#${id}l)"/>
        <g transform="translate(300 270)"><rect x="-22" y="-8" width="44" height="8" fill="#8a8580" ${O}/><path d="M-16,-8 Q-18,-34 0,-36 Q18,-34 16,-8 Z" fill="#4a4a50" ${O}/><circle cx="-6" cy="-20" r="3" fill="#26262a"/><circle cx="6" cy="-26" r="3" fill="#26262a"/><circle cx="4" cy="-14" r="3" fill="#26262a"/></g>`;
      for (let i = 0; i < 8; i++) b += tree(rr(20, 380), rr(200, 780), rr(.6, .9));
      for (let i = 0; i < 40; i++) b += grass(rr(10, 390), rr(190, 790), rr(1, 1.5));
      return wrap(b, skyDefs(id + 's', o.night) + grad(id + 'l', o.night ? [[0, '#3a5a4a'], [1, '#2a4a3a']] : [[0, '#a6d07e'], [1, '#78b05a']]));
    },
    /* 바닷가: 해녀와 바위, 출렁이는 파도 */
    haenyeo() {
      seed = 71; const id = 'g' + (++uid);
      let b = `<rect width="400" height="800" fill="url(#${id}s)"/>${clouds(10, 70, 5)}${birds(20, 80, 4)}
        <rect y="90" width="400" height="250" fill="url(#${id}w)"/>${waves(100, 330, 12)}
        <path d="M330,96 Q350,70 380,74 Q400,80 400,96 Z" fill="#4f7a5a"/>`;
      [[80, 170], [190, 210], [290, 150], [140, 270], [330, 250]].forEach(([x, y], i) => { b += `<g class="bob" style="--d:${rr(1.8, 2.6)}s;--b:-3px;--dl:-${i}s"><g transform="translate(${x} ${y})"><circle r="7" fill="#f39a2a" stroke="#a85a1a"/><path d="M-5,-2 L5,-2" stroke="#fff" stroke-width="1.4"/><g class="dive" style="--dl:-${i * 1.5}s"><circle cx="14" cy="2" r="5.5" fill="#1c1c22"/><rect x="10" y="-1" width="8" height="2.5" fill="#d8e8f0"/></g></g></g>`; });
      b += `<path class="surge" d="M0,330 Q80,318 160,330 Q260,342 400,326" stroke="#fff" stroke-width="9" stroke-opacity=".7" fill="none"/>`;
      for (let i = 0; i < 18; i++) b += rock(rr(0, 400), rr(324, 360), rr(.8, 1.4));
      b += `<path d="M0,352 Q100,342 200,352 Q300,362 400,348 L400,800 L0,800 Z" fill="url(#${id}l)"/>`;
      for (let i = 0; i < 8; i++) b += rock(rr(10, 390), rr(380, 780), rr(.6, 1));
      b += house(60, 760, .9) + house(340, 770, .9) + wall(100, 740, 300, 740);
      for (let i = 0; i < 20; i++) b += grass(rr(10, 390), rr(370, 790));
      return wrap(b, skyDefs(id + 's') + grad(id + 'w', [[0, '#2f7fa8'], [1, '#5ab4cc']]) + grad(id + 'l', [[0, '#9ab070'], [1, '#7f9a5a']]));
    },
    /* 칠머리당: 바닷가 당집과 펄럭이는 깃발 */
    chilmeori() {
      seed = 81; const id = 'g' + (++uid);
      let b = `<rect width="400" height="800" fill="url(#${id}s)"/>${clouds(10, 70, 5)}${birds(20, 80, 3)}
        <rect y="90" width="400" height="160" fill="url(#${id}w)"/>${waves(100, 240, 8)}
        <path d="M250,250 Q300,150 400,140 L400,260 Z" fill="#5f8f55"/>
        <path class="surge" d="M0,244 Q120,234 240,246 Q320,252 400,240" stroke="#fff" stroke-width="8" stroke-opacity=".65" fill="none"/>`;
      for (let i = 0; i < 12; i++) b += rock(rr(0, 260), rr(240, 270), rr(.7, 1.2));
      b += `<path d="M0,262 Q120,252 240,262 Q320,268 400,258 L400,800 L0,800 Z" fill="url(#${id}l)"/>
        ${wall(110, 300, 290, 300, 1.2)}<rect x="160" y="268" width="80" height="26" fill="#8a8580" ${O}/><path d="M150,272 Q200,238 250,272 Z" fill="#d9b86a" ${O}/>
        <rect x="178" y="282" width="44" height="12" fill="#c9302e" opacity=".85"/>`;
      ['#c8302e', '#f2d34a', '#3a6ab0', '#f2f2ea', '#3a9a5a'].forEach((c, i) => { b += flag(120 + i * 40, 300, c, 1); });
      b += `<path d="M110,240 Q200,226 290,240" stroke="#c8302e" stroke-width="1.5" fill="none"/>`;
      for (let i = 0; i < 22; i++) b += grass(rr(10, 390), rr(320, 790));
      b += house(50, 700, .9) + house(350, 720, .9) + tangerine(80, 520) + tangerine(330, 560);
      return wrap(b, skyDefs(id + 's') + grad(id + 'w', [[0, '#2f7fa8'], [1, '#5ab4cc']]) + grad(id + 'l', [[0, '#9cc87a'], [1, '#78a85a']]));
    },
    /* 송당 마을: 큰 팽나무와 당 */
    songdang(o = {}) {
      seed = 91; const id = 'g' + (++uid);
      let b = `<rect width="400" height="800" fill="url(#${id}s)"/>${o.night ? stars(40, 100) : clouds(10, 80, 5) + birds(20, 90, 2)}
        <path d="M0,150 Q200,120 400,150 L400,800 L0,800 Z" fill="url(#${id}l)"/>
        ${shrineTree(200, 360, 2.2)}<rect x="170" y="352" width="60" height="16" fill="#8a8580" ${O}/><rect x="182" y="344" width="36" height="8" fill="#c9302e" opacity=".8"/>
        ${wall(120, 380, 280, 380, 1.1)}`;
      b += house(60, 250, .9) + house(340, 260, .9) + house(50, 520, .8) + house(350, 540, .8);
      b += tangerine(110, 460) + tangerine(300, 470) + tangerine(80, 680) + tangerine(320, 700) + wall(0, 600, 160, 610) + wall(240, 610, 400, 600);
      for (let i = 0; i < 22; i++) b += grass(rr(10, 390), rr(400, 790));
      for (let i = 0; i < 6; i++) b += `<ellipse class="petal" style="--d:${rr(9, 13)}s;--dl:-${rr(0, 12)}s" cx="${rr(200, 460)}" cy="${rr(0, 260)}" rx="3" ry="1.8" fill="#4f8a46"/>`;
      return wrap(b, skyDefs(id + 's', o.night) + grad(id + 'l', [[0, '#9cc87a'], [1, '#78a85a']]));
    },
    /* 마을 당이 보이는 제주 전체 */
    shrines(o = {}) { return BG.jeju({ seed: 13, shrines: true, night: o.night }); },
    /* 바닷속 단면: 위는 바다 위, 아래는 물속 */
    sea() {
      seed = 101; const id = 'g' + (++uid);
      let b = `<rect width="400" height="800" fill="url(#${id}s)"/>${clouds(10, 80, 5)}${birds(20, 90, 3)}
        <rect y="280" width="400" height="520" fill="url(#${id}w)"/>${waves(286, 300, 2, .8)}
        <path d="M0,282 Q50,274 100,282 T200,282 T300,282 T400,282" stroke="#fff" stroke-width="4" fill="none" class="wv" style="--d:5s"/>
        <path d="M0,286 L70,286 Q90,250 60,230 Q20,220 0,240 Z" fill="#35353a"/>
        <path d="M0,612 Q100,592 200,608 Q300,622 400,602 L400,800 L0,800 Z" fill="#d6c08a"/>`;
      for (let i = 0; i < 9; i++) b += rock(rr(10, 390), rr(606, 640), rr(1, 1.8));
      for (let i = 0; i < 14; i++) b += `<circle class="bubble" style="--d:${rr(5, 9)}s;--dl:-${rr(0, 9)}s" cx="${rr(20, 380)}" cy="${rr(420, 600)}" r="${rr(2, 4)}" fill="none" stroke="#e8f6ff" stroke-width="1"/>`;
      return wrap(b, skyDefs(id + 's') + grad(id + 'w', [[0, '#3a98c0'], [1, '#14506e']]));
    }
  };

  /* ---------- 줍는 물건 아이콘 (viewBox -20 -20 40 40) ---------- */
  const ic = b => `<svg viewBox="-20 -20 40 40" class="ico" aria-hidden="true">${b}</svg>`;
  function ICON(key) {
    const [k, arg] = key.split(':');
    switch (k) {
      case 'soil': return ic(`<path ${O} fill="#8a5a33" d="M-15,10 Q-17,-4 -6,-9 Q1,-16 9,-9 Q17,-4 15,10 Z"/><circle cx="-5" cy="-1" r="2" fill="#6a4424"/><circle cx="5" cy="3" r="2.4" fill="#6a4424"/><circle cx="2" cy="-6" r="1.4" fill="#a87a4a"/>`);
      case 'silk': return ic(`<rect ${O} fill="#f6efe0" x="-14" y="-10" width="28" height="20" rx="5"/><ellipse ${O} cx="-14" cy="0" rx="4.5" ry="10" fill="#e5d8bc"/><path d="M-6,-8 L-6,8 M3,-8 L3,8" stroke="#d8c9a6"/><path d="M14,4 q6,4 4,12" stroke="#f6efe0" stroke-width="4" fill="none"/>`);
      case 'flower': return ic(`<path d="M0,16 L0,0" stroke="#3a7a3a" stroke-width="2.5"/><path d="M0,10 q-8,-2 -9,-8 q7,1 9,8" fill="#4f8a3a"/>${[0, 72, 144, 216, 288].map(a => `<ellipse ${O} cx="0" cy="-12" rx="5" ry="7" fill="${arg}" transform="rotate(${a} 0 -5)"/>`).join('')}<circle cx="0" cy="-5" r="3.6" fill="#ffd34a" ${O}/>`);
      case 'seed': return ic(`<path ${O} fill="#c9a066" d="M-11,-6 Q-15,15 0,16 Q15,15 11,-6 Q0,-2 -11,-6 Z"/><path d="M-9,-6 Q0,-12 9,-6" stroke="#7a5a2a" stroke-width="3" fill="none"/>${[[-4, -8], [0, -10], [4, -8], [-2, -12], [3, -13]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.4" ry="3" fill="${arg}" stroke="#5a4a2a" stroke-width=".7"/>`).join('')}`);
      case 'calf': return ic(`<g class="trot"><rect ${O} fill="#b8743a" x="-13" y="-6" width="22" height="12" rx="6"/><path ${O} fill="#b8743a" d="M-11,4 L-12,14 M-5,4 L-5,14 M3,4 L3,14 M8,4 L9,14" stroke-width="3"/><ellipse ${O} fill="#c98a4a" cx="12" cy="-8" rx="7" ry="6"/><circle cx="14" cy="-9" r="1.2" fill="#222"/><path d="M8,-13 l-3,-3 M15,-13 l2,-4" stroke="#33261d" stroke-width="2"/><circle cx="-4" cy="-1" r="3" fill="#f4efe0"/></g>`);
      case 'foal': return ic(`<g class="trot"><rect ${O} fill="#6a4a3a" x="-14" y="-5" width="22" height="11" rx="5"/><path d="M-12,4 L-13,15 M-6,4 L-6,15 M2,4 L2,15 M7,4 L8,15" stroke="#4a3022" stroke-width="3"/><path ${O} fill="#6a4a3a" d="M5,-3 L10,-16 L17,-14 L18,-8 L11,-6 L9,1 Z"/><path d="M9,-15 L4,-6" stroke="#2a1a12" stroke-width="3"/><circle cx="14" cy="-12" r="1.2" fill="#fff"/><path d="M-14,-3 q-5,4 -3,10" stroke="#2a1a12" stroke-width="2.4" fill="none"/></g>`);
      case 'arrow': return ic(`<g transform="rotate(-35)"><path d="M-17,0 L13,0" stroke="#7a5432" stroke-width="3"/><path ${O} fill="#9aa0a8" d="M12,-5 L19,0 L12,5 Z"/><path d="M-17,0 l-3,-5 l7,0 Z M-17,0 l-3,5 l7,0 Z" fill="#e8e0d0" stroke="#33261d" stroke-width="1"/></g>`);
      case 'conch': return ic(`<path ${O} fill="#e8c0a0" d="M-12,10 Q-16,-6 -4,-14 Q10,-18 14,-4 Q14,8 2,12 Z"/><path d="M-4,-10 Q6,-12 8,-2 Q6,6 -2,6 Q-6,0 0,-4" stroke="#b07a5a" stroke-width="1.6" fill="none"/><path d="M-12,10 L-16,16" stroke="#33261d" stroke-width="2"/>`);
      case 'abalone': return ic(`<ellipse ${O} cx="0" cy="0" rx="15" ry="11" fill="#7a8a7a"/><ellipse cx="2" cy="1" rx="10" ry="7" fill="#a8d0c8" opacity=".8"/>${[-10, -5, 0, 5].map(x => `<circle cx="${x}" cy="-7" r="1.4" fill="#33261d"/>`).join('')}`);
      case 'seaweed': return ic(`<path ${O} fill="#3a7a4a" d="M-6,16 Q-12,4 -6,-4 Q-2,-12 -8,-18 Q2,-14 0,-4 Q-4,6 0,16 Z"/><path ${O} fill="#4f8a3a" d="M2,16 Q10,6 4,-2 Q0,-10 8,-16 Q14,-6 8,2 Q4,8 6,16 Z"/>`);
      case 'tteok': return ic(`<rect ${O} fill="#f6f0e4" x="-13" y="2" width="26" height="9" rx="3"/><rect ${O} fill="#f4c0c8" x="-11" y="-6" width="22" height="9" rx="3"/><rect ${O} fill="#c8e0b0" x="-9" y="-14" width="18" height="9" rx="3"/>`);
      case 'tangerine': return ic(`<circle ${O} cx="0" cy="3" r="12" fill="#f39a2a"/><path d="M0,-9 q4,-6 9,-4 q-4,4 -9,4" fill="#3f7a3a"/><circle cx="-4" cy="0" r="2" fill="#fff" opacity=".4"/>`);
      case 'fish': return ic(`<path ${O} fill="#9ab4c8" d="M-14,0 Q-2,-11 10,0 Q-2,11 -14,0 Z M10,0 L17,-7 L17,7 Z"/><circle cx="-7" cy="-2" r="1.6" fill="#222"/>`);
      case 'rice': return ic(`<path ${O} fill="#6a4a3a" d="M-14,-2 L14,-2 Q12,14 0,14 Q-12,14 -14,-2 Z"/><path fill="#fbf8f1" ${O} d="M-13,-2 Q-10,-14 0,-14 Q10,-14 13,-2 Z"/>`);
      case 'straw': return ic(`${[-8, -4, 0, 4, 8].map(x => `<path d="M${x},14 L${x * .6},-14" stroke="#d9b86a" stroke-width="3"/>`).join('')}<path d="M-9,2 L9,2" stroke="#a6823a" stroke-width="3"/>`);
      case 'ribbon': return ic(`<path d="M-2,-14 L-2,16" stroke="#6a4a2a" stroke-width="3"/><path class="flag" style="--d:.9s" d="M-1,-14 L16,-10 L14,-6 L-1,-8 Z" fill="#c8302e"/><path class="flag" style="--d:1.1s" d="M-1,-7 L14,-2 L12,2 L-1,-1 Z" fill="#f2d34a"/><path class="flag" style="--d:1s" d="M-1,0 L16,5 L14,9 L-1,6 Z" fill="#3a6ab0"/>`);
      case 'shrineTree': return `<svg viewBox="-50 -120 100 124" class="ico" aria-hidden="true">${shrineTree(0, 0, 1)}</svg>`;
      default: return ic('<circle r="10" fill="#e8b84a"/>');
    }
  }

  /* ---------- 이야기 장면 소품 ---------- */
  const svgBox = (vb, b) => `<svg viewBox="${vb}" aria-hidden="true" style="width:100%;height:100%;overflow:visible">${b}</svg>`;
  const PROP = {
    halla: () => svgBox('0 0 300 140', `<path d="M0,140 C60,110 110,20 150,16 C190,20 240,110 300,140 Z" fill="#5f8f55" stroke="#3f6a3a" stroke-width="2"/><path d="M128,24 Q150,6 172,24 Q150,32 128,24" fill="#e8f0ea"/><path d="M70,120 Q100,80 124,40 M230,120 Q200,80 176,40" stroke="#4f7f48" stroke-width="3" fill="none"/>`),
    oreum: () => svgBox('-32 -26 64 28', `<path d="M-30,0 Q-22,-22 0,-24 Q22,-22 30,0 Z" fill="#6f9f5c" stroke="#4f7f44" stroke-width="1.4"/><path d="M-11,-20 Q0,-25 11,-20 Q0,-16 -11,-20 Z" fill="#567f46"/>`),
    soilPile: () => svgBox('-30 -22 60 24', `<path d="M-28,0 Q-20,-20 0,-20 Q20,-20 28,0 Z" fill="#8a5a33" stroke="#4a2e18" stroke-width="1.4"/><circle cx="-8" cy="-8" r="3" fill="#6a4424"/><circle cx="8" cy="-12" r="3" fill="#6a4424"/>`),
    silkPile: () => svgBox('-40 -34 80 36', `${[[-24, -8], [0, -8], [24, -8], [-12, -22], [12, -22], [0, -34]].map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="-12" y="-6" width="24" height="13" rx="4" fill="#f6efe0" stroke="#33261d" stroke-width="1.2"/><ellipse cx="-12" cy=".5" rx="3" ry="6.5" fill="#e5d8bc" stroke="#33261d" stroke-width="1"/></g>`).join('')}`),
    bridgeStone: () => svgBox('-20 -8 40 16', `<ellipse rx="18" ry="6" fill="#3d3d42" stroke="#1f1f24"/>`),
    box: () => svgBox('-40 -50 80 52', `<rect x="-36" y="-34" width="72" height="34" fill="#8a5a32" stroke="#33261d" stroke-width="2"/><path d="M-36,-20 L36,-20 M-18,-34 L-18,0 M18,-34 L18,0" stroke="#6a4424" stroke-width="2"/><g class="lid"><rect x="-38" y="-44" width="76" height="12" fill="#a06a3a" stroke="#33261d" stroke-width="2"/></g><circle cx="0" cy="-26" r="3" fill="#e8b84a"/>`),
    arrow: () => svgBox('-20 -6 40 12', `<path d="M-18,0 L12,0" stroke="#7a5432" stroke-width="3"/><path d="M12,-5 L19,0 L12,5 Z" fill="#9aa0a8"/><path d="M-18,0 l-3,-4 l6,0 Z M-18,0 l-3,4 l6,0 Z" fill="#e8e0d0"/>`),
    house: (lit) => svgBox('-30 -42 60 44', `<rect x="-22" y="-18" width="44" height="18" fill="#8a8580" stroke="#33261d" stroke-width="1.5"/><rect class="win" x="-5" y="-14" width="10" height="14" fill="${lit ? '#ffd86a' : '#6a4a2a'}"/><path d="M-28,-16 Q-26,-38 0,-40 Q26,-38 28,-16 Z" fill="#d9b86a" stroke="#33261d" stroke-width="1.5"/>`),
    stone3: () => svgBox('-24 -38 48 40', `<rect x="-22" y="-8" width="44" height="8" fill="#8a8580"/><path d="M-16,-8 Q-18,-34 0,-36 Q18,-34 16,-8 Z" fill="#4a4a50" stroke="#26262a" stroke-width="1.5"/><circle cx="-6" cy="-20" r="3" fill="#1a1a1e"/><circle cx="6" cy="-26" r="3" fill="#1a1a1e"/><circle cx="4" cy="-14" r="3" fill="#1a1a1e"/>`),
    hole: () => svgBox('-30 -10 60 20', `<ellipse rx="28" ry="9" fill="#2a1e14"/><ellipse rx="22" ry="6" fill="#0e0a06"/>`),
    sprout: (gold) => svgBox('-14 -40 28 42', `<path d="M0,0 L0,-24" stroke="${gold ? '#b8862e' : '#3f8a35'}" stroke-width="3"/><path d="M0,-14 Q-12,-18 -12,-28 Q-2,-24 0,-14 M0,-18 Q12,-22 12,-32 Q2,-28 0,-18" fill="${gold ? '#e8c35a' : '#6ab04a'}"/>${gold ? [0, 1, 2, 3].map(k => `<ellipse cx="${k % 2 ? 3 : -3}" cy="${-28 - k * 3}" rx="2.6" ry="4" fill="#f2c94a"/>`).join('') : ''}`),
    seaweed: () => svgBox('-14 -60 28 62', `<path class="sw" style="--d:2.4s;--a:10deg" d="M-4,0 Q-12,-14 -4,-26 Q4,-38 -4,-58 Q8,-40 4,-26 Q0,-14 4,0 Z" fill="#3a8a4a" stroke="#1f5a2a"/>`),
    conch: () => ICON('conch'), abalone: () => ICON('abalone'), calf: () => ICON('calf'), foal: () => ICON('foal'),
    table: () => svgBox('-50 -30 100 32', `<rect x="-46" y="-22" width="92" height="8" fill="#8a5a32" stroke="#33261d" stroke-width="1.5"/><path d="M-40,-14 L-40,2 M40,-14 L40,2" stroke="#6a4424" stroke-width="4"/>`),
    drum: () => svgBox('-24 -30 48 32', `<ellipse cx="0" cy="-22" rx="20" ry="6" fill="#f4efe0" stroke="#33261d" stroke-width="1.5"/><path d="M-20,-22 L-20,-4 Q0,4 20,-4 L20,-22" fill="#c8302e" stroke="#33261d" stroke-width="1.5"/><path d="M-12,-30 L4,-24" stroke="#6a4424" stroke-width="3"/>`),
    strawBoat: () => svgBox('-30 -30 60 34', `<path d="M-26,-4 L26,-4 L18,4 L-18,4 Z" fill="#d9b86a" stroke="#a6823a" stroke-width="1.5"/><path d="M0,-4 L0,-28" stroke="#a6823a" stroke-width="2"/><path d="M2,-26 L18,-10 L2,-8 Z" fill="#f2e6c0" stroke="#a6823a"/>`),
    shrineTree: () => svgBox('-50 -120 100 124', shrineTree(0, 0, 1)),
    beam: (c) => `<div class="beam" style="background:linear-gradient(180deg,${c || 'rgba(255,240,180,.0)'},rgba(255,240,180,.85))"></div>`,
    glow: (c) => `<div class="glowdot" style="--c:${c || '#ffe38a'}"></div>`,
    label: t => `<div class="cs-label">${t}</div>`
  };

  return { BG, ICON, PROP };
})();
