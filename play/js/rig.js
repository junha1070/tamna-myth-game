/* 캐릭터 리그: 부위별 SVG를 만들고 숨쉬기·눈 깜빡임·옷자락·걷기·눈 따라가기를 움직인다.
   부위: 머리, 눈(흰자·눈동자·눈꺼풀), 입, 머리카락(앞·뒤), 몸통, 왼팔, 오른팔, 다리, 치마·옷자락, 옷고름, 소품
   좌표 기준: 발바닥 가운데 (0,0). 머리 중심 (0,-112). 회전 기준점은 관절(어깨, 엉덩이, 허리, 목)에 둔다.
   실제 그림으로 바꿀 때는 figureSVG()의 각 부위 모양만 바꾸면 움직임은 그대로 쓸 수 있다. */
const Rig = (() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const rigs = new Set();
  let uid = 0;

  /* 마우스·터치 위치: 눈 따라가기에 쓴다 */
  const ptr = { x: 0, y: 0, type: '', t: -1e9 };
  const setPtr = e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.type = e.pointerType || 'mouse'; ptr.t = performance.now(); };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) setPtr(e); }, { passive: true });
  addEventListener('pointerdown', setPtr, { passive: true });

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const OUT = 'stroke="#33261d" stroke-width="1.6" stroke-linejoin="round"';

  /* ---------- 부위 모양 ---------- */
  function hairFront(d) {
    const c = d.hair;
    switch (d.hairStyle) {
      case 'boy': return `<path ${OUT} fill="${c}" d="M-35,-110 C-39,-140 -20,-148 0,-147 C22,-148 39,-138 35,-110 C31,-122 23,-129 13,-127 C5,-133 -9,-132 -15,-125 C-24,-128 -32,-121 -35,-110 Z"/>
        <path class="p-tuft" ${OUT} fill="${c}" d="M-3,-145 Q-6,-158 6,-160 Q-2,-154 3,-146 Z"/>`;
      case 'topknot': return `<path ${OUT} fill="${c}" d="M-35,-108 C-37,-138 -18,-147 0,-147 C18,-147 37,-138 35,-108 C31,-124 18,-131 0,-130 C-18,-131 -31,-124 -35,-108 Z"/>
        <circle ${OUT} fill="${c}" cx="0" cy="-152" r="10"/><path d="M-9,-146 L9,-146" stroke="#c9a066" stroke-width="3"/>`;
      case 'granny': return `<path ${OUT} fill="${c}" d="M-36,-104 C-42,-136 -24,-150 0,-150 C24,-150 42,-136 36,-104 C34,-118 28,-126 16,-129 C8,-131 -8,-131 -16,-129 C-28,-126 -34,-118 -36,-104 Z"/>
        <path d="M-24,-140 q8,-6 16,-2 M6,-143 q9,-4 17,2" stroke="#b7b9c2" stroke-width="1.6" fill="none"/>`;
      default: /* girl, long, crown */
        return `<path ${OUT} fill="${c}" d="M-35,-104 C-39,-140 -18,-148 0,-147 C18,-148 39,-140 35,-104 C33,-120 28,-129 18,-132 C10,-135 4,-132 0,-127 C-4,-132 -10,-135 -18,-132 C-28,-129 -33,-120 -35,-104 Z"/>`;
    }
  }
  function hairBack(d) {
    const c = d.hair;
    if (d.back === 'braid') return `<path ${OUT} fill="${c}" d="M14,-100 C30,-96 30,-86 26,-80 C30,-74 28,-66 24,-62 C27,-56 24,-50 20,-48 L15,-50 C18,-56 19,-60 17,-64 C21,-70 21,-76 17,-80 C20,-86 18,-92 10,-96 Z"/>
      <path ${OUT} fill="${d.daenggi || '#c8302e'}" d="M16,-50 L24,-49 L27,-36 L21,-38 L18,-34 Z"/>`;
    if (d.back === 'bun') return `<circle ${OUT} fill="${c}" cx="27" cy="-98" r="10"/>`;
    if (d.back === 'flow') return `<path ${OUT} fill="${c}" d="M-36,-118 C-48,-90 -46,-60 -40,-40 C-32,-46 -30,-50 -26,-44 C-20,-52 -14,-50 -10,-56 L10,-56 C14,-50 20,-52 26,-44 C30,-50 32,-46 40,-40 C46,-60 48,-90 36,-118 Z"/>`;
    return '';
  }
  function legs(d) {
    const sh = d.shoes;
    if (d.bottom === 'pants') {
      const leg = sx => `<path ${OUT} fill="${d.pants}" d="M${sx * 2},-56 L${sx * 17},-56 L${sx * 15},-16 Q${sx * 9},-11 ${sx * 3},-16 Z"/>
        <rect ${OUT} fill="#f4f1ea" x="${sx > 0 ? 4 : -14}" y="-17" width="10" height="11" rx="2"/>
        <ellipse ${OUT} fill="${sh}" cx="${sx * 9}" cy="-4" rx="9" ry="5"/>`;
      return [leg(-1), leg(1)];
    }
    const leg = sx => `<rect ${OUT} fill="${d.legs || '#f4f1ea'}" x="${sx > 0 ? 3 : -13}" y="-22" width="10" height="17" rx="3"/>
      <ellipse ${OUT} fill="${sh}" cx="${sx * 8}" cy="-4" rx="9" ry="5"/>`;
    return [leg(-1), leg(1)];
  }
  function skirt(d) {
    if (d.bottom === 'pants') return '';
    const top = d.bottom === 'skirt' ? -70 : -62, w = 26 * (d.flare || 1.1);
    let deco = '';
    if (d.moss) deco = `<path d="M${-w * .7},-16 l8,-12 l7,12 Z" fill="#6c8a4a" ${OUT}/><path d="M${-w * .7 + 6},-28 q2,-6 5,-4" stroke="#ddd" fill="none"/>
      <path d="M${w * .35},-12 l10,-15 l10,15 Z" fill="#7c6a4a" ${OUT}/><circle cx="${-w * .2}" cy="-40" r="5" fill="#7f9a5a"/><circle cx="${w * .45}" cy="-46" r="4" fill="#6f8a4a"/>
      <path d="M${-w * .9},-10 q${w * .5},-8 ${w},-2" stroke="#5f7d3e" stroke-width="3" fill="none"/>`;
    if (d.trim) deco += `<path d="M${-w + 2},-10 Q0,-4 ${w - 2},-10" stroke="${d.trim}" stroke-width="3" fill="none"/>`;
    return `<path ${OUT} fill="${d.skirt}" d="M-17,${top} C-24,${top + 20} ${-w},-22 ${-w},-8 Q${-w * .5},-1 0,-4 Q${w * .5},-1 ${w},-8 C${w},-22 24,${top + 20} 17,${top} Z"/>
      <path d="M-6,${top + 6} L${-w * .45},-6 M6,${top + 6} L${w * .45},-6 M0,${top + 6} L0,-5" stroke="rgba(0,0,0,.16)" stroke-width="1.5" fill="none"/>${deco}`;
  }
  function torso(d) {
    const bottom = d.bottom === 'skirt' ? -64 : -52;
    let s = `<path ${OUT} fill="${d.vest ? d.sleeve : d.top}" d="M-16,-82 Q0,-86 16,-82 L19,${bottom} Q0,${bottom + 4} -19,${bottom} Z"/>`;
    if (d.vest) s += `<path ${OUT} fill="${d.top}" d="M-15,-82 L-3,-80 L-1,${bottom + 2} L-18,${bottom} Z M15,-82 L3,-80 L1,${bottom + 2} L18,${bottom} Z"/>`;
    if (d.fur) s += `<path ${OUT} fill="#d8c09a" d="M-17,-82 L-12,-76 L-6,-80 L0,-74 L6,-80 L12,-76 L17,-82 Q0,-88 -17,-82 Z"/>
      <path ${OUT} fill="${d.top}" d="M-19,${bottom} L-15,${bottom + 7} L-9,${bottom + 2} L-4,${bottom + 8} L2,${bottom + 2} L8,${bottom + 8} L13,${bottom + 2} L19,${bottom + 6} L19,${bottom} Z"/>
      <path d="M-14,-80 L12,-60" stroke="#6a4424" stroke-width="3"/>`;
    else s += `<path d="M-9,-83 L3,-68 M9,-83 L-1,-70" stroke="#fbf8f1" stroke-width="4" stroke-linecap="round"/>`;
    if (d.trim && !d.fur) s += `<path d="M-19,${bottom - 1} Q0,${bottom + 3} 19,${bottom - 1}" stroke="${d.trim}" stroke-width="2.5" fill="none"/>`;
    if (d.bottom === 'pants' && !d.fur) s += `<path d="M-19,-55 Q0,-51 19,-55" stroke="rgba(0,0,0,.25)" stroke-width="2" fill="none"/>`;
    if (d.beads) s += `<path d="M-9,-80 Q0,-70 9,-80" stroke="#3a8a7a" stroke-width="3" stroke-dasharray="2 2" fill="none"/>`;
    if (d.teeth) s += `<path d="M-9,-80 Q0,-71 9,-80" stroke="#f4f1ea" stroke-width="3" stroke-dasharray="1.5 2.5" fill="none"/>`;
    return s;
  }
  function goreum(d) {
    if (!d.goreum) return '';
    return `<path ${OUT} fill="${d.goreum}" d="M3,-70 Q-3,-77 -8,-71 Q-3,-66 3,-70 Z M5,-70 Q11,-77 15,-71 Q10,-66 5,-70 Z"/>
      <path ${OUT} fill="${d.goreum}" d="M2,-69 Q0,-60 1,-50 L5,-50 Q4,-60 5,-69 Z M6,-69 Q10,-61 13,-53 L16,-55 Q12,-62 8,-69 Z"/>`;
  }
  function arm(d, side) {
    const sx = side === 'L' ? -1 : 1, x = sx * 19;
    const sleeve = d.sleeve || d.top;
    let s = `<path ${OUT} fill="${sleeve}" d="M${sx * 12},-82 L${sx * 23},-80 L${sx * 25},-52 Q${x},-48 ${sx * 13},-52 Z"/>`;
    if (d.fur) s += `<path d="M${sx * 14},-58 L${sx * 25},-58" stroke="#6a4424" stroke-width="4"/>`;
    else s += `<path d="M${sx * 13},-55 L${sx * 25},-55" stroke="${d.trim || '#fbf8f1'}" stroke-width="3"/>`;
    s += `<g class="p-v${side}" opacity="0"><rect ${OUT} fill="${d.skin}" x="${x - 4.5}" y="-46" width="3.6" height="13" rx="1.8" transform="rotate(${sx * -14} ${x - 2.7} -46)"/>
      <rect ${OUT} fill="${d.skin}" x="${x + .9}" y="-46" width="3.6" height="13" rx="1.8" transform="rotate(${sx * 14} ${x + 2.7} -46)"/></g>`;
    s += `<circle ${OUT} fill="${d.skin}" cx="${x}" cy="-47" r="5.6"/>`;
    if (d._prop && d._propArm === side) s += prop(d._prop, x);
    return s;
  }
  function prop(p, x) {
    const t = `transform="translate(${x} -47)"`;
    switch (p) {
      case 'basket': return `<g ${t}><path d="M-8,0 Q0,-12 8,0" stroke="#7a5a2a" stroke-width="2.4" fill="none"/><path ${OUT} fill="#c9a066" d="M-11,2 L11,2 L8,16 L-8,16 Z"/><path d="M-9,7 L9,7 M-8,11 L8,11" stroke="#8a6a3a"/><circle cx="-3" cy="0" r="3" fill="#7a4e2a"/><circle cx="3" cy="-1" r="3" fill="#6a4424"/></g>`;
      case 'wheat': return `<g ${t}><g transform="rotate(-30)">${[-4, 0, 4].map(a => `<path d="M${a},4 L${a * 1.6},-30" stroke="#b8892a" stroke-width="1.6"/>${[0, 1, 2, 3].map(k => `<ellipse cx="${a * 1.6 - 1}" cy="${-30 + k * 5}" rx="2.6" ry="4" fill="#e8b84a" stroke="#a07a1a" stroke-width=".8"/>`).join('')}`).join('')}</g></g>`;
      case 'lantern': return `<g ${t}><path d="M0,2 L0,8" stroke="#5a4a2a" stroke-width="2"/><rect ${OUT} fill="#b8862e" x="-7" y="8" width="14" height="4" rx="1"/><rect class="glow" x="-6" y="12" width="12" height="15" rx="3" fill="#ffe38a" stroke="#b8862e" stroke-width="2"/><rect ${OUT} fill="#b8862e" x="-7" y="27" width="14" height="4" rx="1"/></g>`;
      case 'scepter': return `<g ${t}><path d="M0,-6 L4,26" stroke="#b8862e" stroke-width="4" stroke-linecap="round"/><circle ${OUT} fill="#e8b84a" cx="-1" cy="-9" r="6"/><circle cx="-3" cy="-11" r="1.6" fill="#fff8"/></g>`;
      case 'bow': return `<g ${t}><path d="M2,-28 Q-16,0 2,28" stroke="#7a4a22" stroke-width="3.4" fill="none"/><path d="M2,-28 L2,28" stroke="#ddd" stroke-width="1"/></g>`;
      case 'sword': return `<g ${t}><path d="M-2,2 L-14,30 L-10,32 L2,4 Z" fill="#e8c35a" stroke="#8a6a1a" stroke-width="1.2"/><rect x="-5" y="-1" width="10" height="4" rx="1" fill="#6a4424"/></g>`;
      case 'staff': return `<g ${t}><path d="M2,-26 L-2,46" stroke="#7a5432" stroke-width="4.5" stroke-linecap="round"/><path d="M2,-22 q6,-2 8,4" stroke="#5a7a3a" stroke-width="2" fill="none"/></g>`;
      case 'silk': return `<g ${t}><rect ${OUT} fill="#f6efe0" x="-12" y="2" width="24" height="14" rx="4"/><ellipse cx="-12" cy="9" rx="3" ry="7" fill="#e5d8bc" stroke="#33261d" stroke-width="1.2"/><path d="M-6,4 L-6,14 M2,4 L2,14" stroke="#d8c9a6"/></g>`;
      case 'flower': return `<g ${t}><path d="M0,2 L0,-18" stroke="#3a7a3a" stroke-width="2"/>${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-24" rx="3.4" ry="5" fill="#f49ab8" transform="rotate(${a} 0 -20)"/>`).join('')}<circle cx="0" cy="-20" r="2.6" fill="#ffd34a"/></g>`;
      case 'seeds': return `<g ${t}><path ${OUT} fill="#c9a066" d="M-9,0 Q-12,16 0,17 Q12,16 9,0 Q0,4 -9,0 Z"/><path d="M-6,0 L6,0" stroke="#7a5a2a" stroke-width="2"/><circle cx="-2" cy="-2" r="2" fill="#e8b84a"/><circle cx="2" cy="-3" r="2" fill="#d9a83a"/></g>`;
      default: return '';
    }
  }
  function headSVG(d, id) {
    let s = `<circle ${OUT} fill="${d.skin}" cx="-33" cy="-106" r="6.5"/><circle ${OUT} fill="${d.skin}" cx="33" cy="-106" r="6.5"/>
      <ellipse ${OUT} fill="${d.skin}" cx="0" cy="-112" rx="34" ry="31"/>`;
    if (d.wrinkles) s += `<path d="M-11,-127 q11,-4 22,0 M-8,-123 q8,-3 16,0" stroke="#d2a98c" stroke-width="1.3" fill="none"/>`;
    s += hairFront(d);
    if (d.headband) s += `<path ${OUT} fill="${d.headband === 'gold' ? '#c9a24a' : '#b9a27a'}" d="M-34,-123 Q0,-137 34,-123 L34,-115 Q0,-128 -34,-115 Z"/>${d.headband === 'gold' ? '<circle cx="0" cy="-125" r="4" fill="#e8c35a" stroke="#8a6a1a"/>' : ''}`;
    if (d.bonepin) s += `<path d="M-17,-152 L17,-152" stroke="#f1ead8" stroke-width="3.4" stroke-linecap="round"/><circle cx="-17" cy="-152" r="2.6" fill="#f1ead8"/><circle cx="17" cy="-152" r="2.6" fill="#f1ead8"/>`;
    if (d.crown) s += `<path ${OUT} fill="#d9a83a" d="M-15,-138 L-18,-160 L-8,-151 L0,-166 L8,-151 L18,-160 L15,-138 Z"/>
      <circle cx="0" cy="-152" r="3.4" fill="#3a9a7a"/><circle cx="-11" cy="-146" r="2.2" fill="#c8302e"/><circle cx="11" cy="-146" r="2.2" fill="#c8302e"/>
      <g class="p-tassel"><path d="M-17,-140 L-21,-124 M17,-140 L21,-124" stroke="#3a9a7a" stroke-width="2"/><circle cx="-21" cy="-123" r="2.4" fill="#c8302e"/><circle cx="21" cy="-123" r="2.4" fill="#c8302e"/></g>`;
    if (d.flower) s += `<g transform="translate(-22 -134)"><path d="M0,0 l-8,-4 M0,0 l-6,4" stroke="#4a8a4a" stroke-width="2"/>${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-4" rx="3" ry="4" fill="#f6b6c8" transform="rotate(${a})"/>`).join('')}<circle r="2" fill="#ffd34a"/>
      <g transform="translate(9 -4) scale(.7)">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-4" rx="3" ry="4" fill="#a8d8f0" transform="rotate(${a})"/>`).join('')}<circle r="2" fill="#fff"/></g></g>`;
    // 눈: 흰자 + 눈동자 + 눈꺼풀
    for (const [side, ex] of [['L', -13], ['R', 13]]) {
      s += `<clipPath id="ec${id}${side}"><ellipse cx="${ex}" cy="-107" rx="9" ry="10"/></clipPath>
        <g class="p-eye${side}"><g clip-path="url(#ec${id}${side})"><ellipse cx="${ex}" cy="-107" rx="9" ry="10" fill="#fff"/>
        <g class="p-pupil${side}"><circle cx="${ex}" cy="-106" r="6.8" fill="#1c1c22"/><circle cx="${ex - 2.4}" cy="-109" r="2.4" fill="#fff"/><circle cx="${ex + 2.2}" cy="-103.5" r="1.1" fill="#fff"/></g>
        <rect class="p-lid${side}" x="${ex - 11}" y="-118" width="22" height="22" fill="${d.skin}"/></g>
        <ellipse class="p-rim${side}" cx="${ex}" cy="-107" rx="9" ry="10" fill="none" stroke="#1c1c22" stroke-width="2"/></g>
        <path class="p-shut${side}" d="M${ex - 8},-107 Q${ex},-102 ${ex + 8},-107" stroke="#1c1c22" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0"/>`;
    }
    const browY = d.hairStyle === 'boy' || d.hairStyle === 'topknot' ? -121 : -122;
    s += `<path class="p-browL" d="M-19,${browY} Q-13,${browY - 3} -7,${browY}" stroke="${d.hair === '#d8d9de' || d.hair === '#c9d3dc' ? '#9a9aa2' : '#2a2018'}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path class="p-browR" d="M7,${browY} Q13,${browY - 3} 19,${browY}" stroke="${d.hair === '#d8d9de' || d.hair === '#c9d3dc' ? '#9a9aa2' : '#2a2018'}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <ellipse cx="-22" cy="-95" rx="6.5" ry="4" fill="#f49a9a" opacity=".55"/><ellipse cx="22" cy="-95" rx="6.5" ry="4" fill="#f49a9a" opacity=".55"/>`;
    if (d.beard) s += `<path ${OUT} fill="#2a2018" d="M-17,-98 Q-15,-78 0,-74 Q15,-78 17,-98 Q8,-89 0,-90 Q-8,-89 -17,-98 Z"/>`;
    s += `<path class="p-mouth" d="M-6,-92 Q0,-87 6,-92" stroke="#33261d" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
    return s;
  }
  function scarf(d) {
    if (!d.scarf) return '';
    return `<path fill="${d.scarf}" opacity=".85" d="M-16,-80 C-36,-82 -54,-64 -66,-40 C-60,-60 -46,-70 -24,-72 Z"/><path fill="${d.scarf}" opacity=".85" d="M16,-80 C36,-82 56,-68 70,-46 C60,-62 46,-70 24,-72 Z"/>`;
  }

  /* 한 사람의 전신 SVG (부위마다 g 그룹) */
  function figureSVG(d, id) {
    const [legL, legR] = legs(d);
    return `<ellipse cx="0" cy="0" rx="${24 * (d.flare || 1)}" ry="5" fill="rgba(0,0,0,.2)"/>
      <g class="p-body">
        <g class="p-hairback">${hairBack(d)}</g>
        <g class="p-scarf">${scarf(d)}</g>
        <g class="p-legL">${legL}</g><g class="p-legR">${legR}</g>
        <g class="p-skirt">${skirt(d)}</g>
        <g class="p-torso">${torso(d)}<g class="p-goreum">${goreum(d)}</g></g>
        <g class="p-armL">${arm(d, 'L')}</g><g class="p-armR">${arm(d, 'R')}</g>
        <g class="p-head">${headSVG(d, id)}</g>
      </g>`;
  }

  /* 팔 자세 (도). 왼팔은 +가 바깥쪽, 오른팔은 -가 바깥쪽 */
  const POSES = {
    idle: [8, -8], v: [8, -148], vL: [148, -8], wave: [8, -150], up: [150, -150], point: [8, -95], pointL: [95, -8],
    pour: [42, -42], hold: [-18, 18], shoot: [-92, -40], out: [60, -60], down: [2, -2], pat: [8, -120]
  };
  const MOUTH = {
    neutral: ['M-6,-92 Q0,-87 6,-92', 'none'],
    smile: ['M-7,-93 Q0,-85 7,-93', 'none'],
    happy: ['M-8,-94 Q0,-80 8,-94 Q0,-91 -8,-94 Z', '#b8433f'],
    talk: ['M-6,-93 Q0,-84 6,-93 Q0,-90 -6,-93 Z', '#b8433f'],
    wow: ['M-4,-91 a4,5 0 1,0 8,0 a4,5 0 1,0 -8,0', '#b8433f'],
    sad: ['M-6,-87 Q0,-92 6,-87', 'none'],
    stern: ['M-6,-90 L6,-90', 'none']
  };
  MOUTH.laugh = MOUTH.happy; MOUTH.sleep = MOUTH.neutral;

  class Figure {
    constructor(g, d, ox, s, phase) {
      this.g = g; this.d = d; this.ox = ox; this.s = s; this.ph = phase * 6.283;
      const q = c => g.querySelector('.p-' + c);
      Object.assign(this, {
        body: q('body'), hairback: q('hairback'), scarf: q('scarf'), legL: q('legL'), legR: q('legR'), skirt: q('skirt'), torso: q('torso'),
        goreum: q('goreum'), armL: q('armL'), armR: q('armR'), head: q('head'), pupilL: q('pupilL'), pupilR: q('pupilR'),
        lidL: q('lidL'), lidR: q('lidR'), rimL: q('rimL'), rimR: q('rimR'), shutL: q('shutL'), shutR: q('shutR'),
        mouth: q('mouth'), browL: q('browL'), browR: q('browR'), vL: q('vL'), vR: q('vR'), tassel: q('tassel'), tuft: q('tuft')
      });
      this.aL = 8; this.aR = -8; this.px = 0; this.py = 0; this.blinkAt = performance.now() + 1500 + Math.random() * 3000; this.blinkT = -1;
      this.mouthKey = '';
    }
  }

  class Inst {
    constructor(key, opt = {}) {
      const def = CHAR[key];
      this.key = key; this.opt = opt; this.id = ++uid;
      this.walking = false; this.facing = opt.facing || 1; this.talking = false; this.wind = 1;
      this._pose = 'idle'; this._poseSide = ''; this._expr = opt.expr || 'smile'; this._exprUntil = 0; this.baseExpr = this._expr;
      this.lookMode = 'idle'; this.lookFn = null; this.glanceAt = 0; this.glance = [0, 0]; this.hoverT = 0;
      this.t0 = performance.now(); this.wp = 0; this.visible = true; this.seen = false; this.frame = 0; this.sleep = false;
      const S = (def.scale || 1);
      const members = def.group ? def.group.map(m => ({ d: CHAR[m.def], x: m.x * S, s: m.s * S, phase: m.phase })) : [{ d: def, x: 0, s: S, phase: Math.random() }];
      // 보이는 범위 (viewBox)
      let x0 = Infinity, x1 = -Infinity, ys = 0;
      members.forEach(m => { x0 = Math.min(x0, m.x - 72 * m.s); x1 = Math.max(x1, m.x + 72 * m.s); ys = Math.max(ys, m.s); });
      this.vb = opt.bust ? { x: -46 * ys, y: -160 * ys, w: 92 * ys, h: 92 * ys } : { x: x0, y: -180 * ys, w: x1 - x0, h: 188 * ys };
      this.unitH = this.vb.h / 188; this.footFrac = -this.vb.y / this.vb.h;
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', `${this.vb.x} ${this.vb.y} ${this.vb.w} ${this.vb.h}`);
      svg.setAttribute('class', 'rig' + (opt.cls ? ' ' + opt.cls : ''));
      svg.setAttribute('aria-hidden', 'true');
      svg.style.aspectRatio = `${this.vb.w} / ${this.vb.h}`;
      if (opt.k) svg.style.height = (this.vb.h * opt.k) + 'px';
      let html = '';
      members.forEach((m, i) => {
        const d = Object.assign({}, m.d, { _prop: opt.prop !== undefined ? opt.prop : m.d.prop, _propArm: opt.propArm || m.d.propArm });
        html += `<g class="fig" data-i="${i}">${figureSVG(d, this.id + '_' + i)}</g>`;
      });
      if (def.wind || opt.windfx) html += `<g class="windfx">${[[-70, -150], [-60, -90], [-80, -40], [20, -130]].map(([x, y], i) => `<path d="M${x},${y} q20,-12 40,0 t40,0 t40,0" style="animation-delay:${-i * .7}s"/>`).join('')}</g>`;
      svg.innerHTML = html;
      this.el = svg;
      this.figs = members.map((m, i) => new Figure(svg.querySelector(`.fig[data-i="${i}"]`), m.d, m.x, m.s, m.phase));
      this.speed = members[0].d.speed || 1; this.windy = members[0].d.windy || 1;
      rigs.add(this);
      this.apply(performance.now(), 0);
    }
    pose(name, side) { this._pose = name; return this; }
    expr(name, ms) { if (ms) { this._expr = name; this._exprUntil = performance.now() + ms; } else { this.baseExpr = name; this._expr = name; this._exprUntil = 0; } return this; }
    look(mode, fn) { this.lookMode = mode; this.lookFn = fn || null; return this; }
    blink() { this.figs.forEach(f => { f.blinkT = performance.now(); }); }
    destroy() { rigs.delete(this); this.el.remove(); }
    headClient(rect, f) {
      const fx = (f.ox - this.vb.x) / this.vb.w, fy = (-108 * f.s - this.vb.y) / this.vb.h;
      return { x: rect.left + fx * rect.width, y: rect.top + fy * rect.height, r: rect.width / this.vb.w };
    }
    /* 매 프레임 */
    apply(now, dt) {
      const t = (now - this.t0) / 1000, sp = this.speed, w = this.windy * this.wind;
      if (this.walking) this.wp += dt * 11; else this.wp = this.wp % (Math.PI * 2) * 0.9;
      const walkAmt = this.walking ? 1 : 0;
      if (this._exprUntil && now > this._exprUntil) { this._expr = this.baseExpr; this._exprUntil = 0; }
      // 눈 따라가기 목표
      let tgt = null, rect = null;
      if (this.lookMode !== 'idle' && this.lookMode !== 'front') {
        rect = this.el.getBoundingClientRect();
        if (this.lookMode === 'pointer') {
          const age = now - ptr.t;
          if (ptr.t > 0 && (ptr.type === 'mouse' ? age < 8000 : age < 2500)) tgt = { x: ptr.x, y: ptr.y };
          else if (this.lookFn) tgt = this.lookFn();
          // 커서가 오래 머물면 웃는 얼굴
          const over = ptr.type === 'mouse' && age < 8000 && ptr.x > rect.left && ptr.x < rect.right && ptr.y > rect.top && ptr.y < rect.bottom;
          this.hoverT = over ? this.hoverT + dt : 0;
          if (this.hoverT > 1.1 && !this._exprUntil) this.expr('happy', 900);
        } else if (this.lookFn) tgt = this.lookFn();
      }
      if (this.lookMode === 'idle' && now > this.glanceAt) {
        this.glanceAt = now + 1800 + Math.random() * 2600;
        this.glance = Math.random() < .45 ? [0, 0] : [(Math.random() * 2 - 1) * 2.6, (Math.random() * 2 - 1) * 1.6];
      }
      const pose = POSES[this._pose] || POSES.idle, ex = MOUTH[this.talking ? ((t * 7 | 0) % 2 ? 'talk' : 'smile') : this._expr] || MOUTH.smile;
      const k = Math.min(1, dt * 9);
      this.figs.forEach((f, fi) => {
        const ph = f.ph, br = Math.sin(t * 6.283 / 2.6 * sp + ph);
        // 눈동자 목표
        let tx = 0, ty = 0;
        if (tgt && rect) {
          const h = this.headClient(rect, f), dx = tgt.x - h.x, dy = tgt.y - h.y, dist = Math.hypot(dx, dy) || 1;
          const m = Math.min(1, dist / 90);
          tx = dx / dist * 3 * m * this.facing; ty = dy / dist * 2.6 * m;
        } else if (this.lookMode === 'idle') { tx = this.glance[0]; ty = this.glance[1]; }
        f.px = lerp(f.px, clamp(tx, -3, 3), k * .9); f.py = lerp(f.py, clamp(ty, -2.6, 2.6), k * .9);
        // 깜빡임
        let lid = 0;
        if (now > f.blinkAt) { f.blinkT = now; f.blinkAt = now + 3000 + Math.random() * 2000 + fi * 300; }
        if (f.blinkT > 0) { const bt = (now - f.blinkT) / 150; lid = bt < 1 ? Math.sin(bt * Math.PI) : 0; if (bt >= 1) f.blinkT = -1; }
        const shut = this._expr === 'laugh' || this._expr === 'sleep';
        if (shut) lid = 1;
        // 팔 자세
        let tL = pose[0], tR = pose[1];
        f.aL = lerp(f.aL, tL, k); f.aR = lerp(f.aR, tR, k);
        const waveA = this._pose === 'wave' ? Math.sin(t * 9) * 16 : 0, swing = Math.sin(this.wp) * 26 * walkAmt;
        const aL = f.aL + Math.sin(t * 1.3 * sp + ph) * 2.4 + (this._pose === 'idle' || this._pose === 'down' ? swing : 0) + (this._pose === 'up' ? Math.sin(t * 7) * 8 : 0);
        const aR = f.aR - Math.sin(t * 1.1 * sp + ph + 1) * 2.4 + waveA - (this._pose === 'idle' || this._pose === 'down' ? swing : 0) - (this._pose === 'up' ? Math.sin(t * 7 + 1) * 8 : 0);
        const bounce = -Math.abs(Math.sin(this.wp)) * 4.5 * walkAmt + (this._pose === 'up' ? -Math.abs(Math.sin(t * 7)) * 3 : 0);
        const legA = Math.sin(this.wp) * 24 * walkAmt;
        const set = (el, v) => { if (el) el.setAttribute('transform', v); };
        f.g.setAttribute('transform', `translate(${f.ox} 0) scale(${f.s * this.facing} ${f.s})`);
        set(f.body, `translate(0 ${bounce.toFixed(2)})`);
        set(f.torso, `translate(0 -54) scale(1 ${(1 + br * .022).toFixed(4)}) translate(0 54)`);
        set(f.head, `translate(0 ${(-br * 1.1).toFixed(2)}) rotate(${(Math.sin(t * .8 * sp + ph) * 2 + f.px * .8).toFixed(2)} 0 -84)`);
        set(f.hairback, `translate(0 ${(-br * 1.1).toFixed(2)}) rotate(${(Math.sin(t * 1.6 * sp + ph + 1) * 3.2 * w + legA * .12).toFixed(2)} 0 -100)`);
        set(f.scarf, `rotate(${(Math.sin(t * 1.9 + ph) * 7 * w).toFixed(2)} 0 -78) scale(${(1 + Math.sin(t * 2.6 + ph) * .08 * w).toFixed(3)} 1)`);
        set(f.armL, `translate(0 ${(-br * .6).toFixed(2)}) rotate(${aL.toFixed(2)} -17 -79)`);
        set(f.armR, `translate(0 ${(-br * .6).toFixed(2)}) rotate(${aR.toFixed(2)} 17 -79)`);
        set(f.legL, `rotate(${legA.toFixed(2)} -9 -54)`);
        set(f.legR, `rotate(${(-legA).toFixed(2)} 9 -54)`);
        const sk = (Math.sin(t * 1.7 * sp + ph) * 3 + Math.sin(t * 2.9 * sp + ph + 1.3) * 1.5) * w + Math.sin(this.wp) * 5 * walkAmt;
        set(f.skirt, `translate(0 -62) skewX(${sk.toFixed(2)}) scale(${(1 + Math.sin(t * 1.3 * sp + ph) * .025 * w).toFixed(4)} 1) translate(0 62)`);
        set(f.goreum, `rotate(${(Math.sin(t * 2.3 * sp + ph + .5) * 9 * w + Math.sin(this.wp) * 10 * walkAmt).toFixed(2)} 4 -70)`);
        set(f.tassel, `rotate(${(Math.sin(t * 2 + ph) * 6).toFixed(2)} 0 -140)`);
        set(f.tuft, `rotate(${(Math.sin(t * 3 + ph) * 8 * w).toFixed(2)} 0 -146)`);
        set(f.pupilL, `translate(${f.px.toFixed(2)} ${f.py.toFixed(2)})`); set(f.pupilR, `translate(${f.px.toFixed(2)} ${f.py.toFixed(2)})`);
        const lidS = `translate(0 -118) scale(1 ${lid.toFixed(3)}) translate(0 118)`;
        set(f.lidL, lidS); set(f.lidR, lidS);
        const closed = lid > .75;
        [f.rimL, f.rimR].forEach(r => r && r.setAttribute('opacity', closed ? 0 : 1));
        [f.shutL, f.shutR].forEach((r, i) => { if (!r) return; r.setAttribute('opacity', closed ? 1 : 0); const ex2 = i ? 13 : -13; r.setAttribute('d', this._expr === 'laugh' ? `M${ex2 - 8},-104 Q${ex2},-113 ${ex2 + 8},-104` : `M${ex2 - 8},-107 Q${ex2},-102 ${ex2 + 8},-107`); });
        [f.vL, f.vR].forEach((v, i) => v && v.setAttribute('opacity', (this._pose === 'v' && i === 1) || (this._pose === 'vL' && i === 0) ? 1 : 0));
        const mk = ex[0] + ex[1];
        if (f.mouthKey !== mk) { f.mouth.setAttribute('d', ex[0]); f.mouth.setAttribute('fill', ex[1]); f.mouthKey = mk; }
        const sad = this._expr === 'sad', stern = this._expr === 'stern';
        set(f.browL, sad ? 'rotate(-12 -13 -121)' : stern ? 'rotate(14 -13 -121)' : '');
        set(f.browR, sad ? 'rotate(12 13 -121)' : stern ? 'rotate(-14 13 -121)' : '');
      });
    }
  }

  /* 한 번의 requestAnimationFrame으로 모든 캐릭터를 움직인다. 안 보이는 캐릭터는 건너뛴다. */
  let last = performance.now();
  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    rigs.forEach(r => {
      if (++r.frame % 15 === 1) {
        const on = r.el.isConnected;
        if (on) r.seen = true; else if (r.seen) { rigs.delete(r); return; }
        r.visible = on && !!r.el.closest('.screen.on');
      }
      if (r.visible) r.apply(now, dt);
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  return { create: (key, opt) => new Inst(key, opt), ptr };
})();
