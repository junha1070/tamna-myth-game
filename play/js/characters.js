/* 캐릭터 정의: 색, 머리 모양, 옷, 소품
   실제 그림으로 바꿀 때는 이 파일의 값과 rig.js의 부위 모양(figureSVG)만 고치면 된다.
   좌표 기준: 발바닥 가운데가 (0,0), 위쪽이 -y. 머리 중심은 (0,-130). */

const CHAR = {
  /* 주인공 */
  boy: {
    hairStyle: 'boy', hair: '#1d1d22', skin: '#f7d9c2',
    top: '#2f4a78', sleeve: '#cfe0ec', goreum: '#cfe0ec', vest: true,
    bottom: 'pants', pants: '#8c8577', shoes: '#8a6a44', scale: 1, windy: 1, speed: 1
  },
  girl: {
    hairStyle: 'girl', back: 'braid', daenggi: '#c8302e', hair: '#1d1d22', skin: '#f7d9c2',
    top: '#f2b8a8', sleeve: '#f2b8a8', goreum: '#e38d7c',
    bottom: 'skirt', skirt: '#5f8a70', legs: '#f4f1ea', shoes: '#8a6a44', scale: 1, windy: 1.1, speed: 1
  },

  /* 신 */
  seolmundae: {
    hairStyle: 'granny', back: 'bun', hair: '#d8d9de', skin: '#f5d6bf', wrinkles: true,
    top: '#9a6a45', sleeve: '#9a6a45', goreum: '#7e5434',
    bottom: 'robe', skirt: '#8f5f3d', flare: 1.7, moss: true, legs: '#f4f1ea', shoes: '#7a5434',
    prop: 'basket', propArm: 'R', scale: 1.55, windy: 1.7, speed: .85
  },
  jacheongbi: {
    hairStyle: 'girl', back: 'braid', daenggi: '#8a5ab0', flower: true, hair: '#1d1d22', skin: '#f7d9c2',
    top: '#2e3a6b', sleeve: '#3e8f8c', trim: '#d9b45a', goreum: '#3e8f8c',
    bottom: 'skirt', skirt: '#3e8f8c', legs: '#f4f1ea', shoes: '#7a5434',
    prop: 'wheat', propArm: 'L', scale: 1.12, windy: 1.3, speed: 1
  },
  yeongdeung: {
    hairStyle: 'long', back: 'flow', hair: '#c9d3dc', skin: '#f5d6bf', wrinkles: true,
    top: '#4d8fb0', sleeve: '#5aa0c0', trim: '#9fe0d0', goreum: '#9fe0d0', scarf: '#9fe0d0',
    bottom: 'robe', skirt: '#3f84a8', flare: 1.3, legs: '#f4f1ea', shoes: '#7a5434',
    prop: 'lantern', propArm: 'L', scale: 1.2, windy: 2.6, speed: 1.1, wind: true
  },
  baekjudo: {
    hairStyle: 'crown', back: 'bun', hair: '#1d1d22', skin: '#f7d9c2', crown: true,
    top: '#5b3a78', sleeve: '#5b3a78', trim: '#d9a83a', goreum: '#8a2a3a',
    bottom: 'robe', skirt: '#8a2a3a', flare: 1.35, legs: '#f4f1ea', shoes: '#7a5434',
    prop: 'scepter', propArm: 'R', scale: 1.2, windy: .7, speed: .6
  },
  /* 삼성신화: 세 신인이 한 무리 */
  samsin: {
    group: [
      { def: 'samsinA', x: -50, s: 1, phase: 0 },
      { def: 'samsinB', x: 0, s: 1.1, phase: .37 },
      { def: 'samsinC', x: 50, s: 1, phase: .71 }
    ], scale: 1.05
  },
  samsinA: {
    hairStyle: 'topknot', hair: '#2a2018', skin: '#efc6a0', brow: 'calm',
    top: '#8a5a32', sleeve: '#efc6a0', fur: true, goreum: null, beads: true,
    bottom: 'pants', pants: '#5a4630', shoes: '#7a5434', prop: 'bow', propArm: 'L', scale: 1, windy: 1, speed: 1
  },
  samsinB: {
    hairStyle: 'topknot', hair: '#2a2018', skin: '#efc6a0', brow: 'stern', headband: 'gold', bonepin: true, teeth: true,
    top: '#8a5a32', sleeve: '#efc6a0', fur: true, goreum: null,
    bottom: 'pants', pants: '#5a4630', shoes: '#7a5434', prop: 'sword', propArm: 'R', scale: 1, windy: 1, speed: 1
  },
  samsinC: {
    hairStyle: 'topknot', hair: '#2a2018', skin: '#efc6a0', brow: 'calm', headband: 'cloth', beard: true,
    top: '#7a5a3a', sleeve: '#efc6a0', fur: true, goreum: null,
    bottom: 'pants', pants: '#4f5a3a', shoes: '#7a5434', prop: 'staff', propArm: 'R', scale: 1, windy: 1, speed: 1
  },

  /* 이야기 애니메이션에 나오는 사람들 */
  villager: {
    hairStyle: 'boy', hair: '#2a2018', skin: '#f0cfb2', top: '#c9b48a', sleeve: '#e8dcc0', goreum: '#e8dcc0', vest: true,
    bottom: 'pants', pants: '#7a6a50', shoes: '#7a5434', prop: 'silk', propArm: 'R', scale: .85, windy: 1, speed: 1
  },
  villager2: {
    hairStyle: 'girl', back: 'bun', hair: '#2a2018', skin: '#f0cfb2', top: '#e6d6a8', sleeve: '#e6d6a8', goreum: '#b9874a',
    bottom: 'skirt', skirt: '#7d6a8a', legs: '#f4f1ea', shoes: '#7a5434', prop: 'silk', propArm: 'L', scale: .85, windy: 1, speed: 1
  },
  jeongsunam: {
    hairStyle: 'topknot', hair: '#2a2018', skin: '#efc6a0', brow: 'calm',
    top: '#8d7a5a', sleeve: '#cbb894', goreum: '#cbb894',
    bottom: 'pants', pants: '#6d5f48', shoes: '#7a5434', scale: 1, windy: 1, speed: 1
  },
  mundoryeong: {
    hairStyle: 'topknot', hair: '#1d1d22', skin: '#f7d9c2', brow: 'calm',
    top: '#3a6ab0', sleeve: '#3a6ab0', trim: '#e8c35a', goreum: '#e8c35a',
    bottom: 'robe', skirt: '#2e4f86', flare: 1.1, legs: '#f4f1ea', shoes: '#33261d', scale: 1.05, windy: 1, speed: 1
  },
  princess1: {
    hairStyle: 'girl', back: 'bun', flower: true, hair: '#1d1d22', skin: '#f7d9c2',
    top: '#f6d16a', sleeve: '#f6d16a', goreum: '#d0465a', bottom: 'skirt', skirt: '#d0465a', legs: '#f4f1ea', shoes: '#7a5434', scale: .9, windy: 1.2, speed: 1
  },
  princess2: {
    hairStyle: 'girl', back: 'bun', flower: true, hair: '#1d1d22', skin: '#f7d9c2',
    top: '#bfe3d0', sleeve: '#bfe3d0', goreum: '#4a8ac0', bottom: 'skirt', skirt: '#4a8ac0', legs: '#f4f1ea', shoes: '#7a5434', scale: .9, windy: 1.2, speed: 1
  },
  princess3: {
    hairStyle: 'girl', back: 'bun', flower: true, hair: '#1d1d22', skin: '#f7d9c2',
    top: '#f3c6e0', sleeve: '#f3c6e0', goreum: '#8a5ab0', bottom: 'skirt', skirt: '#8a5ab0', legs: '#f4f1ea', shoes: '#7a5434', scale: .9, windy: 1.2, speed: 1
  },
  kid1: { hairStyle: 'boy', hair: '#1d1d22', skin: '#f7d9c2', top: '#d9a83a', sleeve: '#f6e6b8', goreum: '#f6e6b8', vest: true, bottom: 'pants', pants: '#8a2a3a', shoes: '#7a5434', scale: .62, windy: 1, speed: 1.2 },
  kid2: { hairStyle: 'girl', back: 'braid', daenggi: '#d9a83a', hair: '#1d1d22', skin: '#f7d9c2', top: '#c9e0f2', sleeve: '#c9e0f2', goreum: '#5b3a78', bottom: 'skirt', skirt: '#5b3a78', legs: '#f4f1ea', shoes: '#7a5434', scale: .62, windy: 1.1, speed: 1.2 },
  kid3: { hairStyle: 'topknot', hair: '#1d1d22', skin: '#f7d9c2', top: '#3e8f8c', sleeve: '#cfe8e0', goreum: '#cfe8e0', bottom: 'pants', pants: '#5b3a78', shoes: '#7a5434', scale: .62, windy: 1, speed: 1.2 },
  kid4: { hairStyle: 'girl', back: 'bun', hair: '#1d1d22', skin: '#f7d9c2', top: '#f2b8a8', sleeve: '#f2b8a8', goreum: '#8a2a3a', bottom: 'skirt', skirt: '#d9a83a', legs: '#f4f1ea', shoes: '#7a5434', scale: .62, windy: 1.1, speed: 1.2 }
};

/* 대화창 얼굴로 쓸 인물 (무리인 경우 가운데 인물) */
const PORTRAIT = { samsin: 'samsinB' };
