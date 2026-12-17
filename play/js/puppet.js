/* 종이 인형극 이야기 장면
   영상이 없는 이야기 장면을 사진 한 장 대신 종이 인형극으로 움직인다.
   배경(assets/bg) 위에 신·주인공·사람(assets/sp)과 물건(assets/ic)을 오려 붙이고,
   Web Animations API로 걷기, 뛰기, 던지기, 솟아오르기, 빛나기를 시간표대로 움직인다.

   장면 하나 = PUPPET[장면 키] = { bg, night, actors: [...] }
   actor = { a, x, y, h, z, o, s, r, f, loop, steps, w, text }
     a: 'sp:이름' 종이 인형 · 'ic:이름' 물건 · 'hero' 주인공 · 'fx:종류' 효과(beam, glow, ring, burst, label, slot, table, wind)
     x, y: 발밑 위치(9:16 상자 안의 %) · h: 높이(상자 높이의 %) · w: 효과의 너비(%)
     o, s, r, f: 처음 투명도·크기·기울기(도)·방향(-1이면 좌우 뒤집기)
     loop: 늘 하는 몸짓(float, hop, sway, wave, bow, shake, spin, glow)
     steps: [{ t, d, to:[x,y], arc, walk, hop, o, s, r, f, ease }] t초에 시작해 d초 동안
   상자(9:16)는 무대 가운데에 놓여 세로 화면과 넓은 화면에서 같은 구도를 지킨다. */
const Puppet = (() => {
  const SRC = (a, hero) => a === 'hero' ? `${ASSET}sp/${hero}.webp` : `${ASSET}${a.startsWith('sp:') ? 'sp' : 'ic'}/${a.slice(3)}.webp`;
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- 장면 쓰기 도우미 ---------- */
  const A = (a, x, y, h, steps = [], more = {}) => Object.assign({ a, x, y, h, steps }, more);
  const fx = (kind, x, y, w, h, steps = [], more = {}) => Object.assign({ a: 'fx:' + kind, x, y, w, h, steps }, more);
  const label = (text, x, y, t, more = {}) => fx('label', x, y, 0, 6, [{ t, d: .5, o: 1, s: 1, ease: 'cubic-bezier(.3,1.6,.5,1)' }], Object.assign({ text, o: 0, s: .4, z: 30 }, more));
  const end = (t = 3) => label('끝', 50, 20, t, { loop: 'float' });
  /* 들고 가기: 사람과 같은 길로 물건이 머리 위에 붙어 간다 */
  const carry = (item, who, dy = 0, h = 7, more = {}) => {
    const lift = who.h * .62 + dy;
    return A(item, who.x, who.y - lift, h, who.steps.filter(s => s.to).map(s => Object.assign({}, s, { to: [s.to[0], s.to[1] - lift * (s.s || 1)], walk: 0, hop: 0 })), Object.assign({ loop: 'sway' }, more));
  };
  /* 던지기·뿌리기: 같은 물건을 여러 번 포물선으로 던진다 */
  const toss = (items, from, tos, t0, gap, o = {}) => tos.map((to, i) => A([].concat(items)[i % [].concat(items).length], from[0], from[1], o.h || 6,
    [{ t: t0 + i * gap - .01, d: .01, o: 1 }, { t: t0 + i * gap, d: o.d || .9, to, arc: o.arc == null ? 16 : o.arc, r: o.spin ? 360 : 0, ease: 'linear' }]
      .concat(o.stay ? [] : [{ t: t0 + i * gap + (o.d || .9), d: .4, o: 0, s: .5 }]), { o: 0, z: o.z || 20 }));
  /* 솟아오르기: 땅에서 자라나듯 커진다 */
  const grow = (a, x, y, h, t, more = {}) => A(a, x, y, h, [{ t, d: .7, s: 1, o: 1, ease: 'cubic-bezier(.3,1.5,.5,1)' }], Object.assign({ s: 0, o: 0 }, more));
  const pop = (x, y, t, w = 22, color) => fx('burst', x, y, w, 0, [{ t, d: .01, o: 1 }, { t: t + .01, d: .9, s: 1.6, o: 0 }], { o: 0, s: .3, z: 25, color });
  const ring = (x, y, t, w = 26, color) => fx('ring', x, y, w, 0, [{ t, d: .01, o: 1 }, { t: t + .01, d: 1.1, s: 1.8, o: 0 }], { o: 0, s: .2, z: 24, color });
  const glow = (x, y, w, t, more = {}) => fx('glow', x, y, w, 0, [{ t, d: 1, o: 1 }], Object.assign({ o: 0, loop: 'glow', z: 2 }, more));

  /* ---------- 장면 32개 ---------- */
  const S = {};

  /* 설문대할망 */
  S.seolmundae_a1_0 = () => {
    const hero = A('hero', -12, 82, 22, [{ t: .2, d: 2, to: [24, 82], walk: 1 }, { t: 2.3, d: .5, hop: 1 }]);
    return { bg: 'hallaFoot', actors: [
      A('sp:seolmundae', 66, 80, 64, [], { loop: 'sway' }),
      hero, (c => (c.steps.push({ t: 2.5, d: .4, o: 0, s: .4 }), c))(carry('ic:soil', hero, 2, 8)),
      A('ic:soil', 64, 64, 10, [{ t: 2.8, d: 4, s: 1.3, o: 1 }], { s: .2, o: 0, z: 22 }),
      ...toss('ic:soil', [26, 62], [[60, 60], [66, 58], [62, 61], [68, 60], [63, 59]], 2.6, .7, { h: 7, arc: 20 }),
      ring(64, 58, 6.4, 30)
    ] };
  };
  S.seolmundae_a1_2 = () => {
    const xs = [82, 64, 46, 28], ts = [1.2, 3.1, 5, 6.9];
    return { bg: 'jejuField', actors: [
      A('sp:seolmundae', 98, 66, 52, [{ t: 0, d: 8.4, to: [14, 66], walk: 1, ease: 'linear' }], { z: 5 }),
      ...xs.map((x, i) => A('ic:soil', x, 46, 6, [{ t: ts[i] - .01, d: .01, o: 1 }, { t: ts[i], d: .5, to: [x, 80], ease: 'ease-in' }, { t: ts[i] + .5, d: .2, o: 0 }], { o: 0, z: 6 })),
      ...xs.map((x, i) => grow('ic:mound', x, 82, 13 + i, ts[i] + .5, { z: 4 })),
      ...xs.map((x, i) => pop(x, 78, ts[i] + .5, 18, '#d9b98a')),
      A('hero', 20, 88, 20, [{ t: 1.5, d: 1.6, to: [50, 90], walk: 1 }, { t: 3.2, d: .8, hop: 2 }, { t: 4.2, d: 1.6, to: [70, 89], walk: 1, f: -1 }, { t: 6, d: 1, hop: 2 }, { t: 7.2, d: 1.6, to: [40, 90], walk: 1 }], { z: 12 })
    ] };
  };
  S.seolmundae_a2_0 = () => {
    const anak = A('sp:npc_anak', 14, 66, 22, [{ t: .6, d: 2.6, to: [44, 74], walk: 1 }, { t: 3.6, d: 2.4, to: [16, 66], walk: 1, f: -1 }]);
    const elder = A('sp:npc_elder', 86, 64, 22, [{ t: 1.6, d: 2.6, to: [58, 74], walk: 1, f: -1 }, { t: 4.6, d: 2.4, to: [86, 64], walk: 1, f: 1 }]);
    const hero = A('hero', 50, 100, 20, [{ t: 3, d: 2.4, to: [50, 82], walk: 1 }, { t: 5.6, d: .6, hop: 1 }]);
    return { bg: 'village', actors: [
      A('ic:house', 16, 54, 16), A('ic:house', 84, 52, 16), A('ic:house', 50, 46, 13),
      anak, A('ic:silk', 14, 52, 7, [{ t: .6, d: 2.6, to: [44, 60] }, { t: 3.2, d: .5, to: [51, 76], arc: 6 }], { z: 15 }),
      elder, A('ic:silk', 86, 50, 7, [{ t: 1.6, d: 2.6, to: [58, 60] }, { t: 4.2, d: .5, to: [51, 72], arc: 6 }], { z: 16 }),
      hero, A('ic:silk', 50, 88, 7, [{ t: 3, d: 2.4, to: [50, 70] }, { t: 5.5, d: .5, to: [51, 68], arc: 6 }], { z: 17 }),
      grow('ic:silk', 51, 78, 7, .2, { z: 14 }), ring(51, 70, 6.2, 22)
    ] };
  };
  S.seolmundae_a2_1 = () => ({ bg: 'village', actors: [
    ...[78, 71, 64, 57, 50].map((y, i) => grow('ic:silk', 50, y, 8, .3 + i * .5, { z: 10 + i })),
    fx('slot', 50, 43, 16, 7, [{ t: 3, d: .5, o: 1 }], { o: 0, loop: 'glow', z: 16 }),
    label('아흔아홉 동', 50, 26, 2.8),
    label('한 동이 모자라!', 50, 34, 4.4, { cls: 'warm' }),
    A('sp:seolmundae', 82, 84, 50, [{ t: 4.4, d: 1.6, r: -6 }], { z: 4 }),
    A('hero', 20, 86, 22, [{ t: 4.6, d: 1.2, r: 6 }], { z: 18 })
  ] });
  S.seolmundae_f_0 = () => ({ bg: 'hallaFoot', actors: [
    A('sp:seolmundae', 50, 50, 40, [{ t: 0, d: 1.2, o: 1 }], { o: 0, loop: 'sway', z: 3 }),
    A('hero', 20, 92, 22, [{ t: .8, d: 3.2, to: [64, 56], s: .55, walk: 1 }, { t: 4.2, d: .6, s: .5 }, { t: 4.8, d: .5, hop: 1 }], { z: 6 }),
    glow(56, 46, 60, 3.6),
    label('내가 빚은 제주', 50, 18, 5.4)
  ] });
  S.seolmundae_f_2 = () => ({ bg: 'jejuField', actors: [
    A('sp:seolmundae', 62, 80, 58, [{ t: 0, d: .8, o: 1 }], { o: 0, loop: 'wave' }),
    A('hero', 28, 84, 24, [{ t: .4, d: .8, o: 1 }], { o: 0, loop: 'hop' }),
    ...[[30, 50], [70, 40], [50, 30], [20, 34], [80, 56]].map(([x, y], i) => pop(x, y, 1 + i * .5, 16, '#ffe28a')),
    end(1.6)
  ] });

  /* 자청비 */
  const lying = (x, y, t = 0) => A('sp:npc_smith', x, y, 22, [{ t, d: .6, o: 1 }], { r: 82, o: t ? 0 : 1, z: 5, cls: 'lie' });
  S.jacheongbi_a1_0 = () => {
    const jc = A('sp:jacheongbi', -14, 80, 34, [{ t: .2, d: 3.4, to: [54, 80], walk: 1, ease: 'ease-out' }, { t: 3.7, d: .6, hop: 1 }]);
    const hero = A('hero', -26, 84, 22, [{ t: .5, d: 3.6, to: [34, 84], walk: 1, ease: 'ease-out' }, { t: 4.2, d: .6, hop: 1 }]);
    return { bg: 'garden', actors: [
      lying(80, 82), jc, hero,
      ...['ic:flower_white', 'ic:flower_pink', 'ic:flower_red', 'ic:flower_blue'].map((f, i) => carry(f, jc, 4 + (i % 2) * 4, 6, { z: 20 + i, x: jc.x - 6 + i * 4 })),
      label('정수남!', 80, 52, 4.2, { cls: 'warm' })
    ] };
  };
  S.jacheongbi_a1_1 = () => {
    const fl = ['ic:flower_white', 'ic:flower_pink', 'ic:flower_red'], ts = [.8, 2.9, 5];
    return { bg: 'garden', actors: [
      lying(72, 82), A('sp:jacheongbi', 44, 82, 34, [], { loop: 'bow' }), A('hero', 16, 86, 22, [], { loop: 'sway' }),
      ...fl.map((f, i) => A(f, 48, 56, 7, [{ t: ts[i] - .01, d: .01, o: 1 }, { t: ts[i], d: .9, to: [62 + i * 7, 76], arc: 12 }], { o: 0, z: 20 })),
      ...ts.map((t, i) => ring(62 + i * 7, 74, t + .9, 30, '#fff3b0')),
      ...ts.map((t, i) => glow(62 + i * 7, 76, 28 + i * 6, t + 1)),
      ...['뼈살이꽃', '살살이꽃', '피살이꽃'].map((n, i) => label(n, 50, 24 + i * 7, ts[i] + .6))
    ] };
  };
  S.jacheongbi_a2_0 = () => {
    const jc = A('sp:jacheongbi', 60, -8, 34, [{ t: .6, d: 4.2, to: [60, 74], ease: 'ease-out' }], { loop: 'float' });
    return { bg: 'farm', actors: [
      fx('beam', 60, 80, 34, 100, [{ t: 0, d: 1, o: .9 }, { t: 5.5, d: 2, o: .35 }], { o: 0, z: 2 }),
      jc,
      ...['ic:seed_millet', 'ic:seed_barley', 'ic:seed_bean', 'ic:seed_redbean', 'ic:buckwheat'].map((s, i) => A(s, 60 + Math.cos(i * 1.26) * 14, -8 - 18 + Math.sin(i * 1.26) * 6, 5, [{ t: .6, d: 4.2, to: [60 + Math.cos(i * 1.26) * 14, 74 - 18 + Math.sin(i * 1.26) * 6], ease: 'ease-out' }], { loop: 'float', z: 20 + i })),
      A('hero', 24, 86, 24, [{ t: 4, d: .9, hop: 2 }], { loop: 'wave' }),
      pop(60, 60, 4.9, 40, '#fff0a0')
    ] };
  };
  S.jacheongbi_a2_1 = () => {
    const jc = A('sp:jacheongbi', 96, 70, 30, [{ t: 0, d: 7.6, to: [30, 72], walk: 1, ease: 'linear', f: -1 }]);
    const hero = A('hero', 112, 78, 20, [{ t: .4, d: 7.6, to: [48, 80], walk: 1, ease: 'linear', f: -1 }]);
    const seeds = ['ic:seed_millet', 'ic:seed_barley', 'ic:seed_bean', 'ic:seed_redbean'];
    return { bg: 'farm', actors: [
      jc, hero,
      ...[0, 1, 2, 3, 4, 5].map(i => { const t = .8 + i * 1.15, x = 96 - 66 * (t / 7.6); return toss(seeds[i % 4], [x, 52], [[x - 8, 84 + (i % 2) * 4]], t, 0, { h: 4, arc: 8, stay: 1, d: .7 })[0]; }),
      ...[0, 1, 2, 3].map(i => { const t = 1.6 + i * 1.6, x = 112 - 64 * (t / 8); return toss(seeds[(i + 2) % 4], [x, 62], [[x - 6, 90]], t, 0, { h: 4, arc: 6, stay: 1, d: .6 })[0]; })
    ] };
  };
  S.jacheongbi_f_1 = () => ({ bg: 'farm', actors: [
    grow('sp:npc_officer', 20, 70, 30, .4), label('상세경', 20, 34, .9),
    grow('sp:jacheongbi', 50, 74, 36, 2.2), label('중세경', 50, 32, 2.7),
    grow('sp:npc_smith', 80, 70, 30, 4), label('하세경', 80, 34, 4.5),
    glow(50, 70, 60, 2.4),
    A('hero', 12, 92, 18, [{ t: 5.6, d: 1.2, hop: 2 }], { z: 30 })
  ] });
  S.jacheongbi_f_2 = () => ({ bg: 'farm', actors: [
    ...[14, 28, 42, 58, 72, 86].map((x, i) => grow('ic:rice', x, 92, 10, .4 + i * .35, { loop: 'sway', z: 20 })),
    A('sp:jacheongbi', 62, 78, 36, [{ t: 0, d: .8, o: 1 }], { o: 0, loop: 'wave' }),
    A('hero', 32, 82, 22, [{ t: .3, d: .8, o: 1 }], { o: 0, loop: 'hop' }),
    end(2.4)
  ] });

  /* 삼성신화 */
  const trio = (x, y, h = 30, steps = [], more = {}) => A('sp:samsin', x, y, h, steps, more);
  S.samsin_a1_1 = () => ({ bg: 'onpyeong', actors: [
    A('ic:stoneChest', 108, 54, 12, [{ t: .2, d: 4.4, to: [62, 74], s: 1.5, ease: 'ease-out' }, { t: 5.6, d: .7, r: 8 }, { t: 6.3, d: .5, r: -6 }, { t: 6.8, d: .3, r: 0 }], { loop: 'float', z: 8 }),
    trio(-16, 80, 30, [{ t: 1.4, d: 3, to: [34, 80], walk: 1 }]),
    A('hero', -24, 86, 20, [{ t: 1.8, d: 3, to: [16, 86], walk: 1 }, { t: 5, d: .6, hop: 1 }], { z: 12 }),
    pop(62, 66, 7.1, 36, '#fff3c0'),
    label('두근두근', 62, 50, 5.4)
  ] });
  S.samsin_a1_2 = () => ({ bg: 'onpyeong', actors: [
    A('ic:stoneChest', 50, 82, 18, [{ t: .2, d: .3, r: 6 }, { t: .5, d: .3, r: -6 }, { t: .8, d: .2, r: 0 }], { z: 6 }),
    pop(50, 72, 1, 50, '#fff7cc'),
    A('sp:npc_princess', 50, 76, 30, [{ t: 1.1, d: .01, o: 1 }, { t: 1.1, d: 1.4, to: [50, 66], arc: 20, s: 1, ease: 'ease-out' }], { o: 0, s: .2, z: 10, loop: 'sway' }),
    label('세 공주', 50, 26, 2.4),
    A('ic:calf', 50, 76, 10, [{ t: 3.2, d: .01, o: 1 }, { t: 3.2, d: .9, to: [18, 90], arc: 14, s: 1 }], { o: 0, s: .4, z: 14, loop: 'hop' }),
    A('ic:foal', 50, 76, 11, [{ t: 3.6, d: .01, o: 1 }, { t: 3.6, d: .9, to: [82, 90], arc: 14, s: 1 }], { o: 0, s: .4, z: 14, loop: 'hop' }),
    ...toss(['ic:seed_millet', 'ic:seed_barley', 'ic:seed_bean', 'ic:seed_redbean', 'ic:seed_rice'], [50, 74], [[36, 92], [44, 94], [56, 94], [64, 92], [50, 96]], 4.2, .2, { h: 4, arc: 24, stay: 1 }),
    A('hero', 90, 76, 18, [{ t: 4.4, d: 1.6, hop: 3 }], { z: 3 })
  ] });
  S.samsin_a2_0 = () => ({ bg: 'samsaseok', actors: [
    trio(38, 62, 32, [], { loop: 'sway' }),
    A('ic:tool_bow', 50, 46, 10, [], { r: -20, z: 12 }),
    ...[1, 3, 5].map((t, i) => A('ic:arrow', 52, 42, 6, [{ t: t - .01, d: .01, o: 1 }, { t, d: 1.1, to: [112, 18 + i * 8], arc: 10, ease: 'ease-in' }], { o: 0, r: 70, z: 13 })),
    ...[1, 3, 5].map(t => ring(52, 40, t, 14, '#fff')),
    ...['고을나', '양을나', '부을나'].map((n, i) => label(n, 22 + i * 28, 20, 1 + i * 2)),
    A('hero', 78, 86, 22, [], { loop: 'sway' })
  ] });
  S.samsin_a2_2 = () => ({ bg: 'samsaseok', actors: [
    ...['일도', '이도', '삼도'].map((n, i) => label(n, 20 + i * 30, 30 - (i % 2) * 4, .6 + i * 1.4)),
    ...[0, 1, 2].map(i => grow('ic:house', 20 + i * 30, 52 - (i % 2) * 4, 12, .9 + i * 1.4, { z: 4 })),
    A('ic:rock', 56, 82, 14, [], { z: 6 }), A('ic:arrow', 58, 72, 8, [], { r: 30, z: 7 }),
    A('hero', 8, 88, 22, [{ t: 4.6, d: 1.8, to: [40, 84], walk: 1 }, { t: 6.6, d: .8, r: 10 }, { t: 7.4, d: .6, r: 0, hop: 1 }], { z: 10 }),
    glow(56, 78, 26, 6.8)
  ] });
  S.samsin_f_0 = () => ({ bg: 'honinji', actors: [
    trio(26, 70, 28, [], { loop: 'sway' }),
    A('sp:npc_princess', 46, 72, 26, [], { loop: 'sway' }),
    ...toss(['ic:seed_millet', 'ic:seed_bean', 'ic:seed_barley'], [46, 56], [[54, 88], [62, 90], [70, 86], [58, 92]], .8, .7, { h: 4, arc: 10, stay: 1 }),
    A('ic:calf', 96, 84, 11, [{ t: 1, d: 3, to: [74, 84], walk: 1, f: -1 }], { z: 12 }),
    A('ic:foal', 110, 90, 12, [{ t: 1.6, d: 3, to: [88, 90], walk: 1, f: -1 }], { z: 13 }),
    A('hero', 40, 96, 20, [{ t: 3.8, d: 1.8, to: [66, 86], walk: 1 }, { t: 5.8, d: 1.6, r: 8 }, { t: 7.4, d: .5, r: 0 }], { z: 14 }),
    pop(74, 78, 6.4, 16, '#ffd1dc')
  ] });
  S.samsin_f_2 = () => ({ bg: 'honinji', actors: [
    trio(34, 74, 32, [{ t: 0, d: .8, o: 1 }], { o: 0, loop: 'wave' }),
    A('sp:npc_princess', 64, 74, 30, [{ t: .3, d: .8, o: 1 }], { o: 0, loop: 'wave' }),
    A('hero', 14, 86, 20, [{ t: .6, d: .8, o: 1 }], { o: 0, loop: 'hop', z: 9 }),
    A('ic:calf', 86, 88, 10, [], { loop: 'hop' }),
    ...[[30, 44], [70, 38], [50, 30]].map(([x, y], i) => pop(x, y, 1.2 + i * .5, 16, '#ffe28a')),
    end(2)
  ] });

  /* 영등할망 */
  S.yeongdeung_a1_1 = () => ({ bg: 'haenyeo', actors: [
    A('sp:yeongdeung', 62, 52, 36, [{ t: 0, d: 1, o: 1 }], { o: 0, loop: 'float' }),
    ...toss(['ic:seaweed', 'ic:conch', 'ic:abalone'], [62, 36], [[24, 74], [44, 80], [80, 76], [34, 84], [90, 82], [56, 86]], .8, .75, { h: 6, arc: 14, spin: 1 }),
    ...[[24, 74], [44, 80], [80, 76], [34, 84], [90, 82], [56, 86]].map(([x, y], i) => ring(x, y, .8 + i * .75 + .9, 14, '#dff6ff')),
    A('hero', 14, 94, 20, [{ t: 5.4, d: .5, hop: 1 }], { z: 30 }),
    ...toss('ic:seaweed', [18, 76], [[40, 74]], 5.6, 0, { h: 6, arc: 14, spin: 1 }),
    ring(40, 74, 6.5, 16, '#dff6ff')
  ] });
  S.yeongdeung_a1_2 = () => ({ bg: 'seabed', actors: [
    grow('ic:conch', 24, 90, 10, .6), grow('ic:abalone', 72, 92, 9, 1.6),
    ...[38, 52, 86, 12].map((x, i) => A('ic:seaweed', x, 94, 26 + (i % 2) * 6, [{ t: 1.8 + i * .6, d: 1.4, s: 1, o: 1, ease: 'cubic-bezier(.3,1.4,.5,1)' }], { s: 0, o: 0, loop: 'sway', z: 3 })),
    A('hero', -14, 40, 18, [{ t: .4, d: 7.6, to: [112, 46], ease: 'linear' }], { r: 70, loop: 'float', z: 20 }),
    ...[[24, 82], [72, 84]].map(([x, y], i) => glow(x, y, 20, 1.2 + i))
  ] });
  S.yeongdeung_a2_0 = () => ({ bg: 'chilmeori', actors: [
    fx('table', 50, 74, 56, 7, [{ t: 0, d: .6, o: 1 }], { o: 0, z: 4 }),
    A('sp:npc_anak', 12, 74, 24, [{ t: .4, d: 1.4, to: [24, 74], walk: 1 }, { t: 2.4, d: .5, hop: 1 }]),
    A('sp:npc_elder', 90, 74, 24, [{ t: 1.4, d: 1.4, to: [78, 74], walk: 1, f: -1 }, { t: 3.4, d: .5, hop: 1 }], { f: -1 }),
    ...toss('ic:tteok', [26, 56], [[38, 67]], 1.9, 0, { h: 7, arc: 10, stay: 1 }),
    ...toss('ic:tangerine', [76, 56], [[52, 66]], 3, 0, { h: 6, arc: 10, stay: 1 }),
    A('hero', 50, 100, 20, [{ t: 3.6, d: 1.6, to: [62, 92], walk: 1 }]),
    ...toss('ic:fish', [62, 76], [[64, 67]], 5.3, 0, { h: 6, arc: 10, stay: 1 }),
    glow(50, 68, 60, 6.2), label('영등굿 상 차림', 50, 26, 6)
  ] });
  S.yeongdeung_a2_2 = () => ({ bg: 'jejuCoast', actors: [
    A('ic:strawBoat', 40, 80, 13, [{ t: .8, d: 7.4, to: [94, 46], s: .3, ease: 'ease-in' }], { loop: 'float', z: 10 }),
    ...[0, 1, 2, 3].map(i => fx('wind', -10, 30 + i * 12, 30, 1, [{ t: .5 + i * .9, d: .01, o: .8 }, { t: .5 + i * .9, d: 2.4, to: [120, 26 + i * 12], o: 0, ease: 'linear' }], { o: 0, z: 6 })),
    A('hero', 16, 92, 22, [], { loop: 'wave', z: 20 })
  ] });
  S.yeongdeung_f_0 = () => ({ bg: 'jejuCoast', actors: [
    A('hero', 40, 88, 22, [{ t: 4.2, d: .8, hop: 1 }], { z: 12 }),
    A('sp:yeongdeung', 104, 86, 36, [{ t: .3, d: 3, to: [62, 86], walk: 1, f: -1 }, { t: 3.4, d: .8, r: -10 }, { t: 5.4, d: .8, r: 0 }], { f: -1, z: 10 }),
    ...[0, 1, 2].map(i => pop(46 + i * 4, 62 - i * 4, 3.8 + i * .4, 10, '#ffc3d3')),
    label('고맙구나', 62, 34, 4.2)
  ] });
  S.yeongdeung_f_2 = () => ({ bg: 'haenyeo', actors: [
    A('sp:yeongdeung', 56, 62, 36, [{ t: .6, d: 5.4, to: [108, 6], s: .3, ease: 'ease-in' }], { loop: 'float', z: 8 }),
    ...[0, 1, 2, 3].map(i => fx('wind', 40 + i * 6, 60 - i * 8, 26, 1, [{ t: .8 + i * .7, d: .01, o: .8 }, { t: .8 + i * .7, d: 2, to: [118, 10 + i * 6], o: 0, ease: 'linear' }], { o: 0, r: -40, z: 6 })),
    A('hero', 30, 90, 24, [], { loop: 'wave', z: 20 }),
    end(4.4)
  ] });

  /* 백주또 */
  const kids = ['sp:kid1', 'sp:kid2', 'sp:kid3', 'sp:kid4'];
  S.baekjudo_a2_0 = () => ({ bg: 'songdang', actors: [
    A('sp:baekjudo', 50, 74, 40, [{ t: .2, d: .6, hop: 1 }], { loop: 'sway', z: 5 }),
    ...[[24, 84, -16], [36, 86, -26], [64, 86, 118], [76, 84, 128]].map(([x, y, sx], i) => A(kids[i], sx, y, 15, [{ t: .8 + i * .7, d: 2.2, to: [x, y], walk: 1, f: sx > 50 ? -1 : 1 }, { t: 3.2 + i * .7, d: .5, hop: 1 }], { z: 10 + i, f: sx > 50 ? -1 : 1 })),
    A('hero', 92, 92, 20, [{ t: 4.6, d: .6, hop: 1 }], { z: 20 }),
    glow(50, 70, 70, 5.4)
  ] });
  S.baekjudo_a2_2 = () => {
    const at = [[14, 52], [38, 46], [62, 50], [86, 54]];
    return { bg: 'shrines', actors: [
      ...at.map(([x, y]) => A('ic:shrineTree', x, y, 20, [], { loop: 'sway', z: 2 })),
      ...at.map(([x, y], i) => glow(x, y - 4, 26, .6 + i * 1.1)),
      ...at.map(([x, y], i) => A(kids[i], x, y + 6, 12, [{ t: .7 + i * 1.1, d: .01, o: 1 }, { t: .7 + i * 1.1, d: .9, s: 1, ease: 'cubic-bezier(.3,1.5,.5,1)' }], { o: 0, s: .2, z: 4, loop: 'float' })),
      A('hero', 50, 90, 24, [{ t: 5.4, d: .8, r: 18 }, { t: 7, d: .6, r: 0 }], { z: 20 })
    ] };
  };
  S.baekjudo_l_0 = () => {
    const hero = A('hero', 10, 96, 26, [{ t: .2, d: 7, to: [64, 58], s: .55, walk: 1, ease: 'linear' }]);
    return { bg: 'stonePath', actors: [
      A('ic:rock', 74, 82, 9), A('ic:rock', 20, 64, 7), A('ic:rock', 86, 62, 6),
      A('sp:npc_socheon', 80, 56, 15, [], { loop: 'sway', f: -1 }),
      hero, carry('ic:tool_lunch', hero, -6, 8, { z: 30 })
    ] };
  };
  S.baekjudo_l_1 = () => ({ bg: 'farm', actors: [
    A('sp:npc_socheon', 66, 80, 32, [{ t: 3, d: .6, r: 6 }, { t: 4.4, d: .6, r: 0 }], { f: -1 }),
    A('sp:npc_elder', -14, 82, 30, [{ t: .3, d: 2.4, to: [34, 82], walk: 1 }, { t: 2.9, d: .8, r: 8 }, { t: 5.8, d: .8, r: 0, hop: 2 }], { z: 6 }),
    label('배가 고프오…', 32, 38, 2.4, { cls: 'warm' }),
    ...toss(['ic:tool_lunch', 'ic:tteok', 'ic:tangerine'], [62, 58], [[38, 62], [36, 60], [40, 61]], 3.6, .6, { h: 7, arc: 12, stay: 1 }),
    A('hero', 88, 88, 18, [], { loop: 'sway', z: 9 })
  ] });
  S.baekjudo_l_2 = () => ({ bg: 'farm', actors: [
    A('ic:calf', 72, 80, 16, [{ t: 2.6, d: .2, r: -8 }, { t: 2.8, d: .2, r: 8 }, { t: 3, d: .2, r: 0 }, { t: 3.6, d: .4, o: 0, s: .4 }], { z: 6 }),
    A('sp:npc_socheon', 30, 80, 32, [{ t: .4, d: 2.2, to: [56, 80], walk: 1 }, { t: 3.6, d: 1, hop: 2 }], { z: 7 }),
    pop(72, 72, 3.4, 40, '#d9c29a'),
    A('hero', 14, 90, 20, [{ t: 4.2, d: .8, hop: 2, s: 1.1 }], { z: 9 }),
    label('!', 16, 58, 4.2, { cls: 'warm big' })
  ] });
  S.baekjudo_s_0 = () => ({ bg: 'songdang', actors: [
    A('sp:npc_socheon', 60, 80, 34, [{ t: .8, d: .4, f: 1 }, { t: 1.4, d: 3.4, to: [118, 78], walk: 1, f: 1 }, { t: 4.4, d: .6, o: 0 }], { f: -1, z: 6 }),
    A('sp:baekjudo', 40, 80, 38, [{ t: .8, d: .4, f: -1 }, { t: 4.4, d: 1.6, to: [54, 78], walk: 1, f: 1 }], { z: 7 }),
    A('hero', -12, 90, 22, [{ t: 5, d: 2, to: [30, 88], walk: 1 }], { z: 9 }),
    glow(54, 72, 46, 6.6)
  ] });
  S.baekjudo_f_1 = () => ({ bg: 'shrines', night: 1, actors: [
    A('sp:baekjudo', 50, 46, 28, [{ t: 0, d: 1, o: 1 }], { o: 0, loop: 'sway', z: 3 }),
    glow(50, 36, 46, .6),
    ...[[14, 62], [32, 70], [68, 70], [86, 62], [50, 76]].map(([x, y], i) => grow('ic:house', x, y, 10, 1 + i * .8, { z: 6 })),
    ...[[14, 58], [32, 66], [68, 66], [86, 58], [50, 72]].map(([x, y], i) => glow(x, y, 16, 1.4 + i * .8)),
    A('hero', 16, 82, 18, [{ t: 5.4, d: 1, hop: 2 }], { z: 20 })
  ] });
  S.baekjudo_f_2 = () => ({ bg: 'shrines', night: 1, actors: [
    A('sp:baekjudo', 50, 76, 42, [{ t: 0, d: .8, o: 1 }], { o: 0, loop: 'sway', z: 5 }),
    glow(50, 64, 70, .4),
    ...[[18, 84], [32, 88], [68, 88], [82, 84]].map(([x, y], i) => grow(kids[i], x, y, 14, .8 + i * .45, { loop: 'hop', z: 8 })),
    A('hero', 90, 96, 18, [{ t: 2.4, d: .6, o: 1 }], { o: 0, loop: 'wave', z: 9 }),
    end(3)
  ] });

  /* 대본이 없는 장면: 신과 주인공이 함께 숨 쉰다 */
  const GODBG = { seolmundae: 'jejuField', jacheongbi: 'garden', samsin: 'honinji', yeongdeung: 'haenyeo', baekjudo: 'songdang' };
  function fallback(key) {
    const g = key.split('_')[0];
    return { bg: GODBG[g] || 'jejuField', actors: [A('sp:' + g, 62, 80, 50, [{ t: 0, d: 1, o: 1 }], { o: 0, loop: 'sway' }), A('hero', 26, 86, 22, [{ t: .5, d: 1.2, to: [30, 86], walk: 1 }], { loop: 'hop' })] };
  }

  /* ---------- 무대 만들기 ---------- */
  function build(key, hero) {
    const spec = (S[key] || (() => fallback(key)))();
    const root = document.createElement('div');
    root.className = 'pz' + (spec.night ? ' night' : '');
    root.innerHTML = `<img class="pz-bg" src="${ASSET}bg/${spec.bg}.webp" alt=""><div class="pz-box"></div><div class="pz-tint"></div>`;
    const box = root.querySelector('.pz-box');
    const anims = [];
    spec.actors.forEach(a => actor(box, a, hero, anims));
    return { el: root, stop() { anims.forEach(x => { try { x.cancel(); } catch (e) { } }); } };
  }

  function actor(box, a, hero, anims) {
    const st = { x: a.x, y: a.y, s: a.s == null ? 1 : a.s, r: a.r || 0, o: a.o == null ? 1 : a.o, f: a.f || 1 };
    const wrap = document.createElement('div');
    const kind = a.a.startsWith('fx:') ? a.a.slice(3) : '';
    wrap.className = 'pz-a' + (kind ? ' pz-fx fx-' + kind : a.a.startsWith('ic:') ? ' pz-ic' : ' pz-sp') + (a.cls ? ' ' + a.cls : '');
    wrap.style.cssText = `left:${st.x}%;top:${st.y}%;height:${a.h}%;z-index:${a.z || 5};` + (a.w ? `width:${a.w}%;` : '') + (a.color ? `--c:${a.color};` : '');
    const mid = document.createElement('div'); mid.className = 'pz-m';
    const bob = document.createElement('div'); bob.className = 'pz-b' + (a.loop ? ' lp-' + a.loop : '');
    bob.style.setProperty('--dl', (-rnd(0, 3)).toFixed(2) + 's');
    if (kind === 'label') bob.innerHTML = `<span>${a.text}</span>`;
    else if (!kind) bob.innerHTML = `<img src="${SRC(a.a, hero)}" alt="" draggable="false">`;
    else bob.innerHTML = '<i></i>';
    mid.appendChild(bob); wrap.appendChild(mid); box.appendChild(wrap);
    const tf = () => `scaleX(${st.f}) scale(${st.s}) rotate(${st.r * st.f}deg)`;
    mid.style.transform = tf(); mid.style.opacity = st.o;
    (a.steps || []).forEach(p => {
      const delay = (p.t || 0) * 1000, dur = Math.max(10, (p.d == null ? 1 : p.d) * 1000), easing = p.ease || 'ease-in-out';
      const opt = { delay, duration: dur, easing, fill: 'forwards' };
      if (p.to) {
        const [x0, y0] = [st.x, st.y], [x1, y1] = p.to;
        let kf;
        if (p.arc) kf = Array.from({ length: 9 }, (_, i) => { const k = i / 8; return { left: (x0 + (x1 - x0) * k) + '%', top: (y0 + (y1 - y0) * k - p.arc * 4 * k * (1 - k)) + '%' }; });
        else kf = [{ left: x0 + '%', top: y0 + '%' }, { left: x1 + '%', top: y1 + '%' }];
        anims.push(wrap.animate(kf, p.arc ? Object.assign({}, opt, { easing: 'linear' }) : opt));
        st.x = x1; st.y = y1;
      }
      if (p.s != null || p.r != null || p.o != null || p.f != null) {
        const from = { transform: tf(), opacity: st.o };
        if (p.s != null) st.s = p.s; if (p.r != null) st.r = p.r; if (p.o != null) st.o = p.o; if (p.f != null) st.f = p.f;
        anims.push(mid.animate([from, { transform: tf(), opacity: st.o }], opt));
      }
      if (p.walk) {
        const n = Math.max(1, Math.round(dur / 340));
        anims.push(bob.animate([{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-4%) rotate(-4deg)' }, { transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-4%) rotate(4deg)' }, { transform: 'translateY(0) rotate(0)' }], { delay, duration: dur / n * 2, iterations: Math.ceil(n / 2) }));
      }
      if (p.hop) {
        const n = p.hop, kf = [];
        for (let i = 0; i < n; i++) kf.push({ transform: 'translateY(0) scaleY(1)', offset: i / n }, { transform: 'translateY(0) scaleY(.88)', offset: (i + .15) / n }, { transform: 'translateY(-22%) scaleY(1.05)', offset: (i + .5) / n });
        kf.push({ transform: 'translateY(0) scaleY(1)', offset: 1 });
        anims.push(bob.animate(kf, { delay, duration: dur, easing: 'ease-out' }));
      }
    });
  }

  return { build, has: k => !!S[k], keys: () => Object.keys(S) };
})();
