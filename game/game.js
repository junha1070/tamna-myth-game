{
const $=id=>document.getElementById(id);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const mixc=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
const rgbs=c=>`rgb(${c[0]},${c[1]},${c[2]})`;
const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const TAGS=['배려','지혜','용기'];

/* ---------- 그림·소리 자료 (수묵 담채) ---------- */
const AS='assets/';
const IMG=id=>AS+'img/'+id+'.jpg',VOICE=id=>AS+'voice/'+id+'.mp3',BGMF=id=>AS+'bgm/'+id+'.mp3',VIDF=id=>AS+'vid/'+id+'.mp4',SPRF=id=>AS+'sprite/'+id+'.png',FACEF=id=>AS+'sprite/face_'+id+'.jpg';
const SHOTVID={seolmundae_intro:'seolmundae_intro',jacheongbi_intro:'jacheongbi_intro',samseong_intro:'samseong_intro',yeongdeung_intro:'yeongdeung_intro',baekjutto_intro:'baekjutto_intro',
 seolmundae_a2_2:'seolmundae_end',jacheongbi_a2_2:'jacheongbi_end',samseong_a2_1:'samseong_end',yeongdeung_a2_1:'yeongdeung_end',baekjutto_a2_1:'baekjutto_end'};
const PLACEBG={'한라산 어리목':'bg_eorimok','조천 바닷가':'bg_jocheon','영실 오백장군':'bg_yeongsil','애월 빨래터':'bg_aewol','서천꽃밭 (신화 속 장소)':'bg_flower','한라산 백록담':'bg_baengnokdam','삼성혈':'bg_samseonghyeol','온평 바닷가 (황루알)':'bg_onpyeong','삼사석 (화북)':'bg_samsaseok','귀덕 복덕개':'bg_gwideok','김녕 바닷가':'bg_gimnyeong','칠머리당':'bg_chilmeori','송당 마을':'bg_songdang','당오름':'bg_dangoreum','송당 본향당':'bg_bonhyangdang'};
/* 지도 그림(1600×900) 위 장소 위치 */
const MAPXY={'한라산 어리목':[700,330],'조천 바닷가':[930,130],'영실 오백장군':[700,452],'애월 빨래터':[402,262],'서천꽃밭 (신화 속 장소)':[440,655],'한라산 백록담':[762,378],'삼성혈':[737,178],'온평 바닷가 (황루알)':[1378,432],'삼사석 (화북)':[805,152],'귀덕 복덕개':[338,300],'김녕 바닷가':[1135,102],'칠머리당':[768,146],'송당 마을':[1150,248],'당오름':[1198,298],'송당 본향당':[1118,212]};
const STORYBGM={seolmundae:['bgm_seolmundae','bgm_seolmundae','bgm_sorrow'],jacheongbi:['bgm_jacheongbi','bgm_trial','bgm_trial'],samseong:['bgm_samseong','bgm_samseong','bgm_samseong'],yeongdeung:['bgm_yeongdeung','bgm_yeongdeung','bgm_shrine'],baekjutto:['bgm_baekjutto','bgm_sorrow','bgm_shrine']};
const SCRBGM={sTitle:'bgm_title',sSelect:'bgm_title',sMap:'bgm_map',sExplore:'bgm_maze',sLore:'bgm_shrine',sEnd:'bgm_ending',sCodex:'bgm_shrine'};
const PRE=new Map();
function preload(src){if(!PRE.has(src)){const i=new Image();i.decoding='async';i.src=src;PRE.set(src,i)}return PRE.get(src)}
const ready=im=>im.complete&&im.naturalWidth>0;
/* 배경음악: 두 곡을 부드럽게 겹쳐 바꾼다 */
const MUS={id:null,el:null,duck:false};
const NAR=new Audio();NAR.preload='auto';
function fadeTo(el,v,ms,done){clearInterval(el._f);const v0=el.volume,t0=performance.now();el._f=setInterval(()=>{const k=Math.min(1,(performance.now()-t0)/ms);el.volume=Math.max(0,Math.min(1,v0+(v-v0)*k));if(k>=1){clearInterval(el._f);done&&done()}},50)}
const musicVol=()=>MUS.duck?.16:.5;
function music(id){if(!soundOn)id=null;
 if(MUS.id===id&&MUS.el){if(MUS.el.paused)MUS.el.play().then(()=>fadeTo(MUS.el,musicVol(),900)).catch(()=>{});return}
 const old=MUS.el;if(old)fadeTo(old,0,1400,()=>old.pause());MUS.el=null;MUS.id=id;if(!id)return;
 const a=new Audio(BGMF(id));a.loop=true;a.volume=0;MUS.el=a;a.play().then(()=>fadeTo(a,musicVol(),1800)).catch(()=>{})}
function duck(on){MUS.duck=on;if(MUS.el&&!MUS.el.paused)fadeTo(MUS.el,musicVol(),400)}
const unlock=()=>{if(soundOn&&MUS.el&&MUS.el.paused)MUS.el.play().then(()=>fadeTo(MUS.el,musicVol(),1200)).catch(()=>{})};
addEventListener('pointerdown',unlock,true);addEventListener('keydown',unlock,true);

/* ---------- 소리 ---------- */
let AC=null,soundOn=true,bgmT=null,bgmI=0;
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});return AC}
function beep(f,d=.08,type='square',v=.05,when=0){if(!soundOn)return;const a=ac();if(!a)return;const t=a.currentTime+when,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.02)}
const SFX={blip:()=>beep(700+Math.random()*80,.03,'sine',.008),ok:()=>{beep(523,.12,'sine',.05);beep(784,.18,'sine',.05,.08)},chime:()=>[659,784,988,1319].forEach((f,i)=>beep(f,.35,'sine',.05,i*.09)),step:()=>beep(90,.06,'sine',.035),pick:()=>beep(880,.08,'sine',.035),token:()=>[988,1319,1568].forEach((f,i)=>beep(f,.2,'sine',.045,i*.07))};
const MEL=[392,440,523,587,659,587,523,440,392,330,392,440,523,440,392,0];
function bgm(on){clearInterval(bgmT);bgmT=null;if(!on||!soundOn)return;bgmT=setInterval(()=>{const f=MEL[bgmI++%MEL.length];if(f)beep(f,.38,'triangle',.022);if(f&&bgmI%4===1)beep(f/2,.7,'sine',.018)},430)}

/* ---------- 신화 데이터 ---------- */
const MYTHS=[
{id:'seolmundae',name:'설문대할망',alt:'창조 신화',card:'한라산과 오름을 만든 거인 여신',
 summary:'거인 여신 설문대할망이 치마폭으로 흙을 날라 한라산과 오름을 만들고, 명주 속옷 약속이 99동에서 멈춰 육지로 가는 다리를 놓지 못했으며, 오백 아들의 죽을 쑤다 솥에 빠져 아들들이 영실 오백장군 바위가 된 이야기.',
 style:{hair:'bun',h:'#dcd6c8',top:'#6f7f8f',skirt:'#8a6a45',body:'skirt',prop:'dirt',ribbon:'#b5432f',scale:1.7},
 react:{배려:'허허, 마음 씀씀이가 바다처럼 넓구나.',지혜:'옳지, 눈이 밝은 아이로구나. 섬을 보는 눈이 있어.',용기:'겁 없는 녀석이로다. 내 치마폭만큼 배짱이 크구나.'},
 intro:'아주 먼 옛날, 바다 한가운데에 몸집이 산만 한 여신 설문대할망이 있었다.',
 ending:'설문대할망은 사라졌지만, 한라산과 오름, 오백장군 바위는 지금도 제주에 남아 할망을 기억한다.',
 chapters:[
 {place:'한라산 어리목',lat:33.392,lon:126.495,env:'oreum',title:'치마폭의 흙',
  narr:['설문대할망은 치마폭에 흙을 가득 담아 날랐다.','그 흙을 바다 가운데 부으니 섬이 생기고, 가운데에 높은 한라산이 솟았다.','그런데 해진 치마 구멍으로 흙이 조금씩 흘러내렸다.'],
  beat:'흘러내린 흙덩이를 내려다보며 할망이 당신에게 묻는다. "이 흙을 어찌하면 좋겠느냐?"',
  fallback:[{t:'흘러내린 흙을 그대로 두자고 말한다',tag:'배려'},{t:'흙이 떨어진 자리를 하나하나 세어 본다',tag:'지혜'},{t:'할망을 도와 치마폭 구멍을 붙잡는다',tag:'용기'}],
  after:['흘러내린 흙덩이들은 그대로 굳어 크고 작은 오름이 되었다.','그렇게 제주에는 삼백 개가 넘는 오름이 생겨났다.'],
  lore:'설문대할망은 제주를 만든 거인 여신이다. 치마폭으로 흙을 날라 한라산을 만들었고, 치마 구멍으로 떨어진 흙이 오름이 되었다고 전한다. 한라산 꼭대기가 너무 뾰족하다며 꺾어 던진 봉우리가 산방산이 되었다는 이야기도 있다.'},
 {place:'조천 바닷가',lat:33.543,lon:126.64,env:'sea',title:'명주 속옷과 다리',
  narr:['할망은 섬 사람들에게 한 가지 약속을 했다.','"내게 명주 속옷 한 벌을 지어 주면, 육지까지 다리를 놓아 주마."','속옷 한 벌에는 명주 백 동이 들었다. 섬 사람들은 집집마다 명주를 모았다.'],
  beat:'모은 명주를 세어 보니 아흔아홉 동. 한 동이 모자란다. 사람들이 당신을 바라본다.',
  fallback:[{t:'애쓴 섬 사람들의 마음부터 할망께 전한다',tag:'배려'},{t:'모자란 사실을 할망께 솔직히 아뢴다',tag:'지혜'},{t:'사람들과 함께 한 동을 더 찾아 나선다',tag:'용기'}],
  after:['끝내 명주 한 동은 채워지지 않았고, 속옷은 완성되지 못했다.','할망은 놓던 다리를 멈추었다. 조천 앞바다에 뻗은 바위 자락이 그 다리의 흔적이라 전한다.'],
  lore:'명주 100동 가운데 99동밖에 모이지 않아 속옷을 짓지 못했고, 그래서 제주와 육지 사이에 다리가 놓이지 못했다는 이야기다. 조천과 신촌 바닷가의 바위가 그 다리의 흔적이라고 전한다.'},
 {place:'영실 오백장군',lat:33.362,lon:126.5,env:'stone',title:'오백 아들의 죽',
  narr:['할망에게는 아들 오백 형제가 있었다.','흉년이 든 어느 해, 아들들은 먹을 것을 구하러 나가고 할망은 큰 솥에 죽을 쑤었다.','솥이 너무 커서 할망은 솥 가장자리를 걸으며 죽을 저었다.'],
  beat:'김이 피어오르는 솥가에서 할망의 발이 휘청인다. 당신은 멀리서 그 모습을 본다.',
  fallback:[{t:'할망 곁으로 달려가 손을 내민다',tag:'배려'},{t:'돌아올 아들들에게 알릴 길을 찾는다',tag:'지혜'},{t:'할망의 이름을 크게 부른다',tag:'용기'}],
  after:['할망은 그만 솥에 빠지고 말았다.','돌아온 아들들은 맛있게 죽을 먹다가, 솥 바닥에서 어머니의 뼈를 보고 통곡했다.','슬픔에 잠긴 아들들은 그 자리에서 돌이 되었다. 막내는 차귀도로 가 바위가 되었다.'],
  lore:'한라산 영실의 기암괴석을 오백장군이라 부르는 유래다. 어머니가 빠진 죽을 먹은 것을 알고 슬퍼하다 돌이 된 오백 아들의 이야기로, 막내는 한경면 차귀도 앞바다의 바위가 되었다고 전한다. 지역에 따라 할망이 물장오리에 빠졌다는 이야기도 있다.'}]},
{id:'jacheongbi',name:'자청비',alt:'세경본풀이',card:'사랑과 모험 끝에 농경신이 된 여신',
 summary:'자청비가 남장하고 하늘 문도령과 글공부를 하고, 정수남을 죽였다가 서천꽃밭 환생꽃으로 살리고, 하늘의 칼선다리 시험을 통과해 문도령과 혼인한 뒤 오곡 씨앗을 받아 농경신이 된 이야기.',
 style:{hair:'binyeo',h:'#1e1a18',top:'#e7c45a',skirt:'#b5432f',body:'skirt',prop:'seed',ribbon:'#b5432f',scale:1},
 react:{배려:'고마워요. 그 마음이 제게 큰 힘이 되어요.',지혜:'좋은 꾀예요! 우리 함께라면 해낼 수 있겠어요.',용기:'당신이 앞장서 주니 저도 두렵지 않아요.'},
 intro:'김진국 대감의 딸 자청비는 하늘에 빌어 얻은 귀한 딸이었다.',
 ending:'땅에 오곡 씨앗을 뿌린 자청비는 지금도 제주의 밭을 돌보는 농경의 여신으로 모셔진다.',
 chapters:[
 {place:'애월 빨래터',lat:33.462,lon:126.33,env:'village',title:'하늘 도령과의 만남',
  narr:['어느 날 빨래터에 나간 자청비 앞으로 하늘 옥황의 문도령이 지나갔다.','글공부를 하러 간다는 문도령의 말에, 자청비는 꾀를 냈다.','"제게도 오라비가 있으니 함께 공부하게 해 주세요." 그 오라비는 바로 남장을 한 자청비였다.'],
  beat:'남장을 하고 길을 나서기 직전, 자청비가 당신에게 속삭인다. "들키면 어쩌지요?"',
  fallback:[{t:'걱정되는 마음을 다정히 들어 준다',tag:'배려'},{t:'글 솜씨로 먼저 인정받자고 꾀를 낸다',tag:'지혜'},{t:'당당하게 행동하면 된다고 북돋운다',tag:'용기'}],
  after:['자청비는 삼 년 동안 문도령과 함께 글공부를 했지만 아무도 정체를 알지 못했다.','공부를 마치고 돌아오는 길, 자청비는 비로소 여자임을 밝혔고 두 사람은 사랑을 맹세했다.','문도령은 다시 오겠다는 약속을 남기고 하늘로 돌아갔다.'],
  lore:'세경본풀이는 농경신 자청비의 이야기다. 자청비는 남장을 하고 하늘 도령 문도령과 함께 글공부를 하며 지혜와 용기를 보여 준다. 제주 굿에서 심방이 노래로 풀어 전하는 본풀이 가운데 하나다.'},
 {place:'서천꽃밭 (신화 속 장소)',lat:33.252,lon:126.34,env:'flower',title:'서천꽃밭의 환생꽃',
  narr:['문도령을 기다리던 자청비에게 하인 정수남이 나쁜 마음을 품었다.','산속에서 위협을 받은 자청비는 스스로를 지키려다 정수남을 죽이고 말았다.','부모는 하인을 죽였다며 자청비를 꾸짖었다. 자청비는 그를 되살리러 서천꽃밭으로 떠났다.'],
  beat:'서천꽃밭에는 사람을 되살리는 환생꽃이 핀다. 꽃밭을 지키는 꽃감관이 묻는다. "꽃을 얻으려면 무엇을 내놓겠느냐?"',
  fallback:[{t:'꽃감관의 근심이 무엇인지 먼저 묻는다',tag:'배려'},{t:'꽃밭의 일을 돕고 그 대가로 꽃을 청한다',tag:'지혜'},{t:'어떤 시험이든 받겠다고 나선다',tag:'용기'}],
  after:['자청비는 지혜를 발휘해 서천꽃밭의 환생꽃을 얻었다.','꽃으로 정수남을 되살렸지만, 부모는 사람을 죽이고 살리는 딸을 두려워해 자청비를 집에서 내쫓았다.'],
  lore:'자청비는 남장을 한 채 꽃감관의 사위가 되어 서천꽃밭의 환생꽃을 얻었다고 전한다. 서천꽃밭은 제주 신화에서 생명과 죽음을 다스리는 꽃이 피는 신비한 꽃밭이다.'},
 {place:'한라산 백록담',lat:33.361,lon:126.533,env:'sky',title:'칼선다리와 오곡 씨앗',
  narr:['쫓겨난 자청비는 하늘 옥황으로 올라가 문도령을 다시 만났다.','그러나 문도령의 집안은 땅의 여인을 며느리로 받지 않으려 했다.','시아버지는 숯불 위에 걸린 칼날 다리를 건너라는 시험을 냈다.'],
  beat:'타오르는 숯불 위 칼날 다리 앞에서 자청비가 숨을 고른다. 당신은 어떻게 할까?',
  fallback:[{t:'곁에서 함께 숨을 고르며 응원한다',tag:'배려'},{t:'디딜 자리를 살펴 자청비에게 알려 준다',tag:'지혜'},{t:'먼저 다리 앞에 서서 길을 살핀다',tag:'용기'}],
  after:['자청비는 칼날 다리를 건너 시험을 통과하고 문도령과 혼인했다.','뒤에 하늘에 난리가 일자 자청비가 이를 평정했고, 그 공으로 오곡 씨앗을 받았다.','자청비는 씨앗을 들고 땅으로 내려와 농사를 돌보는 신이 되었다.'],
  lore:'자청비는 중세경, 문도령은 상세경, 정수남은 하세경이 되어 농사와 가축을 돌보는 세경신이 되었다고 전한다. 제주 사람들은 세경신에게 풍년을 빌었다.'}]},
{id:'samseong',name:'고·양·부 삼신인',alt:'삼성신화',card:'땅에서 솟아 탐라국을 연 세 신인',
 summary:'삼성혈에서 솟은 고을나·양을나·부을나가 온평 바닷가에 온 벽랑국 세 공주와 혼인지에서 혼인하고, 활을 쏘아 땅을 나눠 탐라국을 연 이야기.',
 style:{hair:'topknot',h:'#1e1a18',top:'#d8cbb0',vest:'#8b5e3c',skirt:'#6b5a48',body:'pants',prop:'bow',scale:1},
 react:{배려:'그대의 넉넉한 마음을 이 섬이 기억할 것이오.',지혜:'옳은 말이오. 섬을 아는 것이 먼저겠지.',용기:'좋소! 그대의 기개가 사냥꾼 못지않구려.'},
 intro:'태초의 탐라에는 아직 사람이 없었다.',
 ending:'세 신인과 세 공주가 연 탐라국은 오래도록 이어졌고, 삼성혈에서는 지금도 해마다 제사를 올린다.',
 chapters:[
 {place:'삼성혈',lat:33.504,lon:126.529,env:'forest',title:'땅에서 솟은 세 신인',
  narr:['어느 날 한라산 북쪽 모흥혈의 땅에서 세 신인이 솟아났다.','맏이는 고을나, 둘째는 양을나, 셋째는 부을나였다.','세 신인은 가죽옷을 입고 사냥을 하며 살았다.'],
  beat:'사냥을 마친 저녁, 고을나가 당신에게 묻는다. "이 섬에서 우리는 앞으로 어떻게 살아야 하겠소?"',
  fallback:[{t:'세 사람이 서로 나누며 살자고 말한다',tag:'배려'},{t:'땅과 바다를 잘 살펴보자고 말한다',tag:'지혜'},{t:'함께 섬 구석구석을 돌아보자고 나선다',tag:'용기'}],
  after:['세 신인은 함께 사냥한 것을 나누며 섬에서 살아갔다.','그러던 어느 날, 동쪽 바닷가에 무언가 떠밀려 왔다는 소식이 들려왔다.'],
  lore:'제주시 이도동의 삼성혈은 고·양·부 세 성씨의 시조가 솟아났다는 세 구멍이다. 삼성혈 구멍에는 비나 눈이 와도 물이 고이지 않는다는 이야기가 전한다.'},
 {place:'온평 바닷가 (황루알)',lat:33.40,lon:126.888,env:'sea',title:'나무 상자 속 세 공주',
  narr:['동쪽 바닷가에 붉은 흙으로 봉한 나무 상자가 떠밀려 왔다.','상자를 여니 푸른 옷을 입은 세 공주와 망아지, 송아지, 그리고 오곡 씨앗이 들어 있었다.','공주들은 벽랑국 임금이 세 신인의 배필로 보낸 이들이었다.'],
  beat:'낯선 땅에 막 내린 세 공주가 머뭇거린다. 당신은 세 신인과 함께 그들을 맞이한다.',
  fallback:[{t:'먼 길을 온 공주들에게 쉴 곳을 내어 준다',tag:'배려'},{t:'함께 온 씨앗과 가축이 어디에 쓰일지 묻는다',tag:'지혜'},{t:'앞장서서 공주들을 마을로 안내한다',tag:'용기'}],
  after:['세 신인은 공주들을 정성껏 맞이했다.','그리고 가까운 연못가에서 세 쌍이 혼례를 올렸다. 이곳을 혼인지라 부른다.'],
  lore:'성산읍 온평리 바닷가에는 상자가 닿았다는 황루알이 있고, 가까운 곳에 혼례를 올렸다는 혼인지가 있다. 공주들이 가져온 오곡 씨앗과 가축으로 탐라에 농사와 목축이 시작되었다고 전한다.'},
 {place:'삼사석 (화북)',lat:33.517,lon:126.567,env:'field',title:'화살로 정한 땅',
  narr:['혼인한 세 쌍은 살 곳을 나누기로 했다.','세 신인은 높은 곳에 올라 저마다 활을 쏘았다.','화살이 떨어진 곳을 각자의 땅으로 삼기로 한 것이다.'],
  beat:'고을나가 활을 건네며 말한다. "그대도 함께 보시오. 어떤 마음으로 쏘아야 하겠소?"',
  fallback:[{t:'누구도 섭섭하지 않게 쏘자고 말한다',tag:'배려'},{t:'물과 흙이 좋은 쪽을 먼저 살핀다',tag:'지혜'},{t:'힘껏 멀리 쏘아 보자고 활을 당긴다',tag:'용기'}],
  after:['화살이 꽂힌 곳에 따라 세 신인은 땅을 제일도, 제이도, 제삼도로 나누었다.','그들은 오곡을 심고 가축을 길러, 마침내 탐라국을 열었다.'],
  lore:'화북동의 삼사석은 세 신인이 쏜 화살이 꽂혔던 돌이라고 전한다. 이렇게 나눈 땅의 이름이 오늘날 제주시 일도동, 이도동, 삼도동으로 남아 있다.'}]},
{id:'yeongdeung',name:'영등할망',alt:'바람의 여신',card:'바다와 해녀를 지키는 바람의 여신',
 summary:'바람의 여신 영등할망이 음력 2월 초하루 귀덕 복덕개로 들어와 바다에 해산물 씨를 뿌리고, 칠머리당 영등굿의 배웅을 받으며 우도를 거쳐 떠나는 이야기.',
 style:{hair:'wind',h:'#b4b0a8',top:'#4d7a8a',skirt:'#2f4e5c',body:'skirt',prop:'swirl',ribbon:'#cfe3e8',scale:1.1},
 react:{배려:'바다 사람들 걱정을 해 주는구나. 기특하다.',지혜:'바다를 읽을 줄 아는구나. 바람도 네 편이 되겠다.',용기:'파도를 겁내지 않는구나. 내 바람이 너를 밀어 주마.'},
 intro:'해마다 음력 이월 초하루가 되면, 바람의 여신 영등할망이 제주를 찾아온다.',
 ending:'영등할망은 떠났지만, 해마다 이월이면 다시 바람을 타고 돌아와 제주 바다를 살핀다.',
 chapters:[
 {place:'귀덕 복덕개',lat:33.44,lon:126.292,env:'sea',title:'바람을 타고 온 여신',
  narr:['이월 초하루, 서쪽 바다에서 거센 바람이 불어왔다.','영등할망이 한림 귀덕리 복덕개 포구로 들어온 것이다.','사람들은 할망이 딸을 데려오면 날이 좋고, 며느리를 데려오면 비바람이 친다고 말했다.'],
  beat:'포구에 닿은 영등할망이 당신을 내려다본다. "올해 제주 바다는 어떠하냐?"',
  fallback:[{t:'바다에서 일하는 해녀들의 수고를 전한다',tag:'배려'},{t:'올해 바다의 형편을 차근차근 아뢴다',tag:'지혜'},{t:'바닷길을 함께 둘러보자고 청한다',tag:'용기'}],
  after:['영등할망은 고개를 끄덕이고 섬을 돌아볼 채비를 했다.','할망이 머무는 보름 동안, 사람들은 정성을 다해 할망을 맞았다.'],
  lore:'영등할망은 바람과 바다를 다스리는 신으로, 음력 2월 초하루에 제주에 들어와 보름 동안 머문다고 전한다. 한림읍 귀덕리 복덕개는 할망이 들어오는 포구로 알려져 있다.'},
 {place:'김녕 바닷가',lat:33.556,lon:126.76,env:'sea',title:'바다에 뿌린 씨앗',
  narr:['영등할망은 해안을 따라 섬을 한 바퀴 돌았다.','바닷가 곳곳에 미역과 전복, 소라의 씨를 뿌렸다.','할망이 뿌린 씨는 한 해 동안 바다를 풍성하게 한다고 했다.'],
  beat:'할망이 씨앗 주머니를 당신에게 내민다. "이 바다에 너도 한 줌 뿌려 보겠느냐?"',
  fallback:[{t:'해녀들이 자주 드는 바다에 뿌린다',tag:'배려'},{t:'물살과 바위를 살펴 알맞은 곳을 고른다',tag:'지혜'},{t:'거센 파도 너머까지 나아가 뿌린다',tag:'용기'}],
  after:['씨는 물결을 따라 멀리 퍼져 나갔다.','해녀들은 할망이 씨를 뿌린 바다에서 한 해의 물질을 이어 간다.'],
  lore:'영등할망이 바다에 해산물의 씨를 뿌려 주어 해녀와 어부의 바다가 풍요로워진다고 믿었다. 그래서 영등철에는 바다에서 해산물을 따지 않는 풍습이 있었다.'},
 {place:'칠머리당',lat:33.518,lon:126.544,env:'shrine',title:'영등굿과 작별',
  narr:['보름이 지나면 영등할망이 떠날 때가 된다.','건입동 칠머리당에서는 할망을 보내는 영등굿이 열렸다.','심방은 노래와 춤으로 할망을 대접하고, 짚으로 만든 배를 바다에 띄웠다.'],
  beat:'굿판이 무르익자 심방이 당신에게 손짓한다. "할망께 올릴 말씀이 있으면 하시오."',
  fallback:[{t:'바다에 든 이들이 무사하기를 빈다',tag:'배려'},{t:'내년에도 바다를 살펴 달라고 청한다',tag:'지혜'},{t:'내년에도 이 자리에서 맞이하겠다고 약속한다',tag:'용기'}],
  after:['짚배는 물결을 타고 멀어졌다.','영등할망은 우도를 거쳐 제주를 떠났다. 사람들은 내년 이월을 다시 기다렸다.'],
  lore:'제주 칠머리당 영등굿은 영등할망을 맞이하고 보내는 굿으로, 국가무형유산이자 유네스코 인류무형문화유산으로 등재되었다. 할망은 우도를 거쳐 떠난다고 전한다.'}]},
{id:'baekjutto',name:'백주또',alt:'송당본풀이',card:'제주 당신(堂神)들의 어머니 신',
 summary:'강남 천자국에서 온 백주또가 송당에서 소천국과 혼인하고, 남의 소까지 잡아먹은 소천국과 갈라선 뒤, 자손들이 제주 마을마다 당신이 된 이야기.',
 style:{hair:'crown',h:'#1e1a18',top:'#ede6d6',skirt:'#e2d9c4',body:'skirt',prop:'staff',ribbon:'#b5432f',scale:1.15},
 react:{배려:'식구를 먼저 헤아리는 마음, 그것이 당신(堂神)의 마음이다.',지혜:'그래, 땅을 아는 자가 살림을 일으키는 법이지.',용기:'두려움 없는 발걸음이로구나. 마을을 지킬 재목이다.'},
 intro:'제주 당신(堂神)들의 어머니라 불리는 여신, 백주또의 이야기다.',
 ending:'백주또의 자손들은 지금도 제주 마을마다 당에 깃들어 마을 사람들을 지켜 준다.',
 chapters:[
 {place:'송당 마을',lat:33.468,lon:126.79,env:'oreum',title:'송당에 온 백주또',
  narr:['백주또는 먼 강남 천자국에서 태어나 바다를 건너 제주로 왔다.','송당 마을에 이른 백주또는 그곳의 사냥꾼 소천국을 만났다.','두 신은 혼인하여 송당에 자리를 잡았다.'],
  beat:'자식이 늘어 살림이 빠듯해지자 백주또가 당신에게 묻는다. "어찌하면 이 많은 식구를 먹여 살릴까?"',
  fallback:[{t:'식구들이 함께 일을 나누자고 말한다',tag:'배려'},{t:'땅을 일구어 농사를 짓자고 말한다',tag:'지혜'},{t:'새 밭을 일굴 땅을 찾아 나서겠다고 한다',tag:'용기'}],
  after:['백주또는 소천국에게 농사를 지으라 권했다.','소천국은 소를 끌고 밭을 갈러 나갔다.'],
  lore:'송당본풀이는 구좌읍 송당리 본향당의 신 백주또와 소천국의 이야기다. 백주또는 제주에 농사를 권한 여신으로 여겨진다.'},
 {place:'당오름',lat:33.448,lon:126.815,env:'field',title:'소천국의 밭갈이',
  narr:['밭을 갈던 소천국은 몹시 배가 고팠다.','지나던 중이 두고 간 점심을 먹고도 허기가 가시지 않자, 밭 갈던 소를 잡아먹고 말았다.','그것도 모자라 남의 소까지 잡아먹었다.'],
  beat:'이 일을 알게 된 백주또가 노여움에 떨며 당신을 돌아본다. "이 일을 어찌해야 하겠느냐?"',
  fallback:[{t:'소를 잃은 이웃의 마음을 먼저 헤아리자고 한다',tag:'배려'},{t:'잘잘못을 차분히 따져 보자고 한다',tag:'지혜'},{t:'소천국에게 직접 잘못을 따지러 간다',tag:'용기'}],
  after:['백주또는 남의 소까지 잡아먹은 소천국을 소도둑이라 꾸짖었다.','그리고 살림을 가르자고 말했다. 두 신은 그렇게 따로 살게 되었다.'],
  lore:'소를 잡아먹은 소천국과 갈라선 이야기는 사냥과 목축의 삶에서 농사의 삶으로 바뀌어 가던 제주의 모습을 담고 있다고 풀이되기도 한다.'},
 {place:'송당 본향당',lat:33.49,lon:126.765,env:'shrine',title:'제주에 퍼진 자손들',
  narr:['백주또와 소천국 사이에서 아들 열여덟, 딸 스물여덟이 태어났다.','손자는 삼백일흔여덟이나 되었다.','자손들은 제주 곳곳의 마을로 퍼져 나가 그 마을을 지키는 당신이 되었다.'],
  beat:'떠나는 자손들을 바라보며 백주또가 당신에게 말한다. "저 아이들에게 무슨 말을 전해 주겠느냐?"',
  fallback:[{t:'마을 사람들을 아끼며 지키라고 전한다',tag:'배려'},{t:'마을마다 사정을 잘 살피라고 전한다',tag:'지혜'},{t:'어떤 어려움에도 마을을 떠나지 말라고 전한다',tag:'용기'}],
  after:['자손들은 저마다의 마을에 자리를 잡았다.','그래서 제주 사람들은 백주또를 당신들의 어머니, 송당을 신들의 뿌리라 부른다.'],
  lore:'송당 본향당은 제주 당의 뿌리로 여겨진다. 백주또의 자손이 제주 여러 마을의 당신이 되었다고 전하며, 지금도 송당에서는 해마다 당굿이 열린다.'}]}
];
const LIKE={배려:'마을을 품는 따뜻한 여행자',지혜:'길을 읽는 꾀 많은 여행자',용기:'바람에 맞서는 굳센 여행자'};

/* ---------- 도트 스프라이트 ---------- */
function makeSprite(st,sil){
 const W=16,H=26,c=document.createElement('canvas');c.width=W+2;c.height=H+2;const g=c.getContext('2d');
 const p=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x+1,y+1,w,h)};
 const skin='#e8b48a',dark='#2b2420';
 if(st.body==='skirt'){for(let r=0;r<11;r++){const half=3+Math.floor(r/2.4);p(8-half,15+r,half*2,1,st.skirt)}p(4,15,8,1,st.skirt)}
 else{p(5,15,3,10,st.skirt);p(8,15,3,10,st.skirt);p(5,24,3,2,'#3a2e25');p(8,24,3,2,'#3a2e25')}
 p(4,10,8,6,st.top);p(2,11,2,4,st.top);p(12,11,2,4,st.top);p(2,15,2,1,skin);p(12,15,2,1,skin);
 if(st.vest){p(4,10,2,6,st.vest);p(10,10,2,6,st.vest)}
 p(7,10,2,2,'#f2ede0');p(9,12,1,3,st.ribbon||'#b5432f');
 p(7,9,2,1,skin);p(5,3,6,6,skin);p(6,5,1,1,dark);p(9,5,1,1,dark);p(5,7,1,1,'#d98d78');p(10,7,1,1,'#d98d78');p(7,7,2,1,'#a0503c');
 const h=st.h;
 if(st.hair==='bun'){p(5,2,6,2,h);p(4,3,1,4,h);p(11,3,1,4,h);p(6,0,4,2,h);p(5,1,1,1,h);p(10,1,1,1,h)}
 if(st.hair==='binyeo'){p(5,2,6,2,h);p(4,3,1,5,h);p(11,3,1,5,h);p(11,2,3,3,h);p(10,3,5,1,'#d9a93a')}
 if(st.hair==='topknot'){p(5,2,6,2,h);p(4,3,1,3,h);p(11,3,1,3,h);p(7,0,2,2,h);p(5,4,6,1,'#c9b48a')}
 if(st.hair==='wind'){p(5,2,6,2,h);p(4,3,1,6,h);p(11,2,3,2,h);p(12,4,3,1,h);p(13,6,3,1,h);p(14,8,2,1,h)}
 if(st.hair==='crown'){p(5,2,6,2,h);p(4,3,1,6,h);p(11,3,1,6,h);p(5,0,6,2,'#d9a93a');p(5,-1,1,1,'#d9a93a');p(10,-1,1,1,'#d9a93a');p(7,0,2,1,'#b5432f')}
 if(st.prop==='dirt'){p(5,19,2,1,'#5c4630');p(9,21,2,1,'#5c4630');p(6,23,2,1,'#5c4630');p(10,24,2,1,'#5c4630');p(1,15,3,2,'#7a5a3a')}
 if(st.prop==='seed'){p(12,15,3,3,'#6e8b45');p(13,14,1,1,'#e7c45a');p(12,16,1,1,'#e7c45a')}
 if(st.prop==='bow'){p(14,6,1,14,'#8b5e3c');p(13,5,1,1,'#8b5e3c');p(13,20,1,1,'#8b5e3c');p(15,7,1,12,'#e8e4da')}
 if(st.prop==='swirl'){p(0,8,3,1,'#cfe3e8');p(1,9,1,1,'#cfe3e8');p(13,19,3,1,'#cfe3e8');p(0,22,3,1,'#cfe3e8');p(14,11,2,1,'#cfe3e8')}
 if(st.prop==='staff'){p(14,3,1,23,'#d9a93a');p(13,2,3,2,'#b5432f')}
 const im=g.getImageData(0,0,c.width,c.height),d=im.data,cw=c.width,chh=c.height,op=new Uint8Array(cw*chh);
 for(let i=0;i<cw*chh;i++)op[i]=d[i*4+3]>0?1:0;
 for(let y=0;y<chh;y++)for(let x=0;x<cw;x++){const i=y*cw+x;
  if(sil&&op[i]){if(sil==='stone'){const l=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)*.45+55;d[i*4]=l;d[i*4+1]=l*.97;d[i*4+2]=l*.92}else{d[i*4]=34;d[i*4+1]=30;d[i*4+2]=27}}
  if(!op[i]&&((x>0&&op[i-1])||(x<cw-1&&op[i+1])||(y>0&&op[i-cw])||(y<chh-1&&op[i+cw]))){const s1=sil===true;d[i*4]=s1?120:27;d[i*4+1]=s1?110:22;d[i*4+2]=s1?96:19;d[i*4+3]=255}}
 g.putImageData(im,0,0);return c;
}
const SPR={},SIL={},SPRD={},URL_={},SILURL={};
for(const m of MYTHS){SPR[m.id]=makeSprite(m.style);SIL[m.id]=makeSprite(m.style,true);const c=SPR[m.id];SPRD[m.id]={w:c.width,h:c.height,d:new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer)};URL_[m.id]=c.toDataURL();SILURL[m.id]=SIL[m.id].toDataURL()}
const TOKEN=(()=>{const c=document.createElement('canvas');c.width=c.height=9;const g=c.getContext('2d');g.fillStyle='#8a5a12';g.beginPath();g.moveTo(4.5,0);g.lineTo(9,4.5);g.lineTo(4.5,9);g.lineTo(0,4.5);g.fill();g.fillStyle='#e7c45a';g.fillRect(3,2,3,5);g.fillRect(2,3,5,3);g.fillStyle='#fff6d0';g.fillRect(4,3,1,2);return{w:9,h:9,d:new Uint32Array(g.getImageData(0,0,9,9).data.buffer)}})();

/* ---------- 컷신 데이터 ---------- */
const CUTS={
seolmundae:{intro:['giantWalk','바다 한가운데, 산만 한 여신 설문대할망',{env:'sea'}],ch:[
 {cut:[['giantWalk','치마폭에 흙을 담아 날랐다',{env:'sea'}],['mountain','흙을 부으니 섬이 되고 한라산이 솟았다'],['drip','해진 치마 구멍으로 흙이 흘러내렸다']],
  aft:[['oreums','흘러내린 흙덩이는 오름이 되었다'],['oreums','그렇게 삼백여 개의 오름이 생겼다',{many:1}]]},
 {cut:[['talk','"명주 속옷을 지어 주면 육지까지 다리를 놓아 주마"',{who:'villager'}],['gather','섬 사람들은 집집마다 명주를 모았다']],
  aft:[['sadGod','명주 한 동이 끝내 모자랐다'],['bridge','육지로 가던 다리는 바다 위에서 멈추었다',{env:'sea'}]]},
 {cut:[['sons','할망에게는 오백 아들이 있었다'],['pot','흉년, 할망은 큰 솥에 죽을 쑤었다'],['rim','솥가를 걸으며 죽을 저었다']],
  aft:[['fall','할망은 그만 솥에 빠지고 말았다'],['mourn','아들들은 죽 속에서 어머니를 알아보았다'],['petrify','슬픔에 잠긴 아들들은 돌이 되었다']]}]},
jacheongbi:{intro:['appear','하늘에 빌어 얻은 귀한 딸, 자청비'],ch:[
 {cut:[['meet','빨래터에서 하늘 도령 문도령을 만났다',{b:'moon'}],['disguise','자청비는 남장을 하고 따라나섰다']],
  aft:[['study','삼 년 동안 함께 글공부를 했다'],['meet','정체를 밝히고 사랑을 맹세했다',{b:'moon',heart:1}],['ascend','문도령은 하늘로 돌아갔다',{who:'moon'}]]},
 {cut:[['threat','하인 정수남이 나쁜 마음을 품었다',{env:'forest'}],['strike','스스로를 지키려다 그를 죽이고 말았다',{env:'forest'}],['walk','되살릴 꽃을 찾아 서천꽃밭으로']],
  aft:[['bloom','지혜를 발휘해 환생꽃을 얻었다'],['revive','꽃으로 정수남을 되살렸다'],['expel','부모는 그런 딸을 내쫓았다',{env:'village'}]]},
 {cut:[['ascend','자청비는 하늘 옥황으로 올라갔다',{env:'oreum'}],['meet','문도령을 다시 만났다',{b:'moon',heart:1}],['blade','시험은 숯불 위 칼날 다리!']],
  aft:[['cross','칼날 다리를 건너 문도령과 혼인했다'],['seeds','하늘의 난리를 막고 오곡 씨앗을 받았다'],['sprout','땅에 내려와 농사의 신이 되었다',{env:'field'}]]}]},
samseong:{intro:['empty','태초의 탐라에는 사람이 없었다',{env:'oreum'}],ch:[
 {cut:[['rise3','땅속에서 세 신인이 솟아났다'],['three','고을나, 양을나, 부을나'],['hunt','가죽옷을 입고 사냥하며 살았다']],
  aft:[['share','사냥한 것을 나누며 살았다'],['box','어느 날 동쪽 바다에 무언가 떠밀려 왔다',{env:'sea'}]]},
 {cut:[['box','붉은 흙으로 봉한 나무 상자'],['open','세 공주와 망아지, 송아지, 오곡 씨앗!'],['three','벽랑국에서 보낸 배필이었다',{princess:1}]],
  aft:[['greet','세 신인은 공주들을 맞이했다'],['wedding','혼인지에서 세 쌍이 혼례를 올렸다',{env:'oreum'}]]},
 {cut:[['three','이제 살 곳을 나누기로 했다',{pairs:1}],['arrows','높은 곳에 올라 활을 쏘았다']],
  aft:[['divide','화살이 꽂힌 곳으로 땅을 나누었다'],['kingdom','오곡을 심어 탐라국을 열었다']]}]},
yeongdeung:{intro:['windIn','음력 이월 초하루, 바람의 여신이 온다',{env:'sea'}],ch:[
 {cut:[['storm','서쪽 바다에서 거센 바람이 불었다'],['windIn','할망이 귀덕 복덕개로 들어왔다'],['daughter','딸과 오면 맑고, 며느리와 오면 비바람']],
  aft:[['nod','할망은 섬을 돌아볼 채비를 했다'],['welcome','사람들은 정성껏 할망을 맞았다',{env:'village'}]]},
 {cut:[['tour','해안을 따라 섬을 한 바퀴 돌았다',{env:'sea'}],['seeds','미역, 전복, 소라의 씨를 뿌렸다',{sea:1,env:'sea'}]],
  aft:[['seedsSpread','씨는 물결을 따라 퍼져 나갔다',{env:'sea'}],['haenyeo','해녀들은 그 바다에서 물질을 한다',{env:'sea'}]]},
 {cut:[['ritual','칠머리당에서 영등굿이 열렸다'],['strawboat','심방은 짚배를 바다에 띄웠다',{env:'sea'}]],
  aft:[['boatAway','짚배는 물결을 타고 멀어졌다',{env:'sea'}],['windOut','할망은 우도를 거쳐 떠났다',{env:'sea'}]]}]},
baekjutto:{intro:['appear','제주 당신들의 어머니, 백주또'],ch:[
 {cut:[['windIn','강남 천자국에서 바다를 건너왔다',{env:'sea',walk:1}],['meet','송당에서 사냥꾼 소천국을 만났다',{b:'socheon'}],['wedding','두 신은 혼인했다',{b:'socheon'}]],
  aft:[['talk','"농사를 지어 식구를 먹여 살립시다"',{who:'socheon'}],['plow','소천국은 소를 끌고 밭을 갈러 나갔다',{env:'field'}]]},
 {cut:[['plow','밭을 갈던 소천국은 몹시 배가 고팠다',{hungry:1}],['eatcow','밭 갈던 소를 잡아먹었다'],['eatcow','남의 소까지 잡아먹었다',{two:1}]],
  aft:[['anger','"소도둑이로구나!"'],['part','두 신은 따로 살게 되었다']]},
 {cut:[['family','아들 열여덟, 딸 스물여덟'],['family','손자는 삼백일흔여덟',{many:1}]],
  aft:[['spread','자손들은 마을마다 당신이 되었다'],['shrineGlow','송당은 신들의 뿌리가 되었다']]}]}};

/* ---------- 컷신 등장인물과 연출 ---------- */
const EXST={moon:{hair:'topknot',h:'#1e1a18',top:'#3e6fa8',skirt:'#2a4a78',body:'pants',ribbon:'#e7c45a'},
 jcbm:{hair:'topknot',h:'#1e1a18',top:'#e7c45a',skirt:'#6b5a48',body:'pants',ribbon:'#b5432f'},
 sunam:{hair:'topknot',h:'#2b2420',top:'#8a7a5a',skirt:'#5a4a3a',body:'pants',ribbon:'#5a4a3a'},
 socheon:{hair:'topknot',h:'#1e1a18',top:'#8b5e3c',vest:'#5a3a22',skirt:'#5a4a3a',body:'pants',prop:'bow',ribbon:'#5a3a22'},
 princess:{hair:'binyeo',h:'#1e1a18',top:'#5f93c0',skirt:'#3e6fa8',body:'skirt',ribbon:'#e7c45a'},
 son:{hair:'topknot',h:'#1e1a18',top:'#a08c68',skirt:'#6b5a48',body:'pants',ribbon:'#6b5a48'},
 villager:{hair:'bun',h:'#1e1a18',top:'#d8cbb0',skirt:'#8a7a5a',body:'skirt',ribbon:'#8a7a5a'},
 simbang:{hair:'topknot',h:'#1e1a18',top:'#f2ede0',skirt:'#f2ede0',body:'skirt',ribbon:'#b5432f',prop:'staff'},
 haenyeo:{hair:'bun',h:'#1e1a18',top:'#3a3430',skirt:'#3a3430',body:'pants',ribbon:'#f2ede0'},
 yang:{hair:'topknot',h:'#1e1a18',top:'#c9b48a',vest:'#6b4a32',skirt:'#5a4a3a',body:'pants',prop:'bow'},
 bu:{hair:'topknot',h:'#1e1a18',top:'#e0d2b4',vest:'#a06a3c',skirt:'#6b5a48',body:'pants',prop:'bow'}};
const EXS={};for(const k in EXST)EXS[k]=makeSprite(EXST[k]);EXS.stone=makeSprite(EXST.son,'stone');
const E=p=>p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2,L=(a,b,p)=>a+(b-a)*p;
function put(g,s,x,feet,sc=2,al=1,flip=false){if(al<=0)return;g.save();g.globalAlpha=Math.min(1,al);g.imageSmoothingEnabled=false;const w=s.width*sc,h=s.height*sc;g.translate(Math.round(x),Math.round(feet));if(flip)g.scale(-1,1);g.drawImage(s,-w/2,-h,w,h);g.restore()}
function putRot(g,s,x,y,sc,ang){g.save();g.imageSmoothingEnabled=false;g.translate(x,y);g.rotate(ang);const w=s.width*sc,h=s.height*sc;g.drawImage(s,-w/2,-h,w,h);g.restore()}
const rect=(g,c,x,y,w=1,h=1)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
const tint=(g,c)=>{g.fillStyle=c;g.fillRect(0,0,160,90)};
function spark(g,x,y,t,n=10,r=18){for(let i=0;i<n;i++){const a=t/600+i*2.4,rr=r*(.5+.5*Math.sin(t/300+i));rect(g,i%2?'#e7c45a':'#f4ead2',x+Math.cos(a)*rr,y+Math.sin(a)*rr*.6,1+(i%2),1+(i%2))}}
function heart(g,x,y){const c='#d9534f';rect(g,c,x,y,2,1);rect(g,c,x+3,y,2,1);rect(g,c,x-1,y+1,7,2);rect(g,c,x,y+3,5,1);rect(g,c,x+1,y+4,3,1);rect(g,c,x+2,y+5,1,1)}
function cow(g,x,y,c){g.save();g.translate(x,y);g.scale(2,2);cow1(g,0,0,c);g.restore()}
function cow1(g,x,y,c='#6b4a32'){rect(g,c,x-8,y-9,16,6);rect(g,'#f2ede0',x-4,y-8,4,3);for(const lx of [-7,-4,3,6])rect(g,c,x+lx,y-3,2,3);rect(g,c,x+7,y-12,5,5);rect(g,'#e8e4da',x+8,y-14,1,2);rect(g,'#e8e4da',x+11,y-14,1,2);rect(g,'#2b2420',x+10,y-10,1,1)}
function house(g,x,y){rect(g,'#3e3b39',x-12,y-12,24,12);g.fillStyle='#b59a5a';g.beginPath();g.ellipse(x,y-12,15,7,0,Math.PI,0);g.fill();rect(g,'#5a4030',x-3,y-8,6,8)}
function drawPot(g,x,y,t){g.fillStyle='#2a2622';g.beginPath();g.ellipse(x,y,36,14,0,0,7);g.fill();g.fillStyle='#4a4440';g.beginPath();g.ellipse(x,y-10,36,6,0,0,7);g.fill();g.fillStyle='#c9a06a';g.beginPath();g.ellipse(x,y-10,31,4,0,0,7);g.fill();for(let i=0;i<8;i++){const k=(t/40+i*9)%40;rect(g,'rgba(240,236,228,.5)',x-24+i*7+Math.sin(t/300+i)*2,y-14-k,2,2)}}
function boat(g,x,y,sc=1){g.save();g.translate(x,y);g.scale(sc,sc);g.fillStyle='#c9a85a';g.beginPath();g.moveTo(-10,0);g.lineTo(10,0);g.lineTo(7,4);g.lineTo(-7,4);g.fill();g.fillStyle='#8b5e3c';g.fillRect(0,-12,1,12);g.fillStyle='#e8d8a8';g.beginPath();g.moveTo(1,-11);g.lineTo(8,-3);g.lineTo(1,-3);g.fill();g.restore()}
function streaks(g,t,n=12,sp=.25,a=.4){g.fillStyle=`rgba(255,255,255,${a})`;for(let i=0;i<n;i++){const x=((i*57+t*sp)%200)-20,y=(i*13)%60+4;g.fillRect(x|0,y,14,1)}}
function rain(g,t,n=40){g.fillStyle='rgba(205,215,225,.6)';for(let i=0;i<n;i++){const x=((i*41+t*.22)%180)-10,y=(i*29+t*.55)%90;g.fillRect(x|0,y|0,1,3)}}
function stem(g,x,h,c){rect(g,'#3e5a2a',x,86-h,1,h);rect(g,c,x-1,85-h,3,2)}
function dang(g,x,y){rect(g,'#5a4030',x-1,y-8,2,8);g.fillStyle='#3e5a2a';g.beginPath();g.ellipse(x,y-10,6,4,0,0,7);g.fill();rect(g,'#b5432f',x-4,y-8,1,3);rect(g,'#e7c45a',x-1,y-7,1,3);rect(g,'#3e6fa8',x+3,y-8,1,3)}
function coals(g,t){rect(g,'#2a2420',0,74,160,16);for(let x=0;x<160;x+=3)rect(g,((x+(t/120|0))%7<3)?'#e7a13a':'#b5432f',x,72+((x*7)%3),3,4);rect(g,'#d8dce0',0,68,160,1);g.fillStyle='#c0c6cc';for(let x=0;x<160;x+=4){g.beginPath();g.moveTo(x,68);g.lineTo(x+2,64);g.lineTo(x+4,68);g.fill()}g.fillStyle=`rgba(231,161,58,${.12+.06*Math.sin(t/90)})`;g.fillRect(0,40,160,34)}
const SAM=()=>[SPR.samseong,EXS.yang,EXS.bu];
const walkB=(t,k=0)=>(((t/150)|0)+k)%2;
const A={
appear(g,p,t,o,S){put(g,S.god,100,86,S.gs,E(Math.min(1,p*1.6)));spark(g,100,50,t,14,24)},
walk(g,p,t,o,S){put(g,o.who?EXS[o.who]:S.god,L(-20,104,E(p)),86-walkB(t),S.gs)},
giantWalk(g,p,t,o,S){const x=L(-30,112,p);put(g,S.god,x,90-walkB(t),3);for(let i=0;i<6;i++){const k=(t/40+i*13)%40;rect(g,'#7a5a3a',x-12+i*4,46+k,2,2)}},
mountain(g,p,t,o,S){const h=E(p)*38;g.fillStyle='#55704a';g.beginPath();g.moveTo(10,64);g.lineTo(66,64-h);g.lineTo(90,64-h);g.lineTo(140,64);g.fill();if(p>.75)rect(g,'#e8e4da',68,64-h,20,3);for(let i=0;i<14;i++){const k=(t/30+i*17)%Math.max(4,60-h);rect(g,'#7a5a3a',64+(i*7)%28,k,2,2)}put(g,S.god,146,92,3)},
drip(g,p,t,o,S){const n=Math.floor(p*7),gx=L(96,126,p);for(let i=0;i<n;i++){g.fillStyle=['#5f7a3b','#6e8b45','#557035'][i%3];g.beginPath();g.ellipse(10+i*13,72,9,Math.min(7,(p*7-i)*7)+.5,0,Math.PI,0);g.fill()}put(g,S.god,gx,92,3);for(let i=0;i<5;i++){const k=(t/25+i*11)%26;rect(g,'#7a5a3a',gx-8+i*3,62+k,2,2)}},
oreums(g,p,t,o,S){const n=o.many?18:8,Rn=rng(o.many?9:4);for(let i=0;i<n;i++){const x=6+Rn()*148,w=5+Rn()*9,y=64+Rn()*22,ap=clamp(p*n*1.3-i,0,1);if(ap<=0)continue;g.fillStyle=['#5f7a3b','#6e8b45','#557035','#7e9a52'][i%4];g.beginPath();g.ellipse(x,y,w,w*.55*E(ap)+.5,0,Math.PI,0);g.fill()}},
talk(g,p,t,o,S){put(g,EXS[o.who||'villager'],46,86,2);put(g,S.god,112,86,S.gs);const bx=S.gs>2?74:84,by=S.gs>2?14:18;rect(g,'#f4ead2',bx,by,24,11);rect(g,'#f4ead2',bx+4,by+11,3,3);for(let i=0;i<3;i++)if(((t/300|0)%4)>i)rect(g,'#2b2420',bx+6+i*5,by+5,2,2)},
gather(g,p,t,o,S){const n=Math.floor(p*12);for(let i=0;i<n;i++){rect(g,'#f2ede0',62+(i%4)*7,80-((i/4)|0)*4,6,3);rect(g,'#c9bfa8',62+(i%4)*7,83-((i/4)|0)*4,6,1)}for(let k=0;k<3;k++){const ph=(p*2.4+k/3)%1,x=L(-16,56,ph);put(g,EXS.villager,x,86-walkB(t,k),2);rect(g,'#f2ede0',x+6,58,6,4)}put(g,S.god,140,92,3)},
sadGod(g,p,t,o,S){put(g,S.god,96,90,S.gs);tint(g,'rgba(20,30,50,.35)');for(let i=0;i<8;i++){const k=(t/30+i*12)%60;rect(g,'#8fb0d8',20+i*16,k,1,3)}},
bridge(g,p,t,o,S){const n=Math.min(9,Math.floor(p*14));for(let i=0;i<n;i++){rect(g,'#2a2826',6+i*9,57,8,4);rect(g,'#4a4644',6+i*9,57,8,1)}if(p>.68&&(t/250|0)%2){rect(g,'#b5432f',92,40,2,8);rect(g,'#b5432f',92,50,2,2)}put(g,S.god,138,92,3)},
sons(g,p,t,o,S){const n=Math.floor(E(p)*40);for(let i=0;i<n;i++)put(g,EXS.son,8+(i%10)*10,68+((i/10)|0)*6,1);put(g,S.god,140,92,3)},
pot(g,p,t,o,S){drawPot(g,64,78,t);put(g,S.god,L(180,128,E(p)),92,S.gs)},
rim(g,p,t,o,S){drawPot(g,64,78,t);const x=64+Math.sin(t/650)*26,j=p>.7?Math.sin(t/40)*2:0;put(g,S.god,x+j,69,2)},
fall(g,p,t,o,S){drawPot(g,64,78,t);g.save();g.beginPath();g.rect(0,0,160,68);g.clip();put(g,S.god,64,L(69,130,E(p)),2);g.restore();if(p>.4)for(let i=0;i<10;i++){const k=(p-.4)*60;rect(g,'#c9a06a',64+Math.cos(i)*k*(.5+i/20),66-Math.abs(Math.sin(i*1.7))*k*.6+k*k/40,2,2)}},
mourn(g,p,t,o,S){drawPot(g,64,78,t);for(let i=0;i<12;i++){const x=i<6?8+i*5:114+(i-6)*7;put(g,EXS.son,x,72+(i%2)*8,1)}tint(g,'rgba(20,30,60,.3)');for(let i=0;i<10;i++){const k=(t/28+i*9)%20;rect(g,'#8fb0d8',(i<5?10+i*6:116+(i-5)*8),48+k,1,2)}},
petrify(g,p,t,o,S){for(let i=0;i<12;i++){const x=8+i*13,f=72+(i%3)*6;put(g,EXS.son,x,f,1.4,1-E(p));put(g,EXS.stone,x,f,1.4,E(p))}},
meet(g,p,t,o,S){const q=E(Math.min(1,p*1.5));put(g,o.a?EXS[o.a]:S.god,L(6,62,q),86-(q<1?walkB(t):0),2);put(g,EXS[o.b],L(156,100,q),86-(q<1?walkB(t,1):0),2,1,true);if(o.heart&&p>.5)heart(g,78,40-(p-.5)*30)},
disguise(g,p,t,o,S){put(g,p<.45?S.god:EXS.jcbm,82,86,2);if(p>.35&&p<.55)tint(g,`rgba(255,250,235,${Math.max(0,1-Math.abs(p-.45)*10)})`);if(p>.55)spark(g,82,50,t,8,16)},
study(g,p,t,o,S){const a=p*3*Math.PI*2,sx=80-Math.cos(a)*64,sy=56-Math.abs(Math.sin(a))*44;rect(g,Math.sin(a)>=0?'#f2c84b':'#e8e4da',sx-3,sy-3,6,6);put(g,EXS.jcbm,58,86,2);put(g,EXS.moon,104,86,2);rect(g,'#6b4a32',70,74,22,4);rect(g,'#f2ede0',74,72,6,2);rect(g,'#f2ede0',82,72,6,2)},
ascend(g,p,t,o,S){const s=o.who?EXS[o.who]:S.god,f=L(86,-6,E(p));g.fillStyle='rgba(244,240,230,.8)';for(let i=0;i<4;i++){g.beginPath();g.ellipse(20+i*40,20+(i%2)*10,14,4,0,0,7);g.fill()}put(g,s,100,f,2);spark(g,100,f+6,t,10,14)},
threat(g,p,t,o,S){put(g,S.god,106,86,2);put(g,EXS.sunam,L(-12,66,E(p)),86-walkB(t),2);if(p>.6)tint(g,`rgba(181,67,47,${.18+.12*Math.sin(t/80)})`)},
strike(g,p,t,o,S){put(g,S.god,106,86,2);if(p<.42)put(g,EXS.sunam,66,86,2);else putRot(g,EXS.sunam,66,86,2,-Math.PI/2*Math.min(1,(p-.42)*5));if(p>.36&&p<.5)tint(g,'rgba(255,250,235,.7)')},
bloom(g,p,t,o,S){const Rn=rng(21);for(let i=0;i<30;i++){const x=4+Rn()*152,h=(6+Rn()*14)*E(p);if(h>1)stem(g,x,h,['#e7c45a','#e58aa0','#f2ede0','#c0503a','#8fb0d8'][i%5])}put(g,S.god,120,86,2);spark(g,120,52,t,12,20)},
revive(g,p,t,o,S){putRot(g,EXS.sunam,66,86,2,-Math.PI/2*(1-E(p)));put(g,S.god,112,86,2);spark(g,66,62,t,12,22);rect(g,'#e58aa0',100,58,3,3)},
expel(g,p,t,o,S){put(g,S.god,L(48,176,p),86-walkB(t),2);rain(g,t,50);tint(g,'rgba(20,30,50,.25)')},
blade(g,p,t,o,S){coals(g,t);put(g,S.god,16,68,2);if(p>.3)put(g,EXS.moon,146,68,2,1,true)},
cross(g,p,t,o,S){coals(g,t);put(g,S.god,L(14,128,p),68-walkB(t),2);put(g,EXS.moon,146,68,2,1,true);if(p>.85)heart(g,134,22)},
seeds(g,p,t,o,S){put(g,S.god,112,86,S.gs);for(let i=0;i<26;i++){const ph=(p*1.6+i/26)%1,x=106-ph*(30+(i*37)%80),y=L(60,o.sea?58:82,ph)-Math.sin(ph*Math.PI)*14;rect(g,i%3?'#e7c45a':'#7e9a52',x,y,2,2)}if(o.sea){g.strokeStyle='rgba(244,234,210,.5)';for(let i=0;i<4;i++){g.beginPath();g.ellipse(30+i*18,58,(t/40+i*6)%10+1,2,0,0,7);g.stroke()}}},
sprout(g,p,t,o,S){for(let r=0;r<4;r++)for(let i=0;i<14;i++){const h=Math.max(0,E(p)*8-((i+r)%5)*.8);if(h>.5){const x=6+i*8+(r%2)*4,y=68+r*6;rect(g,'#5f8040',x,y-h,1,h);rect(g,'#7e9a52',x-1,y-h,3,1)}}put(g,S.god,132,86,2);spark(g,132,52,t,10,18)},
empty(g,p,t,o,S){rect(g,'#f2c84b',76,L(64,26,E(p)),8,8);streaks(g,t,6,.15,.3)},
rise3(g,p,t,o,S){const s=SAM();g.save();g.beginPath();g.rect(0,0,160,80);g.clip();s.forEach((sp,i)=>put(g,sp,50+i*30,L(140,80,E(clamp(p*1.3-i*.12,0,1))),2));g.restore();for(let i=0;i<3;i++){g.fillStyle='#2a2622';g.beginPath();g.ellipse(50+i*30,80,9,3,0,0,7);g.fill()}if(p>.6)spark(g,80,46,t,12,30)},
three(g,p,t,o,S){const s=SAM(),b=i=>(((t/300)|0)+i)%2;if(o.pairs)s.forEach((sp,i)=>{put(g,sp,24+i*48,86-b(i),1.6);put(g,EXS.princess,42+i*48,86-b(i+1),1.6)});else s.forEach((sp,i)=>put(g,o.princess?EXS.princess:sp,50+i*30,86-b(i),2))},
hunt(g,p,t,o,S){const x0=L(-30,150,p);SAM().forEach((sp,i)=>put(g,sp,x0-i*22,86-((((t/100)|0)+i)%2)*2,1.8));for(let i=0;i<3;i++){const x=x0+30+((t/4+i*40)%60);rect(g,'#8b5e3c',x,50+i*6,7,1);rect(g,'#e8e4da',x+7,50+i*6,1,1)}},
share(g,p,t,o,S){const s=SAM();put(g,s[2],80,72,1.8);rect(g,'#5a4030',70,80,20,3);for(let i=0;i<6;i++)rect(g,i%2?'#e7a13a':'#b5432f',72+i*3,74-(((t/90)|0)+i)%5,2,5);rect(g,'#8b5e3c',74,70,12,3);put(g,s[0],44,86,2);put(g,s[1],116,86,2,1,true)},
box(g,p,t,o,S){const x=L(172,64,E(p)),y=53+Math.sin(t/300)*2;rect(g,'#6b4a32',x-7,y-2,14,3);rect(g,'#8b5e3c',x-7,y+1,14,6);rect(g,'#b5432f',x-1,y+2,3,3)},
open(g,p,t,o,S){rect(g,'#8b5e3c',40,74,16,8);rect(g,'#6b4a32',40,74-E(p)*8,16,3);for(let i=0;i<3;i++)put(g,EXS.princess,86+i*22,86,2,clamp(p*2-i*.3,0,1));if(p>.4){cow(g,20,88)}spark(g,48,60,t,10,14)},
greet(g,p,t,o,S){const q=E(p);SAM().forEach((sp,i)=>put(g,sp,L(-30,26,q)+i*18,86,1.8));for(let i=0;i<3;i++)put(g,EXS.princess,L(190,100,q)+i*18,86,1.8,1,true)},
wedding(g,p,t,o,S){rect(g,'#b5432f',20,16,120,3);rect(g,'#3e6fa8',20,19,120,3);if(o.b){put(g,S.god,66,86,2);put(g,EXS[o.b],98,86,2,1,true)}else SAM().forEach((sp,i)=>{put(g,sp,22+i*48,86,1.6);put(g,EXS.princess,40+i*48,86,1.6)});for(let i=0;i<18;i++){const y=(t/25+i*17)%80,x=(i*29+Math.sin(t/400+i)*6+160)%160;rect(g,i%2?'#e58aa0':'#d9534f',x,y+8,2,1)}},
arrows(g,p,t,o,S){SAM().forEach((sp,i)=>put(g,sp,16+i*16,86,1.6));for(let i=0;i<3;i++){const q=clamp(p*1.6-i*.25,0,1);if(q<=0)continue;const x=L(56,92+i*24,q),y=L(54,84,q)-Math.sin(q*Math.PI)*30;rect(g,'#8b5e3c',x-6,y,6,1);rect(g,'#e8e4da',x,y,2,1)}},
divide(g,p,t,o,S){g.globalAlpha=E(p)*.8;rect(g,'#7e9a52',0,64,53,26);rect(g,'#b59a6a',53,64,54,26);rect(g,'#5f8040',107,64,53,26);g.globalAlpha=1;for(let i=0;i<3;i++){rect(g,'#8b5e3c',26+i*54,70,1,8);rect(g,'#e8e4da',25+i*54,69,3,1)}const a=clamp(p*2-.8,0,1);if(a>0)SAM().forEach((sp,i)=>{put(g,sp,14+i*54,88,1.3,a);put(g,EXS.princess,40+i*54,88,1.3,a)})},
kingdom(g,p,t,o,S){for(let y=70;y<90;y+=4)rect(g,'#6e5233',0,y,160,1);[[18,72],[48,68],[112,68],[142,72]].forEach(([x,y],i)=>{if(p>i*.18)house(g,x,y)});rect(g,'#8b5e3c',80,30,1,40);const w=Math.sin(t/200)*2;g.fillStyle='#b5432f';g.beginPath();g.moveTo(81,30);g.lineTo(96,33+w);g.lineTo(81,38);g.fill();spark(g,84,34,t,10,16)},
storm(g,p,t,o,S){tint(g,'rgba(30,40,60,.35)');streaks(g,t*2.2,24,.5,.5);for(let x=0;x<160;x+=6)rect(g,'#cfe3e8',(x+t/40)%160,50+Math.sin(t/200+x)*3,4,2)},
windIn(g,p,t,o,S){const q=E(p);if(o.walk)put(g,S.god,L(-20,104,q),86-walkB(t),S.gs);else{const x=L(-30,104,q),f=L(56,86,q);put(g,S.god,x,f,S.gs);g.strokeStyle='rgba(207,227,232,.8)';for(let i=0;i<4;i++){g.beginPath();g.arc(x-14-i*6,f-20+i*4,4+i,0,Math.PI*1.5);g.stroke()}}streaks(g,t,14,.35,.45)},
daughter(g,p,t,o,S){const a=p<.5;put(g,S.god,80,86,2);put(g,EXS.princess,34,86,2,a?1:.4);put(g,EXS.villager,126,86,2,a?.4:1);if(a)rect(g,'#f2c84b',30,12,8,8);else{g.fillStyle='#8a9098';g.beginPath();g.ellipse(126,14,12,5,0,0,7);g.fill();for(let i=0;i<5;i++)rect(g,'#8fb0d8',118+i*4,20+(((t/60)|0)+i*5)%10,1,3)}},
nod(g,p,t,o,S){put(g,S.god,100,86+(((t/320)|0)%2)*2,S.gs);spark(g,100,48,t,10,22);streaks(g,t,6,.2,.3)},
welcome(g,p,t,o,S){for(let i=0;i<3;i++)put(g,EXS.villager,22+i*18,86+((((t/420)|0)+i)%2)*2,1.8);rect(g,'#6b4a32',74,78,20,3);rect(g,'#5a4030',76,81,2,5);rect(g,'#5a4030',90,81,2,5);for(let i=0;i<4;i++)rect(g,['#e7c45a','#d9534f','#f2ede0','#e58a3a'][i],76+i*4,75,3,3);put(g,S.god,124,86,S.gs)},
tour(g,p,t,o,S){const x=L(-20,180,p);put(g,S.god,x,86-walkB(t),S.gs);for(let i=0;i<8;i++)rect(g,'#e7c45a',x-12-i*9,74+((i*7)%6),1,1)},
seedsSpread(g,p,t,o,S){for(let k=0;k<4;k++){const r=(t/22+k*18)%70;g.strokeStyle=`rgba(231,196,90,${1-r/70})`;g.beginPath();g.ellipse(80,57,r+1,r/6+.5,0,0,7);g.stroke()}spark(g,80,56,t,12,30)},
haenyeo(g,p,t,o,S){g.save();g.beginPath();g.rect(0,0,160,58);g.clip();for(let i=0;i<4;i++){const ph=((t/1800)+i*.27)%1,d=ph<.6?0:Math.sin((ph-.6)/.4*Math.PI)*30;put(g,EXS.haenyeo,24+i*36,72+d,1.6)}g.restore();g.fillStyle='#e58a3a';for(let i=0;i<4;i++){g.beginPath();g.ellipse(34+i*36,55,3,2,0,0,7);g.fill()}},
ritual(g,p,t,o,S){put(g,S.god,128,86,S.gs,.45);const beat=(t/380)|0;put(g,EXS.simbang,84,86-(beat%2)*3,2,1,beat%2===1);rect(g,'#8b5e3c',50,74,10,8);rect(g,'#f2ede0',50,74,10,2);if(beat%2)tint(g,'rgba(231,196,90,.08)')},
strawboat(g,p,t,o,S){put(g,EXS.simbang,26,86,2);boat(g,L(44,92,E(p)),56+Math.sin(t/300))},
boatAway(g,p,t,o,S){g.globalAlpha=1-p*.7;boat(g,L(92,150,p),54,L(1,.35,p));g.globalAlpha=1},
windOut(g,p,t,o,S){g.fillStyle='#4f6b3a';g.beginPath();g.ellipse(140,52,12,3,0,Math.PI,0);g.fill();const q=E(p);put(g,S.god,L(80,170,q),L(86,40,q),S.gs,1-p*.5);streaks(g,t,14,.4,.45)},
plow(g,p,t,o,S){const x=L(10,110,o.hungry?Math.min(p,.6):p),j=o.hungry&&p>.6?Math.sin(t/40)*1.5:0;for(let y=70;y<90;y+=4)rect(g,'#6e5233',0,y,x,1);put(g,EXS.socheon,x+j,86,2);cow(g,x+36,88);if(o.hungry&&p>.6){rect(g,'#f4ead2',x-6,22,22,10);for(let i=0;i<3;i++)rect(g,'#2b2420',x-2+i*5,26,2,2)}},
eatcow(g,p,t,o,S){put(g,EXS.socheon,46,86-(((t/200)|0)%2),2);const fade=clamp(1-(p-.45)*6,0,1);if(!o.two){g.globalAlpha=fade;cow(g,84,88);g.globalAlpha=1}else{g.globalAlpha=fade;cow(g,124,88,'#4a3a2a');g.globalAlpha=1}const cx=o.two?124:84;if(p>.42&&p<.75)for(let i=0;i<10;i++){const k=(p-.42)*80;rect(g,'#c9c4ba',cx+Math.cos(i*1.3)*k*.5,76+Math.sin(i*1.9)*k*.3,3,3)}},
anger(g,p,t,o,S){put(g,S.god,86+Math.sin(t/30)*2,86,S.gs);tint(g,`rgba(181,67,47,${.16+.1*Math.sin(t/120)})`);if((p>.25&&p<.32)||(p>.65&&p<.72)){tint(g,'rgba(255,250,235,.5)');g.strokeStyle='#f4ead2';g.lineWidth=2;g.beginPath();g.moveTo(130,0);g.lineTo(122,16);g.lineTo(130,18);g.lineTo(118,40);g.stroke();g.lineWidth=1}},
part(g,p,t,o,S){const q=E(p);put(g,S.god,L(88,150,q),86-walkB(t),S.gs);put(g,EXS.socheon,L(72,8,q),86-walkB(t,1),2,1,true)},
family(g,p,t,o,S){const n=Math.floor(E(p)*(o.many?72:26));for(let i=0;i<n;i++)put(g,i%2?EXS.son:EXS.princess,6+(i%12)*9,68+((i/12)|0)*4,.9);put(g,S.god,134,86,S.gs)},
spread(g,p,t,o,S){[[14,60],[44,58],[116,58],[146,60]].forEach(([x,y],i)=>{if(p>.3+i*.12)dang(g,x,y)});for(let i=0;i<10;i++){const d=i%2?1:-1,x=80+d*(L(0,90,p)+(i>>1)*7);put(g,i%3?EXS.son:EXS.princess,x,86-walkB(t,i),1.1)}},
shrineGlow(g,p,t,o,S){for(let k=0;k<3;k++){g.fillStyle=`rgba(231,196,90,${.12+.06*Math.sin(t/300+k)})`;g.beginPath();g.ellipse(35,30,20+k*8,12+k*5,0,0,7);g.fill()}spark(g,35,30,t,14,26);put(g,S.god,112,86,S.gs)}
};

/* ---------- 상태 ---------- */
const KEY='tamra.v1';let SAVE={codex:{},run:null};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&typeof s==='object')SAVE={codex:s.codex||{},run:s.run||null}}catch(e){}
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(SAVE))}catch(e){}};
let RUN=SAVE.run&&MYTHS.some(m=>m.id===SAVE.run.myth)?SAVE.run:null;
const MY=()=>MYTHS.find(m=>m.id===RUN.myth),CH=()=>MY().chapters[RUN.ch];
const WEATHERS=['맑음','바람','비','안개'];
const d0=new Date();let weather=WEATHERS[(d0.getFullYear()*372+d0.getMonth()*31+d0.getDate())%4];
const TODS=['새벽','낮','저녁','밤'];let todOver=null;
function tod(){if(todOver)return todOver;const h=new Date().getHours();return h>=4&&h<7?'새벽':h>=7&&h<17?'낮':h>=17&&h<20?'저녁':'밤'}
const TOD={새벽:{top:'#3b4a6b',hor:'#e7a97a',fog:'#8c8fa3',amb:.85},낮:{top:'#6fa8d6',hor:'#d6ebf0',fog:'#c9d7dc',amb:1},저녁:{top:'#5a3e6b',hor:'#f09a5a',fog:'#a0786a',amb:.85},밤:{top:'#0f1630',hor:'#2b3558',fog:'#141a30',amb:.55}};
function sky(){const b=TOD[tod()];let top=hex(b.top),hor=hex(b.hor),fog=hex(b.fog),fd=9,amb=b.amb;
 if(weather==='비'){const g=hex('#5f666e');top=mixc(top,g,.6);hor=mixc(hor,g,.6);fog=mixc(fog,g,.5);fd=6;amb*=.85}
 if(weather==='안개'){const g=hex('#c8ccc8');hor=mixc(hor,g,.6);fog=tod()==='밤'?hex('#3a3f4a'):g;fd=3.5}
 return{top,hor,fog,fd,amb}}
const GROUND={oreum:'#6e8b45',sea:'#c9b48a',stone:'#7a776c',village:'#a08c68',flower:'#6e8b45',sky:'#dfe7ea',forest:'#4f6b3a',field:'#8a6e45',shrine:'#8a7a5a'};
const ENVTEX={oreum:['hedge','basalt'],sea:['basalt','basalt'],stone:['stone','basalt'],village:['basalt','hedge'],flower:['flower','hedge'],sky:['cloud','cloud'],forest:['pine','hedge'],field:['basalt','hedge'],shrine:['shrine','basalt']};

/* ---------- 화면 전환 ---------- */
let current='sTitle';
function show(id){document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id===id));current=id;for(const k in hold)hold[k]=false;if(id!=='sStory'){NAR.pause();duck(false)}music(id==='sStory'&&RUN?STORYBGM[RUN.myth][RUN.ch]:SCRBGM[id]);if(id==='sTitle'){$('bCont').hidden=!RUN;const v=$('tVid');try{v.currentTime=0}catch(e){}v.play().then(()=>v.classList.add('on')).catch(()=>{})}window.scrollTo({top:0})}
function toast(t){const el=$('toast');el.textContent=t;el.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>el.hidden=true,2600)}
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{SFX.pick();show(b.dataset.go)});

/* ---------- 상단 칩 ---------- */
function updChips(){$('cWeather').textContent='날씨 · '+weather;$('cTime').textContent='시간 · '+tod()+(todOver?'':' (지금)');$('cSound').textContent=soundOn?'소리 켬':'소리 끔';$('cSound').classList.toggle('off',!soundOn);
 const a=$('cAI');a.textContent=aiState==='pending'?'AI 연결 중':aiState==='ready'?(aiOn?'AI 선택지 켬':'AI 선택지 끔'):'기본 선택지';a.classList.toggle('off',aiState!=='ready'||!aiOn)}
$('cWeather').onclick=()=>{weather=WEATHERS[(WEATHERS.indexOf(weather)+1)%4];SFX.pick();updChips();drawMap();toast('날씨가 「'+weather+'」(으)로 바뀌었다')};
$('cTime').onclick=()=>{const i=todOver?TODS.indexOf(todOver):-1;todOver=i>=3?null:TODS[i+1];SFX.pick();updChips();drawMap()};
$('cSound').onclick=()=>{soundOn=!soundOn;ac();updChips();if(!soundOn){NAR.pause();duck(false)}music(current==='sStory'&&RUN?STORYBGM[RUN.myth][RUN.ch]:SCRBGM[current])};
$('cAI').onclick=()=>{if(aiState!=='ready'){toast(aiState==='pending'?'AI에 연결하는 중입니다':'이 화면에서는 AI를 쓸 수 없어 기본 선택지로 진행합니다');return}aiOn=!aiOn;updChips()};

/* ---------- AI ---------- */
let AI=null,aiState='pending',aiOn=true,TTS=null;
(async()=>{try{const c=window.claude;if(!c||typeof c.use!=='function'){aiState='off';updChips();return}const s=await c.use('sample');AI=s;aiState=s?'ready':'off'}catch(e){aiState='off'}updChips()})();
(async()=>{try{const c=window.claude;if(c&&typeof c.use==='function'){TTS=await c.use('tts');if(TTS)$('bVoice').hidden=false}}catch(e){}})();
setTimeout(()=>{if(aiState==='pending'){aiState='off';updChips()}},15000);
const withTimeout=(p,ms)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r({code:'timeout'}),ms))]);
function aiErr(e){if(e&&e.code==='not_granted'){aiState='off';updChips()}else if(e&&e.code==='rate_limited')toast('AI가 잠시 쉬는 중이라 기본 선택지로 진행합니다')}
const clean=s=>String(s||'').replace(/^["'“”「」\s]+|["'“”「」\s]+$/g,'').replace(/\s+/g,' ').slice(0,180);
async function askJSON(p){let v;if(typeof AI.json==='function')v=await AI.json(p,{modelTier:'quick'});else{const r=await AI(p,{modelTier:'quick'});v=r&&r.text}
 if(v&&typeof v==='object'&&!Array.isArray(v)&&!v.choices&&'value'in v)v=v.value;
 if(v&&typeof v==='object'&&!v.choices&&typeof v.text==='string')v=v.text;
 if(typeof v==='string'){const m=v.match(/\{[\s\S]*\}/);v=m?JSON.parse(m[0]):null}return v}
async function genChoices(m,c){
 const fb=c.fallback.map(o=>({...o,ai:false}));if(!aiOn||aiState!=='ready'||!AI)return fb;
 const hist=RUN.picks.map(p=>`${p.chTitle}: ${p.text}(${p.tag})`).join(' / ')||'없음';
 const prompt=`너는 제주 신화 게임 「신들의 섬, 탐라」의 선택지를 짓는 작가다.
신화: ${m.name} (${m.alt})
신화 요약: ${m.summary}
지금 장: ${c.title} / 장소: ${c.place}
지금까지의 장면: ${c.narr.join(' ')}
선택의 순간: ${c.beat}
원작에서 이 선택 뒤에 반드시 이어지는 일(바꿀 수 없음): ${c.after.join(' ')}
플레이어의 지난 선택: ${hist}
현재 시간대: ${tod()}, 날씨: ${weather}

규칙:
- 플레이어는 신화 속 인물 곁에 함께 있는 여행자다.
- 원작 줄거리와 결말을 바꾸는 선택지는 절대 만들지 않는다. 선택은 말, 마음가짐, 작은 행동이어야 하고 위의 원작 전개와 모순되지 않아야 한다.
- 시간대나 날씨를 세 선택지 가운데 하나 이상에 자연스럽게 녹인다.
- 플레이어의 지난 선택과 이어지는 느낌을 준다.
- 각 선택지는 30자 이내의 한국어 문장이고 "~한다"로 끝난다.
- tag는 배려, 지혜, 용기 가운데 하나씩 쓰고, 세 선택지의 tag는 모두 다르다.
JSON만 출력한다: {"choices":[{"text":"...","tag":"배려"},{"text":"...","tag":"지혜"},{"text":"...","tag":"용기"}]}`;
 try{const v=await withTimeout(askJSON(prompt),25000);const arr=(v&&Array.isArray(v.choices))?v.choices:[];
  const ok=arr.filter(o=>o&&typeof o.text==='string'&&o.text.trim()&&TAGS.includes(o.tag)).slice(0,3).map(o=>({t:clean(o.text).slice(0,60),tag:o.tag,ai:true}));
  if(ok.length>=2)return ok}catch(e){aiErr(e)}
 return fb}
async function genReact(m,c,pick,onText){
 const fb=m.react[pick.tag];if(!aiOn||aiState!=='ready'||!AI||!pick.ai)return fb;
 const prompt=`너는 제주 신화 속 ${m.name}(${m.alt})이다. 옛이야기 말투로 말한다.
장면: ${c.title} (${c.place}). ${c.beat}
곁에 있는 여행자가 이렇게 했다: "${pick.t}"
지금 시간대는 ${tod()}, 날씨는 ${weather}이다.
이 행동에 대한 ${m.name}의 반응 대사를 2문장, 90자 이내로 써라. 원작에서 곧 일어날 일("${c.after[0]}")을 미리 말하거나 바꾸지 마라. 따옴표나 설명 없이 대사만 출력한다.`;
 try{const r=await withTimeout(AI(prompt,{modelTier:'quick',onText:({text})=>onText&&onText(clean(text))}),25000);const t=clean(r&&r.text);if(t)return t}catch(e){aiErr(e)}
 return fb}

/* ---------- 타이틀 ---------- */
const tG=$('tCv').getContext('2d');
function motes(g,W,H,t,n,col){g.clearRect(0,0,W,H);if(RM)return;for(let i=0;i<n;i++){const a=t/2600+i*1.7,x=((i*97+t*.01*(1+i%3)+Math.sin(a)*30)%(W+20))-10,y=H*.35+Math.sin(a*1.3+i)*H*.32;g.globalAlpha=.25+.25*Math.sin(t/600+i);g.fillStyle=col;g.beginPath();g.arc(x,y,1+(i%3)*.7,0,7);g.fill()}g.globalAlpha=1}
function drawTitle(t){motes(tG,480,270,t,28,'#ffecbe')}
$('tVid').addEventListener('ended',()=>{});

/* ---------- 신화 선택 ---------- */
function renderCards(){$('cards').innerHTML=MYTHS.map(m=>`<button class="card" data-id="${m.id}"><img class="cardart" src="${IMG(m.id+'_intro')}" alt="" loading="lazy"><img class="spr${m.id==='samseong'?' wide':''}" src="${SPRF(m.id)}" alt=""><h3>${esc(m.name)}</h3><span class="alt">${esc(m.alt)}</span><span class="story">${esc(m.card)}</span><span class="places">${m.chapters.map(c=>esc(c.place.replace(/ \(.*\)/,''))).join(' · ')}</span>${SAVE.codex[m.id]?'<span class="done">완료</span>':''}</button>`).join('');
 $('cards').querySelectorAll('.card').forEach(b=>b.onclick=()=>pickMyth(b.dataset.id))}
function pickMyth(id){SFX.ok();RUN={myth:id,ch:0,picks:[],tokens:0,stats:{배려:0,지혜:0,용기:0}};SAVE.run=RUN;persist();preload(SPRF(id));preload(IMG(id+'_intro'));showMap()}
$('bNew').onclick=()=>{ac();SFX.ok();renderCards();show('sSelect')};
$('bCont').onclick=()=>{ac();SFX.ok();showMap()};

/* ---------- 지도 ---------- */
const LX=lon=>(lon-126.10)/(127.00-126.10),LY=lat=>(33.62-lat)/(33.62-33.14);
const mG=$('mCv').getContext('2d');
function todTint(g,W,H){const c={새벽:'rgba(70,80,150,.2)',저녁:'rgba(230,120,60,.2)',밤:'rgba(8,12,40,.36)'}[tod()];if(c){g.fillStyle=c;g.fillRect(0,0,W,H)}}
function drawMap(t=performance.now()){const g=mG,W=480,H=270;g.clearRect(0,0,W,H);todTint(g,W,H);weatherFx(g,W,H,t,1.5)}
function mapXY(c){return MAPXY[c.place]||[LX(c.lon)*1600,LY(c.lat)*900]}
function showMap(){if(!RUN)return;show('sMap');drawMap();const m=MY();$('mTitle').textContent=m.name+' · '+m.alt;
 $('chList').innerHTML=m.chapters.map((c,i)=>{const st=i<RUN.ch?'done':i===RUN.ch?'now':'';return `<li class="${st}"><b>${i<RUN.ch?'완료':i===RUN.ch?'지금':(i+1)+'장'}</b><span>${esc(c.place)} — ${esc(c.title)}</span></li>`}).join('');
 $('markers').innerHTML=m.chapters.map((c,i)=>{const st=i<RUN.ch?'done':i===RUN.ch?'now':'later',xy=mapXY(c);return `<button class="marker ${st}" data-i="${i}" style="left:${(xy[0]/16).toFixed(2)}%;top:${(xy[1]/9).toFixed(2)}%" aria-label="${esc(c.place)}"><i></i><span>${i+1}. ${esc(c.place.replace(/ \(.*\)/,''))}</span></button>`}).join('');
 $('markers').querySelectorAll('.marker').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;if(i===RUN.ch)arrive();else if(i<RUN.ch)toast('이미 다녀온 장소입니다');else toast('신화의 순서대로 찾아가야 합니다')});
 const c=CH();$('mNext').innerHTML=`다음 장소: <b>${esc(c.place)}</b> — ${RUN.ch+1}장 「${esc(c.title)}」`;$('bArrive').textContent=`${c.place.replace(/ \(.*\)/,'')}에 도착하기`;
 preload(IMG(PLACEBG[c.place]));preload(SPRF(m.id));preload(IMG('tex_wall'));preload(IMG('tex_floor'));preload(IMG('tex_sky'));
 shotsFor(m.id,RUN.ch,'cut').slice(0,2).forEach(s=>preload(IMG(s.id)))}
function arrive(){SFX.ok();const o=$('gps'),c=CH();o.style.background=`linear-gradient(#0e0c0aa8,#0e0c0aa8),url("${IMG(PLACEBG[c.place])}") center/cover`;o.hidden=false;let n=0;const tick=()=>{n++;$('gpsT').textContent='위치 확인 중 '+'●'.repeat(n)+'○'.repeat(Math.max(0,4-n));beep(300+n*80,.08,'sine',.03);if(n<4)setTimeout(tick,RM?60:280);else setTimeout(()=>{$('gpsT').innerHTML=`${esc(c.place)} 도착!<br>신화의 문이 열린다`;SFX.chime();setTimeout(()=>{o.hidden=true;startExplore()},RM?200:1300)},250)};tick()}
$('bArrive').onclick=arrive;
$('bQuit').onclick=()=>{SFX.pick();renderCards();show('sSelect')};

/* ---------- 3D 탐험 (레이캐스팅, 수묵 텍스처) ---------- */
const VW=400,VH=225,TS=128,SW=1024,SH=112,vCv=$('vCv'),vG=vCv.getContext('2d'),vImg=vG.createImageData(VW,VH),vBuf=new Uint32Array(vImg.data.buffer),ZB=new Float32Array(VW);
const texData=(g,w,h)=>new Uint32Array(g.getImageData(0,0,w,h).data.buffer);
const FLAT=new Uint32Array(TS*TS).fill(0xff3a3632);
const WASH={oreum:'rgba(95,128,64,.26)',sea:'rgba(50,90,110,.16)',stone:'rgba(110,105,95,.12)',village:'rgba(150,120,80,.16)',flower:'rgba(95,128,64,.22)',sky:'rgba(235,242,246,.45)',forest:'rgba(40,70,35,.34)',field:'rgba(140,110,70,.18)',shrine:'rgba(120,90,60,.12)'};
const TEXC={};
function wallTex(env,v){const k=env+v;if(TEXC[k])return TEXC[k];const im=preload(IMG('tex_wall'));if(!ready(im))return null;
 const c=document.createElement('canvas');c.width=c.height=TS;const g=c.getContext('2d');g.drawImage(im,0,0,TS,TS);g.fillStyle=WASH[env]||'rgba(0,0,0,0)';g.fillRect(0,0,TS,TS);
 if(v){const R=rng(env.length*97+7);
  if(env==='shrine'){g.fillStyle='#d8cbb0';g.fillRect(0,12,TS,3);['#b5432f','#e7c45a','#3e6fa8','#f2ede0','#5f8040'].forEach((col,i)=>{g.globalAlpha=.85;g.fillStyle=col;g.fillRect(6+i*25,15,13,38+((R()*34)|0))})}
  else if(env==='flower'){for(let i=0;i<70;i++){g.globalAlpha=.75;g.fillStyle=['#e7c45a','#e58aa0','#f2ede0','#c0503a','#8fb0d8'][(R()*5)|0];g.beginPath();g.arc(R()*TS,R()*TS,2+R()*4,0,7);g.fill()}}
  else{for(let i=0;i<26;i++){g.globalAlpha=.35;g.fillStyle=['#4f6e35','#3e5a2a','#6e8f48'][(R()*3)|0];g.beginPath();g.ellipse(R()*TS,TS*(.45+R()*.55),6+R()*16,4+R()*8,0,0,7);g.fill()}}
  g.globalAlpha=1}
 return TEXC[k]=texData(g,TS,TS)}
let FLT=null;function floorTex(){if(FLT)return FLT;const im=preload(IMG('tex_floor'));if(!ready(im))return null;const c=document.createElement('canvas');c.width=c.height=TS;const g=c.getContext('2d');g.drawImage(im,0,0,TS,TS);return FLT=texData(g,TS,TS)}
let SKYS=null,SKYT=null,SKYK='';
function skyBuf(s){if(!SKYS){const im=preload(IMG('tex_sky'));if(!ready(im))return null;const c=document.createElement('canvas');c.width=SW;c.height=SH;const g=c.getContext('2d'),sh=im.naturalHeight*.62;
  g.drawImage(im,0,0,im.naturalWidth,sh,0,0,SW/2,SH);g.save();g.translate(SW,0);g.scale(-1,1);g.drawImage(im,0,0,im.naturalWidth,sh,0,0,SW/2,SH);g.restore();SKYS=texData(g,SW,SH)}
 const k=tod()+weather;if(SKYT&&SKYK===k)return SKYT;SKYK=k;const w=(tod()==='낮'&&weather==='맑음')?.12:.5,o=new Uint32Array(SW*SH),a=s.amb;
 for(let y=0;y<SH;y++){const tc=mixc(s.top,s.hor,y/SH);for(let x=0;x<SW;x++){const i=y*SW+x,c=SKYS[i];o[i]=(0xff000000|((((c>>16)&255)*(1-w)+tc[2]*w)*a<<16)|((((c>>8)&255)*(1-w)+tc[1]*w)*a<<8)|(((c&255)*(1-w)+tc[0]*w)*a))>>>0}}
 return SKYT=o}
const GSPR={};
function godData(id){if(GSPR[id])return GSPR[id];const im=preload(SPRF(id));if(!ready(im))return null;const h=220,w=Math.round(im.naturalWidth*h/im.naturalHeight),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(im,0,0,w,h);return GSPR[id]={w,h,d:texData(g,w,h)}}
const TOKD=(()=>{const S=48,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),gr=g.createRadialGradient(24,24,2,24,24,24);gr.addColorStop(0,'rgba(255,244,200,1)');gr.addColorStop(.4,'rgba(231,196,90,.9)');gr.addColorStop(1,'rgba(231,196,90,0)');g.fillStyle=gr;g.fillRect(0,0,S,S);
 g.fillStyle='#b5432f';g.beginPath();g.moveTo(24,11);g.lineTo(33,24);g.lineTo(24,37);g.lineTo(15,24);g.fill();g.fillStyle='#f4ead2';g.fillRect(22,19,4,10);return{w:S,h:S,d:texData(g,S,S)}})();
let MZ=null,P=null,GOD=null,TOK=null,VIS=null,hold={f:false,b:false,l:false,r:false},stepT=0,near=false;
function buildMaze(seed){const N=6,G=N*2+1,R=rng(seed),g=new Uint8Array(G*G).fill(1),vis=new Uint8Array(N*N),st=[[0,0]];vis[0]=1;g[G+1]=0;
 while(st.length){const [cx,cy]=st[st.length-1];const nb=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[cx+dx,cy+dy,dx,dy]).filter(([x,y])=>x>=0&&y>=0&&x<N&&y<N&&!vis[y*N+x]);
  if(!nb.length){st.pop();continue}const [nx,ny,dx,dy]=nb[(R()*nb.length)|0];vis[ny*N+nx]=1;g[(cy*2+1+dy)*G+(cx*2+1+dx)]=0;g[(ny*2+1)*G+(nx*2+1)]=0;st.push([nx,ny])}
 for(let i=0;i<10;i++){const x=1+((R()*(G-2))|0),y=1+((R()*(G-2))|0);if(g[y*G+x]&&(x%2)!==(y%2))g[y*G+x]=0}
 const dist=new Int16Array(G*G).fill(-1),q=[G+1];dist[G+1]=0;while(q.length){const i=q.shift();for(const d of [1,-1,G,-G]){const j=i+d;if(!g[j]&&dist[j]<0){dist[j]=dist[i]+1;q.push(j)}}}
 let far=G+1;for(let i=0;i<G*G;i++)if(dist[i]>dist[far]&&(i%G)%2&&((i/G)|0)%2)far=i;
 const cand=[];for(let i=0;i<G*G;i++)if(dist[i]>=dist[far]*.35&&dist[i]<=dist[far]*.75&&(i%G)%2&&((i/G)|0)%2)cand.push(i);const tok=cand.length?cand[(R()*cand.length)|0]:-1;
 for(let i=0;i<G*G;i++)if(g[i]){const x=i%G,y=(i/G)|0;g[i]=(x>0&&y>0&&x<G-1&&y<G-1&&R()<.18)?2:1}
 return{g,G,far,tok}}
function godSprite(id){const gd=godData(id);return gd?{img:gd,hd:true,scale:id==='samseong'?.78:.92}:{img:SPRD[id],hd:false,scale:MYTHS.find(m=>m.id===id).style.scale*.95}}
function startExplore(){const m=MY(),c=CH();MZ=buildMaze((MYTHS.indexOf(m)+1)*101+RUN.ch*17+7);const G=MZ.G;
 P={x:1.5,y:1.5,dx:1,dy:0,px:0,py:.66};if(MZ.g[G+2]){P.dx=0;P.dy=1;P.px=-.66;P.py=0} GOD={x:MZ.far%G+.5,y:((MZ.far/G)|0)+.5,id:m.id,lift:0,...godSprite(m.id)};
 TOK=MZ.tok>=0?{x:MZ.tok%G+.5,y:((MZ.tok/G)|0)+.5,img:TOKD,scale:.34,lift:.28,got:false}:null;
 VIS=new Uint8Array(G*G);near=false;$('xPrompt').hidden=true;$('bTalk').disabled=true;
 $('xHud').textContent=`${c.place} · ${RUN.ch+1}장 「${c.title}」 · 신표 ${RUN.tokens}`;show('sExplore');vCv.focus&&vCv.focus();
 shotsFor(m.id,RUN.ch,'cut').forEach(s=>preload(IMG(s.id)));if(RUN.ch===0)preload(IMG(m.id+'_intro'))}
const isOpen=(x,y)=>{const G=MZ.G;if(x<0||y<0||x>=G||y>=G)return false;return MZ.g[(y|0)*G+(x|0)]===0};
function rot(a){const c=Math.cos(a),s=Math.sin(a),dx=P.dx,px=P.px;P.dx=dx*c-P.dy*s;P.dy=dx*s+P.dy*c;P.px=px*c-P.py*s;P.py=px*s+P.py*c}
function updExplore(dt){const mv=(hold.f?1:0)-(hold.b?1:0),rt=(hold.l?1:0)-(hold.r?1:0);
 if(rt)rot(-rt*2.3*dt);
 if(mv){const sp=2.3*dt*mv,nx=P.x+P.dx*sp,ny=P.y+P.dy*sp,mx=Math.sign(P.dx*mv)*.22,my=Math.sign(P.dy*mv)*.22;if(isOpen(nx+mx,P.y))P.x=nx;if(isOpen(P.x,ny+my))P.y=ny;stepT+=dt;if(stepT>.38){stepT=0;SFX.step()}}
 const G=MZ.G,cx=P.x|0,cy=P.y|0;for(let y=cy-1;y<=cy+1;y++)for(let x=cx-1;x<=cx+1;x++)if(x>=0&&y>=0&&x<G&&y<G)VIS[y*G+x]=1;
 if(TOK&&!TOK.got&&Math.hypot(TOK.x-P.x,TOK.y-P.y)<.6){TOK.got=true;RUN.tokens++;persist();SFX.token();toast('신표를 얻었다! 신과의 인연이 깊어진다');$('xHud').textContent=$('xHud').textContent.replace(/신표 \d+/,'신표 '+RUN.tokens)}
 const n=Math.hypot(GOD.x-P.x,GOD.y-P.y)<1.45;if(n!==near){near=n;$('xPrompt').hidden=!n;$('bTalk').disabled=!n;if(n)beep(660,.2,'sine',.05)}}
function renderExplore(t){const s=sky(),W=VW,H=VH,H2=H>>1,buf=vBuf,G=MZ.G,g=MZ.g,env=CH().env;
 const [fr,fg,fb]=s.fog,SK=skyBuf(s),FL=floorTex();
 /* 하늘 */
 for(let x=0;x<W;x++){const cam=2*x/W-1,rdx=P.dx+P.px*cam,rdy=P.dy+P.py*cam;
  if(SK){const u=(((Math.atan2(rdy,rdx)/6.283185+1)%1)*SW)|0;for(let y=0;y<H2;y++)buf[y*W+x]=SK[((y*SH/H2)|0)*SW+u]}
  else for(let y=0;y<H2;y++){const c=mixc(s.top,s.hor,y/H2);buf[y*W+x]=(0xff000000|(c[2]<<16)|(c[1]<<8)|c[0])>>>0}}
 /* 바닥 */
 for(let y=H2;y<H;y++){const rd=H2/(y-H2+.5),ft=clamp((rd-.6)/s.fd,0,.92),a=s.amb*(1-ft)*.95;
  let fx=P.x+rd*(P.dx-P.px),fy=P.y+rd*(P.dy-P.py);const sx=rd*2*P.px/W,sy=rd*2*P.py/W;
  for(let x=0;x<W;x++){const c=FL?FL[(((fy*TS)|0)&(TS-1))*TS+(((fx*TS)|0)&(TS-1))]:0xff406050;
   buf[y*W+x]=(0xff000000|((((c>>16)&255)*a+fb*ft)<<16)|((((c>>8)&255)*a+fg*ft)<<8)|((c&255)*a+fr*ft))>>>0;fx+=sx;fy+=sy}}
 /* 돌담 */
 for(let x=0;x<W;x++){const cam=2*x/W-1,rdx=P.dx+P.px*cam,rdy=P.dy+P.py*cam;let mx=P.x|0,my=P.y|0;const ddx=Math.abs(1/rdx),ddy=Math.abs(1/rdy);let sx,sy,sdx,sdy;
  if(rdx<0){sx=-1;sdx=(P.x-mx)*ddx}else{sx=1;sdx=(mx+1-P.x)*ddx}if(rdy<0){sy=-1;sdy=(P.y-my)*ddy}else{sy=1;sdy=(my+1-P.y)*ddy}
  let side=0,cell=0,k=0;while(k++<64){if(sdx<sdy){sdx+=ddx;mx+=sx;side=0}else{sdy+=ddy;my+=sy;side=1}cell=g[my*G+mx];if(cell)break}
  const dist=Math.max(.05,side===0?sdx-ddx:sdy-ddy);let wx=side===0?P.y+dist*rdy:P.x+dist*rdx;wx-=Math.floor(wx);let tx=(wx*TS)|0;if(side===0&&rdx>0)tx=TS-tx-1;if(side===1&&rdy<0)tx=TS-tx-1;
  const lh=H/dist;let y0=Math.floor(H2-lh/2),y1=Math.floor(H2+lh/2);const step=TS/lh;let tp=(y0-H2+lh/2)*step;if(y0<0){tp-=y0*step;y0=0}if(y1>H)y1=H;
  const tx_=wallTex(env,(cell||1)-1)||FLAT,shd=(side?.8:1)*s.amb,ft=clamp((dist-.6)/s.fd,0,.92),a=shd*(1-ft);
  for(let y=y0;y<y1;y++){const c=tx_[((tp|0)&(TS-1))*TS+tx];tp+=step;buf[y*W+x]=(0xff000000|(((((c>>16)&255)*a+fb*ft)|0)<<16)|(((((c>>8)&255)*a+fg*ft)|0)<<8)|(((c&255)*a+fr*ft)|0))>>>0}
  ZB[x]=dist}
 /* 신과 신표 */
 if(!GOD.hd){const u=godSprite(GOD.id);if(u.hd)Object.assign(GOD,u)}
 const inv=1/(P.px*P.dy-P.dx*P.py);const list=[GOD];if(TOK&&!TOK.got)list.push(TOK);list.sort((a,b)=>Math.hypot(b.x-P.x,b.y-P.y)-Math.hypot(a.x-P.x,a.y-P.y));
 for(const sp of list){const rx=sp.x-P.x,ry=sp.y-P.y,tX=inv*(P.dy*rx-P.dx*ry),tY=inv*(-P.py*rx+P.px*ry);if(tY<=.12)continue;
  const scx=(W/2)*(1+tX/tY),base=H/tY,bob=sp===TOK?Math.sin(t/300)*.05:Math.sin(t/900)*.015,shh=base*sp.scale,sww=shh*sp.img.w/sp.img.h,bottom=H2+base/2-(sp.lift+bob)*base,top=bottom-shh,left=scx-sww/2;
  const ft=clamp((tY-.6)/s.fd,0,.92),a=Math.min(1.25,s.amb*(sp===TOK?1.25:1.08))*(1-ft);
  for(let x=Math.max(0,Math.floor(left));x<Math.min(W,Math.ceil(left+sww));x++){if(tY>=ZB[x])continue;const u=Math.min(sp.img.w-1,((x-left)/sww*sp.img.w)|0);
   for(let y=Math.max(0,Math.floor(top));y<Math.min(H,Math.ceil(bottom));y++){const v=Math.min(sp.img.h-1,((y-top)/shh*sp.img.h)|0),c=sp.img.d[v*sp.img.w+u],al=(c>>>24)/255;if(al<.05)continue;
    const i=y*W+x,o=buf[i],r=Math.min(255,(c&255)*a+fr*ft),gg=Math.min(255,((c>>8)&255)*a+fg*ft),b=Math.min(255,((c>>16)&255)*a+fb*ft);
    buf[i]=(0xff000000|((b*al+((o>>16)&255)*(1-al))<<16)|((gg*al+((o>>8)&255)*(1-al))<<8)|(r*al+(o&255)*(1-al)))>>>0}}}
 vG.putImageData(vImg,0,0);
 weatherFx(vG,W,H,t,2);if(tod()==='밤'){vG.fillStyle='rgba(10,14,40,.18)';vG.fillRect(0,0,W,H)}
 const cs=4,ox=W-G*cs-8,oy=8;vG.fillStyle='rgba(14,12,10,.6)';vG.fillRect(ox-3,oy-3,G*cs+6,G*cs+6);
 for(let y=0;y<G;y++)for(let x=0;x<G;x++){const i=y*G+x;if(!VIS[i])continue;vG.fillStyle=g[i]?'#6b6359':'#eadfc8';vG.fillRect(ox+x*cs,oy+y*cs,cs,cs)}
 const gi=(GOD.y|0)*G+(GOD.x|0);if(VIS[gi]){vG.fillStyle=(t/300|0)%2?'#d9a93a':'#b5432f';vG.fillRect(ox+(GOD.x|0)*cs,oy+(GOD.y|0)*cs,cs,cs)}
 if(TOK&&!TOK.got&&VIS[(TOK.y|0)*G+(TOK.x|0)]){vG.fillStyle='#e7c45a';vG.fillRect(ox+(TOK.x|0)*cs+1,oy+(TOK.y|0)*cs+1,2,2)}
 vG.fillStyle='#b5432f';vG.fillRect(ox+P.x*cs-1.5,oy+P.y*cs-1.5,3,3);vG.fillStyle='#f4ead2';vG.fillRect(ox+(P.x+P.dx*.6)*cs-.5,oy+(P.y+P.dy*.6)*cs-.5,1,1)}
function weatherFx(g,W,H,t,k){if(weather==='비'){g.fillStyle='rgba(205,215,225,.55)';for(let i=0;i<70;i++){const x=((i*41+t*.22*k)%(W+20))-10,y=(i*29+t*.55*k)%H;g.fillRect(x,y,1,3*k)}}
 if(weather==='바람'){g.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<9;i++){const x=((i*57+t*.11*k)%(W+40))-20,y=(i*13*k)%(H*.66)+4;g.fillRect(x,y,12*k,1)}}
 if(weather==='안개'){g.fillStyle='rgba(220,224,220,.2)';g.fillRect(0,0,W,H)}}
const KEYMAP={ArrowUp:'f',KeyW:'f',ArrowDown:'b',KeyS:'b',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
addEventListener('keydown',e=>{if(current==='sExplore'){const k=KEYMAP[e.code];if(k){hold[k]=true;e.preventDefault()}if((e.code==='Space'||e.code==='KeyE'||e.code==='Enter')&&near){e.preventDefault();meetGod()}}
 else if(current==='sStory'&&CUT){if(e.code==='Space'||e.code==='Enter'||e.code==='ArrowRight'){e.preventDefault();ac();cutNext()}else if(e.code==='Escape')cutSkip()}
 else if(current==='sStory'){if((e.code==='Space'||e.code==='Enter')&&!$('bNext').hidden&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();advance()}const n=['Digit1','Digit2','Digit3'].indexOf(e.code);if(n>=0&&curChoices&&curChoices[n]){pickChoice(curChoices[n])}}});
addEventListener('keyup',e=>{const k=KEYMAP[e.code];if(k)hold[k]=false});
addEventListener('blur',()=>{for(const k in hold)hold[k]=false});
document.querySelectorAll('.pad [data-k]').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();ac();hold[k]=true;b.setPointerCapture&&b.setPointerCapture(e.pointerId)});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>hold[k]=false));b.addEventListener('contextmenu',e=>e.preventDefault())});
$('bTalk').onclick=()=>{if(near)meetGod()};
$('bSkip').onclick=()=>meetGod();
function meetGod(){if(current!=='sExplore')return;SFX.chime();startStory()}

/* ---------- 이야기 ---------- */
const sG=$('sCv').getContext('2d'),eG=$('eCv').getContext('2d');
let lines=[],li=0,typing=null,full='',onDone=null,curChoices=null,busy=false;
function setWho(w){$('dWho').hidden=!w;$('dWho').textContent=w||'';const f=$('dFace'),me=!!(w&&RUN&&w===MY().name);f.hidden=!me;if(me){const src=FACEF(RUN.myth);if(f.getAttribute('src')!==src)f.src=src}}
function runLines(arr,done){lines=arr;li=0;onDone=done;$('dChoices').innerHTML='';curChoices=null;$('bNext').hidden=false;showLine()}
function showLine(){const L=lines[li];setWho(L.who);full=L.t;const el=$('dText');clearInterval(typing);typing=null;if(RM||L.instant){el.textContent=full;return}let i=0;el.textContent='';typing=setInterval(()=>{i++;el.textContent=full.slice(0,i);if(i%3===0)SFX.blip();if(i>=full.length){clearInterval(typing);typing=null}},30)}
function advance(){if(typing){clearInterval(typing);typing=null;$('dText').textContent=full;return}if(!lines.length)return;li++;if(li<lines.length)showLine();else{lines=[];const d=onDone;onDone=null;d&&d()}}
$('bNext').onclick=()=>{ac();advance()};
$('bVoice').onclick=async()=>{if(!TTS)return;try{await TTS.speak($('dText').textContent||full)}catch(e){if(e&&e.code==='not_granted')$('bVoice').hidden=true}};
/* 그림 컷신 재생기: 장면 그림(또는 영상) + 자막 + 내레이션 */
function shotsFor(m,ch,kind){const cs=CUTS[m];return (kind==='intro'?[cs.intro]:cs.ch[ch][kind]).map((s,j)=>({id:kind==='intro'?m+'_intro':`${m}_${kind==='cut'?'c':'a'}${ch}_${j}`,cap:s[1]}))}
let CUT=null,artFlip=0,kbI=0;
function setArt(src,kb=true){const a=$('sImgA'),b=$('sImgB'),nx=artFlip?a:b,cur=artFlip?b:a;artFlip^=1;nx.className='art artimg';
 const on=()=>{nx.onload=null;void nx.offsetWidth;nx.classList.add('on');if(kb&&!RM)nx.classList.add('kb'+(kbI++%4));cur.classList.remove('on')};
 nx.onload=on;nx.onerror=()=>{nx.onerror=null};nx.src=src;if(ready(nx))on()}
function stopVid(v){v.onended=v.onerror=null;v.classList.remove('on');try{v.pause()}catch(e){}}
function speak(id,text,done){NAR.onended=NAR.onerror=null;try{NAR.pause()}catch(e){}
 let fired=false;const fin=()=>{if(fired)return;fired=true;duck(false);done()};
 const fallback=()=>{if(fired)return;CUT&&(CUT.timer=setTimeout(fin,RM?3200:Math.max(2600,text.length*85+1400)))};
 if(!soundOn){fallback();return}
 NAR.onended=fin;NAR.onerror=()=>{NAR.onerror=null;fallback()};NAR.src=VOICE(id);duck(true);
 NAR.play().catch(()=>{duck(false);fallback()});
 CUT.safety=setTimeout(fin,Math.max(9000,text.length*220+6000))}
function playCut(shots,done){CUT={shots,i:0,done};$('dlgBox').hidden=true;$('cutBar').hidden=false;$('sGod').hidden=true;startShot()}
function startShot(){const s=CUT.shots[CUT.i],tok=CUT.tok={},el=$('cap');clearTimeout(CUT.timer);clearTimeout(CUT.safety);
 el.textContent=s.cap;el.classList.remove('in');void el.offsetWidth;el.classList.add('in');
 $('cutDots').innerHTML=CUT.shots.map((_,k)=>`<i class="${k<=CUT.i?'on':''}"></i>`).join('');
 const vid=SHOTVID[s.id],v=$('sVid');stopVid(v);setArt(IMG(s.id),!vid);
 let vDone=!vid,aDone=false;const fin=()=>{if(CUT&&CUT.tok===tok&&vDone&&aDone)CUT.timer=setTimeout(()=>{if(CUT&&CUT.tok===tok)cutNext()},RM?300:900)};
 if(vid){v.onended=()=>{vDone=true;fin()};v.onerror=()=>{vDone=true;fin()};v.src=VIDF(vid);v.play().then(()=>v.classList.add('on')).catch(()=>{vDone=true;fin()})}
 speak(s.id,s.cap,()=>{aDone=true;fin()});
 const n=CUT.shots[CUT.i+1];if(n)preload(IMG(n.id))}
function cutNext(){if(!CUT)return;clearTimeout(CUT.timer);clearTimeout(CUT.safety);CUT.i++;if(CUT.i<CUT.shots.length){startShot();return}
 const d=CUT.done;CUT=null;NAR.onended=NAR.onerror=null;try{NAR.pause()}catch(e){}duck(false);stopVid($('sVid'));$('cap').textContent='';$('cutBar').hidden=true;$('dlgBox').hidden=false;d&&d()}
function cutSkip(){if(!CUT)return;CUT.i=CUT.shots.length-1;cutNext()}
$('bCutNext').onclick=()=>{ac();cutNext()};$('bCutSkip').onclick=()=>{ac();cutSkip()};
$('sStage').onclick=()=>{if(CUT){ac();cutNext()}};
/* 대화 장면: 장소 그림 위에 신이 서 있다 */
function stageDialog(){const m=MY(),c=CH(),gimg=$('sGod');setArt(IMG(PLACEBG[c.place]));gimg.classList.toggle('wide',m.id==='samseong');if(gimg.getAttribute('src')!==SPRF(m.id))gimg.src=SPRF(m.id);gimg.hidden=false}
function storyFx(t){sG.clearRect(0,0,480,270);if(CUT)return;todTint(sG,480,270);weatherFx(sG,480,270,t,1.5)}
function startStory(){const m=MY(),c=CH();show('sStory');$('sHud').textContent=`${c.place} · ${RUN.ch+1}장 「${c.title}」`;
 $('dChoices').innerHTML='';$('dText').textContent='';setWho('');
 const shots=(RUN.ch===0?shotsFor(m.id,0,'intro'):[]).concat(shotsFor(m.id,RUN.ch,'cut'));
 shotsFor(m.id,RUN.ch,'aft').forEach(s=>preload(IMG(s.id)));
 playCut(shots,()=>{stageDialog();runLines([{who:'',t:c.beat}],choicePhase)})}
async function choicePhase(){const m=MY(),c=CH();$('bNext').hidden=true;const box=$('dChoices');
 box.innerHTML=aiOn&&aiState==='ready'?'<p class="wait">AI가 지금 날씨와 시간, 지난 선택을 보고 선택지를 짓는 중</p>':'';
 const ch=await genChoices(m,c);curChoices=ch;busy=false;
 box.innerHTML=ch.map((o,i)=>`<button class="btn choice" data-i="${i}"><span class="tag t-${o.tag}">${i+1} · ${esc(o.tag)}</span><span>${esc(o.t)}</span></button>`).join('')+`<p class="src">${ch[0].ai?'AI가 지은 선택지 · 원작 줄거리는 바뀌지 않습니다':'기본 선택지'}</p>`;
 box.querySelectorAll('.choice').forEach(b=>b.onclick=()=>pickChoice(ch[+b.dataset.i]));box.querySelector('.choice').focus({preventScroll:true})}
function pickChoice(o){if(busy||!curChoices)return;busy=true;curChoices=null;const m=MY(),c=CH();SFX.pick();
 RUN.picks.push({ch:RUN.ch,chTitle:c.title,place:c.place,text:o.t,tag:o.tag,ai:!!o.ai});RUN.stats[o.tag]=(RUN.stats[o.tag]||0)+1;persist();
 runLines([{who:'나',t:o.t}],async()=>{setWho(m.name);$('dText').textContent='…';$('bNext').hidden=true;
  let streamed=false;const r=await genReact(m,c,o,t=>{streamed=true;$('dText').textContent=t});busy=false;
  runLines([{who:m.name,t:r,instant:streamed}],()=>playCut(shotsFor(m.id,RUN.ch,'aft'),showLore))})}
const lastAft=(m,ch)=>{const a=shotsFor(m,ch,'aft');return a[a.length-1].id};
function showLore(){const m=MY(),c=CH();SFX.ok();$('lTitle').textContent=`${c.title} · ${c.place}`;$('lText').textContent=c.lore;
 const li_=$('lImg');li_.className='art artimg';li_.src=IMG(lastAft(m.id,RUN.ch));void li_.offsetWidth;li_.classList.add('on');if(!RM)li_.classList.add('kb'+(kbI++%4));
 $('bLoreNext').textContent=RUN.ch+1<m.chapters.length?'다음 장소로':'엔딩 보기';show('sLore')}
$('bLoreNext').onclick=()=>{RUN.ch++;persist();if(RUN.ch>=MY().chapters.length)showEnding();else showMap()};

/* ---------- 엔딩 ---------- */
function topTag(){return TAGS.slice().sort((a,b)=>(RUN.stats[b]||0)-(RUN.stats[a]||0))[0]}
function showEnding(){const m=MY();SFX.chime();
 $('eImg').src=IMG(lastAft(m.id,m.chapters.length-1));const ev=$('eVid');ev.classList.remove('on');ev.src=VIDF(m.id+'_end');ev.play().then(()=>ev.classList.add('on')).catch(()=>{});
 $('eTitle').textContent=m.name+' 이야기의 끝';$('eText').textContent=m.ending;
 $('eLog').innerHTML=RUN.picks.map(p=>`<li><b>${esc(p.place.replace(/ \(.*\)/,''))}</b> — ${esc(p.text)} <span class="tag t-${p.tag}">${esc(p.tag)}</span></li>`).join('');
 const mx=Math.max(1,...TAGS.map(t=>RUN.stats[t]||0));$('eBars').innerHTML=TAGS.map(t=>`<div class="bar"><span>${t}</span><i style="--w:${((RUN.stats[t]||0)/mx*100).toFixed(0)}%"></i><span>${RUN.stats[t]||0}</span></div>`).join('');
 const top=topTag();$('eLike').textContent=`당신은 「${LIKE[top]}」 · 신표 ${RUN.tokens}개`;
 $('eBon').textContent=aiState==='ready'&&aiOn?'「본풀이 짓기」를 누르면 AI 심방이 당신의 여행을 본풀이로 지어 줍니다.':'「본풀이 짓기」를 누르면 당신의 여행을 본풀이로 엮어 줍니다.';$('bCopy').hidden=true;
 const prev=SAVE.codex[m.id]||{};SAVE.codex[m.id]={cleared:true,tokens:Math.max(prev.tokens||0,RUN.tokens),like:top,picks:RUN.picks.map(p=>p.text)};
 const done=RUN;SAVE.run=null;persist();show('sEnd');RUN=done}
function fallbackBon(m){const top=topTag();return `옛날 옛적, 한 여행자가 ${m.name}의 이야기 속으로 걸어 들어갔다.\n`+RUN.picks.map(p=>`${p.place.replace(/ \(.*\)/,'')}에 이르러서는, ${p.text}.`).join('\n')+`\n${m.ending}\n그 곁을 지킨 ${LIKE[top]}의 이야기도 바람결에 실려 오늘까지 전한다.`}
$('bBon').onclick=async()=>{const m=MY(),el=$('eBon');SFX.pick();$('bBon').disabled=true;
 if(aiOn&&aiState==='ready'&&AI){el.textContent='심방이 본풀이를 짓는 중…';
  const prompt=`너는 제주 굿판에서 본풀이를 노래하는 심방이다. 아래 여행자의 이야기를 본풀이처럼 옛이야기 말투로 6~8문장 지어라.
신화: ${m.name} (${m.alt}) — ${m.summary}
원작 결말: ${m.ending}
여행자가 장소마다 한 일: ${RUN.picks.map(p=>`${p.place}에서 "${p.text}"`).join(', ')}
여행자의 마음: ${LIKE[topTag()]}, 신표 ${RUN.tokens}개
규칙: 원작 줄거리와 결말은 바꾸지 말고, 여행자가 그 곁에서 한 일을 엮는다. 여행자는 "여행자"라고만 부른다. 제목과 설명 없이 본문만 출력한다.`;
  try{const r=await withTimeout(AI(prompt,{onText:({text})=>{el.textContent=text}}),40000);el.textContent=(r&&r.text)||fallbackBon(m)}catch(e){aiErr(e);el.textContent=fallbackBon(m)}}
 else el.textContent=fallbackBon(m);
 $('bBon').disabled=false;$('bCopy').hidden=false};
$('bCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('eBon').textContent);toast('본풀이를 복사했다')}catch(e){toast('복사할 수 없어요. 글을 길게 눌러 복사해 주세요')}};
$('bAgain').onclick=()=>{SFX.pick();RUN=null;renderCards();show('sSelect')};
$('bEndCodex').onclick=()=>{RUN=null;showCodex()};
$('bCodex').onclick=()=>{ac();SFX.pick();showCodex()};

/* ---------- 도감 ---------- */
function showCodex(){const n=MYTHS.filter(m=>SAVE.codex[m.id]).length;$('cdSum').textContent=`만난 신 ${n} / ${MYTHS.length} · 신화를 끝까지 체험하면 신 카드가 열립니다.`;
 $('codex').innerHTML=MYTHS.map(m=>{const c=SAVE.codex[m.id],w=m.id==='samseong'?' wide':'';return c?`<div class="card locked"><img class="cardart" src="${IMG(lastAft(m.id,m.chapters.length-1))}" alt="" loading="lazy"><img class="spr${w}" src="${SPRF(m.id)}" alt=""><h3>${esc(m.name)}</h3><span class="alt">${esc(m.alt)}</span><span class="story">${esc(m.ending)}</span><span class="places">신표 ${c.tokens||0}개 · ${esc(LIKE[c.like]||'')}</span></div>`:`<div class="card locked"><img class="cardart sil" src="${IMG(m.id+'_intro')}" alt="" loading="lazy"><img class="spr sil${w}" src="${SPRF(m.id)}" alt=""><h3>???</h3><span class="alt">${esc(m.alt)}</span><span class="story">아직 만나지 못한 신이다.</span></div>`}).join('');show('sCodex')}

/* ---------- 루프 ---------- */
let last=performance.now();
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;
 try{if(current==='sTitle')drawTitle(now);else if(current==='sMap')drawMap(now);else if(current==='sExplore'&&MZ){updExplore(dt);renderExplore(now)}else if(current==='sStory'&&RUN)storyFx(now);else if(current==='sEnd'&&RUN)motes(eG,480,270,now,34,'#ffe9a8')}catch(e){console.error(e)}
 requestAnimationFrame(loop)}
updChips();$('bCont').hidden=!RUN;requestAnimationFrame(loop);
music(SCRBGM.sTitle);{const v=$('tVid');v.play().then(()=>v.classList.add('on')).catch(()=>{})}
setTimeout(()=>{['bg_map','tex_wall','tex_floor','tex_sky'].forEach(k=>preload(IMG(k)));MYTHS.forEach(m=>{preload(IMG(m.id+'_intro'));preload(SPRF(m.id))})},1500);
}
