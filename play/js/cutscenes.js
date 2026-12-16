/* 이야기 애니메이션: 타임라인으로 움직이는 컷신
   한 장면(beat) = 배경 + 등장인물 + 소품 + 시간표(run) + 자막(cap).
   run(s) 안에서 s.at(초, 함수)로 시간표를 짜고, 카메라(s.cam)로 확대·이동한다.
   탭하면 다음 장면, [건너뛰기]는 끝까지 넘긴다. */
const Cut = (() => {
  'use strict';
  const stageEl = document.getElementById('stage'), dotsEl = document.getElementById('animDots');
  const AR = { halla: 300 / 140, oreum: 64 / 28, soilPile: 60 / 24, silkPile: 80 / 36, bridgeStone: 40 / 16, box: 80 / 52, arrow: 40 / 12, house: 60 / 44, stone3: 48 / 40, hole: 3, sprout: 28 / 42, seaweed: 28 / 62, table: 100 / 32, drum: 48 / 32, strawBoat: 60 / 34, shrineTree: 100 / 124 };
  let beats = [], idx = 0, ctx = null, resolve = null, cur = null;

  function play(list, c) {
    beats = list; ctx = c; idx = 0;
    stageEl.innerHTML = ''; dotsEl.innerHTML = list.map(() => '<i></i>').join('');
    return new Promise(res => { resolve = res; draw(); });
  }

  function retire(sc) {
    if (!sc) return;
    sc.timers.forEach(t => { clearTimeout(t); clearInterval(t); });
    sc.el.classList.remove('on');
    setTimeout(() => { sc.rigs.forEach(r => r.destroy()); sc.el.remove(); }, 750);
  }

  function draw() {
    retire(cur);
    const b = beats[idx];
    const el = document.createElement('div'); el.className = 'cs';
    el.innerHTML = `<div class="cs-cam"><div class="cs-bg">${b.bg}</div><div class="cs-night"></div><div class="cs-act"></div></div><p class="cap">${esc(ctx.fill(b.cap))}</p>`;
    stageEl.appendChild(el);
    const sc = { el, timers: [], rigs: [] };
    cur = sc;
    const s = api(sc);
    try { b.run(s); } catch (e) { console.error(e); }
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
    [...dotsEl.children].forEach((d, i) => d.classList.toggle('on', i === idx));
    sc.timers.push(setTimeout(next, (b.dur || 7) * 1000));
  }
  function next() { if (!resolve) return; idx++; if (idx >= beats.length) end(); else draw(); }
  function end() { const r = resolve; resolve = null; retire(cur); cur = null; r && r(); }
  stageEl.addEventListener('click', () => { if (ctx && ctx.tap) ctx.tap(); next(); });
  document.getElementById('btnSkip').addEventListener('click', e => { e.stopPropagation(); end(); });
  const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  /* ---------- 장면 안에서 쓰는 도구 ---------- */
  function api(sc) {
    const cam = sc.el.querySelector('.cs-cam'), act = sc.el.querySelector('.cs-act'), night = sc.el.querySelector('.cs-night');
    let camState = { z: 1, x: 50, y: 50 };
    /* 자막이 아래를 가리므로 장면 전체를 조금 위로 올려 놓는다 */
    const Y = y => y * .95;
    const s = {};
    s.at = (sec, fn) => { sc.timers.push(setTimeout(() => { try { fn(); } catch (e) { console.error(e); } }, sec * 1000)); };
    s.every = (sec, from, to, fn) => { for (let t = from; t <= to + 1e-6; t += sec) s.at(t, () => fn(t)); };

    function node(x, y, z) {
      const n = document.createElement('div'); n.className = 'cs-n';
      n.style.left = x + '%'; n.style.top = Y(y) + '%'; n.style.zIndex = z !== undefined ? z : Math.round(y * 10);
      const inner = document.createElement('div'); inner.className = 'cs-in'; n.appendChild(inner);
      act.appendChild(n);
      return { n, inner };
    }
    function moveNode(o, x, y, ms, ease = 'ease-in-out') {
      const from = { left: o.n.style.left, top: o.n.style.top }, to = { left: x + '%', top: Y(y) + '%' };
      o.n.animate([from, to], { duration: ms, easing: ease, fill: 'forwards' });
      o.n.style.left = to.left; o.n.style.top = to.top; o.x = x; o.y = y;
      setTimeout(() => { o.n.style.zIndex = o.z !== undefined ? o.z : Math.round(y * 10); }, ms / 2);
    }

    /* 등장인물: key는 CHAR 이름, h는 화면 높이 대비 크기(%) */
    s.actor = (key, x, y, h = 20, opt = {}) => {
      const o = node(x, y, opt.z); o.x = x; o.y = y; o.z = opt.z;
      const rig = Rig.create(key, { prop: opt.prop, propArm: opt.propArm, expr: opt.expr || 'smile' });
      sc.rigs.push(rig);
      rig.el.style.height = (h * rig.unitH) + 'cqh';
      o.n.classList.add('cs-a'); o.n.style.transform = `translate(-50%, ${-rig.footFrac * 100}%)`;
      if (opt.clip) o.n.style.overflow = 'hidden';
      o.inner.appendChild(rig.el);
      rig.facing = opt.face || (x > 50 ? -1 : 1);
      if (opt.wind) rig.wind = opt.wind;
      const A = {
        rig, el: o.n, inner: o.inner,
        get x() { return o.x; }, get y() { return o.y; },
        move(x2, y2, ms, ease) { if (Math.abs(x2 - o.x) > .5) rig.facing = x2 < o.x ? -1 : 1; rig.walking = true; moveNode(o, x2, y2, ms, ease || 'linear'); s.at(ms / 1000, () => { rig.walking = false; }); return A; },
        fly(x2, y2, ms, ease) { if (Math.abs(x2 - o.x) > .5) rig.facing = x2 < o.x ? -1 : 1; moveNode(o, x2, y2, ms, ease || 'ease-in-out'); return A; },
        anim(kf, op) { const a = o.inner.animate(kf, Object.assign({ fill: 'forwards' }, op)); return a; },
        pose(p) { rig.pose(p); return A; }, expr(e, ms) { rig.expr(e, ms); return A; },
        face(f) { rig.facing = f; return A; },
        lookAt(other) { rig.look('target', () => { const r = (other.el || other).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .3 }; }); return A; },
        lookPt(px, py) { rig.look('target', () => { const r = stageEl.getBoundingClientRect(); return { x: r.left + r.width * px / 100, y: r.top + r.height * py / 100 }; }); return A; },
        hop(n = 1, ms = 420) { o.inner.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-14%)' }, { transform: 'translateY(0)' }], { duration: ms, iterations: n, easing: 'ease-out' }); return A; },
        rise(ms = 1400) { o.n.style.overflow = 'hidden'; o.inner.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: ms, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'backwards' }); return A; },
        fade(to = 0, ms = 600) { o.inner.animate([{ opacity: to ? 0 : 1 }, { opacity: to }], { duration: ms, fill: 'forwards' }); return A; }
      };
      return A;
    };
    s.hero = (x, y, h = 20, opt = {}) => s.actor(ctx.hero, x, y, h, Object.assign({ expr: 'happy' }, opt));
    s.god = (x, y, h = 20, opt = {}) => s.actor(ctx.god.id, x, y, h, opt);

    /* 소품: name은 Art.PROP 이름 또는 'icon:키', w는 화면 너비 대비(%) */
    s.p = (name, x, y, w, opt = {}) => {
      const o = node(x, y, opt.z); o.x = x; o.y = y; o.z = opt.z;
      const [k, arg] = name.split('|');
      const html = k.startsWith('icon:') ? Art.ICON(k.slice(5) + (arg ? ':' + arg : '')) : Art.PROP[k](arg);
      o.n.classList.add('cs-p'); o.n.style.width = w + '%';
      if (opt.hh) o.n.style.height = opt.hh + '%'; else o.n.style.aspectRatio = String(AR[k] || 1);
      o.n.style.transform = opt.center ? 'translate(-50%,-50%)' : opt.top ? 'translate(-50%,0)' : 'translate(-50%,-100%)';
      o.inner.innerHTML = html;
      const P = {
        el: o.n, inner: o.inner,
        move(x2, y2, ms, ease) { moveNode(o, x2, y2, ms, ease); return P; },
        anim(kf, op) { return o.inner.animate(kf, Object.assign({ fill: 'forwards' }, op)); },
        pop(ms = 600) { o.inner.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.18)', offset: .7 }, { transform: 'scale(1)' }], { duration: ms, easing: 'ease-out', fill: 'backwards' }); return P; },
        grow(ms = 1200) { o.inner.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: ms, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'backwards' }); return P; },
        fade(to = 0, ms = 600) { o.inner.animate([{ opacity: to ? 0 : 1 }, { opacity: to }], { duration: ms, fill: 'forwards' }); return P; },
        html(h) { o.inner.innerHTML = h; return P; }
      };
      if (opt.hidden) o.inner.style.opacity = 0;
      return P;
    };
    s.label = (t, x, y) => s.p('label', x, y, 30, { center: true, z: 2000, hh: 6 }).html(Art.PROP.label(t)).pop();

    /* 카메라: z배로 확대하며 (x%, y%)를 중심으로 */
    s.cam = (z, x, y, ms = 0) => {
      const kf = [{ transform: `scale(${camState.z})`, transformOrigin: `${camState.x}% ${camState.y}%` }, { transform: `scale(${z})`, transformOrigin: `${x}% ${y}%` }];
      cam.animate(kf, { duration: Math.max(1, ms), easing: 'ease-in-out', fill: 'forwards' });
      camState = { z, x, y };
    };
    s.shake = (ms = 600) => sc.el.querySelector('.cs-bg').animate([0, 1, 2, 3, 4, 5, 6].map(i => ({ transform: `translate(${i % 2 ? 4 : -4}px, ${i % 3 ? 2 : -2}px)` })).concat([{ transform: 'none' }]), { duration: ms });
    s.night = (op, ms = 1500) => night.animate([{ opacity: getComputedStyle(night).opacity }, { opacity: op }], { duration: ms, fill: 'forwards' });

    /* 효과: 반짝임, 빛 고리, 떨어지는 알갱이, 빛 터짐 */
    function dot(x, y, cls, style) {
      const d = document.createElement('i'); d.className = cls; d.style.left = x + '%'; d.style.top = Y(y) + '%'; d.style.zIndex = 1500;
      Object.assign(d.style, style || {}); act.appendChild(d); return d;
    }
    s.sparkle = (x, y, n = 10, c = '#fff6c8') => {
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, d = dot(x, y, 'cs-spark', { background: c, boxShadow: `0 0 10px ${c}` });
        d.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * 46}px, ${Math.sin(a) * 46}px) scale(.2)`, opacity: 0 }], { duration: 800, easing: 'ease-out', fill: 'forwards' });
        setTimeout(() => d.remove(), 850);
      }
    };
    s.ring = (x, y, c = '#fff6c8', size = 30) => {
      const d = dot(x, y, 'cs-ring', { borderColor: c, width: size + '%', marginLeft: -size / 2 + '%' });
      d.animate([{ transform: 'translateY(-50%) scale(.1)', opacity: 1 }, { transform: 'translateY(-50%) scale(1)', opacity: 0 }], { duration: 1100, easing: 'ease-out', fill: 'forwards' });
      setTimeout(() => d.remove(), 1150);
    };
    s.burst = (x, y, c = '#fff6c8') => {
      const d = dot(x, y, 'cs-burst', { background: `radial-gradient(circle, #fff, ${c} 30%, transparent 70%)` });
      d.animate([{ transform: 'translate(-50%,-50%) scale(.1)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0 }], { duration: 1300, easing: 'ease-out', fill: 'forwards' });
      setTimeout(() => d.remove(), 1350); s.sparkle(x, y, 16, c);
    };
    s.fall = (x, y, o = {}) => {
      const n = o.n || 8, c = o.color || '#8a5a33', dist = o.dist || 18, spread = o.spread || 6;
      for (let i = 0; i < n; i++) {
        const d = dot(x + (Math.random() - .5) * spread, y, 'cs-grain', { background: c, width: (o.size || 9) + 'px', height: (o.size || 9) + 'px' });
        const dx = (o.dx || 0) + (Math.random() - .5) * 20;
        d.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${dx}px, ${dist}cqh)`, opacity: o.keep ? 1 : .2 }], { duration: (o.ms || 900) + Math.random() * 300, delay: i * (o.gap || 60), easing: 'cubic-bezier(.4,0,1,1)', fill: 'both' });
        setTimeout(() => d.remove(), (o.ms || 900) + 400 + i * (o.gap || 60));
      }
    };
    /* 두 점을 잇는 빛줄기 */
    s.line = (x1, y1, x2, y2, c = 'rgba(255,236,160,.9)', ms = 700) => {
      const r = stageEl.getBoundingClientRect(), dx = (x2 - x1) * r.width / 100, dy = (y2 - y1) * r.height / 100;
      const d = dot(x1, y1, 'cs-line', { width: Math.hypot(dx, dy) + 'px', background: `linear-gradient(90deg, ${c}, rgba(255,255,255,.2))`, transform: `rotate(${Math.atan2(dy, dx)}rad)` });
      d.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: ms, fill: 'forwards' });
      return d;
    };
    s.count = (P, from, to, ms, fmt) => {
      const t0 = performance.now();
      const id = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); P.html(Art.PROP.label(fmt(Math.round(from + (to - from) * k)))); if (k >= 1) clearInterval(id); }, 50);
      sc.timers.push(id);
    };
    s.snd = k => ctx.snd && ctx.snd(k);
    return s;
  }

  return { play };
})();

/* ================= 신별 장면 시간표 ================= */
const CUTS = (() => {
  const B = Art.BG;
  const SHRINES = [[24, 37.5], [77.5, 36], [15, 60], [86, 59], [30, 81], [72.5, 86], [50, 70]];
  return {
    seolmundae: {
      anim1: [
        { bg: B.jeju({ halla: false, oreum: false }), cap: '{닉}{가} 모아 온 흙을 설문대할망이 치마폭에 가득 담았다.', run(s) {
          s.cam(1.3, 55, 60); s.cam(1, 50, 55, 6500);
          const g = s.god(62, 74, 30).pose('hold');
          const pile = s.p('soilPile', 61, 63, 20, { z: 999, hidden: true });
          const h = s.hero(-10, 77).move(26, 77, 2000); h.lookAt(g.el);
          s.at(1.4, () => { pile.inner.style.opacity = 1; pile.pop(700); s.sparkle(61, 58, 12, '#e8b84a'); });
          s.at(2.4, () => { h.pose('up'); g.expr('happy', 2500); });
          s.at(4.6, () => h.pose('idle'));
        } },
        { bg: B.jeju({ halla: false, oreum: false }), cap: '할망이 치마폭의 흙을 쏟자 땅이 불끈 솟아 한라산이 되었다. {닉}{은} 눈이 휘둥그레졌다.', run(s) {
          s.cam(1.35, 50, 50); s.cam(1, 50, 50, 6000);
          const halla = s.p('halla', 48, 44, 62, { z: 1 });
          halla.anim([{ transform: 'translateY(60%) scaleY(.05)', opacity: 0 }, { transform: 'translateY(0) scaleY(1)', opacity: 1 }], { duration: 2600, delay: 1300, easing: 'cubic-bezier(.3,1.2,.5,1)', fill: 'both' });
          const g = s.god(78, 76, 30, { face: -1 }).pose('pour');
          s.every(.12, .3, 2.2, () => s.fall(66, 46, { n: 2, dist: 10, dx: -40, spread: 4 }));
          s.at(1.4, () => s.shake(1600));
          const h = s.hero(18, 79); h.lookAt(halla.el);
          s.at(1.6, () => h.expr('wow'));
          s.at(4.2, () => { h.expr('happy'); h.pose('up'); g.pose('idle'); g.expr('happy'); s.sparkle(48, 22, 14); });
        } },
        { bg: B.jeju({ oreum: false }), cap: '치마 구멍으로 흙덩이가 톡톡 떨어질 때마다 오름이 하나씩 생겨났다. {닉}도 신이 나서 뛰어다녔다.', run(s) {
          s.cam(1.25, 75, 60); s.cam(1.25, 28, 60, 6800);
          const g = s.god(96, 73, 28).move(14, 73, 6800);
          const h = s.hero(112, 79).move(32, 79, 7000); h.pose('up');
          [[82, .9], [66, 2.1], [50, 3.3], [36, 4.5], [22, 5.7]].forEach(([x, t]) => {
            s.at(t, () => s.fall(x, 50, { n: 3, dist: 7, spread: 3 }));
            s.at(t + .5, () => { s.p('oreum', x, 57 + (x % 3), 18, { z: 2 }).pop(700); s.sparkle(x, 53, 6, '#c9f0a0'); });
          });
        } }
      ],
      anim2: [
        { bg: B.farm(), cap: '섬 사람들이 집집마다 명주를 모았다. {닉}도 마을을 돌며 명주를 날랐다.', run(s) {
          s.god(74, 72, 30, { face: -1 });
          const pile = s.p('silkPile', 50, 74, 24, { hidden: true });
          s.actor('villager', -12, 76, 17).move(38, 76, 3200);
          s.actor('villager2', 112, 79, 17).move(62, 79, 3000);
          s.hero(-26, 81, 20, { prop: 'silk', propArm: 'R' }).move(28, 81, 3800);
          s.at(3.4, () => { pile.inner.style.opacity = 1; pile.pop(); s.sparkle(50, 68, 10); });
          s.cam(1.1, 50, 70); s.cam(1, 50, 60, 6000);
        } },
        { bg: B.farm(), cap: '모두 세어 보니 아흔아홉 동. 한 동이 모자랐다. {닉}{와} 할망은 아쉬워했다.', run(s) {
          const g = s.god(70, 74, 30, { face: -1 });
          s.p('silkPile', 46, 75, 24);
          const h = s.hero(22, 79); h.lookAt(g.el);
          const lab = s.label('1동', 46, 54);
          s.count(lab, 1, 99, 2600, v => v + '동');
          s.cam(1.35, 46, 62); s.cam(1, 50, 60, 5500);
          s.at(3, () => { lab.html(Art.PROP.label('99 / 100동')); lab.pop(400); g.expr('sad'); g.pose('down'); });
          s.at(3.5, () => h.expr('sad'));
        } },
        { bg: B.jejuCoast({ bridge: true }), cap: '바다 위로 놓이던 다리가 스르르 사라졌다. {닉}{은} 멀어지는 다리를 바라보았다.', run(s) {
          s.cam(1.4, 50, 25); s.cam(1, 50, 45, 6500);
          s.god(72, 72, 30, { face: -1 }).expr('sad').lookPt(40, 20);
          s.hero(30, 76).expr('sad').lookPt(40, 20);
        } }
      ],
      final: [
        { bg: B.jeju({ halla: false }), cap: '할망은 한라산에 걸터앉아 자신이 빚은 제주를 내려다보았다. {닉}도 곁에 앉았다.', run(s) {
          s.cam(1.4, 50, 34); s.cam(1, 50, 50, 6500);
          const g = s.god(50, 50, 28, { z: 1 }); g.lookPt(50, 90);
          s.p('halla', 50, 56, 84, { z: 5 });
          s.hero(64, 76, 13).lookAt(g.el);
        } },
        { bg: B.jeju({ halla: false }), cap: '"{닉아}, 고맙다. 네 덕분에 오름이 360개가 넘게 생겼구나." 할망이 활짝 웃었다.', run(s) {
          s.cam(1, 50, 50); s.cam(1.45, 50, 34, 5000);
          const g = s.god(50, 50, 28, { z: 1 }).expr('happy');
          s.p('halla', 50, 56, 84, { z: 5 });
          const h = s.hero(64, 76, 13); h.lookAt(g.el);
          s.at(1.5, () => { g.pose('wave'); h.pose('wave'); });
        } },
        { bg: B.jeju(), cap: '{닉}{와} 설문대할망의 이야기, 끝.', run(s) {
          s.cam(1.2, 50, 65); s.cam(1, 50, 55, 6500);
          const g = s.god(64, 74, 30, { face: -1 }), h = s.hero(32, 77, 20, { face: 1 });
          h.lookAt(g.el); g.lookAt(h.el);
          s.at(1.8, () => { h.rig.look('front'); g.rig.look('front'); h.pose('vL'); g.pose('v'); g.expr('happy'); s.sparkle(48, 50, 16); });
        } }
      ]
    },

    jacheongbi: {
      anim1: [
        { bg: B.garden(), cap: '자청비와 {닉}{은} 환생꽃 네 송이를 들고 쓰러진 정수남에게 달려갔다.', run(s) {
          const j = s.actor('jeongsunam', 84, 74, 20, { expr: 'sleep' }); j.anim([{ transform: 'rotate(-90deg)' }], { duration: 1 }); j.rig.look('front');
          const g = s.god(-12, 76, 20, { prop: 'flower', propArm: 'R' }).move(36, 76, 2600);
          const h = s.hero(-28, 79).move(18, 79, 3000);
          s.at(3, () => { g.expr('sad'); h.expr('sad'); g.lookAt(j.el); h.lookAt(j.el); });
          s.cam(1, 50, 60); s.cam(1.2, 55, 66, 6500);
        } },
        { bg: B.garden(), cap: '뼈살이꽃, 살살이꽃, 피살이꽃… 꽃을 댈 때마다 따스한 빛이 퍼졌다. {닉}{은} 숨을 죽였다.', run(s) {
          s.cam(1.2, 55, 66);
          const j = s.actor('jeongsunam', 84, 74, 20, { expr: 'sleep' }); j.anim([{ transform: 'rotate(-90deg)' }], { duration: 1 }); j.rig.look('front');
          const g = s.god(36, 76, 20).pose('point'); g.lookAt(j.el);
          const h = s.hero(18, 79).expr('wow'); h.lookAt(j.el);
          [['#f4f1ea', 76, .6], ['#f49ab8', 68, 2.2], ['#e0464a', 60, 3.8]].forEach(([c, x, t]) => s.at(t, () => {
            const f = s.p('icon:flower|' + c, 44, 64, 9, { center: true, z: 1600 }); f.move(x, 70, 900);
            s.at(1, () => { s.ring(x, 70, '#fff3b0', 34); s.sparkle(x, 70, 8); f.fade(0, 500); });
          }));
        } },
        { bg: B.garden(), cap: '마지막 숨살이꽃을 대자 정수남이 눈을 번쩍 뜨고 일어났다! {닉}{와} 자청비는 손뼉을 쳤다.', run(s) {
          s.cam(1.2, 55, 66); s.cam(1, 50, 58, 4000);
          const j = s.actor('jeongsunam', 80, 74, 20, { expr: 'sleep' }); j.anim([{ transform: 'rotate(-90deg)' }], { duration: 1 }); j.rig.look('front');
          const g = s.god(32, 76, 20).pose('point'), h = s.hero(14, 79).expr('wow');
          const f = s.p('icon:flower|#6aa0e0', 40, 64, 9, { center: true, z: 1600 }); f.move(64, 70, 900);
          s.at(1, () => { f.fade(0, 300); s.burst(64, 68, '#bfe0ff'); });
          s.at(1.5, () => { j.anim([{ transform: 'rotate(-90deg)' }, { transform: 'rotate(0deg)' }], { duration: 1100, easing: 'cubic-bezier(.3,1.3,.5,1)' }); j.expr('wow'); j.rig.look('idle'); });
          s.at(3, () => { j.expr('happy'); g.pose('up').expr('happy'); h.pose('up').expr('happy'); s.sparkle(80, 50, 14); });
        } }
      ],
      anim2: [
        { bg: B.farm(), cap: '자청비가 오곡 씨앗을 안고 하늘에서 사뿐히 내려왔다. {닉}{은} 두 팔을 벌려 맞이했다.', run(s) {
          s.p('beam', 58, 0, 24, { top: true, hh: 76, z: 1 }).anim([{ opacity: 0 }, { opacity: 1 }], { duration: 1000 });
          const g = s.god(58, -8, 20, { prop: 'seeds', propArm: 'R' }).fly(58, 74, 3800, 'ease-out');
          const h = s.hero(26, 78).lookAt(g.el);
          s.at(1, () => h.pose('out'));
          s.at(3.9, () => { s.sparkle(58, 70, 14); g.expr('happy'); h.pose('up').expr('happy'); });
          s.cam(1.2, 55, 30); s.cam(1, 50, 55, 4500);
        } },
        { bg: B.farm(), cap: '{닉}{와} 자청비는 돌담 밭마다 씨앗을 고루 뿌렸다.', run(s) {
          const g = s.god(92, 70, 20, { prop: 'seeds', propArm: 'R' }).move(24, 70, 6500).pose('pour');
          const h = s.hero(108, 78).move(40, 78, 6800).pose('pour');
          s.every(.45, .3, 6, t => { s.fall(92 - (68 * t / 6.5), 62, { n: 3, color: '#e8b84a', dist: 6, size: 6 }); s.fall(108 - (68 * t / 6.8), 70, { n: 2, color: '#e8b84a', dist: 6, size: 6 }); });
          s.cam(1.2, 80, 66); s.cam(1.2, 32, 66, 6800);
        } },
        { bg: B.farm(), cap: '씨앗이 닿은 곳마다 싹이 돋더니 물결처럼 자라 올랐다. {닉}{은} 탄성을 질렀다.', run(s) {
          [56, 64, 72, 86].forEach((y, r) => { for (let x = 6; x <= 94; x += 9) { const sp = s.p('sprout', x, y, 8, { z: Math.round(y * 10) - 5 }); sp.anim([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.3)', offset: .6 }, { transform: 'scaleY(1)' }], { duration: 1100, delay: 600 + x * 28 + r * 220, easing: 'ease-out', fill: 'backwards' }); sp.inner.classList.add('sway'); } });
          const h = s.hero(46, 80).expr('wow'), g = s.god(74, 78, 20, { face: -1 });
          s.at(3.6, () => { h.expr('happy').pose('up'); g.expr('happy').pose('wave'); });
          s.cam(1.15, 50, 70); s.cam(1, 50, 60, 6000);
        } }
      ],
      final: [
        { bg: B.farm({ gold: true }), cap: '자청비는 농사를 다스리는 신, 세경신이 되었다. {닉}{은} 황금 들판에서 자청비를 올려다보았다.', run(s) {
          s.p('glow', 54, 54, 70, { center: true, z: 1 });
          const g = s.god(54, 70, 24, { prop: 'wheat', propArm: 'L' }).expr('happy');
          g.anim([{ transform: 'translateY(0)' }, { transform: 'translateY(-6%)' }], { duration: 3000, delay: 800, easing: 'ease-in-out' });
          s.hero(24, 79).lookAt(g.el);
          s.cam(1.3, 54, 50); s.cam(1, 50, 55, 6500);
        } },
        { bg: B.farm({ gold: true }), cap: '문도령은 상세경, 자청비는 중세경, 정수남은 하세경이 되었다고 전한다. {닉}도 고개를 끄덕였다.', run(s) {
          const m = s.actor('mundoryeong', 28, 72, 19), g = s.god(52, 72, 19, { prop: 'wheat', propArm: 'L' }), j = s.actor('jeongsunam', 76, 72, 19);
          s.at(.8, () => s.label('상세경', 28, 40)); s.at(1.6, () => s.label('중세경', 52, 40)); s.at(2.4, () => s.label('하세경', 76, 40));
          const h = s.hero(14, 82, 17); h.lookAt(g.el);
          s.at(3.4, () => h.anim([{ transform: 'rotate(0)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(0)' }], { duration: 600, iterations: 2, fill: 'none' }));
          [m, g, j].forEach(a => a.expr('happy'));
        } },
        { bg: B.farm({ gold: true }), cap: '{닉}{와} 자청비의 이야기, 끝.', run(s) {
          const g = s.god(64, 74, 22, { prop: 'wheat', propArm: 'L', face: -1 }), h = s.hero(34, 77, 20, { face: 1 });
          h.lookAt(g.el); g.lookAt(h.el);
          s.at(1.8, () => { h.rig.look('front'); g.rig.look('front'); h.pose('vL'); g.pose('v'); g.expr('happy'); s.sparkle(50, 50, 16, '#ffe38a'); });
          s.cam(1.2, 50, 65); s.cam(1, 50, 55, 6500);
        } }
      ]
    },

    samsin: {
      anim1: [
        { bg: B.samsaseok(), cap: '땅속 구멍에서 고을나, 양을나, 부을나 세 신인이 솟아올랐다. {닉}{은} 깜짝 놀랐다.', run(s) {
          [[24, 62], [50, 58], [76, 62]].forEach(([x, y], i) => {
            s.p('hole', x, y + 2, 24, { center: true, z: 1 });
            const a = s.actor(['samsinA', 'samsinB', 'samsinC'][i], x, y, 19, { clip: true, prop: null });
            a.inner.style.transform = 'translateY(100%)';
            s.at(.8 + i * 1.1, () => { a.inner.style.transform = ''; a.rise(1300); s.sparkle(x, y - 4, 10, '#e8d9a6'); });
            s.at(4.4, () => { a.el.style.overflow = 'visible'; a.pose('up').expr('laugh'); });
          });
          const h = s.hero(50, 80, 18); s.at(1, () => h.expr('wow')); s.at(4.6, () => h.expr('happy'));
          s.cam(1.3, 50, 60); s.cam(1, 50, 55, 6000);
        } },
        { bg: B.honinji(), cap: '바다에서 커다란 나무 상자가 떠밀려 왔다. {닉}{와} 세 신인이 상자를 열었다.', run(s) {
          const box = s.p('box', 112, 32, 22).move(62, 34, 3200, 'ease-out');
          box.anim([{ transform: 'rotate(-4deg)' }, { transform: 'rotate(4deg)' }], { duration: 900, iterations: 4, direction: 'alternate', fill: 'none' });
          s.god(-24, 58, 17).move(34, 58, 3400);
          s.hero(-12, 74, 18).move(24, 74, 3400);
          s.at(4.6, () => { box.el.querySelector('.lid').animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-28deg) translateY(-6px)' }], { duration: 700, fill: 'forwards' }); s.burst(62, 26, '#ffe9a0'); });
          s.cam(1.2, 60, 40); s.cam(1, 50, 50, 6000);
        } },
        { bg: B.honinji(), cap: '상자 안에서 벽랑국 세 공주와 송아지, 망아지, 오곡 씨앗이 나왔다! {닉}{은} 손뼉을 쳤다.', run(s) {
          const box = s.p('box', 62, 34, 22, { z: 100 }); box.el.querySelector('.lid').style.transform = 'rotate(-28deg) translateY(-6px)';
          ['princess1', 'princess2', 'princess3'].forEach((k, i) => {
            const p = s.actor(k, 56 + i * 7, 30, 15, { z: 90 });
            p.anim([{ transform: 'translateY(40%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 800, delay: 400 + i * 500, fill: 'backwards' });
            s.at(1.8 + i * .4, () => p.move([44, 60, 76][i], [52, 54, 52][i], 1800));
          });
          s.at(2.4, () => s.p('icon:calf', 62, 32, 12, { center: true }).move(28, 70, 2400));
          s.at(2.8, () => s.p('icon:foal', 62, 32, 12, { center: true }).move(84, 72, 2400));
          s.at(3.2, () => { s.p('icon:seed|#e8b84a', 62, 32, 9, { center: true }).move(62, 60, 1200); });
          s.god(22, 56, 16, { face: 1 });
          const h = s.hero(50, 77, 18).expr('wow');
          s.at(3.6, () => { h.expr('happy').pose('up'); });
        } }
      ],
      anim2: [
        { bg: B.samsaseok(), cap: '세 신인이 언덕에 올라 차례로 활시위를 당겼다. {닉}{은} 숨을 죽이고 지켜보았다.', run(s) {
          const xs = [16, 36, 56];
          xs.forEach((x, i) => {
            const a = s.actor(['samsinA', 'samsinB', 'samsinC'][i], x, 62 + (i % 2) * 2, 18, { prop: 'bow', propArm: 'L', face: 1 });
            s.at(1 + i * 1.5, () => a.pose('shoot').expr('stern'));
            s.at(1.6 + i * 1.5, () => { const ar = s.p('arrow', x + 8, 46, 9, { center: true, z: 1500 }); ar.move(118, 6, 1300, 'ease-in'); ar.anim([{ transform: 'rotate(0)' }, { transform: 'rotate(-18deg)' }], { duration: 1300 }); a.pose('idle').expr('laugh', 1200); });
          });
          const h = s.hero(82, 78, 18, { face: -1 }).expr('wow');
          s.at(5.6, () => h.expr('happy'));
          s.cam(1.15, 40, 55); s.cam(1, 50, 50, 6500);
        } },
        { bg: B.samsaseok(), cap: '화살이 날아가 꽂힌 곳마다 마을이 하나씩 생겨났다. {닉}{은} 화살을 따라 달렸다.', run(s) {
          [[20, 60], [50, 56], [80, 62]].forEach(([x, y], i) => {
            s.at(.5 + i * 1.2, () => {
              const ar = s.p('arrow', x - 10, -10, 9, { center: true }); ar.anim([{ transform: 'rotate(70deg)' }], { duration: 1 }); ar.move(x, y - 3, 700, 'ease-in');
              s.at(.75, () => { s.sparkle(x, y, 8, '#e8d9a6'); s.shake(300); });
              s.at(1.2, () => { s.p('house', x - 9, y - 4, 16).pop(); s.p('house', x + 9, y + 2, 16).pop(); });
            });
          });
          s.hero(-6, 79, 18).move(62, 79, 5200);
          s.god(96, 76, 15, { face: -1 });
          s.cam(1.2, 30, 60); s.cam(1.1, 70, 60, 6500);
        } },
        { bg: B.samsaseok(), cap: '첫째 땅, 둘째 땅, 셋째 땅. 일도·이도·삼도라는 이름이 여기서 왔다고 전한다. {닉}{은} 화살이 박혔던 돌, 삼사석을 만져 보았다.', dur: 8, run(s) {
          [[20, 52, '일도'], [50, 48, '이도'], [80, 52, '삼도']].forEach(([x, y, t], i) => { s.p('house', x - 8, y, 15); s.p('house', x + 8, y + 3, 15); s.at(.6 + i * .8, () => s.label(t, x, y - 16)); });
          s.p('stone3', 50, 72, 16);
          const h = s.hero(18, 80, 19).move(40, 76, 2600);
          s.at(2.8, () => h.pose('point').expr('wow'));
          s.at(4.6, () => { h.expr('happy'); s.sparkle(50, 66, 10); });
          s.god(80, 78, 16, { face: -1 });
        } }
      ],
      final: [
        { bg: B.samsaseok(), cap: '세 신인과 세 공주는 씨앗을 뿌리고 소와 말을 길렀다. {닉}도 송아지 등을 쓰다듬었다.', run(s) {
          for (let x = 8; x <= 92; x += 10) s.p('sprout', x, 52, 5).inner.classList.add('sway');
          s.god(26, 62, 16); ['princess1', 'princess2', 'princess3'].forEach((k, i) => s.actor(k, 58 + i * 10, 62 + (i % 2) * 2, 14));
          const c = s.p('icon:calf', 62, 76, 14, { center: true }); c.anim([{ transform: 'translateY(0)' }, { transform: 'translateY(-6%)' }], { duration: 700, iterations: Infinity, direction: 'alternate' });
          s.p('icon:foal', 92, 70, 13, { center: true }).move(78, 70, 5000);
          const h = s.hero(46, 79, 19).pose('pat'); s.at(2, () => h.expr('laugh', 2000));
        } },
        { bg: B.samsaseok(), cap: '이렇게 탐라국이 열렸다. 해가 지자 마을마다 불빛이 하나둘 켜졌다. {닉}{은} 그 빛을 오래 바라보았다.', dur: 8, run(s) {
          const hs = [[14, 44], [32, 40], [52, 42], [70, 38], [86, 44], [24, 56], [76, 56]].map(([x, y]) => [x, y, s.p('house', x, y, 14)]);
          s.at(1, () => s.night(.62, 2500));
          hs.forEach(([x, y, p], i) => s.at(2.6 + i * .5, () => { p.el.querySelector('.win').setAttribute('fill', '#ffd86a'); s.p('glow', x, y - 3, 12, { center: true, z: Math.round(y * 10) + 1 }).pop(500); }));
          s.god(20, 76, 15, { face: 1 }).lookPt(50, 40);
          s.hero(54, 79, 19).lookPt(50, 40);
          s.cam(1, 50, 55); s.cam(1.15, 50, 48, 7500);
        } },
        { bg: B.samsaseok({ night: true }), cap: '{닉}{와} 세 신인의 이야기, 끝.', run(s) {
          s.night(.4, 1);
          [[14, 44], [32, 40], [52, 42], [70, 38], [86, 44]].forEach(([x, y]) => { s.p('house|1', x, y, 14); s.p('glow', x, y - 3, 12, { center: true, z: Math.round(y * 10) + 1 }); });
          const g = s.god(64, 74, 17, { face: -1 }), h = s.hero(28, 77, 20);
          h.lookAt(g.el); g.lookAt(h.el);
          s.at(1.8, () => { h.rig.look('front'); g.rig.look('front'); h.pose('vL'); g.pose('v'); g.expr('laugh'); s.sparkle(46, 50, 16, '#ffe38a'); });
        } }
      ]
    },

    yeongdeung: {
      anim1: [
        { bg: B.haenyeo(), cap: '음력 2월, 영등할망이 바람을 타고 날아왔다. {닉}의 머리카락도 바람에 휘날렸다.', run(s) {
          const g = s.god(112, 16, 20, { face: -1 }).pose('wave');
          g.fly(80, 26, 1800, 'ease-out'); s.at(1.8, () => g.fly(60, 62, 2000, 'ease-in-out'));
          s.at(4, () => g.pose('idle').expr('happy'));
          const h = s.hero(28, 76, 20, { wind: 3.5 }); h.lookAt(g.el); s.at(1, () => h.expr('wow')); s.at(4, () => h.expr('happy').pose('wave'));
          s.cam(1.1, 70, 30); s.cam(1, 50, 50, 5000);
        } },
        { bg: B.sea(), cap: '할망이 바다 위에 씨를 훌훌 뿌렸다. {닉}도 한 줌 함께 뿌렸다.', run(s) {
          const g = s.god(62, 30, 18, { face: -1 }).pose('pour');
          g.anim([{ transform: 'translateY(0)' }, { transform: 'translateY(-5%)' }], { duration: 1400, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
          const h = s.hero(10, 30, 13, { face: 1, wind: 2 }).pose('pour');
          s.every(.35, .4, 5.5, t => { s.fall(54 + Math.sin(t * 3) * 8, 28, { n: 3, color: '#f0e0b0', dist: 50, size: 6, ms: 2200, keep: true }); });
          s.every(.8, .6, 5, () => s.fall(16, 26, { n: 2, color: '#f0e0b0', dist: 50, size: 6, ms: 2200, keep: true }));
          s.at(5.2, () => h.expr('happy'));
        } },
        { bg: B.sea(), cap: '물속에서 소라와 전복이 자라고 미역이 춤추듯 솟아올랐다. {닉}{은} 눈을 반짝였다.', run(s) {
          s.cam(1, 50, 45); s.cam(1.15, 50, 55, 6000);
          s.god(62, 30, 18, { face: -1 }).expr('happy').lookPt(50, 90);
          const h = s.hero(10, 30, 13, { face: 1, wind: 2 }).expr('wow').lookPt(50, 90);
          [[14, .6], [34, 1.2], [58, 1.8], [80, 2.4], [92, 3]].forEach(([x, t]) => s.at(t, () => s.p('seaweed', x, 78, 8).grow(1400)));
          [['conch', 24, 2.2], ['abalone', 46, 2.8], ['conch', 70, 3.4], ['abalone', 88, 4]].forEach(([k, x, t]) => s.at(t, () => { s.p('icon:' + k, x, 78, 9).pop(); s.sparkle(x, 74, 6); }));
          s.at(4.4, () => h.expr('happy'));
        } }
      ],
      anim2: [
        { bg: B.chilmeori(), cap: '칠머리당에 {닉}{가} 모아 온 제물로 굿상이 차려졌다.', run(s) {
          s.p('table', 50, 50, 44);
          ['tteok', 'tangerine', 'fish', 'rice', 'straw'].forEach((k, i) => s.at(.6 + i * .6, () => { const p = s.p('icon:' + k, 33 + i * 8.5, 44, 8); p.anim([{ transform: 'translateY(-200%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.3,1.4,.5,1)' }); }));
          s.actor('villager2', -10, 62, 16).move(20, 62, 2600);
          s.actor('villager', 110, 62, 16).move(80, 62, 2600);
          s.hero(38, 76, 19); s.god(64, 76, 21, { face: -1 });
          s.cam(1.25, 50, 48); s.cam(1, 50, 55, 6000);
        } },
        { bg: B.chilmeori(), cap: '깃발이 펄럭이고 북소리가 울리며 영등굿이 열렸다. {닉}도 장단에 맞춰 어깨를 들썩였다.', run(s) {
          s.p('table', 50, 50, 44);
          const d = s.p('drum', 50, 66, 16);
          d.anim([{ transform: 'scale(1)' }, { transform: 'scale(1.08,.94)' }, { transform: 'scale(1)' }], { duration: 500, iterations: Infinity, fill: 'none' });
          s.every(.5, .2, 6.5, () => s.snd('drum'));
          const v1 = s.actor('villager2', 22, 64, 16).pose('up'), v2 = s.actor('villager', 78, 64, 16).pose('wave');
          s.every(1.2, .6, 6, t => { v1.pose(Math.round(t / 1.2) % 2 ? 'wave' : 'up'); v2.pose(Math.round(t / 1.2) % 2 ? 'up' : 'wave'); });
          const h = s.hero(34, 78, 19).expr('happy'); h.hop(12, 500);
          s.god(68, 77, 21, { face: -1 }).pose('wave').expr('happy');
          s.cam(1.1, 50, 40); s.cam(1.05, 50, 60, 6500);
        } },
        { bg: B.haenyeo(), cap: '짚으로 엮은 작은 배를 바다에 띄우자 바람이 배를 먼바다로 데려갔다. {닉}{은} 손을 흔들었다.', run(s) {
          const b = s.p('strawBoat', 46, 40, 16);
          b.move(74, 14, 6500, 'ease-in'); b.anim([{ transform: 'scale(1) rotate(-3deg)' }, { transform: 'scale(.35) rotate(3deg)' }], { duration: 6500, easing: 'ease-in' });
          const h = s.hero(36, 76, 20, { wind: 2.5 }).pose('wave'); h.lookAt(b.el);
          s.god(62, 74, 21, { face: -1 }).lookAt(b.el);
          s.cam(1, 50, 50); s.cam(1.15, 60, 35, 6500);
        } }
      ],
      final: [
        { bg: B.haenyeo(), cap: '떠날 날, 영등할망이 {닉}에게 다가와 머리를 쓰다듬었다.', run(s) {
          const h = s.hero(38, 76, 19), g = s.god(84, 74, 22, { face: -1 }).move(54, 74, 2600);
          h.lookAt(g.el); g.lookAt(h.el);
          s.at(2.8, () => { g.pose('pat').expr('happy'); h.expr('laugh'); });
          s.cam(1, 50, 55); s.cam(1.35, 46, 60, 6000);
        } },
        { bg: B.haenyeo(), cap: '할망은 바람을 타고 우도를 지나 바다 너머로 떠났다. {닉}{은} 힘껏 손을 흔들었다.', run(s) {
          const g = s.god(54, 74, 22, { face: 1 }).pose('wave');
          s.at(.8, () => { g.fly(86, 12, 5200, 'ease-in'); g.anim([{ transform: 'scale(1)' }, { transform: 'scale(.35)' }], { duration: 5200, easing: 'ease-in' }); });
          const h = s.hero(36, 76, 20, { wind: 3 }).pose('wave'); h.lookAt(g.el);
          s.cam(1, 50, 55); s.cam(1.1, 64, 40, 6000);
        } },
        { bg: B.haenyeo(), cap: '내년 봄 바람이 불면 할망은 또 온다. {닉}{와} 영등할망의 이야기, 끝.', run(s) {
          const g = s.god(74, 18, 8, { face: -1 }).pose('wave');
          g.anim([{ transform: 'translateY(0)' }, { transform: 'translateY(-10%)' }], { duration: 1600, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
          const h = s.hero(40, 77, 21, { wind: 2.5 }); h.lookAt(g.el);
          s.at(2, () => { h.rig.look('front'); h.pose('vL').expr('happy'); s.sparkle(40, 50, 14); });
          s.cam(1.1, 50, 60); s.cam(1, 50, 50, 6500);
        } }
      ]
    },

    baekjudo: {
      anim1: [
        { bg: B.songdang(), cap: '백주또가 {닉}{가} 모아 온 오색 천을 들고 길을 나섰다.', run(s) {
          const g = s.god(50, 56, 20), h = s.hero(30, 74, 19);
          [0, 1, 2].forEach(i => s.at(.4 + i * .4, () => s.p('icon:ribbon', 30, 60, 8, { center: true, z: 1600 }).move(52, 44, 800).fade(0, 900)));
          s.at(1.8, () => { s.sparkle(52, 44, 10); g.expr('happy'); });
          s.at(2.6, () => { g.move(84, 78, 3600); h.move(66, 80, 3800); });
          s.cam(1.15, 48, 50); s.cam(1, 55, 60, 6500);
        } },
        { bg: B.shrines(), cap: '백주또는 마을 당을 하나씩 찾아가 당나무에 표식을 묶었다. {닉}도 함께 걸었다.', dur: 8, run(s) {
          const g = s.god(50, 74, 11), h = s.hero(40, 78, 10);
          const route = [SHRINES[0], SHRINES[1], SHRINES[3]];
          route.forEach(([x, y], i) => {
            s.at(i * 2.3, () => { g.move(x + 4, y + 3, 1800); h.move(x - 3, y + 6, 2000); });
            s.at(i * 2.3 + 1.9, () => { s.p('icon:ribbon', x, y - 4, 7).pop(); s.sparkle(x, y - 6, 8); });
          });
          s.cam(1.1, 50, 50);
        } },
        { bg: B.songdang(), cap: '표식이 묶인 당나무마다 은은한 빛이 감돌았다. {닉}{은} 신기해서 나무를 올려다보았다.', run(s) {
          const gl = s.p('glow', 50, 30, 90, { center: true, z: 1 }); gl.anim([{ opacity: .4 }, { opacity: 1 }], { duration: 1600, iterations: Infinity, direction: 'alternate' });
          s.hero(38, 76, 20).expr('wow').lookPt(50, 22);
          s.god(64, 74, 21, { face: -1 }).lookPt(50, 22);
          s.at(3.5, () => s.sparkle(50, 24, 14));
          s.cam(1.5, 50, 25); s.cam(1, 50, 50, 6000);
        } }
      ],
      anim2: [
        { bg: B.songdang(), cap: '백주또가 아이들을 불러 모았다. {닉}{가} 데려온 아이들이 어머니 곁에 섰다.', run(s) {
          const g = s.god(50, 64, 22).expr('happy');
          [['kid1', -10, 30], ['kid2', -20, 40], ['kid3', 110, 60], ['kid4', 120, 70]].forEach(([k, x0, x], i) => s.actor(k, x0, 74 + (i % 2) * 2, 20).move(x, 74 + (i % 2) * 2, 2600 + i * 300));
          s.hero(14, 78, 19).lookAt(g.el);
          s.cam(1, 50, 55); s.cam(1.1, 50, 60, 6000);
        } },
        { bg: B.shrines(), cap: '빛줄기가 마을 당마다 길을 내자, 아이들이 그 빛을 따라 날아갔다. {닉}{은} 손을 흔들어 배웅했다.', dur: 8, run(s) {
          s.god(50, 64, 14).pose('up').expr('happy');
          const targets = [SHRINES[0], SHRINES[1], SHRINES[2], SHRINES[3]];
          targets.forEach(([x, y], i) => {
            const k = s.actor('kid' + (i + 1), 44 + i * 4, 66, 9);
            s.at(.6 + i * .5, () => s.line(50, 52, x, y - 6));
            s.at(1.4 + i * .9, () => { k.fly(x, y - 2, 1600); k.anim([{ transform: 'scale(1)' }, { transform: 'scale(.6)' }], { duration: 1600 }); k.pose('up'); });
            s.at(3.1 + i * .9, () => s.sparkle(x, y - 6, 8));
          });
          s.hero(34, 80, 13).pose('wave');
        } },
        { bg: B.shrines(), cap: '아이들은 저마다 마을 당에 자리를 잡고 마을을 지키는 신이 되었다. {닉}도 고개 숙여 인사했다.', run(s) {
          SHRINES.slice(0, 4).forEach(([x, y], i) => { s.p('glow', x, y - 8, 18, { center: true, z: 1 }); s.actor('kid' + (i + 1), x, y - 2, 5.4).expr('happy').pose('wave'); });
          s.god(52, 66, 14).expr('happy');
          const h = s.hero(36, 80, 14);
          s.at(2, () => h.anim([{ transform: 'rotate(0)' }, { transform: 'rotate(16deg)' }, { transform: 'rotate(16deg)', offset: .7 }, { transform: 'rotate(0)' }], { duration: 1500, fill: 'none' }));
          s.cam(1, 50, 50); s.cam(1.1, 50, 55, 6000);
        } }
      ],
      final: [
        { bg: B.shrines(), cap: '밤이 되자 제주 곳곳의 당에 하나둘 불이 켜졌다. {닉}{은} 숨을 삼켰다.', run(s) {
          s.at(.4, () => s.night(.65, 2000));
          SHRINES.forEach(([x, y], i) => s.at(1.8 + i * .5, () => s.p('glow', x, y - 8, 22, { center: true, z: 1500 }).pop(500)));
          s.god(56, 74, 14).lookPt(50, 50);
          const h = s.hero(40, 80, 13).expr('wow'); s.at(5, () => h.expr('happy'));
          s.cam(1.1, 50, 55); s.cam(1, 50, 50, 6000);
        } },
        { bg: B.songdang({ night: true }), cap: '백주또는 송당에 남아 아이들이 지키는 마을들을 내려다보며 미소 지었다. {닉}도 따라 웃었다.', run(s) {
          s.night(.45, 1);
          [[16, 30], [84, 32], [14, 64], [86, 66]].forEach(([x, y]) => s.p('glow', x, y, 16, { center: true, z: 2 }));
          const g = s.god(54, 68, 23).expr('happy'), h = s.hero(30, 76, 19);
          h.lookAt(g.el); s.at(2.5, () => h.expr('laugh', 2500));
          s.cam(1, 50, 55); s.cam(1.4, 54, 48, 6000);
        } },
        { bg: B.songdang(), cap: '그래서 백주또는 당신들의 어머니로 불린다. {닉}{와} 백주또의 이야기, 끝.', run(s) {
          const g = s.god(62, 72, 22, { face: -1 }), h = s.hero(34, 75, 20);
          ['kid1', 'kid2', 'kid3', 'kid4'].forEach((k, i) => s.actor(k, [12, 22, 80, 90][i], 80, 13).pose('wave').expr('happy'));
          h.lookAt(g.el); g.lookAt(h.el);
          s.at(1.8, () => { h.rig.look('front'); g.rig.look('front'); h.pose('vL'); g.pose('v'); g.expr('happy'); s.sparkle(48, 48, 16); });
        } }
      ]
    }
  };
})();
