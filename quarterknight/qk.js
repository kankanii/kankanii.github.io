(()=>{
'use strict';
// ================= 기본 =================
const cv=document.getElementById('c'),mctx=cv.getContext('2d');
const LC=document.createElement('canvas'),lctx=LC.getContext('2d',{willReadFrequently:true});
const SC=document.createElement('canvas');SC.width=150;SC.height=160;const sctx=SC.getContext('2d',{willReadFrequently:true});
const WS=.625,SAX=75,SAY=126;let ctx=lctx,SPR=false;
let W=0,H=0,DPR=1,ZOOM=1,PX=2,LW=200,LH=400;
const TAU=Math.PI*2, ZU=34, GRAV=900;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, rnd=(a,b)=>a+Math.random()*(b-a), ri=(a,b)=>Math.floor(rnd(a,b+1));
const angD=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d;};
const eOut=t=>1-Math.pow(1-t,3), eIn=t=>t*t*t, eIO=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
// 사각 쿼터뷰(정면 위에서 약 60° 내려다봄): 타일 = 가로 TX × 세로 TY 직사각형, 높이 z는 화면 위로
const TX=44,TY=38;
// 캐릭터(주인공·적·잔상)는 기존 마름모 쿼터뷰 비율 그대로 그림: 그릴 때만 CHR(캐릭터 기준점) 둘레를 옛 변환으로, 바라보는 화면 방향은 같게
let CHR=null;
const iso=(x,y,z)=>CHR?[CHR.sx+((x-CHR.x)-(y-CHR.y))*32,CHR.sy+((x-CHR.x)+(y-CHR.y))*16-(z||0)]:[x*TX,y*TY-(z||0)];
function scrDir(a){const c=Math.cos(a),s=Math.sin(a),x=CHR?(c-s)*32:c*TX,y=CHR?(c+s)*16:s*TY,l=Math.hypot(x,y)||1;return [x/l,y/l];}
function oldAng(a){const X=Math.cos(a)*TX,Y=Math.sin(a)*TY;return Math.atan2(Y/16-X/32,X/32+Y/16);}
function withChr(o,fn){const f0=o.face;CHR={x:o.x,y:o.y,sx:o.x*TX,sy:o.y*TY,f0};o.face=oldAng(f0);try{return fn();}finally{o.face=f0;CHR=null;}}
function inpToWorld(jx,jy){const a=jx/TX,b=jy/TY,l=Math.hypot(a,b);return l>1e-6?[a/l,b/l]:[0,0];}
function scrToWorld(sx,sy){return [sx/TX,sy/TY];}
// 32차: 화면을 돌린 뒤 페이지가 밀리거나(스크롤) 보이는 화면이 어긋나 HUD가 아래로 내려오던 문제 → 스크롤 0으로, 보이는 화면(visualViewport) 기준으로 캔버스·HUD 자리 맞춤
var VVO={t:0,l:0};
function vvSize(){const vv=window.visualViewport,iw=innerWidth||document.documentElement.clientWidth||1,ih=innerHeight||document.documentElement.clientHeight||1;
 if(vv&&vv.width>50&&vv.height>50&&(vv.scale||1)<=1.01)return[Math.min(iw,vv.width),Math.min(ih,vv.height),Math.max(0,vv.offsetLeft||0),Math.max(0,vv.offsetTop||0)];return[iw,ih,0,0];}
function unScroll(){try{if(scrollX||scrollY)scrollTo(0,0);const d=document.scrollingElement||document.documentElement;if(d.scrollTop)d.scrollTop=0;if(document.body.scrollTop)document.body.scrollTop=0;}catch(e){}}
function resize(){unScroll();DPR=Math.min(3,window.devicePixelRatio||1);const[vw_,vh_,vl_,vt_]=vvSize();W=Math.max(1,Math.round(vw_));H=Math.max(1,Math.round(vh_));VVO.l=vl_;VVO.t=vt_;
 try{const rs=document.documentElement.style;rs.setProperty('--vt',vt_+'px');rs.setProperty('--vl',vl_+'px');cv.style.left=vl_+'px';cv.style.top=vt_+'px';cv.style.width=W+'px';cv.style.height=H+'px';}catch(e){}cv.width=Math.max(1,Math.round(W*DPR));cv.height=Math.max(1,Math.round(H*DPR));PX=Math.max(1,Math.round(Math.min(W,H*1.4)/230));LW=Math.max(1,Math.ceil(W/PX));LH=Math.max(1,Math.ceil(H/PX));LC.width=LW;LC.height=LH;ZOOM=PX*WS;G.floorDirty=true;SAFE=null;layoutBtns();}

// ================= 소리 (작게) =================
let AC=null,MG=null,NB=null,muted=false,bgmOff=false;try{const v=JSON.parse(localStorage.getItem('qk.snd.v1')||'{}');muted=!!v.s;bgmOff=!!v.b;}catch(e){}
// 소리 엔진은 페이지가 열리자마자 만들어 둠(멈춘 상태) → 곡을 미리 풀어 두고, 첫 터치에 바로 재생
function acInit(){if(AC)return;try{try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch(_){}
 AC=new(window.AudioContext||window.webkitAudioContext)();MG=AC.createGain();MG.gain.value=.2;MG.connect(AC.destination);NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;loadSfx();
 if(BGM.n&&!BGM.src){const n=BGM.n;BGM.n='';playBgm(n);}}catch(e){AC=null;}}
function au(){try{acInit();if(AC&&AC.state!=='running')AC.resume();if(BGM.a&&BGM.a.paused&&BGM.n)BGM.a.play().catch(()=>{});}catch(e){}}
// 배경음(11/26 14차): 시작 지연 줄이기 — 모든 곡 파일을 처음에 순서대로 받아 두고(압축 그대로 메모리에), 지금 곡·다음 곡만 Web Audio로 풀어 둠(최대 3곡).
// 풀린 곡은 버퍼 반복이라 이음새가 없고 아이폰에서도 음량·음소거가 먹음. 못 풀면 예전처럼 <audio>로 재생. 없는 곡은 BGM_ALT로 대체
// (17차 이어서) 구역 곡 목록 BGM_PL: 구역마다 곡 2개(A·B)를 번갈아 — 곡이 끝나기 3초 전에 다음 곡으로 겹쳐 넘어가고, 방 위치에 따라 A(앞 방)·B(뒤 방)로 바뀜. B 곡 파일이 없으면 A만 반복
const BGM={n:'',a:null,src:null,g:null,raw:{},pf:{},miss:{},dec:{},dp:{},lru:[],pl:null,t0:0,tk:0},BGM_V=.5,BGM_ALT={boss_belian:'boss_king',boss_stone:'boss1',boss_thorn:'boss2',camp:'title',keep:'castle',keepb:'castleb',boss_king:'boss_thorn',hall:'keep',hallb:'keepb',forge:'castle',forgeb:'castleb',boss_guard:'boss_king',boss_vulca:'boss_king'};
const BGM_ORDER=['title','camp','st1','st1b','boss_stone','st2','st2b','castle','castleb','boss_thorn','keep','keepb','boss_king','over','clear','boss_belian','hall','hallb','boss_guard','forge','forgeb','boss_vulca'];
const BGM_PL={st1:['st1','st1b'],st2:['st2','st2b'],castle:['castle','castleb'],keep:['keep','keepb'],hall:['hall','hallb'],forge:['forge','forgeb']},BGM_ONCE={over:1,clear:1};
const plOf=n=>{for(const k in BGM_PL)if(BGM_PL[k].includes(n))return k;return null;};
function bgmFetch(n){if(BGM.raw[n])return Promise.resolve(BGM.raw[n]);if(BGM.miss[n])return Promise.reject(0);if(BGM.pf[n])return BGM.pf[n];
 return BGM.pf[n]=fetch('rl_audio/'+n+'.mp3').then(r=>{if(!r.ok&&r.status!==0)throw 0;return r.arrayBuffer();}).then(b=>{if(!b||b.byteLength<2000)throw 0;BGM.raw[n]=b;return b;}).catch(e=>{BGM.miss[n]=1;throw e;}).finally(()=>{delete BGM.pf[n];});}
function bgmPrefetch(i){i=i||0;if(i>=BGM_ORDER.length)return;const n=BGM_ORDER[i];bgmFetch(n).catch(()=>BGM_ALT[n]?bgmFetch(BGM_ALT[n]).catch(()=>{}):0).then(()=>bgmPrefetch(i+1));}
const bgmSrcName=n=>BGM.miss[n]&&BGM_ALT[n]?BGM_ALT[n]:n;
function bgmDecode(n){if(BGM.dec[n])return Promise.resolve(BGM.dec[n]);if(BGM.dp[n])return BGM.dp[n];if(!AC)return Promise.reject(0);
 return BGM.dp[n]=bgmFetch(n).catch(()=>{if(BGM_ALT[n])return bgmFetch(BGM_ALT[n]);throw 0;}).then(b=>new Promise((res,rej)=>{try{const q=AC.decodeAudioData(b.slice(0),res,rej);if(q&&q.catch)q.catch(rej);}catch(e){rej(e);}}))
  .then(buf=>{BGM.dec[n]=buf;BGM.lru=BGM.lru.filter(x=>x!==n);BGM.lru.push(n);while(BGM.lru.length>3){const o=BGM.lru.find(x=>x!==BGM.n&&x!==n);if(!o)break;BGM.lru=BGM.lru.filter(x=>x!==o);delete BGM.dec[o];}return buf;})
  .finally(()=>{delete BGM.dp[n];});}
function bgmWarm(n){if(n&&AC)bgmDecode(n).catch(()=>{});}
function bgmStop(fd){fd=fd||.25;clearTimeout(BGM.tk);if(BGM.src&&AC){const s=BGM.src,g=BGM.g,t=AC.currentTime;try{s.onended=null;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+fd);s.stop(t+fd+.02);}catch(e){}}BGM.src=BGM.g=null;if(BGM.a){try{BGM.a.pause();}catch(e){}BGM.a=null;}}
// 구역 곡 목록에서 n 다음 곡(없는 곡은 건너뜀, 다른 곡이 없으면 n 그대로)
function bgmNextOf(n){const L=BGM_PL[plOf(n)]||[n],i=L.indexOf(n);for(let k=1;k<=L.length;k++){const c=L[(i+k)%L.length];if(!BGM.miss[c])return c;}return n;}
function bgmStart(buf,n,fd){const s=AC.createBufferSource();s.buffer=buf;const pl=plOf(n),chain=pl&&bgmNextOf(n)!==n;s.loop=!BGM_ONCE[n]&&!chain;
 const g=AC.createGain(),t=AC.currentTime;fd=fd||.2;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(bgmOff?0:BGM_V,t+fd);s.connect(g);g.connect(AC.destination);s.start(t);BGM.src=s;BGM.g=g;BGM.t0=t;BGM.pl=pl;
 if(chain){const nx=bgmNextOf(n);setTimeout(()=>bgmWarm(nx),4000);BGM.tk=setTimeout(()=>{if(BGM.n===n&&BGM.src===s)bgmChain(n);},Math.max(5,buf.duration-3)*1000);}}
// 곡 끝 3초 전: 다음 곡으로 겹쳐 넘어가기(다음 곡이 아직 안 풀렸으면 지금 곡을 처음부터 다시)
function bgmChain(n){const nx=bgmNextOf(n);bgmDecode(nx).catch(()=>bgmDecode(n)).then(buf=>{if(BGM.n!==n)return;const to=BGM.dec[nx]===buf?nx:n;bgmStop(2.8);BGM.n=to;bgmStart(buf,to,2.4);}).catch(()=>{});}
function bgmHtml(n){try{const a=new Audio('rl_audio/'+bgmSrcName(n)+'.mp3');a.loop=!BGM_ONCE[n];a.volume=bgmOff?0:BGM_V;a.play().catch(()=>{});BGM.a=a;}catch(e){}}
function playBgm(n,fd){if(BGM.n===n)return;BGM.n=n;bgmStop(fd);if(!AC)return;
 bgmDecode(n).then(buf=>{if(BGM.n===n&&!BGM.src)bgmStart(buf,n,fd);}).catch(()=>{if(BGM.n===n&&!BGM.a&&!BGM.src)bgmHtml(n);});}
// 구역 곡 고르기: 같은 구역 곡이 이미 나오면 그대로 이어 감(바라는 곡과 다르고 40초 넘게 들었으면 천천히 바꿈)
function bgmArea(key,pref){const L=BGM_PL[key]||[key],want=L.filter(c=>!BGM.miss[c])[Math.min(pref,L.length-1)]||L[0],cur=BGM.n;
 if(L.includes(cur)){if(cur!==want&&!BGM.miss[want]&&AC&&BGM.src&&AC.currentTime-BGM.t0>40)playBgm(want,2.2);return;}
 playBgm(want);}
function bgmMute(){if(BGM.g&&AC){const t=AC.currentTime;BGM.g.gain.cancelScheduledValues(t);BGM.g.gain.setValueAtTime(bgmOff?0:BGM_V,t);}if(BGM.a)BGM.a.volume=bgmOff?0:BGM_V;}
// 효과음 파일: rl_sfx/*.wav (tools/rl_sfx.py로 합성, 시작 지연 없게 wav). 못 읽으면 아래 실시간 합성음
const BSFX=['bHuff','bRoar','bCharge','bSlam','bSwing','bRush','bStep','bThrow','bRock','bQuake','bSpike','bFall','bLeap','bLand','bBurrow'];
// 보스 효과음(15차, tools/rl_sfx_boss.py → rl_sfx/b_*.wav). 파일이 없으면 BFB의 예전 소리로
const BFB={bHuff:'',bRoar:'',bCharge:'',bSlam:'slam',bSwing:'swing3',bRush:'dash',bStep:'',bThrow:'eswing',bRock:'land',bQuake:'slam',bSpike:'land',bFall:'',bLeap:'jump',bLand:'slam',bBurrow:''};
// UI 효과음(16차, tools/rl_sfx_ui.py → rl_sfx/ui_*.wav): 상황별로 다른 작은 소리. 키 uiTap 등 → 파일 ui_tap
const UIK={uiTap:'ui_tap',uiOpen:'ui_open',uiClose:'ui_close',uiBack:'ui_back',uiSel:'ui_sel',uiSex:'ui_sex',uiUpg:'ui_upg',uiItem:'ui_item',uiDrop:'ui_drop',uiScroll:'ui_scroll',uiBook:'ui_book',uiCell:'ui_cell',uiMap:'ui_map',uiPeg:'ui_peg',uiGo:'ui_go',uiLock:'ui_lock',uiToggle:'ui_toggle',uiStart:'ui_start'};
const SFXF=['swing','swing_heavy','punch','swing_club','hit','crit','dash','slam','hurt','kill','gate','break','throw','pick','jump','eswing','orb','land',...BSFX.map(k=>'b_'+k.slice(1).toLowerCase()),...Object.values(UIK)],SB={};
const SMAP={swing:'swing',swing3:'swing_heavy',punch:'punch',swingC:'swing_club',hit:'hit',crit:'crit',dash:'dash',slam:'slam',hurt:'hurt',kill:'kill',gate:'gate',break:'break',throw:'throw',pick:'pick',portal:'pick',jump:'jump',eswing:'eswing',orb:'orb',land:'land'};for(const k of BSFX)SMAP[k]='b_'+k.slice(1).toLowerCase();Object.assign(SMAP,UIK);
function loadSfx(){for(const f of SFXF)fetch('rl_sfx/'+f+'.wav').then(r=>{if(!r.ok&&r.status!==0)throw 0;return r.arrayBuffer();}).then(b=>AC.decodeAudioData(b)).then(buf=>{SB[f]=buf;}).catch(()=>{});}
function nz(t,dur,type,f0,f1,g,q){const s=AC.createBufferSource();s.buffer=NB;const f=AC.createBiquadFilter();f.type=type;f.Q.value=q||1;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);const a=AC.createGain();a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+dur*.15);a.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(a);a.connect(MG);s.start(t,Math.random()*.5);s.stop(t+dur+.02);}
function ton(t,dur,type,f0,f1,g){const o=AC.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);const a=AC.createGain();a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(a);a.connect(MG);o.start(t);o.stop(t+dur+.02);}
const SFXT={};
function sfx(k){if(!AC||muted)return;const t=AC.currentTime;if(k[0]==='b'&&k[1]>='A'&&k[1]<='Z'){if(SFXT[k]&&t-SFXT[k]<.08)return;SFXT[k]=t;if(!SB[SMAP[k]]){const f=BFB[k];if(f)sfx(f);return;}}const sf=SMAP[k];if(sf&&SB[sf]){try{const s=AC.createBufferSource();s.buffer=SB[sf];const g=AC.createGain();g.gain.value=1.5;s.connect(g);g.connect(MG);s.start(t);}catch(e){}return;}try{switch(k){
 case 'swing':nz(t,.13,'bandpass',700,3200,.5,1.4);break;
 case 'swing3':nz(t,.2,'bandpass',400,2400,.7,1.2);break;
 case 'hit':nz(t,.07,'lowpass',3000,600,.6);ton(t,.1,'sine',160,60,.5);break;
 case 'crit':nz(t,.09,'highpass',2000,5000,.35);ton(t,.12,'sine',220,70,.55);break;
 case 'dash':nz(t,.16,'highpass',1200,4000,.32);break;
 case 'jump':nz(t,.2,'bandpass',300,900,.25,.8);break;
 case 'slam':ton(t,.45,'sine',95,32,.9);nz(t,.35,'lowpass',900,120,.6);break;
 case 'hurt':ton(t,.14,'square',240,110,.12);nz(t,.08,'lowpass',1500,400,.35);break;
 case 'kill':ton(t,.12,'triangle',520,880,.12);break;
 case 'eswing':nz(t,.12,'bandpass',500,1600,.22,1.2);break;
 case 'orb':ton(t,.18,'sine',520,300,.1);break;
 case 'land':ton(t,.12,'sine',120,50,.35);break;
 case 'portal':[0,.07,.14].forEach((d,i)=>ton(t+d,.35,'sine',440*[1,1.25,1.5][i],440*[1,1.25,1.5][i],.08));break;
 case 'punch':nz(t,.07,'bandpass',500,1400,.45,1.2);break;
 case 'swingC':nz(t,.2,'bandpass',300,1300,.6,1.1);break;
 case 'throw':nz(t,.14,'bandpass',800,2600,.32,1.6);break;
 case 'break':nz(t,.12,'bandpass',1200,500,.45,1.4);ton(t,.1,'triangle',220,90,.2);nz(t+.03,.18,'lowpass',2200,300,.3);break;
 case 'gate':nz(t,.95,'bandpass',700,1300,.2,7);nz(t,.95,'highpass',2500,3600,.05,1);for(let i=0;i<10;i++)ton(t+.04+i*.085,.04,'square',170+(i%3)*25,120,.035);ton(t+.95,.3,'sine',85,38,.45);nz(t+.95,.22,'lowpass',700,120,.32);break;
 case 'pick':ton(t,.12,'triangle',660,990,.12);ton(t+.06,.18,'triangle',990,1320,.08);break;
 case 'gun':nz(t,.09,'bandpass',2600,500,.2,1.2);ton(t,.07,'square',220,70,.04);break;
 case 'bolt':ton(t,.07,'triangle',700,300,.05);nz(t,.06,'highpass',2500,5000,.1);break;
 case 'tink':ton(t,.12,'sine',2400,2280,.05);ton(t,.2,'sine',3550,3420,.03);nz(t,.04,'highpass',4000,6500,.07);break;
 case 'scrape':nz(t,.24,'bandpass',3000,1200,.1,3);break;
 case 'thud':nz(t,.08,'lowpass',1400,300,.22);ton(t,.08,'sine',150,70,.14);break;
 case 'coin':ton(t,.06,'square',1320,1320,.018);ton(t+.05,.12,'square',1760,1760,.016);break;
 case 'heal':ton(t,.16,'sine',523,784,.06);ton(t+.08,.2,'sine',784,1046,.05);break;
 // 21차 필살기 소리(작게)
 case 'uGlass':nz(t,.5,'highpass',3000,7000,.14,1);for(let i=0;i<9;i++)ton(t+Math.random()*.25,.08+Math.random()*.12,'sine',2400+Math.random()*3200,2000+Math.random()*1800,.025);ton(t,.25,'sine',140,50,.22);break;
 case 'uFreeze':ton(t,.5,'sine',880,220,.045);nz(t,.4,'bandpass',1800,400,.07,4);break;
 case 'uAim':ton(t,.04,'square',1500,1500,.012);ton(t+.06,.04,'square',1800,1800,.01);break;
 case 'uBeat':ton(t,.12,'sine',70,45,.32);ton(t+.16,.1,'sine',62,40,.22);break;
 case 'uLock':ton(t,.16,'triangle',1320,1320,.028);ton(t+.09,.22,'triangle',1760,1760,.022);break;
 case 'uShine':ton(t,.3,'sine',2640,3520,.03);ton(t+.05,.35,'sine',3960,3960,.018);break;
 case 'uSnipe':nz(t,.25,'bandpass',4000,600,.28,1.5);ton(t,.3,'sine',180,40,.38);break;
 case 'uBrush':nz(t,.22,'bandpass',900,2600,.11,2.5);nz(t+.05,.12,'highpass',2500,4000,.04,1);break;
 case 'uCannon':ton(t,.45,'sine',72,30,.42);nz(t,.4,'lowpass',700,90,.36);nz(t,.07,'highpass',1500,3000,.08);break;
 case 'uGhost':nz(t,1.2,'bandpass',300,900,.09,6);ton(t,1.2,'sine',110,82,.07);ton(t+.1,1.1,'sine',165,123,.045);break;
 case 'uDragon':nz(t,.9,'bandpass',220,700,.2,2);ton(t,.8,'triangle',92,60,.08);nz(t+.1,.6,'highpass',1800,3400,.05,1);break;
 case 'uMoon':nz(t,.3,'bandpass',1800,900,.09,5);break;
 case 'uSilk':nz(t,.6,'bandpass',1300,3200,.13,1.3);nz(t+.08,.5,'highpass',3000,5200,.05,1);nz(t+.2,.4,'bandpass',2200,1200,.06,2);break;
 case 'uRose':ton(t,.12,'sine',700,1100,.035);nz(t,.06,'highpass',2500,4000,.045);break;
 case 'uVine':nz(t,.7,'bandpass',500,1500,.11,3);nz(t,.5,'lowpass',400,150,.08);break;
 case 'uClaw':nz(t,.22,'bandpass',2600,500,.28,1.3);nz(t,.1,'highpass',3500,6000,.09);break;
 case 'uPop':nz(t,.1,'bandpass',1500,600,.14,2);ton(t,.15,'triangle',900,1300,.025);break;
 default:if(k.startsWith('ui')){const f={uiOpen:520,uiClose:380,uiBack:440,uiLock:160,uiGo:200,uiStart:180,uiDrop:150,uiCell:1200}[k]||760;ton(t,.06,'triangle',f,f*.85,.05);nz(t,.03,'bandpass',f*3,f*2,.06,1.4);}
}}catch(e){}}

// ================= 상태 =================
let T=0;
const G={state:'title',room:1,kills:0,shake:0,hs:0,flash:0,ts:1,tsT:0,fade:0,red:0,camX:0,camY:0,map:null,floorC:null,floorDirty:true,waves:[],waveI:0,waveDelay:0,pend:0,cleared:false,portal:null,boss:null,clearT:0,lastT:0,doorK:0,exit:false,banner:null};
let S,P,E=[],B=[],FX=[],TG=[],TXT=[],GH=[],DEAD=[],LOOT=[];
// 선택(캐릭터·무기): 브라우저에 기억
const SEL={c:'sword',g:'m',p:{}};try{const v=JSON.parse(localStorage.getItem('qk.sel.v1')||'{}');if(v.g==='m'||v.g==='f')SEL.g=v.g;if(typeof v.c==='string')SEL.c=v.c;
 if(v.p){if(typeof v.p.m==='number'||typeof v.p.f==='number')v.p={sword:v.p};for(const c in v.p){const q=v.p[c]||{};SEL.p[c]={m:q.m===2?2:1,f:q.f===2?2:1};}}}catch(e){}
// 스테이지: 5방씩, 5번째 방은 보스
const STG=[
 {id:1,en:'PRISON ESCAPE',ko:'지하 감옥',boss:'STONE WARDEN',ko2:'돌 간수',bgm:'st1',bossBgm:'boss_stone'},
 {id:2,en:'FOREST TO CASTLE',ko:'가시 숲',boss:'THORN WARDEN',ko2:'가시 간수',bgm:'st2',bossBgm:'boss_thorn'},
 {id:3,en:'INTO THE KEEP',ko:'성의 알현실',boss:'FALLEN KING',ko2:'몰락한 왕 벨리안',bgm:'keep',bossBgm:'boss_king'},
 {id:4,en:'RUINED GALLERY',ko:'무너진 회랑',boss:'RUSTED CAPTAIN',ko2:'녹슨 근위대장',bgm:'hall',bossBgm:'boss_guard'},
 {id:5,en:'ROYAL ARMORY',ko:'왕실 무기고',boss:'VULCA THE SMITH',ko2:'강철 대장장이 불카',bgm:'forge',bossBgm:'boss_vulca'}];
const BKS=['stone','thorn','king','guard','vulca'];
const stageOf=n=>STG[clamp(Math.floor((n-1)/5),0,STG.length-1)];

const COMBO=[
 {wind:.09,act:.09,rec:.2, h0:1.85,h1:-1.55,e0:.2,e1:0, rng:1.35,arc:1.25,dmg:1,  kb:3.6,lunge:3.2,stun:.25},
 {wind:.08,act:.09,rec:.22,h0:-1.7,h1:1.8, e0:0,e1:.25, rng:1.35,arc:1.25,dmg:1.1,kb:3.6,lunge:3.2,stun:.25},
 {wind:.17,act:.1, rec:.36,over:1,e0:2.5,e1:-.55, rng:1.65,arc:.7,dmg:2.1,kb:8.5,lunge:5.2,launch:230,stun:.5}
];
// 무기: 캐릭터마다 전용 무기 1개. combo = 연타(길이 자유, 마지막 타 또는 heavy:1 이 강타), snd: [일반, 강타]. shot이 있으면 원거리(투사체), aim = 자동 조준 거리
// hold = 공격 꾹 누르기(0.3초 넘게 누르면 충전, ch초에 가득 → 떼면 발동, min 이상이면 덜 찬 채로도 발동). multi = 한 번에 여러 번 찌르기(초), tip = 채찍 끝 판정(사거리 비율 넘으면 피해 1.5배)
const WEP={
 sword:{n:'철검',kind:'sword',len:.66,snd:['swing','swing3'],combo:COMBO,hold:{kind:'iai',ch:.55,n:'발도 일섬'}},
 spear:{n:'창',kind:'spear',len:1.0,snd:['swing','swing3'],hold:{kind:'javelin',ch:.45,n:'창 투척'},combo:[
  {wind:.09,act:.07,rec:.2,h0:-.1,h1:.1,e0:.05,e1:.05,rng:2.2,arc:.27,dmg:1,kb:3.5,lunge:2.4,stun:.25},
  {wind:.09,act:.07,rec:.22,h0:.1,h1:-.1,e0:.05,e1:.05,rng:2.2,arc:.27,dmg:1.05,kb:3.5,lunge:2.4,stun:.25},
  {wind:.14,act:.22,rec:.36,h0:0,h1:0,e0:.05,e1:.05,rng:2.4,arc:.24,dmg:.9,kb:2.4,lunge:3.6,stun:.3,multi:[.07,.14],heavy:1}]},
 xbow:{n:'석궁',kind:'xbow',len:.42,aim:6,snd:['bolt','bolt'],hold:{kind:'aim',ch:1,min:.25,n:'조준 사격'},combo:[
  {wind:.12,act:.05,rec:.24,dmg:1,shot:{look:'bolt',spd:15,life:.4,kb:2.6}},
  {wind:.12,act:.05,rec:.24,dmg:1,shot:{look:'bolt',spd:15,life:.4,kb:2.6}},
  {wind:.2,act:.05,rec:.36,dmg:.9,shot:{look:'bolt',spd:15,life:.4,kb:3.4,n_:3,spread:.16}}]},
 gun:{n:'총',kind:'gun',len:.52,aim:8.5,snd:['gun','gun'],hold:{kind:'auto',iv:.085,mul:.42,n:'난사'},combo:[
  {wind:.05,act:.03,rec:.15,dmg:1,shot:{look:'bullet',spd:24,life:.37,kb:2}},
  {wind:.05,act:.03,rec:.15,dmg:1,shot:{look:'bullet',spd:24,life:.37,kb:2}},
  {wind:.13,act:.04,rec:.32,dmg:2.1,shot:{look:'bullet',spd:28,life:.34,kb:5,pierce:2,tier:'heavy'}}]},
 whip:{n:'채찍',kind:'whip',len:1.15,tip:.68,snd:['swing','swing3'],hold:{kind:'grab',ch:.4,rng:4.3,mul:3,R:1.4,n:'포박 내려치기'},combo:[
  {wind:.1,act:.08,rec:.22,h0:.5,h1:-.4,e0:.1,e1:0,rng:2.6,arc:.3,dmg:.95,kb:3,lunge:1.2,stun:.3},
  {wind:.1,act:.08,rec:.22,h0:-.5,h1:.4,e0:.1,e1:0,rng:2.6,arc:.3,dmg:1,kb:3,lunge:1.2,stun:.3},
  {wind:.17,act:.1,rec:.36,over:1,e0:2.4,e1:-.35,rng:2.9,arc:.32,dmg:1.7,kb:6,lunge:1.4,stun:.5}]},
 // 대검: 느리지만 넓고 세게. 연타 = 왼쪽 베기·오른쪽 베기 반복, 꾹 = 칼을 땅에 박고 충전 → 2초 대회전
 gsword:{n:'대검',kind:'gsword',len:.95,snd:['swingC','swing3'],hold:{kind:'whirl',ch:.9,dur:2,iv:.2,R:2.15,mul:.85,n:'대회전'},combo:[
  {wind:.22,act:.13,rec:.32,h0:2.15,h1:-1.95,e0:.25,e1:0,rng:2.1,arc:1.7,dmg:2.2,kb:8,lunge:2.2,stun:.5,heavy:1},
  {wind:.2,act:.13,rec:.34,h0:-2.05,h1:2.05,e0:0,e1:.25,rng:2.1,arc:1.7,dmg:2.2,kb:8,lunge:2.2,stun:.5,heavy:1}]},
 // 격투: 빠른 4연타(잽·잽·훅·어퍼), 꾹 = 기 모으기 → 기공파(모은 만큼 크고 세게)
 knuck:{n:'너클',kind:'fist',len:.12,snd:['punch','punch'],hold:{kind:'ki',ch:.8,min:.3,n:'기공파'},combo:[
  {wind:.04,act:.05,rec:.1,h0:.35,h1:-.1,e0:.05,e1:0,rng:.95,arc:.75,dmg:.6,kb:2,lunge:2.6,stun:.2},
  {wind:.04,act:.05,rec:.1,h0:-.35,h1:.1,e0:.05,e1:0,rng:.95,arc:.75,dmg:.6,kb:2,lunge:2.6,stun:.2},
  {wind:.06,act:.06,rec:.14,h0:1.05,h1:-.6,e0:.05,e1:0,rng:1.05,arc:1,dmg:.85,kb:3,lunge:2.8,stun:.25},
  {wind:.1,act:.08,rec:.28,h0:.2,h1:-.05,e0:.1,e1:.3,rng:1.15,arc:.7,dmg:1.6,kb:7.5,lunge:4.6,launch:200,stun:.5,heavy:1}]},
};
const PI_=Math.PI;
// 스킬 kind: leap(도약 내려찍기) · sweep(휘두르기: R 거리, arc 반각, hits 타격 시각, rot 회전 속도, kbS 밀어내기, jit 찌르기 흔들림, critAdd 치명타 추가)
//  · rush(돌진: carry 적을 꿰어 끌고 감, endHit 끝에 회전 타격) · parry(반격) · shot(발사) · burst(폭발 pts=[거리,반지름,시각], stun·launch)
//  · buff(강화: buf={aspd,crit,ls,wave}) · cry(함성: 주변 적 공포 + 회복 + 강화) · trap(덫) · rain(볼트 비) · grab(메치기)
const SKD={
 // 검사: 기본기·반격
 slam:{n:'도약 강타',lbl:'SLAM',kind:'leap',cd:4.5,R:2.1,mul:3.2,rng:3.2,icon:'skill'},
 cross:{n:'십자 베기',lbl:'CROSS',kind:'sweep',cd:4.5,R:2.05,arc:.95,mul:1.8,hits:[.06,.2],dur:.36,rot:0,critAdd:.35,tier:'heavy',col:'255,226,160',icon:'cross'},
 oath:{n:'검의 맹세',lbl:'OATH',kind:'buff',cd:12,dur:5,buf:{aspd:.35,wave:1},col:'255,214,90',icon:'oath'},
 parry:{n:'반격',lbl:'PARRY',kind:'parry',cd:5,icon:'parry'},
 // 창술사: 긴 사거리·도약·꿰뚫기
 vault:{n:'도약 찍기',lbl:'VAULT',kind:'leap',cd:4.5,R:1.5,mul:3.3,rng:4.6,icon:'vault'},
 skewer:{n:'꿰뚫기 돌격',lbl:'SKEWER',kind:'rush',cd:6,spd:15,dur:.3,end:.5,mul:1.2,w:.7,kb:9,carry:1,endMul:1.8,icon:'lunge'},
 thrusts:{n:'연환 찌르기',lbl:'THRUSTS',kind:'sweep',cd:5,R:2.75,arc:.2,mul:.55,hits:[.04,.1,.16,.22,.28,.34,.4],dur:.5,rot:0,jit:.2,kbS:1.2,tier:'light',icon:'thrust'},
 repel:{n:'휘돌려 쳐내기',lbl:'REPEL',kind:'sweep',cd:6.5,R:2.45,arc:PI_,mul:1.4,hits:[.12],dur:.4,rot:20,kbS:14,stun:.9,tier:'spin',icon:'spin'},
 // 석궁수: 덫·관통·폭격
 scatter:{n:'산탄 볼트',lbl:'SCATTER',kind:'shot',cd:4,look:'bolt',n_:5,spread:.24,spd:14,life:.36,mul:.85,kb:5,wind:.12,rec:.26,icon:'scatter'},
 trap:{n:'덫 설치',lbl:'TRAP',kind:'trap',cd:4.5,mul:2.4,stun:2.2,max:3,icon:'trap'},
 backS:{n:'후퇴 사격',lbl:'BACKSHOT',kind:'shot',cd:5,look:'bolt',n_:3,spread:.12,spd:15,life:.42,mul:1,kb:3,move:{a:'back',spd:11,dur:.16},wind:.06,rec:.2,icon:'backshot'},
 rain:{n:'볼트 비',lbl:'RAIN',kind:'rain',cd:8,R:1.8,n_:9,iv:.11,mul:.62,rng:6.5,icon:'rain'},
 // 총잡이: 속사·저격·한 방
 snipe:{n:'저격',lbl:'SNIPE',kind:'shot',cd:7,look:'snipe',spd:36,life:.4,mul:4.2,pierce:9,kb:8,wind:.45,rec:.3,aim:12,tier:'skill',icon:'snipe'},
 rollS:{n:'구르기 사격',lbl:'ROLL',kind:'shot',cd:4,look:'bullet',n_:2,spread:.08,spd:24,life:.38,mul:1.1,kb:2,move:{a:'inp',spd:12,dur:.2},wind:.04,rec:.16,icon:'roll'},
 nade:{n:'수류탄',lbl:'GRENADE',kind:'shot',cd:7,look:'nade',mul:0,boom:1.9,boomMul:2.7,lob:5.5,wind:.12,rec:.26,icon:'nade'},
 deadeye:{n:'데드아이',lbl:'DEADEYE',kind:'buff',cd:14,dur:4,buf:{crit:1,aspd:.3},col:'255,110,110',icon:'eye'},
 // 채찍술사: 끝 판정·끌어당기기·속박
 lash:{n:'연속 채찍',lbl:'LASH',kind:'sweep',cd:4.5,R:2.85,arc:.3,mul:.75,hits:[.06,.16,.26,.36],dur:.48,rot:0,tier:'light',icon:'lash'},
 pull:{n:'끌어당기기',lbl:'PULL',kind:'sweep',cd:5,R:3.4,arc:.34,mul:1.1,hits:[.14],dur:.42,rot:0,pull:1,stun:.8,tier:'heavy',icon:'pull'},
 bind:{n:'속박',lbl:'BIND',kind:'burst',cd:7,pts:[[0,2.7,.14]],mul:.8,dur:.42,launch:0,stun:1.9,bind:1,icon:'bind'},
 crack:{n:'땅 내려치기',lbl:'CRACK',kind:'burst',cd:6,pts:[[1.1,.8,.1],[2.1,.85,.18],[3.1,.9,.26]],mul:1.55,dur:.5,icon:'crack'},
 // 대검사: 넓게·세게·버티기
 cleave:{n:'대지 가르기',lbl:'CLEAVE',kind:'leap',cd:5.5,R:2.6,mul:4,rng:2.6,icon:'skill'},
 warcry:{n:'함성',lbl:'WARCRY',kind:'cry',cd:12,R:4,fear:2.6,heal:.12,dur:6,buf:{ls:.12},col:'255,170,90',icon:'cry'},
 charge:{n:'돌격',lbl:'CHARGE',kind:'rush',cd:5.5,spd:13,dur:.3,end:.5,mul:2.3,w:.95,kb:12,icon:'lunge'},
 gale:{n:'검풍',lbl:'GALE',kind:'shot',cd:4.5,look:'wave',spd:10,life:.6,mul:2.6,pierce:99,r:1.25,kb:5,wind:.2,rec:.28,tier:'heavy',icon:'gale'},
 // 격투가: 연타·띄우기·잡기
 upper:{n:'승룡권',lbl:'UPPER',kind:'burst',cd:4,pts:[[.75,1.15,.08]],mul:2.7,launch:320,dur:.42,hop:1,icon:'upper'},
 flurry:{n:'연타 러시',lbl:'FLURRY',kind:'sweep',cd:5,R:1.3,arc:.9,mul:.55,hits:[.05,.12,.19,.26,.33,.4],dur:.52,rot:0,step:3,tier:'light',icon:'flurry'},
 dkick:{n:'질풍각',lbl:'GALEKICK',kind:'rush',cd:5,spd:14,dur:.24,end:.46,mul:1.3,w:.7,kb:4,endHit:{R:1.6,mul:1.6},icon:'kick'},
 suplex:{n:'메치기',lbl:'SUPLEX',kind:'grab',cd:6,rng:1.8,mul:3.2,R:1.7,aoe:1.8,icon:'grab'}};
// ===== 19차: 여자 캐릭터는 다른 무기·기술(남자는 그대로). 무기 id = 기술 묶음 키(DASH·HOLDD·CPOSE·필살기 ULT) =====
Object.assign(WEP,{
 rapier:{n:'레이피어',kind:'rapier',len:.78,snd:['swing','swing3'],hold:{kind:'iai',ch:.45,n:'섬광 찌르기'},combo:[
  {wind:.06,act:.06,rec:.16,h0:-.08,h1:.08,e0:.05,e1:.05,rng:1.95,arc:.32,dmg:.8,kb:2.6,lunge:2.8,stun:.2},
  {wind:.06,act:.06,rec:.16,h0:.08,h1:-.08,e0:.05,e1:.05,rng:1.95,arc:.32,dmg:.8,kb:2.6,lunge:2.8,stun:.2},
  {wind:.06,act:.06,rec:.18,h0:0,h1:0,e0:.05,e1:.05,rng:2,arc:.3,dmg:.85,kb:2.8,lunge:3,stun:.22},
  {wind:.12,act:.2,rec:.32,h0:0,h1:0,e0:.05,e1:.05,rng:2.15,arc:.3,dmg:.75,kb:3,lunge:3.4,stun:.3,multi:[.05,.1,.15],heavy:1}]},
 glaive:{n:'글레이브',kind:'glaive',len:1.0,snd:['swing','swing3'],hold:{kind:'whirl',ch:.5,dur:1.4,iv:.16,R:2.4,mul:.7,n:'글레이브 회전'},combo:[
  {wind:.11,act:.1,rec:.24,h0:1.7,h1:-1.5,e0:.15,e1:0,rng:2.2,arc:1.05,dmg:1.05,kb:4,lunge:2.2,stun:.3},
  {wind:.1,act:.1,rec:.24,h0:-1.6,h1:1.7,e0:0,e1:.15,rng:2.2,arc:1.05,dmg:1.1,kb:4,lunge:2.2,stun:.3},
  {wind:.16,act:.12,rec:.36,over:1,e0:2.5,e1:-.5,rng:2.5,arc:.5,dmg:2,kb:8,lunge:3.6,launch:200,stun:.5}]},
 bow:{n:'장궁',kind:'bow',len:.5,aim:7,snd:['bolt','bolt'],hold:{kind:'aim',ch:.9,min:.25,n:'강궁'},combo:[
  {wind:.14,act:.05,rec:.22,dmg:1.15,shot:{look:'bolt',spd:17,life:.45,kb:2.6,pierce:1}},
  {wind:.14,act:.05,rec:.22,dmg:1.15,shot:{look:'bolt',spd:17,life:.45,kb:2.6,pierce:1}},
  {wind:.2,act:.05,rec:.34,dmg:1,shot:{look:'bolt',spd:18,life:.45,kb:3.4,n_:2,spread:.08,pierce:1}}]},
 pistol:{n:'쌍권총',kind:'pistol',len:.32,aim:7.5,dual:1,snd:['gun','gun'],hold:{kind:'auto',iv:.065,mul:.34,n:'쌍권총 난사'},combo:[
  {wind:.04,act:.03,rec:.11,dmg:.8,shot:{look:'bullet',spd:24,life:.33,kb:1.6}},
  {wind:.04,act:.03,rec:.11,dmg:.8,shot:{look:'bullet',spd:24,life:.33,kb:1.6}},
  {wind:.04,act:.03,rec:.11,dmg:.8,shot:{look:'bullet',spd:24,life:.33,kb:1.6}},
  {wind:.1,act:.04,rec:.26,dmg:.85,shot:{look:'bullet',spd:26,life:.34,kb:3,n_:2,spread:.12}}]},
 silk:{n:'비단 채찍',kind:'silk',len:1.2,tip:.7,snd:['swing','swing3'],hold:{kind:'grab',ch:.4,rng:4.5,mul:2.8,R:1.6,n:'비단 휘감기'},combo:[
  {wind:.1,act:.1,rec:.22,h0:1.0,h1:-.9,e0:.1,e1:0,rng:2.5,arc:.6,dmg:.95,kb:3,lunge:1.2,stun:.3},
  {wind:.1,act:.1,rec:.22,h0:-1.0,h1:.9,e0:.1,e1:0,rng:2.5,arc:.6,dmg:1,kb:3,lunge:1.2,stun:.3},
  {wind:.18,act:.14,rec:.36,h0:2.6,h1:-2.6,e0:.2,e1:.1,rng:2.6,arc:2.4,dmg:1.5,kb:5,lunge:1,stun:.45,heavy:1}]},
 hammer:{n:'해머',kind:'hammer',len:.9,snd:['swingC','swing3'],hold:{kind:'smash',ch:.8,min:.3,n:'해머 내려찍기'},combo:[
  {wind:.2,act:.12,rec:.32,over:1,e0:2.5,e1:-.5,rng:1.7,arc:.9,dmg:2.1,kb:7,lunge:2,launch:120,stun:.45,heavy:1},
  {wind:.2,act:.13,rec:.34,h0:2.0,h1:-1.9,e0:.2,e1:0,rng:1.9,arc:1.5,dmg:2,kb:8,lunge:2,stun:.45,heavy:1},
  {wind:.26,act:.14,rec:.42,over:1,e0:2.7,e1:-.6,rng:1.8,arc:1,dmg:2.8,kb:10,lunge:2.4,launch:260,stun:.6,heavy:1}]},
 claw:{n:'클로',kind:'claw',len:.3,dual:1,snd:['swing','swing3'],hold:{kind:'iai',ch:.5,n:'질풍 할퀴기'},combo:[
  {wind:.04,act:.05,rec:.1,h0:1.0,h1:-.8,e0:.1,e1:0,rng:1.15,arc:.9,dmg:.55,kb:1.8,lunge:2.8,stun:.2},
  {wind:.04,act:.05,rec:.1,h0:-1.0,h1:.8,e0:.1,e1:0,rng:1.15,arc:.9,dmg:.55,kb:1.8,lunge:2.8,stun:.2},
  {wind:.05,act:.05,rec:.1,h0:1.1,h1:-.9,e0:.1,e1:0,rng:1.2,arc:.95,dmg:.6,kb:2,lunge:2.8,stun:.2},
  {wind:.05,act:.05,rec:.1,h0:-1.1,h1:.9,e0:.1,e1:0,rng:1.2,arc:.95,dmg:.6,kb:2,lunge:2.8,stun:.2},
  {wind:.1,act:.08,rec:.26,over:1,e0:2.4,e1:-.4,rng:1.3,arc:.9,dmg:1.5,kb:6,lunge:4,stun:.45,heavy:1}]}});
Object.assign(SKD,{
 // 검사(여): 레이피어 찌르기
 pierce:{n:'백화 찌르기',lbl:'PIERCE',kind:'sweep',cd:5,R:2.2,arc:.28,mul:.5,hits:[.04,.09,.14,.19,.24,.29,.34,.39],dur:.48,rot:0,jit:.25,critAdd:.25,tier:'light',icon:'thrust'},
 grace:{n:'춤추는 검',lbl:'GRACE',kind:'buff',cd:12,dur:5,buf:{crit:.3,aspd:.25},col:'200,220,255',icon:'oath'},
 fleche:{n:'플레시',lbl:'FLECHE',kind:'rush',cd:4.5,spd:18,dur:.2,end:.36,mul:2.2,w:.6,kb:5,icon:'lunge'},
 // 창술사(여): 글레이브 베기
 reap:{n:'수확',lbl:'REAP',kind:'sweep',cd:6,R:3,arc:.6,mul:1.5,hits:[.16],dur:.42,rot:0,pull:1,stun:.8,tier:'heavy',icon:'pull'},
 crescent:{n:'초승달 베기',lbl:'CRESCENT',kind:'shot',cd:4.5,look:'wave',spd:11,life:.5,mul:2.2,pierce:99,r:1,kb:5,wind:.18,rec:.26,tier:'heavy',icon:'gale'},
 gsweep:{n:'회전 베기',lbl:'SWEEP',kind:'sweep',cd:5.5,R:2.5,arc:PI_,mul:1.3,hits:[.1,.24],dur:.42,rot:22,kbS:6,tier:'spin',icon:'spin'},
 // 석궁수(여): 장궁
 multi:{n:'연속 사격',lbl:'MULTI',kind:'shot',cd:4,look:'bolt',burst:3,iv:.09,spd:17,life:.45,mul:1.2,pierce:2,kb:2,wind:.08,rec:.2,icon:'rapid'},
 pin:{n:'꿰뚫는 화살',lbl:'PIN',kind:'shot',cd:6,look:'snipe',spd:30,life:.45,mul:3.2,pierce:9,kb:6,wind:.35,rec:.3,aim:10,tier:'skill',icon:'snipe'},
 arrowrain:{n:'화살비',lbl:'RAIN',kind:'rain',cd:7,R:2,n_:10,iv:.1,mul:.6,rng:6.5,icon:'rain'},
 // 총잡이(여): 쌍권총
 fan:{n:'부채 사격',lbl:'FAN',kind:'shot',cd:4.5,look:'bullet',n_:4,spread:.3,burst:3,iv:.1,spd:24,life:.36,mul:.6,kb:2,wind:.05,rec:.2,icon:'scatter'},
 gyro:{n:'총알 회오리',lbl:'GYRO',kind:'shot',cd:6,look:'bullet',n_:12,spread:PI_*11/12,burst:2,iv:.14,spd:22,life:.34,mul:.7,kb:2,wind:.08,rec:.22,icon:'boom'},
 quick:{n:'속사 모드',lbl:'QUICK',kind:'buff',cd:13,dur:4,buf:{aspd:.5,crit:.2},col:'255,200,120',icon:'eye'},
 // 채찍술사(여): 비단 채찍
 silkspin:{n:'비단 회오리',lbl:'SPIN',kind:'sweep',cd:5,R:2.7,arc:PI_,mul:.6,hits:[.06,.16,.26,.36,.46],dur:.52,rot:18,kbS:1,tier:'spin',col:'214,190,255',icon:'spin'},
 petal:{n:'꽃잎 바람',lbl:'PETAL',kind:'shot',cd:4.5,look:'wave',n_:3,spread:.35,spd:10,life:.5,mul:1.3,pierce:99,r:.7,kb:3,wind:.14,rec:.24,tier:'heavy',icon:'gale'},
 veil:{n:'비단 장막',lbl:'VEIL',kind:'burst',cd:7,pts:[[0,2.8,.14]],mul:.8,dur:.42,launch:0,stun:1.9,bind:1,icon:'bind'},
 // 대검사(여): 해머
 hquake:{n:'대지 강타',lbl:'QUAKE',kind:'leap',cd:5.5,R:2.8,mul:4.2,rng:2.8,icon:'skill'},
 hspin:{n:'해머 회전',lbl:'SPIN',kind:'sweep',cd:6,R:2.4,arc:PI_,mul:1.1,hits:[.1,.25,.4],dur:.5,rot:20,kbS:8,stun:.6,tier:'spin',icon:'spin'},
 hline:{n:'지진파',lbl:'SHOCK',kind:'burst',cd:6,pts:[[1.1,1,.1],[2.2,1.1,.2],[3.3,1.2,.3],[4.4,1.3,.4]],mul:1.7,dur:.55,icon:'crack'},
 // 격투가(여): 클로
 pounce:{n:'덮치기',lbl:'POUNCE',kind:'rush',cd:5,spd:15,dur:.22,end:.4,mul:1.5,w:.7,kb:3,endHit:{R:1.7,mul:1.8},icon:'kick'},
 rend:{n:'찢어발기기',lbl:'REND',kind:'sweep',cd:4.5,R:1.5,arc:1,mul:.6,hits:[.04,.1,.16,.22,.28,.34],dur:.44,rot:0,step:2.5,critAdd:.2,tier:'light',icon:'flurry'},
 frenzy:{n:'야성',lbl:'FRENZY',kind:'buff',cd:12,dur:5,buf:{aspd:.4,ls:.06},col:'255,150,120',icon:'cry'}});
// 여자 무기·스킬(남자 sk와 같은 순서 = 전용 아이템 연계도 자리대로 바뀜)
// 20차: 여자 캐릭터 이름은 무기에 맞게(레이피어 펜서·글레이브 글레이버·장궁 궁수·쌍권총 쌍권총사·비단 채찍 비단술사·해머 해머전사·클로 클로전사)
const FKIT={sword:{n:'펜서',w:'rapier',sk:['pierce','grace','fleche']},spear:{n:'글레이버',w:'glaive',sk:['reap','crescent','gsweep']},xbow:{n:'궁수',w:'bow',sk:['multi','pin','arrowrain']},
 gun:{n:'쌍권총사',w:'pistol',sk:['fan','gyro','quick']},whip:{n:'비단술사',w:'silk',sk:['silkspin','petal','veil']},gsword:{n:'해머전사',w:'hammer',sk:['hquake','hspin','hline']},knuck:{n:'클로전사',w:'claw',sk:['pounce','rend','frenzy']}};
// 캐릭터: 전용 무기 + 고유 스킬 4개. 해금은 캐릭터 단위(열리면 남·여 둘 다). 거리가 멀수록 공격력(dps)·체력은 낮게, def = 받는 피해 배율
// st = 공격력·체력·방어력·민첩성·조작 난이도(1~5, 표시용). pal/hair = 도트 색(옷·갑옷·머리·눈), helm = 투구
const EYE={bl:{irisD:'#2a3a7a',iris:'#3f5cb8',irisL:'#5f86e0',irisH:'#a6c4ff'},vi:{irisD:'#46307e',iris:'#7458c0',irisL:'#b08cff',irisH:'#e4d6ff'},gr:{irisD:'#1d5030',iris:'#2f8a46',irisL:'#5cc46a',irisH:'#a6ffb8'},
 go:{irisD:'#6a3a18',iris:'#a8642a',irisL:'#e8963a',irisH:'#fff0b0'},rd:{irisD:'#5c1a2a',iris:'#9a2a3c',irisL:'#e0475f',irisH:'#ffc0c6'},cy:{irisD:'#102a40',iris:'#2f7fa8',irisL:'#4fb3d9',irisH:'#c8f4ff'}};
const HC={bk:{hair:'#2f3050',hairL:'#5d6590',hairD:'#1d1b2e',hairO:'#14121f'},bn:{hair:'#6a3a18',hairL:'#a8642a',hairD:'#3a200e',hairO:'#3a200e'},bd:{hair:'#e8963a',hairL:'#ffc85a',hairD:'#a8642a',hairO:'#6a3a18'},
 sv:{hair:'#b9c4de',hairL:'#e6ecf7',hairD:'#7480a8',hairO:'#4a5078'},pk:{hair:'#f4a6b8',hairL:'#ffc0c6',hairD:'#c4475f',hairO:'#6e1f33'},rd:{hair:'#9a2a3c',hairL:'#e0475f',hairD:'#5c1a2a',hairO:'#2e0f1a'},pu:{hair:'#7458c0',hairL:'#b08cff',hairD:'#46307e',hairO:'#2a1848'}};
const CHAR=[
 {id:'sword',n:'검사',w:'sword',rt:'근~중거리',hp:110,def:.9,dps:1,spd:4.4,helm:1,sk:['cross','oath','parry'],st:[3,4,4,3,2]},
 {id:'spear',n:'창술사',w:'spear',rt:'중~근거리',hp:104,def:.95,dps:.97,spd:4.4,sk:['skewer','thrusts','repel'],st:[3,3,3,3,3],
  pal:{cloth:'#2f7fa8',clothD:'#1d4a6e',clothL:'#4fb3d9',scarf:'#8fe3ff'},hair:{m:Object.assign({},HC.bk,EYE.go),f:Object.assign({},HC.sv,EYE.cy)}},
 {id:'xbow',n:'석궁수',w:'xbow',rt:'중거리',hp:92,def:1,dps:.82,spd:4.5,sk:['scatter','trap','rain'],st:[2,2,2,4,3],
  pal:{cloth:'#2f8a46',clothD:'#1d5030',clothL:'#5cc46a',steel:'#b08a5a',steelL:'#dcbc8c',steelD:'#7a5636',steelH:'#f2e7d6',steelK:'#4a3424',glove:'#7a5636',pants:'#4a3424',scarf:'#a6ffb8'},hair:{m:Object.assign({},HC.bn,EYE.gr),f:Object.assign({},HC.bd,EYE.gr)}},
 {id:'gun',n:'총잡이',w:'gun',rt:'장거리',hp:82,def:1,dps:.74,spd:4.6,sk:['snipe','nade','deadeye'],st:[2,1,1,4,4],
  pal:{cloth:'#2a3a7a',clothD:'#102a40',clothL:'#3f5cb8',steel:'#5d6590',steelL:'#7480a8',steelD:'#3b3e62',steelH:'#b9c4de',steelK:'#1d1b2e',glove:'#4a3424',scarf:'#ffc85a'},hair:{m:Object.assign({},HC.sv,EYE.rd),f:Object.assign({},HC.bk,EYE.go)}},
 {id:'whip',n:'채찍술사',w:'whip',rt:'중~근거리',hp:100,def:1,dps:.95,spd:4.5,sk:['lash','pull','bind'],st:[3,3,2,4,4],
  pal:{cloth:'#5a3f9a',clothD:'#3e2a78',clothL:'#a88ae6',steel:'#4a4462',steelL:'#625a7c',steelD:'#352f48',steelH:'#9a90b0',steelK:'#1d1b2e',glove:'#352f48',scarf:'#f4a6b8'},hair:{m:Object.assign({},HC.bk,EYE.vi),f:Object.assign({},HC.pk,EYE.vi)}},
 {id:'gsword',n:'대검사',w:'gsword',rt:'근거리',hp:130,def:.82,dps:1.12,spd:4.1,helm:1,sk:['cleave','warcry','gale'],st:[5,5,5,1,2],
  pal:{cloth:'#a8642a',clothD:'#6a3a18',clothL:'#e8963a',steel:'#7480a8',steelL:'#93a0c4',steelD:'#4a5078',steelH:'#e6ecf7',steelK:'#2f3050',glove:'#7480a8',scarf:'#e8963a'},hair:{m:Object.assign({},HC.rd,EYE.go),f:Object.assign({},HC.bk,EYE.rd)}},
 {id:'knuck',n:'격투가',w:'knuck',rt:'초근접',hp:138,def:.85,dps:1.2,spd:4.8,sk:['upper','flurry','suplex'],st:[5,5,4,5,4],
  pal:{cloth:'#e8963a',clothD:'#a8642a',clothL:'#ffc85a',steel:'#f2e7d6',steelL:'#fbf5ea',steelD:'#cbc2d6',steelH:'#ffffff',steelK:'#a89b84',glove:'#93a0c4',pants:'#2f3050',scarf:'#e0475f'},hair:{m:Object.assign({},HC.bk,EYE.go),f:Object.assign({},HC.rd,EYE.go)}}];
CHAR.forEach(c=>{c.f=FKIT[c.id];});
const kw=(c,g)=>((g||SEL.g)==='f'&&c.f)?c.f.w:c.w; // 그 성별의 무기
const RANGED=w=>!!WEP[w].combo[0].shot;
// 대시(14차): 캐릭터마다 다른 회피기, 쿨타임 6~8초. kind: dash 돌진 · vault 창 짚고 뛰어넘기 · roll 구르기 · blink 연막 이동 · whipfly 채찍으로 바닥 튕겨 날기 · guard 대검 세워 막기(이동 없음) · step 두 번 내딛기
const DASH={
 sword:{n:'대시',lbl:'DASH',kind:'dash',cd:6,icon:'dash',d:'짧고 빠른 돌진 · 도중 무적'},
 spear:{n:'장대 도약',lbl:'VAULT',kind:'vault',cd:7,icon:'vault',d:'창을 짚고 멀리 뛰어넘기 · 공중에서 무적'},
 xbow:{n:'구르기',lbl:'ROLL',kind:'roll',cd:6,icon:'roll',d:'몸을 낮춰 빠르게 구르기 · 도중 무적'},
 gun:{n:'연막 이동',lbl:'SMOKE',kind:'blink',cd:8,icon:'smoke',d:'연막 속으로 사라져 앞쪽에 다시 나타남 · 연막 속 적 잠깐 멈춤'},
 whip:{n:'채찍 도약',lbl:'WHIPJUMP',kind:'whipfly',cd:7,icon:'whipjump',d:'바닥을 채찍으로 튕겨 날아오르기 · 공중에서 무적'},
 gsword:{n:'대검 방어',lbl:'GUARD',kind:'guard',cd:7,dur:1.4,icon:'guardS',d:'대검을 앞에 세워 1.4초 동안 앞쪽 공격 막기 · 막을 때마다 밀쳐 냄'},
 knuck:{n:'질풍 보법',lbl:'STEP',kind:'step',cd:6,icon:'kick',d:'두 번 연달아 빠르게 내딛기 · 도중 무적'}};
Object.assign(DASH,{
 rapier:{n:'플뢰레 스텝',lbl:'STEP',kind:'dash',cd:5.5,icon:'dash',d:'짧고 빠른 앞 스텝 · 도중 무적'},
 glaive:{n:'장대 도약',lbl:'VAULT',kind:'vault',cd:7,icon:'vault',d:'글레이브를 짚고 멀리 뛰어넘기 · 공중에서 무적'},
 bow:{n:'구르기',lbl:'ROLL',kind:'roll',cd:6,icon:'roll',d:'몸을 낮춰 빠르게 구르기 · 도중 무적'},
 pistol:{n:'구르기',lbl:'ROLL',kind:'roll',cd:5.5,icon:'roll',d:'빠르게 구르기 · 도중 무적'},
 silk:{n:'비단 날개',lbl:'SILKJUMP',kind:'whipfly',cd:7,icon:'whipjump',d:'비단으로 바닥을 튕겨 날아오르기 · 공중에서 무적'},
 hammer:{n:'해머 방어',lbl:'GUARD',kind:'guard',cd:7,dur:1.4,icon:'guardS',d:'해머를 앞에 세워 1.4초 동안 앞쪽 공격 막기 · 막을 때마다 밀쳐 냄'},
 claw:{n:'야수 보법',lbl:'STEP',kind:'step',cd:5.5,icon:'kick',d:'두 번 연달아 빠르게 내딛기 · 도중 무적'}});
// 기술 설명
const SKDD={cross:'X자로 두 번 베기 · 치명타 확률 +35%',oath:'5초 동안 공격 속도 +35% · 강타에 검기',parry:'누르는 동안 막기 자세 · 막 맞는 순간이면 피해 0 + 강한 반격',
 skewer:'적을 꿰어 끌고 돌진한 뒤 내던지기',thrusts:'앞으로 일곱 번 빠르게 찌르기',repel:'창을 크게 휘돌려 주변 적 밀어내기 · 기절',
 scatter:'볼트 다섯 발을 부채꼴로 발사',trap:'밟으면 묶이고 피해를 입는 덫 · 최대 3개',rain:'가까운 적 주변에 볼트 아홉 발 쏟아붓기',
 snipe:'잠깐 조준 후 일직선 관통 저격',nade:'던지면 터지는 수류탄 · 넓은 범위 피해',deadeye:'4초 동안 치명타 100% · 공격 속도 +30%',
 lash:'앞으로 네 번 연속 채찍질',pull:'먼 적을 끌어당기고 기절',bind:'주변 적을 묶어 1.9초 동안 움직이지 못하게',
 cleave:'뛰어올라 땅을 가르며 내려찍기',warcry:'주변 적 공포 · 체력 12% 회복 · 6초 동안 흡수 12%',gale:'넓은 검풍을 날려 모두 관통',
 upper:'뛰어오르며 올려치기 · 적을 띄움',flurry:'앞으로 나아가며 여섯 번 연타',suplex:'적을 붙잡아 뒤로 내리꽂기 · 주변에도 충격'};
const HOLDD={sword:'모았다가 빛줄기처럼 돌진 베기',spear:'창을 던져 꿰뚫고 되돌아옴',xbow:'오래 모을수록 강해지는 관통 볼트',gun:'누르는 동안 연사 · 느리게 이동',
 whip:'먼 적을 감아 끌어와 내리꽂기',gsword:'칼을 땅에 박고 모았다가 2초 동안 대회전',knuck:'모은 만큼 커지는 기공파'};
Object.assign(SKDD,{pierce:'앞으로 여덟 번 빠르게 찌르기 · 치명타 확률 +25%',grace:'5초 동안 치명타 +30% · 공격 속도 +25%',fleche:'빛처럼 돌진하며 찌르기',
 reap:'넓게 베며 적을 끌어당기고 기절',crescent:'초승달 모양 참격을 날려 모두 관통',gsweep:'글레이브를 크게 휘돌려 두 번 베기',
 multi:'화살 세 발을 빠르게 연속 발사 · 관통',pin:'잠깐 조준 후 일직선 관통 화살',arrowrain:'가까운 적 주변에 화살 열 발 쏟아붓기',
 fan:'부채꼴로 세 번 연사',gyro:'몸을 돌리며 사방으로 두 번 사격',quick:'4초 동안 공격 속도 +50% · 치명타 +20%',
 silkspin:'비단을 휘감아 돌며 주변을 다섯 번 베기',petal:'꽃잎 바람 세 갈래를 날려 관통',veil:'주변 적을 비단으로 묶어 1.9초 동안 못 움직이게',
 hquake:'뛰어올라 해머로 땅을 내려찍기',hspin:'해머를 돌리며 주변을 세 번 강타',hline:'앞으로 이어지는 지진파 네 번',
 pounce:'덮쳐 들어가 끝에 회전 할퀴기',rend:'앞으로 나아가며 여섯 번 할퀴기',frenzy:'5초 동안 공격 속도 +40% · 흡수 6%'});
Object.assign(HOLDD,{rapier:'모았다가 빛처럼 꿰뚫는 돌진 찌르기',glaive:'글레이브를 땅에 짚고 모았다가 1.4초 회전 베기',bow:'오래 당길수록 강해지는 관통 화살',pistol:'누르는 동안 두 자루로 연사 · 느리게 이동',
 silk:'먼 적을 비단으로 감아 끌어와 내리꽂기',hammer:'해머를 치켜들고 모았다가 내려찍기 · 모은 만큼 크게',claw:'모았다가 질풍처럼 돌진하며 할퀴기'});
// ===== 34차: 영혼술사(원거리) — 도깨비불 영혼 오브 3개가 몸 둘레를 돌다 날아가 맞히고 돌아옴 · 해골 전사 2기 상시 소환 · 퍼스널 컬러 보라 =====
CHAR.push({id:'soul',n:'영혼술사',w:'soul',rt:'원거리',hp:90,def:1,dps:.78,spd:4.5,sk:['swarm','skel','grasp'],st:[3,2,2,3,4],
 pal:{cloth:'#4a2f86',clothD:'#2a1848',clothL:'#7458c0',steel:'#a89bc4',steelL:'#d8ccf0',steelD:'#6a5a90',steelH:'#f4eeff',steelK:'#2a1848',glove:'#2a1848',pants:'#2a1848',scarf:'#b08cff'},
 hair:{m:Object.assign({},HC.sv,EYE.vi),f:Object.assign({hair:'#c8b8f0',hairL:'#f0eaff',hairD:'#8a76c4',hairO:'#4a3a78'},EYE.vi)}});
WEP.soul={n:'영혼 오브',kind:'soul',len:.52,aim:7,snd:['orb','orb'],hold:{kind:'soul',ch:.8,min:.3,st:3,db:'fear',n:'영혼 일제 사격'},combo:[
 {wind:.08,act:.05,rec:.2,dmg:1,shot:{look:'wisp',spd:13,life:1.3,kb:2,ret:.42,r:.24,pierce:99}},
 {wind:.08,act:.05,rec:.2,dmg:1,shot:{look:'wisp',spd:13,life:1.3,kb:2,ret:.42,r:.24,pierce:99}},
 {wind:.14,act:.05,rec:.32,dmg:.8,shot:{look:'wisp',spd:13,life:1.4,kb:3,ret:.46,r:.24,pierce:99,n_:3,spread:.32}}]};
Object.assign(SKD,{
 swarm:{n:'영혼 떼',lbl:'SWARM',kind:'shot',cd:5,look:'wisp',n_:6,spread:.95,spd:11,life:1.6,mul:.9,kb:3,ret:.7,r:.22,pierce:99,wind:.14,rec:.26,tier:'skill',db:'fear',icon:'soulsw'},
 skel:{n:'해골 전사',lbl:'RAISE',kind:'summon',cd:9,icon:'soulsk'},
 grasp:{n:'망자의 손',lbl:'GRASP',kind:'burst',cd:8,pts:[[1.9,1.45,.14],[3.3,1.45,.26],[4.7,1.45,.38]],mul:1.2,dur:.55,launch:0,stun:1.3,bind:1,ghand:1,db:'fear',icon:'soulgr'}});
DASH.soul={n:'영혼 걸음',lbl:'PHASE',kind:'blink',cd:7,icon:'smoke',d:'그림자 속으로 스며들어 앞쪽에 다시 나타남 · 그 자리 적 잠깐 멈춤'};
Object.assign(SKDD,{swarm:'영혼 여섯을 부채꼴로 풀어 적을 쫓아 물고 돌아옴 · 공포',skel:'해골 전사 둘을 불러 곁에 둠(쓰러지면 24초 뒤 다시 일어남) · 이미 있으면 가까운 적에게 뛰어들어 내려찍고 체력 40% 회복',
 grasp:'앞으로 이어서 망자의 손이 솟아 적을 붙잡음 · 기절 · 공포'});
HOLDD.soul='3단계로 모아 영혼을 한꺼번에 풀어놓음 · 끝까지 모으면 여섯 · 공포';
// ===== 33차: 클래스 해금(스테이지 진행·기록·히든 미션). 처음엔 검사만. 잠긴 클래스는 ?·설명 없음, 누르면 해금 방법만 =====
// 기록 qk.ach.v1: kill 처치 · elite 정예 처치 · boss 보스 처치 · lowB 체력 10% 아래로 보스 처치 · death 쓰러짐 · dummy 허수아비 공격 · hit 몬스터 공격 · spent 쓴 금화 · sec 숨은 방 · fai 요정이 주워 온 금화 · ult 필살기 · item 아이템 줍기
let ACH={};try{const v=JSON.parse(localStorage.getItem('qk.ach.v1')||'{}');if(v&&typeof v==='object')ACH=v;}catch(e){}
const av=k=>ACH[k]||0;let achDirty=0;
function achSave(){achDirty=0;try{localStorage.setItem('qk.ach.v1',JSON.stringify(ACH));}catch(e){}}
setInterval(()=>{if(achDirty)achSave();},3000);addEventListener('pagehide',()=>{if(achDirty)achSave();});
const stc=()=>{try{return STCLR;}catch(e){return 0;}},tst=()=>{try{return TEST;}catch(e){return false;}};
// 해금 조건: t 방법(문장) · v 지금 값 · n 목표 · h 히든 미션(진행 숫자 안 보임)
const UNLC={
 sword_m:{t:'처음부터 함께하는 클래스'},
 sword_f:{t:'스테이지 1 클리어',v:()=>stc()>=1?1:0,n:1},
 spear_m:{t:'몬스터 300마리 처치',v:()=>av('kill'),n:300},
 spear_f:{t:'정예 몬스터 30마리 처치',v:()=>av('elite'),n:30},
 xbow_m:{t:'숨겨진 방 5번 발견',v:()=>av('sec'),n:5},
 xbow_f:{t:'스테이지 2 클리어',v:()=>stc()>=2?1:0,n:1},
 gun_m:{t:'금화 1,000 사용 (상점·대장간)',v:()=>av('spent'),n:1000},
 gun_f:{t:'몬스터를 5,000번 공격',v:()=>av('hit'),n:5000},
 whip_m:{t:'10번 쓰러지기',v:()=>av('death'),n:10},
 whip_f:{h:1,t:'히든 미션 · 작은 빛과 가까워지기',v:()=>av('fai'),n:100},
 gsword_m:{t:'보스 5번 처치',v:()=>av('boss'),n:5},
 gsword_f:{t:'스테이지 3 클리어',v:()=>stc()>=3?1:0,n:1},
 knuck_m:{t:'허수아비를 1,000번 공격',v:()=>av('dummy'),n:1000},
 knuck_f:{h:1,t:'히든 미션 · 벼랑 끝에서 왕을 꺾어라',v:()=>av('lowB'),n:1}};
let UNL2=['sword_m'];try{const u=JSON.parse(localStorage.getItem('qk.unl.v2')||'[]');if(Array.isArray(u))UNL2=[...new Set(['sword_m',...u])];}catch(e){}
const isOpen=k=>tst()||UNL2.includes(k);
const clsKey=()=>SEL.c+'_'+SEL.g;
function achBump(k,n){if(!(n>0))return;ACH[k]=(ACH[k]||0)+n;achDirty=1;achCheck();}
function achCheck(){let nw=null;for(const k in UNLC){const u=UNLC[k];if(UNL2.includes(k)||!u.v)continue;if(u.v()>=u.n){UNL2.push(k);nw=k;try{localStorage.setItem('qk.unl.v2',JSON.stringify(UNL2));}catch(e){}achSave();try{clsToast(k);}catch(e){}}}return nw;}
function clsName(k){const[id,g]=k.split('_'),c=CHAR.find(q=>q.id===id);return c?(g==='f'&&c.f&&c.f.n?c.f.n:c.n):k;}
function clsToast(k){const[id,g]=k.split('_'),c=CHAR.find(q=>q.id===id);if(!c)return;const el=$('itT');el.innerHTML='';const cv=document.createElement('canvas');cv.width=cv.height=20;cv.className='ic';wIcon(cv,kw(c,g),-.6);el.appendChild(cv);
 const s=document.createElement('div');s.innerHTML=`<i>NEW CLASS</i><b>${clsName(k)}</b><span>모닥불에서 고를 수 있어요</span>`;el.appendChild(s);el.hidden=false;el.classList.remove('on');void el.offsetWidth;el.classList.add('on');clearTimeout(itemToast.t);itemToast.t=setTimeout(()=>{el.hidden=true;},3200);
 sfx('uiUpg');if(G&&G.state==='play'&&P&&G.map){G.flash=Math.max(G.flash,.2);for(let i=0;i<16;i++)addP({kind:'tw',x:P.x+rnd(-.4,.4),y:P.y,z:rnd(6,50),vx:0,vy:0,vz:rnd(30,70),g:0,dur:.6,s:2.4,c:'255,214,120'});try{sq(1.4,()=>bark('fairy','새로운 힘이 깨어났어요! 모닥불에서 봐요.',3,1));}catch(e){}}}
if(!isOpen(SEL.c+'_'+SEL.g)){SEL.c='sword';SEL.g='m';}
let CH=null;function resolveCH(){const b=CHAR.find(c=>c.id===SEL.c)||CHAR[0];CH=(SEL.g==='f'&&b.f)?Object.assign({},b,b.f):b;}resolveCH();
const SKK=['K','U','I'];let SKL=[];
function buildSkl(){SKL=CH.sk.map((id,i)=>Object.assign({id,key:SKK[i]},SKD[id],{cd:()=>SKD[id].cd*(S?S.cdMul:1)},GE?{col:GE.fx}:{}));}
buildSkl();
function comboDps(w){let d=0,t=0;for(const c of WEP[w].combo){d+=c.dmg*((c.shot&&c.shot.n_)||1);t+=c.wind+c.act+c.rec;}return d/t;}
// 강화(층 클리어 3택1). 15차: 증가폭 약 절반으로 낮춤
const UPG=[
 {id:'atk',n:'날카로운 무기',d:'공격력 +12%',f:()=>S.atk*=1.12},
 {id:'aspd',n:'가벼운 손목',d:'공격 속도 +9%',f:()=>S.aspd*=1.09},
 {id:'hp',n:'질긴 몸',d:'최대 체력 +14 · 체력 20 회복',f:()=>{S.maxhp+=14;P.hp=Math.min(S.maxhp,P.hp+20);}},
 {id:'dash',n:'바람 걸음',d:'대시 쿨타임 -15%',f:()=>S.dashCd*=.85},
 {id:'skill',n:'스킬 숙련',d:'스킬 쿨타임 -10% · 스킬 범위 +8%',f:()=>{S.cdMul*=.9;S.areaMul*=1.08;}},
 {id:'crit',n:'급소 노리기',d:'치명타 확률 +6%',f:()=>S.crit+=.06},
 {id:'ls',n:'피의 맹세',d:'준 피해의 2% 회복',f:()=>S.ls+=.02},
 {id:'spd',n:'민첩',d:'이동 속도 +6%',f:()=>S.spd*=1.06},
 {id:'wave',n:'충격파',d:'3타째에 앞으로 충격파 발사',once:1,ok:()=>!RANGED(CH.w),f:()=>S.wave=true},
 {id:'dashHit',n:'질풍 돌파',d:'대시 경로의 적에게 공격력 60% 피해',once:1,f:()=>S.dashHit=true},
 {id:'quake',n:'여진',d:'도약 스킬 착지 0.4초 뒤 한 번 더 충격파',once:1,ok:()=>SKL.some(s=>s.kind==='leap'),f:()=>S.quake=true},
];

// ================= 아이템(15차) =================
// 숨겨진 곳(금 간 벽 너머 보물·소굴 상자, 반짝이는 결정)에서 얻음. 최대 3개, 가득 차면 버릴 것 고르기. 런이 끝나면 사라짐
// 100개 중 처음엔 10개만 나옴. '아이템 정보'(두루마리: 보스·제단·상자·가끔 방 정리)를 주우면 잠긴 아이템 하나가 다음부터 나올 수 있게 됨
// 저장 localStorage qk.items.v1 = {u:[해금 id], s:[주워 본 id(도감 등록)]}. 도감 = 캠프 왼쪽 단상
// 아이콘: 8×8 도트 모양(ISH) × 색(IPC) → 외곽선 자동, 10×10
const ISH={
 ring:['...bw...','..aaba..','...ac...','.mm..mm.','m......m','m......m','.n....n.','..nnnn..'],
 amulet:['.n....n.','..n..n..','...nn...','..mmmm..','.mabbam.','.maaacm.','..mccm..','...nn...'],
 potion:['...kk...','..tsst..','...ss...','..abba..','.abwaac.','.aaaaac.','.caaacc.','..cccc..'],
 dagger:['.......s','......sw','.....sw.','....sw..','.n.sw...','..nm....','.kan....','k.......'],
 shield:['.ssssss.','sabbaaas','saabaaas','saaaaacs','.saaacs.','.saacs..','..sacs..','...ss...'],
 boot:['..kkk...','..kak...','..kak...','..kaa...','..kaaa..','..kaaaak','.kkaaaac','.kkkkkkk'],
 feather:['......wb','.....bba','....bbac','...baac.','..baac..','.baac...','.nac....','n.......'],
 gem:['........','..bbbb..','.bwbbaa.','baaaaaac','.aaaaac.','..aaac..','...ac...','........'],
 skull:['..wwww..','.wwwwww.','wwwwwwws','wa.ww.as','wwwwwwws','.wsw.ws.','..wsws..','........'],
 book:['.aaaaaa.','.abbbbam','.abaaaam','.aaaaaam','.aaamaam','.aaaaaam','.cccccc.','.wwwwww.'],
 crown:['........','m..m..m.','mm.mm.mm','mmmmmmmm','mamamamm','mmmmmmmm','nnnnnnnn','........'],
 orb:['..bbaa..','.bwbaaa.','baaaaaac','baaaaaac','aaaaaacc','.aaaacc.','..ccc...','.nnnnn..'],
 fang:['.aaa....','.wwww...','..wwww..','...wwws.','....wws.','....wws.','....ws..','.....s..'],
 leaf:['.....bbb','...bbaab','..baaaab','.baaaaa.','.baaac..','.aacc...','.kc.....','k.......'],
 flame:['...b....','...bb...','..bab...','..baab.b','.baaaabb','.baawaab','.bawwwab','..bbbbb.'],
 star:['...bb...','...ab...','bbbaabbb','.baaaab.','..aaaa..','.aac.aa.','.ac...a.','........'],
 moon:['...bbb..','..baa...','.baa....','.baa....','.baa....','.baaa...','..baaacc','...cccc.'],
 key:['.aaa....','ab.ba...','ab.ba...','.aaa....','..mn....','..mnmm..','..mn....','..mnmm..'],
 bell:['...mm...','..mbbm..','..maam..','.maaaam.','.maaaam.','mmmmmmmm','...nn...','........'],
 mask:['.aaaaaa.','abbbbbba','ab.bb.ba','abbbbbba','.abbbba.','..abba..','...aa...','........'],
 scroll:['.kwwwwk.','.kwccwk.','..wwwww.','..wcccw.','..wwwww.','..wccw..','.kwwwwk.','........']};
const IPC={ru:{a:'#e0475f',b:'#ff9aa8',c:'#9a2a3c'},sa:{a:'#3f7fd8',b:'#8fd0ff',c:'#2a3a7a'},em:{a:'#3fae5a',b:'#a6ffb8',c:'#1d5030'},am:{a:'#8a64d8',b:'#d4c0ff',c:'#46307e'},go:{a:'#e8bb55',b:'#fff0b0',c:'#9a6f22'},
 pa:{a:'#dcbc8c',b:'#f2e7d6',c:'#a8774e'}};
const IFIX={m:'#e8bb55',n:'#9a6f22',s:'#b9c4de',t:'#5d6590',k:'#7a5636',w:'#fbf5ea'};
function mkIcon(sh,pc,dim){const c=document.createElement('canvas');c.width=c.height=10;const g=c.getContext('2d'),M=ISH[sh],P_=IPC[pc]||IPC.go,on=new Uint8Array(100);
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){const ch=M[y][x];if(ch==='.')continue;on[(y+1)*10+x+1]=1;g.fillStyle=dim?'#4a4462':(P_[ch]||IFIX[ch]||'#ffffff');g.fillRect(x+1,y+1,1,1);}
 g.fillStyle=dim?'#1d1b2e':'#2a1a24';for(let y=0;y<10;y++)for(let x=0;x<10;x++){if(on[y*10+x])continue;let n=0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b;if(X>=0&&Y>=0&&X<10&&Y<10&&on[Y*10+X])n=1;}if(n)g.fillRect(x,y,1,1);}
 return c;}
// 효과 키: 앞 10개는 능력치(S에 더했다 뺐다), 나머지는 순간 효과(IA 합계)
const IST=['atk','aspd','hp','def','crit','ls','spd','dash','cd','area'];
const IDS={atk:'공격력 +#%',aspd:'공격 속도 +#%',hp:'최대 체력 +@',def:'받는 피해 -#%',crit:'치명타 확률 +#%',critX:'치명타 피해 +#%',ls:'준 피해의 #% 회복',spd:'이동 속도 +#%',dash:'대시 쿨타임 -#%',cd:'스킬 쿨타임 -#%',area:'스킬 범위 +#%',
 boss:'보스에게 피해 +#%',elite:'정예에게 피해 +#%',full:'체력이 가득할 때 피해 +#%',low:'체력 35% 이하일 때 피해 +#%',first:'다치지 않은 적에게 피해 +#%',air:'공중의 적에게 피해 +#%',atkD:'일반 공격 피해 +#%',skD:'스킬 피해 +#%',
 burn:'#% 확률로 불태움',poison:'#% 확률로 중독',frost:'#% 확률로 둔화',stun:'#% 확률로 기절',chain:'#% 확률로 번개 연쇄',exec:'체력 #% 이하 적 즉시 처치(보스 제외)',
 killHeal:'처치마다 체력 @ 회복',killBoom:'처치한 적 폭발(공격력 #%)',killAspd:'처치 후 3초 공격 속도 +#%',killGold:'처치 시 #% 확률로 골드',clearHeal:'방 정리 시 체력 #% 회복',shield:'방마다 보호막 @',
 evade:'#% 확률로 피해 회피',thorns:'맞으면 주변에 공격력 #% 반사',inv:'맞은 뒤 무적 시간 +#%',revive:'쓰러지면 한 번 체력 #%로 부활 · 사용하면 사라짐',goldX:'골드 +#%',heartX:'하트 회복량 +#%',regen:'초당 체력 @ 회복',
 dashHit:'대시 경로의 적에게 피해',wave:'강타에 충격파(근접)',
 mvFire:'달리면 불길 자국(밟은 적에게 공격력 #% 피해)',mvZap:'달리는 동안 1초마다 가까운 적에게 번개(공격력 #%)',mvRush:'6칸 달릴 때마다 다음 일반 공격 피해 +#%',mvGuard:'달리는 동안 받는 피해 -#%',mvHeal:'10칸 달릴 때마다 체력 @ 회복',
 dashBlast:'대시가 끝나면 충격파(공격력 #%)',dashMine:'대시 출발점에 폭발 덫(공격력 #%)',dashCrit:'대시 후 2초 동안 치명타 확률 +#%',
 atkNth:'일반 공격 4번마다 검기 발사(공격력 #%)',atkOrb:'일반 공격이 맞으면 #% 확률로 추적 구슬',heavyBoom:'강타가 맞은 자리 폭발(공격력 #%)',atkCrit3:'일반 공격 3번째 적중마다 치명타',atkStack:'일반 공격 적중마다 공격 속도 +#%(최대 5번)',
 chgDmg:'꾹 기술 피해 +#%',chgFast:'꾹 충전 시간 -#%',chgNova:'꾹 기술 발동 때 주변 폭발(공격력 #%)',chgBlades:'꾹 기술 발동 때 사방으로 칼날 8개(공격력 #%)',chgBolt:'꾹 기술 발동 때 가까운 적 3에게 낙뢰(공격력 #%)',
 chgGuard:'충전하는 동안 받는 피해 -#%',chgEcho:'꾹 기술 0.4초 뒤 앞쪽에 메아리 폭발(공격력 #%)',chgHeal:'꾹 기술 발동 때 체력 @ 회복',
 skRefund:'스킬이 적을 맞히면 다른 스킬 쿨타임 -@초',skAfter:'스킬을 쓰면 3초 동안 일반 공격 피해 +#%',skBoom:'스킬을 쓰면 발밑 폭발(공격력 #%)',skShield:'스킬을 쓰면 보호막 @',
 skLeap:'도약 스킬 범위 +#% · 착지 여진',skShot:'발사 스킬 투사체 +@개',skRush:'돌진 스킬 끝에 폭발(공격력 #%)',skSweep:'휘두르기 스킬 끝에 검기(공격력 #%)',skBuffT:'강화·함성 스킬 지속 +#%',skBurst:'폭발·덫·볼트 비·메치기 스킬 피해 +#%'};
function itemDesc(fx){return Object.entries(fx).map(([k,v])=>{let t=IDS[k]||k;if(k==='def'&&v<0)t='받는 피해 +#%';if(k==='atk'&&v<0)t='공격력 -#%';if(k==='spd'&&v<0)t='이동 속도 -#%';if(k==='hp'&&v<0)t='최대 체력 -@';
 return t.replace('#',Math.round(Math.abs(v)*1000)/10).replace('@',Math.abs(Math.round(v*10)/10));}).join(' · ');}
// [이름, 모양, 색, 희귀도(1 흔함·2 드묾·3 전설), 효과]. 앞 10개 = 처음부터 나옴
// 16차 재설계: 능력치만 올리는 것은 줄이고, 이동할 때·일반 공격할 때·꾹 기술 쓸 때·스킬 쓸 때·대시할 때 발동하는 효과 위주로
const ITS=[
 ['붉은 반지','ring','ru',1,{atk:.08}],['가벼운 장화','boot','sa',1,{spd:.05,mvRush:.3}],['치유의 물약','potion','ru',1,{hp:15}],['날쌘 깃털','feather','sa',1,{aspd:.07}],['푸른 결정','gem','sa',1,{atkNth:1.2}],
 ['나무 방패','shield','pa',1,{def:.06}],['피의 송곳니','fang','ru',1,{ls:.015}],['행운의 주머니','bell','go',1,{goldX:.3}],['모닥불 불씨','flame','ru',1,{mvFire:.25}],['낡은 마법서','book','am',1,{chgDmg:.2}],
 // 반지
 ['푸른 반지','ring','sa',1,{atkStack:.04}],['초록 반지','ring','em',1,{mvHeal:2}],['보랏빛 반지','ring','am',2,{crit:.05,atkCrit3:1}],['황금 반지','ring','go',2,{goldX:.4,killGold:.1}],
 // 목걸이
 ['전사의 목걸이','amulet','ru',2,{atk:.12,def:-.06}],['물결 목걸이','amulet','sa',1,{skRefund:.4}],['숲의 목걸이','amulet','em',1,{clearHeal:.08}],['별빛 목걸이','amulet','am',2,{skD:.18}],['태양 목걸이','amulet','go',3,{chgNova:1.6,chgDmg:.15}],
 // 물약
 ['푸른 물약','potion','sa',1,{chgFast:.2}],['초록 물약','potion','em',1,{regen:.5}],['보라 물약','potion','am',2,{evade:.08}],['황금 물약','potion','go',2,{heartX:.6,chgHeal:4}],
 // 단검
 ['붉은 단검','dagger','ru',1,{atkD:.12}],['얼음 단검','dagger','sa',2,{frost:.18}],['독 묻은 단검','dagger','em',1,{poison:.16}],['그림자 단검','dagger','am',2,{first:.35}],['처형인의 단검','dagger','go',3,{exec:.12}],
 // 방패
 ['붉은 방패','shield','ru',2,{thorns:.6,def:.05}],['푸른 방패','shield','sa',1,{skShield:6}],['수호의 방패','shield','am',2,{chgGuard:.5,def:.04}],['황금 방패','shield','go',3,{shield:20,mvGuard:.15}],
 // 장화
 ['질풍 장화','boot','ru',2,{dash:.15,dashHit:1}],['숲길 장화','boot','em',1,{mvHeal:3,spd:.04}],['그림자 장화','boot','am',2,{dashCrit:.4}],['황금 장화','boot','go',2,{dashBlast:1.4}],
 // 깃털
 ['불새 깃털','feather','ru',2,{mvFire:.35,spd:.04}],['초록 깃털','feather','em',1,{dash:.12}],['밤 깃털','feather','am',2,{air:.3,dashMine:1.6}],['부활의 깃털','feather','go',3,{revive:.4}],
 // 보석
 ['루비','gem','ru',1,{heavyBoom:.9}],['에메랄드','gem','em',1,{hp:20}],['자수정','gem','am',2,{critX:.3}],['황옥','gem','go',2,{chgBolt:1.5}],
 // 해골
 ['붉은 해골','skull','ru',2,{killBoom:.5}],['푸른 해골','skull','sa',2,{killAspd:.25}],['초록 해골','skull','em',1,{killHeal:2}],['보랏빛 해골','skull','am',3,{low:.4,ls:.02}],['황금 해골','skull','go',2,{killGold:.25,killHeal:1}],
 // 책
 ['불꽃의 책','book','ru',2,{skBoom:1.3}],['물의 책','book','sa',1,{cd:.1}],['숲의 책','book','em',1,{area:.12}],['황금의 책','book','go',3,{cd:.12,skD:.12,skRefund:.3}],
 // 왕관
 ['붉은 왕관','crown','ru',3,{atk:.16,def:-.1}],['푸른 왕관','crown','sa',2,{full:.25}],['초록 왕관','crown','em',2,{hp:25,clearHeal:.05}],['보랏빛 왕관','crown','am',3,{boss:.3}],['황금 왕관','crown','go',3,{chgBlades:1,chgFast:.15}],
 // 구슬
 ['불의 구슬','orb','ru',2,{burn:.2}],['번개 구슬','orb','sa',2,{chain:.18}],['독의 구슬','orb','em',2,{poison:.22}],['허공의 구슬','orb','am',2,{atkOrb:.18}],['빛의 구슬','orb','go',3,{mvZap:1.2}],
 // 송곳니
 ['늑대 송곳니','fang','sa',1,{atkStack:.05,spd:.03}],['뱀 송곳니','fang','em',2,{poison:.12,ls:.01}],['그림자 송곳니','fang','am',2,{skAfter:.35}],['황금 송곳니','fang','go',3,{ls:.02,critX:.2}],
 // 잎
 ['붉은 잎','leaf','ru',1,{atk:.05,regen:.3}],['물방울 잎','leaf','sa',1,{heartX:.4}],['새싹','leaf','em',1,{mvHeal:2,hp:6}],['보랏빛 잎','leaf','am',2,{evade:.05,clearHeal:.05}],['황금 잎','leaf','go',2,{chgHeal:6}],
 // 불꽃
 ['푸른 불꽃','flame','sa',2,{frost:.12,chgEcho:1.2}],['초록 불꽃','flame','em',2,{poison:.14,burn:.08}],['보랏빛 불꽃','flame','am',3,{heavyBoom:1.2,burn:.1}],['황금 불꽃','flame','go',3,{burn:.15,killBoom:.35}],
 // 별(스킬 종류별 강화: 그 종류 스킬이 있는 캐릭터만)
 ['붉은 별','star','ru',2,{skLeap:.25}],['푸른 별','star','sa',2,{skShot:2}],['초록 별','star','em',1,{skRush:1.5}],['보랏빛 별','star','am',2,{skSweep:1.3}],['황금 별','star','go',3,{crit:.1,critX:.25}],
 // 달
 ['붉은 달','moon','ru',2,{low:.35}],['푸른 달','moon','sa',2,{skBuffT:.5}],['초승달','moon','em',1,{skBurst:.3}],['보랏빛 달','moon','am',3,{evade:.08,inv:.4}],['황금 달','moon','go',2,{full:.2,hp:10}],
 // 열쇠
 ['붉은 열쇠','key','ru',1,{goldX:.25,atk:.04}],['푸른 열쇠','key','sa',1,{chgEcho:.9}],['초록 열쇠','key','em',2,{mvGuard:.2}],['보랏빛 열쇠','key','am',2,{first:.25,crit:.04}],['황금 열쇠','key','go',3,{goldX:.6,killGold:.2}],
 // 종
 ['붉은 종','bell','ru',2,{stun:.08,atkD:.06}],['푸른 종','bell','sa',2,{elite:.35}],['초록 종','bell','em',1,{shield:10,mvZap:.6}],['보랏빛 종','bell','am',2,{wave:1,area:.06}],
 // 가면
 ['붉은 가면','mask','ru',3,{atk:.2,hp:-15}],['푸른 가면','mask','sa',2,{thorns:1,def:.04}],['초록 가면','mask','em',2,{regen:.8,spd:-.05}],['보랏빛 가면','mask','am',3,{boss:.2,elite:.25}],['황금 가면','mask','go',3,{exec:.08,first:.2,dashBlast:1}]];
// 캐릭터 전용 아이템(16차): 그 캐릭터일 때만 나옴. seq 순서대로 이어 쓰면(각 단계 사이 win초 안) 발동
// seq 토큰 = 스킬 id · 'hold'(꾹 기술) · 'perfect'(퍼펙트 반격) · 'dash'. kind: amp 마지막 기술 피해 +v · extra 추가 공격(fx) · hidden 히든 스킬(fx, 이름 hn)
const XIT=[
 ['맹세의 칼집','sword','dagger','go',2,{seq:['oath','cross'],win:3,kind:'amp',v:.7}],
 ['반격의 문장','sword','shield','ru',2,{seq:['perfect','cross'],win:2.2,kind:'extra',fx:'xCross',xd:'X자 검기 4갈래'}],
 ['별의 검','sword','star','go',3,{seq:['cross','parry','hold'],win:2.6,kind:'hidden',fx:'hStar',hn:'성검 낙하',xd:'빛의 검 7자루가 주변 적에게 떨어짐'}],
 ['연환의 창술서','spear','book','sa',2,{seq:['skewer','thrusts'],win:2.5,kind:'amp',v:.6}],
 ['회오리 창날','spear','feather','sa',2,{seq:['thrusts','repel'],win:2.5,kind:'extra',fx:'xWhirl',xd:'창날 회오리 3번'}],
 ['용의 비늘','spear','gem','ru',3,{seq:['repel','skewer','hold'],win:2.6,kind:'hidden',fx:'hDragon',hn:'용아창',xd:'거대한 창이 꿰뚫으며 길을 따라 폭발'}],
 ['사냥꾼의 미끼','xbow','leaf','em',2,{seq:['trap','scatter'],win:3,kind:'amp',v:.6}],
 ['갈라지는 화살깃','xbow','feather','em',2,{seq:['scatter','rain'],win:2.5,kind:'extra',fx:'xRain',xd:'다른 적에게 볼트 비 한 번 더'}],
 ['천공의 활시위','xbow','moon','go',3,{seq:['trap','rain','hold'],win:3,kind:'hidden',fx:'hSky',hn:'천공의 화살',xd:'하늘에서 거대한 빛의 화살'}],
 ['사수의 조준경','gun','orb','ru',2,{seq:['deadeye','snipe'],win:4,kind:'amp',v:.8}],
 ['집속 탄약','gun','bell','go',2,{seq:['snipe','nade'],win:2.5,kind:'extra',fx:'xCluster',xd:'작은 폭탄 4개 추가'}],
 ['무법자의 별','gun','star','ru',3,{seq:['deadeye','nade','snipe'],win:3,kind:'hidden',fx:'hNoon',hn:'하이 눈',xd:'보이는 적 모두에게 한 발씩'}],
 ['가시 손잡이','whip','key','am',2,{seq:['pull','lash'],win:2.5,kind:'amp',v:.6}],
 ['묶음 사슬','whip','ring','am',2,{seq:['bind','hold'],win:2.5,kind:'extra',fx:'xChain',xd:'묶인 적 모두 내려치기'}],
 ['장미 가시','whip','flame','ru',3,{seq:['lash','pull','bind'],win:2.6,kind:'hidden',fx:'hRose',hn:'가시 장미',xd:'2초 동안 주변에 가시 소용돌이'}],
 ['전장의 북','gsword','bell','ru',2,{seq:['warcry','cleave'],win:3,kind:'amp',v:.7}],
 ['갈라진 바람','gsword','feather','pa',2,{seq:['cleave','gale'],win:2.5,kind:'extra',fx:'xGale',xd:'검풍 2갈래 추가'}],
 ['패왕의 문장','gsword','crown','ru',3,{seq:['gale','cleave','hold'],win:3,kind:'hidden',fx:'hKing',hn:'패왕참',xd:'앞으로 거대한 충격이 줄지어 터짐'}],
 ['수련의 붕대','knuck','ring','go',2,{seq:['flurry','upper'],win:2.5,kind:'amp',v:.7}],
 ['대지의 각반','knuck','boot','go',2,{seq:['upper','suplex'],win:2.5,kind:'extra',fx:'xQuake',xd:'메치기 뒤 지진 고리 2번'}],
 ['백열의 주먹','knuck','gem','go',3,{seq:['flurry','upper','suplex'],win:2.6,kind:'hidden',fx:'hFist',hn:'백열권',xd:'주변 적에게 빛 주먹 12연타 + 마무리 폭발'}]];
const XTOK={hold:'꾹 기술',perfect:'퍼펙트 반격',dash:'대시'};
function xSeq(ch,x){const b=CHAR.find(q=>q.id===ch);if(SEL.g!=='f'||!b||!b.f)return x.seq;return x.seq.map(k=>{const i=b.sk.indexOf(k);return i>=0?b.f.sk[i]:k==='perfect'?'dash':k;});}
function xDesc(ch,x){const c=CHAR.find(q=>q.id===ch),nm=k=>k==='hold'?WEP[kw(c)].hold.n:XTOK[k]||(SKD[k]&&SKD[k].n)||k,chain=xSeq(ch,x).map(nm).join(' → ')+`(${x.win}초 안)`;
 return x.kind==='amp'?`${chain}: ${nm(x.seq[x.seq.length-1])} 피해 +${Math.round(x.v*100)}%`:x.kind==='extra'?`${chain}: ${x.xd}`:`${chain}: 히든 스킬 「${x.hn}」 · ${x.xd}`;}
const ITEM=ITS.map((a,i)=>({id:'i'+String(i+1).padStart(3,'0'),n:a[0],sh:a[1],pc:a[2],r:a[3],fx:a[4],d:itemDesc(a[4])}))
 .concat(XIT.map((a,i)=>({id:'x'+String(i+1).padStart(2,'0'),n:a[0],ch:a[1],sh:a[2],pc:a[3],r:a[4],fx:{},x:a[5],d:xDesc(a[1],a[5])})));
const ITEMI={};ITEM.forEach(it=>{if(it.x)Object.defineProperty(it,'d',{get(){return xDesc(it.ch,it.x);},configurable:true});ITEMI[it.id]=it;it.ic=mkIcon(it.sh,it.pc);it.icD=mkIcon(it.sh,it.pc,1);});
const ICN_SCROLL=mkIcon('scroll','pa');
let IU=ITEM.slice(0,10).map(i=>i.id).concat(['x01','x04','x07','x10','x13','x16','x19']),ISN=[];try{const v=JSON.parse(localStorage.getItem('qk.items.v1')||'{}');if(Array.isArray(v.u))IU=[...new Set([...IU,...v.u.filter(id=>ITEMI[id])])];if(Array.isArray(v.s))ISN=v.s.filter(id=>ITEMI[id]);}catch(e){}
function itemSave(){try{localStorage.setItem('qk.items.v1',JSON.stringify({u:IU,s:ISN}));}catch(e){}}
let IA={};
function itemAgg(){IA={};for(const id of (S&&S.items)||[]){const it=ITEMI[id];for(const k in it.fx)if(!IST.includes(k))IA[k]=(IA[k]||0)+it.fx[k];}}
function itemApply(it,sg){const f=it.fx;for(const k of IST){const v=f[k];if(!v)continue;
 if(k==='atk')S.atk*=Math.pow(1+v,sg);else if(k==='aspd')S.aspd*=Math.pow(1+v,sg);else if(k==='spd')S.spd*=Math.pow(1+v,sg);else if(k==='area')S.areaMul*=Math.pow(1+v,sg);
 else if(k==='def')S.def*=Math.pow(1-v,sg);else if(k==='dash')S.dashCd*=Math.pow(1-v,sg);else if(k==='cd')S.cdMul*=Math.pow(1-v,sg);
 else if(k==='crit')S.crit+=v*sg;else if(k==='ls')S.ls+=v*sg;
 else if(k==='hp'){S.maxhp=Math.max(20,S.maxhp+v*sg);if(sg>0&&v>0)P.hp+=v;P.hp=Math.min(P.hp,S.maxhp);}}}
function itemAdd(id){S.items.push(id);itemApply(ITEMI[id],1);itemAgg();}
function itemDrop(id){const i=S.items.indexOf(id);if(i<0)return;S.items.splice(i,1);itemApply(ITEMI[id],-1);itemAgg();}
// 다음에 나올 아이템: 해금된 것 중(테스트 모드면 전부), 가지고 있는 것 빼고. 흔함 3 · 드묾 1.6 · 전설 .7
// 등장 조건(16차): 전용 아이템은 그 캐릭터만, 스킬 종류 강화는 그 종류 스킬이 있을 때만
const IREQ={skLeap:['leap'],skShot:['shot'],skRush:['rush'],skSweep:['sweep'],skBuffT:['buff','cry'],skBurst:['burst','trap','rain','grab']};
function itemOk(it){if(it.ch)return it.ch===CH.id;for(const k in it.fx){const q=IREQ[k];if(q&&!SKL.some(s=>q.includes(s.kind)))return false;if(k==='wave'&&RANGED(CH.w))return false;if(k==='chgFast'&&!WEP[CH.w].hold.ch)return false;}return true;}
function itemRoll(){const pool=(TEST?ITEM.map(i=>i.id):IU).filter(id=>!(S.items||[]).includes(id)&&itemOk(ITEMI[id]));if(!pool.length)return null;const w=pool.map(id=>[3,1.6,.7][ITEMI[id].r-1]);let r=Math.random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<pool.length;i++){r-=w[i];if(r<=0)return pool[i];}return pool[pool.length-1];}
function dropItem(x,y){const id=itemRoll();if(!id){dropLoot(x,y,40,false);return;}const a=rnd(0,TAU);LOOT.push({k:'item',id,x,y,z:14,vx:Math.cos(a)*.8,vy:Math.sin(a)*.8,vz:260,t:0,sp:rnd(0,6)});}
// ===== 30차: 정예 처치 보상 — 버프 결정(줍으면 40초, 같은 것 다시 주우면 시간 갱신 + 최대 3중첩) 또는 아이템 =====
const EBT=40,EBF={
 cd:{n:'쿨타임 감소',sh:'book',pc:'sa',v:.2,d:'스킬·대시 쿨타임 #% 빨리 참'},
 regen:{n:'체력 재생',sh:'leaf',pc:'em',v:.01,d:'초당 최대 체력 #% 회복'},
 aspd:{n:'신속',sh:'feather',pc:'go',v:.12,d:'공격 속도 +#%'},
 atk:{n:'투지',sh:'dagger',pc:'ru',v:.1,d:'공격력 +#%'},
 def:{n:'수호',sh:'shield',pc:'pa',v:.1,d:'받는 피해 -#%'},
 crit:{n:'예리함',sh:'star',pc:'am',v:.08,d:'치명타 확률 +#%'}};
for(const k in EBF)EBF[k].ic=mkIcon(EBF[k].sh,EBF[k].pc);
function ebv(k){const b=P&&P.eb&&P.eb[k];return b&&b.t>0?EBF[k].v*b.n:0;}
function ebDesc(k,n){return EBF[k].d.replace('#',Math.round(EBF[k].v*(n||1)*1000)/10);}
function eliteDrop(e){if(Math.random()<.3&&itemRoll()){dropItem(e.x,e.y);return;}const ks=Object.keys(EBF),k=ks[ri(0,ks.length-1)],a=rnd(0,TAU);
 LOOT.push({k:'ebf',b:k,x:e.x,y:e.y,z:14,vx:Math.cos(a)*.8,vy:Math.sin(a)*.8,vz:260,t:0,sp:rnd(0,6)});}
function ebGain(k){const eb=P.eb||(P.eb={}),o=eb[k],n=Math.min(3,o&&o.t>0?o.n+1:1);eb[k]={t:EBT,n};sfx('uiItem');
 itemToast({ic:EBF[k].ic,n:EBF[k].n+(n>1?' ×'+n:''),d:ebDesc(k,n)+' · '+EBT+'초'},'BUFF');
 for(let i=0;i<12;i++)addP({kind:'tw',x:P.x+rnd(-.3,.3),y:P.y,z:rnd(8,46),vx:0,vy:0,vz:46,g:0,dur:.5,s:2.4,c:'255,170,220'});}
function ebTick(dt){const eb=P.eb;if(!eb)return;for(const k in eb){eb[k].t-=dt;if(eb[k].t<=0)delete eb[k];}
 const rg=ebv('regen');if(rg&&P.st!=='dead')P.hp=Math.min(S.maxhp,P.hp+S.maxhp*rg*dt);}
// ===== 30차: 클래스 숙련도(무기 키트별, qk.mast.v1) — 준 피해·플레이 시간·스테이지 클리어로 경험치 → 레벨마다 기본 능력치 강화 =====
// 경험치: 피해(공격력 1회분 = 1) · 전투 중 5초 = 1 · 스테이지 보스 처치 = 120×스테이지. 무적(테스트)·연습 허수아비·미리보기는 안 셈
const MST_MAX=20,MSTB={atk:.01,hp:.01,def:.005,aspd:.005};
let MST={};try{const v=JSON.parse(localStorage.getItem('qk.mast.v1')||'{}');if(v&&typeof v==='object')MST=v;}catch(e){}
const mNeed=L=>200+120*L;
function mLv(w){const o=MST[w];return o?o.L|0:0;}
function mSave(){try{localStorage.setItem('qk.mast.v1',JSON.stringify(MST));}catch(e){}}
function mBonus(L){return{atk:MSTB.atk*L,hp:MSTB.hp*L,def:MSTB.def*L,aspd:MSTB.aspd*L};}
function mDesc(L){const b=mBonus(L),f=v=>Math.round(v*1000)/10;return `공격력 +${f(b.atk)}% · 체력 +${f(b.hp)}% · 받는 피해 -${f(b.def)}% · 공격 속도 +${f(b.aspd)}%`;}
function mOk(){return CH&&!TUT.on&&G.map&&!G.map.camp&&!G.map.prev&&G.state==='play'&&!GOD()&&!PRV.on;}
function mGain(x){if(!(x>0)||!mOk()||G.trial)return;const w=CH.w,o=MST[w]||(MST[w]={L:0,x:0});if(o.L>=MST_MAX)return;o.x+=x;let up=0;
 while(o.L<MST_MAX&&o.x>=mNeed(o.L)){o.x-=mNeed(o.L);o.L++;up=1;}if(o.L>=MST_MAX)o.x=0;
 if(up){mApplyUp(o.L);sfx('uiScroll');addTxt(P.x,P.y,66,'MASTERY '+o.L,'#ffc85a',1.3);for(let i=0;i<16;i++)addP({kind:'tw',x:P.x+rnd(-.35,.35),y:P.y,z:rnd(6,50),vx:0,vy:0,vz:rnd(30,70),g:0,dur:.6,s:2.4,c:'255,214,120'});}
 mGain.dirty=1;}
// 런 도중 레벨이 오르면 지금 능력치에 바로 한 단계만큼 더함
function mApplyUp(L){S.atk*=(1+MSTB.atk*L)/(1+MSTB.atk*(L-1));S.aspd*=(1+MSTB.aspd*L)/(1+MSTB.aspd*(L-1));S.def*=(1-MSTB.def*L)/(1-MSTB.def*(L-1));
 const add=Math.round(CH.hp*MSTB.hp);S.maxhp+=add;P.hp=Math.min(S.maxhp,P.hp+add);}
function mTick(dt){if(!mOk()||G.cleared)return;mTick.a=(mTick.a||0)+dt;if(mTick.a>=5){mTick.a-=5;mGain(1);}
 mTick.s=(mTick.s||0)+dt;if(mTick.s>=4&&mGain.dirty){mTick.s=0;mGain.dirty=0;mSave();}}
function dropScroll(x,y){const a=rnd(0,TAU);LOOT.push({k:'scroll',x,y,z:14,vx:Math.cos(a)*1.1,vy:Math.sin(a)*1.1,vz:230,t:0,sp:rnd(0,6)});}
// 아이템 정보(두루마리): 잠긴 아이템 하나를 풀어 다음 획득부터 나올 수 있게
function gainScroll(){const lock=ITEM.filter(i=>!IU.includes(i.id)&&(!i.ch||i.ch===CH.id));sfx('uiScroll');if(!lock.length){const v=Math.round(30*GMUL());G.gold=(G.gold||0)+v;G.goldE=(G.goldE||0)+v;addTxt(P.x,P.y,56,'+'+v+' G','#ffc85a',1);return;}
 const w=lock.map(i=>[3,1.8,1][i.r-1]);let r=Math.random()*w.reduce((a,b)=>a+b,0),it=lock[0];for(let i=0;i<lock.length;i++){r-=w[i];if(r<=0){it=lock[i];break;}}
 IU.push(it.id);itemSave();itemToast(it,'NEW INFO');}
function gainItem(id){const it=ITEMI[id];if(!ISN.includes(id)){ISN.push(id);itemSave();}
 if(S.items.length<3){itemAdd(id);sfx('uiItem');itemToast(it,'ITEM');for(let i=0;i<10;i++)addP({kind:'tw',x:P.x+rnd(-.3,.3),y:P.y,z:rnd(10,44),vx:0,vy:0,vz:40,g:0,dur:.45,s:2.2,c:'255,224,140'});return;}
 openSwap(id);}
function itemToast(it,tag){const el=$('itT');el.innerHTML='';el.appendChild(icEl(it));const s=document.createElement('div');s.innerHTML=`<i>${tag}</i><b>${it.n}</b><span>${tag==='ITEM'||tag==='BUFF'?it.d:'도감 등록 · 다음부터 등장'}</span>`;el.appendChild(s);
 el.hidden=false;el.classList.remove('on');void el.offsetWidth;el.classList.add('on');clearTimeout(itemToast.t);itemToast.t=setTimeout(()=>{el.hidden=true;},2600);}
function icEl(it,big){const c=document.createElement('canvas');c.width=c.height=10;c.getContext('2d').drawImage(it.ic,0,0);c.className=big?'ic big':'ic';return c;}
// 가득 찼을 때: 가진 3개 + 새 1개 중 버릴 것 하나
function openSwap(id){G.state='swap';touchAtk=mouseAtk=false;joy=null;roles.clear();sfx('uiOpen');const box=$('swCards');box.innerHTML='';
 for(const x of [...S.items,id]){const it=ITEMI[x],b=document.createElement('button');b.type='button';b.className='card icard';b.appendChild(icEl(it,1));const t=document.createElement('div');t.innerHTML=`<span class="t">${it.n}</span><span class="d">${it.d}</span>`;b.appendChild(t);
  if(x===id){const k=document.createElement('span');k.className='k';k.textContent='NEW';b.appendChild(k);}
  b.addEventListener('click',()=>{au();if(x!==id){itemDrop(x);itemAdd(id);itemToast(ITEMI[id],'ITEM');}sfx('uiDrop');$('swap').hidden=true;G.state='play';});box.appendChild(b);}
 $('swap').hidden=false;}
// 아이템 효과 — 적에게 주는 피해 배율 · 맞혔을 때 확률 효과 · 처치 · 피격
let IPROC=false;
function itemDmg(e,crit){let m=1+ebv('atk');if(!S||!S.items||!S.items.length)return m;const A=IA;
 if(A.boss&&e.type==='boss')m*=1+A.boss;if(A.elite&&e.elite)m*=1+A.elite;if(A.full&&P.hp>=S.maxhp-.5)m*=1+A.full;if(A.low&&P.hp<S.maxhp*.35)m*=1+A.low;
 if(A.first&&e.hp>=e.max-.1)m*=1+A.first;if(A.air&&e.z>8)m*=1+A.air;if(A.atkD&&HSRC==='atk')m*=1+A.atkD;if(A.skD&&HSRC==='skill')m*=1+A.skD;if(A.critX&&crit)m*=(1.8+A.critX)/1.8;
 if(A.chgDmg&&HSRC==='hold')m*=1+A.chgDmg;if(A.skAfter&&HSRC==='atk'&&P.skA>0)m*=1+A.skAfter;if(A.mvRush&&HSRC==='atk'&&P.mvRA)m*=1+A.mvRush;
 if(A.skBurst&&HSRC==='skill'&&P.sd&&IREQ.skBurst.includes(P.sd.kind))m*=1+A.skBurst;
 if(P.amp&&P.amp.t>0&&(HSRC==='skill'||HSRC==='hold'))m*=1+P.amp.v;return m;}
function itemHit(e,dmg){if(IPROC||!S.items.length||e.dead)return;const A=IA,hv=heavyE(e);IPROC=true;try{
 if(HSRC==='atk'){if(A.atkOrb&&Math.random()<A.atkOrb)B.push({type:'seek',x:P.x,y:P.y,z:24,vx:Math.cos(P.face)*3,vy:Math.sin(P.face)*3,r:.2,life:1.8,t:0,dmg:S.atk*.7,tg:e});
  if(A.atkStack){const k=P.stk||(P.stk={n:0,t:0});k.n=Math.min(5,k.t>0?k.n+1:1);k.t=2;}}
 if(A.skRefund&&HSRC==='skill'&&P.skTok&&P.skTokHit!==P.skTok){P.skTokHit=P.skTok;for(let i=0;i<P.cdk.length;i++)if(i!==P.sslot&&P.cdk[i]>0)P.cdk[i]=Math.max(0,P.cdk[i]-A.skRefund);}
 if(A.burn&&Math.random()<A.burn){e.burn=3;e.bd=S.atk*.3;}
 if(A.poison&&Math.random()<A.poison){e.poi=4;e.pn=Math.min(3,(e.pn||0)+1);e.pd=S.atk*.14;}
 if(A.frost&&Math.random()<A.frost){e.slow=2.2;}
 if(A.stun&&!hv&&Math.random()<A.stun){e.stun=Math.max(e.stun,.7);killTG(e);if(e.st==='wind'||e.st==='swing')e.st='chase';addTxt(e.x,e.y,50,'STUN','#ffe08a',.8);}
 if(A.chain&&Math.random()<A.chain){let o=null,bd=3.2;for(const q of E){if(q===e||q.dead||q.hide||q.st==='drop')continue;const d=Math.hypot(q.x-e.x,q.y-e.y);if(d<bd){bd=d;o=q;}}
  if(o){zapFx(e,o);hurtEnemy(o,dmg*.45,o.x-e.x,o.y-e.y,1,0,.2,false);sfx('bolt');}}
 if(A.exec&&e.type!=='boss'&&e.type!=='dummy'&&!e.prv&&e.hp>0&&e.hp<e.max*A.exec){e.hp=0;addTxt(e.x,e.y,56,'EXECUTE','#ff7a8a',.9);killEnemy(e);}
 }finally{IPROC=false;}}
function zapFx(a,b){const n=7;for(let i=0;i<=n;i++){const k=i/n;addP({kind:'tw',x:lerp(a.x,b.x,k)+rnd(-.12,.12),y:lerp(a.y,b.y,k)+rnd(-.12,.12),z:22+rnd(-6,6),vx:0,vy:0,vz:0,g:0,dur:.18,s:2.4,c:'170,220,255'});}}
function itemKill(e){if(!S||!S.items||!S.items.length||e.type==='dummy'||e.prv)return;const A=IA;
 if(A.killHeal&&P.st!=='dead'){P.hp=Math.min(S.maxhp,P.hp+A.killHeal);}
 if(A.killGold&&Math.random()<A.killGold)dropLoot(e.x,e.y,4,false);
 if(A.killAspd){const b=P.bf||(P.bf={}),o=b.aspd;b.aspd={t:3,v:Math.max(A.killAspd,o&&o.t>0?o.v:0)};}
 if(A.killBoom&&!IPROC){FX.push({k:'ring',x:e.x,y:e.y,R:1.6,t:0,dur:.3,c:'255,160,90'});sparks(e.x,e.y,20,12,'255,170,90');G.shake=Math.max(G.shake,4);IPROC=true;try{for(const q of E){if(q.dead||q===e||q.hide||q.st==='drop')continue;if(Math.hypot(q.x-e.x,q.y-e.y)<1.6+q.r)hurtEnemy(q,S.atk*A.killBoom,q.x-e.x,q.y-e.y,4,0,.25,false);}}finally{IPROC=false;}}}
// 지속 피해(불·독)·둔화 표시
function itemTick(dt){if(P.st!=='dead'&&IA.regen&&G.state==='play')P.hp=Math.min(S.maxhp,P.hp+IA.regen*dt);
 for(const e of E){if(e.dead)continue;if(e.slow>0){e.slow-=dt;if(Math.random()<dt*6)addP({kind:'tw',x:e.x+rnd(-.25,.25),y:e.y,z:e.z+rnd(6,30),vx:0,vy:0,vz:-10,g:0,dur:.4,s:2,c:'160,220,255'});}
  if(e.burn>0){e.burn-=dt;e.bT=(e.bT||0)+dt;if(Math.random()<dt*14)addP({kind:'tw',x:e.x+rnd(-.25,.25),y:e.y,z:e.z+rnd(8,34),vx:0,vy:0,vz:40,g:0,dur:.3,s:2.2,c:Math.random()<.5?'255,170,80':'255,110,70'});if(e.bT>=.5){e.bT-=.5;dotHit(e,e.bd*.5,'#ffa860');}}
  if(e.poi>0){e.poi-=dt;e.pT=(e.pT||0)+dt;if(Math.random()<dt*8)addP({kind:'tw',x:e.x+rnd(-.25,.25),y:e.y,z:e.z+rnd(6,28),vx:0,vy:0,vz:20,g:0,dur:.4,s:2,c:'140,230,120'});if(e.pT>=.5){e.pT-=.5;dotHit(e,e.pd*e.pn*.5,'#9ae68a');}}else e.pn=0;}}
function dotHit(e,d,col){if(e.dead||e.hide||(e.shd&&e.type==='boss'))return;if(e.type!=='dummy'&&!e.prv)mGain(Math.min(d,Math.max(0,e.hp))/Math.max(1,S.atk));e.hp-=d;e.lastHit=T;addTxt(e.x,e.y,(e.type==='boss'?70:42)+e.z,Math.round(d),col,.8);if(e.hp<=0){if(e.type==='dummy'||e.prv)e.hp=e.max;else killEnemy(e);}}
// 피격: 회피 · 보호막 · 반사 / 쓰러짐: 부활의 깃털
function itemHurt(dmg){const A=IA;if(A.evade&&Math.random()<A.evade){P.inv=.35;addTxt(P.x,P.y,52,'MISS','#c8f4ff',1);sfx('dash');return -1;}
 if(G.shield>0){const a=Math.min(G.shield,dmg);G.shield-=a;dmg-=a;sparks(P.x,P.y,24,8,'160,220,255');if(dmg<=0){P.inv=.4;addTxt(P.x,P.y,52,'SHIELD','#a6c4ff',.9);sfx('tink');return -1;}}
 if(A.thorns){IPROC=true;try{for(const e of E){if(e.dead||e.hide||e.st==='drop')continue;if(Math.hypot(e.x-P.x,e.y-P.y)<2.2+e.r)hurtEnemy(e,S.atk*A.thorns,e.x-P.x,e.y-P.y,3,0,.2,false);}}finally{IPROC=false;}}
 return dmg;}
function itemRevive(){const id=(S.items||[]).find(x=>ITEMI[x].fx.revive);if(!id)return false;const v=ITEMI[id].fx.revive;itemDrop(id);P.hp=Math.round(S.maxhp*v);P.inv=2;P.st='idle';P.t=0;
 G.flash=Math.max(G.flash,.4);G.ts=.4;G.tsT=.6;sfx('heal');addTxt(P.x,P.y,60,'REVIVE','#ffe08a',1.3);for(let i=0;i<24;i++)addP({kind:'tw',x:P.x+rnd(-.4,.4),y:P.y,z:rnd(6,50),vx:0,vy:0,vz:rnd(30,70),g:0,dur:.6,s:2.6,c:'255,230,150'});
 FX.push({k:'ring',x:P.x,y:P.y,R:2.4,t:0,dur:.5,c:'255,230,150'});return true;}
// ===== 16차 아이템 발동 효과 =====
// 작은 폭발(아이템·히든 스킬 공통): 피해 원 + 고리 + 불꽃. HSRC='item'(일반 공격·스킬 피해 강화와 따로)
function itemBoom(x,y,R,mul,col,big){col=col||'255,190,120';FX.push({k:'ring',x,y,R:R*1.05,t:0,dur:.3,c:col});FX.push({k:'ring',x,y,R:R*.55,t:0,dur:.2,c:'255,255,255'});sparks(x,y,10,big?16:9,col);dust(x,y,big?6:3,1.2);
 G.shake=Math.max(G.shake,big?9:4);if(big)G.hs=Math.max(G.hs,.05);sfx(big?'slam':'thud');const h0=HSRC;HSRC='item';let any=false,crit=false;
 try{for(const e of E){if(e.dead||e.hide||e.st==='drop')continue;const dx=e.x-x,dy=e.y-y;if(Math.hypot(dx,dy)>R+e.r)continue;any=true;const cr=rollC();crit=crit||cr;hurtEnemy(e,S.atk*mul*(cr?1.8:1),dx||.01,dy,big?6:3,big?160:0,.3,cr);hitSpark(e.x,e.y,e.z+16,cr,big?'skill':'heavy',e);}}finally{HSRC=h0;}
 propsInArea(x,y,R,q=>hitProp(q,1));if(any)sfx(crit?'crit':'hit');}
// 검기(아이템): 앞으로 관통하는 빛 띠
function itemBlade(a,mul,col){B.push({type:'shot',look:'wave',x:P.x+Math.cos(a)*.45,y:P.y+Math.sin(a)*.45,z:14,vx:Math.cos(a)*11,vy:Math.sin(a)*11,face:a,r:.5,life:.5,t:0,hit:new Set(),dmg:S.atk*mul,src:'item',pierce:99,kb:3,tier:'heavy',gold:col==='gold'?1:0});sfx('swing3');}
// 낙뢰: 위에서 내리꽂는 빛줄기 + 피해
function itemStrike(e,mul){for(let i=0;i<8;i++)addP({kind:'spark',x:e.x+rnd(-.08,.08),y:e.y,z:150-i*18,vx:0,vy:0,vz:-900,g:0,dur:.12,c:'200,230,255'});FX.push({k:'delay',t:0,dur:.1,f:()=>{if(e.dead)return;const h0=HSRC;HSRC='item';try{const cr=rollC();hurtEnemy(e,S.atk*mul*(cr?1.8:1),.01,.01,2,0,.4,cr);hitSpark(e.x,e.y,e.z+18,cr,'heavy',e);}finally{HSRC=h0;}FX.push({k:'ring',x:e.x,y:e.y,R:.8,t:0,dur:.22,c:'200,230,255'});sfx('bolt');}});}
// 이동할 때
function itemMove(dt,sp){const A=IA,d=sp*dt;
 if(A.mvFire){P.mvF=(P.mvF||0)+d;if(P.mvF>=.55){P.mvF=0;B.push({type:'fire',x:P.x-Math.cos(P.face)*.25,y:P.y-Math.sin(P.face)*.25,z:0,r:.42,life:1.8,t:0,tk:.1,mul:A.mvFire});}}
 if(A.mvZap){P.mvZ=(P.mvZ||0)+dt;if(P.mvZ>=1){const e=nearestEnemy(3.6,null,0);if(e){P.mvZ=0;zapFx(P,e);const h0=HSRC;HSRC='item';try{const cr=rollC();hurtEnemy(e,S.atk*A.mvZap*(cr?1.8:1),e.x-P.x,e.y-P.y,1.5,0,.25,cr);hitSpark(e.x,e.y,e.z+18,cr,'light',e);}finally{HSRC=h0;}sfx('bolt');}else P.mvZ=.85;}}
 if(A.mvRush&&!P.mvRB){P.mvR=(P.mvR||0)+d;if(P.mvR>=6){P.mvR=0;P.mvRB=1;FX.push({k:'ring',x:P.x,y:P.y,R:.9,t:0,dur:.25,c:'255,214,90'});sfx('tink');}}
 if(A.mvHeal){P.mvH=(P.mvH||0)+d;if(P.mvH>=10){P.mvH=0;P.hp=Math.min(S.maxhp,P.hp+A.mvHeal);addTxt(P.x,P.y,50,'+'+A.mvHeal,'#7dffa8',.9);}}}
// 꾹 기술 발동(떼는 순간 · 총잡이 난사는 시작할 때)
function itemHold(){xLog('hold');if(!S.items.length)return;const A=IA;
 if(A.chgNova)itemBoom(P.x,P.y,1.9,A.chgNova,'255,214,140',true);
 if(A.chgBlades)for(let i=0;i<8;i++){const a=P.face+i/8*TAU;B.push({type:'shot',look:'wave',x:P.x+Math.cos(a)*.4,y:P.y+Math.sin(a)*.4,z:14,vx:Math.cos(a)*9,vy:Math.sin(a)*9,face:a,r:.36,life:.42,t:0,hit:new Set(),dmg:S.atk*A.chgBlades,src:'item',pierce:99,kb:2,tier:'light'});}
 if(A.chgBolt){const L_=E.filter(e=>!e.dead&&!e.hide&&e.st!=='drop'&&Math.hypot(e.x-P.x,e.y-P.y)<5.5).sort((a,b)=>Math.hypot(a.x-P.x,a.y-P.y)-Math.hypot(b.x-P.x,b.y-P.y)).slice(0,3);L_.forEach((e,i)=>FX.push({k:'delay',t:0,dur:i*.08,f:()=>itemStrike(e,A.chgBolt)}));}
 if(A.chgEcho){const a=P.face;FX.push({k:'delay',t:0,dur:.4,f:()=>{let x=P.x,y=P.y;for(let r=.2;r<=1.9;r+=.1){const X=P.x+Math.cos(a)*r,Y=P.y+Math.sin(a)*r;if(solid(X,Y))break;x=X;y=Y;}itemBoom(x,y,1.35,A.chgEcho,'160,220,255');}});}
 if(A.chgHeal){P.hp=Math.min(S.maxhp,P.hp+A.chgHeal);addTxt(P.x,P.y,50,'+'+A.chgHeal,'#7dffa8',.9);}}
// 스킬을 쓸 때
function itemSkill(s){P.skTok=(P.skTok||0)+1;xLog(s.id);if(!S.items.length)return;const A=IA;
 if(A.skAfter)P.skA=3;if(A.skBoom)itemBoom(P.x,P.y,1.45,A.skBoom,'255,170,110');
 if(A.skShield){G.shield=Math.min((IA.shield||0)+A.skShield*3,(G.shield||0)+A.skShield);sparks(P.x,P.y,24,6,'160,220,255');}}
// 대시할 때
function itemDash(){xLog('dash');if(!S.items.length)return;const A=IA;if(A.dashCrit)P.dcT=2;
 if(A.dashMine)B.push({type:'mine',x:P.x,y:P.y,z:0,r:.5,life:6,t:0,arm:.3,mul:A.dashMine});}
// ===== 캐릭터 전용 아이템: 기술 연계 기록 → 순서가 맞으면 강화·추가 공격·히든 스킬 =====
function xLog(k){if(!P||!S)return;const L_=P.xl||(P.xl=[]);L_.push({k,t:T});if(L_.length>6)L_.shift();if(!S.items||!S.items.length)return;
 for(const id of S.items){const it=ITEMI[id];if(!it.x||it.ch!==CH.id)continue;const q=xSeq(it.ch,it.x),n=q.length;if(L_.length<n)continue;const tail=L_.slice(-n);let ok=true;
  for(let i=0;i<n;i++){if(tail[i].k!==q[i]){ok=false;break;}if(i>0&&tail[i].t-tail[i-1].t>it.x.win){ok=false;break;}}
  if(!ok)continue;P.xl=[];xFire(it);break;}}
function xFire(it){const x=it.x;G.xLast=(G.xLast||'')+it.n+';';
 if(x.kind==='amp'){P.amp={t:1.4,v:x.v};FX.push({k:'ring',x:P.x,y:P.y,R:1.2,t:0,dur:.3,c:'255,214,90'});sparks(P.x,P.y,26,10,'255,214,90');addTxt(P.x,P.y,62,'LINK','#ffd34d',1.1);sfx('tink');return;}
 if(x.kind==='hidden'){TXT.push({x:P.x,y:P.y,z:66,s:x.hn,c:'#ffd34d',sc:1.6,t:0,dur:1.3});G.flash=Math.max(G.flash,.3);G.ts=.45;G.tsT=.35;G.shake=Math.max(G.shake,6);sfx('crit');sfx('swing3');
  for(let i=0;i<18;i++){const a=i/18*TAU;addP({kind:'tw',x:P.x+Math.cos(a)*.5,y:P.y+Math.sin(a)*.5,z:rnd(6,46),vx:Math.cos(a)*2,vy:Math.sin(a)*2,vz:rnd(30,80),g:0,dur:.6,s:3,c:'255,226,150'});}}
 else addTxt(P.x,P.y,62,'LINK','#ffd34d',1.1);
 (XFX[x.fx]||(()=>{}))();}
// 줄지어 터지는 폭발(앞으로): n번, gap 간격
function lineBlast(a,n,gap,R,mul,col,big){for(let i=0;i<n;i++)FX.push({k:'delay',t:0,dur:.07*i,f:()=>{const x=P.x+Math.cos(a)*(1+i*gap),y=P.y+Math.sin(a)*(1+i*gap);if(solid(x,y))return;itemBoom(x,y,R,mul,col,big);if(big)FX.push({k:'crack',x,y,R:R*.8,t:0,dur:1.2,seed:Math.random()*99});}});}
const near=(R_,n)=>E.filter(e=>!e.dead&&!e.hide&&e.st!=='drop'&&Math.hypot(e.x-P.x,e.y-P.y)<R_).sort((a,b)=>Math.hypot(a.x-P.x,a.y-P.y)-Math.hypot(b.x-P.x,b.y-P.y)).slice(0,n);
const XFX={
 // 추가 공격
 xCross:()=>{for(const o of[.785,2.356,3.927,5.498])itemBlade(P.face+o,1.4,'gold');},
 xWhirl:()=>{for(let i=0;i<3;i++)FX.push({k:'delay',t:0,dur:.18+i*.16,f:()=>{sweepHitI({R:2.6,arc:PI_*1.01,mul:.9,tier:'spin',kbS:2,stun:.3,col:'143,227,255'});}});},
 xRain:()=>{const t=near(7,3)[1]||near(7,1)[0];if(!t)return;B.push({type:'rain',x:t.x,y:t.y,z:0,R:1.8*S.areaMul,n:9,iv:.11,i:0,t:-.25,life:.25+9*.11+.3,mul:.55});addTG({type:'circle',x:t.x,y:t.y,r:1.8*S.areaMul,dur:.25+.99,ally:1});},
 xCluster:()=>{const L_=near(7,4);for(let i=0;i<4;i++){const e=L_[i%Math.max(1,L_.length)];const x=e?e.x+rnd(-.6,.6):P.x+Math.cos(P.face+i)*2.5,y=e?e.y+rnd(-.6,.6):P.y+Math.sin(P.face+i)*2.5;addTG({type:'circle',x,y,r:1,dur:.55+i*.08,ally:1,done:()=>itemBoom(x,y,1.05,1.3,'255,170,110')});}},
 xChain:()=>{const L_=E.filter(e=>!e.dead&&!e.hide&&e.stun>0&&Math.hypot(e.x-P.x,e.y-P.y)<5);L_.forEach((e,i)=>FX.push({k:'delay',t:0,dur:.12+i*.06,f:()=>{if(!e.dead)itemBoom(e.x,e.y,.9,1.6,'198,176,242');}}));},
 xGale:()=>{for(const o of[-.42,.42])B.push({type:'shot',look:'wave',x:P.x,y:P.y,z:14,vx:Math.cos(P.face+o)*10,vy:Math.sin(P.face+o)*10,face:P.face+o,r:1.1,life:.6,t:0,hit:new Set(),dmg:S.atk*2,src:'item',pierce:99,kb:5,tier:'heavy'});},
 xQuake:()=>{for(const d of[.55,.9])FX.push({k:'delay',t:0,dur:d,f:()=>{itemBoom(P.x,P.y,2.3,1.4,'255,200,150',true);dustRing(P.x,P.y,14,2.2);}});},
 // 히든 스킬
 hStar:()=>{const L_=near(7,7);for(let i=0;i<7;i++){const e=L_[i%Math.max(1,L_.length)];const a=i/7*TAU,x=e&&i<L_.length?e.x:P.x+Math.cos(a)*2.2,y=e&&i<L_.length?e.y:P.y+Math.sin(a)*2.2;
   addTG({type:'circle',x,y,r:1,dur:.3+i*.07,ally:1,done:()=>{for(let k=0;k<10;k++)addP({kind:'tw',x:x+rnd(-.1,.1),y,z:160-k*15,vx:0,vy:0,vz:-700,g:0,dur:.16,s:3.2,c:'255,236,170'});itemBoom(x,y,1.15,2.6,'255,226,150',true);}});}},
 hDragon:()=>{const a=P.face;B.push({type:'shot',look:'jav',x:P.x,y:P.y,z:20,vx:Math.cos(a)*18,vy:Math.sin(a)*18,face:a,r:.6,life:.7,t:0,hit:new Set(),dmg:S.atk*5,src:'item',pierce:99,kb:8,tier:'skill'});lineBlast(a,5,1.15,1.2,1.8,'143,227,255',true);},
 hSky:()=>{const t=near(8,1)[0];const x=t?t.x:P.x+Math.cos(P.face)*3,y=t?t.y:P.y+Math.sin(P.face)*3,R=2.6*S.areaMul;
  addTG({type:'circle',x,y,r:R,dur:.55,ally:1,done:()=>{for(let k=0;k<16;k++)addP({kind:'tw',x:x+rnd(-.15,.15),y,z:220-k*14,vx:0,vy:0,vz:-1100,g:0,dur:.2,s:4,c:'255,246,206'});itemBoom(x,y,R,6,'255,236,170',true);skillImpactFx(x,y,R);}});},
 hNoon:()=>{const L_=near(10,9);L_.forEach((e,i)=>{addTxt(e.x,e.y,60,'◎','#ff7a7a',1.2);FX.push({k:'delay',t:0,dur:.45+i*.09,f:()=>{if(e.dead)return;FX.push({k:'beam',x0:P.x,y0:P.y,x1:e.x,y1:e.y,t:0,dur:.18});sfx('gun');const h0=HSRC;HSRC='item';try{hurtEnemy(e,S.atk*3.5,e.x-P.x,e.y-P.y,4,0,.5,true);hitSpark(e.x,e.y,e.z+18,true,'skill',e);}finally{HSRC=h0;}G.shake=Math.max(G.shake,4);}});});},
 hRose:()=>{for(let i=0;i<8;i++)FX.push({k:'delay',t:0,dur:i*.25,f:()=>{sweepHitI({R:3,arc:PI_*1.01,mul:.75,tier:'spin',kbS:.6,stun:.4,col:'224,96,122'});for(let k=0;k<10;k++){const a=rnd(0,TAU),r=rnd(.6,3);addP({kind:'tw',x:P.x+Math.cos(a)*r,y:P.y+Math.sin(a)*r,z:rnd(2,16),vx:0,vy:0,vz:rnd(20,60),g:0,dur:.4,s:2.6,c:k%2?'106,168,74':'244,166,184'});}}});},
 hKing:()=>{lineBlast(P.face,6,1.1,1.55,3.2,'255,170,90',true);},
 hFist:()=>{for(let i=0;i<12;i++)FX.push({k:'delay',t:0,dur:i*.07,f:()=>{const L_=near(3.2,4),e=L_[i%Math.max(1,L_.length)];if(!e)return;const h0=HSRC;HSRC='item';try{const cr=rollC();hurtEnemy(e,S.atk*.9*(cr?1.8:1),e.x-P.x||.01,e.y-P.y,1.2,0,.4,cr);hitSpark(e.x+rnd(-.2,.2),e.y,e.z+rnd(10,30),cr,'light',e);}finally{HSRC=h0;}sfx('punch');}});
  FX.push({k:'delay',t:0,dur:.95,f:()=>itemBoom(P.x,P.y,2.4,3,'255,214,140',true)});}};
// 휘두르기 판정(아이템·히든 스킬용, HSRC='item')
function sweepHitI(o){const h0=HSRC;HSRC='item';try{sweepHit(o,1);}finally{HSRC=h0;}}
function skillImpactFx(x,y,R){FX.push({k:'crack',x,y,R:R*.9,t:0,dur:1.4,seed:Math.random()*99});G.flash=Math.max(G.flash,.2);debris(x,y,16);dustRing(x,y,14,R);}
// 도감(캠프 단상): 100칸, 주워 본 것은 색, 해금만 된 것은 어두운 모양, 잠긴 것은 ?
function openCodex(){G.state='codex';touchAtk=mouseAtk=false;joy=null;roles.clear();sfx('uiBook');const box=$('cxGrid');box.innerHTML='';
 const info=(it)=>{const seen=ISN.includes(it.id),un=IU.includes(it.id);const own=it.ch?'['+CHAR.find(c=>c.id===it.ch).n+' 전용] ':'';$('cxN').textContent=un?own+it.n:'???';$('cxD').textContent=seen?it.d+' · '+['흔함','드묾','전설'][it.r-1]:un?'아직 주워 보지 않음 · '+it.d:'아이템 정보를 얻으면 열림';};
 ITEM.forEach(it=>{const seen=ISN.includes(it.id),un=IU.includes(it.id),b=document.createElement('button');b.type='button';b.className='cxi'+(seen?' s':un?' u':'')+(it.ch?' x':'');b.setAttribute('aria-label',un?it.n:'잠긴 아이템');
  if(un){const c=document.createElement('canvas');c.width=c.height=10;c.getContext('2d').drawImage(seen?it.ic:it.icD,0,0);b.appendChild(c);}else b.textContent='?';
  b.addEventListener('click',()=>{sfx('uiCell');box.querySelectorAll('.cxi.on').forEach(x=>x.classList.remove('on'));b.classList.add('on');info(it);});box.appendChild(b);});
 $('cxC').textContent=`발견 ${ISN.length}/${ITEM.length} · 해금 ${IU.length}/${ITEM.length}`;$('cxN').textContent='';$('cxD').textContent='';$('codex').hidden=false;}
function closeCodex(){$('codex').hidden=true;G.state='play';sfx('uiClose');}

// ================= 맵 =================
const PROPK={prison:[['barrel','barrel','crate','crate','bucket','plinth','cage'],['plinth','barrel','crate','cage']],forest:[['bush','bush','stump','rock2','mush','mush','log'],['bush','rock2','stump','log']],castle:[['barrel','crate','armor','candle','candle','plinth'],['armor','candle','plinth','armor']],keep:[['brazier','plinth','armor','brazier','candle','crate'],['brazier','armor','brazier','plinth']],abyss:[['bl_brazier','crystalV','plinth','bl_brazier','armor'],['bl_brazier','crystalV','bl_brazier','plinth']]};
const PROPR={chest:.34,shrine:.36,pedestal:.33,tent:.72,log:.34,fire:.45,banner:.22,plinth:.34,bush:.3,stump:.28,mush:.2,rock2:.32,bucket:.22,cage:.4,armor:.34,candle:.2,brazier:.3,bl_brazier:.3,bl_throne:.62},PROPHP={brazier:1e9,bl_brazier:1e9,bl_throne:1e9,plinth:1e9,rock2:1e9,stump:2,crystal:2,crystalV:2,cage:1e9,armor:1e9,log:3};
const PROPC={log:['#7a5636','#4a3424'],candle:['#3b3e62','#fbf5ea'],barrel:['#a8642a','#6a3a18'],crate:['#b08a5a','#6a3a18'],bucket:['#a8774e','#5e5a72'],bush:['#5c8a34','#2f8a46'],mush:['#e0475f','#e6ecf7'],stump:['#7a5636','#4a3424'],crystal:['#8fe3ff','#4fb3d9'],crystalV:['#b08cff','#7458c0']};
// 캠프(허브, G.room=0): 가운데 모닥불·천막·허수아비, 위쪽 문 = 스테이지 시작, 왼쪽 = 아이템 도감(단상), 오른쪽 = 포토존(낮은 난간 너머 큰 풍경)
function genCamp(){forgeModel();const w=31,h=12,g=new Uint8Array(w*h),dx=15;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x===0||y===0||x===w-1||y===h-1)g[y*w+x]=1;g[dx]=3;
 const props=[],A=(k,x,y,r,hp,yaw)=>props.push({x,y,k,yaw:yaw!=null?yaw:rnd(0,TAU),r:r||PROPR[k]||.27,hp:hp||1e9,hitT:0});
 for(const y of[4.4,7.7])for(const x of[2.6,4.6,6.6,8.6])A('pedestal',x,y,.33,1e9,0);
 A('fire',15.5,5.7,.45,1e9,0);A('forge',11.5,8.1,.42,1e9,.2);A('tent',12.4,2.75,.72,1e9,.12);A('tent',18.6,2.75,.72,1e9,-.12);
 A('log',13.8,6.5,.34,1e9,-.55);A('log',17.2,6.5,.34,1e9,.55);A('log',15.5,7.45,.34,1e9,0);
 A('barrel',10.9,4.7,0,1);A('crate',20.1,4.3,0,1);A('crate',20.0,5.05,0,1);
 A('banner',21.6,1.6,.22,1e9,0);A('banner',29.4,1.6,.22,1e9,0);A('crystal',21.9,9.8,.3,1e9);A('crystalV',29.1,9.8,.3,1e9);A('bush',23.1,10.4,.3,1e9);A('bush',27.9,10.4,.3,1e9);
 const torches=[3,6,9,12,18].map(x=>({x:x+.5,y:1.02,f:Math.random()*9}));
 return {w,h,g,deco:[],torches,boss:false,props,theme:'camp',trees:[],door:{x:dx,y:0},camp:true,photo:{x:25.5,y:5.6}};}
// 방 구성(11/26): single 보통 방 · big 두 배 큰 방 · twinH/twinV 좁은 통로로 이어진 두 방 + 금 간 벽 너머 숨겨진 방(보물·제단·소굴)
// 타일 g: 0 바닥 · 1 벽 · 2 기둥 · 3 문 · 4 빈 곳(어둠, 안 그림) · 5 금 간 벽(부수면 바닥)
// m.reg = 전투 구역(들어가면 그 구역 적이 나옴, 다 정리하면 문 열림), m.secM = 숨겨진 방 칸(벽을 깨기 전엔 안 그림), m.wt = 벽 높이 종류(1 높은 벽 · 2 낮은 앞벽)
function genRoom(n){
 if(G.trial)return genTrial();
 if(n===0)return genCamp();
 const boss=n%5===0,st=stageOf(n),theme=G.forceTheme||themeOf(n);
 let lay='single';if(!boss&&n>1){const r=Math.random();lay=r<.28?'single':r<.5?'big':r<.76?'twinH':'twinV';}
 if(G.forceLay&&!boss&&n>0)lay=G.forceLay;
 // 방 안쪽 바닥 사각형(x,y,w,h). 첫 방 = 시작, 마지막 방 = 문
 const R=[],C=[];
 if(boss)R.push({x:0,y:0,w:13,h:13});
 else if(lay==='single')R.push({x:0,y:0,w:ri(9,12),h:ri(9,12)});
 else if(lay==='big')R.push({x:0,y:0,w:ri(17,20),h:ri(14,17)});
 else if(lay==='twinH'){const a={x:0,y:0,w:ri(8,10),h:ri(8,11)},b={x:0,y:ri(-3,3),w:ri(8,11),h:ri(8,11)},L=ri(4,6),cw=ri(1,2);
  let lo=Math.max(a.y,b.y)+1,hi=Math.min(a.y+a.h,b.y+b.h)-1-cw;if(hi<lo){b.y=0;lo=1;hi=Math.min(a.h,b.h)-1-cw;}
  const cy=ri(lo,Math.max(lo,hi));let l,r;if(Math.random()<.5){l=a;r=b;}else{l=b;r=a;}l.x=0;r.x=l.w+L;
  R.push(a,b);C.push({x:l.w,y:cy,w:L,h:cw});}
 else{const a={x:0,y:0,w:ri(8,11),h:ri(7,9)},b={w:ri(8,11),h:ri(7,9)},L=ri(3,5),cw=ri(1,2);b.x=ri(-3,3);b.y=-L-b.h;
  const x0=Math.max(a.x,b.x)+1,x1=Math.min(a.x+a.w,b.x+b.w)-1-cw,cx=ri(x0,Math.max(x0,x1));R.push(a,b);C.push({x:cx,y:-L,w:cw,h:L});}
 // 숨겨진 방(금 간 벽 너머): 위쪽 벽(선호) 또는 왼쪽·오른쪽 벽에 붙임
 let S=null;
 if(!boss&&n>1&&(Math.random()<.6||G.forceSec)){const flo=new Set();const add=r=>{for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)flo.add(x+','+y);};R.forEach(add);C.forEach(add);
  const kinds=['treasure','treasure','shrine','den',((n-1)%5===0?0:(G.shopN||0))>=1?'treasure':'shop'],kind=G.forceSec||kinds[ri(0,kinds.length-1)],last=R[R.length-1],dX=last.x+Math.floor(last.w/2);
  const cand=[];for(const h of R)for(const side of['top','top','left','right']){const sw=ri(3,4),sh=3;let s;
   if(side==='top'){const x=ri(h.x,h.x+h.w-sw);s={x,y:h.y-1-sh,w:sw,h:sh,cx:x+ri(0,sw-1),cy:h.y-1};if(h===last&&Math.abs(s.cx-dX)<3)continue;}
   else if(side==='left'){const y=ri(h.y,h.y+h.h-sh);s={x:h.x-1-sw,y,w:sw,h:sh,cx:h.x-1,cy:y+ri(0,sh-1)};}
   else{const y=ri(h.y,h.y+h.h-sh);s={x:h.x+h.w+1,y,w:sw,h:sh,cx:h.x+h.w,cy:y+ri(0,sh-1)};}
   let ok=true;for(let y=s.y-1;y<=s.y+s.h&&ok;y++)for(let x=s.x-1;x<=s.x+s.w&&ok;x++)if(flo.has(x+','+y))ok=false;
   // 금 간 칸 양옆은 벽이어야(통로 입구에 붙지 않게)
   if(ok&&side==='top'&&(!flo.has(s.cx+','+(s.cy+1))||flo.has((s.cx-1)+','+s.cy)||flo.has((s.cx+1)+','+s.cy)))ok=false;
   if(ok&&side!=='top'&&(flo.has(s.cx+','+(s.cy-1))||flo.has(s.cx+','+(s.cy+1))))ok=false;
   if(ok){s.side=side;s.kind=kind;cand.push(s);}}
  if(cand.length){const tops=cand.filter(s=>s.side==='top');const pool=tops.length&&Math.random()<.7?tops:cand;S=pool[ri(0,pool.length-1)];}}
 // 격자로: 바깥 여백 2칸(숲 나무 자리)
 const all=[...R,...C];if(S)all.push(S);
 let mx=1e9,my=1e9,Mx=-1e9,My=-1e9;for(const r of all){mx=Math.min(mx,r.x);my=Math.min(my,r.y);Mx=Math.max(Mx,r.x+r.w);My=Math.max(My,r.y+r.h);}
 const ox=2-mx,oy=2-my,w=Mx-mx+4,h=My-my+4,g=new Uint8Array(w*h).fill(4);
 const carve=r=>{for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)g[(y+oy)*w+x+ox]=0;};
 R.forEach(carve);C.forEach(carve);if(S)carve(S);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(g[y*w+x]!==4)continue;let f=false;for(let b=-1;b<=1&&!f;b++)for(let a=-1;a<=1;a++){const X=x+a,Y=y+b;if(X>=0&&Y>=0&&X<w&&Y<h&&g[Y*w+X]===0){f=true;break;}}if(f)g[y*w+x]=1;}
 // 구역(안쪽 바닥 범위, 격자 좌표)
 const reg=R.map(r=>({x0:r.x+ox,y0:r.y+oy,x1:r.x+ox+r.w-1,y1:r.y+oy+r.h-1,st:0,waves:[]}));
 const A=reg[0],Z=reg[reg.length-1];
 const dx=Math.floor((Z.x0+Z.x1+1)/2),dy=Z.y0-1;g[dy*w+dx]=3;
 const start={x:(A.x0+A.x1+1)/2,y:A.y1+1-1.2};
 let sec=null;const secM=new Uint8Array(w*h);
 if(S){sec={x0:S.x+ox,y0:S.y+oy,x1:S.x+ox+S.w-1,y1:S.y+oy+S.h-1,kind:S.kind,side:S.side,crack:{x:S.cx+ox,y:S.cy+oy,hp:3},open:false,used:false,st:0,waves:[]};g[sec.crack.y*w+sec.crack.x]=5;
  const inS=(x,y)=>x>=sec.x0&&x<=sec.x1&&y>=sec.y0&&y<=sec.y1;
  for(let y=sec.y0-1;y<=sec.y1+1;y++)for(let x=sec.x0-1;x<=sec.x1+1;x++){if(x===sec.crack.x&&y===sec.crack.y)continue;let host=false;
   for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const X=x+a,Y=y+b;if(X>=0&&Y>=0&&X<w&&Y<h&&g[Y*w+X]===0&&!inS(X,Y))host=true;}
   if(inS(x,y)||!host)secM[y*w+x]=1;}}
 // 기둥: 구역마다(보스 방 제외), 시작점·문·가운데·통로 입구·금 간 벽 피함
 const near=(x,y,px,py,d)=>Math.hypot(x-px,y-py)<d;
 const corEnds=[];for(const c of C){const cx=c.x+ox,cy=c.y+oy;corEnds.push([cx,cy],[cx+c.w-1,cy+c.h-1]);}
 // 15차: 구역마다 지형을 무작위로 — 흩뿌린 기둥·격자·고리·구덩이·두 줄 기둥·잔해·구덩이 도랑·빈 방. 6 = 구덩이(못 걸어감, 탄·시야는 지나감)
 // 놓은 뒤 시작점에서 모든 바닥·문까지 길이 이어지는지 확인하고, 막히면 그 구역은 되돌림
 const avoid=(cx,cy,r)=>near(cx,cy,start.x,start.y,3)||near(cx,cy,dx+.5,dy+1,2.5)||corEnds.some(([a,b])=>near(cx,cy,a+.5,b+.5,2.6))||(sec&&near(cx,cy,sec.crack.x+.5,sec.crack.y+.5,2.6));
 const reach=()=>{const F=new Uint8Array(w*h),q=[];const s0=Math.floor(start.y)*w+Math.floor(start.x);if(g[s0]!==0)return false;F[s0]=1;q.push(s0);
  while(q.length){const i=q.pop(),x=i%w,y=(i/w)|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const j=(y+b)*w+x+a;if(F[j]||g[j]!==0||secM[j])continue;F[j]=1;q.push(j);}}
  for(let i=0;i<w*h;i++)if(g[i]===0&&!secM[i]&&!F[i])return false;return !!F[(dy+1)*w+dx];};
 const LAYK=['scatter','scatter','grid','ring','pits','lanes','rubble','pitline','open'];
 for(const r of reg){if(boss)break;const big=(r.x1-r.x0)>13,RW=r.x1-r.x0+1,RH=r.y1-r.y0+1;
  for(let tryN=0;tryN<3;tryN++){const kind=tryN===2?'scatter':LAYK[ri(0,LAYK.length-1)],put=[];r.terr=kind;
   const set=(x,y,v)=>{if(x<r.x0+1||x>r.x1-1||y<r.y0+1||y>r.y1-1)return;const i=y*w+x;if(g[i]!==0||avoid(x+.5,y+.5))return;g[i]=v;put.push(i);};
   const cx=Math.floor((r.x0+r.x1+1)/2),cy=Math.floor((r.y0+r.y1+1)/2);
   if(kind==='scatter'){const k=big?ri(3,6):ri(1,3);let made=0;for(let i=0;i<60&&made<k;i++){const pw=ri(1,2),ph=ri(1,2),px=ri(r.x0+1,r.x1-1-pw),py=ri(r.y0+1,r.y1-2-ph);
     if(near(px+pw/2,py+ph/2,cx+.5,cy+.5,1.8))continue;let ok=true;for(let yy=py-1;yy<=py+ph;yy++)for(let xx=px-1;xx<=px+pw;xx++)if(g[yy*w+xx]!==0)ok=false;if(!ok)continue;
     for(let yy=py;yy<py+ph;yy++)for(let xx=px;xx<px+pw;xx++)set(xx,yy,2);made++;}}
   else if(kind==='grid'){const st=ri(3,4),ox_=ri(0,st-1),oy_=ri(0,st-1);for(let y=r.y0+2+oy_%2;y<=r.y1-2;y+=st)for(let x=r.x0+2+ox_%2;x<=r.x1-2;x+=st)set(x,y,2);}
   else if(kind==='ring'){const Rr=Math.max(2,Math.min(RW,RH)/2-2),n=ri(7,11),gap=ri(0,n-1);for(let i=0;i<n;i++){if(i===gap||i===(gap+Math.floor(n/2))%n)continue;const an=i/n*TAU;set(Math.round(cx+Math.cos(an)*Rr),Math.round(cy+Math.sin(an)*Rr*.85),2);}
    if(Math.random()<.5)set(cx,cy,2);}
   else if(kind==='pits'){const k=big?ri(2,3):ri(1,2);for(let j=0;j<k;j++){const pw=ri(2,big?4:3),ph=ri(2,3),px=ri(r.x0+2,Math.max(r.x0+2,r.x1-1-pw)),py=ri(r.y0+2,Math.max(r.y0+2,r.y1-1-ph));
     for(let yy=py;yy<py+ph;yy++)for(let xx=px;xx<px+pw;xx++){const cor=(yy===py||yy===py+ph-1)&&(xx===px||xx===px+pw-1);if(cor&&Math.random()<.5)continue;set(xx,yy,6);}}}
   else if(kind==='lanes'){const vert=RW>=RH;if(vert){for(const fx_ of[1/3,2/3]){const x=Math.round(r.x0+RW*fx_),g1=ri(r.y0+2,r.y1-2);for(let y=r.y0+2;y<=r.y1-2;y++)if(Math.abs(y-g1)>0)set(x,y,2);}}
    else{for(const fy_ of[1/3,2/3]){const y=Math.round(r.y0+RH*fy_),g1=ri(r.x0+2,r.x1-2);for(let x=r.x0+2;x<=r.x1-2;x++)if(Math.abs(x-g1)>0)set(x,y,2);}}}
   else if(kind==='rubble'){const n=Math.round(RW*RH*.06);for(let i=0;i<n;i++)set(ri(r.x0+1,r.x1-1),ri(r.y0+1,r.y1-1),Math.random()<.25?6:2);}
   else if(kind==='pitline'){const hor=Math.random()<.5;if(hor){const y=ri(r.y0+3,r.y1-3),b1=ri(r.x0+1,r.x1-1),b2=ri(r.x0+1,r.x1-1);for(let x=r.x0+1;x<=r.x1-1;x++)if(Math.abs(x-b1)>1&&Math.abs(x-b2)>0)set(x,y,6);}
    else{const x=ri(r.x0+3,r.x1-3),b1=ri(r.y0+1,r.y1-1),b2=ri(r.y0+1,r.y1-1);for(let y=r.y0+1;y<=r.y1-1;y++)if(Math.abs(y-b1)>1&&Math.abs(y-b2)>0)set(x,y,6);}}
   if(reach())break;for(const i of put)g[i]=0;r.terr='open';}}
 // 보스 방: 반쯤 네 모서리에 기둥(돌진하다 부딪히면 어지러움)
 if(boss&&Math.random()<.55){const r=reg[0];for(const[x,y]of[[r.x0+3,r.y0+3],[r.x1-3,r.y0+3],[r.x0+3,r.y1-3],[r.x1-3,r.y1-3]])if(!near(x+.5,y+.5,start.x,start.y,2.5))g[y*w+x]=2;}
 const m={w,h,g,boss,theme,lay,reg,sec,secM,door:{x:dx,y:dy},start,props:[],deco:[],torches:[],trees:[]};
 wallTypes(m);
 for(let i=0;i<w*h*.12;i++)m.deco.push({x:rnd(1,w-1),y:rnd(1,h-1),k:ri(0,3),r:Math.random()});
 // 횃불: 뒷벽(아래가 바닥인 높은 벽)
 if(theme!=='forest'&&theme!=='abyss')for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(g[i]!==1||secM[i]||m.wt[i]!==1||g[i+w]!==0)continue;if((x+y)%3===0&&!(y===dy&&Math.abs(x-dx)<=1))m.torches.push({x:x+.5,y:y+1.02,f:Math.random()*9});}
 // 숲: 벽 바깥 빈 곳에 나무(방 앞쪽은 가리지 않게 비움)
 if(theme==='forest')for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(g[y*w+x]!==4)continue;let adj=false;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const t=tileOf(m,x+a,y+b);if((t===1||t===3||t===5)&&!secM[(y+b)*w+x+a])adj=true;}
  if(!adj)continue;let front=false;for(let b=1;b<=3;b++)for(let a=-1;a<=1;a++){const t=tileOf(m,x+a,y-b);if(t===0||t===2)front=true;}if(front||Math.random()<.25)continue;
  m.trees.push({x:x+.5+rnd(-.2,.2),y:y+.5+rnd(-.2,.2),yaw:rnd(0,TAU)});}
 // 스프라이트 스태킹 소품: 구역 벽가(시작점·문·통로 입구·금 간 벽 피함)
 const kinds=PROPK[theme][boss?1:0],P0=m.props,okP=(x,y)=>{const tx=Math.floor(x),ty=Math.floor(y);if(g[ty*w+tx]!==0||secM[ty*w+tx])return false;
  if(near(x,y,start.x,start.y,2.6)||near(x,y,dx+.5,dy+1,1.6)||corEnds.some(([a,b])=>near(x,y,a+.5,b+.5,2))||(sec&&near(x,y,sec.crack.x+.5,sec.crack.y+.5,1.5)))return false;
  return P0.every(q=>Math.hypot(q.x-x,q.y-y)>.75);};
 for(const r of reg){const area=(r.x1-r.x0+1)*(r.y1-r.y0+1),cnt=boss?8:Math.round(area/18)+ri(0,2);
  for(let i=0,made=0;i<80&&made<cnt;i++){const side=ri(0,3),x=side===0?r.x0+.45:side===1?r.x1+.55:rnd(r.x0+.5,r.x1+.5),y=side===2?r.y0+.45:side===3?r.y1+.55:rnd(r.y0+.5,r.y1+.5);
   if(!okP(x,y))continue;const k=kinds[ri(0,kinds.length-1)];P0.push({x,y,k,yaw:rnd(0,TAU),r:PROPR[k]||.27,hp:PROPHP[k]||1,hitT:0});made++;
   if(Math.random()<.4&&(PROPHP[k]||1)<1e8){const a=rnd(0,TAU),x2=x+Math.cos(a)*.55,y2=y+Math.sin(a)*.55,k2=theme==='forest'?(Math.random()<.5?'bush':'mush'):(Math.random()<.5?'barrel':'crate');if(okP(x2,y2))P0.push({x:x2,y:y2,k:k2,yaw:rnd(0,TAU),r:PROPR[k2]||.27,hp:1,hitT:0});}}}
 // 15차: 반짝이는 결정(숨겨진 아이템) — 2방부터 20%, 구역 구석 쪽
 if(!boss&&n>1&&(Math.random()<.2||G.forceCache)){const r=reg[ri(0,reg.length-1)],cs=[[r.x0+.55,r.y0+.55],[r.x1+.45,r.y0+.55],[r.x0+.55,r.y1+.45],[r.x1+.45,r.y1+.45]].sort(()=>Math.random()-.5);
  for(const[x,y]of cs)if(okP(x,y)){P0.push({x,y,k:'crystal',cache:1,yaw:rnd(0,TAU),r:.3,hp:2,hitT:0});break;}}
 // 숨겨진 방 안: 보물(상자 + 통) · 제단(무료 강화) · 소굴(들어가면 적, 다 잡으면 상자)
 if(sec){const cx=(sec.x0+sec.x1+1)/2,cy=(sec.y0+sec.y1+1)/2;
  if(sec.kind==='treasure'){P0.push({x:cx,y:cy,k:'chest',yaw:0,r:.34,hp:2,hitT:0,sec:1});
   for(const[a,b]of[[sec.x0+.5,sec.y0+.5],[sec.x1+.5,sec.y0+.5]])P0.push({x:a,y:b,k:theme==='forest'?'mush':'barrel',yaw:rnd(0,TAU),r:.27,hp:1,hitT:0,sec:1,rich:1});}
  else if(sec.kind==='shrine')P0.push({x:cx,y:cy,k:'shrine',yaw:0,r:.36,hp:1e9,hitT:0,sec:1});
  else sec.waves=[rmap(['grunt','grunt',Math.random()<.5?'caster':'slime'],n)];}
 genDecor(m); // 23차: 스테이지별 꾸밈
 // 적 무리: 구역마다. 두 방이면 첫 방은 조금 적게, 큰 방은 한 무리 더
 const W=makeWaves(n);
 if(reg.length===1){if(lay==='big')W.push(rmap(W[W.length-1].map(()=>['slime','grunt','grunt','caster'][ri(0,3)]),n));reg[0].waves=W;}
 else{reg[0].waves=W.slice(0,Math.max(1,W.length-1));reg[1].waves=W.length>1?W.slice(-2):W.map(l=>l.slice());}
 return m;
}
// ================= 23차 스테이지별 맵 꾸밈 =================
// 감옥: 차가운 회청 + 횃불 주황 · 물웅덩이(반짝임·물방울)·짚더미·해골·뼈·쇠 우리·벽 사슬(쇠고랑)·쥐·떠다니는 먼지
// 숲: 초록·금빛 · 풀·꽃 3색·작은 버섯·쓰러진 통나무·낙엽·나뭇잎 그림자(흔들림)·빛줄기·반딧불·떨어지는 잎·울타리 꽃
// 성: 자주·금 · 붉은 융단 길·태피스트리·스테인드글라스 창(바닥에 색 빛)·방패 문장·갑옷 동상·촛대(불빛)·샹들리에 그림자·빛 먼지
// m.dec = 걷기를 막지 않는 복셀 장식, m.fdec = 바닥 그림(타일별 목록 m.fdT로 찾음)
function genDecor(m){const{w,h,g,theme}=m,secM=m.secM,dec=[],fd=[];m.dec=dec;m.fdec=fd;m.fdT=new Map();m.amb={t:0,rat:null,ratT:rnd(2,5),ff:[]};
 const fl=(x,y)=>{const tx=Math.floor(x),ty=Math.floor(y);return tx>0&&ty>0&&tx<w-1&&ty<h-1&&g[ty*w+tx]===0&&!secM[ty*w+tx];};
 const free=(x,y,d)=>fl(x,y)&&m.props.every(q=>Math.hypot(q.x-x,q.y-y)>d+q.r*.6)&&dec.every(q=>Math.hypot(q.x-x,q.y-y)>d*.6)&&!(m.start&&Math.hypot(m.start.x-x,m.start.y-y)<1.2);
 const area=m.reg?m.reg.reduce((a,r)=>a+(r.x1-r.x0+1)*(r.y1-r.y0+1),0):w*h;
 const put=(k,n,d,edge)=>{for(let i=0,c=0;i<n*8&&c<n;i++){let x=rnd(1,w-1),y=rnd(1,h-1);if(edge&&m.reg){const r=m.reg[ri(0,m.reg.length-1)],sd=ri(0,3);x=sd===0?r.x0+rnd(.25,.9):sd===1?r.x1+1-rnd(.25,.9):rnd(r.x0+.3,r.x1+.7);y=sd===2?r.y0+rnd(.3,.9):sd===3?r.y1+1-rnd(.3,.9):rnd(r.y0+.3,r.y1+.7);}
  if(!free(x,y,d))continue;dec.push({k,x,y,yaw:rnd(0,TAU)});c++;}};
 const fdAdd=(q,R)=>{fd.push(q);for(let ty=Math.floor(q.y-R);ty<=Math.floor(q.y+R);ty++)for(let tx=Math.floor(q.x-R);tx<=Math.floor(q.x+R);tx++){const k=ty*w+tx;if(!m.fdT.has(k))m.fdT.set(k,[]);m.fdT.get(k).push(q);}};
 if(theme==='prison'){put('skull',Math.round(area/50)+1,.5,1);put('straw',Math.round(area/45)+1,.7,1);
  for(let i=0;i<Math.round(area/34)+1;i++){const x=rnd(1.6,w-1.6),y=rnd(1.6,h-1.6);if(fl(x,y)&&fl(x+.6,y)&&fl(x-.6,y))fdAdd({k:'pud',x,y,rx:rnd(.45,.85),ry:rnd(.28,.45)},1);}
  for(let i=0;i<Math.round(area/26);i++){const x=rnd(1,w-1),y=rnd(1,h-1);if(fl(x,y))fdAdd({k:'bone',x,y,a:rnd(0,Math.PI)},.3);}}
 else if(theme==='forest'){put('grass',Math.round(area/4.5),.32);put('flowerP',Math.round(area/20),.38);put('flowerY',Math.round(area/20),.38);put('flowerW',Math.round(area/24),.38);put('mushS',Math.round(area/28),.45,1);
  for(let i=0;i<area*1.4;i++){const x=rnd(1,w-1),y=rnd(1,h-1);if(fl(x,y))fdAdd({k:'leaf',x,y,c:ri(0,3),a:rnd(0,Math.PI)},.1);}
  const R0=m.reg?m.reg[0]:{x0:1,x1:w-2,y0:1,y1:h-2};m.amb.shafts=[0,1,2].map(i=>({x:lerp(R0.x0,R0.x1+1,(i+.5+rnd(-.2,.2))/3),y:rnd(R0.y0+1,R0.y1),w:rnd(.6,1.1),ph:rnd(0,9)}));
  for(let i=0;i<Math.round(area/9)+4;i++)m.amb.ff.push({x:rnd(1.5,w-1.5),y:rnd(1.5,h-1.5),z:rnd(14,50),ph:rnd(0,9),sp:rnd(.4,.9)});}
 else if(theme==='castle'){m.carpet=1;
  if(m.reg){const r=m.reg[0],cw=r.x1-r.x0+1,ch=r.y1-r.y0+1;if(cw>=9&&ch>=8)m.amb.chand={x:(r.x0+r.x1+1)/2,y:(r.y0+r.y1+1)/2+.3};}
  for(let i=0;i<Math.round(area/30);i++){const x=rnd(1,w-1),y=rnd(1,h-1);if(fl(x,y))fdAdd({k:'petal',x,y,a:rnd(0,Math.PI)},.1);}}
 else if(theme==='keep')keepDecor(m,fdAdd,fl);
 else if(theme==='abyss')abyssDecor(m,fdAdd,fl);
 else if(theme==='hall'||theme==='armory')decor34(m,fdAdd,fl);}
// 바닥 그림 한 점: 물웅덩이·짚 부스러기·뼈·낙엽·장미 꽃잎(타일 목록만 봄)
function fdecCol(m,wx,wy,tx,ty,col,i,j){const L=m.fdT&&m.fdT.get(ty*m.w+tx);if(!L)return col;
 for(const q of L){if(q.k==='pud'){const a=(wx-q.x)/q.rx,b=(wy-q.y)/q.ry,d=a*a+b*b;if(d<1){if(d>.78)return [col[0]*.7,col[1]*.7,col[2]*.8];if(Math.abs(b+.35)<.12&&a>-.7&&a<-.05)return [150,164,206];if(Math.abs(b+.05)<.07&&a>.15&&a<.5)return [104,118,160];return [44,50,82+((i+j)%3?0:8)];}}
  else if(q.k==='bone'){const dx=wx-q.x,dy=(wy-q.y)*1.15,u=dx*Math.cos(q.a)+dy*Math.sin(q.a),v=-dx*Math.sin(q.a)+dy*Math.cos(q.a);if(Math.abs(u)<.17&&Math.abs(v)<.025)return [214,206,190];if(Math.abs(Math.abs(u)-.17)<.035&&Math.abs(v)<.05)return [236,230,214];}
  else if(q.k==='leaf'){const dx=wx-q.x,dy=(wy-q.y)*1.15,u=dx*Math.cos(q.a)+dy*Math.sin(q.a),v=-dx*Math.sin(q.a)+dy*Math.cos(q.a);if((u/.07)**2+(v/.035)**2<1)return [[214,150,70],[226,190,90],[168,96,58],[150,170,80]][q.c];}
  else if(q.k==='moon'){const dx=wx-q.x-(wy-q.y)*q.a,dy=wy-q.y;if(Math.abs(dx)<.55-Math.abs(dy)*.05&&Math.abs(dy)<1.7)return [col[0]*.55+120*.45+18,col[1]*.55+140*.45+18,col[2]*.55+210*.45+18];}
  else if(q.k==='glass'){const dx=wx-q.x,dy=(wy-q.y)*1.15;if(dx*dx+dy*dy<.0009)return [190,200,240];}
  else if(q.k==='petal'){const dx=wx-q.x,dy=(wy-q.y)*1.15;if(dx*dx+dy*dy<.0016)return q.a>1.6?[224,71,95]:[255,150,170];}}
 return col;}
// 벽 꾸밈 종류(뒷벽 앞면): y 쇠창살 창문 · c 사슬+쇠고랑 · t 태피스트리 · w 스테인드글라스 창 · s 방패 문장 · f 울타리 꽃
function wallDeco(m,x,y,h,back,v){if(!back||v===5||v===2||Math.abs(x-m.door.x)<2)return null;const q=(x+y)%3;
 if(m.theme==='prison'&&h>40)return q===1?'y':q===2&&(x*7+y*3)%4<2?'c':null;
 if(m.theme==='castle'&&h>40)return q===1?(x%2?'w':'t'):q===2&&(x*5+y)%3===0?'s':null;
 if(m.theme==='keep'&&h>40)return q===1?(x%2?'n':'r'):q===2&&(x*5+y)%3===0?'s':null;
 if(m.theme==='abyss'&&h>40)return q===1?'v':q===2&&(x*5+y)%2===0?'k':null;
 if(m.theme==='hall'&&h>40)return q===1?'h':q===2&&(x*5+y)%2===0?'x':null;
 if(m.theme==='armory'&&h>40)return q===1?(x%2?'o':'u'):null;
 if(m.theme==='forest')return (x*3+y)%2?'f':null;return null;}
function drawWallDeco(win,tx,ty,x0,x1,yb){const L=(k)=>lerp(x0,x1,k);if('hxou'.includes(win)){drawWall34(win,tx,ty,L,yb);return;}if(win==='n'||win==='r'){drawKeepWall(win,tx,ty,L,yb);return;}
 if(win==='v'||win==='k'){drawAbyssWall(win,tx,ty,L,yb);return;}
 if(win==='c'){for(const[k,len,ph]of[[.3,24,0],[.66,17,1.7]]){const cx=L(k);ctx.fillStyle='#2a1a24';ctx.fillRect(cx-2,yb-47,4,3);for(let z=0;z<len;z+=4.2){const sw=Math.sin(T*1.4+ph+z*.1)*z*.04;ctx.strokeStyle='#3b3e62';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(cx+sw,yb-44+z+2,z%8.4<4?1.6:.8,2.2,0,0,TAU);ctx.stroke();ctx.fillStyle='#7480a8';ctx.fillRect(cx+sw-.5,yb-44+z+.6,1,1);}
   const ex=cx+Math.sin(T*1.4+ph+len*.1)*len*.04,ey=yb-44+len+5;ctx.strokeStyle='#5d6590';ctx.lineWidth=2;ctx.beginPath();ctx.arc(ex,ey,3.6,.15*Math.PI,.85*Math.PI,true);ctx.stroke();ctx.fillStyle='#93a0c4';ctx.fillRect(ex-3.6,ey-1,2,2);ctx.fillRect(ex+1.6,ey-1,2,2);}}
 else if(win==='t'){const a=L(.2),b=L(.8),top=yb-47,bot=yb-12;ctx.fillStyle='#2a1a24';ctx.fillRect(a-2,top-2,b-a+4,2.4);ctx.fillStyle='#46307e';ctx.beginPath();ctx.moveTo(a,top);ctx.lineTo(b,top);ctx.lineTo(b,bot-5);ctx.lineTo((a+b)/2,bot);ctx.lineTo(a,bot-5);ctx.closePath();ctx.fill();
  ctx.fillStyle='#5a3f9a';ctx.fillRect(a+2.5,top,b-a-5,bot-top-8);ctx.strokeStyle='#e8bb55';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(a+1.5,top);ctx.lineTo(a+1.5,bot-5.5);ctx.lineTo((a+b)/2,bot-1.2);ctx.lineTo(b-1.5,bot-5.5);ctx.lineTo(b-1.5,top);ctx.stroke();
  const cx=(a+b)/2,cy=top+14;ctx.fillStyle='#e8bb55';ctx.beginPath();ctx.moveTo(cx,cy-6);ctx.lineTo(cx+5,cy);ctx.lineTo(cx,cy+6);ctx.lineTo(cx-5,cy);ctx.closePath();ctx.fill();ctx.fillStyle='#a8324a';ctx.fillRect(cx-1.5,cy-2,3,4);ctx.fillStyle='#ffc85a';ctx.fillRect(cx-.5,cy-5,1,1.5);}
 else if(win==='w'){const a=L(.28),b=L(.72),top=yb-46,bot=yb-16,cx=(a+b)/2,rr=(b-a)/2;ctx.fillStyle='#2a1a24';ctx.beginPath();ctx.moveTo(a-1.5,bot+1.5);ctx.lineTo(a-1.5,top+rr);ctx.arc(cx,top+rr,rr+1.5,Math.PI,0);ctx.lineTo(b+1.5,bot+1.5);ctx.closePath();ctx.fill();
  const C=['#e0475f','#5f86e0','#ffc85a','#b08cff','#5cc46a','#4fb3d9'],gl=.75+.25*Math.sin(T*1.3+tx);ctx.globalAlpha=gl;
  for(let r=0;r<3;r++)for(let c=0;c<2;c++){ctx.fillStyle=C[(r*2+c+tx)%6];ctx.fillRect(a+c*rr+.8,top+rr+r*((bot-top-rr)/3)+.8,rr-1.6,(bot-top-rr)/3-1.6);}
  ctx.fillStyle=C[(tx+2)%6];ctx.beginPath();ctx.arc(cx,top+rr,rr-1,Math.PI,0);ctx.fill();ctx.globalAlpha=1;ctx.fillStyle='#ffffff';ctx.fillRect(a+2,top+rr+2,1.5,4);}
 else if(win==='s'){const cx=L(.5),cy=yb-30;ctx.strokeStyle='#b9c4de';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(cx-11,cy-10);ctx.lineTo(cx+11,cy+10);ctx.moveTo(cx+11,cy-10);ctx.lineTo(cx-11,cy+10);ctx.stroke();
  ctx.fillStyle='#2a1a24';ctx.beginPath();ctx.moveTo(cx-8,cy-9);ctx.lineTo(cx+8,cy-9);ctx.lineTo(cx+8,cy+1);ctx.lineTo(cx,cy+10);ctx.lineTo(cx-8,cy+1);ctx.closePath();ctx.fill();
  ctx.fillStyle='#a8324a';ctx.beginPath();ctx.moveTo(cx-6.5,cy-7.5);ctx.lineTo(cx+6.5,cy-7.5);ctx.lineTo(cx+6.5,cy+.5);ctx.lineTo(cx,cy+8);ctx.lineTo(cx-6.5,cy+.5);ctx.closePath();ctx.fill();ctx.fillStyle='#e8bb55';ctx.fillRect(cx-1,cy-7,2,13);ctx.fillRect(cx-6,cy-2,12,2);}
 else if(win==='f'){for(let k=0;k<7;k++){const r1=((tx*37+ty*11+k*29)%83)/83,r2=((tx*13+ty*67+k*17)%71)/71,px=L(.08+r1*.84),pz=yb-6-r2*22,c=['#ff7a8a','#fbf5ea','#ffc85a','#e0475f','#b08cff'][(tx+k)%5];ctx.fillStyle=c;ctx.fillRect(px-1.5,pz-.5,3,1);ctx.fillRect(px-.5,pz-1.5,1,3);ctx.fillStyle='#fff0b0';ctx.fillRect(px-.4,pz-.4,.8,.8);}}}
// 깊이 목록: 장식 소품·쥐·촛대 불꽃
function decorList(L){const m=G.map;if(!m.dec)return;
 for(const q of m.dec){if(q.k==='straw')L.push({d:q.y-.3,f:()=>SS.draw(q.k,q.x,q.y,0,q.yaw)});else{const sway=q.k==='grass'||q.k.startsWith('flower')?Math.sin(T*1.6+q.x*1.3)*.12:0;L.push({d:q.y-.02,f:()=>SS.draw(q.k,q.x,q.y,0,q.yaw+sway)});}}
 const r=m.amb&&m.amb.rat;if(r)L.push({d:r.y,f:()=>{shadow(r.x,r.y,.12,0,.3);SS.draw('rat',r.x,r.y,Math.abs(Math.sin(r.t*26))*2,r.a);}});}
function candleTops(q){const c=Math.cos(q.yaw),s=Math.sin(q.yaw),v=1/16;return[[0,-3.1],[0,0],[0,3.1]].map(([a,b])=>[q.x+(a*c-b*s)*v,q.y+(a*s+b*c)*v,66]);}
function drawCandleFlames(q){for(const[x,y,z]of candleTops(q)){const[sx,sy]=iso(x,y,z),fl=Math.sin(T*13+x*9)*.6;ctx.fillStyle='#ffb04a';ctx.beginPath();ctx.ellipse(sx,sy-3-fl,1.8,3.4+fl,0,0,TAU);ctx.fill();ctx.fillStyle='#fff2b0';ctx.beginPath();ctx.ellipse(sx,sy-2,.8,1.6,0,0,TAU);ctx.fill();}}
// 바닥 위(그림자 전): 숲 나뭇잎 그림자 · 감옥 웅덩이 반짝임 · 성 샹들리에 그림자
function decorGround(){const m=G.map;if(!m.amb)return;decorGround34();const R=m.reg?m.reg[0]:null;
 if(m.theme==='forest'){gpBegin(0);for(let i=0;i<14;i++){const bx=((i*7.3)%(m.w-2))+1+Math.sin(T*.35+i)*.5,by=((i*5.1)%(m.h-2))+1+Math.cos(T*.3+i*1.7)*.4,r=.8+(i%3)*.35;ctx.fillStyle='rgba(10,32,14,.16)';ctx.beginPath();ctx.ellipse(bx,by,r,r*.75,0,0,TAU);ctx.fill();ctx.beginPath();ctx.ellipse(bx+r*.7,by+r*.3,r*.55,r*.45,0,0,TAU);ctx.fill();}ctx.restore();}
 else if(m.theme==='prison'){gpBegin(0);for(const q of m.fdec){if(q.k!=='pud')continue;const k=(T*.6+q.x)%1;ctx.strokeStyle=`rgba(200,214,255,${.25*(1-k)})`;ctx.lineWidth=.03;ctx.beginPath();ctx.ellipse(q.x+q.rx*.2,q.y,q.rx*.25*k+.02,q.ry*.25*k+.01,0,0,TAU);ctx.stroke();}ctx.restore();}
 else if(m.theme==='abyss'&&m.amb.sg){const s=m.amb.sg,pu=.5+.5*Math.sin(T*1.8);gpBegin(0);ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgba(${BLC},${.12+.1*pu})`;ctx.lineWidth=.08;
  for(const k of[1,.62]){ctx.beginPath();ctx.arc(s.x,s.y,s.r*k,0,TAU);ctx.stroke();}ctx.beginPath();for(let i=0;i<=6;i++){const a=i/6*TAU+T*.08;const x=s.x+Math.cos(a)*s.r*.8,y=s.y+Math.sin(a)*s.r*.8;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();
  for(let i=0;i<6;i++){const a=i/6*TAU-T*.12,x=s.x+Math.cos(a)*s.r*.81,y=s.y+Math.sin(a)*s.r*.81;ctx.fillStyle=`rgba(255,180,240,${.25+.2*pu})`;ctx.fillRect(x-.07,y-.07,.14,.14);}ctx.restore();ctx.restore();}
 else if(m.theme==='castle'&&m.amb.chand){const c=m.amb.chand,sw=Math.sin(T*.7)*.12;gpBegin(0);ctx.translate(c.x+sw,c.y);ctx.strokeStyle='rgba(12,6,20,.22)';ctx.lineWidth=.16;ctx.beginPath();ctx.ellipse(0,0,1.7,1.4,0,0,TAU);ctx.stroke();ctx.lineWidth=.06;for(let i=0;i<8;i++){const a=i/8*TAU;ctx.beginPath();ctx.moveTo(Math.cos(a)*.35,Math.sin(a)*.3);ctx.lineTo(Math.cos(a)*1.7,Math.sin(a)*1.4);ctx.stroke();}ctx.fillStyle='rgba(12,6,20,.2)';ctx.beginPath();ctx.arc(0,0,.35,0,TAU);ctx.fill();ctx.restore();}}
// 빛(lighter): 촛대·스테인드글라스 색 빛·빛줄기·반딧불·샹들리에
function decorLight(wins){const m=G.map;if(!m.amb)return;decorLight34();
 for(const q of m.props)if(q.k==='candle'){const[sx,sy]=iso(q.x,q.y,62),r=46+Math.sin(T*9+q.x)*4,g=ctx.createRadialGradient(sx,sy,0,sx,sy,r);g.addColorStop(0,'rgba(255,190,100,.32)');g.addColorStop(1,'rgba(255,140,60,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,r,0,TAU);ctx.fill();}
 if(m.theme==='castle'){const C=['224,71,95','95,134,224','255,200,90','176,140,255'];for(const[x,y]of wins){gpBegin(0);for(let i=0;i<4;i++){const px=x+.5+(i%2-.5)*.42+.3,py=y+1.55+Math.floor(i/2)*.55,a=.13+.05*Math.sin(T*1.3+x+i);ctx.fillStyle=`rgba(${C[(i+x)%4]},${a})`;ctx.beginPath();ctx.moveTo(px,py-.24);ctx.lineTo(px+.22,py);ctx.lineTo(px,py+.24);ctx.lineTo(px-.22,py);ctx.closePath();ctx.fill();}ctx.restore();}
  if(m.amb.chand){const c=m.amb.chand,[sx,sy]=iso(c.x,c.y,0),r=120,g=ctx.createRadialGradient(sx,sy,0,sx,sy,r);g.addColorStop(0,'rgba(255,200,120,.16)');g.addColorStop(1,'rgba(255,160,80,0)');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(sx,sy,r,r*.8,0,0,TAU);ctx.fill();}}
 for(const q of m.props)if(q.k==='brazier'||q.k==='bl_brazier'){const ab=q.k==='bl_brazier',[sx,sy]=iso(q.x,q.y,40),r=54+Math.sin(T*8+q.x)*5,g=ctx.createRadialGradient(sx,sy,0,sx,sy,r);g.addColorStop(0,ab?'rgba(240,90,200,.34)':'rgba(120,190,255,.34)');g.addColorStop(1,ab?'rgba(170,60,200,0)':'rgba(80,120,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,r,0,TAU);ctx.fill();}
 if(m.theme==='abyss'&&m.amb.sg){const s=m.amb.sg,[sx,sy]=iso(s.x,s.y,0),pu=.5+.5*Math.sin(T*1.8),r=s.r*TX*1.3,g=ctx.createRadialGradient(sx,sy,0,sx,sy,r);g.addColorStop(0,`rgba(${BLC},${.1+.08*pu})`);g.addColorStop(1,`rgba(${BLC2},0)`);ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(sx,sy,r,r*TY/TX,0,0,TAU);ctx.fill();}
 if(m.theme==='keep'&&m.amb.wins){for(const[x,y]of m.amb.wins){const[bx,by]=iso(x+.5,y+1.05,0),[fx,fy]=iso(x+.5+1.3,y+3.9,0),a=.075+.025*Math.sin(T*.6+x),w=TX*.55,g=ctx.createLinearGradient(bx,by,fx,fy);g.addColorStop(0,`rgba(170,190,255,${a*1.6})`);g.addColorStop(1,'rgba(150,170,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(bx-w*.6,by-40);ctx.lineTo(bx+w*.6,by-40);ctx.lineTo(fx+w,fy);ctx.lineTo(fx-w,fy);ctx.closePath();ctx.fill();}}
 if(m.theme==='forest'){for(const s of m.amb.shafts||[]){const[bx,by]=iso(s.x,s.y,0),a=.07+.03*Math.sin(T*.8+s.ph),w=s.w*TX,g=ctx.createLinearGradient(bx+90,by-260,bx,by);g.addColorStop(0,`rgba(255,240,170,0)`);g.addColorStop(.55,`rgba(255,236,160,${a})`);g.addColorStop(1,`rgba(255,230,150,${a*1.4})`);
   ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(bx+90-w*.3,by-260);ctx.lineTo(bx+90+w*.3,by-260);ctx.lineTo(bx+w*.5,by);ctx.lineTo(bx-w*.5,by);ctx.closePath();ctx.fill();}
  for(const f of m.amb.ff){const x=f.x+Math.sin(T*f.sp+f.ph)*.6,y=f.y+Math.cos(T*f.sp*.8+f.ph*1.3)*.45,z=f.z+Math.sin(T*1.7+f.ph)*8,on=.5+.5*Math.sin(T*2.6+f.ph*3);if(on<.15)continue;const[sx,sy]=iso(x,y,z),g=ctx.createRadialGradient(sx,sy,0,sx,sy,7);g.addColorStop(0,`rgba(214,255,140,${.55*on})`);g.addColorStop(1,'rgba(160,255,120,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,7,0,TAU);ctx.fill();ctx.fillStyle=`rgba(255,255,210,${on})`;ctx.fillRect(sx-.8,sy-.8,1.6,1.6);}}}
// 화면 색 보정(비네트·색조): 테마별
function decorGrade(cx,cy){const m=G.map,th=m.theme,vg=lctx.createRadialGradient(cx,cy,Math.min(LW,LH)*.28,cx,cy,Math.max(LW,LH)*.78);vg.addColorStop(0,'rgba(5,6,12,0)');
 vg.addColorStop(1,th==='hall'?'rgba(12,18,26,.6)':th==='armory'?'rgba(34,12,4,.62)':th==='abyss'?'rgba(18,2,26,.76)':th==='keep'?'rgba(8,10,34,.64)':th==='forest'?'rgba(14,30,16,.4)':th==='prison'?'rgba(10,16,34,.62)':th==='castle'?'rgba(30,10,34,.56)':'rgba(22,12,26,.58)');lctx.fillStyle=vg;lctx.fillRect(0,0,LW,LH);
 if(th==='prison'){lctx.fillStyle='rgba(60,90,150,.07)';lctx.fillRect(0,0,LW,LH);}
 else if(th==='forest'){lctx.save();lctx.globalCompositeOperation='lighter';lctx.fillStyle='rgba(40,34,8,.06)';lctx.fillRect(0,0,LW,LH);lctx.restore();}
 else if(th==='keep'){lctx.fillStyle='rgba(60,80,170,.09)';lctx.fillRect(0,0,LW,LH);}
 else if(th==='abyss'){lctx.fillStyle='rgba(110,20,120,.1)';lctx.fillRect(0,0,LW,LH);}
 else if(th==='hall'){lctx.fillStyle='rgba(70,110,120,.07)';lctx.fillRect(0,0,LW,LH);}
 else if(th==='armory'){lctx.save();lctx.globalCompositeOperation='lighter';lctx.fillStyle='rgba(60,20,4,.08)';lctx.fillRect(0,0,LW,LH);lctx.restore();}
 else if(th==='castle'){lctx.save();lctx.globalCompositeOperation='lighter';const g=lctx.createLinearGradient(0,0,0,LH);g.addColorStop(0,'rgba(60,40,10,.07)');g.addColorStop(1,'rgba(30,10,40,0)');lctx.fillStyle=g;lctx.fillRect(0,0,LW,LH);lctx.restore();}}
// 움직이는 분위기: 먼지·물방울·쥐 / 떨어지는 잎 / 빛 먼지
function decorTick(dt){const m=G.map;if(!m||!m.amb||m.camp)return;const a=m.amb,R=m.reg?m.reg[0]:{x0:1,y0:1,x1:m.w-2,y1:m.h-2};a.t+=dt;
 const rx=()=>rnd(1.2,m.w-1.2),ry=()=>rnd(1.2,m.h-1.2);
 if(m.theme==='prison'){
  if(Math.random()<dt*3){const t=m.torches.length?m.torches[ri(0,m.torches.length-1)]:null;const x=t?t.x+rnd(-1.4,1.4):rx(),y=t?t.y+rnd(.2,2.2):ry();addP({kind:'mote',x,y,z:rnd(10,50),vx:rnd(-.15,.15),vy:rnd(-.1,.1),vz:rnd(-4,6),g:0,dur:rnd(1.6,2.6),s:rnd(1,1.6),c:'255,214,160'});}
  if(Math.random()<dt*.6){const q=m.fdec.filter(f=>f.k==='pud');if(q.length){const p=q[ri(0,q.length-1)];FX.push({k:'ring',x:p.x+rnd(-.2,.2),y:p.y+rnd(-.1,.1),R:.25,t:0,dur:.5,c:'190,210,255'});addP({kind:'mote',x:p.x,y:p.y,z:60,vx:0,vy:0,vz:-160,g:0,dur:.35,s:1.2,c:'200,220,255'});}}
  a.ratT-=dt;if(!a.rat&&a.ratT<=0){a.ratT=rnd(5,10);const L=Math.random()<.5,y=rnd(R.y0+.6,R.y1+.4),x0=L?R.x0+.3:R.x1+.7,x1=L?R.x1+.7:R.x0+.3;if(walkable(x0,y,.1))a.rat={x:x0,y,x1,a:L?0:Math.PI,t:0,v:rnd(3.2,4.4)};}
  if(a.rat){const r=a.rat;r.t+=dt;r.x+=Math.cos(r.a)*r.v*dt;r.y+=Math.sin(r.t*7)*.4*dt;if(Math.abs(r.x-r.x1)<.2||!walkable(r.x,r.y,.08)||r.t>6||Math.hypot(r.x-P.x,r.y-P.y)<.6){if(Math.hypot(r.x-P.x,r.y-P.y)<.6)dust(r.x,r.y,2,.5);a.rat=null;}}}
 else if(m.theme==='forest'){if(Math.random()<dt*2.2)addP({kind:'leaf',x:rx(),y:ry(),z:rnd(110,170),vx:rnd(.2,.6),vy:rnd(-.1,.2),vz:-rnd(14,24),g:0,dur:rnd(3.5,5),s:rnd(2,3),c:['#e8963a','#ffc85a','#a0cc60','#c08a5a'][ri(0,3)],ph:rnd(0,9)});}
 else if(m.theme==='hall'||m.theme==='armory')decorTick34(dt,rx,ry);
 else if(m.theme==='abyss'){if(Math.random()<dt*7)addP({kind:'mote',x:rx(),y:ry(),z:rnd(0,30),vx:rnd(-.1,.1),vy:rnd(-.05,.05),vz:rnd(14,30),g:0,dur:rnd(1.8,3),s:rnd(1,1.8),c:Math.random()<.55?BLC:Math.random()<.5?BLC2:'50,14,60'});}
 else if(m.theme==='keep'){if(Math.random()<dt*3)addP({kind:'mote',x:rx(),y:ry(),z:rnd(20,80),vx:rnd(-.12,.12),vy:rnd(-.05,.05),vz:rnd(-4,2),g:0,dur:rnd(2,3.2),s:rnd(1,1.5),c:Math.random()<.6?'200,215,255':'190,160,255'});}
 else if(m.theme==='castle'){if(Math.random()<dt*2.5)addP({kind:'mote',x:rx(),y:ry(),z:rnd(20,70),vx:rnd(-.1,.1),vy:rnd(-.05,.05),vz:rnd(-3,3),g:0,dur:rnd(2,3),s:rnd(1,1.5),c:Math.random()<.5?'255,220,150':'220,190,255'});}}
function tileOf(m,x,y){if(x<0||y<0||x>=m.w||y>=m.h)return 4;return m.g[y*m.w+x];}
// 벽 높이 종류: 아래가 바닥이면 높은 뒷벽, 위가 바닥이면 낮은 앞벽, 옆이 바닥이면 높은 옆벽, 모서리는 대각으로 판단
function wallTypes(m){const{w,h,g}=m,F=(x,y)=>{const t=tileOf(m,x,y);return t===0||t===2;};m.wt=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=g[y*w+x];if(v!==1&&v!==3&&v!==5)continue;
  m.wt[y*w+x]=F(x,y+1)?1:F(x,y-1)?2:(F(x-1,y)||F(x+1,y))?1:(F(x-1,y+1)||F(x+1,y+1))?1:(F(x-1,y-1)||F(x+1,y-1))?2:1;}}
function tile(tx,ty){const m=G.map;if(tx<0||ty<0||tx>=m.w||ty>=m.h)return 1;return m.g[ty*m.w+tx];}
const blk=(tx,ty)=>{const t=tile(tx,ty);return t>0&&!(t===3&&G.doorK>=.95);};
// solid = 탄·시야·벽 판정(구덩이 6은 지나감). 걷기는 blk(구덩이도 막음)
const solid=(x,y)=>{const tx=Math.floor(x),ty=Math.floor(y),t=tile(tx,ty);return t>0&&t!==6&&!(t===3&&G.doorK>=.95);};
function collide(e){
 const r=e.r,x0=Math.floor(e.x-r),x1=Math.floor(e.x+r),y0=Math.floor(e.y-r),y1=Math.floor(e.y+r);let hit=false;
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){
  if(!blk(tx,ty))continue;
  const cx=clamp(e.x,tx,tx+1),cy=clamp(e.y,ty,ty+1);const dx=e.x-cx,dy=e.y-cy,d2=dx*dx+dy*dy;
  if(d2<r*r){hit=true;if(d2>1e-9){const d=Math.sqrt(d2),p=(r-d)/d;e.x+=dx*p;e.y+=dy*p;}
   else{const l=e.x-tx,rr=tx+1-e.x,t=e.y-ty,b=ty+1-e.y,m=Math.min(l,rr,t,b);if(m===l)e.x=tx-r;else if(m===rr)e.x=tx+1+r;else if(m===t)e.y=ty-r;else e.y=ty+1+r;}}
 }
 if(G.map&&G.map.props)for(const q of G.map.props){const dx=e.x-q.x,dy=e.y-q.y,m=r+q.r,d2=dx*dx+dy*dy;if(d2<m*m){hit=true;const d=Math.sqrt(d2)||1e-4;e.x=q.x+dx/d*m;e.y=q.y+dy/d*m;}}
 return hit;
}
// 소품 부수기
function hitProp(q,dmg){if(q.hp>1e8){q.hitT=.12;deflect(q.x,q.y,20,P.x-q.x,P.y-q.y);return;}q.hp-=dmg;q.hitT=.15;
 if(q.hp>0){sparks(q.x,q.y,18,5,q.k.startsWith('crystal')?'160,230,255':'255,220,170');return;}
 q.dead=true;const cr=q.k.startsWith('crystal');sfx('break');G.shake=Math.max(G.shake,3);dust(q.x,q.y,5,1.2);
 // 부서진 소품: 골드·회복 하트가 나올 수 있음(상자는 많이)
 if(G.map&&!G.map.camp){if(q.cache){dropItem(q.x,q.y);sparks(q.x,q.y,16,18,'255,224,140');G.flash=Math.max(G.flash,.12);sfx('pick');}
  else if(q.k==='chest'){dropLoot(q.x,q.y,ri(70,100),true);dropItem(q.x,q.y);if(Math.random()<.35)dropScroll(q.x,q.y);sparks(q.x,q.y,16,18,'255,214,110');G.flash=Math.max(G.flash,.12);sfx('pick');}
  else{const r=q.rich?.9:.38;dropLoot(q.x,q.y,Math.random()<r?ri(6,14)*(q.rich?2:1):0,Math.random()<(q.rich?.3:.1));}}
 for(let i=0;i<(cr?12:10);i++){const a=rnd(0,TAU),sp=rnd(.8,2.8);addP({kind:'chunk',x:q.x,y:q.y,z:rnd(4,20),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:rnd(120,300),dur:rnd(.6,1),s:rnd(2.5,4.5),c:(PROPC[q.k]||['#a8642a','#6a3a18'])[Math.random()<.5?0:1],bounce:1});}
 if(cr)sparks(q.x,q.y,20,10,q.k==='crystal'?'160,230,255':'200,160,255');
 G.map.props=G.map.props.filter(p=>!p.dead);}
// 금 간 벽: 공격이 닿으면 금이 커지고 3번 맞으면 무너짐 → 숨겨진 방이 드러남
function crackNear(x,y,R){const m=G.map,sc=m&&m.sec;if(!sc||sc.open)return;const c=sc.crack,cx=clamp(x,c.x,c.x+1),cy=clamp(y,c.y,c.y+1);if(Math.hypot(x-cx,y-cy)<=R)crackHit();}
function crackHit(){const m=G.map,sc=m.sec,c=sc.crack;if((c.cool||0)>T)return;c.cool=T+.14;c.hp--;c.shk=.3;
 const fx=c.x+.5+(sc.side==='left'?.55:sc.side==='right'?-.55:0),fy=sc.side==='top'?c.y+1.05:c.y+.5,W=(THEME[m.theme]||THEME.prison).wall;
 G.shake=Math.max(G.shake,4);for(let i=0;i<6;i++){const a=rnd(0,TAU),s=rnd(.8,2.4);addP({kind:'chunk',x:fx,y:fy,z:rnd(10,34),vx:Math.cos(a)*s,vy:Math.sin(a)*s+.6,vz:rnd(60,180),dur:rnd(.5,.8),s:rnd(2,3.5),c:W[Math.random()<.5?0:2],bounce:1});}
 if(c.hp>0)return;
 m.g[c.y*m.w+c.x]=0;sc.open=true;if(!TUT.on)achBump('sec',1);m.secM.fill(0);wallTypes(m);G.floorDirty=true;G.flowK='';
 sfx('break');sfx('slam');G.shake=Math.max(G.shake,11);G.flash=Math.max(G.flash,.16);G.hs=Math.max(G.hs,.07);
 for(let i=0;i<22;i++){const a=rnd(0,TAU),s=rnd(1,3.6);addP({kind:'chunk',x:c.x+.5,y:c.y+.5,z:rnd(6,44),vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(120,320),dur:rnd(.7,1.1),s:rnd(2.5,5),c:W[ri(0,2)],bounce:1});}
 dustRing(c.x+.5,c.y+.5,16,1.3);dust(c.x+.5,c.y+.5,10,1.6);FX.push({k:'ring',x:c.x+.5,y:c.y+.5,R:1.4,t:0,dur:.4,c:'255,230,190'});
 const cx=(sc.x0+sc.x1+1)/2,cy=(sc.y0+sc.y1+1)/2;for(let i=0;i<12;i++)addP({kind:'mote',x:cx+rnd(-1.2,1.2),y:cy+rnd(-.8,.8),z:rnd(4,20),vx:0,vy:0,vz:rnd(20,50),g:-8,dur:rnd(1,1.8),s:rnd(1.5,2.5),c:sc.kind==='shrine'?'200,170,255':'255,214,120'});}
// 떨어지는 것: 골드(gold)·회복 하트(heart). 가까이 가면 끌려와서 주움. 골드는 런 동안 누적(G.gold)
// 24차: gold = 금액(스테이지 배율 GMUL), 동전 여러 개로 나눠 떨어짐(큰 동전 = 큰 금액)
function dropLoot(x,y,gold,heart){gold=Math.round(gold*GMUL()*(1+(IA.goldX||0)));const n=Math.min(8,Math.max(gold>0?1:0,Math.ceil(gold/12)));let left=gold;for(let i=0;i<n;i++){const v=i===n-1?left:Math.max(1,Math.round(gold/n));left-=v;if(v<=0)continue;const a=rnd(0,TAU),s=rnd(.6,2.3);LOOT.push({k:'gold',v,x,y,z:10,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(170,280),t:0,sp:rnd(0,6)});}
 if(heart){const a=rnd(0,TAU);LOOT.push({k:'heart',x,y,z:12,vx:Math.cos(a)*.7,vy:Math.sin(a)*.7,vz:240,t:0,sp:0});}}
function updLoot(dt){for(const l of LOOT){l.t+=dt;l.sp+=dt;l.vz-=GRAV*dt;l.z+=l.vz*dt;if(l.z<=0){l.z=0;if(l.vz<-90){l.vz=-l.vz*.42;if(l.k==='gold'&&l.vz>60)sfx('coin');}else l.vz=0;l.vx*=.85;l.vy*=.85;}
  const ox=l.x,oy=l.y;l.x+=l.vx*dt;l.y+=l.vy*dt;if(blk(Math.floor(l.x),Math.floor(l.y))){l.x=ox;l.y=oy;l.vx*=-.4;l.vy*=-.4;}
  if(P.st==='dead'||l.t<.5)continue;const dx=P.x-l.x,dy=P.y-l.y,d=Math.hypot(dx,dy)||1e-4,full=l.k==='heart'&&P.hp>=S.maxhp;if(full)continue;if((l.k==='item'||l.k==='scroll'||l.k==='ebf')&&(G.state!=='play'||l.t<.8))continue;
  if(d<1.8&&los(l.x,l.y,P.x,P.y)){const sp=3+(1.8-d)*10;l.x+=dx/d*Math.min(d,sp*dt);l.y+=dy/d*Math.min(d,sp*dt);}
  if(d<.4){l.got=1;if(l.k==='gold'){const v=l.v||1;G.gold=(G.gold||0)+v;G.goldE=(G.goldE||0)+v;G.goldT=.3;sfx('coin');addP({kind:'tw',x:P.x,y:P.y,z:30,vx:0,vy:0,vz:30,g:0,dur:.25,s:2,c:'255,214,110'});}
   else if(l.k==='item')gainItem(l.id);else if(l.k==='scroll')gainScroll();else if(l.k==='ebf')ebGain(l.b);
   else{const v=Math.round(S.maxhp*.15*(1+(IA.heartX||0)));P.hp=Math.min(S.maxhp,P.hp+v);addTxt(P.x,P.y,50,'+'+v,'#7dffa8',1);sfx('heal');for(let i=0;i<6;i++)addP({kind:'tw',x:P.x+rnd(-.3,.3),y:P.y,z:rnd(10,40),vx:0,vy:0,vz:40,g:0,dur:.4,s:2.2,c:'125,255,168'});}}}
 if(LOOT.length)LOOT=LOOT.filter(l=>!l.got);}
function propsInArea(x,y,R,fn){if(!G.map)return;for(const q of G.map.props.slice())if(Math.hypot(q.x-x,q.y-y)<R+q.r)fn(q);}
function moveEnt(e,dt){
 const sp=Math.hypot(e.vx,e.vy)*dt,n=Math.max(1,Math.ceil(sp/.15));let hit=false;
 for(let i=0;i<n;i++){e.x+=e.vx*dt/n;e.y+=e.vy*dt/n;if(collide(e))hit=true;}
 return hit;
}
function walkable(x,y,r){for(const[a,b]of[[r,0],[-r,0],[0,r],[0,-r],[0,0]])if(blk(Math.floor(x+a),Math.floor(y+b)))return false;return true;}
function losW(x0,y0,x1,y1){const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/.25);for(let i=1;i<n;i++){const k=i/n;if(blk(Math.floor(lerp(x0,x1,k)),Math.floor(lerp(y0,y1,k))))return false;}return true;}

// ================= 런 / 방 =================
function newRun(){
 const mb=mBonus(mLv(CH.w));
 S={atk:12*CH.dps*comboDps('sword')/comboDps(CH.w)*(1+mb.atk),aspd:1+mb.aspd,maxhp:Math.round(CH.hp*(1+mb.hp)),def:CH.def*(1-mb.def),dashCd:DASH[CH.w].cd,cdMul:1,areaMul:1,crit:.08,ls:0,wave:false,dashHit:false,quake:false,spd:CH.spd,picked:{},items:[]};IA={};G.shield=0;
 P={x:0,y:0,z:0,vx:0,vy:0,vz:0,r:.28,face:-Math.PI/2,hp:S.maxhp,eb:{},st:'idle',t:0,combo:0,cur:null,buf:0,qD:0,qk:[0,0,0,0],chainT:0,hit:new Set(),inv:0,cdD:0,cdk:[0,0,0,0],thrown:false,runP:0,dustT:0,ghostT:0,flash:0,scarf:[],sk:null,pose:null,dHit:null,aimMouse:null};
 G.room=0;G.kills=0;G.gold=0;G.goldE=0;G.carried=0;G.shopN=0;newRoom();
}
function resetScarf(){P.scarf=[];for(let i=0;i<6;i++)P.scarf.push({x:P.x,y:P.y+.02*i,z:27-i*2});}
function newRoom(){
 ultReset();
 const m=genRoom(G.room);G.map=m;try{storyRoom();}catch(e){}G.floorDirty=true;E=[];B=[];FX=[];TG=[];TXT=[];GH=[];DEAD=[];
 P.x=m.w/2;P.y=m.h-2.2;P.vx=P.vy=0;P.z=0;P.st='idle';P.t=0;P.face=-Math.PI/2;resetScarf();
 G.mer=null;G.merPend=0;if((G.room-1)%5===0)G.shopN=0;
 G.waves=[];G.waveI=0;G.waveDelay=.7;G.pend=0;G.pendD=0;G.act=null;G.cleared=false;LOOT=[];G.flowK='';G.portal=null;G.boss=null;G.clearT=0;G.doorK=0;G.exit=false;G.photo=0;G.bi=null;
 if(m.trial){P.x=m.start.x;P.y=m.start.y;resetScarf();G.cleared=true;G.doorK=1;playBgm('camp');const [sx,sy]=iso(P.x,P.y,0);[G.camX,G.camY]=camClamp(sx,sy-20);return;}
 if(m.camp){P.x=15.5;P.y=9.7;G.waves=[];G.cleared=true;G.doorK=1;for(const x of[12.4,18.6]){const e=mkEnemy('dummy',x,9.1);e.st='idle';e.face=PI_/2;E.push(e);}
  playBgm('camp');const [sx,sy]=iso(P.x,P.y,0);[G.camX,G.camY]=camClamp(sx,sy-20);return;}
 if(m.start){P.x=m.start.x;P.y=m.start.y;resetScarf();}
 if(m.sec&&m.sec.kind==='shop')merSpawnSec(m.sec);
 G.shield=IA.shield||0;
 if((G.room-1)%5===0)G.banner={t:0,st:stageOf(G.room)};
 G.bi=null;$('bossIn').hidden=true;
 if(m.boss&&m.reg){const r=m.reg[0];r.waves=[];r.st=1;G.act=0;G.waves=[];const e=mkEnemy('boss',(r.x0+r.x1+1)/2,(r.y0+r.y1+1)/2-1.5);e.z=0;e.st='intro';e.face=PI_/2;E.push(e);G.boss=e;G.bi={t:0,on:0};}
 else bgmWarm(stageOf(G.room).bossBgm);
 if(m.boss)playBgm(G.boss&&G.boss.bk==='belian'?'boss_belian':stageOf(G.room).bossBgm);else{const ri=(G.room-1)%5;if(m.theme==='castle')bgmArea('castle',0);else if(m.theme==='keep')bgmArea('keep',ri>=2?1:0);else bgmArea(stageOf(G.room).bgm,m.theme==='forest'?(ri>=2?1:0):(ri>=2?1:0));}
 const [sx,sy]=iso(P.x,P.y,0);[G.camX,G.camY]=camClamp(sx,sy-20);
}
// 카메라: 방이 화면에 다 들어오면 방 전체가 보이는 범위 안에서만, 크면 플레이어를 따라가되 방 밖 빈 곳은 조금만 보이게
// (위는 HUD, 아래는 버튼 자리 여백)
function camClamp(x,y){const m=G.map;if(!m)return[x,y];const vw=LW/WS,vh=LH/WS;
 const ax=(v,a,b,V,m0,m1)=>{const A=a-m0+V/2,B=b+m1-V/2;return clamp(v,Math.min(A,B),Math.max(A,B));};
 return[ax(x,0,m.w*TX,vw,8,8),ax(y,m.camp?-330:-70,m.h*TY+6,vh,64,110)];}
// 스테이지마다 다른 몬스터(16차): 역할 sw 떼·약한 적 / ml 주력 근접(정예 가능) / rg 원거리
//  감옥 = 슬라임·박쥐 / 고블린 / 마법사 · 숲 = 버섯·늑대 / 늑대 / 가시 덩굴 · 성 = 박쥐·슬라임 / 방패병 / 석궁병·마법사
const themeOf=n=>stageOf(n).id===1?'prison':stageOf(n).id===3?'keep':stageOf(n).id===4?'hall':stageOf(n).id===5?'armory':(n%5===4||n%5===0)?'castle':'forest';
const ROSTER={prison:{sw:['slime','slime','bat'],ml:['grunt'],rg:['caster']},forest:{sw:['shroom','wolf','shroom'],ml:['wolf'],rg:['vine']},castle:{sw:['bat','slime','bat'],ml:['knight'],rg:['archer','archer','caster']},keep:{sw:['hound','garg','hound'],ml:['larmor'],rg:['mage','mage','garg']}};
const ROLE={slime:'sw',grunt:'ml',caster:'rg'};
function rmap(L,n){const R_=ROSTER[themeOf(n)]||ROSTER.prison,o=L.map(t=>{const r=ROLE[t];if(!r)return t;const a=R_[r];if(r==='sw'&&n===1)return 'slime';return a[ri(0,a.length-1)];});o.pat=L.pat;o.elite=L.elite;return o;}
// 적 무리(15차): 무리마다 구성(mixed 섞임 · swarm 슬라임 떼 · pack 고블린 무리 · artillery 마법사 + 호위 · ambush 둘러싸기)과 등장 위치(pat)를 무작위로
function makeWaves(n){
 if(n%5===0)return [[ 'boss' ]];
 const waves=Math.min(3,1+Math.floor(n/2)),out=[],pk=a=>a[ri(0,a.length-1)];
 for(let w=0;w<waves;w++){
  const c=Math.min(7,2+Math.floor(n*.6)+ri(0,1));let L=[];
  const tp=n===1?'mixed':pk(['mixed','mixed','swarm','pack',n>=2?'artillery':'mixed','ambush']);
  if(tp==='swarm'){for(let i=0;i<c+2;i++)L.push(Math.random()<.82?'slime':'grunt');L.pat=pk(['flank','rand','corners']);}
  else if(tp==='pack'){for(let i=0;i<Math.max(2,c-1);i++)L.push(Math.random()<.78?'grunt':'slime');L.pat=pk(['far','flank']);L.elite=.38;}
  else if(tp==='artillery'){const k=Math.min(3,1+Math.floor(c/3));for(let i=0;i<k;i++)L.push('caster');for(let i=0;i<Math.max(1,c-k-1);i++)L.push('grunt');L.pat='far';}
  else{for(let i=0;i<c;i++){const r=Math.random();let t='slime';if(n>=2&&r<.28)t='caster';else if(r<.62)t='grunt';L.push(t);}L.pat=tp==='ambush'?'ring':pk(['rand','rand','corners','far']);}
  if(n===1&&w===0){L=['slime','grunt','slime'];L.pat='rand';}
  out.push(rmap(L,n));
 }
 return out;
}
// 적 소환: 구역(r) 안에서만. den = 숨겨진 소굴 적(방 정리와 따로 셈)
function spawnWave(list,r,den){
 const m=G.map;r=r||(m.reg&&m.reg[G.act!=null?G.act:0])||{x0:1,y0:1,x1:m.w-2,y1:m.h-2};
 for(const t of list){
  let x,y,tries=0;const sm=Math.min(3.4,(r.x1-r.x0)*.35),pat=list.pat||'rand',ii=list.indexOf(t)+(spawnWave.k=(spawnWave.k||0)+1),RW=r.x1-r.x0+1,RH=r.y1-r.y0+1,far=Math.max(sm,Math.hypot(RW,RH)*.42);
  const gen=()=>{const j=rnd(-.6,.6);
   if(pat==='ring'){const a=ii/Math.max(3,list.length)*TAU+rnd(-.3,.3),rr=rnd(2.6,3.6);return[P.x+Math.cos(a)*rr,P.y+Math.sin(a)*rr];}
   if(pat==='flank'){const sd=ii%2;return RW>=RH?[sd?r.x1+.4-rnd(0,1.2):r.x0+.6+rnd(0,1.2),rnd(r.y0+.6,r.y1+.4)]:[rnd(r.x0+.6,r.x1+.4),sd?r.y1+.4-rnd(0,1.2):r.y0+.6+rnd(0,1.2)];}
   if(pat==='corners'){const k=ii%4;return[(k%2?r.x1+.4-1.2:r.x0+.6+1.2)+j,(k<2?r.y0+.6+1.2:r.y1+.4-1.2)+j];}
   return[rnd(r.x0+.6,r.x1+.4),rnd(r.y0+.6,r.y1+.4)];};
  const need=pat==='ring'?2.2:pat==='far'?far:sm;
  do{[x,y]=tries<30?gen():[rnd(r.x0+.6,r.x1+.4),rnd(r.y0+.6,r.y1+.4)];tries++;}while(tries<70&&(!inReg(r,x,y)||!walkable(x,y,.5)||Math.hypot(x-P.x,y-P.y)<(t==='boss'?4:tries<30?need:sm)));
  if(t==='boss'){x=(r.x0+r.x1+1)/2;y=(r.y0+r.y1+1)/2-1.5;}
  if(den)G.pendD++;else G.pend++;
  TG.push({type:'spawn',x,y,r:t==='boss'?1.1:.5,t:-rnd(0,.3),dur:.65,done:()=>{if(den)G.pendD--;else G.pend--;const e=mkEnemy(t,x,y);if(den)e.den=1;
   if(EB[t]&&EB[t].ml&&(G.room%5>=2||den||list.elite)&&Math.random()<(list.elite||.3)){e.poise=2;e.elite=1;e.hp*=1.6;e.max*=1.6;} // 정예: 슈퍼아머
   E.push(e);if(t==='boss')G.boss=e;}});
 }
}
const inReg=(r,x,y)=>x>=r.x0&&x<r.x1+1&&y>=r.y0&&y<r.y1+1;
// 길 찾기: 주인공 칸에서 퍼지는 거리 지도(벽 너머에 있는 적은 이 지도를 따라 돌아옴)
function flowUpd(){const m=G.map;if(!m||m.camp)return;const k=Math.floor(P.x)+','+Math.floor(P.y)+','+(G.doorK>=.95?1:0)+','+(m.sec&&m.sec.open?1:0);if(k===G.flowK&&m.flow)return;G.flowK=k;
 const w=m.w,h=m.h,F=m.flow&&m.flow.length===w*h?m.flow:(m.flow=new Int16Array(w*h));F.fill(-1);const q=new Int32Array(w*h);let a=0,b=0;
 const s=Math.floor(P.y)*w+Math.floor(P.x);if(s<0||s>=w*h)return;F[s]=0;q[b++]=s;
 while(a<b){const i=q[a++],x=i%w,y=(i/w)|0,d=F[i]+1;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h)continue;const j=Y*w+X;if(F[j]>=0||blk(X,Y))continue;F[j]=d;q[b++]=j;}}}
function los(x0,y0,x1,y1){const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/.25);for(let i=1;i<n;i++){const k=i/n;if(solid(lerp(x0,x1,k),lerp(y0,y1,k)))return false;}return true;}
function flowDir(e){const m=G.map,F=m.flow;if(!F)return null;const w=m.w,tx=Math.floor(e.x),ty=Math.floor(e.y),c=F[ty*w+tx];let best=c>=0?c:1e9,bx=null,by=null;
 for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const X=tx+dx,Y=ty+dy;if(X<0||Y<0||X>=w||Y>=m.h)continue;if(dx&&dy&&(blk(tx+dx,ty)||blk(tx,ty+dy)))continue;const v=F[Y*w+X];if(v>=0&&v<best){best=v;bx=X+.5;by=Y+.5;}}
 if(bx==null)return null;const ax=bx-e.x,ay=by-e.y,l=Math.hypot(ax,ay)||1;return[ax/l,ay/l];}
function roomClear(){
 G.cleared=true;G.clearT=0;G.ts=.25;G.tsT=.55;
 const hv=8+Math.round(S.maxhp*(IA.clearHeal||0));P.hp=Math.min(S.maxhp,P.hp+hv);addTxt(P.x,P.y,50,'+'+hv,'#7dffa8',1);
 if(Math.random()<.1)dropScroll(P.x,P.y-.6);
 const m=G.map,ri_=(G.room-1)%5+1;if(m&&!m.camp&&!m.boss&&!m.prev&&!G.mer&&(G.shopN||0)<1&&ri_>=2&&(Math.random()<.3||(ri_===4&&!G.shopN))){G.shopN=(G.shopN||0)+1;G.merPend=1;}
 storyClear();
}

// ================= 적 =================
// poise(14차) = 공격 끊김 단계: 0 아무 공격에나 끊김 · 1 스킬(꾹 누르기 포함)에만 끊김 · 2 슈퍼아머(아무것도 안 끊김, 외곽선이 노랑·빨강으로 반짝)
const EB={slime:{hp:28,r:.3,spd:1.9,mass:1,poise:0},grunt:{hp:46,r:.32,spd:2.15,mass:1.3,poise:1,ml:1},caster:{hp:30,r:.28,spd:2.2,mass:1,poise:0},
 // 16차 새 몬스터: bat 박쥐(감옥·성, 맴돌다 급강하) · wolf 늑대(숲, 맴돌다 물어뜯기 돌진) · shroom 버섯(숲, 느리게 다가와 포자 폭발)
 // vine 가시 덩굴(숲, 뿌리박고 가시 3발·가까우면 휘감기) · knight 방패병(성, 앞쪽 방패로 일반 공격 막음·방패 치기·돌진) · archer 석궁병(성, 거리 두고 조준 사격·3연발)
 bat:{hp:20,r:.26,spd:3.1,mass:.7,poise:0},wolf:{hp:36,r:.3,spd:3.3,mass:1.1,poise:0,ml:1},shroom:{hp:44,r:.3,spd:1.15,mass:1.4,poise:0},vine:{hp:52,r:.32,spd:0,mass:99,poise:1,root:1},
 knight:{hp:74,r:.34,spd:1.55,mass:2.2,poise:1,ml:1},rose:{hp:56,r:.3,spd:0,mass:99,poise:1,root:1},larmor:{hp:88,r:.34,spd:1.7,mass:2.4,poise:1,ml:1},garg:{hp:46,r:.3,spd:3,mass:1.2,poise:0},mage:{hp:34,r:.28,spd:2.2,mass:1,poise:0},hound:{hp:40,r:.3,spd:3.6,mass:1.1,poise:0,ml:1},archer:{hp:32,r:.28,spd:2.3,mass:1,poise:0},dummy:{hp:600,r:.32,spd:0,mass:99,poise:0},boss:{hp:700,r:.78,spd:1.25,mass:8,poise:2}};
let HSRC='skill',SHOT_SRC='skill'; // 지금 맞히는 공격이 일반 공격(atk)인지 스킬인지
const BOSSHP=[2,2.2,2.4,2.6,2.8],BOSSDM=1.4; // 32차: 보스 체력·공격력 상향(너무 쉬움)
function mkEnemy(type,x,y){
 const n=G.room,bz=type==='boss',hm=(1+.15*(n-1))*(bz?BOSSHP[clamp(stageOf(n).id-1,0,4)]:1),b=EB[type];
 return {type,x,y,z:bz?260:type==='dummy'||type==='vine'||type==='rose'||type==='sentry'?0:170,vx:0,vy:0,vz:0,r:b.r,hp:b.hp*hm,max:b.hp*hm,spd:b.spd*(1+.02*n),mass:b.mass,dm:(1+.09*(n-1))*(bz?BOSSDM:1),
  poise:b.poise||0,root:b.root||0,bk:type==='boss'?(G.forceBk||BKS[stageOf(n).id-1]||'thorn'):null,face:Math.atan2(P.y-y,P.x-x),st:'drop',t:0,cd:rnd(.5,1.2),stun:0,flash:0,seed:Math.random()*10,land:0,hopT:rnd(0,.4),tg:null,dead:false,strafe:Math.random()<.5?1:-1,lastP:'',enr:false,did:false,fear:0,lastHit:0};
}
function addTG(o){const g=Object.assign({t:0},o);TG.push(g);return g;}
function killTG(e){if(e.tg){e.tg.dead=true;e.tg=null;}}
function hurtEnemy(e,dmg,dx,dy,kb,launch,stun,crit){
 if(e.dead||e.hide)return;
 if(e.shd&&e.type==='boss'){bossShieldHit(e,dx,dy);return;}
 if(e.type==='boss'&&e.bk==='guard'&&e.st==='gBlk'&&Math.abs(angD(e.face,Math.atan2(-dy,-dx)))<1.25){bossShieldHit(e,dx,dy);e.gCt=1;sfx('tink');return;} // 34차: 근위대장 방패 막기 // 31차: 수하가 살아 있는 동안 보스 무적
 dmg*=itemDmg(e,crit)*kDmg(e,crit);
 // 방패병: 앞쪽(±63°)에서 온 일반 공격은 방패로 막음(피해 25%, 안 끊김). 방패 치기 뒤 회복(rec)·기절 중엔 못 막음
 let blk_=false;if((e.type==='knight'||e.type==='rguard')&&HSRC==='atk'&&e.st!=='rec'&&e.st!=='rush'&&e.st!=='thr'&&!(e.stun>0)&&Math.abs(angD(e.face,Math.atan2(-dy,-dx)))<1.1){blk_=true;dmg*=.25;deflect(e.x-Math.cos(e.face)*-.35,e.y-Math.sin(e.face)*-.35,e.z+20,-dx,-dy,true);}
 if(e.type==='garg'&&e.st==='perch'){blk_=true;dmg*=.3;deflect(e.x,e.y,e.z+14,-dx,-dy,true);}
 const rh=T-(e.lastHit||-9)<.16;e.rh=rh;e.hp-=dmg;if(!e.prv&&!G.trial&&!TUT.on&&!(G.map&&G.map.prev))achBump(e.type==='dummy'?'dummy':'hit',1);if(e.type!=='dummy'&&!e.prv)mGain(Math.min(dmg,Math.max(0,e.hp+dmg))/Math.max(1,S.atk));e.flash=rh?.04:.12;e.lastHit=T;e.lastD=dmg; // 25차: 연속으로 맞으면 흰 번쩍임을 짧게
 if(e.type==='boss'&&!e.uDone&&!e.prv&&!(G.map&&G.map.prev)&&e.hp<=0)e.hp=1; // 23차: 필살기 쓰기 전엔 안 죽음
 if(e.tut&&e.hp<e.max*.4)e.hp=e.max*.4; // 33차: 튜토리얼 벨리안은 40%에서 멈춤(왕의 일격)
 const boss=e.type==='boss'||e.type==='dummy';
 const l=Math.hypot(dx,dy)||1;e.kdx=dx/l;
 const po=e.poise|0,atk=e.st==='wind'||e.st==='swing'||e.st==='chW'||e.st==='rush',brk=!blk_&&(po===0||(po===1&&(HSRC!=='atk'||!atk))),kk=blk_?.2:brk?1:po===2?.12:.35;
 e.vx+=dx/l*kb*kk/(boss?6:e.mass);e.vy+=dy/l*kb*kk/(boss?6:e.mass);
 if(launch&&!boss&&!e.root&&e.z<1&&brk){e.vz=launch;}
 if(!boss&&brk){e.stun=Math.max(e.stun,stun||.22);if(atk){killTG(e);e.st='chase';e.cd=Math.max(e.cd,.5);}}
 if(e.root){e.vx=e.vy=0;}
 else if(!boss&&atk&&Math.random()<.6)sparks(e.x,e.y,e.z+24,3,po===2?'255,214,90':'230,230,255');
 addTxt(e.x,e.y,(boss?70:42)+e.z,Math.round(dmg)+(crit?'!':''),crit?'#ffd34d':'#ffffff',crit?1.35:1);
 const ls=S.ls+bfv('ls');if(ls>0){P.hp=Math.min(S.maxhp,P.hp+dmg*ls);}
 if(e.hp<=0){if(e.type==='dummy'||e.prv)e.hp=e.max;else killEnemy(e);}
 else itemHit(e,dmg);
 kAfterHit(e);
}
// 적 처치: 바로 지우지 않고 쓰러지는 몸(DEAD)으로 남김 → 0.3초 맞은 쪽으로 넘어진 뒤 디졸브(점점이 빛으로 흩어짐)
function killEnemy(e){
 e.dead=true;killTG(e);G.kills++;if(!e.prv&&!G.trial&&!TUT.on&&e.type!=='dummy'&&!(G.map&&G.map.prev)){achBump('kill',1);if(e.elite)achBump('elite',1);}sfx('kill');try{if(!e.prv||G.state==='prev')pasKill(e);}catch(_){}
 const boss=e.type==='boss',col={slime:'#7fd8b0',grunt:'#8cba6a',caster:'#b9a2ec',bat:'#8a64a8',wolf:'#a4aecc',shroom:'#e0607a',vine:'#6aa84a',knight:'#b9c4de',archer:'#7a9a5a',rose:'#e0607a',larmor:'#7a82a8',garg:'#8f8bab',mage:'#8fa0d8',hound:'#5e5470',rguard:'#a08672',wraith:'#8ad0c4',rslime:'#c08a60',sentry:'#9aa4ae',lsword:'#c4ccd4',ember:'#ff9a40',mgolem:'#6e5e58',fhammer:'#8a6a50'}[e.type]||'#b4aac0';
 if(e.type==='ember'&&!e.prv)emberBoom(e.x,e.y,e.dm);
 if(e.type==='shroom'){for(let i=0;i<12;i++)addP({kind:'tw',x:e.x+rnd(-.4,.4),y:e.y+rnd(-.3,.3),z:rnd(6,30),vx:rnd(-.6,.6),vy:rnd(-.6,.6),vz:rnd(10,40),g:0,dur:.7,s:2.4,c:'230,200,150'});}
 for(let i=0;i<(boss?22:6);i++){const a=rnd(0,TAU),s=rnd(1,boss?5:3);addP({kind:'chunk',x:e.x,y:e.y,z:e.z+15,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(100,260),dur:rnd(.5,.8),s:rnd(2,4),c:col,bounce:1});}
 FX.push({k:'ring',x:e.x,y:e.y,R:boss?3:1,t:0,dur:.3,c:'255,240,225'});
 const kx=e.kdx!=null?e.kdx:0;
 DEAD.push({e,t:0,dur:boss?1.8:1.05,dir:Math.abs(kx)<.15?(Math.random()<.5?-1:1):Math.sign(kx),seed:ri(0,999)});
 if(boss){G.shake=Math.max(G.shake,16);G.ts=.2;G.tsT=1.2;G.flash=Math.max(G.flash,.35);}
 if(G.boss===e)G.boss=null;
 if(boss)for(const q of E)if(q.sum===e&&!q.dead)killEnemy(q);
 if(G.bu&&G.bu.e===e)buEnd();
 if(boss&&G.map&&G.map.boss&&!G.map.prev&&!TUT.on){achBump('boss',1);if(P.st!=='dead'&&P.hp<S.maxhp*.1)achBump('lowB',1);}
 if(boss&&G.map&&G.map.boss&&!G.map.prev&&e.bk!=='belian'){const id=stageOf(G.room).id;G.stNew=stClear(id);G.stDone=id;mGain(120*id);mSave();storyBossEnd(id);}
 if(e.elite&&!e.prv&&!(G.map&&G.map.prev))eliteDrop(e);
 if(e.type!=='dummy'&&!e.sum){const n=boss?ri(150,200):ri(5,9)*(e.elite?2:1);if(n)dropLoot(e.x,e.y,n,boss);}
 if(boss&&!(G.map&&G.map.prev)){dropScroll(e.x,e.y);dropScroll(e.x,e.y);}
 itemKill(e);
}
function updDead(dt){
 for(const c of DEAD){c.t+=dt;const e=c.e;e.vz-=GRAV*dt;e.z+=e.vz*dt;if(e.z<=0){e.z=0;e.vz=0;}enemyFric(e,dt,6);moveEnt(e,dt);
  const k=(c.t-.3)/(c.dur-.3),bs=e.type==='boss';
  if(k>0&&k<.9&&Math.random()<(bs?.9:.45))addP({kind:'mote',x:e.x+rnd(-.35,.35)*(bs?2:1),y:e.y+rnd(-.2,.2),z:e.z+rnd(4,bs?70:26),vx:0,vy:0,vz:rnd(25,55),g:-20,dur:rnd(.5,.8),s:rnd(2,3.5),c:e.type==='caster'?'220,200,255':'255,238,214'});}
 DEAD=DEAD.filter(c=>c.t<c.dur);
}
function enemyFric(e,dt,k){const f=Math.exp(-k*dt);e.vx*=f;e.vy*=f;}
function steer(e,dx,dy,sp,dt,k){e.vx=lerp(e.vx,dx*sp,1-Math.exp(-(k||8)*dt));e.vy=lerp(e.vy,dy*sp,1-Math.exp(-(k||8)*dt));}
function inSector(px,py,ox,oy,face,rng,arc,r){const dx=px-ox,dy=py-oy,d=Math.hypot(dx,dy);if(d>rng+r)return false;if(d<r+.15)return true;return Math.abs(angD(face,Math.atan2(dy,dx)))<=arc;}

function updEnemy(e,dt){
 if(e.dead)return;
 if(e.type==='dummy'){e.t+=dt;e.flash-=dt;e.vx=e.vy=0;e.z=0;if(T-e.lastHit>2.5)e.hp=e.max;return;}
 e.t+=dt;e.flash-=dt;e.land-=dt;e.cd-=dt;
 e.vz-=GRAV*dt;e.z+=e.vz*dt;
 if(e.z<=0){
  if(e.st==='drop'){e.z=0;e.vz=0;e.st='chase';e.t=0;e.land=.28;dustRing(e.x,e.y,e.type==='boss'?18:8,e.type==='boss'?2.5:1.3);G.shake=Math.max(G.shake,e.type==='boss'?12:2.5);sfx('land');if(e.type==='boss')FX.push({k:'ring',x:e.x,y:e.y,R:3,t:0,dur:.45,c:'255,200,150'});}
  else if(e.vz<-280){e.z=0;e.vz=-e.vz*.32;e.land=.2;dust(e.x,e.y,4,1);}
  else{if(e.vz<-60)e.land=.18;e.z=0;e.vz=0;}
 }
 const onG=e.z<=.01;
 if(e.st==='drop')return;
 const dx=P.x-e.x,dy=P.y-e.y,d=Math.hypot(dx,dy)||1e-4;let toP=Math.atan2(dy,dx),ux=dx/d,uy=dy/d;
 // 벽에 가려 안 보이면 길 지도를 따라 돌아옴(공격은 보일 때만)
 if(!G.map.camp){e.seeT=(e.seeT||0)-dt;if(e.seeT<=0){e.seeT=.12+Math.random()*.08;e.see=los(e.x,e.y,P.x,P.y);e.seeW=e.see&&losW(e.x,e.y,P.x,P.y);}if(!e.see||!e.seeW){const f=flowDir(e);if(f){ux=f[0];uy=f[1];toP=Math.atan2(uy,ux);}}}else e.see=true;
 const pAlive=P.st!=='dead',canA=pAlive&&e.see;
 if(e.stun>0){e.stun-=dt;if(onG)enemyFric(e,dt,6);moveEnt(e,dt);return;}
 // 공포(함성): 공격을 멈추고 주인공 반대쪽으로 달아남
 if(e.fear>0){e.fear-=dt;killTG(e);if(e.st!=='chase'&&e.type!=='boss'){e.st='chase';e.t=0;}e.face=toP+PI_;if(onG)steer(e,-ux,-uy,(e.spd||2)*1.15,dt);e.cd=Math.max(e.cd,.4);
  if(Math.random()<dt*7)addP({kind:'tw',x:e.x+rnd(-.2,.2),y:e.y,z:e.z+40,vx:0,vy:0,vz:30,g:0,dur:.35,s:2.2,c:'190,140,255'});moveEnt(e,dt);return;}
 if(e.prv){if(e.stun>0)e.stun-=dt;if(onG)enemyFric(e,dt,6);moveEnt(e,dt);return;}
 const TF=e.type==='boss'&&e.enr?.86:1;
 switch(e.type){
 case 'rslime':case 'slime':
  if(e.st==='chase'){
   e.face=toP;
   if(onG){enemyFric(e,dt,12);e.hopT-=dt;
    if(e.cd<=0&&d<2.7&&canA){e.st='wind';e.t=0;let tx=P.x+P.vx*.15,ty=P.y+P.vy*.15;const td=Math.hypot(tx-e.x,ty-e.y);if(td>2.4){tx=e.x+(tx-e.x)/td*2.4;ty=e.y+(ty-e.y)/td*2.4;}e.tx=tx;e.ty=ty;e.tg=addTG({type:'circle',x:tx,y:ty,r:.8,dur:.5,wk:1});}
    else if(e.hopT<=0&&pAlive){e.vz=165;e.vx=ux*e.spd;e.vy=uy*e.spd;e.hopT=.34;}
   }
  }else if(e.st==='wind'){enemyFric(e,dt,14);if(e.t>=.5){killTG(e);e.st='leap';e.t=0;const TT=.42;e.vz=GRAV*TT/2;e.vx=(e.tx-e.x)/TT;e.vy=(e.ty-e.y)/TT;sfx('jump');}}
  else if(e.st==='leap'){if(onG&&e.t>.08){e.st='rec';e.t=0;e.land=.3;enemyFric(e,1,99);
    if(Math.hypot(P.x-e.x,P.y-e.y)<.8+P.r)hurtPlayer(10*e.dm,e.x,e.y);
    FX.push({k:'ring',x:e.x,y:e.y,R:.9,t:0,dur:.25,c:'130,255,160'});if(e.type==='rslime')eZone(e.x,e.y,.9,3.2,'rust');dust(e.x,e.y,6,1.4);G.shake=Math.max(G.shake,2);sfx('land');}}
  else if(e.st==='rec'){enemyFric(e,dt,14);if(e.t>=.6){e.st='chase';e.cd=rnd(1,1.8);}}
  break;
 case 'grunt':
  if(e.st==='chase'){
   e.face=e.face+angD(e.face,toP)*Math.min(1,dt*10);
   if((d>1.05||!e.see)&&pAlive)steer(e,ux,uy,e.spd,dt);else steer(e,-uy*e.strafe,ux*e.strafe,.5,dt);
   if(e.cd<=0&&d<1.4&&canA){e.st='wind';e.t=0;e.face=toP;e.tg=addTG({type:'sector',x:e.x,y:e.y,face:toP,r:1.5,arc:1.0,dur:.42,own:e,wk:1});}
  }else if(e.st==='wind'){enemyFric(e,dt,12);if(e.t>=.42){killTG(e);e.st='swing';e.t=0;e.did=false;e.vx=Math.cos(e.face)*3.4;e.vy=Math.sin(e.face)*3.4;sfx('eswing');
    FX.push({k:'slash',own:e,x:e.x,y:e.y,z:16,face:e.face,over:1,e0:2.3,e1:-.4,R:1.25,t:0,act:.08,dur:.08,col:'255,120,90'});}}
  else if(e.st==='swing'){enemyFric(e,dt,10);if(!e.did&&e.t>=.04){e.did=true;if(inSector(P.x,P.y,e.x,e.y,e.face,1.5,1.0,P.r))hurtPlayer(9*e.dm,e.x,e.y);}
    if(e.t>=.14){e.st='rec';e.t=0;}}
  else if(e.st==='rec'){enemyFric(e,dt,10);if(e.t>=.55){e.st='chase';e.cd=rnd(.7,1.3);}}
  break;
 case 'caster':
  e.z=Math.max(e.z,0);
  if(e.st==='chase'){
   e.face=e.face+angD(e.face,toP)*Math.min(1,dt*8);
   if(!pAlive)steer(e,0,0,0,dt);
   else if(!e.see)steer(e,ux,uy,e.spd,dt);else if(d<3.2)steer(e,-ux,-uy,e.spd,dt);else if(d>5.5)steer(e,ux,uy,e.spd,dt);else steer(e,-uy*e.strafe,ux*e.strafe,e.spd*.55,dt);
   if(Math.random()<dt*.4)e.strafe*=-1;
   if(e.cd<=0&&d<8.5&&canA){e.st='wind';e.t=0;e.face=toP;e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:8,w:.34,dur:.55,own:e});}
  }else if(e.st==='wind'){enemyFric(e,dt,12);if(e.t>=.55){killTG(e);e.st='rec';e.t=0;
    B.push({type:'orb',x:e.x+Math.cos(e.face)*.4,y:e.y+Math.sin(e.face)*.4,z:24,vx:Math.cos(e.face)*7.5,vy:Math.sin(e.face)*7.5,r:.18,dmg:8*e.dm,life:3,t:0});sfx('orb');}}
  else if(e.st==='rec'){enemyFric(e,dt,10);if(e.t>=.5){e.st='chase';e.cd=rnd(1.8,2.6);}}
  break;
 case 'bat':{ // 박쥐: 주인공 둘레를 맴돌다 짧은 예고 뒤 급강하
  if(e.st==='chase'){e.face=toP;e.oa=(e.oa==null?Math.atan2(-dy,-dx):e.oa)+dt*1.3*e.strafe;
   if(!e.see||!pAlive)steer(e,ux,uy,e.spd,dt,5);else{const tx=P.x+Math.cos(e.oa)*2.4,ty=P.y+Math.sin(e.oa)*2.4,ax=tx-e.x,ay=ty-e.y,l=Math.hypot(ax,ay)||1;steer(e,ax/l,ay/l,e.spd*Math.min(1,l/.8+.3),dt,5);}
   if(e.cd<=0&&d<3.8&&canA){e.st='wind';e.t=0;e.face=toP;e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:Math.min(4.4,d+1.1),w:.55,dur:.42,own:e});}}
  else if(e.st==='wind'){enemyFric(e,dt,12);if(e.t>=.42){killTG(e);e.st='dive';e.t=0;e.did=false;e.vx=Math.cos(e.face)*10.5;e.vy=Math.sin(e.face)*10.5;sfx('eswing');}}
  else if(e.st==='dive'){if(!e.did&&Math.hypot(P.x-e.x,P.y-e.y)<e.r+P.r+.12){e.did=true;hurtPlayer(7*e.dm,e.x,e.y,4);}if(e.t>=.34){e.st='rec';e.t=0;}}
  else if(e.st==='rec'){enemyFric(e,dt,5);if(e.t>=.5){e.st='chase';e.cd=rnd(1.3,2.1);}}
  break;}
 case 'hound':
 case 'wolf':{ // 늑대: 가까이 와서 옆으로 맴돌다 예고선 → 물어뜯기 돌진
  if(e.st==='chase'){e.face=e.face+angD(e.face,toP)*Math.min(1,dt*10);
   if(!pAlive)steer(e,0,0,0,dt);else if(d>2.6||!e.see)steer(e,ux,uy,e.spd,dt);else{const rr=(d-2.1)*.8;steer(e,-uy*e.strafe+ux*rr,ux*e.strafe+uy*rr,e.spd*.75,dt);}
   if(Math.random()<dt*.5)e.strafe*=-1;
   if(e.cd<=0&&d<3.5&&canA){e.st='wind';e.t=0;e.face=toP;e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:3.7,w:.7,dur:.42,own:e,wk:1});}}
  else if(e.st==='wind'){enemyFric(e,dt,12);if(e.t>=.42){killTG(e);e.st='swing';e.t=0;e.did=false;e.vx=Math.cos(e.face)*12;e.vy=Math.sin(e.face)*12;sfx('eswing');}}
  else if(e.st==='swing'){const f=Math.exp(-3.2*dt);e.vx*=f;e.vy*=f;if(!e.did&&Math.hypot(P.x-e.x,P.y-e.y)<e.r+P.r+.22){e.did=true;hurtPlayer(9*e.dm,e.x,e.y,5);}if(e.t>=.3){e.st='rec';e.t=0;}}
  else if(e.st==='rec'){enemyFric(e,dt,9);if(e.t>=.45){e.st='chase';e.cd=rnd(.9,1.5);}}
  break;}
 case 'shroom':{ // 버섯: 아장아장 다가와 부풀었다 포자 폭발(둘레 원)
  if(e.st==='chase'){e.face=toP;if(pAlive)steer(e,ux,uy,e.spd*(.6+.4*Math.abs(Math.sin(T*5+e.seed))),dt);else steer(e,0,0,0,dt);
   if(e.cd<=0&&d<2.3&&canA){e.st='wind';e.t=0;e.tg=addTG({type:'circle',x:e.x,y:e.y,r:1.7,dur:.62,own:e});}}
  else if(e.st==='wind'){enemyFric(e,dt,14);if(e.t>=.62){killTG(e);e.st='rec';e.t=0;sfx('land');G.shake=Math.max(G.shake,2.5);FX.push({k:'ring',x:e.x,y:e.y,R:1.7,t:0,dur:.3,c:'240,200,140'});
    for(let i=0;i<22;i++){const a=rnd(0,TAU),v=rnd(1.2,3.6);addP({kind:'dust',x:e.x,y:e.y,z:rnd(6,20),vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:rnd(10,50),g:10,dur:rnd(.5,.9),s:rnd(5,9),fr:3});}
    if(Math.hypot(P.x-e.x,P.y-e.y)<1.7+P.r&&P.z<18)hurtPlayer(9*e.dm,e.x,e.y,5);}}
  else if(e.st==='rec'){enemyFric(e,dt,10);if(e.t>=.75){e.st='chase';e.cd=rnd(1.5,2.3);}}
  break;}
 case 'vine':{ // 가시 덩굴: 뿌리박고 가시 3발(부채꼴), 가까이 오면 휘감기(둘레 원)
  e.vx=e.vy=0;
  if(e.st==='chase'){e.face=e.face+angD(e.face,toP)*Math.min(1,dt*6);
   if(e.cd<=0&&canA&&d<1.9){e.st='wW';e.t=0;e.tg=addTG({type:'circle',x:e.x,y:e.y,r:1.65,dur:.48,own:e,wk:1});}
   else if(e.cd<=0&&canA&&d<8.5){e.st='wind';e.t=0;e.face=toP;e.tgs=[-.3,0,.3].map(o=>addTG({type:'line',x:e.x,y:e.y,face:toP+o,len:7,w:.26,dur:.56,own:e}));}}
  else if(e.st==='wind'){if(e.t>=.56){(e.tgs||[]).forEach(g=>g.dead=true);e.tgs=null;e.st='rec';e.t=0;sfx('throw');
    for(const o of[-.3,0,.3]){const a=e.face+o;B.push({type:'thorn',x:e.x+Math.cos(a)*.4,y:e.y+Math.sin(a)*.4,z:20,vx:Math.cos(a)*8.6,vy:Math.sin(a)*8.6,r:.15,dmg:7*e.dm,life:1.2,t:0,face:a});}}}
  else if(e.st==='wW'){if(e.t>=.48){killTG(e);e.st='rec';e.t=0;e.wh=.25;sfx('eswing');G.shake=Math.max(G.shake,3);FX.push({k:'ring',x:e.x,y:e.y,R:1.65,t:0,dur:.25,c:'150,220,110'});dust(e.x,e.y,6,1.4);
    if(Math.hypot(P.x-e.x,P.y-e.y)<1.65+P.r&&P.z<20)hurtPlayer(10*e.dm,e.x,e.y,7);}}
  else if(e.st==='rec'){if(e.t>=.6){e.st='chase';e.cd=rnd(1.5,2.3);}}
  if(e.st!=='wind'&&e.tgs){e.tgs.forEach(g=>g.dead=true);e.tgs=null;}
  break;}
 case 'knight':{ // 방패병: 방패를 앞세워 천천히 → 가까우면 방패 치기, 중간 거리면 돌진
  if(e.st==='chase'){e.face=e.face+angD(e.face,toP)*Math.min(1,dt*4.5);
   if(!pAlive)steer(e,0,0,0,dt);else if(d>1.2||!e.see)steer(e,ux,uy,e.spd,dt);else steer(e,0,0,0,dt);
   if(e.cd<=0&&canA){if(d<1.7){e.st='wind';e.t=0;e.face=toP;e.tg=addTG({type:'sector',x:e.x,y:e.y,face:toP,r:1.75,arc:.8,dur:.55,own:e,wk:1});}
    else if(d>2.6&&d<5.2&&Math.random()<dt*2.2){e.st='chW';e.t=0;e.face=toP;e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:5,w:.95,dur:.62,own:e});}}}
  else if(e.st==='wind'){enemyFric(e,dt,12);if(e.t>=.55){killTG(e);e.st='swing';e.t=0;e.did=false;e.vx=Math.cos(e.face)*6;e.vy=Math.sin(e.face)*6;sfx('swingC');}}
  else if(e.st==='swing'){enemyFric(e,dt,8);if(!e.did&&e.t>=.05){e.did=true;if(inSector(P.x,P.y,e.x,e.y,e.face,1.75,.8,P.r))hurtPlayer(12*e.dm,e.x,e.y,8);}if(e.t>=.18){e.st='rec';e.t=0;}}
  else if(e.st==='chW'){enemyFric(e,dt,12);if(e.t>=.62){killTG(e);e.st='rush';e.t=0;e.did=false;sfx('dash');}}
  else if(e.st==='rush'){e.vx=Math.cos(e.face)*9.5;e.vy=Math.sin(e.face)*9.5;if(Math.random()<.4)dust(e.x,e.y,1,.6);
   if(!e.did&&Math.hypot(P.x-e.x,P.y-e.y)<e.r+P.r+.18){e.did=true;hurtPlayer(13*e.dm,e.x,e.y,9);}if(e.t>=.5){e.st='rec';e.t=0;}}
  else if(e.st==='rec'){enemyFric(e,dt,9);if(e.t>=.7){e.st='chase';e.cd=rnd(1,1.6);}}
  break;}
 case 'archer':{ // 석궁병: 거리 두고 옆걸음, 조준선 → 빠른 화살(세 번째마다 3연발)
  if(e.st==='chase'){e.face=e.face+angD(e.face,toP)*Math.min(1,dt*8);
   if(!pAlive)steer(e,0,0,0,dt);else if(!e.see)steer(e,ux,uy,e.spd,dt);else if(d<3.6)steer(e,-ux,-uy,e.spd,dt);else if(d>6.8)steer(e,ux,uy,e.spd,dt);else steer(e,-uy*e.strafe,ux*e.strafe,e.spd*.5,dt);
   if(Math.random()<dt*.4)e.strafe*=-1;
   if(e.cd<=0&&d<9.5&&canA){e.st='wind';e.t=0;e.face=toP;e.shN=(e.shN||0)+1;const o=e.shN%3===0?[-.2,0,.2]:[0];e.sho=o;e.tgs=o.map(q=>addTG({type:'line',x:e.x,y:e.y,face:toP+q,len:9,w:.2,dur:.6,own:e}));}}
  else if(e.st==='wind'){enemyFric(e,dt,12);if(e.t>=.6){(e.tgs||[]).forEach(g=>g.dead=true);e.tgs=null;e.st='rec';e.t=0;sfx('bolt');
    for(const q of e.sho||[0]){const a=e.face+q;B.push({type:'arrow',x:e.x+Math.cos(a)*.35,y:e.y+Math.sin(a)*.35,z:22,vx:Math.cos(a)*13,vy:Math.sin(a)*13,r:.13,dmg:8*e.dm,life:1,t:0,face:a});}}}
  else if(e.st==='rec'){enemyFric(e,dt,10);if(e.t>=.45){e.st='chase';e.cd=rnd(1.4,2.1);}}
  if(e.st!=='wind'&&e.tgs){e.tgs.forEach(g=>g.dead=true);e.tgs=null;}
  break;}
 case 'rguard':case 'wraith':case 'sentry':case 'lsword':case 'ember':case 'mgolem':case 'fhammer':UPD34[e.type](e,dt,d,toP,ux,uy,canA,pAlive);break;
 case 'boss': updBoss(e,dt,d,toP,ux,uy,TF,pAlive);break;
 case 'rose': updRose(e,dt,d,toP,canA);break;
 case 'larmor': updLarmor(e,dt,d,toP,ux,uy,canA,pAlive);break;
 case 'garg': updGarg(e,dt,d,toP,ux,uy,canA,pAlive);break;
 case 'mage': updMage(e,dt,d,toP,ux,uy,canA,pAlive);break;
 }
 const sl=e.slow>0?(e.type==='boss'?.82:.55):1;e.vx*=sl;e.vy*=sl;const hit=moveEnt(e,dt);e.vx/=sl;e.vy/=sl;
 if(e.type==='boss'&&e.st==='ch'&&hit&&e.t>.08){e.st='dizzy';e.t=0;G.shake=Math.max(G.shake,11);sfx('slam');debris(e.x+Math.cos(e.face)*.7,e.y+Math.sin(e.face)*.7,14);e.vx=-Math.cos(e.face)*3;e.vy=-Math.sin(e.face)*3;}
}
// 돌 간수(14차): 내려찍기·팔 휘두르기(가까이) / 돌진·바위 투척·지면 파동·바위 가시 줄(멀리) / 절반 아래(분노) 낙석 추가, 돌진 두 번·파동 3겹·가시 세 줄
// 예고는 짧고 빠르게. 공격 중엔 슈퍼아머(외곽선 반짝), 회복(…R) 동안은 틈
// 28차: 보스 존재감 — 걸을 때 발 구름(먼지·흔들림) + 떠다니는 입자(돌가루·결정 빛 / 꽃잎 / 달빛·깃털)
function bossAmb(e,dt){if(e.dead)return;const k=e.bk,st=BALI[e.st]||e.st,R=Math.random;
 if(st==='chase'&&Math.hypot(e.vx,e.vy)>.3){const ph=T*(k==='thorn'?5:k==='king'?5.4:6),dx=Math.cos(e.face),dy=Math.sin(e.face);
  for(const sd of[1,-1]){const c=Math.cos(ph+(sd>0?0:Math.PI)),key=sd>0?'_f1':'_f2';if(e[key]>0&&c<=0){dust(e.x-dy*.34*sd,e.y+dx*.34*sd,k==='stone'?6:4,1.1);if(k!=='thorn')G.shake=Math.max(G.shake,k==='stone'?2.2:1.2);}e[key]=c;}}
 if(k==='stone'){if(R()<dt*5)addP({kind:'mote',x:e.x+rnd(-.5,.5),y:e.y+rnd(-.45,.1),z:rnd(75,115),vz:rnd(14,30),g:0,dur:rnd(.8,1.4),s:rnd(1.6,2.6),c:'176,140,255'});
  if(R()<dt*3)addP({kind:'dust',x:e.x+rnd(-.5,.5),y:e.y+rnd(-.3,.3),z:rnd(30,80),vz:-rnd(5,20),g:60,dur:rnd(.5,.9),s:rnd(2,3.5)});
  if(R()<dt*2.5)addP({kind:'mote',x:e.x+rnd(-.2,.2),y:e.y+.3,z:rnd(40,60),vx:rnd(-.4,.4),vy:rnd(-.2,.2),vz:rnd(10,30),g:0,dur:rnd(.5,.9),s:rnd(1.4,2.2),c:'255,170,80'});}
 else if(k==='thorn'){if(R()<dt*3.5)addP({kind:'petal',x:e.x+rnd(-.6,.6),y:e.y+rnd(-.4,.3),z:rnd(60,110),vx:rnd(-.5,.5),vy:rnd(-.2,.3),vz:rnd(-10,10),g:30,dur:rnd(1.2,1.8),c:R()<.7?'224,71,95':'255,122,138',ph:rnd(0,9),fr:1});
  if(R()<dt*3)addP({kind:'mote',x:e.x+rnd(-.6,.6),y:e.y+rnd(-.4,.3),z:rnd(10,70),vz:rnd(10,25),g:0,dur:rnd(.8,1.3),s:rnd(1.4,2.2),c:'166,255,184'});}
 else if(k==='belian'){if(R()<dt*10){const q=e._eye||[e.x,e.y,90];addP({kind:'tw',x:q[0]+rnd(-.22,.22),y:q[1]+rnd(-.15,.15),z:q[2]+rnd(6,18),vx:rnd(-.2,.2),vy:rnd(-.2,.2),vz:rnd(30,70),g:0,dur:rnd(.4,.8),s:rnd(1.6,2.8),c:R()<.6?BLC:BLC2});}
  if(R()<dt*6)addP({kind:'mote',x:e.x+rnd(-.8,.8),y:e.y+rnd(-.5,.3),z:rnd(0,30),vz:rnd(15,40),g:0,dur:rnd(.9,1.5),s:rnd(1.8,3),c:R()<.5?'60,20,70':BLC2});}
 else if(k==='guard'){if(R()<dt*4)addP({kind:'mote',x:e.x+rnd(-.6,.6),y:e.y+rnd(-.4,.3),z:rnd(20,90),vz:rnd(-8,4),g:0,dur:rnd(1,1.6),s:rnd(1.4,2.2),c:R()<.6?'176,104,56':'214,140,90'});}
 else if(k==='vulca'){if(R()<dt*8){const q=e._core||[e.x,e.y,60];addP({kind:'mote',x:q[0]+rnd(-.3,.3),y:q[1]+rnd(-.2,.2),z:q[2]+rnd(-6,10),vx:rnd(-.3,.3),vy:rnd(-.3,.3),vz:rnd(30,70),g:0,dur:rnd(.4,.8),s:rnd(1.6,2.6),c:R()<.6?'255,140,50':'255,220,140'});}}
 else if(k==='king'){if(R()<dt*5)addP({kind:'mote',x:e.x+rnd(-.7,.7),y:e.y+rnd(-.5,.3),z:rnd(5,90),vz:rnd(15,35),g:0,dur:rnd(.9,1.5),s:rnd(1.6,2.6),c:R()<.6?'176,140,255':'143,227,255'});
  if(R()<dt*1.2)addP({kind:'feath',x:e.x+rnd(-.8,.8),y:e.y+rnd(-.5,.3),z:rnd(80,120),vx:rnd(-.4,.4),vy:rnd(-.2,.2),vz:-rnd(5,15),g:20,dur:rnd(1.4,2),c:'230,236,247',ph:rnd(0,9),fr:1});}}
function updBoss(e,dt,d,toP,ux,uy,TF,pAlive){
 bossAmb(e,dt);
 if(e.st==='intro'){enemyFric(e,dt,10);e.face=e.face+angD(e.face,toP)*Math.min(1,dt*2);return;}
 if(String(e.st).startsWith('ult')){enemyFric(e,dt,14);e.face=e.face+angD(e.face,toP)*Math.min(1,dt*2);return;}
 if(buCan(e)&&['chase','slamR','swR','chR','thR','qkR','spR','rfR','lpR','tpE','dizzy'].includes(e.st)){bossUltStart(e);return;}
 if(e.bk==='belian'){bossPhase(e);if(e.ph>=2){dt*=1.2;e.cd-=dt*.2;}if(updBelian(e,dt,d,toP,ux,uy,TF,pAlive))return;}
 bossPhase(e);if(e.ph>=2){dt*=1.25;e.cd-=dt*.2;} // 31차: 25% 아래 광폭화 = 이동·공격 25% 빠름
 if(bossX(e,dt,d,toP,ux,uy,TF,pAlive))return;
 if(!e.enr&&e.hp<e.max*.5){e.enr=true;G.pend+=0;spawnWave(rmap(['slime','slime','grunt'],G.room));G.shake=Math.max(G.shake,8);FX.push({k:'ring',x:e.x,y:e.y,R:3.5,t:0,dur:.5,c:'255,110,80'});sfx('bRoar');}
 if(e.bk==='thorn'&&updThorn(e,dt,d,toP,ux,uy,TF,pAlive))return;
 if(e.bk==='king'&&updKing(e,dt,d,toP,ux,uy,TF,pAlive))return;
 if(e.bk==='guard'&&updGuard(e,dt,d,toP,ux,uy,TF,pAlive))return;
 if(e.bk==='vulca'&&updVulca(e,dt,d,toP,ux,uy,TF,pAlive))return;
 const sp=(st,o)=>{e.st=st;e.t=0;if(o)Object.assign(e,o);};
 // 15차: 예고 시간(W) 늘림 — 범위가 나온 뒤 피할 틈을 조금 더. 근거리 캐릭터 기준으로 맞춤
 const WT={slam:.82,sweep:.7,charge:.74,quake:.62,spikes:.6,rockfall:.66,throw:.64,leap:.55,tp:.42};
 switch(e.st){
 case 'chase':
  e.face=e.face+angD(e.face,toP)*Math.min(1,dt*4);
  if(pAlive)steer(e,ux,uy,e.spd,dt,4);else steer(e,0,0,0,dt,4);
  e.farT=d>5?(e.farT||0)+dt:0; // 멀리서 오래 때리면 이동기로 붙음
  if(e.cd<=0&&pAlive){let p;
   const mv=e.lastP!=='leap'&&e.lastP!=='tp'&&(d>6.2||e.farT>2.2)&&(e.farT>2.2||Math.random()<.65);
   if(mv)p=e.enr&&Math.random()<.5?'tp':'leap';
   else if(d<2.7)p=e.lastP==='slam'?'sweep':e.lastP==='sweep'?'slam':(Math.random()<.5?'slam':'sweep');
   else{const o=['charge','throw','quake','spikes'].concat(e.enr?['rockfall','spikes']:[]).filter(x=>x!==e.lastP);p=o[ri(0,o.length-1)];}
   e.lastP=p;e.t=0;e.chN=0;e.farT=0;
   if(p==='slam'){e.st='slamW';e.tg=addTG({type:'circle',x:e.x,y:e.y,r:2.4,dur:WT.slam*TF,own:e});sfx('bHuff');}
   else if(p==='sweep'){e.st='swW';e.face=toP;e.tg=addTG({type:'sector',x:e.x,y:e.y,face:toP,r:2.9,arc:2.2,dur:WT.sweep*TF,own:e});sfx('bHuff');}
   else if(p==='charge'){e.st='chW';e.face=toP;e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:9,w:1.5,dur:WT.charge*TF,own:e});sfx('bCharge');}
   else if(p==='quake'){e.st='qkW';sfx('bCharge');}
   else if(p==='spikes'){e.st='spW';e.face=toP;sfx('bHuff');}
   else if(p==='rockfall'){e.st='rfW';sfx('bRoar');}
   else if(p==='leap'){e.st='lpW';sfx('bCharge');}
   else if(p==='tp'){e.st='tpW';sfx('bBurrow');}
   else{e.st='thW';sfx('bCharge');}
  }
  break;
 case 'slamW':enemyFric(e,dt,10);if(e.t>=WT.slam*TF){killTG(e);sp('slamD');}break;
 case 'slamD':if(e.t>=.09){sp('slamR');G.shake=Math.max(G.shake,13);sfx('bSlam');FX.push({k:'ring',x:e.x,y:e.y,R:2.6,t:0,dur:.4,c:'255,170,110'});FX.push({k:'crack',x:e.x,y:e.y,R:2.2,t:0,dur:1.4,seed:Math.random()*99});debris(e.x,e.y,20);dustRing(e.x,e.y,16,2.6);
   if(Math.hypot(P.x-e.x,P.y-e.y)<2.4+P.r&&P.z<20)hurtPlayer(18*e.dm,e.x,e.y,9);}break;
 case 'slamR':enemyFric(e,dt,10);if(e.t>=.8*TF){e.st='chase';e.cd=rnd(.6,1.2)*TF;}break;
 // 팔 휘두르기: 앞쪽 넓은 부채꼴
 case 'swW':enemyFric(e,dt,10);if(e.t>=WT.sweep*TF){killTG(e);sp('sw',{did:false});sfx('bSwing');FX.push({k:'slash',own:e,x:e.x,y:e.y,z:30,face:e.face,h0:2.3,h1:-2.3,e0:.1,e1:.1,R:2.7,t:0,act:.14,dur:.16,col:'255,170,110'});}break;
 case 'sw':enemyFric(e,dt,10);if(!e.did&&e.t>=.06){e.did=true;G.shake=Math.max(G.shake,6);if(inSector(P.x,P.y,e.x,e.y,e.face,2.9,2.2,P.r)&&P.z<24)hurtPlayer(15*e.dm,e.x,e.y,11);wallArc(e.x,e.y,e.face-2.2,e.face+2.2,2.8,9,3);}
   if(e.t>=.2)sp('swR');break;
 case 'swR':enemyFric(e,dt,10);if(e.t>=.65*TF){e.st='chase';e.cd=rnd(.5,1)*TF;}break;
 case 'chW':enemyFric(e,dt,10);if(e.t>=WT.charge*TF){killTG(e);sp('ch',{did:false,stepT:0});sfx('bRush');}break;
 case 'ch':{e.vx=Math.cos(e.face)*11.5;e.vy=Math.sin(e.face)*11.5;if(Math.random()<.5)dust(e.x,e.y,1,.6);e.stepT-=dt;if(e.stepT<=0){e.stepT=.21;sfx('bStep');}
   if(!e.did&&Math.hypot(P.x-e.x,P.y-e.y)<e.r+P.r+.15){e.did=true;hurtPlayer(16*e.dm,e.x,e.y,10);}
   if(e.t>=.85){if(e.enr&&!e.chN){e.chN=1;e.face=toP;sp('chW');e.t=WT.charge*TF*.4;e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:9,w:1.5,dur:WT.charge*TF*.6,own:e});sfx('bHuff');}else sp('chR');}}break;
 case 'chR':enemyFric(e,dt,8);if(e.t>=.5*TF){e.st='chase';e.cd=rnd(.6,1.1)*TF;}break;
 case 'dizzy':enemyFric(e,dt,6);if(e.t>=1.15){e.st='chase';e.cd=rnd(.3,.7);}break;
 case 'thW':enemyFric(e,dt,10);e.face=e.face+angD(e.face,toP)*Math.min(1,dt*6);if(e.t>=WT.throw*TF){sp('thR');
   const n=e.enr?5:3;for(let i=0;i<n;i++){let tx=P.x+P.vx*.35,ty=P.y+P.vy*.35;if(i>0){const a=rnd(0,TAU),r=rnd(1,2.2);tx+=Math.cos(a)*r;ty+=Math.sin(a)*r;}
    tx=clamp(tx,1.3,G.map.w-1.3);ty=clamp(ty,1.3,G.map.h-1.3);const TT=.98+i*.07,z0=72;const tg=addTG({type:'circle',x:tx,y:ty,r:.8,dur:TT});
    B.push({type:'rock',x:e.x,y:e.y,z:z0,vx:(tx-e.x)/TT,vy:(ty-e.y)/TT,vz:(0-z0+.5*GRAV*TT*TT)/TT,r:.3,dmg:12*e.dm,life:TT+.2,t:0,tg,seed:e.bk==='thorn',dm:e.dm});}
   sfx('bThrow');}break;
 case 'thR':enemyFric(e,dt,10);if(e.t>=.6*TF){e.st='chase';e.cd=rnd(.7,1.3)*TF;}break;
 // 지면 파동: 발 구르기 → 바닥을 따라 퍼지는 충격 고리(대시·점프로 넘기). 고리 사이 간격·속도도 조금 여유 있게
 case 'qkW':enemyFric(e,dt,12);if(e.t>=WT.quake*TF)sp('qk',{qn:0});break;
 case 'qk':{const n=e.enr?3:2,iv=.4;while(e.qn<n&&e.t>=e.qn*iv){e.qn++;G.shake=Math.max(G.shake,8);sfx('bQuake');dustRing(e.x,e.y,12,1.8);debris(e.x,e.y,8);
    B.push({type:'qring',x:e.x,y:e.y,R:.6,spd:5.6,max:8.5,w:.5,dmg:11*e.dm,life:2.2,t:0,did:false,th:e.bk==='thorn'});}
   if(e.t>=(n-1)*iv+.25)sp('qkR');break;}
 case 'qkR':enemyFric(e,dt,10);if(e.t>=.75*TF){e.st='chase';e.cd=rnd(.6,1.1)*TF;}break;
 // 바위 가시 줄: 주먹으로 땅 → 주인공 쪽으로 가시가 차례로 솟음
 case 'spW':enemyFric(e,dt,12);e.face=e.face+angD(e.face,toP)*Math.min(1,dt*8);if(e.t>=WT.spikes*TF){sp('spR');G.shake=Math.max(G.shake,7);sfx('bSlam');debris(e.x+Math.cos(e.face)*.9,e.y+Math.sin(e.face)*.9,8);
   const lines=e.enr?[-.42,0,.42]:[0];for(const o of lines){const a=e.face+o;for(let i=0;i<10;i++){const r=1.3+i*.78,x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;if(solid(x,y))break;
     addTG({type:'circle',x,y,r:.5,dur:.4+i*.065,done:()=>rockSpike(x,y,10*e.dm,o===0,e.bk==='thorn')});}}}break;
 case 'spR':enemyFric(e,dt,10);if(e.t>=.85*TF){e.st='chase';e.cd=rnd(.6,1.1)*TF;}break;
 // 낙석(분노): 두 팔을 들고 포효 → 방 곳곳·주인공 주변에 돌이 떨어짐
 case 'rfW':enemyFric(e,dt,12);if(e.t>=WT.rockfall*TF){sp('rfR');G.shake=Math.max(G.shake,9);sfx('bSlam');
   const m=G.map,n=9;for(let i=0;i<n;i++){let tx,ty,k=0;do{if(i<3){const a=rnd(0,TAU),r=i===0?0:rnd(.8,1.8);tx=P.x+Math.cos(a)*r;ty=P.y+Math.sin(a)*r;}else{tx=rnd(1.5,m.w-1.5);ty=rnd(1.5,m.h-1.5);}k++;}while(k<20&&!walkable(tx,ty,.3));
    const TT=.92+i*.06,z0=320;if(e.bk==='thorn'){const dm=11*e.dm;addTG({type:'circle',x:tx,y:ty,r:.85,dur:TT,done:()=>thornBurst(tx,ty,dm)});FX.push({k:'uL',t:0,dur:TT,x:tx,y:ty,dy:()=>ty,draw:f=>SS.draw('tbud',f.x,f.y,-16*(1-f.t/f.dur)+2,T*2+f.x)});continue;}
    const tg=addTG({type:'circle',x:tx,y:ty,r:.85,dur:TT});B.push({type:'rock',x:tx,y:ty,z:z0,vx:0,vy:0,vz:(0-z0+.5*GRAV*TT*TT)/TT,r:.3,dmg:11*e.dm,life:TT+.2,t:0,tg,fall:1});}
   if(e.bk!=='thorn')setTimeout(()=>{if(G.state==='play')sfx('bFall');},250);else sfx('uVine');}break;
 case 'rfR':enemyFric(e,dt,10);if(e.t>=1*TF){e.st='chase';e.cd=rnd(.7,1.2)*TF;}break;
 // 15차 이동기 ① 도약 착지: 웅크림 → 높이 뛰어 주인공 근처로 → 착지 충격(멀리서 일방적으로 못 때리게)
 case 'lpW':enemyFric(e,dt,12);if(!e.lpOn){e.lpOn=1;
   // 도약 착지: 주인공이 움직이는 쪽 조금 앞, 걸을 수 있는 곳
   let tx=P.x+P.vx*.25,ty=P.y+P.vy*.25,k=0;while(k<14&&!walkable(tx,ty,.85)){const a=rnd(0,TAU),r=rnd(.4,1.6);tx=P.x+Math.cos(a)*r;ty=P.y+Math.sin(a)*r;k++;}if(!walkable(tx,ty,.85)){tx=P.x;ty=P.y;}
   e.lx0=e.x;e.ly0=e.y;e.lx1=tx;e.ly1=ty;e.face=Math.atan2(ty-e.y,tx-e.x);e.tg=addTG({type:'circle',x:tx,y:ty,r:2.1,dur:(WT.leap*TF+.72)});}
  if(e.t>=WT.leap*TF){sp('lp');sfx('bLeap');dustRing(e.x,e.y,12,1.6);G.shake=Math.max(G.shake,5);}break;
 case 'lp':{const LT=.72,k=Math.min(1,e.t/LT);e.x=lerp(e.lx0,e.lx1,k);e.y=lerp(e.ly0,e.ly1,k);e.z=170*4*k*(1-k);e.vz=0;e.vx=e.vy=0;
   if(k>=1){e.z=0;e.lpOn=0;sp('lpR');e.land=.28;killTG(e);G.shake=Math.max(G.shake,14);G.hs=Math.max(G.hs,.05);sfx('bLand');FX.push({k:'ring',x:e.x,y:e.y,R:2.4,t:0,dur:.4,c:'255,190,130'});FX.push({k:'crack',x:e.x,y:e.y,R:2,t:0,dur:1.3,seed:Math.random()*99});debris(e.x,e.y,18);dustRing(e.x,e.y,18,2.4);
    propsInArea(e.x,e.y,2,q=>hitProp(q,3));if(Math.hypot(P.x-e.x,P.y-e.y)<2.1+P.r&&P.z<22)hurtPlayer(15*e.dm,e.x,e.y,10);}}break;
 case 'lpR':enemyFric(e,dt,10);if(e.t>=.75*TF){e.st='chase';e.cd=rnd(.4,.8)*TF;}break;
 // 15차 이동기 ② 땅속 이동(분노): 몸이 흙먼지로 무너져 사라짐 → 주인공 발밑에 예고 → 솟아오르며 충격
 case 'tpW':enemyFric(e,dt,14);if(Math.random()<.6)dust(e.x+rnd(-.6,.6),e.y+rnd(-.4,.4),1,.8);if(e.t>=WT.tp*TF){sp('tp');e.hide=1;dustRing(e.x,e.y,16,1.8);debris(e.x,e.y,12);G.shake=Math.max(G.shake,6);}break;
 case 'tp':e.vx=e.vy=0;if(!e.tpS&&e.t>=.25){e.tpS=1;let tx=P.x+P.vx*.2,ty=P.y+P.vy*.2,k=0;while(k<14&&!walkable(tx,ty,.85)){const a=rnd(0,TAU),r=rnd(.3,1.4);tx=P.x+Math.cos(a)*r;ty=P.y+Math.sin(a)*r;k++;}if(!walkable(tx,ty,.85)){tx=e.x;ty=e.y;}
   e.tpx=tx;e.tpy=ty;e.tg=addTG({type:'circle',x:tx,y:ty,r:1.8,dur:.62});sfx('bBurrow');}
   if(e.tpS&&Math.random()<.5)dust(e.tpx+rnd(-.8,.8),e.tpy+rnd(-.5,.5),1,.7);
   if(e.tpS&&e.t>=.25+.62){killTG(e);e.x=e.tpx;e.y=e.tpy;e.hide=0;e.tpS=0;sp('tpE');e.vz=260;e.z=1;sfx('bSpike');G.shake=Math.max(G.shake,12);dustRing(e.x,e.y,18,2.2);debris(e.x,e.y,16);
    for(let i=0;i<6;i++){const a=i/6*TAU;rockSpike(e.x+Math.cos(a)*1.2,e.y+Math.sin(a)*1.2,0,false,e.bk==='thorn');}
    if(Math.hypot(P.x-e.x,P.y-e.y)<1.8+P.r&&P.z<22)hurtPlayer(14*e.dm,e.x,e.y,10);}break;
 case 'tpE':enemyFric(e,dt,10);if(e.t>=.85*TF&&e.z<=0){e.st='chase';e.cd=rnd(.5,.9)*TF;}break;
 }
}
// 바위 가시: 솟았다 가라앉는 돌기둥(FX spike) + 판정
// ===== 24차: 가시 간수 전용 패턴(돌 간수와 다른 세트) =====
// 가까이: 가시 채찍 휘두르기(긴 부채꼴, 분노 땐 되돌려 한 번 더)·덩굴 감옥·덩굴 잡아끌기 / 멀리: 뿌리 추적·씨앗 폭탄·꽃가루 구름·장미 포탑 소환·덩굴 감옥 / 분노: 가시 비
// 이동기: 뿌리 타고 이동(땅속 줄기가 지나가는 게 보임). 자세는 돌 간수 자세를 빌려 씀(BALI)
// ===== 31차: 보스 공통 행동 — 뒤로 빠져 원거리 · 수하 소환(지형지물 부수기/땅에서/마법진, 수하가 살아 있는 동안 무적) · 체력 70%·25% 외형 변화 · 25% 광폭화 =====
const BPC={stone:'255,150,70',thorn:'255,200,90',king:'190,150,255',belian:'240,90,200'},BPD={stone:['#a89cc0','#6a5a86','#3b3e62','#e8bb55'],thorn:['#6a4a30','#3d6a34','#c4475f','#a6e07a'],king:['#2a2840','#3b3e62','#e8bb55','#5a3f9a'],belian:['#261a32','#4a1048','#d04ab8','#160e1e']};
function bossPhase(e){const r=e.hp/e.max;if(!e.ph)e.ph=0;
 if(e.ph<1&&r<.7){e.ph=1;bossShatter(e,1);e.sumPend=1;}
 if(e.ph<2&&r<.25){e.ph=2;e.enr=true;e.spd*=1.25;bossShatter(e,2);e.sumPend=1;}
 if(e.ph>=2&&Math.random()<.5)addP({kind:'tw',x:e.x+rnd(-.6,.6),y:e.y+rnd(-.4,.4),z:rnd(10,60),vx:0,vy:0,vz:rnd(40,90),g:0,dur:rnd(.5,.9),s:rnd(2,3.4),c:Math.random()<.6?'255,80,50':'255,180,90'});
 else if(e.ph>=1&&Math.random()<.06)addP({kind:'chunk',x:e.x+rnd(-.4,.4),y:e.y+rnd(-.3,.3),z:rnd(40,70),vx:rnd(-1,1),vy:rnd(-1,1),vz:rnd(0,40),dur:.8,s:2,c:BPD[e.bk||'stone'][ri(0,2)],bounce:1});}
function bossShatter(e,n){const C=BPD[e.bk||'stone'];sfx('bRoar');sfx('break');G.shake=Math.max(G.shake,n>1?18:12);G.flash=Math.max(G.flash,n>1?.25:.12);
 for(let i=0;i<(n>1?30:20);i++){const a=rnd(0,TAU),sp=rnd(2,6);addP({kind:'chunk',x:e.x+Math.cos(a)*.4,y:e.y+Math.sin(a)*.4,z:rnd(30,70),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:rnd(80,220),dur:rnd(.9,1.5),s:rnd(2,4),c:C[i%C.length],bounce:1});}
 FX.push({k:'ring',x:e.x,y:e.y,R:3.2,t:0,dur:.5,c:n>1?'255,70,50':BPC[e.bk||'stone']});uDRing(e.x,e.y,3.6,n>1?'255,70,50':BPC[e.bk||'stone'],.5,3);sparks(e.x,e.y,40,20,n>1?'255,90,60':BPC[e.bk||'stone']);
 if(n>1){uLight(e.x,e.y,'255,60,40',3,.8);U.ca=Math.max(U.ca||0,.12);}}
function bossShieldHit(e,dx,dy){if(T-(e._shT||0)<.08)return;e._shT=T;deflect(e.x-dx*.6,e.y-dy*.6,e.z+34,-dx,-dy,true);e.shF=1;}
function bSpot(e,R0,R1){for(let i=0;i<30;i++){const a=rnd(0,TAU),r=rnd(R0,R1),x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;if(walkable(x,y,.4)&&Math.hypot(x-P.x,y-P.y)>1.6)return[x,y];}return[e.x+rnd(-1,1),e.y+rnd(-1,1)];}
// 보스마다 다른 행동: 돌 간수(뒤로 크게 도약 → 바위 포격 / 지형지물 부수기·땅에서 소환, 돌판 보호막 / 광폭: 연속 도약 내려찍기)
// 가시 간수(흙을 가르며 미끄러져 물러남 → 나선 가시 / 씨앗을 던져 수하가 자라남, 꽃봉오리 보호막 / 광폭: 장미 폭풍 회전)
// 몰락한 왕(그림자로 사라져 뒤에 나타남 → 초승달 검기 / 마법진 소환, 육각 보호막 / 광폭: 월광 연참 3번)
function kSmoke(x,y){dustRing(x,y,10,1.2);for(let i=0;i<16;i++){const a=rnd(0,TAU),s=rnd(.6,2.2);addP({kind:'tw',x:x+Math.cos(a)*.3,y:y+Math.sin(a)*.3,z:rnd(6,50),vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(10,60),g:0,dur:rnd(.4,.8),s:rnd(2,3.4),c:i%3?'120,80,200':'200,170,255'});}uLight(x,y,'150,110,240',1.6,.35);}
function bxShBreak(e){const bk=e.bk||'stone';G.shake=Math.max(G.shake,6);
 if(bk==='stone'){sfx('break');debris(e.x,e.y,16);for(let i=0;i<12;i++){const a=i/12*TAU;addP({kind:'chunk',x:e.x+Math.cos(a)*.9,y:e.y+Math.sin(a)*.9,z:rnd(20,60),vx:Math.cos(a)*rnd(2,4),vy:Math.sin(a)*rnd(2,4),vz:rnd(60,160),dur:1.1,s:rnd(2.5,4),c:BPD.stone[i%3],bounce:1});}}
 else if(bk==='thorn'){sfx('uPop');for(let i=0;i<24;i++){const a=rnd(0,TAU),s=rnd(1.5,4);addP({kind:'petal',x:e.x,y:e.y,z:rnd(20,60),vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(40,140),g:80,dur:rnd(.8,1.3),c:i%3?'255,140,170':'224,71,95',ph:rnd(0,9),fr:3});}FX.push({k:'ring',x:e.x,y:e.y,R:2,t:0,dur:.35,c:'255,150,180'});}
 else{sfx('uGlass');FX.push({k:'ring',x:e.x,y:e.y,R:2,t:0,dur:.35,c:'200,170,255'});sparks(e.x,e.y,40,18,'210,190,255');}}
function bxBack(e,toP){const bk=e.bk||'stone';e.bkA=Math.atan2(e.y-P.y,e.x-P.x);e.bx0=e.x;e.by0=e.y;e.t=0;e.vx=e.vy=0;
 if(bk==='thorn'){e.st='tBk';sfx('bBurrow');}
 else if(bk==='guard'){e.st='gBk';sfx('bStep');}
 else if(bk==='vulca'){e.st='vBk';sfx('bLeap');dustRing(e.x,e.y,10,1.4);}
 else if(bk==='king'){e.st='kBk';sfx('uGhost');kSmoke(e.x,e.y);e.hide=1;}
 else{e.st='xBk';sfx('bLeap');dustRing(e.x,e.y,10,1.4);}}
function kbNext(e){e.hide=1;kSmoke(e.x,e.y);sfx('uGhost');let q=null;const a0=rnd(0,TAU);
 for(let k=0;k<12&&!q;k++){const a=a0+k*.52,x=P.x+Math.cos(a)*3.2,y=P.y+Math.sin(a)*3.2;if(walkable(x,y,e.r*.8))q=[x,y];}
 e.kq=q||[e.x,e.y];e.st='kbT';e.t=0;e.vx=e.vy=0;}
function segD(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1,k=clamp(((px-ax)*dx+(py-ay)*dy)/l,0,1);return Math.hypot(px-ax-dx*k,py-ay-dy*k);}
function bossX(e,dt,d,toP,ux,uy,TF,pAlive){const bk=e.bk||'stone';
 if(e.shd){e.shF=Math.max(0,(e.shF||0)-dt*4);if(!(e.shdHold>T)&&(!e.shd.some(q=>!q.dead&&E.includes(q))||T-e.shdT>24)){e.shd=null;bxShBreak(e);}}
 const sp=(st)=>{e.st=st;e.t=0;},col=BPC[bk];
 if(e.st==='chase'&&pAlive&&e.cd<=0&&!e.hide){
  if(e.sumPend&&!e.shd){e.sumPend=0;bxSum(e);return true;}
  if(e.ph>=1&&!e.shd&&T-(e.sumT||0)>28&&Math.random()<.3){bxSum(e);return true;}
  if(d<3.6&&e.lastX!=='back'&&Math.random()<.32){e.lastX='back';bxBack(e,toP);return true;}
  if(e.ph>=2&&e.lastX!=='bers'&&Math.random()<.3){e.lastX='bers';e.bjN=0;sfx('bRoar');G.shake=Math.max(G.shake,8);FX.push({k:'ring',x:e.x,y:e.y,R:2.6,t:0,dur:.4,c:'255,70,50'});
   if(bk==='thorn'){sp('tRsW');addTG({type:'circle',x:e.x,y:e.y,r:2.5,dur:.6*TF,own:e});}else if(bk==='king')sp('kbW');else if(bk==='guard')sp('gBrW');else if(bk==='vulca')sp('vBrW');else sp('xBrW');return true;}
  e.lastX='';return false;}
 switch(e.st){
 // ── 돌 간수: 뒤로 크게 도약 → 바위 포격
 case 'xBk':{const k=Math.min(1,e.t/.45);let tx=e.bx0+Math.cos(e.bkA)*3.4*eOut(k),ty=e.by0+Math.sin(e.bkA)*3.4*eOut(k);if(walkable(tx,ty,e.r*.8)){e.x=tx;e.y=ty;}e.vx=e.vy=0;e.z=Math.sin(k*PI_)*30;e.face=toP;
  if(k>=1){e.z=0;dustRing(e.x,e.y,12,1.6);debris(e.x,e.y,8);G.shake=Math.max(G.shake,7);sfx('bLand');sp('sbW');sfx('bCharge');}break;}
 case 'sbW':enemyFric(e,dt,12);e.face=toP;if(Math.random()<.4)debris(e.x+rnd(-.5,.5),e.y+rnd(-.3,.3),1);
  if(e.t>=.5*TF){sp('sbR');const n=e.ph>=2?5:3,a0=rnd(0,TAU);sfx('bThrow');G.shake=Math.max(G.shake,5);
   for(let i=0;i<n;i++){let tx=P.x+P.vx*.3,ty=P.y+P.vy*.3;if(i>0){const a=a0+i*TAU/(n-1),r=rnd(1.3,2.1);tx+=Math.cos(a)*r;ty+=Math.sin(a)*r;}
    tx=clamp(tx,1.3,G.map.w-1.3);ty=clamp(ty,1.3,G.map.h-1.3);const TT=.82+i*.13,z0=84,tg=addTG({type:'circle',x:tx,y:ty,r:1,dur:TT});
    B.push({type:'rock',x:e.x,y:e.y,z:z0,vx:(tx-e.x)/TT,vy:(ty-e.y)/TT,vz:(0-z0+.5*GRAV*TT*TT)/TT,r:.3,dmg:13*e.dm,life:TT+.2,t:0,tg,dm:e.dm});}}break;
 case 'sbR':enemyFric(e,dt,12);if(e.t>=.65){sp('xRec');e.cd=.9;}break;
 // ── 가시 간수: 흙을 가르며 미끄러져 물러남 → 나선 가시
 case 'tBk':{const k=Math.min(1,e.t/.5);let tx=e.bx0+Math.cos(e.bkA)*3.4*eOut(k),ty=e.by0+Math.sin(e.bkA)*3.4*eOut(k);if(walkable(tx,ty,e.r*.8)){e.x=tx;e.y=ty;}e.vx=e.vy=0;e.z=0;e.face=toP;
  dust(e.x,e.y,1,.9);if(Math.random()<.5)addP({kind:'tw',x:e.x+rnd(-.4,.4),y:e.y+rnd(-.3,.3),z:rnd(2,10),vx:0,vy:0,vz:rnd(20,50),g:40,dur:.4,s:2,c:'120,200,90'});
  if(k>=1){sp('tspW');addTG({type:'circle',x:e.x,y:e.y,r:1.3,dur:.5*TF,own:e});sfx('uVine');}break;}
 case 'tspW':enemyFric(e,dt,12);if(e.t>=.5*TF){sp('tsp');e.spA=toP;e.vN=0;}break;
 case 'tsp':enemyFric(e,dt,12);if(e.t>=e.vN*.07&&e.t<1.2){const arms=e.ph>=2?3:2;for(let j=0;j<arms;j++){const a=e.spA+e.vN*.3+j*TAU/arms;B.push({type:'thorn',x:e.x+Math.cos(a)*.6,y:e.y+Math.sin(a)*.6,z:24,vx:Math.cos(a)*6,vy:Math.sin(a)*6,r:.15,dmg:6*e.dm,life:1.5,t:0,face:a});}
   if(e.vN%3===0)sfx('throw');e.vN++;}
  if(e.t>=1.4){sp('xRec');e.cd=.9;}break;
 // ── 몰락한 왕: 그림자로 사라졌다가 물러난 자리에 나타남 → 초승달 검기
 case 'kBk':e.vx=e.vy=0;if(e.t>=.35){let q=null;for(const o of[0,.5,-.5,1,-1,1.6,-1.6]){const a=e.bkA+o,x=e.bx0+Math.cos(a)*3.4,y=e.by0+Math.sin(a)*3.4;if(walkable(x,y,e.r*.8)){q=[x,y];break;}}
   if(q){e.x=q[0];e.y=q[1];}e.hide=0;kSmoke(e.x,e.y);sfx('bLand');sp('xAim');const a0=Math.atan2(P.y-e.y,P.x-e.x);e.face=a0;const n=e.ph>=2?5:3;for(let i=0;i<n;i++)addTG({type:'line',x:e.x,y:e.y,face:a0+(i-(n-1)/2)*.3,len:10,w:.6,dur:.55*TF});sfx('bCharge');}break;
 case 'xAim':enemyFric(e,dt,12);if(e.t>=.55*TF){e.aimA=e.face;sp('xFire');e.vN=0;}break;
 case 'xFire':enemyFric(e,dt,12);if(e.t>=e.vN*.2&&e.vN<2){const n=e.ph>=2?5:3;for(let i=0;i<n;i++){const a=e.aimA+(i-(n-1)/2)*.3+(e.vN?.15:0);B.push({type:'bshot',look:'king',x:e.x+Math.cos(a)*.7,y:e.y+Math.sin(a)*.7,z:30,vx:Math.cos(a)*11,vy:Math.sin(a)*11,r:.3,dmg:10*e.dm,life:1.2,t:0,face:a});}
   e.vN++;sfx('uMoon');uLight(e.x,e.y,col,1.6,.3);}
  if(e.t>=.55){sp('xRec');e.cd=.9;}break;
 // ── 수하 소환(보스마다 방식·수하 다름)
 case 'xSmW':{enemyFric(e,dt,12);e.face=toP;const w=1.05*TF;
  if(e.sMode==='prop'&&e.sProp&&Math.random()<.5)sparks(e.sProp.x,e.sProp.y,24,2,col);
  if(bk==='thorn'&&Math.random()<.5)addP({kind:'petal',x:e.x+rnd(-.6,.6),y:e.y+rnd(-.4,.4),z:rnd(20,60),vx:rnd(-1,1),vy:rnd(-1,1),vz:rnd(20,60),g:40,dur:.8,c:'255,140,170',ph:rnd(0,9),fr:3});
  if(bk==='stone'&&Math.random()<.3)debris(e.x+rnd(-.8,.8),e.y+rnd(-.5,.5),1);
  if(e.t>=w){const C=e.sPts||[];if(e.sMode==='prop'&&e.sProp&&G.map.props.includes(e.sProp)){const q=e.sProp;hitProp(q,9e7);debris(q.x,q.y,16);dustRing(q.x,q.y,14,1.6);}
   const types=(bk==='guard'?['rguard','wraith','rguard','sentry']:bk==='vulca'?['lsword','ember','lsword','mgolem']:bk==='king'?['larmor','larmor','mage','larmor']:bk==='thorn'?['vine','wolf','shroom','wolf']:rmap(['grunt','slime','grunt','caster'],G.room)).slice(0,e.ph>=2?4:3);
   const L=[];e.shd=L;e.shdT=T;e.sumT=T;
   const spawn=(t,x,y)=>{const m=mkEnemy(t,x,y);if(e.sMode==='ground'){m.z=0;FX.push({k:'crack',x,y,R:1,t:0,dur:1,seed:Math.random()*99});debris(x,y,8);dustRing(x,y,10,1);}
    else if(e.sMode==='seed'){m.z=0;FX.push({k:'crack',x,y,R:.7,t:0,dur:.8,seed:Math.random()*99});dustRing(x,y,8,1);for(let k=0;k<10;k++)addP({kind:'tw',x,y,z:rnd(2,16),vx:rnd(-1.2,1.2),vy:rnd(-1.2,1.2),vz:rnd(40,90),g:60,dur:.6,s:2.2,c:k%2?'120,210,90':'255,140,170'});sfx('uVine');}
    else m.z=e.sMode==='prop'?40:60;m.bsum=1;m.cd=rnd(.8,1.4);E.push(m);L.push(m);sparks(x,y,20,10,col);};
   if(e.sMode==='seed'){e.shdHold=T+.9;sfx('bThrow');types.forEach((t,i)=>{const[x,y]=C[i]||bSpot(e,1.6,3.6),x0=e.x,y0=e.y,TT=.5+i*.06;
     const b=bfn({x:x0,y:y0,z:60,life:TT+.1,u:(b,dt)=>{const k=Math.min(1,b.t/TT);b.x=lerp(x0,x,k);b.y=lerp(y0,y,k);b.z=50*(1-k)+70*Math.sin(k*PI_);if(k>=1&&!b.done){b.done=1;b.life=0;spawn(t,x,y);}}});
     b.L=Lst=>Lst.push({d:b.y,f:()=>{shadow(b.x,b.y,.12,b.z,.3);SS.draw('tseed',b.x,b.y,b.z-8,b.t*9);}});});}
   else types.forEach((t,i)=>{const[x,y]=C[i]||bSpot(e,1.6,3.6);spawn(t,x,y);});
   sfx('bSlam');G.shake=Math.max(G.shake,9);FX.push({k:'ring',x:e.x,y:e.y,R:2.2,t:0,dur:.4,c:bk==='king'?'200,170,255':bk==='thorn'?'255,150,180':'200,190,220'});sp('xRec');e.cd=.8;}break;}
 // ── 광폭: 돌 간수 연속 도약 내려찍기
 case 'xBrW':enemyFric(e,dt,14);e.face=toP;if(e.t>=.55*TF)bxJump(e);break;
 case 'xBjW':enemyFric(e,dt,14);e.face=Math.atan2(e.jy-e.y,e.jx-e.x);if(e.t>=.45*TF){sp('xBj');e.bx0=e.x;e.by0=e.y;sfx('bLeap');}break;
 case 'xBj':{const k=Math.min(1,e.t/.32);e.x=lerp(e.bx0,e.jx,k);e.y=lerp(e.by0,e.jy,k);e.z=Math.sin(k*PI_)*60;e.vx=e.vy=0;
  if(k>=1){e.z=0;G.shake=Math.max(G.shake,14);sfx('bSlam');FX.push({k:'ring',x:e.x,y:e.y,R:1.9,t:0,dur:.35,c:'255,70,50'});FX.push({k:'crack',x:e.x,y:e.y,R:1.8,t:0,dur:1.2,seed:Math.random()*99});debris(e.x,e.y,14);dustRing(e.x,e.y,14,2);
   if(Math.hypot(P.x-e.x,P.y-e.y)<1.9+P.r&&P.z<24)hurtPlayer(14*e.dm,e.x,e.y,8);
   for(let i=0;i<8;i++){const a=i/8*TAU+e.bjN*.2;B.push({type:'bshot',look:'stone',x:e.x+Math.cos(a)*.8,y:e.y+Math.sin(a)*.8,z:16,vx:Math.cos(a)*7,vy:Math.sin(a)*7,r:.2,dmg:8*e.dm,life:.9,t:0,face:a});}
   e.bjN++;if(e.bjN<3)bxJump(e);else{sp('xRec');e.cd=1;}}break;}
 // ── 광폭: 가시 간수 장미 폭풍(제자리 회전, 둘레 가시 고리 + 가까이 있으면 베임)
 case 'tRsW':enemyFric(e,dt,14);e.face+=dt*4*(e.t/.6);if(e.t>=.6*TF){sp('tRs');e.vN=0;e.spA=rnd(0,TAU);sfx('bSwing');}break;
 case 'tRs':enemyFric(e,dt,12);e.face+=dt*14;
  for(let i=0;i<2;i++)addP({kind:'petal',x:e.x+rnd(-1.5,1.5),y:e.y+rnd(-1.2,1.2),z:rnd(10,50),vx:-Math.sin(e.face)*3,vy:Math.cos(e.face)*3,vz:rnd(10,50),g:40,dur:.7,c:Math.random()<.6?'255,140,170':'224,71,95',ph:rnd(0,9),fr:3});
  if(e.t>=e.vN*.35&&e.vN<7){for(let i=0;i<12;i++){const a=e.spA+e.vN*.13+i/12*TAU;B.push({type:'thorn',x:e.x+Math.cos(a)*.7,y:e.y+Math.sin(a)*.7,z:22,vx:Math.cos(a)*5.6,vy:Math.sin(a)*5.6,r:.15,dmg:6*e.dm,life:1.3,t:0,face:a});}
   FX.push({k:'ring',x:e.x,y:e.y,R:2.5,t:0,dur:.3,c:'255,120,150'});sfx('bSpike');G.shake=Math.max(G.shake,4);
   if(Math.hypot(P.x-e.x,P.y-e.y)<2.4+P.r&&P.z<24)hurtPlayer(7*e.dm,e.x,e.y,6);e.vN++;}
  if(e.t>=2.5){e.face=toP;sp('xRec');e.cd=1;}break;
 // ── 광폭: 몰락한 왕 월광 연참(사라졌다 주인공 둘레에 나타나 선 예고 → 돌진 베기, 3번 → 마지막 초승달 고리)
 case 'kbW':enemyFric(e,dt,14);e.face=toP;if(Math.random()<.5)addP({kind:'tw',x:e.x+rnd(-.5,.5),y:e.y+rnd(-.4,.4),z:rnd(10,60),vx:0,vy:0,vz:rnd(30,70),g:0,dur:.5,s:2.4,c:'190,150,255'});if(e.t>=.5*TF)kbNext(e);break;
 case 'kbT':e.vx=e.vy=0;if(e.t>=.2){const[x,y]=e.kq;e.x=x;e.y=y;e.hide=0;kSmoke(x,y);const a=Math.atan2(P.y-y,P.x-x);e.face=a;e.kA=a;addTG({type:'line',x,y,face:a,len:6.4,w:.9,dur:.42*TF,own:e});sp('kbA');sfx('bCharge');}break;
 case 'kbA':enemyFric(e,dt,14);if(e.t>=.42*TF){sp('kbD');e.bx0=e.x;e.by0=e.y;e.kHit=0;sfx('bRush');}break;
 case 'kbD':{const k=Math.min(1,e.t/.16),tx=e.bx0+Math.cos(e.kA)*6.4*k,ty=e.by0+Math.sin(e.kA)*6.4*k;if(walkable(tx,ty,e.r*.8)){e.x=tx;e.y=ty;}e.vx=e.vy=0;
  addP({kind:'tw',x:e.x,y:e.y,z:rnd(20,50),vx:0,vy:0,vz:10,g:0,dur:.35,s:3,c:'190,150,255'});
  if(!e.kHit&&P.z<24&&segD(P.x,P.y,e.bx0,e.by0,e.x,e.y)<.45+P.r){e.kHit=1;hurtPlayer(13*e.dm,e.x,e.y,7);}
  if(k>=1){G.shake=Math.max(G.shake,8);uDRing(e.x,e.y,1.4,col,.3,2);sfx('bSwing');e.bjN++;
   if(e.bjN<3)kbNext(e);else{for(let i=0;i<10;i++){const a=i/10*TAU;B.push({type:'bshot',look:'king',x:e.x+Math.cos(a)*.8,y:e.y+Math.sin(a)*.8,z:26,vx:Math.cos(a)*8,vy:Math.sin(a)*8,r:.3,dmg:9*e.dm,life:1.1,t:0,face:a});}sfx('uMoon');sp('xRec');e.cd=1;}}break;}
 case 'xRec':enemyFric(e,dt,10);if(e.t>=.5){sp('chase');}break;
 default:return false;}
 return true;}
function bxJump(e){e.st='xBjW';e.t=0;let x=P.x+P.vx*.25,y=P.y+P.vy*.25;if(!walkable(x,y,e.r*.8)){x=P.x;y=P.y;}e.jx=x;e.jy=y;e.tg=null;addTG({type:'circle',x,y,r:1.9,dur:.45});sfx('bHuff');}
function bxSum(e){e.st='xSmW';e.t=0;e.vx=e.vy=0;sfx('bRoar');const bk=e.bk||'stone',col=BPC[bk];let q=null,bd=6.5;
 if(bk==='stone')for(const o of (G.map.props||[]))if(o.hp<1e8){const dd=Math.hypot(o.x-e.x,o.y-e.y);if(dd<bd){bd=dd;q=o;}}
 e.sMode=bk==='king'||bk==='guard'?'circle':bk==='vulca'?'ground':bk==='thorn'?'seed':q&&Math.random()<.6?'prop':'ground';e.sProp=e.sMode==='prop'?q:null;e.sPts=[];
 const n=e.ph>=2?4:3;for(let i=0;i<n;i++)e.sPts.push(e.sMode==='prop'?[q.x+rnd(-.6,.6),q.y+rnd(-.6,.6)]:bSpot(e,1.8,3.8));
 if(e.sMode==='prop'&&!e.sPts.every(([x,y])=>walkable(x,y,.3)))e.sPts=e.sPts.map(()=>bSpot(e,1.6,3.4));
 for(const[x,y]of e.sPts){if(e.sMode==='circle')uRune(x,y,.95,col,1.15);else if(e.sMode==='ground')FX.push({k:'crack',x,y,R:.8,t:0,dur:1.1,seed:Math.random()*99});addTG({type:'circle',x,y,r:.6,dur:1.05});}
 if(bk==='king')uRune(e.x,e.y,1.6,col,1.2);else if(bk==='stone'){FX.push({k:'crack',x:e.x,y:e.y,R:1.6,t:0,dur:1.2,seed:Math.random()*99});dustRing(e.x,e.y,14,1.6);}
 else{FX.push({k:'ring',x:e.x,y:e.y,R:1.6,t:0,dur:.5,c:'255,150,180'});}}
function drawBShot(b){const sp=Math.hypot(b.vx,b.vy)||1,ux=b.vx/sp,uy=b.vy/sp,hd=iso(b.x,b.y,b.z),tl=iso(b.x-ux*.5,b.y-uy*.5,b.z);shadow(b.x,b.y,.1,b.z,.3);ctx.lineCap='round';
 if(b.look==='thorn'){ln(tl,hd,4,'#2f6a2a');ln(tl,hd,2,'#a6e07a');el(hd[0],hd[1],2.6,2.6,'#e0475f');}
 else if(b.look==='king'){const A=Math.atan2(hd[1]-tl[1],hd[0]-tl[0]);ctx.save();ctx.translate(hd[0],hd[1]);ctx.rotate(A);ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(140,100,255,.35)';ctx.beginPath();ctx.ellipse(-3,0,9,13,0,-1.35,1.35);ctx.ellipse(-7,0,7,11,0,1.35,-1.35,true);ctx.fill();ctx.globalCompositeOperation='source-over';ctx.fillStyle='#b090ff';ctx.beginPath();ctx.ellipse(-2,0,6,10,0,-1.3,1.3);ctx.ellipse(-5,0,5,8.5,0,1.3,-1.3,true);ctx.fill();ctx.fillStyle='#f0e8ff';ctx.beginPath();ctx.ellipse(-2,0,5,8,0,-1.1,1.1);ctx.ellipse(-3.5,0,4.5,7,0,1.1,-1.1,true);ctx.fill();ctx.restore();}
 else{ln(tl,hd,4,'rgba(255,150,70,.5)');ctx.fillStyle='#8a7ca8';ctx.beginPath();ctx.moveTo(hd[0]+ux*4,hd[1]+uy*3);ctx.lineTo(hd[0]-uy*3,hd[1]+ux*3);ctx.lineTo(hd[0]-ux*3,hd[1]-uy*2);ctx.lineTo(hd[0]+uy*3,hd[1]-ux*3);ctx.fill();ctx.fillStyle='#ffb070';ctx.fillRect(Math.round(hd[0]),Math.round(hd[1])-1,1,1);}}
// 외형 덧그림(빛 단계 SGLOW): 70% 아래 갈라진 틈에서 빛, 25% 아래 붉은 불꽃 기운, 수하가 있으면 육각 보호막
function bossPhaseGlow(e,cx,cy,cz,R){if(!SPR||CO||!(e.ph||e.shd))return;const m=ctx.getTransform(),pt=(x,y,z)=>{const[a,b]=iso(x,y,z);return[m.a*a+m.c*b+m.e,m.b*a+m.d*b+m.f];},C=pt(cx,cy,cz),sc=Math.hypot(m.a,m.b)||1,col=BPC[e.bk||'stone'],ph=e.ph||0,shd=!!e.shd,sf=e.shF||0,sd=e.seed||1;
 SGLOW.push((g,ox,oy)=>{const x=C[0]+ox,y=C[1]+oy,r=R*sc;g.save();g.globalCompositeOperation='lighter';
  if(ph>=1){g.lineCap='round';for(let i=0;i<5;i++){const a=sd*7+i*1.3,fl=.55+.45*Math.sin(T*(5+i)+i);g.strokeStyle=`rgba(${ph>=2?'255,90,60':col},${.75*fl})`;g.lineWidth=1.5;g.beginPath();let px=x+Math.cos(a)*r*.15,py=y-r*.2+Math.sin(a)*r*.25;g.moveTo(px,py);for(let k=0;k<4;k++){px+=Math.cos(a+k*.9*(i%2?1:-1))*r*.13;py+=Math.sin(a*1.7+k)*r*.12+r*.03;g.lineTo(px,py);}g.stroke();}}
  if(ph>=2){const gr=g.createRadialGradient(x,y,r*.2,x,y,r*1.15);gr.addColorStop(0,`rgba(255,60,40,${.16+.06*Math.sin(T*8)})`);gr.addColorStop(1,'rgba(255,40,30,0)');g.fillStyle=gr;g.beginPath();g.ellipse(x,y,r*1.15,r*1.35,0,0,TAU);g.fill();
   for(let i=0;i<9;i++){const k=(T*1.4+i*.37)%1,X=x+Math.sin(i*2.1+T*2)*r*.7,Y=y+r*.7-k*r*2;g.fillStyle=`rgba(255,${120+i*12},70,${.7*Math.sin(k*PI_)})`;g.fillRect(Math.round(X),Math.round(Y),2,3);}}
  if(shd&&e.bk==='stone'){g.globalCompositeOperation='source-over';const rr=r*1.15;for(let i=0;i<7;i++){const a=i/7*TAU+T*.7,X=x+Math.cos(a)*rr,Y=y+Math.sin(a)*rr*.9+Math.sin(T*3+i)*2,s=4+sf*2;g.fillStyle=i%2?'#8a7ca8':'#a89cc0';g.beginPath();g.moveTo(X-s,Y-s*.4);g.lineTo(X-s*.3,Y-s*1.1);g.lineTo(X+s,Y-s*.5);g.lineTo(X+s*.6,Y+s*.7);g.lineTo(X-s*.6,Y+s*.6);g.fill();g.fillStyle='#d8cfe8';g.fillRect(Math.round(X-s*.3),Math.round(Y-s*.8),2,1);g.fillStyle=`rgba(255,170,90,${.5+.3*Math.sin(T*5+i)})`;g.fillRect(Math.round(X),Math.round(Y),1,2);}g.globalCompositeOperation='lighter';g.strokeStyle=`rgba(255,160,90,${.18+sf*.4})`;g.lineWidth=1;g.beginPath();g.ellipse(x,y,rr,rr*.9,0,0,TAU);g.stroke();}
  else if(shd&&e.bk==='thorn'){g.globalCompositeOperation='source-over';const rr=r*1.05;for(let i=0;i<9;i++){const a=i/9*TAU+Math.sin(T*1.5)*.08,X=x+Math.cos(a)*rr*.75,Y=y+Math.sin(a)*rr*.85-r*.1;g.save();g.translate(X,Y);g.rotate(a+Math.PI/2);g.fillStyle=i%2?'rgba(255,140,170,.72)':'rgba(224,71,95,.72)';g.beginPath();g.ellipse(0,0,rr*.32,rr*.6+sf*3,0,0,TAU);g.fill();g.fillStyle='rgba(255,220,230,.8)';g.fillRect(-1,-Math.round(rr*.45),2,2);g.restore();}g.globalCompositeOperation='lighter';g.fillStyle=`rgba(255,150,190,${.1+sf*.25})`;g.beginPath();g.ellipse(x,y-r*.1,rr,rr*1.05,0,0,TAU);g.fill();}
  else if(shd){const rr=r*1.2,a0=.25+.15*Math.sin(T*4)+sf*.4;g.strokeStyle=`rgba(200,235,255,${a0})`;g.lineWidth=1.5;g.beginPath();for(let i=0;i<=6;i++){const a=i/6*TAU+T*.4;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr*1.15);}g.stroke();
   g.fillStyle=`rgba(160,210,255,${.08+sf*.2})`;g.fill();for(let i=0;i<6;i++){const a=i/6*TAU+T*.4;g.fillStyle=`rgba(230,245,255,${a0+.2})`;g.fillRect(Math.round(x+Math.cos(a)*rr)-1,Math.round(y+Math.sin(a)*rr*1.15)-1,2,2);}}
  g.restore();});}
const BALI={xBk:'lp',xAim:'thW',xFire:'thR',xSmW:'rfW',xBrW:'rfW',xBjW:'lpW',xBj:'lp',xRec:'slamR',sbW:'thW',sbR:'thR',tBk:'chW',tspW:'spW',tsp:'spR',tRsW:'swW',tRs:'sw',kBk:'lpW',kbW:'slamW',kbT:'lpW',kbA:'chW',kbD:'sw',twW:'swW',tw:'sw',twR:'swR',tcW:'spW',tcR:'spR',tlW:'chW',tl:'sw',tlS:'slamW',tlD:'slamD',tlR:'slamR',toW:'spW',toR:'spR',tsW:'qkW',tsR:'qkR',tuW:'thW',tuR:'thR',trW:'rfW',trR:'rfR',rtW:'tpW',rt:'tp',rtE:'tpE'};
function bfn(o){const b=Object.assign({type:'bfn',t:0,life:99,x:0,y:0,z:0},o);B.push(b);return b;}
function thornNeedle(x,y,z,c){const a=iso(x,y,z+20),b=iso(x,y,z);ctx.lineCap='round';ln(a,b,3.6,'#2a4a22');ln(a,b,1.6,c||'#8fd06a');el(b[0],b[1],1.4,1.4,'#f4f0e0');}
function walkNear(x,y,r0,r1,k){for(let i=0;i<(k||16);i++){const a=rnd(0,TAU),r=rnd(r0,r1),tx=x+Math.cos(a)*r,ty=y+Math.sin(a)*r;if(walkable(tx,ty,.45))return[tx,ty];}return null;}
function updThorn(e,dt,d,toP,ux,uy,TF,pAlive){
 const sp=(st,o)=>{e.st=st;e.t=0;if(o)Object.assign(e,o);},fin=cd=>{e.st='chase';e.t=0;e.cd=cd*TF;};
 e.turT=(e.turT||0)-dt;
 switch(e.st){
 case 'chase':{
  e.face=e.face+angD(e.face,toP)*Math.min(1,dt*4);
  if(pAlive)steer(e,ux,uy,e.spd*(d<2.2?.45:1),dt,4);else steer(e,0,0,0,dt,4);
  e.farT=d>5?(e.farT||0)+dt:0;
  if(e.cd>0||!pAlive)return true;
  let p;const mv=e.lastP!=='rt'&&(d>6.2||e.farT>2.2)&&(e.farT>2.2||Math.random()<.65);
  if(mv)p='rt';
  else if(d<3.4){const o=['whip','whip','cage','pull'].filter(x=>x!==e.lastP);p=o[ri(0,o.length-1)];}
  else{const tur=E.filter(q=>q.sum===e&&!q.dead).length,o=['pull','roots','seed','pollen','cage'].concat(tur<2&&e.turT<=0?['turret','turret']:[]).concat(e.enr?['rain','roots','rain']:[]).filter(x=>x!==e.lastP);p=o[ri(0,o.length-1)];}
  if(e.forceP){p=e.forceP;e.forceP=null;}
  e.lastP=p;e.farT=0;e.t=0;
  if(p==='whip'){e.face=toP;e.wn=0;sp('twW');e.tg=addTG({type:'sector',x:e.x,y:e.y,face:toP,r:4.3,arc:1.15,dur:.66*TF,own:e});sfx('bHuff');}
  else if(p==='cage'){sp('tcW');thornCage(e);sfx('bHuff');}
  else if(p==='pull'){e.face=toP;sp('tlW');e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:8.5,w:.8,dur:.6*TF,own:e});sfx('bCharge');}
  else if(p==='roots'){e.face=toP;sp('toW');sfx('bHuff');}
  else if(p==='seed'){e.st='thW';sfx('bCharge');}
  else if(p==='pollen'){sp('tsW');sfx('bCharge');}
  else if(p==='turret'){sp('tuW');sfx('bCharge');}
  else if(p==='rain'){sp('trW');sfx('bRoar');}
  else sp('rtW');
  return true;}
 // 가시 채찍: 긴 부채꼴(r 4.3), 채찍 모델이 실제로 앞으로 휘어짐. 분노 땐 반대로 한 번 더
 case 'twW':enemyFric(e,dt,10);if(e.t>=.66*TF*(e.wn?.6:1)){killTG(e);const s=e.wn?-1:1;sp('tw',{did:false});sfx('bSwing');
   FX.push({k:'slash',own:e,x:e.x,y:e.y,z:24,face:e.face,h0:1.2*s,h1:-1.2*s,e0:.1,e1:.1,R:4.1,t:0,act:.14,dur:.18,col:'150,230,110'});}return true;
 case 'tw':enemyFric(e,dt,10);if(!e.did&&e.t>=.07){e.did=true;G.shake=Math.max(G.shake,7);
   if(inSector(P.x,P.y,e.x,e.y,e.face,4.3,1.15,P.r)&&P.z<24)hurtPlayer(14*e.dm,e.x,e.y,10);wallArc(e.x,e.y,e.face-1.15,e.face+1.15,4.1,9,3);
   for(let i=0;i<14;i++){const a=e.face+rnd(-1.15,1.15),r=rnd(1.5,4.1);addP({kind:'tw',x:e.x+Math.cos(a)*r,y:e.y+Math.sin(a)*r,z:rnd(4,20),vx:Math.cos(a)*1.5,vy:Math.sin(a)*1.5,vz:rnd(20,60),g:60,dur:.5,s:2.4,c:Math.random()<.5?'150,230,110':'255,120,150'});}}
  if(e.t>=.22){if(e.enr&&!e.wn){e.wn=1;e.face=Math.atan2(P.y-e.y,P.x-e.x);sp('twW');e.tg=addTG({type:'sector',x:e.x,y:e.y,face:e.face,r:4.3,arc:1.15,dur:.4*TF,own:e});sfx('bHuff');}else sp('twR');}return true;
 case 'twR':enemyFric(e,dt,10);if(e.t>=.7*TF)fin(rnd(.5,1));return true;
 // 덩굴 감옥: 주인공 둘레에 가시 고리(틈 하나) → 잠시 뒤 조여 듦
 case 'tcW':enemyFric(e,dt,12);if(e.t>=.5*TF){sp('tcR');G.shake=Math.max(G.shake,6);sfx('bSlam');}return true;
 case 'tcR':enemyFric(e,dt,10);if(e.t>=1.1*TF)fin(rnd(.5,1));return true;
 // 덩굴 잡아끌기: 선 예고 → 덩굴이 뻗음 → 맞으면 보스 앞으로 끌려옴 → 바로 내려찍기(대시로 빠져나갈 틈)
 case 'tlW':enemyFric(e,dt,10);if(e.t>=.6*TF){killTG(e);sp('tl');sfx('uVine');thornLash(e);}return true;
 case 'tl':enemyFric(e,dt,10);if(e.t>=.9&&!e.grab)sp('tlR');return true;
 case 'tlS':enemyFric(e,dt,10);if(e.t>=.5*TF){killTG(e);sp('tlD');}return true;
 case 'tlD':if(e.t>=.09){sp('tlR');G.shake=Math.max(G.shake,11);sfx('bSlam');const fx=e.x+Math.cos(e.face)*1.1,fy=e.y+Math.sin(e.face)*1.1;FX.push({k:'ring',x:fx,y:fy,R:1.7,t:0,dur:.35,c:'150,230,110'});
   for(let i=0;i<5;i++){const a=i/5*TAU;rockSpike(fx+Math.cos(a)*.9,fy+Math.sin(a)*.9,0,i===0,1);}if(Math.hypot(P.x-fx,P.y-fy)<1.7+P.r&&P.z<20)hurtPlayer(15*e.dm,fx,fy,9);}return true;
 case 'tlR':enemyFric(e,dt,10);if(e.t>=.8*TF)fin(rnd(.5,1));return true;
 // 뿌리 추적: 땅을 내려치면 뿌리가 땅속으로 주인공을 따라오다 솟음(분노 땐 둘)
 case 'toW':enemyFric(e,dt,12);if(e.t>=.55*TF){sp('toR');G.shake=Math.max(G.shake,7);sfx('bSlam');debris(e.x,e.y,8);for(let i=0;i<(e.enr?2:1);i++)thornRoot(e,i);}return true;
 case 'toR':enemyFric(e,dt,10);if(e.t>=1*TF)fin(rnd(.6,1.1));return true;
 // 꽃가루 구름: 몸을 부풀려 꽃가루를 뿜음 → 밟으면 느려짐(4.5초)
 case 'tsW':enemyFric(e,dt,12);if(Math.random()<.5)addP({kind:'tw',x:e.x+rnd(-.6,.6),y:e.y+rnd(-.4,.4),z:rnd(20,60),vx:0,vy:0,vz:rnd(20,40),g:0,dur:.5,s:2.2,c:'255,226,120'});
  if(e.t>=.55*TF){sp('tsR');sfx('uSilk');const n=e.enr?4:3;for(let i=0;i<n;i++){let x=P.x+P.vx*.3,y=P.y+P.vy*.3;if(i>0){const q=walkNear(P.x,P.y,1.6,3.2);if(q)[x,y]=q;}thornPollen(x,y,i*.12);}}return true;
 case 'tsR':enemyFric(e,dt,10);if(e.t>=.8*TF)fin(rnd(.4,.9));return true;
 // 장미 포탑 소환: 장미 셋이 땅에서 피어 가시를 쏨(부술 수 있음)
 case 'tuW':enemyFric(e,dt,12);if(e.t>=.6*TF){sp('tuR');sfx('uVine');e.turT=9;const a0=rnd(0,TAU);
   for(let i=0;i<3;i++){let q=null;for(let k=0;k<10&&!q;k++){const a=a0+i*TAU/3+rnd(-.4,.4),r=rnd(2.8,4.2),x=P.x+Math.cos(a)*r,y=P.y+Math.sin(a)*r;if(walkable(x,y,.5))q=[x,y];}
    if(!q)continue;const r=mkEnemy('rose',q[0],q[1]);r.sum=e;r.z=0;r.st='grow';r.cd=rnd(.6,1.2);E.push(r);dustRing(q[0],q[1],8,1);for(let k=0;k<8;k++)addP({kind:'tw',x:q[0],y:q[1],z:rnd(2,14),vx:rnd(-1,1),vy:rnd(-1,1),vz:rnd(30,70),g:60,dur:.5,s:2.2,c:'255,120,150'});}}return true;
 case 'tuR':enemyFric(e,dt,10);if(e.t>=.7*TF)fin(rnd(.5,1));return true;
 // 가시 비(분노): 포효 → 방 곳곳에 가시가 세 차례 쏟아짐
 case 'trW':enemyFric(e,dt,12);if(e.t>=.6*TF){sp('trR');G.shake=Math.max(G.shake,8);
   for(let w=0;w<3;w++)for(let i=0;i<9;i++){let x,y;if(i<2){const a=rnd(0,TAU),r=i?rnd(.6,1.4):0;x=P.x+Math.cos(a)*r;y=P.y+Math.sin(a)*r;}else{const q=walkNear(P.x,P.y,1.5,5.5);if(!q)continue;[x,y]=q;}
    const dl=w*.5,dur=.62,dm=10*e.dm;uLater(dl,()=>{if(!G.boss)return;const tg=addTG({type:'circle',x,y,r:.6,dur,done:()=>{rockSpike(x,y,0,false,1);if(Math.hypot(P.x-x,P.y-y)<.6+P.r&&P.z<16)hurtPlayer(dm,x,y,4);}});
     FX.push({k:'uL',t:0,dur,dy:()=>y,draw:f=>thornNeedle(x,y,240*(1-eIn(f.t/f.dur)))});if(i===0)sfx('uVine');});}}return true;
 case 'trR':enemyFric(e,dt,10);if(e.t>=1.6*TF)fin(rnd(.6,1.1));return true;
 // 이동기: 뿌리 타고 이동 — 땅속으로 스며듦 → 흙 줄기가 주인공 쪽으로 달림 → 발밑 예고 → 솟아오름
 case 'rtW':enemyFric(e,dt,14);if(Math.random()<.6)dust(e.x+rnd(-.6,.6),e.y+rnd(-.4,.4),1,.8);if(e.t>=.45*TF){sp('rt');e.hide=1;dustRing(e.x,e.y,14,1.6);debris(e.x,e.y,10);sfx('bBurrow');
   let tx=P.x+P.vx*.2,ty=P.y+P.vy*.2,k=0;while(k<14&&!walkable(tx,ty,.85)){const a=rnd(0,TAU),r=rnd(.3,1.4);tx=P.x+Math.cos(a)*r;ty=P.y+Math.sin(a)*r;k++;}if(!walkable(tx,ty,.85)){tx=e.x;ty=e.y;}
   const x0=e.x,y0=e.y,L_=Math.hypot(tx-x0,ty-y0),TT=Math.max(.25,L_/11);e.rtx=tx;e.rty=ty;e.rtT=TT;
   bfn({x:x0,y:y0,life:TT+1.6,u:(b,dt)=>{const k=Math.min(1,b.t/TT);b.x=lerp(x0,tx,k);b.y=lerp(y0,ty,k);if(k<1&&Math.random()<.9){dust(b.x+rnd(-.2,.2),b.y+rnd(-.2,.2),1,.6);if(Math.random()<.3)debris(b.x,b.y,1);}},
    g:b=>{const k=Math.min(1,b.t/TT),a=clamp((b.life)/.6,0,1);gpBegin(0);ctx.strokeStyle=`rgba(70,44,30,${.6*a})`;ctx.lineWidth=.22;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x0,y0);for(let i=1;i<=12;i++){const q=i/12*k,s=Math.sin(q*18)*.12;ctx.lineTo(lerp(x0,tx,q)-(ty-y0)/(L_||1)*s,lerp(y0,ty,q)+(tx-x0)/(L_||1)*s);}ctx.stroke();
     ctx.strokeStyle=`rgba(120,190,90,${.5*a})`;ctx.lineWidth=.07;ctx.stroke();ctx.restore();}});}return true;
 case 'rt':e.vx=e.vy=0;if(!e.rtS&&e.t>=e.rtT){e.rtS=1;e.x=e.rtx;e.y=e.rty;e.tg=addTG({type:'circle',x:e.x,y:e.y,r:1.7,dur:.5});sfx('bBurrow');}
  if(e.rtS&&Math.random()<.5)dust(e.x+rnd(-.8,.8),e.y+rnd(-.5,.5),1,.7);
  if(e.rtS&&e.t>=e.rtT+.5){killTG(e);e.hide=0;e.rtS=0;sp('rtE');e.vz=240;e.z=1;sfx('bSpike');G.shake=Math.max(G.shake,12);dustRing(e.x,e.y,18,2.2);debris(e.x,e.y,14);
   for(let i=0;i<8;i++){const a=i/8*TAU;rockSpike(e.x+Math.cos(a)*1.3,e.y+Math.sin(a)*1.3,0,false,1);}if(Math.hypot(P.x-e.x,P.y-e.y)<1.7+P.r&&P.z<22)hurtPlayer(13*e.dm,e.x,e.y,10);}return true;
 case 'rtE':enemyFric(e,dt,10);if(e.t>=.85*TF&&e.z<=0)fin(rnd(.5,.9));return true;
 }
 return false;}

// 덩굴 감옥: 예고(붉은 점선 고리 + 초록 틈) .55초 → 가시가 솟음(닿으면 피해) → 1초 뒤 고리가 조여 듦(1.25초). 틈은 걸을 수 있는 쪽으로
function thornCage(e){const cx=P.x,cy=P.y,R=2.6,TF=e.enr?.86:1,W=.55*TF;const ok=[];for(let i=0;i<12;i++){const a=i/12*TAU;if(walkable(cx+Math.cos(a)*(R+.8),cy+Math.sin(a)*(R+.8),.4))ok.push(a);}
 const ga=ok.length?ok[ri(0,ok.length-1)]:rnd(0,TAU),gw=.36,dm=e.dm;let up=0;
 bfn({x:cx,y:cy,R,R0:R,ga,gw,hT:0,life:W+2.55,
  u:(b,dt)=>{if(b.t<W)return;const k=b.t-W;if(!up){up=1;sfx('bSpike');G.shake=Math.max(G.shake,5);dustRing(cx,cy,14,R);}
   b.R=lerp(R,.3,eIn(clamp((k-1)/1.25,0,1)));b.hT-=dt;const dx=P.x-cx,dy=P.y-cy,dd=Math.hypot(dx,dy),inG=Math.abs(angD(ga,Math.atan2(dy,dx)))<gw;
   if(b.hT<=0&&k<2.3&&Math.abs(dd-b.R)<.38+P.r*.5&&!inG&&P.z<16){if(hurtPlayer(10*dm,cx+dx*1.6,cy+dy*1.6,5))b.hT=.5;}
   if(k>1&&Math.random()<.5){const a=ga+gw+rnd(0,TAU-2*gw);dust(cx+Math.cos(a)*b.R,cy+Math.sin(a)*b.R,1,.5);}},
  g:b=>{gpBegin(0);if(b.t<W){const k=b.t/W;ctx.lineWidth=.07;ctx.setLineDash([.24,.14]);ctx.lineDashOffset=-b.t*2;ctx.strokeStyle=`rgba(255,70,60,${.55+.4*k})`;ctx.beginPath();ctx.arc(cx,cy,R,ga+gw,ga+TAU-gw);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle=`rgba(255,70,60,${.1+.12*k})`;ctx.beginPath();ctx.arc(cx,cy,R+.35,ga+gw,ga+TAU-gw);ctx.arc(cx,cy,Math.max(.1,R-.35),ga+TAU-gw,ga+gw,true);ctx.closePath();ctx.fill();
    ctx.strokeStyle=`rgba(150,240,120,${.5+.4*k})`;ctx.lineWidth=.05;ctx.beginPath();ctx.arc(cx,cy,R,ga-gw,ga+gw);ctx.stroke();}
   else{const a=clamp(b.life/.3,0,1);ctx.strokeStyle=`rgba(58,36,26,${.7*a})`;ctx.lineWidth=.3;ctx.beginPath();ctx.arc(cx,cy,b.R,ga+gw,ga+TAU-gw);ctx.stroke();ctx.strokeStyle=`rgba(90,150,70,${.6*a})`;ctx.lineWidth=.1;ctx.stroke();}ctx.restore();}});
 const b=B[B.length-1];b.L=L=>{if(b.t<W)return;const k=b.t-W,rise=eOut(clamp(k/.12,0,1)),sink=clamp((2.3-k)/.25,0,1),n=Math.max(6,Math.round((TAU-2*gw)*b.R/.42));
  for(let i=0;i<n;i++){const a=ga+gw+(TAU-2*gw)*i/(n-1),x=cx+Math.cos(a)*b.R,y=cy+Math.sin(a)*b.R,z=-30*(1-rise*sink);if(solid(x,y))continue;L.push({d:y,f:()=>SS.draw('tthorn',x,y,z,a*3+i)});}
  for(const s of[1,-1]){const a=ga+gw*s,x=cx+Math.cos(a)*b.R,y=cy+Math.sin(a)*b.R;L.push({d:y+.01,f:()=>SS.draw('tbud',x,y,-14*(1-rise*sink)+4,T+s)});}};}
// 덩굴 잡아끌기: 덩굴 끝이 빠르게 뻗음(16칸/초, 8.5칸) → 닿으면 보스 앞으로 끌어옴 → 내려찍기 예고
function thornLash(e){const a=e.face,x0=e.x+Math.cos(a)*.6,y0=e.y+Math.sin(a)*.6,dm=e.dm;let hit=0,back=0;
 bfn({x:x0,y:y0,hx:x0,hy:y0,len:0,life:1.2,
  u:(b,dt)=>{if(e.dead||e.st==='ult0'){b.life=0;e.grab=0;return;}
   if(!hit&&!back){b.len=Math.min(8.5,b.len+16*dt);b.hx=x0+Math.cos(a)*b.len;b.hy=y0+Math.sin(a)*b.len;if(solid(b.hx,b.hy)||b.len>=8.5)back=1;
    else if(Math.hypot(P.x-b.hx,P.y-b.hy)<.42+P.r&&P.z<20&&hurtPlayer(5*dm,b.hx,b.hy,0)){hit=1;e.grab=1;b.px=P.x;b.py=P.y;b.gt=0;sfx('uVine');G.shake=Math.max(G.shake,5);}}
   else if(hit){b.gt+=dt;const k=eOut(Math.min(1,b.gt/.32)),tx=e.x+Math.cos(a)*(e.r+P.r+.55),ty=e.y+Math.sin(a)*(e.r+P.r+.55),nx=lerp(b.px,tx,k),ny=lerp(b.py,ty,k);
    if(walkable(nx,ny,P.r)){P.x=nx;P.y=ny;}P.vx=P.vy=0;b.hx=P.x;b.hy=P.y;
    if(b.gt>=.32){b.life=0;e.grab=0;e.face=a;e.st='tlS';e.t=0;e.tg=addTG({type:'circle',x:e.x+Math.cos(a)*1.1,y:e.y+Math.sin(a)*1.1,r:1.7,dur:.5*(e.enr?.86:1),own:e});sfx('bHuff');}}
   else{b.len=Math.max(0,b.len-22*dt);b.hx=x0+Math.cos(a)*b.len;b.hy=y0+Math.sin(a)*b.len;if(b.len<=0)b.life=0;}}});
 const b=B[B.length-1];b.L=L=>{const n=Math.max(2,Math.round(Math.hypot(b.hx-x0,b.hy-y0)/.35));L.push({d:Math.max(y0,b.hy),f:()=>{
   const p0=iso(x0,y0,30),p1=iso(b.hx,b.hy,18);ctx.lineCap='round';ln(p0,p1,5,'#2a4020');ln(p0,p1,2.6,'#5a8a3a');
   for(let i=1;i<n;i++){const q=i/n,x=lerp(p0[0],p1[0],q),y=lerp(p0[1],p1[1],q),s=i%2?1:-1;ctx.fillStyle='#e6ecd0';ctx.fillRect(Math.round(x+s*2),Math.round(y-2),1,2);}
   SS.draw('tbud',b.hx,b.hy,10,T*3);}});};}
// 뿌리 추적: 땅속 뿌리(불룩한 흙)가 주인공을 1.9초 따라옴 → 멈춰 예고 .38초 → 가시 덤불이 솟음
function thornRoot(e,i){const dm=e.dm,a0=Math.atan2(P.y-e.y,P.x-e.x)+(i?1.2:0)*(Math.random()<.5?1:-1),spd=e.enr?4.5:4;
 bfn({x:e.x+Math.cos(a0)*1,y:e.y+Math.sin(a0)*1,ph:0,life:3,tr:[],
  u:(b,dt)=>{if(b.ph===0){const dx=P.x-b.x,dy=P.y-b.y,dd=Math.hypot(dx,dy)||1;const nx=b.x+dx/dd*spd*dt,ny=b.y+dy/dd*spd*dt;if(!solid(nx,ny)){b.x=nx;b.y=ny;}
    if(Math.random()<.8)dust(b.x+rnd(-.15,.15),b.y+rnd(-.15,.15),1,.5);if(b.t%.06<dt)b.tr.push([b.x,b.y,b.t]);if(b.t>=1.9||dd<.2){b.ph=1;b.t2=0;b.tx=b.x;b.ty=b.y;sfx('bBurrow');}}
   else if(b.ph===1){b.t2+=dt;if(b.t2>=.38){b.ph=2;b.life=.5;G.shake=Math.max(G.shake,6);sfx('bSpike');for(let k=0;k<5;k++){const a=k/5*TAU;rockSpike(b.tx+Math.cos(a)*.55,b.ty+Math.sin(a)*.55,0,false,1);}rockSpike(b.tx,b.ty,0,false,1);debris(b.tx,b.ty,8);
     if(Math.hypot(P.x-b.tx,P.y-b.ty)<1.15+P.r&&P.z<18)hurtPlayer(12*dm,b.tx,b.ty,8);}}},
  g:b=>{gpBegin(0);ctx.lineCap='round';for(const q of b.tr){const a=clamp(1-(b.t-q[2])/1.2,0,1);if(a<=0)continue;ctx.fillStyle=`rgba(64,40,28,${.5*a})`;ctx.beginPath();ctx.arc(q[0],q[1],.16,0,TAU);ctx.fill();}
   if(b.ph===0){ctx.fillStyle='rgba(84,54,36,.85)';ctx.beginPath();ctx.ellipse(b.x,b.y,.34,.26,0,0,TAU);ctx.fill();ctx.fillStyle='rgba(130,96,64,.9)';ctx.beginPath();ctx.ellipse(b.x-.05,b.y-.05,.2,.14,0,0,TAU);ctx.fill();}
   else if(b.ph===1){const k=b.t2/.38;ctx.fillStyle=`rgba(255,70,60,${.15+.25*k})`;ctx.strokeStyle='rgba(255,70,60,.85)';ctx.lineWidth=.045;ctx.beginPath();ctx.arc(b.tx,b.ty,1.15,0,TAU);ctx.fill();ctx.stroke();ctx.fillStyle='rgba(255,70,60,.35)';ctx.beginPath();ctx.arc(b.tx,b.ty,1.15*k,0,TAU);ctx.fill();}
   ctx.restore();}});}
// 꽃가루 구름: .5초 뒤 퍼짐 → 4.5초 동안 머묾. 안에 있으면 느려짐(P.slwT)
function thornPollen(x,y,dl){const R=1.3;bfn({x,y,life:dl+.5+4.5,
  u:(b,dt)=>{const k=b.t-dl;if(k<.5)return;if(k<.6&&!b.pf){b.pf=1;for(let i=0;i<16;i++){const a=rnd(0,TAU),v=rnd(.6,2.2);addP({kind:'dust',x,y,z:rnd(4,16),vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:rnd(10,30),g:6,dur:rnd(.6,1),s:rnd(5,8),fr:3,c:'255,230,150'});}}
   if(Math.random()<dt*14){const a=rnd(0,TAU),r=Math.sqrt(Math.random())*R;addP({kind:'tw',x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,z:rnd(2,26),vx:rnd(-.3,.3),vy:rnd(-.3,.3),vz:rnd(4,14),g:0,dur:rnd(.8,1.4),s:2,c:Math.random()<.6?'255,226,120':'255,170,200'});}
   if(Math.hypot(P.x-x,P.y-y)<R+P.r*.3&&P.z<30)P.slwT=T+.3;},
  g:b=>{const k=b.t-dl;if(k<0)return;gpBegin(0);if(k<.5){ctx.strokeStyle=`rgba(255,200,90,${.5+k})`;ctx.lineWidth=.05;ctx.setLineDash([.18,.12]);ctx.beginPath();ctx.arc(x,y,R,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=`rgba(255,220,110,${.25*k/.5})`;ctx.beginPath();ctx.arc(x,y,R*k/.5,0,TAU);ctx.fill();}
   else{const a=clamp(b.life/.6,0,1)*clamp((k-.5)/.2,0,1);for(let i=0;i<3;i++){ctx.fillStyle=`rgba(${i?'255,180,200':'255,226,130'},${(.2-.05*i)*a})`;ctx.beginPath();ctx.arc(x+Math.sin(T*1.3+i*2)*.12,y+Math.cos(T*1.1+i)*.08,R*(1-.18*i)+Math.sin(T*2+i)*.05,0,TAU);ctx.fill();}
    ctx.strokeStyle=`rgba(255,210,120,${.45*a})`;ctx.lineWidth=.035;ctx.setLineDash([.1,.16]);ctx.lineDashOffset=T*.4;ctx.beginPath();ctx.arc(x,y,R,0,TAU);ctx.stroke();ctx.setLineDash([]);}ctx.restore();}});}
// 장미 포탑(가시 간수 소환물): 땅에서 피어남 → 2초마다 가시 5발 부채꼴. 안 움직이고 안 밀림
function updRose(e,dt,d,toP,canA){e.vx=e.vy=0;e.z=0;
 if(e.st==='grow'){if(e.t>=.5){e.st='chase';e.t=0;}return;}
 if(e.sum&&e.sum.dead){e.hp=0;killEnemy(e);return;}
 if(e.st==='chase'){e.face=e.face+angD(e.face,toP)*Math.min(1,dt*5);if(e.cd<=0&&canA&&d<9){e.st='wind';e.t=0;e.face=toP;e.tgs=[-.5,-.25,0,.25,.5].map(o=>addTG({type:'line',x:e.x,y:e.y,face:toP+o,len:6,w:.2,dur:.5,own:e}));}}
 else if(e.st==='wind'){if(e.t>=.5){(e.tgs||[]).forEach(g=>g.dead=true);e.tgs=null;e.st='rec';e.t=0;sfx('throw');
   for(const o of[-.5,-.25,0,.25,.5]){const a=e.face+o;B.push({type:'thorn',x:e.x+Math.cos(a)*.35,y:e.y+Math.sin(a)*.35,z:22,vx:Math.cos(a)*7.2,vy:Math.sin(a)*7.2,r:.15,dmg:6*e.dm,life:.9,t:0,face:a});}}}
 else if(e.st==='rec'){if(e.t>=.5){e.st='chase';e.cd=rnd(1.6,2.3);}}
 if(e.st!=='wind'&&e.tgs){e.tgs.forEach(g=>g.dead=true);e.tgs=null;}}
function drawRose(e){if(CHR){const c=CHR;CHR=null;try{drawRose(e);}finally{CHR=c;}return;}const k=e.st==='grow'?eOut(clamp(e.t/.5,0,1)):1,w=e.st==='wind'?Math.sin(T*40)*.6:0,sq=e.st==='rec'?1-clamp(e.t/.2,0,1)*.15:1;
 bvDraw('tthorn',e.x,e.y,-30*(1-k)-8,e.seed);bvDraw('trose',e.x+w*.02,e.y,-22*(1-k)+4*sq,T*.6+e.seed);
 if(e.st==='wind'&&!CO){const[sx,sy]=iso(e.x,e.y,22);ctx.fillStyle=`rgba(255,120,150,${.5+.4*Math.sin(T*30)})`;ctx.fillRect(sx-1,sy-1,3,3);}}
// ===== 24차: 스테이지 3 보스 '몰락한 왕' 패턴 =====
// 가까이: 대회전 베기(분노 두 바퀴)·내려찍기 + 월광 불길 줄 / 멀리: 월광 검기(초승달 3~5)·돌진 찌르기·달빛 낙인(빛기둥 5)·근위대 소환 / 분노: 검의 비
// 이동기: 그림자 걸음(사라졌다 주인공 등 뒤에서 베기)
Object.assign(BALI,{kSwW:'swW',kSw:'sw',kSwR:'swR',kSlW:'slamW',kSlD:'slamD',kSlR:'slamR',kThW:'chW',kTh:'ch',kThR:'chR',kWvW:'thW',kWvR:'thR',kSgW:'rfW',kSgR:'rfR',kGdW:'rfW',kGdR:'rfR',kRnW:'rfW',kRnR:'rfR',kBlW:'tpW',kBl:'tp',kBlS:'swW',kBlA:'sw',kBlR:'swR'});
const KCOL='176,140,255',KCOL2='143,227,255';
function moonFlame(x,y,dm,big){FX.push({k:'uL',t:0,dur:.55,dy:()=>y,draw:f=>{const k=f.t/f.dur,h=(big?70:48)*(k<.25?eOut(k/.25):1-eIn((k-.25)/.75)),[sx,sy]=iso(x,y,0);ctx.save();ctx.globalCompositeOperation='lighter';
  const g=ctx.createLinearGradient(sx,sy-h,sx,sy);g.addColorStop(0,'rgba(143,227,255,0)');g.addColorStop(.5,'rgba(176,140,255,.7)');g.addColorStop(1,'rgba(240,230,255,.95)');ctx.fillStyle=g;
  for(let i=-1;i<=1;i++){const w=(big?7:5)*(1-Math.abs(i)*.35),o=i*5+Math.sin(T*20+i+x)*1.5;ctx.beginPath();ctx.moveTo(sx+o-w,sy);ctx.quadraticCurveTo(sx+o-w*.4,sy-h*.6,sx+o+Math.sin(T*14+i)*2,sy-h*(1-Math.abs(i)*.25));ctx.quadraticCurveTo(sx+o+w*.4,sy-h*.6,sx+o+w,sy);ctx.closePath();ctx.fill();}
  ctx.restore();}});
 for(let i=0;i<4;i++)addP({kind:'tw',x:x+rnd(-.3,.3),y:y+rnd(-.2,.2),z:rnd(4,30),vx:rnd(-.5,.5),vy:rnd(-.5,.5),vz:rnd(40,90),g:0,dur:.5,s:2.4,c:Math.random()<.5?KCOL:KCOL2});
 dust(x,y,2,.8);if(Math.hypot(P.x-x,P.y-y)<(big?.95:.75)+P.r&&P.z<24)hurtPlayer(11*dm,x,y,6);}
// 초승달 검기: 날아가는 보라 초승달(벽에 닿으면 흩어짐)
function kWave(e,a,spd){const dm=e.dm,R=.55;bfn({x:e.x+Math.cos(a)*.9,y:e.y+Math.sin(a)*.9,a,life:1.6,hit:0,
  u:(b,dt)=>{b.x+=Math.cos(a)*spd*dt;b.y+=Math.sin(a)*spd*dt;if(solid(b.x,b.y)){b.life=0;sparks(b.x,b.y,20,8,KCOL);return;}if(Math.random()<.6)addP({kind:'tw',x:b.x+rnd(-.3,.3),y:b.y+rnd(-.3,.3),z:rnd(10,30),vx:0,vy:0,vz:rnd(5,20),g:0,dur:.35,s:2,c:Math.random()<.5?KCOL:KCOL2});
   if(!b.hit&&Math.hypot(P.x-b.x,P.y-b.y)<R+P.r&&P.z<34&&hurtPlayer(12*dm,b.x-Math.cos(a),b.y-Math.sin(a),6))b.hit=1;},
  L:L=>{}});const b=B[B.length-1];b.L=L=>L.push({d:b.y,f:()=>{const[sx,sy]=iso(b.x,b.y,22),[fx,fy]=scrDir(a),ang=Math.atan2(fy,fx);ctx.save();ctx.translate(sx,sy);ctx.rotate(ang);ctx.globalCompositeOperation='lighter';
  for(const[r,w,c]of[[20,9,'rgba(138,100,224,.5)'],[18,5,'rgba(200,170,255,.85)'],[17,2,'rgba(255,255,255,.95)']]){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.arc(-8,0,r,-1.05,1.05);ctx.stroke();}ctx.restore();}});}
function updKing(e,dt,d,toP,ux,uy,TF,pAlive){
 const sp=(st,o)=>{e.st=st;e.t=0;if(o)Object.assign(e,o);},fin=cd=>{e.st='chase';e.t=0;e.cd=cd*TF;e.spin=0;};
 e.gdT=(e.gdT||0)-dt;
 switch(e.st){
 case 'chase':{
  e.face=e.face+angD(e.face,toP)*Math.min(1,dt*4);
  if(pAlive)steer(e,ux,uy,e.spd*(d<2?.4:1.05),dt,4);else steer(e,0,0,0,dt,4);
  e.farT=d>5?(e.farT||0)+dt:0;
  if(e.cd>0||!pAlive)return true;
  let p;const mv=e.lastP!=='blink'&&(d>6||e.farT>2)&&(e.farT>2||Math.random()<.6);
  if(mv)p='blink';
  else if(d<3){const o=['sweep','slam','sweep'].filter(x=>x!==e.lastP);p=o[ri(0,o.length-1)];}
  else{const gd=E.filter(q=>q.sum===e&&!q.dead).length,o=['wave','thrust','sigil','slam'].concat(gd<2&&e.gdT<=0?['guard']:[]).concat(e.enr?['rain','wave','rain']:[]).filter(x=>x!==e.lastP);p=o[ri(0,o.length-1)];}
  if(e.forceP){p=e.forceP;e.forceP=null;}
  e.lastP=p;e.farT=0;e.t=0;e.spin=0;
  if(p==='sweep'){sp('kSwW',{sn:0});e.tg=addTG({type:'circle',x:e.x,y:e.y,r:2.9,dur:.7*TF,own:e});sfx('bHuff');}
  else if(p==='slam'){e.face=toP;sp('kSlW');e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:8,w:1.3,dur:.72*TF,own:e});sfx('bCharge');}
  else if(p==='wave'){e.face=toP;sp('kWvW');sfx('bCharge');}
  else if(p==='thrust'){e.face=toP;sp('kThW');e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:9.5,w:1.3,dur:.7*TF,own:e});sfx('bCharge');}
  else if(p==='sigil'){sp('kSgW');sfx('bRoar');}
  else if(p==='guard'){sp('kGdW');sfx('bRoar');}
  else if(p==='rain'){sp('kRnW');sfx('bRoar');}
  else sp('kBlW');
  return true;}
 // 대회전 베기: 둘레 원 → 한 바퀴(분노 땐 두 바퀴)
 case 'kSwW':enemyFric(e,dt,10);if(e.t>=.7*TF*(e.sn?.55:1)){killTG(e);sp('kSw',{did:false});sfx('bSwing');FX.push({k:'ring',x:e.x,y:e.y,R:2.9,t:0,dur:.3,c:KCOL});}return true;
 case 'kSw':enemyFric(e,dt,10);e.spin=eOut(Math.min(1,e.t/.24))*TAU;if(!e.did&&e.t>=.08){e.did=true;G.shake=Math.max(G.shake,8);if(Math.hypot(P.x-e.x,P.y-e.y)<2.9+P.r&&P.z<26)hurtPlayer(15*e.dm,e.x,e.y,11);wallArc(e.x,e.y,0,TAU,2.8,14,3);
   for(let i=0;i<18;i++){const a=i/18*TAU;addP({kind:'tw',x:e.x+Math.cos(a)*2.6,y:e.y+Math.sin(a)*2.6,z:rnd(10,30),vx:Math.cos(a)*2,vy:Math.sin(a)*2,vz:rnd(10,40),g:30,dur:.45,s:2.4,c:i%2?KCOL:KCOL2});}
   FX.push({k:'uL',t:0,dur:.3,dy:()=>e.y,draw:f=>{const k=f.t/f.dur;gpBegin(0);ctx.strokeStyle=`rgba(200,170,255,${.85*(1-k)})`;ctx.lineWidth=.5*(1-k)+.05;ctx.beginPath();ctx.arc(e.x,e.y,2.5,0,TAU);ctx.stroke();ctx.strokeStyle=`rgba(255,255,255,${.9*(1-k)})`;ctx.lineWidth=.12;ctx.stroke();ctx.restore();}});}
  if(e.t>=.3){e.spin=0;if(e.enr&&!e.sn){e.sn=1;sp('kSwW');e.tg=addTG({type:'circle',x:e.x,y:e.y,r:2.9,dur:.38*TF,own:e});sfx('bHuff');}else sp('kSwR');}return true;
 case 'kSwR':enemyFric(e,dt,10);if(e.t>=.7*TF)fin(rnd(.5,1));return true;
 // 내려찍기 + 월광 불길이 앞으로 줄지어 솟음
 case 'kSlW':enemyFric(e,dt,10);if(e.t>=.72*TF){killTG(e);sp('kSlD');}return true;
 case 'kSlD':if(e.t>=.09){sp('kSlR');G.shake=Math.max(G.shake,14);sfx('bSlam');const a=e.face,dm=e.dm;FX.push({k:'crack',x:e.x+Math.cos(a)*1.4,y:e.y+Math.sin(a)*1.4,R:1.8,t:0,dur:1.3,seed:Math.random()*99});uLight(e.x+Math.cos(a)*1.5,e.y+Math.sin(a)*1.5,KCOL,2.2,.4);
   for(let i=0;i<9;i++){const r=1.2+i*.78,x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;if(solid(x,y))break;uLater(i*.055,()=>moonFlame(x,y,dm,i<2));}
   if(e.enr)for(const o of[-.5,.5])for(let i=1;i<7;i++){const r=1.4+i*.8,x=e.x+Math.cos(a+o)*r,y=e.y+Math.sin(a+o)*r;if(solid(x,y))break;uLater(.15+i*.06,()=>moonFlame(x,y,dm,false));}}return true;
 case 'kSlR':enemyFric(e,dt,10);if(e.t>=.85*TF)fin(rnd(.5,1));return true;
 // 월광 검기: 초승달 3개(분노 5개) 부채꼴
 case 'kWvW':enemyFric(e,dt,10);e.face=e.face+angD(e.face,toP)*Math.min(1,dt*6);if(e.t>=.6*TF){sp('kWvR');sfx('bSwing');sfx('uMoon');const n=e.enr?5:3;for(let i=0;i<n;i++)kWave(e,e.face+(i-(n-1)/2)*.32,8.2);}return true;
 case 'kWvR':enemyFric(e,dt,10);if(e.t>=.65*TF)fin(rnd(.5,1));return true;
 // 돌진 찌르기
 case 'kThW':enemyFric(e,dt,10);if(e.t>=.7*TF){killTG(e);sp('kTh',{did:false,stepT:0});sfx('bRush');}return true;
 case 'kTh':e.vx=Math.cos(e.face)*13;e.vy=Math.sin(e.face)*13;if(Math.random()<.6)addP({kind:'tw',x:e.x,y:e.y,z:rnd(10,40),vx:0,vy:0,vz:10,g:0,dur:.3,s:2.4,c:KCOL});e.stepT-=dt;if(e.stepT<=0){e.stepT=.18;sfx('bStep');}
  if(!e.did&&Math.hypot(P.x-e.x,P.y-e.y)<e.r+P.r+.4){e.did=true;hurtPlayer(16*e.dm,e.x,e.y,11);}
  if(e.t>=.7)sp('kThR');return true;
 case 'kThR':enemyFric(e,dt,8);if(e.t>=.6*TF)fin(rnd(.5,1));return true;
 // 달빛 낙인: 주인공 발밑에 차례로 낙인 → 빛기둥
 case 'kSgW':enemyFric(e,dt,12);if(e.t>=.55*TF){sp('kSgR');G.shake=Math.max(G.shake,6);const n=e.enr?7:5,dm=e.dm;
   for(let i=0;i<n;i++)uLater(i*.22,()=>{if(!G.boss)return;const x=P.x+P.vx*.3,y=P.y+P.vy*.3;if(!walkable(x,y,.2))return;addTG({type:'circle',x,y,r:1,dur:.6,done:()=>{moonFlame(x,y,dm,true);sfx('uShine');uCol(x,y,'200,190,255',10,.5);}});});}return true;
 case 'kSgR':enemyFric(e,dt,10);if(e.t>=1.2*TF)fin(rnd(.5,1));return true;
 // 근위대 소환: 리빙 아머 둘이 바닥 마법진에서 솟음
 case 'kGdW':enemyFric(e,dt,12);if(e.t>=.7*TF){sp('kGdR');e.gdT=14;sfx('uGhost');for(const s of[-1,1]){const a=e.face+s*1.3,x=e.x+Math.cos(a)*2.2,y=e.y+Math.sin(a)*2.2;if(!walkable(x,y,.4))continue;const q=mkEnemy('larmor',x,y);q.sum=e;q.z=0;q.st='chase';q.cd=rnd(.8,1.4);q.hp=q.max=q.max*.6;E.push(q);uDRing(x,y,1.4,KCOL,.4,2);dustRing(x,y,10,1);}}return true;
 case 'kGdR':enemyFric(e,dt,10);if(e.t>=.8*TF)fin(rnd(.4,.9));return true;
 // 검의 비(분노): 방 곳곳·주인공 둘레에 유령 검이 세 번 내리꽂힘
 case 'kRnW':enemyFric(e,dt,12);if(e.t>=.6*TF){sp('kRnR');const dm=e.dm;
   for(let w=0;w<3;w++)for(let i=0;i<8;i++){let x,y;if(i<2){const a=rnd(0,TAU),r=i?rnd(.6,1.3):0;x=P.x+Math.cos(a)*r;y=P.y+Math.sin(a)*r;}else{const q=walkNear(P.x,P.y,1.5,5.5);if(!q)continue;[x,y]=q;}
    uLater(w*.5,()=>{if(!G.boss)return;addTG({type:'circle',x,y,r:.62,dur:.6,done:()=>{G.shake=Math.max(G.shake,3);uDRing(x,y,.8,KCOL,.25,1);if(Math.hypot(P.x-x,P.y-y)<.62+P.r&&P.z<18)hurtPlayer(10*dm,x,y,4);}});
     FX.push({k:'uL',t:0,dur:1,dy:()=>y,draw:f=>{const k=f.t,z=k<.6?260*Math.pow(1-k/.6,2):0,al=k<.6?1:clamp((1-k)/.3,0,1);SS.draw('kgSpec',x,y,z-4,x*7,al);}});if(i===0)sfx('uMoon');});}}return true;
 case 'kRnR':enemyFric(e,dt,10);if(e.t>=1.5*TF)fin(rnd(.5,1));return true;
 // 이동기: 그림자 걸음 — 그림자로 흩어짐 → 주인공 등 뒤에 나타나 바로 베기
 case 'kBlW':enemyFric(e,dt,14);if(Math.random()<.7)addP({kind:'tw',x:e.x+rnd(-.6,.6),y:e.y+rnd(-.4,.4),z:rnd(10,80),vx:0,vy:0,vz:rnd(20,60),g:0,dur:.5,s:2.6,c:'60,40,100'});
  if(e.t>=.4*TF){sp('kBl');e.hide=1;uDRing(e.x,e.y,1.6,KCOL,.35,2);sfx('uGhost');}return true;
 case 'kBl':e.vx=e.vy=0;if(e.t>=.35){const a=P.face+Math.PI+rnd(-.5,.5);let x=P.x+Math.cos(a)*1.7,y=P.y+Math.sin(a)*1.7;if(!walkable(x,y,.8)){const q=walkNear(P.x,P.y,1.4,2.4,24);if(q)[x,y]=q;else{x=e.x;y=e.y;}}
   e.x=x;e.y=y;e.hide=0;e.face=Math.atan2(P.y-y,P.x-x);sp('kBlS');uDRing(x,y,1.6,KCOL,.35,2);e.tg=addTG({type:'sector',x,y,face:e.face,r:2.7,arc:1.1,dur:.42*TF,own:e});sfx('bHuff');}return true;
 case 'kBlS':enemyFric(e,dt,10);if(e.t>=.42*TF){killTG(e);sp('kBlA',{did:false});sfx('bSwing');FX.push({k:'slash',own:e,x:e.x,y:e.y,z:30,face:e.face,h0:1.2,h1:-1.2,e0:.1,e1:.1,R:2.6,t:0,act:.12,dur:.16,col:KCOL});}return true;
 case 'kBlA':enemyFric(e,dt,10);if(!e.did&&e.t>=.05){e.did=true;G.shake=Math.max(G.shake,6);if(inSector(P.x,P.y,e.x,e.y,e.face,2.7,1.1,P.r)&&P.z<24)hurtPlayer(14*e.dm,e.x,e.y,9);}if(e.t>=.2)sp('kBlR');return true;
 case 'kBlR':enemyFric(e,dt,10);if(e.t>=.65*TF)fin(rnd(.4,.8));return true;
 }
 return false;}
// 그리기: 다리·몸통(망토 포함)·투구·손·대검(세운 모양/눕힌 모양). 회전 베기 땐 몸 전체가 돎(e.spin)
function drawKing(e){
 const BLK=e.bk==='belian',st=BALI[e.st]||e.st,po=bossPose(e),{lean,sqy,fz,fF,fS,jx,tw,lift,fzR,fFR,roar}=po,F=e.face+(e.spin||0);
 const dx=Math.cos(F),dy=Math.sin(F),px=-dy,py=dx;
 const mv=Math.hypot(e.vx,e.vy),walk=st==='chase'&&mv>.3?1:0,ph=T*5.4,bob=walk?Math.abs(Math.sin(ph))*2.8:0;
 const calm=(st==='chase'||st==='intro'||st==='dizzy')?1:.35,br=Math.sin(T*1.5)*calm,sway=walk?Math.sin(ph)*.05:0,L0=lean+3*calm;
 const plant=(st==='intro'||(st==='chase'&&!walk))&&!e.spin; // 28차: 서 있을 땐 대검을 땅에 짚고 두 손을 칼자루 위에
 const J=jx/44,ex=e.x+px*J,ey=e.y+py*J,z0=e.z+lift,parts=[];const add=(id,x,y,z,yaw)=>parts.push({id:BLK?'bl'+id.slice(2):id,x,y,z,yaw,d:y+z*.0003}),addF=(d,f)=>parts.push({d,f});
 for(const sd of[1,-1]){const q=ph+(sd>0?0:Math.PI),sw=Math.sin(q)*.22*walk,lz=Math.max(0,Math.cos(q))*7*walk;add('kgLeg',ex+px*.35*sd+dx*sw,ey+py*.35*sd+dy*sw,e.z+lz,F+sd*.1);}
 const tY=F+tw*.55,hY=F+tw*.3,tz=z0+20+(sqy-1)*40+bob*.6+br*1.2,tx=ex+px*sway+dx*L0*.007,ty=ey+py*sway+dy*L0*.007;add('kgTorso',tx,ty,tz,tY);
 const hl=L0*.02+.06,hz=tz+31*BLH*Math.min(1,sqy)+bob*.5-Math.max(0,L0)*.6+roar*3+br*1.6-3,hx_=tx+dx*hl,hy_=ty+dy*hl;add('kgHead'+(e.enr?'R':''),hx_,hy_,hz,hY);
 const shz=tz+27*BLH+br*2.6+roar*3,SH=s=>({x:tx+px*s*.6-dx*.03,y:ty+py*s*.6-dy*.03,z:shz});
 const hand=s=>{if(plant)return{x:ex+dx*.52+px*s*.1,y:ey+dy*.52+py*s*.1,z:z0+60+br*.8,s};const R=s>0&&fzR!=null,ff=R?fFR:fF,zz=R?fzR:fz,a=tw*s;return{x:ex+dx*ff*1.1+px*fS*s*1.25+px*a*1.2,y:ey+dy*ff*1.1+py*fS*s*1.25+py*a*1.2,z:z0+zz-bob+8,s};};
 const H=[hand(1),hand(-1)],lp=(a,b,k)=>({x:lerp(a.x,b.x,k),y:lerp(a.y,b.y,k),z:lerp(a.z,b.z,k)});
 for(const h of H){const S=SH(h.s),E={x:(S.x+h.x)/2+px*h.s*.16-dx*.04,y:(S.y+h.y)/2+py*h.s*.16-dy*.04,z:(S.z+h.z)/2+4};
  for(const q of[lp(S,E,.5),lp(E,h,.5)])add('kgArm',q.x,q.y,q.z-11,tY+h.s);if(!((e.ph||0)>=2||((e.ph||0)>=1&&h.s<0)))add('kgPaul',S.x,S.y,S.z-10,tY+h.s*.25);add('kgHand',h.x,h.y,h.z-12,F);}
 // 대검 + 칼날 빛(월광이 칼자루→칼끝으로 흐름)
 const r=H[0],es=BLK?(BLPZ[e.st]||e.st):e.st;let bl=null;const SV=(x,y,z)=>{add('kgSwordV',x,y,z,F);bl=[[x,y,z+10*BLH],[x,y,z+35*BLH]];},SH2=(yaw,z,back)=>{const L=(24-4)*BVS,ox=Math.cos(yaw),oy=Math.sin(yaw),cx=r.x+ox*L-ox*(back||0),cy=r.y+oy*L-oy*(back||0);add('kgSwordH',cx,cy,z,yaw);bl=[[cx-ox*14*BVS,cy-oy*14*BVS,z+2*BLH],[cx+ox*23*BVS,cy+oy*23*BVS,z+2*BLH]];};
 if(plant){const sx=ex+dx*.6,sy=ey+dy*.6;add('kgSwordDn',sx,sy,1,F);bl=[[sx,sy,3],[sx,sy,1+26*BLH*.72]];}
 else if(es==='kSw')SH2(F+1.35,r.z-14);else if(es==='kSwW'||es==='kSwR'||es==='kBlS')SH2(F+1.9-tw,r.z-14);else if(es==='kBlA')SH2(F-1.1,r.z-14);
 else if(es==='kSlD'||es==='kSlR'||es==='kThW'||es==='kTh'||es==='kThR')SH2(F,es==='kSlR'||es==='kSlD'?2:r.z-14,es==='kThW'?.5:0);
 else SV(r.x+dx*.08,r.y+dy*.08,r.z-(es==='kSlW'||es==='kSgW'||es==='kRnW'||es==='kGdW'?6:24));
 // 망토: 어깨 뒤에서 땅까지, 앞에서 보면 보라 안감, 뒤에서 보면 청색 겉감 + 금 테. 움직이면 뒤로 날림
 addF(ty-dy*.32-.002,()=>bossCloth(e,{ax:tx-dx*.27,ay:ty-dy*.27,az:shz-2,ux:px,uy:py,w:.56,len:(e.ph||0)>=2?(shz-4)*.45:(e.ph||0)>=1?(shz-4)*.7:shz-4,bx:-dx,by:-dy,bk:.3+mv*.08,sp:.5,out:dy<.15,c:BLK?['#8a1a3a','#6e1f33','#2e0f1a']:['#3f5cb8','#2a3a7a','#1d1b2e'],ci:BLK?['#2a0a2a','#4a1048','#160e1e']:['#5a3f9a','#46307e','#2a1848'],tr:BLK?'#d04ab8':'#e8bb55',fl:1.2+mv*.4}));
 parts.sort((a,b)=>a.d-b.d);for(const q of parts){if(q.f)q.f();else bvDraw(q.id,q.x,q.y,q.z,q.yaw);}
 bossPhaseGlow(e,tx,ty,tz+20*BLH,32);
 e._core=[tx+dx*.48,ty+dy*.48,tz+19.5*BLH];e._eye=[hx_+dx*.3,hy_+dy*.3,hz+8*BLH];
 e._gl=[[hx_,hy_,hz+16*BLH,BLK?20:14,BLK?'240,90,200':'228,214,255',BLK?.5:.35]];if(bl)e._gl.push([lerp(bl[0][0],bl[1][0],.5),lerp(bl[0][1],bl[1][1],.5),lerp(bl[0][2],bl[1][2],.5),26,BLK?'170,60,200':'176,140,255',BLK?.32:.22]);
 if(bl&&SPR&&!CO&&!(plant&&dy<-.1)){const m=ctx.getTransform(),pt=q=>{const[a,b]=iso(q[0],q[1],q[2]);return[m.a*a+m.c*b+m.e,m.b*a+m.d*b+m.f];},A=pt(bl[0]),B=pt(bl[1]),en=e.enr;
  SGLOW.push((g,ox,oy)=>{const a=[A[0]+ox,A[1]+oy],b=[B[0]+ox,B[1]+oy],c=BLK?'240,90,200':en?'255,120,150':'176,140,255';g.globalCompositeOperation='lighter';g.lineCap='round';
   g.strokeStyle=`rgba(${c},${.32+.12*Math.sin(T*3)})`;g.lineWidth=5;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();
   for(let i=0;i<2;i++){const k=(T*1.1+i*.5)%1,k0=Math.max(0,k-.22);g.strokeStyle=`rgba(244,236,255,${.75*Math.sin(k*Math.PI)})`;g.lineWidth=1.6;g.beginPath();g.moveTo(lerp(a[0],b[0],k0),lerp(a[1],b[1],k0));g.lineTo(lerp(a[0],b[0],k),lerp(a[1],b[1],k));g.stroke();}
   for(let i=0;i<4;i++){const k=((T*.7+i*.27)%1),X=Math.round(lerp(a[0],b[0],k)+Math.sin(T*4+i*2)*3),Y=Math.round(lerp(a[1],b[1],k)+Math.cos(T*3+i)*2);g.fillStyle=`rgba(${c},${.6*Math.sin(k*Math.PI)})`;g.fillRect(X,Y,1,1);}});}
 if(st==='dizzy'&&!CO){const[sx,sy]=iso(hx_,hy_,hz+40);for(let i=0;i<3;i++){const a=T*5+i*TAU/3;ctx.fillStyle='#ffe07a';star(sx+Math.cos(a)*16,sy+Math.sin(a)*5,4);}}}

// ===== 33차: 심연에 잠긴 왕의 방(abyss) — 흑요석 바닥·마젠타 균열·가운데 봉인진·떠다니는 바위·왕좌 =====
function abyssDecor(m,fdAdd,fl){const r=m.reg?m.reg[0]:{x0:1,y0:1,x1:m.w-2,y1:m.h-2},cx=(r.x0+r.x1+1)/2,cy=(r.y0+r.y1+1)/2;
 m.amb.sg={x:cx,y:cy,r:Math.max(2,Math.min(r.x1-r.x0,r.y1-r.y0)*.36)};m.amb.flo=[];
 if(m.boss||G.forceBk){const ty=r.y0+.62;if(fl(cx,ty))m.props.push({x:cx,y:ty,k:'bl_throne',yaw:PI_/2,r:PROPR.bl_throne,hp:1e9,hitT:0});}
 for(let i=0;i<16;i++){let x,y,k=0;do{x=rnd(-1,m.w+1);y=rnd(-1,m.h+1);k++;}while(k<30&&x>r.x0-1&&x<r.x1+2&&y>r.y0-1&&y<r.y1+2);m.amb.flo.push({x,y,z:rnd(20,120),ph:rnd(0,9),sp:rnd(.3,.7),yaw:rnd(0,TAU),s:ri(0,1)});}
 for(let i=0;i<5;i++)m.amb.flo.push({x:rnd(r.x0+1,r.x1),y:rnd(r.y0+1,r.y1),z:rnd(150,210),ph:rnd(0,9),sp:rnd(.2,.4),yaw:rnd(0,TAU),s:1,hi:1});
 for(let i=0;i<Math.round(m.w*m.h/30);i++){const x=rnd(1,m.w-1),y=rnd(1,m.h-1);if(fl(x,y))fdAdd({k:'glass',x,y,a:rnd(0,Math.PI)},.1);}}
function abyssList(L){const m=G.map;if(!m||m.theme!=='abyss'||!m.amb||!m.amb.flo)return;for(const f of m.amb.flo){const z=f.z+Math.sin(T*f.sp+f.ph)*10,y=f.y;L.push({d:f.hi?99:y-1.5,f:()=>{SS.draw(f.s?'rock':'bl_brazier',f.x,y,z,f.yaw+T*f.sp*.3,f.hi?.55:.8);
  if(f.s){const[sx,sy]=iso(f.x,y,z-4);ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(${BLC},.18)`;ctx.beginPath();ctx.arc(sx,sy,6,0,TAU);ctx.fill();ctx.restore();}}});}}
function drawAbyssVoid(){const ox=G.camX*.15,oy=G.camY*.15;for(let i=0;i<70;i++){const h1=(i*7919%997)/997,h2=(i*104729%991)/991,x=((h1*LW*1.4-ox)%LW+LW)%LW,y=((h2*LH*1.4-oy)%LH+LH)%LH,tw=.5+.5*Math.sin(T*(1+h1*2)+i);
  lctx.fillStyle=i%4===0?`rgba(${BLC},${.35*tw})`:`rgba(${BLC2},${.25*tw})`;lctx.fillRect(Math.round(x),Math.round(y),i%9===0?2:1,i%9===0?2:1);}
 const g=lctx.createRadialGradient(LW/2,LH*.4,0,LW/2,LH*.4,Math.max(LW,LH)*.7);g.addColorStop(0,'rgba(90,20,100,.22)');g.addColorStop(1,'rgba(10,4,16,0)');lctx.fillStyle=g;lctx.fillRect(0,0,LW,LH);}
function drawAbyssWall(win,tx,ty,L,yb){if(win==='v'){const cx=L(.5),pu=.6+.4*Math.sin(T*2.2+tx);ctx.save();ctx.strokeStyle='#14081c';ctx.lineWidth=3.4;ctx.beginPath();
  const P_=[[0,-46],[-3,-38],[2,-31],[-2,-23],[3,-15],[0,-8]];P_.forEach(([a,b],i)=>i?ctx.lineTo(cx+a,yb+b):ctx.moveTo(cx+a,yb+b));ctx.stroke();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgba(${BLC},${.75*pu})`;ctx.lineWidth=1.4;ctx.stroke();
  const g=ctx.createRadialGradient(cx,yb-27,0,cx,yb-27,16);g.addColorStop(0,`rgba(${BLC},${.25*pu})`);g.addColorStop(1,`rgba(${BLC2},0)`);ctx.fillStyle=g;ctx.fillRect(cx-16,yb-46,32,40);ctx.restore();}
 else{const cx=L(.5),cy=yb-30;ctx.fillStyle='#14081c';ctx.beginPath();ctx.moveTo(cx,cy-9);ctx.lineTo(cx+7,cy);ctx.lineTo(cx,cy+9);ctx.lineTo(cx-7,cy);ctx.closePath();ctx.fill();ctx.fillStyle='#8a2080';ctx.beginPath();ctx.moveTo(cx,cy-6);ctx.lineTo(cx+4.5,cy);ctx.lineTo(cx,cy+6);ctx.lineTo(cx-4.5,cy);ctx.closePath();ctx.fill();
  ctx.fillStyle='#ff8ae0';ctx.fillRect(cx-1,cy-3,2,2);ctx.fillStyle='#d04ab8';for(const[a,b]of[[-11,-6],[11,-6],[-11,6],[11,6]])ctx.fillRect(cx+a-1,cy+b-1,2,2);}}
// ===== 33차: 튜토리얼·후반 보스 '왕 벨리안'(심연과 계약한 전성기의 왕) =====
// 몰락한 왕 몸(복셀)을 심연 색으로(bl*: 흑요석 갑옷·검은 왕관·핏빛 망토·심연 결정 대검) + 고유 패턴 9개 + 필살기 '심연 강림'
// 가까이: 심연 대회전(2연, 퍼지는 고리) · 중력 붕괴(끌어당긴 뒤 폭발 + 구체) / 멀리: 심연 십자(+ → × → 8방향 빛줄기) · 촉수 연쇄 · 화면 분할(방 절반씩) · 나선 구체 · 검은 별 낙하 · 그림자 분신 돌진 / 이동기: 차원 낙하
const BLC='240,90,200',BLC2='170,90,255';
const BLPZ={bCvW:'kSwW',bCv:'kSw',bCvR:'kSwR',bGrW:'kGdW',bGr:'kGdW',bGrR:'kGdR',bXW:'kSgW',bXR:'kSgR',bTnW:'kRnW',bTnR:'kRnR',bSpW:'kSlW',bSpR:'kSlR',bOrW:'kWvW',bOr:'kWvW',bOrR:'kWvR',bMtW:'kRnW',bMtR:'kRnR',bClW:'kBlW',bCl:'kBl',bClR:'kBlR',bWpW:'kBlW',bWp:'kBl',bWpD:'kSlR',bExe:'kBlS',bExA:'kBlA',bIdle:'chase'};
for(const k in BLPZ)BALI[k]=BALI[BLPZ[k]]||BLPZ[k];
function blFire(x,y,n){for(let i=0;i<(n||6);i++)addP({kind:'tw',x:x+rnd(-.25,.25),y:y+rnd(-.2,.2),z:rnd(2,30),vx:rnd(-.4,.4),vy:rnd(-.4,.4),vz:rnd(40,110),g:0,dur:rnd(.4,.8),s:rnd(2,3.4),c:Math.random()<.55?BLC:BLC2});}
function blHit(x,y,r,dmg,kb){if(Math.hypot(P.x-x,P.y-y)<r+P.r&&P.z<26)return hurtPlayer(dmg,x,y,kb||7);return false;}
// 바닥에서 솟구치는 심연 촉수
function blTent(x,y,dm,big){const H=big?120:86,seed=Math.random()*9;G.shake=Math.max(G.shake,big?7:4);sfx('bSpike');uDRing(x,y,big?1.3:1,BLC,.3,2);blFire(x,y,8);
 FX.push({k:'uL',t:0,dur:.75,dy:()=>y,draw:f=>{const k=f.t/f.dur,up=k<.18?eOut(k/.18):k>.6?1-eIn((k-.6)/.4):1,[sx,sy]=iso(x,y,0);ctx.save();
  for(let s=0;s<14;s++){const q=s/14,zz=q*H*up,w=(1-q)*(big?9:7)+1.2,ox=Math.sin(q*5+T*9+seed)*q*10;ctx.fillStyle=s%3===0?'#2a0a2a':'#4a1048';ctx.beginPath();ctx.ellipse(sx+ox,sy-zz,w,w*.8,0,0,TAU);ctx.fill();if(s%2===0){ctx.fillStyle='#d04ab8';ctx.fillRect(Math.round(sx+ox-1),Math.round(sy-zz-w*.4),2,2);}}
  ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(sx,sy,0,sx,sy,26);g.addColorStop(0,`rgba(${BLC},${.5*up})`);g.addColorStop(1,`rgba(${BLC2},0)`);ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(sx,sy,26,14,0,0,TAU);ctx.fill();ctx.restore();}});
 blHit(x,y,big?1.1:.85,(big?15:12)*dm,6);}
// 심연 구체(탄)
function blOrb(x,y,a,spd,dm){const R=.3;const b=bfn({x,y,a,life:2.6,hit:0,u:(b,dt)=>{b.x+=Math.cos(a)*spd*dt;b.y+=Math.sin(a)*spd*dt;if(solid(b.x,b.y)){b.life=0;sparks(b.x,b.y,18,4,BLC);return;}
  if(!b.hit&&Math.hypot(P.x-b.x,P.y-b.y)<R+P.r&&P.z<30&&hurtPlayer(9*dm,b.x,b.y,4)){b.hit=1;b.life=0;}}});
 b.L=L=>L.push({d:b.y,f:()=>{const[sx,sy]=iso(b.x,b.y,18);ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(sx,sy,0,sx,sy,9);g.addColorStop(0,'rgba(255,230,250,.95)');g.addColorStop(.35,`rgba(${BLC},.8)`);g.addColorStop(1,`rgba(${BLC2},0)`);ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,9,0,TAU);ctx.fill();ctx.restore();ctx.fillStyle='#2a0a2a';ctx.fillRect(Math.round(sx)-1,Math.round(sy)-1,2,2);}});}
// 퍼지는(또는 조여 드는) 심연 고리: 대시·점프로 넘기
function blRing(x,y,spd,max,dm,inward){bfn({x,y,R:inward?max:.6,life:9,hit:0,u:(b,dt)=>{b.R+=(inward?-spd:spd)*dt;if(b.R>max||b.R<.4){b.life=0;return;}const d=Math.hypot(P.x-x,P.y-y);if(!b.hit&&Math.abs(d-b.R)<.3+P.r*.5&&P.z<9&&hurtPlayer(11*dm,x,y,6))b.hit=1;
  if(Math.random()<.7){const a=rnd(0,TAU),px=x+Math.cos(a)*b.R,py=y+Math.sin(a)*b.R;if(!solid(px,py))addP({kind:'tw',x:px,y:py,z:rnd(2,12),vx:0,vy:0,vz:rnd(20,50),g:0,dur:.35,s:2,c:Math.random()<.5?BLC:BLC2});}},
 g:b=>{gpBegin(0);const a=inward?clamp((max-b.R)/1.5,0,1):clamp(1-b.R/max*.5,0,1);ctx.strokeStyle=`rgba(${BLC2},${.55*a})`;ctx.lineWidth=.42;ctx.beginPath();ctx.arc(x,y,b.R,0,TAU);ctx.stroke();ctx.strokeStyle=`rgba(255,200,245,${.9*a})`;ctx.lineWidth=.12;ctx.stroke();ctx.restore();}});}
// 심연 빛줄기(즉시 판정)
function blBeam(x,y,a,len,w,dm,snd){const ux=Math.cos(a),uy=Math.sin(a);let L=len;for(let r=.5;r<len;r+=.25)if(solid(x+ux*r,y+uy*r)){L=r;break;}
 const dx=P.x-x,dy=P.y-y,al=dx*ux+dy*uy,pp=Math.abs(-dx*uy+dy*ux);if(al>-.3&&al<L&&pp<w/2+P.r*.6&&P.z<30)hurtPlayer(14*dm,P.x-ux,P.y-uy,7);
 if(snd){sfx('uShine');G.shake=Math.max(G.shake,7);}const x1=x+ux*L,y1=y+uy*L;
 FX.push({k:'u',t:0,dur:.42,draw:f=>{const k=f.t/f.dur,A=iso(x,y,14),Bp=iso(x1,y1,14);ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';for(const[wd,c]of[[w*TX*1.3,`rgba(${BLC2},`],[w*TX*.7,`rgba(${BLC},`],[w*TX*.25,'rgba(255,240,255,']]){ctx.strokeStyle=c+(1-k)+')';ctx.lineWidth=wd*(1-k*.6);ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(Bp[0],Bp[1]);ctx.stroke();}ctx.restore();}});
 for(let r=.5;r<L;r+=.8)if(Math.random()<.5)blFire(x+ux*r,y+uy*r,1);}
// 보라 불기둥(보기만)
function blCol(x,y){FX.push({k:'uL',t:-rnd(0,.08),dur:.5,dy:()=>y,draw:f=>{if(f.t<0)return;const k=f.t/f.dur,h=80*(k<.2?eOut(k/.2):1-eIn((k-.2)/.8)),[sx,sy]=iso(x,y,0);ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createLinearGradient(sx,sy-h,sx,sy);g.addColorStop(0,`rgba(${BLC2},0)`);g.addColorStop(.5,`rgba(${BLC},.7)`);g.addColorStop(1,'rgba(255,235,255,.95)');ctx.fillStyle=g;ctx.fillRect(sx-5,sy-h,10,h);ctx.fillStyle='rgba(255,255,255,.8)';ctx.fillRect(sx-1.5,sy-h*.9,3,h*.9);ctx.restore();}});}
// 방 절반이 통째로 터짐
function blHalf(r,dm){G.shake=Math.max(G.shake,11);sfx('bSlam');sfx('uShine');if(P.x>r.x0-.05&&P.x<r.x1+.05&&P.y>r.y0-.05&&P.y<r.y1+.05&&P.z<40)hurtPlayer(17*dm,(r.x0+r.x1)/2,(r.y0+r.y1)/2,6);
 FX.push({k:'u',t:0,dur:.45,draw:f=>{const k=f.t/f.dur;gpBegin(0);ctx.fillStyle=`rgba(${BLC},${.42*(1-k)})`;ctx.fillRect(r.x0,r.y0,r.x1-r.x0,r.y1-r.y0);ctx.fillStyle=`rgba(255,230,255,${.35*(1-k)*(1-k)})`;ctx.fillRect(r.x0,r.y0,r.x1-r.x0,r.y1-r.y0);ctx.restore();}});
 for(let y=r.y0+.5;y<r.y1;y+=1.4)for(let x=r.x0+.5;x<r.x1;x+=1.4)if(Math.random()<.55&&!solid(x,y))blCol(x+rnd(-.3,.3),y+rnd(-.3,.3));}
// 검은 별 낙하 착지
function blStar(x,y,dm){G.shake=Math.max(G.shake,7);sfx('bRock');uDRing(x,y,1.3,BLC,.35,2);uLight(x,y,BLC,1.6,.35);FX.push({k:'crack',x,y,R:1.2,t:0,dur:1,seed:Math.random()*99});blFire(x,y,10);blHit(x,y,1.05,14*dm,7);for(let i=0;i<5;i++)blOrb(x,y,i/5*TAU+rnd(0,1),3.6,dm*.8);}
function blAlive(e){return G.boss===e&&!e.dead&&!G.bu&&!e.exe;}
function updBelian(e,dt,d,toP,ux,uy,TF,pAlive){
 const sp=(st,o)=>{e.st=st;e.t=0;e.did=false;if(o)Object.assign(e,o);},fin=cd=>{e.st='chase';e.t=0;e.cd=cd*TF*((e.ph||0)>=1?.75:1);e.spin=0;e.hide=0;},dm=e.dm,EN=(e.ph||0)>=1;
 switch(e.st){
 case 'bIdle':case 'bExe':case 'bExA':enemyFric(e,dt,14);return true;
 case 'chase':{e.face+=angD(e.face,toP)*Math.min(1,dt*4);if(pAlive)steer(e,ux,uy,e.spd*(d<2.2?.3:1.15),dt,4);else steer(e,0,0,0,dt,4);e.farT=d>5?(e.farT||0)+dt:0;
  if(e.cd>0||!pAlive)return true;let p;
  if((d>6.5||e.farT>1.8)&&e.lastP!=='warp'&&Math.random()<.55)p='warp';
  else if(d<3){const o=['cleave','grasp','cleave','cross'].filter(x=>x!==e.lastP);p=o[ri(0,o.length-1)];}
  else{const o=['cross','tent','split','orbs','meteor','clone'].concat(EN?['split','clone','tent']:[]).filter(x=>x!==e.lastP);p=o[ri(0,o.length-1)];}
  if(e.forceP){p=e.forceP;e.forceP=null;}
  e.lastP=p;e.farT=0;e.spin=0;
  if(p==='cleave'){sp('bCvW',{sn:0});e.tg=addTG({type:'circle',x:e.x,y:e.y,r:3,dur:.55*TF,own:e});sfx('bHuff');}
  else if(p==='grasp'){sp('bGrW');sfx('bRoar');}
  else if(p==='cross'){sp('bXW');sfx('bCharge');}
  else if(p==='tent'){sp('bTnW');sfx('bRoar');}
  else if(p==='split'){sp('bSpW');sfx('bCharge');}
  else if(p==='orbs'){sp('bOrW');sfx('bCharge');}
  else if(p==='meteor'){sp('bMtW');sfx('bRoar');}
  else if(p==='clone'){sp('bClW');sfx('uGhost');}
  else sp('bWpW',{tg:null});
  return true;}
 // 심연 대회전: 둘레 원 → 한 바퀴(퍼지는 고리) → 반대로 한 바퀴 더
 case 'bCvW':enemyFric(e,dt,10);if(e.t>=.55*TF*(e.sn?.6:1)){killTG(e);sp('bCv');sfx('bSwing');}return true;
 case 'bCv':enemyFric(e,dt,10);e.spin=eOut(Math.min(1,e.t/.22))*TAU*(e.sn?-1:1);if(!e.did&&e.t>=.07){e.did=true;G.shake=Math.max(G.shake,9);blHit(e.x,e.y,3,16*dm,11);wallArc(e.x,e.y,0,TAU,2.9,14,3);uDRing(e.x,e.y,3.2,BLC,.35,3);blRing(e.x,e.y,6.5,11,dm);
   for(let i=0;i<20;i++){const a=i/20*TAU;addP({kind:'tw',x:e.x+Math.cos(a)*2.7,y:e.y+Math.sin(a)*2.7,z:rnd(10,30),vx:Math.cos(a)*2.4,vy:Math.sin(a)*2.4,vz:rnd(10,40),g:30,dur:.45,s:2.6,c:i%2?BLC:BLC2});}}
  if(e.t>=.28){e.spin=0;if(!e.sn){sp('bCvW',{sn:1});e.tg=addTG({type:'circle',x:e.x,y:e.y,r:3,dur:.33*TF,own:e});sfx('bHuff');}else sp('bCvR');}return true;
 case 'bCvR':enemyFric(e,dt,10);if(e.t>=.6*TF)fin(rnd(.4,.8));return true;
 // 중력 붕괴: 1.5초 끌어당김 → 안쪽 폭발 + 구체 8발
 case 'bGrW':enemyFric(e,dt,12);if(e.t>=.35){sp('bGr');e.tg=addTG({type:'circle',x:e.x,y:e.y,r:2.8,dur:1.5*TF,own:e});}return true;
 case 'bGr':{enemyFric(e,dt,12);const dx=e.x-P.x,dy=e.y-P.y,dd=Math.hypot(dx,dy)||1;if(dd>.9&&P.st!=='dash'&&P.st!=='dead'){const s=(EN?3.6:3)*dt,nx=P.x+dx/dd*s,ny=P.y+dy/dd*s;if(walkable(nx,ny,P.r)){P.x=nx;P.y=ny;}}
  {const a=rnd(0,TAU),r=rnd(2.5,5);addP({kind:'tw',x:e.x+Math.cos(a)*r,y:e.y+Math.sin(a)*r,z:rnd(4,40),vx:-Math.cos(a+.6)*r*1.4,vy:-Math.sin(a+.6)*r*1.4,vz:0,g:0,dur:.6,s:rnd(1.6,2.6),c:Math.random()<.5?BLC:BLC2});}
  G.shake=Math.max(G.shake,2+e.t*2);
  if(e.t>=1.5*TF){killTG(e);sp('bGrR');G.shake=Math.max(G.shake,16);G.flash=Math.max(G.flash,.2);sfx('bSlam');sfx('bQuake');blHit(e.x,e.y,2.8,18*dm,12);uDRing(e.x,e.y,3.4,BLC,.5,3);uLight(e.x,e.y,BLC,3,.5);FX.push({k:'crack',x:e.x,y:e.y,R:3,t:0,dur:1.6,seed:Math.random()*99});for(let i=0;i<8;i++)blOrb(e.x,e.y,i/8*TAU+.2,4.6,dm);blFire(e.x,e.y,20);}return true;}
 case 'bGrR':enemyFric(e,dt,10);if(e.t>=.75*TF)fin(rnd(.5,.9));return true;
 // 심연 십자: + 네 줄 → × 네 줄 → (분노) 여덟 줄
 case 'bXW':enemyFric(e,dt,12);if(!e.did){e.did=true;const n=EN?3:2,x=e.x,y=e.y,b0=toP;
   for(let s=0;s<n;s++)uLater(s*.55,()=>{if(!blAlive(e))return;const k=s===2?8:4,a1=b0+(s===1?PI_/4:s===2?PI_/8:0);for(let i=0;i<k;i++){const a=a1+i*TAU/k;addTG({type:'line',x,y,face:a,len:15,w:1,dur:s===2?.42:.5,done:()=>{if(G.boss===e&&!G.bu)blBeam(x,y,a,15,1,dm,i===0);}});}sfx('bCharge');uDRing(x,y,1.5,BLC,.3,2);});}
  if(e.t>=(EN?1.75:1.2)+.5)sp('bXR');return true;
 case 'bXR':enemyFric(e,dt,10);if(e.t>=.45*TF)fin(rnd(.4,.8));return true;
 // 촉수 연쇄: 주인공 발밑·둘레에 차례로
 case 'bTnW':{enemyFric(e,dt,12);const n=EN?9:6;if(!e.did&&e.t>=.3){e.did=true;for(let i=0;i<n;i++)uLater(i*.22,()=>{if(!blAlive(e))return;let x=P.x+P.vx*.35+rnd(-.4,.4),y=P.y+P.vy*.35+rnd(-.4,.4);if(i%3===2){const q=walkNear(P.x,P.y,1,2.6);if(q)[x,y]=q;}if(!walkable(x,y,.2)){x=P.x;y=P.y;}const big=i===n-1;addTG({type:'circle',x,y,r:big?1.1:.85,dur:.46,done:()=>{if(G.boss===e&&!G.bu)blTent(x,y,dm,big);}});});}
  if(e.t>=.3+n*.22+.6)sp('bTnR');return true;}
 case 'bTnR':enemyFric(e,dt,10);if(e.t>=.4*TF)fin(rnd(.4,.8));return true;
 // 화면 분할: 주인공이 있는 절반 → 반대쪽 절반 → (분노) 다시 처음 쪽
 case 'bSpW':enemyFric(e,dt,12);if(!e.did&&e.t>=.15){e.did=true;const R=buRoom(),vert=Math.random()<.5,mid=vert?(R.x0+R.x1)/2:(R.y0+R.y1)/2,first=vert?(P.x<mid?0:1):(P.y<mid?0:1);
   const half=s=>vert?(s?{x0:mid,y0:R.y0,x1:R.x1,y1:R.y1}:{x0:R.x0,y0:R.y0,x1:mid,y1:R.y1}):(s?{x0:R.x0,y0:mid,x1:R.x1,y1:R.y1}:{x0:R.x0,y0:R.y0,x1:R.x1,y1:mid});
   const go=(s,w,dl)=>uLater(dl,()=>{if(!blAlive(e))return;const r=half(s);addTG(Object.assign({type:'rect',x:(r.x0+r.x1)/2,y:(r.y0+r.y1)/2,dur:w,done:()=>{if(G.boss===e&&!G.bu)blHalf(r,dm);}},r));sfx('bCharge');});
   go(first,.62,0);go(1-first,.5,.95);if(EN)go(first,.42,1.75);}
  if(e.t>=(EN?2.6:1.9))sp('bSpR');return true;
 case 'bSpR':enemyFric(e,dt,10);if(e.t>=.5*TF)fin(rnd(.4,.8));return true;
 // 나선 구체: 3갈래(분노 4갈래 + 반대 나선)
 case 'bOrW':enemyFric(e,dt,12);e.face+=angD(e.face,toP)*Math.min(1,dt*6);if(e.t>=.45*TF)sp('bOr',{oa:toP,oT:0,oN:0});return true;
 case 'bOr':{enemyFric(e,dt,12);e.oT-=dt;const arms=EN?4:3;e.oa+=dt*1.7;if(e.oT<=0){e.oT=.11;e.oN++;for(let i=0;i<arms;i++){blOrb(e.x,e.y,e.oa+i*TAU/arms,5.2,dm);if(EN)blOrb(e.x,e.y,-e.oa*1.3+i*TAU/arms+.4,4.2,dm);}if(e.oN%3===1)sfx('orb');}
  if(e.t>=2.1)sp('bOrR');return true;}
 case 'bOrR':enemyFric(e,dt,10);if(e.t>=.5*TF)fin(rnd(.5,.9));return true;
 // 검은 별 낙하
 case 'bMtW':{enemyFric(e,dt,12);const n=EN?10:7;if(!e.did&&e.t>=.4){e.did=true;for(let i=0;i<n;i++)uLater(i*.16,()=>{if(!blAlive(e))return;let x,y;if(i===0||i===n-1){x=P.x;y=P.y;}else{const q=walkNear(P.x,P.y,1.2,5);if(!q)return;[x,y]=q;}addTG({type:'circle',x,y,r:1.05,dur:.62,done:()=>{if(G.boss===e&&!G.bu)blStar(x,y,dm);}});
     FX.push({k:'uL',t:0,dur:.62,dy:()=>y,draw:f=>{const k=f.t/f.dur,z=300*Math.pow(1-k,1.6),[sx,sy]=iso(x,y,z);ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(sx,sy,0,sx,sy,12);g.addColorStop(0,'rgba(255,240,255,.95)');g.addColorStop(.4,`rgba(${BLC},.75)`);g.addColorStop(1,`rgba(${BLC2},0)`);ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,12,0,TAU);ctx.fill();ctx.strokeStyle=`rgba(${BLC},.5)`;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx-14,sy-46);ctx.stroke();ctx.restore();ctx.fillStyle='#14121f';ctx.fillRect(Math.round(sx)-2,Math.round(sy)-2,4,4);}});});}
  if(e.t>=.4+n*.16+.8)sp('bMtR');return true;}
 case 'bMtR':enemyFric(e,dt,10);if(e.t>=.45*TF)fin(rnd(.4,.8));return true;
 // 그림자 분신: 사라졌다가 주인공 둘레 분신 3(분노 4)이 차례로 돌진, 마지막 분신 자리에 본체
 case 'bClW':enemyFric(e,dt,14);blFire(e.x,e.y,1);if(e.t>=.4*TF){sp('bCl');e.hide=1;kSmoke(e.x,e.y);sfx('uGhost');const n=EN?4:3,a0=rnd(0,TAU);e.cl=[];
   for(let i=0;i<n;i++){const a=a0+i*TAU/n;let x=P.x+Math.cos(a)*3.4,y=P.y+Math.sin(a)*3.4;if(!walkable(x,y,.6)){const q=walkNear(P.x,P.y,2.4,3.8,24);if(q)[x,y]=q;else{x=e.x;y=e.y;}}
    e.cl.push({type:'boss',bk:'belian',x,y,z:0,vx:0,vy:0,face:Math.atan2(P.y-y,P.x-x),st:'kBlS',t:0,enr:e.enr,ph:e.ph,seed:i+1,r:.78,al:0,go:.55+i*.38,done:0});kSmoke(x,y);}}return true;
 case 'bCl':{e.vx=e.vy=0;for(const c of e.cl){c.t+=dt;if(!c.done){c.al=Math.min(.8,c.al+dt*3);if(e.t<c.go-.42)c.face=Math.atan2(P.y-c.y,P.x-c.x);if(e.t>=c.go-.42&&!c.tg){c.tg=addTG({type:'line',x:c.x,y:c.y,face:c.face,len:7.5,w:1.1,dur:.42});sfx('bHuff');}
    if(e.t>=c.go){c.done=1;c.st='kTh';c.dash=.24;sfx('bRush');}}
   else if(c.dash>0){c.dash-=dt;const s=30*dt;for(let k=0;k<6;k++){const nx=c.x+Math.cos(c.face)*s/6,ny=c.y+Math.sin(c.face)*s/6;if(!walkable(nx,ny,.4))break;c.x=nx;c.y=ny;}
    if(!c.hit&&Math.hypot(P.x-c.x,P.y-c.y)<.95&&P.z<26){c.hit=1;hurtPlayer(14*dm,c.x,c.y,9);}addP({kind:'tw',x:c.x,y:c.y,z:rnd(10,50),vx:0,vy:0,vz:10,g:0,dur:.3,s:2.6,c:BLC});if(c.dash<=0)c.st='kThR';}
   else c.al=Math.max(0,c.al-dt*2.2);}
  const last=e.cl[e.cl.length-1];if(e.t>=last.go+.6){e.x=last.x;e.y=last.y;e.face=last.face;e.hide=0;e.cl=null;kSmoke(e.x,e.y);sp('bClR');}return true;}
 case 'bClR':enemyFric(e,dt,10);if(e.t>=.5*TF)fin(rnd(.4,.8));return true;
 // 차원 낙하: 심연으로 가라앉았다 주인공 머리 위에서 떨어짐 + 고리
 case 'bWpW':enemyFric(e,dt,14);blFire(e.x,e.y,2);if(e.t>=.35*TF){sp('bWp',{tg:null});e.hide=1;kSmoke(e.x,e.y);sfx('uGhost');uDRing(e.x,e.y,1.6,BLC,.35,2);}return true;
 case 'bWp':e.vx=e.vy=0;if(e.t>=.3&&!e.tg){let x=P.x+P.vx*.25,y=P.y+P.vy*.25;if(!walkable(x,y,e.r*.8)){x=P.x;y=P.y;}e.wx=x;e.wy=y;e.tg=addTG({type:'circle',x,y,r:2.2,dur:.5});sfx('bCharge');}
  if(e.tg&&e.t>=.5){e.x=e.wx;e.y=e.wy;e.hide=0;e.z=260*Math.pow(Math.max(0,1-(e.t-.5)/.3),2);}
  if(e.t>=.8){e.z=0;killTG(e);sp('bWpD');G.shake=Math.max(G.shake,15);sfx('bSlam');blHit(e.x,e.y,2.2,18*dm,12);uDRing(e.x,e.y,2.8,BLC,.4,3);FX.push({k:'crack',x:e.x,y:e.y,R:2.4,t:0,dur:1.4,seed:Math.random()*99});dustRing(e.x,e.y,16,2.2);blFire(e.x,e.y,16);blRing(e.x,e.y,6,9,dm);if(EN)uLater(.3,()=>{if(blAlive(e))blRing(e.x,e.y,6,9,dm);});}return true;
 case 'bWpD':enemyFric(e,dt,10);if(e.t>=.8*TF)fin(rnd(.4,.8));return true;
 }
 return false;}
// 분신 그리기(깊이 목록)
function blClones(L){const e=G.boss;if(!e||!e.cl)return;for(const c of e.cl){if(c.al<=.02)continue;L.push({d:c.y,f:()=>{const[ax,ay]=iso(c.x,c.y,0);try{sprite(ax,ay,()=>withChr(c,()=>drawKing(c)),c.al);}catch(_){}}});}}
// 테스트·후반부용: 지금 방을 왕의 방으로 바꿔 벨리안과 싸움
function belianFight(hp){ultReset();G.forceTheme='abyss';G.forceBk='belian';G.room=15;newRoom();G.forceTheme=null;G.forceBk=null;if(G.boss&&hp){G.boss.hp=G.boss.max=hp;}G.state='play';G.fade=1;}
// ===== 24차: 스테이지 3 몬스터 =====
// larmor 리빙 아머(근접 주력·정예 가능: 대검 휘두르기·돌진 찌르기, 일반 공격에 안 끊김) · garg 가고일(돌 자세 땐 단단함 → 깨어나 날며 급강하 두 번 → 다시 앉음)
// mage 성 마법사(거리 두고 별빛 구슬 3발·발밑 균열, 가까이 오면 차원문으로 순간 이동) · hound 사냥개(늑대 움직임, 더 빠르고 검붉은 털)
function updLarmor(e,dt,d,toP,ux,uy,canA,pAlive){
 if(e.st==='chase'){e.face=e.face+angD(e.face,toP)*Math.min(1,dt*5);if(!pAlive)steer(e,0,0,0,dt);else if(d>1.4||!e.see)steer(e,ux,uy,e.spd,dt);else steer(e,0,0,0,dt);
  if(e.cd<=0&&canA){if(d<2){e.st='wind';e.t=0;e.face=toP;e.tg=addTG({type:'sector',x:e.x,y:e.y,face:toP,r:2.1,arc:1.25,dur:.62,own:e,wk:1});}
   else if(d>2.6&&d<5.4&&Math.random()<dt*2){e.st='chW';e.t=0;e.face=toP;e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:5.2,w:.9,dur:.66,own:e});}}}
 else if(e.st==='wind'){enemyFric(e,dt,12);if(e.t>=.62){killTG(e);e.st='swing';e.t=0;e.did=false;e.vx=Math.cos(e.face)*4;e.vy=Math.sin(e.face)*4;sfx('swingC');
   FX.push({k:'slash',own:e,x:e.x,y:e.y,z:18,face:e.face,h0:1.3,h1:-1.3,e0:.1,e1:.1,R:2,t:0,act:.1,dur:.12,col:'143,200,255'});}}
 else if(e.st==='swing'){enemyFric(e,dt,8);if(!e.did&&e.t>=.05){e.did=true;if(inSector(P.x,P.y,e.x,e.y,e.face,2.1,1.25,P.r))hurtPlayer(13*e.dm,e.x,e.y,8);}if(e.t>=.18){e.st='rec';e.t=0;}}
 else if(e.st==='chW'){enemyFric(e,dt,12);if(e.t>=.66){killTG(e);e.st='rush';e.t=0;e.did=false;sfx('dash');}}
 else if(e.st==='rush'){e.vx=Math.cos(e.face)*10;e.vy=Math.sin(e.face)*10;if(Math.random()<.5)addP({kind:'tw',x:e.x,y:e.y,z:rnd(10,30),vx:0,vy:0,vz:10,g:0,dur:.3,s:2,c:'143,200,255'});
  if(!e.did&&Math.hypot(P.x-e.x,P.y-e.y)<e.r+P.r+.2){e.did=true;hurtPlayer(13*e.dm,e.x,e.y,9);}if(e.t>=.5){e.st='rec';e.t=0;}}
 else if(e.st==='rec'){enemyFric(e,dt,9);if(e.t>=.75){e.st='chase';e.cd=rnd(1,1.6);}}}
function updGarg(e,dt,d,toP,ux,uy,canA,pAlive){
 if(e.st==='chase'&&e.perch==null){e.perch=0;e.st='perch';e.t=0;e.pT=rnd(.8,2);}
 if(e.st==='perch'){e.vx=e.vy=0;e.face=e.face+angD(e.face,toP)*Math.min(1,dt*2);e.pT-=dt;if(pAlive&&(e.pT<=0||d<3.2)&&e.t>.6){e.st='wake';e.t=0;sfx('bHuff');}return;}
 if(e.st==='wake'){e.vx=e.vy=0;if(Math.random()<.4)dust(e.x+rnd(-.2,.2),e.y,1,.4);if(e.t>=.45){e.st='fly';e.t=0;e.dv=0;}return;}
 if(e.st==='fly'){e.fh=lerp(e.fh||0,22,Math.min(1,dt*4));e.face=toP;e.oa=(e.oa==null?Math.atan2(-(P.y-e.y),-(P.x-e.x)):e.oa)+dt*1.2*e.strafe;
  if(!e.see||!pAlive)steer(e,ux,uy,e.spd,dt,5);else{const tx=P.x+Math.cos(e.oa)*2.6,ty=P.y+Math.sin(e.oa)*2.6,ax=tx-e.x,ay=ty-e.y,l=Math.hypot(ax,ay)||1;steer(e,ax/l,ay/l,e.spd*Math.min(1,l/.8+.3),dt,5);}
  if(e.cd<=0&&d<4.2&&canA){e.st='wind';e.t=0;e.face=toP;e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:Math.min(4.8,d+1.2),w:.7,dur:.45,own:e});}return;}
 if(e.st==='wind'){enemyFric(e,dt,12);if(e.t>=.45){killTG(e);e.st='dive';e.t=0;e.did=false;e.vx=Math.cos(e.face)*11;e.vy=Math.sin(e.face)*11;sfx('eswing');}return;}
 if(e.st==='dive'){e.fh=Math.max(0,(e.fh||0)-dt*90);if(!e.did&&Math.hypot(P.x-e.x,P.y-e.y)<e.r+P.r+.15){e.did=true;hurtPlayer(9*e.dm,e.x,e.y,5);}if(e.t>=.36){e.st='rec';e.t=0;e.dv++;}return;}
 if(e.st==='rec'){enemyFric(e,dt,5);if(e.t>=.5){if(e.dv>=2){e.st='land';e.t=0;}else{e.st='fly';e.cd=rnd(.8,1.4);}}return;}
 if(e.st==='land'){enemyFric(e,dt,6);e.fh=Math.max(0,(e.fh||0)-dt*70);if(e.fh<=0){e.st='perch';e.t=0;e.pT=rnd(1.8,2.6);e.land=.2;dust(e.x,e.y,4,.8);sfx('land');}}}
function updMage(e,dt,d,toP,ux,uy,canA,pAlive){e.z=Math.max(e.z,0);e.blT=(e.blT||0)-dt;
 if(e.st==='chase'){e.face=e.face+angD(e.face,toP)*Math.min(1,dt*8);
  if(!pAlive)steer(e,0,0,0,dt);else if(!e.see)steer(e,ux,uy,e.spd,dt);else if(d<3.4)steer(e,-ux,-uy,e.spd,dt);else if(d>6)steer(e,ux,uy,e.spd,dt);else steer(e,-uy*e.strafe,ux*e.strafe,e.spd*.5,dt);
  if(Math.random()<dt*.4)e.strafe*=-1;
  if(pAlive&&d<2.3&&e.blT<=0){e.st='blink';e.t=0;e.blT=4;uDRing(e.x,e.y,.9,'120,150,255',.3,1);sfx('uGhost');return;}
  if(e.cd<=0&&d<8.5&&canA){e.shN=(e.shN||0)+1;if(e.shN%3===0){e.st='rW';e.t=0;e.rx=P.x+P.vx*.3;e.ry=P.y+P.vy*.3;e.tg=addTG({type:'circle',x:e.rx,y:e.ry,r:1.2,dur:.78,own:e});}
   else{e.st='wind';e.t=0;e.face=toP;e.tgs=[-.28,0,.28].map(o=>addTG({type:'line',x:e.x,y:e.y,face:toP+o,len:7.5,w:.3,dur:.58,own:e}));}}}
 else if(e.st==='wind'){enemyFric(e,dt,12);if(e.t>=.58){(e.tgs||[]).forEach(g=>g.dead=true);e.tgs=null;e.st='rec';e.t=0;sfx('orb');
   for(const o of[-.28,0,.28]){const a=e.face+o;B.push({type:'orb',x:e.x+Math.cos(a)*.4,y:e.y+Math.sin(a)*.4,z:26,vx:Math.cos(a)*7,vy:Math.sin(a)*7,r:.18,dmg:7*e.dm,life:2.6,t:0});}}}
 else if(e.st==='rW'){enemyFric(e,dt,12);if(e.t>=.78){killTG(e);e.st='rec';e.t=0;sfx('uShine');moonFlame(e.rx,e.ry,e.dm*.9,true);uDRing(e.rx,e.ry,1.2,'143,227,255',.3,2);if(Math.hypot(P.x-e.rx,P.y-e.ry)<1.2+P.r&&P.z<20)hurtPlayer(9*e.dm,e.rx,e.ry,6);}}
 else if(e.st==='blink'){e.vx=e.vy=0;if(e.t>=.25){let q=null;for(let k=0;k<20&&!q;k++){const a=rnd(0,TAU),r=rnd(4,6),x=P.x+Math.cos(a)*r,y=P.y+Math.sin(a)*r;if(walkable(x,y,.4)&&los(x,y,P.x,P.y))q=[x,y];}
   if(q){e.x=q[0];e.y=q[1];}e.st='rec';e.t=.2;uDRing(e.x,e.y,.9,'120,150,255',.3,1);for(let i=0;i<8;i++)addP({kind:'tw',x:e.x,y:e.y,z:rnd(10,40),vx:rnd(-1.5,1.5),vy:rnd(-1.5,1.5),vz:rnd(0,30),g:0,dur:.4,s:2,c:'170,200,255'});}}
 else if(e.st==='rec'){enemyFric(e,dt,10);if(e.t>=.55){e.st='chase';e.cd=rnd(1.7,2.4);}}
 if(e.st!=='wind'&&e.tgs){e.tgs.forEach(g=>g.dead=true);e.tgs=null;}}
// 그림(CHR 안, 옛 좌표계)
function drawLarmor(e){const[gx,gy]=iso(e.x,e.y,0),[fsx,fsy]=scrDir(e.face),sp=scrDir(e.face+Math.PI/2),z=e.z,walk=Math.hypot(e.vx,e.vy)>.3?1:0,ph=T*7+e.seed;
 let lean=0,jx=e.stun>0?Math.sin(T*60)*1.3:0,arm=0;if(e.st==='wind'){lean=-3*eOut(Math.min(1,e.t/.4));arm=1;}else if(e.st==='swing'){lean=7;arm=-1;}else if(e.st==='chW'){lean=-2;jx+=Math.sin(T*50)*.8;arm=.4;}else if(e.st==='rush'){lean=8;arm=.2;}
 const lx=fsx*lean+jx,ly=fsy*lean*.5,bob=walk?Math.abs(Math.sin(ph))*1.4:Math.sin(T*2+e.seed)*.6,bx=gx+lx,by=gy-z-17-bob+ly,hx=bx+fsx*1.2,hy=by-15;
 for(const s of[1,-1]){const w_=Math.sin(ph+(s>0?0:PI_))*2.4*walk;ln([bx+sp[0]*s*4,by+6],[gx+sp[0]*s*4+fsx*w_,gy-z-1],4.2,'#2e3250');el(gx+sp[0]*s*4+fsx*w_,gy-z-1,4,2.6,'#424868');}
 const sw=()=>{const a=e.face+(arm>0?1.9*arm:arm<0?-1.2:.9),[ax,ay]=scrDir(a),h=[bx+sp[0]*7,by-2],t=[h[0]+ax*24,h[1]+ay*12-(arm>0?14*arm:0)];ln(h,t,4.6,'#2a1a24');ln(h,t,3,'#c4cce6');if(!CO)ln(h,[lerp(h[0],t[0],.85),lerp(h[1],t[1],.85)],1,'#a87cff');ln([h[0]-ax*4,h[1]-ay*2],[h[0]+ax*3,h[1]+ay*1.5],2.4,'#e8bb55');};
 const back=fsy<-.2;if(back)sw();
 el(bx,by,11,11.5,grad(bx-7,by-8,bx+7,by+9,'#9aa2c4','#2e3250'));if(!CO){el(bx,by+6,10,3,'#3a2430');ctx.fillStyle='#e8bb55';ctx.fillRect(bx-1,by+5,2,3);el(bx+fsx*3,by-2,2.4,2.4,'rgba(143,200,255,.8)');}
 for(const s of[1,-1])el(bx+sp[0]*s*9,by-7+sp[1]*s*3,5.4,4.4,grad(bx-4,by-12,bx+4,by-2,'#9aa2c4','#424868'));
 el(hx,hy,8,8.6,grad(hx-6,hy-6,hx+6,hy+6,'#b9c4de','#30344e'));
 if(!CO){if(fsy>-.4){const vx=hx+fsx*3,vy=hy+1+fsy;ctx.fillStyle='#14121f';ctx.fillRect(vx-5,vy-1.4,10,2.8);ctx.fillStyle=e.st==='wind'||e.st==='chW'?'#ff7a8a':'#8fe3ff';ctx.fillRect(vx-3,vy-.6,2,1.6);ctx.fillRect(vx+1,vy-.6,2,1.6);}
  const fl=Math.sin(T*12+e.seed)*1.5;ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(120,180,255,.55)';ctx.beginPath();ctx.ellipse(hx-fsx*2,hy-10-fl,2.4,5+fl,0,0,TAU);ctx.fill();ctx.restore();
  ctx.fillStyle='#24326e';ctx.beginPath();ctx.moveTo(hx-fsx*2,hy-7);ctx.quadraticCurveTo(hx-fsx*9,hy-16,hx-fsx*12-2,hy-4);ctx.lineTo(hx-fsx*4,hy-5);ctx.fill();}
 if(!back)sw();}
function drawGarg(e){const[gx,gy]=iso(e.x,e.y,0),[fsx,fsy]=scrDir(e.face),sp=scrDir(e.face+Math.PI/2),st=e.st,per=st==='perch'||st==='wake'||st==='drop',fly=!per,z=e.z+(e.fh||0)+(fly?Math.sin(T*6+e.seed)*3:0);
 const jx=(e.stun>0||st==='wake')?Math.sin(T*60)*1.2:0,bx=gx+jx,by=gy-z-(per?10:16),stone=per&&st!=='wake',C0=stone?'#8f8bab':'#6a6688',C1=stone?'#4e4560':'#2e2a44',eye=stone?'#5e5470':st==='wind'||st==='dive'?'#ff4a5a':'#ff9a5a';
 const fl=fly?Math.sin(T*(st==='wind'?30:18)+e.seed):0;
 for(const s of[-1,1]){const W=per?7:14,up=per?-2:fl*8;ctx.fillStyle=CO||C1;ctx.beginPath();ctx.moveTo(bx+s*3,by-4);ctx.lineTo(bx+s*W,by-12-up);ctx.lineTo(bx+s*(W+2),by-2-up*.4);ctx.lineTo(bx+s*(W-3),by+1-up*.2);ctx.lineTo(bx+s*5,by+4);ctx.closePath();ctx.fill();
  if(!CO){ctx.strokeStyle=C0;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(bx+s*3,by-4);ctx.lineTo(bx+s*W,by-12-up);ctx.stroke();}}
 if(per)for(const s of[-1,1])el(bx+sp[0]*s*4,by+8,3,2,C1);
 el(bx,by,8,8.4,grad(bx-6,by-6,bx+6,by+7,C0,C1));const hx=bx+fsx*2,hy=by-9;el(hx,hy,6,5.6,grad(hx-4,hy-4,hx+4,hy+4,C0,C1));
 for(const s of[-1,1]){ctx.fillStyle=CO||'#d4cfe0';ctx.beginPath();ctx.moveTo(hx+sp[0]*s*3,hy-3);ctx.lineTo(hx+sp[0]*s*6,hy-10);ctx.lineTo(hx+sp[0]*s*5,hy-2);ctx.fill();}
 if(fsy>-.4&&!CO){pxEyes(hx,hy,e.face,2.2,2.4,eye,'#14121f',st==='dead');if(!stone){ctx.save();ctx.globalCompositeOperation='lighter';el(hx+fsx*2,hy+1,5,3,'rgba(255,90,80,.25)');ctx.restore();}}
 if(stone&&!CO){ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(bx-5,by-6,2,6);}}
function drawMage(e){const c=e;MAGEC=1;try{drawCaster(c);}finally{MAGEC=0;}if(CO)return;const[gx,gy]=iso(e.x,e.y,0),hov=6+Math.sin(T*3+e.seed)*2.5,[x,y]=[gx,gy-e.z-hov-44];
 ctx.fillStyle='#f4f0d8';ctx.beginPath();ctx.arc(x,y,4,0,TAU);ctx.fill();ctx.fillStyle='rgba(30,40,80,1)';ctx.beginPath();ctx.arc(x+2,y-1,3.4,0,TAU);ctx.fill();}
let MAGEC=0;
// ===== 24차: 스테이지 3 성 안(keep) 꾸밈 =====
// 바닥: 큰 대리석 판(남색·청회색 체크, 결, 금 상감 줄) + 왕실 청색 융단(은·금 테, 초승달 문장) / 벽: 달빛 창(n)·왕실 깃발(r)·방패 문장(s)
// 창에서 바닥으로 달빛(fdec 'moon') · 화로 푸른 불꽃 · 은빛 먼지
function keepDecor(m,fdAdd,fl){m.carpet=1;const{w,h,g}=m;m.amb.wins=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=g[y*w+x];if(v!==1||!m.wt||m.wt[y*w+x]!==1||tileOf(m,x,y+1)!==0)continue;if(wallDeco(m,x,y,50,true,v)!=='n')continue;
  m.amb.wins.push([x,y]);const q={k:'moon',x:x+.5,y:y+2.4,a:.55};if(fl(q.x,q.y))fdAdd(q,2.2);}
 for(let i=0;i<Math.round(w*h/40);i++){const x=rnd(1,w-1),y=rnd(1,h-1);if(fl(x,y))fdAdd({k:'glass',x,y,a:rnd(0,Math.PI)},.1);}}
function drawBrazierFlame(q){const[sx,sy]=iso(q.x,q.y,38),ab=q.k==='bl_brazier';ctx.save();for(let i=0;i<3;i++){const fl=Math.sin(T*11+i*2.1+q.x*5)*1.6,o=(i-1)*4;ctx.fillStyle=ab?(i===1?'#ff8ae0':'#aa3cc8'):i===1?'#8fe3ff':'#5f86e0';ctx.beginPath();ctx.ellipse(sx+o,sy-5-fl-(i===1?3:0),2.6,6+fl+(i===1?3:0),0,0,TAU);ctx.fill();}
 ctx.fillStyle=ab?'#fff0fa':'#e6f6ff';ctx.beginPath();ctx.ellipse(sx,sy-4,1.4,3,0,0,TAU);ctx.fill();ctx.restore();if(Math.random()<.08)addP({kind:'tw',x:q.x+rnd(-.1,.1),y:q.y,z:44,vx:rnd(-.2,.2),vy:0,vz:rnd(20,40),g:0,dur:.6,s:1.6,c:ab?BLC:'143,227,255'});}
function drawKeepWall(win,tx,ty,L,yb){
 if(win==='n'){const a=L(.26),b=L(.74),top=yb-47,bot=yb-12,cx=(a+b)/2,rr=(b-a)/2;ctx.fillStyle='#14121f';ctx.beginPath();ctx.moveTo(a-2,bot+2);ctx.lineTo(a-2,top+rr);ctx.arc(cx,top+rr,rr+2,Math.PI,0);ctx.lineTo(b+2,bot+2);ctx.closePath();ctx.fill();
  const g=ctx.createLinearGradient(0,top,0,bot);g.addColorStop(0,'#2a2c6a');g.addColorStop(1,'#5a6aa8');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(a,bot);ctx.lineTo(a,top+rr);ctx.arc(cx,top+rr,rr,Math.PI,0);ctx.lineTo(b,bot);ctx.closePath();ctx.fill();
  for(let k=0;k<4;k++){const sx=a+((tx*31+k*17)%9)/9*(b-a),sy=top+3+((tx*7+k*13)%11)/11*(bot-top-8);ctx.fillStyle=(T*2+k+tx)%3<2.6?'#e6ecf7':'#8f8bab';ctx.fillRect(sx,sy,1,1);}
  if(tx%3===0){ctx.fillStyle='#f4f0d8';ctx.beginPath();ctx.arc(cx+1,top+rr+3,4,0,TAU);ctx.fill();ctx.fillStyle='#2e3466';ctx.beginPath();ctx.arc(cx+3,top+rr+2,3.6,0,TAU);ctx.fill();}
  ctx.fillStyle='#3a3a4e';ctx.fillRect(cx-.6,top+2,1.2,bot-top-2);ctx.fillRect(a,top+rr+(bot-top-rr)*.45,b-a,1.2);ctx.fillStyle='#e8bb55';ctx.fillRect(a-2,bot+1,b-a+4,1.6);}
 else if(win==='r'){const a=L(.3),b=L(.7),top=yb-49,bot=yb-8+Math.sin(T*1.1+tx)*1,sw=Math.sin(T*1.1+tx)*1.2;ctx.fillStyle='#e8bb55';ctx.fillRect(a-3,top-1,b-a+6,2);ctx.fillStyle='#b0822e';ctx.fillRect(a-3,top+1,b-a+6,1);
  ctx.fillStyle='#24326e';ctx.beginPath();ctx.moveTo(a,top+2);ctx.lineTo(b,top+2);ctx.lineTo(b+sw,bot-4);ctx.lineTo((a+b)/2+sw,bot);ctx.lineTo(a+sw,bot-4);ctx.closePath();ctx.fill();ctx.fillStyle='#34489a';ctx.fillRect(a+2,top+2,b-a-4,bot-top-10);
  ctx.strokeStyle='#e8bb55';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(a+1,top+2);ctx.lineTo(a+1+sw,bot-4.5);ctx.lineTo((a+b)/2+sw,bot-1);ctx.lineTo(b-1+sw,bot-4.5);ctx.lineTo(b-1,top+2);ctx.stroke();
  const cx=(a+b)/2+sw*.4,cy=top+14;ctx.fillStyle='#ffc85a';ctx.fillRect(cx-4,cy,8,3);for(const o of[-4,-1,2])ctx.fillRect(cx+o,cy-3,2,3);ctx.fillStyle='#c8a8ff';ctx.fillRect(cx-.5,cy+.6,1.4,1.4);
  ctx.fillStyle='#f4f0d8';ctx.beginPath();ctx.arc(cx,cy+12,3.2,0,TAU);ctx.fill();ctx.fillStyle='#34489a';ctx.beginPath();ctx.arc(cx+1.6,cy+11,2.8,0,TAU);ctx.fill();}}
// ===== 24차: 스테이지 상점 · 금화 반출 · 캠프 금화 =====
// 런 금화 G.gold = 이 스테이지에서 번 금화(상점에서만 씀). 스테이지가 끝나면(클리어·사망·타이틀로) 번 금화(G.goldE)의 15%까지(남은 금화 안에서) 캠프 금화 CG로 반출, 아이템은 모두 사라짐
// 상점 등장: ① 숨겨진 방 종류 'shop'(상인이 서 있음) ② 방(2~4번째)을 정리하면 확률로 상인이 문에서 달려와 주인공을 멈춤(스테이지당 최대 2번, 4번째 방까지 못 만났으면 반드시)
// 판매: 회복 물약 · 얻을 수 있는 아이템 2~3 · 상인 전용 히든 버프(60%, 비쌈, 일반 아이템 약 5개 효과)
let CG=0;try{CG=Math.max(0,parseInt(localStorage.getItem('qk.gold.v1')||'0',10)||0);}catch(e){}
function cgSave(){try{localStorage.setItem('qk.gold.v1',String(CG));}catch(e){}}
const GMUL=()=>{const m=G.map;if(!m||m.camp)return 1;return [1,1.15,1.35,1.55,1.75][stageOf(G.room).id-1]||1;};
const p5=v=>Math.max(5,Math.round(v/5)*5);
function stageEnd(){if(G.carried||!G.room)return 0;G.carried=1;const c=Math.max(0,Math.min(G.gold||0,Math.floor((G.goldE||0)*.15)));CG+=c;cgSave();G.carryN=c;return c;}
const HBUF=[
 {id:'hb1',n:'용의 심장',sh:'gem',pc:'ru',fx:{atk:.4,hp:40,ls:.03}},
 {id:'hb2',n:'질풍의 깃',sh:'feather',pc:'sa',fx:{aspd:.3,spd:.18,dash:.3}},
 {id:'hb3',n:'별의 눈동자',sh:'star',pc:'go',fx:{crit:.25,atk:.2,area:.25}},
 {id:'hb4',n:'수호의 성배',sh:'shield',pc:'go',fx:{def:.3,hp:60,ls:.02}},
 {id:'hb5',n:'시간의 모래',sh:'orb',pc:'am',fx:{cd:.35,dash:.25,aspd:.15}},
 {id:'hb6',n:'왕의 인장',sh:'crown',pc:'go',fx:{atk:.25,aspd:.15,crit:.12,spd:.1}}];
for(const h of HBUF){const sh=ISH[h.sh]?h.sh:(ISH.star?'star':Object.keys(ISH)[0]);h.ic=mkIcon(sh,h.pc);h.d=itemDesc(h.fx);}
function shopGoods(){const g=[],M=GMUL();
 g.push({k:'heal',n:'회복 물약',d:'체력 40% 회복',v:.4,price:p5(60*M),ic:mkIcon('potion','ru')});
 if(Math.random()<.35)g.push({k:'heal',n:'큰 회복 물약',d:'체력 모두 회복',v:1,price:p5(150*M),ic:mkIcon('potion','go')});
 const pool=(TEST?ITEM.map(i=>i.id):IU).filter(id=>!(S.items||[]).includes(id)&&itemOk(ITEMI[id])&&!ITEMI[id].x);
 for(let i=0,n=ri(2,3);i<n&&pool.length;i++){const id=pool.splice(ri(0,pool.length-1),1)[0],it=ITEMI[id];g.push({k:'item',id,n:it.n,d:it.d,ic:it.ic,price:p5((110+(it.r||1)*55)*M*rnd(.9,1.1))});}
 if(Math.random()<.6||TEST){const own=S.hb||[],c=HBUF.filter(h=>!own.includes(h.id));if(c.length){const h=c[ri(0,c.length-1)];g.push({k:'hb',id:h.id,n:h.n,d:h.d,ic:h.ic,price:p5(560*M),hid:1});}}
 return g;}
function hbApply(h){S.hb=S.hb||[];S.hb.push(h.id);itemApply({fx:h.fx},1);}
// 상인: 복셀 모델(초록 망토·붉은 챙모자·큰 짐 가방), 달려오는 동안 주인공 멈춤
function merModel(){if(SS.M.merchant)return;const hx=(a,b,c)=>{let n=(a*73856093^b*19349663^c*83492791)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;};
 const sh=(X,Y,Z)=>{const r=Math.hypot(X-8,Y-8);if(Z<=13&&r<=4.4-Z*.06&&X>=4.6)return 1;if(Z>13&&Z<=19&&Math.hypot(X-8.4,Y-8,(Z-16)*1.05)<=3.1)return 2;if(Z>18.6&&Z<=19.8&&Math.hypot(X-8.2,Y-8)<=5.6)return 3;if(Z>19.8&&Z<=23.6&&Math.hypot(X-8,Y-8)<=2.9-(Z-19.8)*.12)return 3;
  if(X>=2.2&&X<=5.6&&Math.abs(Y-8)<=4.2&&Z>=6&&Z<=20)return 4;if(Z>20&&Z<=23&&X>=2.6&&X<=4.4&&Math.abs(Y-6.5)<=1)return 5;if(Z>20&&Z<=24&&Math.hypot(X-3.6,Y-10)<=1.2)return 6;
  if(Z>=9&&Z<=12&&Math.abs(Math.abs(Y-8)-4.4)<1.1&&X>=7&&X<=10)return 1;return 0;};
 SS.make('merchant',16,16,25,(x,y,z)=>{const X=x+.5,Y=y+.5,Z=z+.5,k=sh(X,Y,Z);if(!k)return null;const top=!sh(X,Y,Z+1),fr=!sh(X+1,Y,Z);
  if(k===1){if(Z>=8.4&&Z<=9.6)return Math.abs(Y-8)<1&&fr?'#ffc85a':'#6a3a18';if(fr&&Math.abs(Y-8)<.8&&Z<8)return '#e8bb55';return top?'#7fae7a':fr?'#4e8a5a':'#2f6a40';}
  if(k===2){if(fr&&X>10.6){if(Z>=16&&Z<=17.2&&Math.abs(Math.abs(Y-8)-1.3)<.6)return '#14121f';if(Z<15.4&&Math.abs(Y-8)<2.2)return '#f2e7d6';if(Z>=17.6&&Z<=18.6&&Math.abs(Y-8)<2.4)return '#f2e7d6';}return '#f2c8a0';}
  if(k===3){if(Z>19.8&&Z<=20.8)return '#e8bb55';return top?'#c4475f':'#9a2a3c';}
  if(k===4){if(Math.abs(Z-13)<.6||Math.abs(Y-8)<.5)return '#4a3424';return top?'#b08a5a':hx(x,y,z)>.5?'#8a5a34':'#7a4a2a';}
  if(k===5)return '#fbf5ea';if(k===6)return top?'#8fe3ff':'#4fb3d9';return '#2a1a24';},{vs:1/16,lh:2.5,ao:.28});}
function merSpawnRun(){const m=G.map,dr=m.door;merModel();let x=dr.x+.5,y=dr.y+1.4,best=-1;
 for(let k=0;k<40;k++){const a=-PI_/2+rnd(-1.3,1.3)+(k>24?rnd(-2,2):0),r=rnd(3.6,4.8),tx=P.x+Math.cos(a)*r,ty=P.y+Math.sin(a)*r;if(!walkable(tx,ty,.35)||!los(tx,ty,P.x,P.y))continue;const sc=-Math.abs(a+PI_/2);if(sc>best){best=sc;x=tx;y=ty;}}
 G.mer={x,y,face:Math.atan2(P.y-y,P.x-x),st:'in',t:0,goods:shopGoods()};dustRing(x,y,8,.8);sfx('uiOpen');if(STORY.tut)bark('fairy',pick1(LN.mer),2.6,1);}
function merSpawnSec(sc){G.shopN=(G.shopN||0)+1;merModel();G.mer={x:(sc.x0+sc.x1+1)/2,y:(sc.y0+sc.y1+1)/2-.2,face:PI_/2,st:'idle',t:0,goods:shopGoods(),sec:1};}
function merTick(dt){const r=G.mer;if(!r)return;r.t+=dt;const m=G.map;if(r.sec&&!(m.sec&&m.sec.open))return;
 const dx=P.x-r.x,dy=P.y-r.y,d=Math.hypot(dx,dy)||1e-4;
 if(r.st==='in'){P.vx=P.vy=0;if(P.st==='run')P.st='idle';P.buf=0;r.face=Math.atan2(dy,dx);const sp=6.2*dt;if(d>1.15){r.x+=dx/d*Math.min(sp,d-1.15);r.y+=dy/d*Math.min(sp,d-1.15);if(Math.random()<.4)dust(r.x,r.y,1,.4);}
  else{r.st='stop';r.t=0;sfx('coin');}}
 else if(r.st==='stop'){P.vx=P.vy=0;P.buf=0;if(r.t>=.45){r.st='idle';openShop();}}
 else{r.face=r.face+angD(r.face,Math.atan2(dy,dx))*Math.min(1,dt*3);r.near=d<1.5&&P.st!=='dead'&&(G.cleared||r.sec);if(r.near&&G.state==='play'&&P.buf>0&&(P.st==='idle'||P.st==='run')){P.buf=0;openShop();}}}
function merBlock(){const r=G.mer;if(!r||(r.sec&&!(G.map.sec&&G.map.sec.open)))return;const dx=P.x-r.x,dy=P.y-r.y,d=Math.hypot(dx,dy),R=.32+P.r;if(d<R&&d>1e-4){P.x=r.x+dx/d*R;P.y=r.y+dy/d*R;}}
function drawMer(L){const r=G.mer;if(!r||(r.sec&&!(G.map.sec&&G.map.sec.open)))return;L.push({d:r.y,f:()=>{shadow(r.x,r.y,.3,0,.4);const run=r.st==='in',bob=run?Math.abs(Math.sin(r.t*16))*3:Math.sin(T*2)*.6;SS.draw('merchant',r.x,r.y,bob,r.face);
  const[sx,sy]=iso(r.x,r.y,74+bob),X=Math.round(sx),Y=Math.round(sy);
  if(r.st==='in'||r.st==='stop'){ctx.fillStyle='#2a1a24';ctx.fillRect(X-5,Y-12,10,11);ctx.fillStyle='#fbf5ea';ctx.fillRect(X-4,Y-11,8,9);ctx.fillStyle='#e0475f';ctx.fillRect(X-1,Y-10,2,5);ctx.fillRect(X-1,Y-4,2,1);}
  else if(r.near&&G.state==='play'){const b=Math.round(Math.sin(T*5)*1.5);ctx.fillStyle='#2a1a24';ctx.fillRect(X-5,Y-12+b,10,10);ctx.fillStyle='#e8bb55';ctx.fillRect(X-4,Y-11+b,8,8);ctx.fillStyle='#fff0b0';ctx.fillRect(X-3,Y-10+b,2,5);ctx.fillStyle='#9a6f22';ctx.fillRect(X+2,Y-8+b,1,4);}}});}
function closeShop(){$('shop').hidden=true;if(G.state==='shop')G.state='play';sfx('uiClose');P.buf=0;}
// ===== 24차: 캠프 전용 무기 · 전용 날개(하급·중급·상급) =====
// 무기 키트(CH.w)마다 3단계. 가격 30·300·3000(캠프 금화 CG). 아이템 칸과 따로 저장 qk.gear.v1 = {own:{'sword:w1':1,'sword:g2':1…}, w:{sword:2}, g:{sword:1}}
// 무기 장착: 도트 무기 색이 단계별로 바뀜(칼날·장식·보석·손잡이) + 중급부터 장식·빛 줄, 상급은 빛·반짝임. 일반 공격·스킬·필살기 이펙트 색도 바뀜(GE)
// 날개 장착: 캐릭터 뒤에 날개(키트 컨셉별 모양, 단계마다 크고 화려하게) — 이펙트 변화 없음
const GTN=['하급','중급','상급'],GPRICE=[30,300,3000];
// c = [칼날 밝음, 칼날, 칼날 어둠, 장식 금속, 보석, 손잡이] · fx = 이펙트 색(단계별) · ws 날개 모양 · wc 날개 색 [어둠, 가운데, 밝음, 빛]
var GEARD={
 sword:{w:['기사단 장검','서약의 은검','여명의 성검'],c:[['#d4dcf0','#9aa6c8','#5a6488','#b88a4a','#e0475f','#5a3a2a'],['#f4f8ff','#c8d4ec','#7a88b0','#ffc85a','#ff5a7a','#7a1f33'],['#fffbe8','#ffe9a8','#d8a84a','#fff0b0','#ffffff','#e0475f']],fx:['200,220,255','255,214,110','255,246,190'],
  ws:'feather',wn:['견습 깃 날개','기사의 금빛 날개','여명의 대천사 날개'],wc:[['#7a6f5e','#d8d0c0','#f2ecdf','255,240,210'],['#9a6f22','#ffc85a','#fff0b0','255,214,110'],['#c8963a','#fff0b0','#ffffff','255,246,190']]},
 rapier:{w:['은빛 레이피어','별무리 레이피어','천성의 레이피어'],c:[['#e6ecf7','#b9c4de','#6a7498','#c4ccdf','#8fe3ff','#3b3e62'],['#ffffff','#d4dcff','#8a96d8','#e8bb55','#b08cff','#2c3a7a'],['#ffffff','#e6f2ff','#9ab8ff','#fff0b0','#ff9ad8','#4a62b8']],fx:['200,230,255','190,170,255','255,220,250'],
  ws:'crystal',wn:['별조각 날개','성운 날개','천성 날개'],wc:[['#5d6590','#b9c4de','#e6ecf7','200,230,255'],['#4a62b8','#a88ae6','#e4d6ff','190,170,255'],['#7458c0','#ffc0e8','#ffffff','255,220,250']]},
 spear:{w:['순찰 장창','질풍의 창','창공룡 창'],c:[['#d4dcf0','#93a0c4','#5d6590','#a87444','#4fb3d9','#6a3a18'],['#f4fbff','#bfe6ff','#5f86e0','#e6ecf7','#8fe3ff','#24326e'],['#ffffff','#c8f4ff','#4fb3d9','#fff0b0','#ffffff','#1e3a8a']],fx:['170,220,255','143,227,255','200,250,255'],
  ws:'feather',wn:['바람결 날개','질풍 날개','창공의 용익'],wc:[['#4a5078','#a8c4e0','#e6f2ff','170,220,255'],['#2c5a9a','#8fe3ff','#e6f8ff','143,227,255'],['#1e3a8a','#bfeeff','#ffffff','200,250,255']]},
 glaive:{w:['초승 글레이브','월광 글레이브','만월의 글레이브'],c:[['#d4dcf0','#8a94b8','#4e5476','#93a0c4','#8fe3ff','#2e3250'],['#f0f6ff','#b8c8f0','#6a7ab8','#e6ecf7','#c8a8ff','#24326e'],['#ffffff','#e4ecff','#a8b8ff','#fff0b0','#ffffff','#34489a']],fx:['180,200,255','200,190,255','230,236,255'],
  ws:'crystal',wn:['초승 날개','월광 날개','만월의 날개'],wc:[['#30344e','#8a94b8','#d4dcf0','180,200,255'],['#2c3a7a','#a8b8f0','#f0f6ff','200,190,255'],['#46307e','#e4ecff','#ffffff','230,236,255']]},
 xbow:{w:['사냥꾼 석궁','숲지기 석궁','세계수 석궁'],c:[['#c4ccdf','#8a94b8','#4e5476','#8a5a34','#5cc46a','#4a3424'],['#e6f4d8','#a0cc60','#2f8a46','#e8bb55','#7fe0a0','#2f4a2a'],['#f4ffe0','#c8f080','#5cc46a','#fff0b0','#ffffff','#1d5030']],fx:['170,230,140','150,240,120','220,255,170'],
  ws:'leaf',wn:['새싹 잎 날개','숲의 날개','세계수 날개'],wc:[['#2f6a40','#5cc46a','#a0cc60','170,230,140'],['#1d5030','#7fae5a','#c8f080','150,240,120'],['#2f8a46','#c8f080','#fff0b0','220,255,170']]},
 bow:{w:['느릅 장궁','매의 장궁','태양새 장궁'],c:[['#e6ecf7','#b9c4de','#5d6590','#a87444','#ffc85a','#6a3a18'],['#fff6e0','#f0d090','#a87444','#e8bb55','#ff9a5a','#6a3a18'],['#ffffff','#ffe9a8','#ff9a5a','#fff0b0','#ff6a3a','#b0582a']],fx:['255,220,160','255,190,110','255,230,140'],
  ws:'feather',wn:['매 깃 날개','수리 날개','태양새 날개'],wc:[['#5a3a2a','#a87444','#dcbc8c','255,220,160'],['#6a3a18','#c88a4a','#f0d090','255,190,110'],['#b0582a','#ffb04a','#fff0b0','255,230,140']]},
 gun:{w:['갑판 장총','제독의 장총','유령선장 장총'],c:[['#c4ccdf','#7a82a8','#3b3e62','#a87444','#e0475f','#5a3a2a'],['#e6ecf7','#9aa6c8','#2c3a7a','#ffc85a','#ff5a7a','#3a2430'],['#e6fff8','#a0f0e0','#3a8a8a','#c8fff0','#8fe3ff','#24326e']],fx:['255,210,150','255,200,90','150,255,230'],
  ws:'mech',wn:['놋쇠 증기 날개','제독의 기계 날개','유령선 돛 날개'],wc:[['#6a4a2a','#b08a5a','#e8bb55','255,210,150'],['#9a6f22','#e8bb55','#fff0b0','255,200,90'],['#24526a','#8fe3d8','#e6fff8','150,255,230']]},
 pistol:{w:['쌍둥이 권총','장미 권총','불사조 권총'],c:[['#c4ccdf','#8a94b8','#4e5476','#c4ccdf','#e0475f','#3a2430'],['#f4e6ec','#e0a0b8','#a8324a','#e8bb55','#ff5a7a','#3a2430'],['#fff6e0','#ffc85a','#e8632a','#fff0b0','#ffffff','#6e1f33']],fx:['255,170,150','255,110,140','255,170,80'],
  ws:'flame',wn:['불씨 날개','화염 날개','불사조 날개'],wc:[['#6e1f33','#e0475f','#ff9a5a','255,170,150'],['#a8324a','#ff6a3a','#ffc85a','255,140,80'],['#e8632a','#ffc85a','#fff6c0','255,200,90']]},
 whip:{w:['가죽 채찍','장미 채찍','흑장미 왕의 채찍'],c:[['#c08a5a','#8a5a34','#4a3424','#c4ccdf','#e0475f','#3a2430'],['#ff9ab0','#c4475f','#6e1f33','#e8bb55','#ff5a7a','#2f6a40'],['#e0a0ff','#5a2a6a','#24102e','#fff0b0','#ff3a5a','#14121f']],fx:['230,140,160','255,110,150','200,90,255'],
  ws:'petal',wn:['꽃잎 날개','장미 날개','흑장미 날개'],wc:[['#a8324a','#ff7a8a','#ffc0c6','255,160,180'],['#6e1f33','#e0475f','#ff9ab0','255,110,150'],['#24102e','#5a2a6a','#e0475f','200,90,255']]},
 silk:{w:['명주 띠','나비 비단','오로라 비단'],c:[['#fbf5ea','#e6d8f0','#a89bc4','#c4ccdf','#f4a6b8','#7458c0'],['#ffffff','#ffd0e8','#d88ab8','#e8bb55','#ff9ad8','#7458c0'],['#ffffff','#d0fff0','#a0b0ff','#fff0b0','#ffffff','#5a3f9a']],fx:['255,200,230','255,170,220','200,240,255'],
  ws:'butterfly',wn:['명주 나비 날개','비단 나비 날개','오로라 나비 날개'],wc:[['#a89bc4','#e6d8f0','#ffffff','255,220,240'],['#d88ab8','#ffb0d8','#ffffff','255,170,220'],['#5a8ad8','#a0f0e0','#ffffff','200,240,255']]},
 gsword:{w:['북방 대검','전쟁군주 대검','패왕 흑염검'],c:[['#c4ccdf','#8a94b8','#4e5476','#a87444','#e0475f','#4a3424'],['#e6ecf7','#a8b0c8','#5a3040','#e8bb55','#ff3a4a','#3a1424'],['#5a4a6a','#2a1a3a','#14121f','#ff6a3a','#ff3a2a','#14121f']],fx:['255,170,130','255,90,80','255,80,40'],
  ws:'flame',dark:1,wn:['잿불 날개','흑염 날개','패왕의 흑염익'],wc:[['#2a1a24','#5a4a5a','#ff9a5a','255,150,90'],['#14121f','#3a2430','#ff5a3a','255,90,60'],['#0a0810','#2a1a3a','#ff3a2a','255,80,40']]},
 hammer:{w:['강철 망치','지진 망치','용암왕 망치'],c:[['#c4ccdf','#8a94b8','#4e5476','#a87444','#e8963a','#5a3a2a'],['#d8d0c0','#a8968a','#5a4a3a','#e8bb55','#ff9a3a','#3a2430'],['#ffe0a0','#ff7a2a','#7a2a14','#fff0b0','#ffffff','#2a1a24']],fx:['255,200,140','255,160,80','255,120,40'],
  ws:'rock',wn:['바위 날개','용암 날개','화산왕 날개'],wc:[['#4e4560','#8a7f6c','#b4aac0','255,180,120'],['#3a3040','#6a5e72','#ff9a3a','255,150,60'],['#2a1a24','#5a3a3a','#ffc85a','255,120,40']]},
 knuck:{w:['철 너클','금강 너클','백열 너클'],c:[['#c4ccdf','#8a94b8','#4e5476','#c4ccdf','#e8bb55','#5a3a2a'],['#fff0b0','#e8bb55','#9a6f22','#ffffff','#ff5a3a','#7a1f33'],['#ffffff','#fff6d0','#ffc85a','#ffffff','#8fe3ff','#e8bb55']],fx:['255,220,150','255,200,90','255,255,220'],
  ws:'energy',wn:['기의 날개','금강 기익','백열 기익'],wc:[['#9a6f22','#e8bb55','#fff0b0','255,220,150'],['#c8963a','#ffc85a','#ffffff','255,200,90'],['#ffc85a','#fff6d0','#ffffff','255,255,220']]},
 claw:{w:['강철 클로','맹수 클로','진홍 야수 클로'],c:[['#e6ecf7','#a8b0c8','#5d6590','#4e5476','#e0475f','#3a2430'],['#fff0f0','#ff9a9a','#a8324a','#3a2430','#ff3a4a','#2a1a24'],['#fff0f0','#ff5a6a','#6e1f33','#ffc85a','#ffffff','#14121f']],fx:['255,170,170','255,110,110','255,60,90'],
  ws:'bat',wn:['그림자 날개','맹수 날개','진홍 야수 날개'],wc:[['#2a1a24','#4a3a5a','#8a7a9a','200,170,220'],['#3a1424','#6e1f33','#c4475f','255,110,110'],['#14121f','#a8324a','#ff7a8a','255,60,90']]}};
var GEARS={own:{},w:{},g:{}};try{const v=JSON.parse(localStorage.getItem('qk.gear.v1')||'null');if(v&&v.own)GEARS=Object.assign({own:{},w:{},g:{}},v);}catch(e){}
function gearSave(){try{localStorage.setItem('qk.gear.v1',JSON.stringify(GEARS));}catch(e){}}
setTimeout(()=>{try{applyGear();}catch(e){}},0);
var GE=null,GEW=null,GWG=null,GPV=null; // GE 이펙트 · GEW 무기 그림 · GWG 날개 · GPV 대장간 미리보기(장착 대신 잠깐 보여 줌)
function shadeH(h,k){const n=parseInt(h.slice(1),16),f=v=>Math.max(0,Math.min(255,Math.round(v*k)));return '#'+[f(n>>16),f((n>>8)&255),f(n&255)].map(v=>v.toString(16).padStart(2,'0')).join('');}
function gearMake(kit,wt,gt){const D=GEARD[kit];if(!D)return[null,null,null];let e=null,w=null,g=null;
 if(wt>0){const c=D.c[wt-1];const m={'#e8bb55':c[3],'#e6ecf7':c[0],'#93a0c4':c[1],'#5d6590':c[2],'#3b3e62':shadeH(c[2],.75),'#4fb3d9':c[4],'#8fe3ff':c[4],'#a88ae6':c[4],'#7458c0':c[2],'#5cc46a':c[4],'#e0475f':c[4],'#f2e7d6':c[0],'#8a5a34':c[5],'#6a3a18':shadeH(c[5],.8),'#a87444':shadeH(c[5],1.25),'#6e4426':c[5],'#4a3424':shadeH(c[5],.7),'#f4a6b8':c[4],'#e4d6ff':c[0]};
  w={t:wt,c,map:m,pal:{blade:c[1],bladeH:c[0],bladeE:c[2],steelL:c[0],steel:c[1],steelD:c[2],metal:c[1],metalD:c[2],metalL:c[0],grip:c[5],wood:c[5],woodD:shadeH(c[5],.7),woodL:shadeH(c[5],1.3),leather:c[5],leatherD:shadeH(c[5],.7),buckle:c[3],rope:c[3]},fx:D.fx[wt-1]};
  e={t:wt,fx:D.fx[wt-1],fx2:wt>=3?D.fx[Math.max(0,wt-2)]:null};}
 if(gt>0)g={t:gt,st:D.ws,c:D.wc[gt-1],dark:D.dark};
 return[e,w,g];}
function applyGear(){if(!GEARD)return;const k=CH&&CH.w;[GE,GEW,GWG]=gearMake(k,GEARS.w[k]||0,GEARS.g[k]||0);if(typeof buildSkl==='function'&&CH)buildSkl();}
// 캔버스 색 바꿔 그리기(무기 그림의 고정 색을 단계 색으로)
function withCols(map,fn){const c=ctx,P_=CanvasRenderingContext2D.prototype,pf=Object.getOwnPropertyDescriptor(P_,'fillStyle'),ps=Object.getOwnPropertyDescriptor(P_,'strokeStyle'),mp=v=>typeof v==='string'&&map[v.toLowerCase()]||v;
 Object.defineProperty(c,'fillStyle',{configurable:true,get(){return pf.get.call(c);},set(v){pf.set.call(c,mp(v));}});Object.defineProperty(c,'strokeStyle',{configurable:true,get(){return ps.get.call(c);},set(v){ps.set.call(c,mp(v));}});
 try{fn();}finally{delete c.fillStyle;delete c.strokeStyle;}}
var SGLOW=[]; // 스프라이트 위에 덧그리는 빛(외곽선 처리 뒤, lighter)
function gearWeapon(h,t,pal,kind,glow){const W=GPV?GPV[1]:GEW;if(!W||CO){drawWeapon(h,t,pal,kind,glow);return;}
 withCols(W.map,()=>drawWeapon(h,t,Object.assign({},pal,W.pal),kind,glow));
 const vx=t[0]-h[0],vy=t[1]-h[1],l=Math.hypot(vx,vy)||1,ux=vx/l,uy=vy/l,nx=-uy,ny=ux,c=W.c,T_=W.t,g0=[h[0]+ux*2.4,h[1]+uy*2.4];
 // 장식: 보석(하급부터) · 코등이 날개(중급) · 왕관 가시(상급)
 if(T_>=2){ctx.fillStyle=c[3];for(const s of[-1,1]){ctx.beginPath();ctx.moveTo(g0[0]+nx*s*1.4,g0[1]+ny*s*1.4);ctx.lineTo(g0[0]+nx*s*(T_>=3?6.4:4.6)-ux*2.4,g0[1]+ny*s*(T_>=3?6.4:4.6)-uy*2.4);ctx.lineTo(g0[0]+nx*s*2.2+ux*.6,g0[1]+ny*s*2.2+uy*.6);ctx.closePath();ctx.fill();}}
 if(T_>=3){ctx.fillStyle=c[3];for(const s of[-1,0,1]){const b=[g0[0]+nx*s*2.2+ux*1.2,g0[1]+ny*s*2.2+uy*1.2];ctx.beginPath();ctx.moveTo(b[0]-ux*.8,b[1]-uy*.8);ctx.lineTo(b[0]+ux*2.6+nx*s*.6,b[1]+uy*2.6+ny*s*.6);ctx.lineTo(b[0]+nx*.8,b[1]+ny*.8);ctx.fill();}}
 ctx.fillStyle=c[4];ctx.fillRect(g0[0]-1,g0[1]-1,2.2,2.2);
 if(kind!=='fist'&&kind!=='claw'&&kind!=='knuck'){ctx.strokeStyle=T_>=2?c[0]:c[4];ctx.lineWidth=T_>=3?1.6:1.1;ctx.beginPath();ctx.moveTo(g0[0]+ux*2,g0[1]+uy*2);ctx.lineTo(lerp(g0[0],t[0],.78),lerp(g0[1],t[1],.78));ctx.stroke();}
 if(!SPR)return;const m=ctx.getTransform(),pt=(x,y)=>[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f],H=pt(...h),Tt=pt(...t),G0=pt(...g0),fx=W.fx;
 SGLOW.push((g,ox,oy)=>{const A=[H[0]+ox,H[1]+oy],B=[Tt[0]+ox,Tt[1]+oy];g.globalCompositeOperation='lighter';g.lineCap='round';
  if(T_>=2){const pu=T_>=3?.5+.35*Math.sin(T*6):.32;g.strokeStyle=`rgba(${fx},${pu*.5})`;g.lineWidth=T_>=3?7:4.5;g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.stroke();g.strokeStyle=`rgba(255,255,255,${pu*.55})`;g.lineWidth=1.2;g.beginPath();g.moveTo(lerp(A[0],B[0],.25),lerp(A[1],B[1],.25));g.lineTo(B[0],B[1]);g.stroke();}
  if(T_>=1){const gl=.5+.5*Math.sin(T*4),X=Math.round(G0[0]+ox),Y=Math.round(G0[1]+oy);g.fillStyle=`rgba(${fx},${.35+.4*gl})`;g.fillRect(X-1,Y-1,3,3);}
  if(T_>=3){for(let i=0;i<5;i++){const k=((T*.8+i*.21)%1),a=Math.sin(k*Math.PI);if(a<.35)continue;const X=Math.round(lerp(A[0],B[0],.2+k*.8)+Math.sin(T*3+i*2)*3),Y=Math.round(lerp(A[1],B[1],.2+k*.8)+Math.cos(T*2.6+i)*2);
    g.fillStyle=`rgba(255,255,255,${a})`;g.fillRect(X,Y-1,1,3);g.fillRect(X-1,Y,3,1);if(a>.85){g.fillStyle=`rgba(${fx},.8)`;g.fillRect(X,Y-2,1,1);g.fillRect(X,Y+2,1,1);g.fillRect(X-2,Y,1,1);g.fillRect(X+2,Y,1,1);}}
   const r=3.5+Math.sin(T*5)*1,G=g.createRadialGradient(B[0],B[1],0,B[0],B[1],r);G.addColorStop(0,`rgba(255,255,255,.5)`);G.addColorStop(1,`rgba(${fx},0)`);g.fillStyle=G;g.beginPath();g.arc(B[0],B[1],r,0,TAU);g.fill();}
  else if(T_===2&&Math.sin(T*2.2)>.93){const X=Math.round(lerp(A[0],B[0],.7)),Y=Math.round(lerp(A[1],B[1],.7));g.fillStyle='rgba(255,255,255,.9)';g.fillRect(X,Y-1,1,3);g.fillRect(X-1,Y,3,1);}
  g.globalCompositeOperation='source-over';});}
// 날개: 등 위쪽에서 양옆으로. 로컬 좌표(u = 바깥 0~1, v = 위 px) → 화면(옆 방향 sxp, 몸을 돌리면 좁아짐)
function drawWings(K){const W=GPV?GPV[2]:GWG;if(!W)return;const{bx,by,sxp,fsx,fsy,o,spd}=K,t=W.t,c=W.c,span=[12,16,21][t-1],hg=[10,13,17][t-1],n=[4,6,8][t-1];
 const fl=Math.sin(T*(spd>.3?10:3.2))*(spd>.3?.22:.12),R0=[bx-fsx*1.4,by-1.5*o.sqy-o.bob*.2],WZ=[2.1,2.3,2.5][t-1];ctx.save();ctx.translate(R0[0],R0[1]);ctx.scale(WZ,WZ);ctx.translate(-R0[0],-R0[1]);
 for(const s of[-1,1]){const P_=(u,v)=>{const uu=u*(1-Math.abs(fl)*.25),vv=v+fl*u*span*.6;return[R0[0]+sxp[0]*s*uu*span,R0[1]+sxp[1]*s*uu*span*.55-vv];};
  const poly=(pts,col)=>{ctx.fillStyle=CO||col;ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fill();};
  const st=W.st;
  if(st==='feather'||st==='leaf'){for(let L=(t>=3?1:0);L>=0;L--)for(let i=n-1;i>=0;i--){const k=i/(n-1),th=lerp(1.05,-.45,k),len=(1-k*.42)*(L?.72:1),tv=Math.sin(th)*len*hg*.85+hg*.25,tip=[Math.cos(th)*len,tv],b0=[.08+k*.12,2+k*1.5],w=st==='leaf'?(L?2.4:3.4):(L?1.8:2.6);
    const A=P_(b0[0],b0[1]+w),B=P_(tip[0],tv),C=P_(b0[0],b0[1]-w),M=P_((b0[0]+tip[0])*.55,(b0[1]+tv)*.55+(st==='leaf'?w*.9:w*.5));
    poly([A,M,B,C],L?c[2]:(i%2?c[1]:shadeH(c[1],.9)));if(!CO){ctx.strokeStyle=L?c[1]:c[0];ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(...P_(b0[0],b0[1]));ctx.lineTo(...B);ctx.stroke();}}
   if(!CO){ctx.strokeStyle=c[0];ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(...P_(0,1));ctx.quadraticCurveTo(...P_(.45,hg*1.05),...P_(.95,hg*.95));ctx.stroke();}}
  else if(st==='crystal'){for(let i=0;i<n;i++){const k=i/(n-1),th=lerp(.95,-.35,k),len=1-k*.35,tp=P_(Math.cos(th)*len,Math.sin(th)*len*hg+hg*.35),b1=P_(.06+k*.1,3+k*2),b2=P_(.16+k*.14,1+k*2),md=P_(Math.cos(th)*len*.55,Math.sin(th)*len*hg*.55+hg*.3);
    poly([b1,tp,b2],i%2?c[1]:c[2]);if(!CO)poly([b1,tp,md],c[0]);}}
  else if(st==='mech'){const ribs=[];for(let i=0;i<n;i++){const k=i/(n-1),th=lerp(1,-.4,k);ribs.push(P_(Math.cos(th)*(1-k*.25),Math.sin(th)*(1-k*.25)*hg+hg*.3));}
   const r0=P_(.05,2);for(let i=0;i<ribs.length-1;i++)poly([r0,ribs[i],ribs[i+1]],i%2?(t>=3?'rgba(200,255,240,.92)':c[2]):(t>=3?'rgba(150,230,220,.92)':shadeH(c[2],.85)));
   if(!CO)for(const r of ribs){ctx.strokeStyle=c[1];ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(r0[0],r0[1]);ctx.lineTo(r[0],r[1]);ctx.stroke();ctx.fillStyle=c[0];ctx.fillRect(r[0]-1,r[1]-1,2,2);}
   if(!CO){ctx.fillStyle=c[1];ctx.beginPath();ctx.arc(r0[0],r0[1],2.4,0,TAU);ctx.fill();}}
  else if(st==='flame'){for(let i=0;i<n;i++){const k=i/(n-1),th=lerp(1.1,-.2,k),fl2=Math.sin(T*9+i*1.7)*.08,len=(1-k*.3)*(1+fl2),b0=P_(.05+k*.08,2+k),tp=P_(Math.cos(th)*len,Math.sin(th)*len*hg+hg*.45),w1=P_(.18+k*.2,hg*.5-k*2),w2=P_(.1+k*.22,-k*1.5);
    poly([b0,w1,tp,w2],W.dark?(i%2?c[0]:c[1]):(i%2?c[1]:c[0]));if(!CO){const m1=P_(Math.cos(th)*len*.55,Math.sin(th)*len*hg*.55+hg*.3);poly([b0,m1,P_(Math.cos(th)*len*.8,Math.sin(th)*len*hg*.8+hg*.42),P_(.12,1)],c[2]);}}}
  else if(st==='petal'){for(let i=0;i<n*2;i++){const k=i/(n*2-1),th=lerp(1,-.35,k),r=(1-k*.35)*(i%2?.72:1),p=P_(Math.cos(th)*r*.85,Math.sin(th)*r*hg*.85+hg*.3),rr=[1.5,1.7,1.9][t-1];ctx.fillStyle=CO||(i%2?c[1]:c[2]);ctx.beginPath();ctx.ellipse(p[0],p[1],rr,rr*.8,th,0,TAU);ctx.fill();
    if(!CO){ctx.fillStyle=c[0];ctx.fillRect(p[0]-.5,p[1]-.5,1,1);}}
   if(!CO){ctx.strokeStyle=c[0];ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(...P_(0,2));ctx.quadraticCurveTo(...P_(.5,hg*.9),...P_(.9,hg*.6));ctx.stroke();}}
  else if(st==='butterfly'){const up=[P_(.02,3),P_(.35,hg*1.15),P_(.95,hg*1.2),P_(1,hg*.55),P_(.4,hg*.2)],lo=[P_(.02,1),P_(.4,-hg*.15),P_(.7,-hg*.55),P_(.4,-hg*.6),P_(.12,-hg*.2)];
   poly(up,c[1]);poly(lo,c[1]);if(!CO){poly([P_(.12,3),P_(.4,hg*.95),P_(.85,hg*1.02),P_(.82,hg*.6),P_(.4,hg*.35)],c[2]);for(const q of[[.6,hg*.8],[.8,hg*.75],[.45,-hg*.3]]){const p=P_(...q);ctx.fillStyle=t>=3?['#ff9ad8','#8fe3ff','#fff0b0'][Math.floor(T*3+q[0]*9)%3]:c[0];ctx.beginPath();ctx.arc(p[0],p[1],1.6+t*.3,0,TAU);ctx.fill();}
    ctx.strokeStyle=c[0];ctx.lineWidth=.9;ctx.beginPath();up.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.stroke();}}
  else if(st==='bat'){const tips=[];for(let i=0;i<4;i++){const k=i/3,th=lerp(.9,-.5,k);tips.push(P_(Math.cos(th)*(1-k*.2),Math.sin(th)*(1-k*.2)*hg+hg*.4));}
   const r0=P_(.04,2),sc=[];for(let i=0;i<tips.length-1;i++){const a=tips[i],b=tips[i+1],m=[(a[0]+b[0])/2-(b[1]-a[1])*.18,(a[1]+b[1])/2+(b[0]-a[0])*.18];sc.push(a,m);}sc.push(tips[3]);
   poly([r0,...sc],c[1]);if(!CO){poly([r0,tips[0],P_(.45,hg*.6),P_(.3,2)],c[2]);for(const tp of tips){ctx.strokeStyle=c[0];ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(r0[0],r0[1]);ctx.lineTo(tp[0],tp[1]);ctx.stroke();}const a=tips[0];ctx.fillStyle=c[2];ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(a[0]+sxp[0]*s*2,a[1]-3);ctx.lineTo(a[0]-sxp[0]*s*.5,a[1]-1);ctx.fill();}}
  else if(st==='rock'){for(let i=0;i<n;i++){const k=i/(n-1),th=lerp(1,-.35,k),r=(1-k*.3),bob=Math.sin(T*2+i)*1.2,p=P_(Math.cos(th)*r*.9,Math.sin(th)*r*hg*.9+hg*.3+bob),q=(1.3+(1-k)*.9)*(i%3?1:1.25);
    poly([[p[0]-q,p[1]],[p[0]-q*.4,p[1]-q],[p[0]+q,p[1]-q*.6],[p[0]+q*.8,p[1]+q*.7],[p[0]-q*.3,p[1]+q]],i%2?c[0]:c[1]);if(!CO&&t>=2){ctx.fillStyle=c[2];ctx.fillRect(p[0]-q*.4,p[1]-.4,q*.8,1);}}}
  else if(st==='energy'){for(let L=0;L<(t>=3?3:2);L++)for(let i=0;i<n;i++){const k=i/(n-1),th=lerp(1.05,-.3,k)+Math.sin(T*6+i+L)*.05,len=(1-k*.35)*(1-L*.18),tp=P_(Math.cos(th)*len,Math.sin(th)*len*hg+hg*.4),b0=P_(.06,2),w=P_(.2+k*.18,hg*.45-k*2);
    poly([b0,w,tp,P_(.12+k*.15,-k)],L===0?c[0]:L===1?c[1]:c[2]);}}}
 ctx.restore();if(!SPR||t<2)return;const m=ctx.getTransform(),R=[m.a*R0[0]+m.c*R0[1]+m.e,m.b*R0[0]+m.d*R0[1]+m.f],sc_=Math.hypot(m.a,m.b),fx=c[3];
 const SX=sxp[0],SY=sxp[1];SGLOW.push((g,ox,oy)=>{const X=R[0]+ox,Y=R[1]+oy-hg*sc_*WZ*.45,r=span*sc_*WZ*(t>=3?.5:.4);g.globalCompositeOperation='lighter';for(const sd of[-1,1]){const cx=X+SX*sd*span*sc_*WZ*.6,cy=Y+SY*sd*span*sc_*WZ*.3,G=g.createRadialGradient(cx,cy,0,cx,cy,r);G.addColorStop(0,`rgba(${fx},${t>=3?.26:.14})`);G.addColorStop(1,`rgba(${fx},0)`);g.fillStyle=G;g.beginPath();g.arc(cx,cy,r,0,TAU);g.fill();}
  if(t>=3)for(let i=0;i<4;i++){const k=((T*.5+i*.25)%1),a=Math.sin(k*Math.PI);if(a<.3)continue;const sd=i%2?1:-1,px=Math.round(X+SX*sd*span*sc_*WZ*(.4+.5*Math.abs(Math.sin(i*2.3+T*.7)))),py=Math.round(Y+Math.cos(i*1.7+T*.5)*r*.5-k*6);g.fillStyle=`rgba(255,255,255,${a})`;g.fillRect(px,py-1,1,3);g.fillRect(px-1,py,3,1);}
  g.globalCompositeOperation='source-over';});}
// 캠프 대장간: 모루+화로(복셀). 가까이 가서 탭하면 #forge — 지금 캐릭터 키트의 전용 무기·날개 3단계(이름·가격·구매/장착), 왼쪽 위 도트 미리보기
function forgeModel(){if(SS.M.forge)return;SS.make('forge',18,16,14,(x,y,z)=>{const X=x+.5,Y=y+.5,Z=z+.5;
  if(X>=9&&X<=16&&Math.abs(Y-8)<=5&&Z<=9){if(Z>7.6&&X>=10&&X<=15&&Math.abs(Y-8)<=3.6)return Math.random()<.5?'#ff9a3a':'#ffc85a';if(X<=10&&Math.abs(Y-8)<=2.4&&Z>=2.5&&Z<=6)return '#ff6a2a';const b=(Math.floor(Z/2)+Math.floor(Y/2))%2;return Z>8.6?'#5e5470':b?'#6a5e72':'#4e4560';}
  if(X>=10.6&&X<=14.4&&Math.abs(Y-8)<=1.8&&Z>9&&Z<=13.5)return Z>12.6?'#3b3e62':'#4e4560';
  if(Math.hypot(X-4.6,Y-8)<=2.4&&Z<=4.4)return Z>3.6?'#8a5a34':'#6a3a18';
  if(Z>4.4&&Z<=6.4&&Math.abs(X-4.6)<=1.2&&Math.abs(Y-8)<=1.4)return '#3b3e62';
  if(Z>6.4&&Z<=8.4&&X>=1&&X<=8.6&&Math.abs(Y-8)<=1.8-(X<2.4?(2.4-X)*.6:0))return Z>7.6?'#b9c4de':'#5d6590';
  if(Z>8.4&&Z<=9.4&&X>=3&&X<=6&&Math.abs(Y-5.6)<=.6)return '#8a5a34';if(Z>8.4&&Z<=10.4&&X>=5.6&&X<=7.2&&Math.abs(Y-5.6)<=1.1)return '#93a0c4';
  return null;},{vs:1/16,lh:2.5,ao:.3});}
const FG={tab:'w',sel:0};
function openForge(){if(G.state!=='play')return;G.state='forge';touchAtk=mouseAtk=false;joy=null;roles.clear();P.buf=0;P.vx=P.vy=0;FG.sel=(FG.tab==='w'?GEARS.w[CH.w]:GEARS.g[CH.w])||1;sfx('uiOpen');forgeRender();$('forge').hidden=false;}
function closeForge(){$('forge').hidden=true;GPV=null;if(G.state==='forge')G.state='play';P.buf=0;sfx('uiClose');}
function forgePv(){const k=CH.w,wt=FG.tab==='w'?FG.sel:(GEARS.w[k]||0),gt=FG.tab==='g'?FG.sel:(GEARS.g[k]||0);GPV=gearMake(k,wt,gt);}
function forgeRender(){const k=CH.w,D=GEARD[k],box=$('fgCards');if(!D)return;box.innerHTML='';$('fgGold').textContent=`캠프 금화 ${TEST?'∞':CG} G`;$('fgName').textContent=(CH.n||'')+' · '+(FG.tab==='w'?'전용 무기':'전용 날개');
 for(const b of document.querySelectorAll('#forge .fgtabs button'))b.setAttribute('aria-pressed',b.dataset.k===FG.tab?'true':'false');
 for(let t=1;t<=3;t++){const own=!!GEARS.own[k+':'+FG.tab+t],eq=(FG.tab==='w'?GEARS.w[k]:GEARS.g[k])===t,nm=(FG.tab==='w'?D.w:D.wn)[t-1],cl=FG.tab==='w'?D.c[t-1]:D.wc[t-1];
  const b=document.createElement('button');b.type='button';b.className='card icard fgc t'+t+(FG.sel===t?' on':'');b.setAttribute('aria-pressed',FG.sel===t?'true':'false');
  const sw=document.createElement('canvas');sw.width=10;sw.height=10;sw.className='ic big';const g=sw.getContext('2d');const cs=FG.tab==='w'?[cl[0],cl[1],cl[2],cl[3],cl[4]]:[cl[2],cl[1],cl[0],cl[2],'#ffffff'];
  if(FG.tab==='w'){g.fillStyle='#2a1a24';g.fillRect(1,7,3,2);for(let i=0;i<7;i++){g.fillStyle=i<5?cs[i%2?1:0]:cs[2];g.fillRect(3+i*.0+i,7-i,2,2);}g.fillStyle=cs[3];g.fillRect(2,6,4,1);g.fillRect(3,5,1,4);g.fillStyle=cs[4];g.fillRect(3,6,1,1);}
  else{for(const s of[0,1]){g.fillStyle=cs[1];g.fillRect(s?6:1,2,3,5);g.fillStyle=cs[0];g.fillRect(s?7:1,1,2,3);g.fillStyle=cs[2];g.fillRect(s?6:3,5,1,3);}g.fillStyle='#2a1a24';g.fillRect(4,3,2,5);}
  if(t===3){g.fillStyle='#ffffff';g.fillRect(8,0,1,3);g.fillRect(7,1,3,1);}
  b.appendChild(sw);const d=document.createElement('div');d.innerHTML=`<span class="t">${nm}</span><span class="d">${GTN[t-1]} · ${'★'.repeat(t)}</span>`;b.appendChild(d);
  const kk=document.createElement('span');kk.className='k';kk.textContent=eq?'장착 중':own?'장착':GPRICE[t-1]+' G';b.appendChild(kk);
  if(!own&&!TEST&&CG<GPRICE[t-1])b.classList.add('poor');
  b.addEventListener('click',()=>{au();if(FG.sel!==t){FG.sel=t;sfx('uiCell');forgeRender();return;}
   if(!own){if(!TEST&&CG<GPRICE[t-1]){sfx('uiLock');return;}if(!TEST){CG-=GPRICE[t-1];cgSave();achBump('spent',GPRICE[t-1]);}GEARS.own[k+':'+FG.tab+t]=1;(FG.tab==='w'?GEARS.w:GEARS.g)[k]=t;sfx('coin');sfx('uiUpg');}
   else{const o=FG.tab==='w'?GEARS.w:GEARS.g;o[k]=eq?0:t;sfx(eq?'uiDrop':'uiItem');}
   gearSave();applyGear();forgeRender();});box.appendChild(b);}
 forgePv();}
function fDotDraw(){const c=$('fDot');if(!c||$('forge').hidden)return;const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);
 g.fillStyle='rgba(20,12,26,.45)';g.fillRect(c.width/2-10,c.height-7,20,3);
 DOTP.face=(Math.floor(T*.9)%8)*Math.PI/4+Math.PI/2;SPAL=CLEAN?chrPal():null;HBX=null;SPT.g=g;SPT.x=c.width/2;SPT.y=c.height-6;
 try{sprite(0,0,()=>withChr(DOTP,()=>drawKnight(DOTP,knightPose(DOTP),PK)));}finally{SPT.g=null;SPAL=null;}}
function drawForgeMark(q){const[sx,sy]=iso(q.x,q.y,44+Math.sin(T*4)*3),x=Math.round(sx),y=Math.round(sy);ctx.save();ctx.fillStyle='#2a1a24';ctx.fillRect(x-5,y-1,11,8);ctx.fillStyle='#e8bb55';ctx.fillRect(x-4,y,9,6);ctx.fillStyle='#5d6590';ctx.fillRect(x-3,y+1,5,2);ctx.fillRect(x-1,y+3,1,2);ctx.fillStyle='#8a5a34';ctx.fillRect(x+1,y+3,3,1);ctx.restore();}
function shotGlow(b){const[sx,sy]=iso(b.x,b.y,b.z),r=6+GE.t*2.5,g=ctx.createRadialGradient(sx,sy,0,sx,sy,r);ctx.save();ctx.globalCompositeOperation='lighter';g.addColorStop(0,`rgba(${GE.fx},.55)`);g.addColorStop(1,`rgba(${GE.fx},0)`);ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,r,0,TAU);ctx.fill();
 if(GE.t>=3&&Math.sin(T*20+b.t*30)>.3){ctx.fillStyle='#ffffff';ctx.fillRect(Math.round(sx),Math.round(sy)-2,1,5);ctx.fillRect(Math.round(sx)-2,Math.round(sy),5,1);}ctx.restore();}
function rockSpike(x,y,dmg,snd,th){FX.push({k:'spike',x,y,t:0,dur:.62,seed:Math.random()*9,th:th?1:0});if(th){for(let i=0;i<3;i++)addP({kind:'tw',x,y,z:rnd(4,16),vx:rnd(-1,1),vy:rnd(-1,1),vz:rnd(40,90),g:60,dur:.5,s:2,c:Math.random()<.5?'224,71,95':'92,196,106'});}else debris(x,y,4);dust(x,y,3,1);if(snd)sfx('bSpike');G.shake=Math.max(G.shake,2.5);
 propsInArea(x,y,.4,q=>hitProp(q,2));if(dmg>0&&Math.hypot(P.x-x,P.y-y)<.5+P.r&&P.z<18)hurtPlayer(dmg,x,y,7);}
// 가시 간수: 장미 봉오리가 터지며 가시 덤불 + 꽃잎
function thornBurst(x,y,dmg){rockSpike(x,y,0,true,1);FX.push({k:'ring',x,y,R:.95,t:0,dur:.25,c:'255,120,150'});for(let i=0;i<8;i++){const a=rnd(0,TAU),s=rnd(1,3);addP({kind:'tw',x,y,z:rnd(6,20),vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(60,140),g:120,dur:rnd(.5,.8),s:rnd(2,3),c:Math.random()<.7?'224,71,95':'255,192,198'});}G.shake=Math.max(G.shake,3);
 propsInArea(x,y,.6,q=>hitProp(q,2));if(Math.hypot(P.x-x,P.y-y)<.85+P.r&&P.z<20)hurtPlayer(dmg,x,y,6);}
// ================= 23차 보스 필살기 =================
// 체력 20% 미만이 되면 1번: 세상 멈춤(회색) → 시야가 보스에게 → 기 모음 → 컷씬(보스 그림·이름) → 슈퍼아머 상태로 화면 전체 공격(피할 수 있는 지속형) → 마지막 즉사기(안전지대 밖은 즉사)
// 돌 간수 '감옥 붕괴': 낙석 줄이 방을 위→아래, 아래→위로 훑음(빈칸 2칸이 조금씩 옮겨 감) → 돌기둥 3개가 솟고 그 둘레만 남기고 바닥이 무너짐
// 가시 간수 '가시 만개': 가시 덤불 벽이 방 끝에서 끝으로 밀려옴(틈으로 빠지거나 대시로 통과) → 큰 장미 3송이 둘레만 남기고 바닥 전체에서 가시가 솟음
const BU_N={stone:'감옥 붕괴',thorn:'가시 만개',king:'왕의 심판',belian:'심연 강림'},BU_C={stone:'255,150,80',thorn:'255,96,130',king:'176,140,255',belian:'240,90,200'},BU_HOST=['orb','rock','thorn','arrow','qring','fire','seedT','bfn','bshot'];
function buCan(e){return !e.uDone&&!e.prv&&!(G.map&&G.map.prev)&&e.hp<e.max*(e.uAt||.2)&&!U.on&&!G.bu&&!e.hide&&e.z<=.5&&G.state==='play'&&P.st!=='dead';}
function bossUltStart(e){killTG(e);e.hide=0;for(const q of E)if(q.sum===e&&!q.dead)killEnemy(q);e.uDone=1;e.st='ult0';e.t=0;e.vx=e.vy=0;e.flash=0;
 TG=TG.filter(g=>g.ally);B=B.filter(b=>!BU_HOST.includes(b.type));
 const k=e.bk||'stone';G.bu={e,k,ph:'stop',t:0,col:BU_C[k],hz:[],safe:[],ev:[],des:0,pit:0};
 G.flash=Math.max(G.flash,.45);sfx('uFreeze');P.vx=P.vy=0;if(P.st!=='dead'&&P.st!=='ult'){P.st='idle';P.t=0;P.z=0;}}
// 연출(세상 멈춤): stop .35초 → pan .6초(시야 보스로) → gather .8초(기 모음·포효) → cut(컷씬 UCUT초) → act
function buPre(dt){const b=G.bu,e=b.e;b.t+=dt;P.vx=P.vy=0;
 if(b.ph==='stop'){b.des=Math.min(1,b.t/.15);if(b.t>=.35){b.ph='pan';b.t=0;}}
 else if(b.ph==='pan'){if(b.t>=.6){b.ph='gather';b.t=0;e.st='ultW';e.t=0;sfx('bRoar');sfx('bCharge');G.shake=Math.max(G.shake,6);}}
 else if(b.ph==='gather'){e.t+=dt;b.des=Math.max(.3,1-b.t/.45*.7);G.shake=Math.max(G.shake,3+b.t*9);
  for(let i=0;i<4;i++){const a=rnd(0,TAU),r=rnd(1.8,3.2);addP({kind:'tw',x:e.x+Math.cos(a)*r,y:e.y+Math.sin(a)*r,z:rnd(10,90),vx:-Math.cos(a)*r/.45,vy:-Math.sin(a)*r/.45,vz:rnd(10,50),g:0,dur:.45,s:rnd(2,4),c:Math.random()<.55?b.col:'255,255,255'});}
  if(b.k==='belian'){for(let i=0;i<2;i++)addP({kind:'tw',x:e.x+rnd(-3,3),y:e.y+rnd(-2.4,2.4),z:rnd(0,20),vx:0,vy:0,vz:rnd(60,140),g:0,dur:rnd(.5,.9),s:rnd(2,3.4),c:Math.random()<.5?BLC:BLC2});}
  else if(b.k==='king'){if(Math.random()<.6)addP({kind:'tw',x:e.x+rnd(-2.5,2.5),y:e.y+rnd(-2,2),z:rnd(0,40),vx:0,vy:0,vz:rnd(30,80),g:0,dur:rnd(.6,1),s:rnd(2,3),c:Math.random()<.6?'176,140,255':'143,227,255'});}
  else if(b.k==='thorn'){if(Math.random()<.6)addP({kind:'tw',x:e.x+rnd(-2.5,2.5),y:e.y+rnd(-2,2),z:rnd(40,110),vx:rnd(-.6,.6),vy:rnd(-.3,.3),vz:-rnd(10,40),g:0,dur:rnd(.6,1),s:rnd(2,3),c:Math.random()<.6?'224,71,95':'92,196,106'});}
  else if(Math.random()<.5)addP({kind:'chunk',x:e.x+rnd(-3,3),y:e.y+rnd(-2.5,2.5),z:rnd(160,260),vx:0,vy:0,vz:0,dur:1,s:rnd(1.5,3),c:'#8a7f6c',bounce:1});
  if(b.t>=.8){b.ph='cut';b.t=0;G.flash=Math.max(G.flash,.55);G.shake=Math.max(G.shake,12);sfx('crit');sfx('bSlam');
   for(let i=0;i<3;i++)FX.push({k:'ring',x:e.x,y:e.y,R:1.8+i*1.2,t:-i*.05,dur:.38,c:i?b.col:'255,255,255'});dustRing(e.x,e.y,16,2.2);buCut(b);}}
 else if(b.ph==='cut'){e.t+=dt;b.des=Math.max(0,.3-b.t*.6);if(b.t>=UCUT){b.ph='act';b.t=0;b.des=0;e.st='ult';e.t=0;buGo(b);}}
 if(b.ph==='gather'||b.ph==='cut')updFX(dt);
 P.pose=knightPose(P);updScarf(dt);}
function buCut(b){const el=$('ultIn'),im=$('ultImg'),side=Math.random()<.5?'l':'r';el.className='u'+side;el.style.setProperty('--uc',b.col);$('ultNm').textContent=BU_N[b.k];
 im.onload=()=>buImgFit(im,b.k);if(BIMG[b.k])im.src=BIMG[b.k];else{const c=document.createElement('canvas');bossArt(c,b.k);im.src=c.toDataURL();}
 el.hidden=false;const r=el.getBoundingClientRect();b.band=[r.top/PX,r.height/PX,side];if(im.complete&&im.naturalWidth)buImgFit(im,b.k);void el.offsetWidth;el.classList.add('on');
 setTimeout(()=>{if(G.bu===b&&(b.ph==='cut'||b.ph==='act'))el.hidden=true;},UCUT*1000+150);}
// 보스 그림: 머리~가슴이 띠를 채우게(그림 위쪽 가운데)
const BUF={stone:[.56,.25],thorn:[.56,.19],king:[.52,.2],belian:[.5,.2]}; // 보스 그림 속 얼굴 자리(가로, 세로 비율)
function buImgFit(im,k){const f=BUF[k]||[.5,.25],box=im.parentNode.getBoundingClientRect(),bw=box.width,bh=box.height,nw=im.naturalWidth||688,nh=im.naturalHeight||880,hd=bh*1.8,wd=hd*nw/nh;
 im.style.width=wd+'px';im.style.height=hd+'px';im.style.left=(bw*.5-f[0]*wd)+'px';im.style.top=(bh*.42-f[1]*hd)+'px';im.style.transform='none';}
function buAt(b,t,fn){b.ev.push([t,fn]);b.ev.sort((x,y)=>x[0]-y[0]);}
function buRoom(){const m=G.map,r=m.reg&&m.reg[0];return r?{x0:r.x0,y0:r.y0,x1:r.x1+1,y1:r.y1+1}:{x0:1,y0:1,x1:m.w-1,y1:m.h-1};}
// 안전지대 3곳: 하나는 주인공에게서 2.4~3.8칸(1초 안에 닿음), 나머지는 서로 떨어지게
function buSafe(b,R){const m=buRoom(),e=b.e,out=[],ok=(x,y)=>x>m.x0+R&&x<m.x1-R&&y>m.y0+R&&y<m.y1-R&&walkable(x,y,.45)&&Math.hypot(x-e.x,y-e.y)>1.9&&out.every(o=>Math.hypot(o.x-x,o.y-y)>R*2+1.2);
 for(let i=0;i<3;i++){let best=null;for(let k=0;k<80&&!best;k++){let x,y;if(i===0){const a=rnd(0,TAU),d=rnd(2.4,3.8);x=P.x+Math.cos(a)*d;y=P.y+Math.sin(a)*d;}else{x=rnd(m.x0+R,m.x1-R);y=rnd(m.y0+R,m.y1-R);}if(ok(x,y))best={x,y};}
  if(!best&&i===0)best={x:clamp(P.x+1.5,m.x0+R,m.x1-R),y:clamp(P.y,m.y0+R,m.y1-R)};if(best)out.push({x:best.x,y:best.y,r:R,t:0});}
 return out;}
const inSafe=b=>b.safe.some(s=>Math.hypot(P.x-s.x,P.y-s.y)<s.r+.12);
function buKill(b){if(P.st==='dead'||U.on)return;if(inSafe(b)||GOD())return;
 if(TUT.on){P.hp=Math.max(1,P.hp-S.maxhp*.3);P.flash=.3;G.red=1;G.shake=Math.max(G.shake,18);sfx('hurt');hudHurt();return;}
 P.hp=0;P.flash=.3;G.red=1;G.shake=Math.max(G.shake,18);sfx('hurt');hudHurt();addTxt(P.x,P.y,52,'-'+Math.round(S.maxhp),'#ff6b6b',1.4);
 if(itemRevive())return;P.st='dead';P.t=0;P.vx=P.vy=0;G.ts=.3;G.tsT=1.1;}
function buGo(b){const e=b.e,R=buRoom(),dm=e.dm;G.shake=Math.max(G.shake,14);sfx('bSlam');uDRing(e.x,e.y,4.2,b.col,.55,3);uLight(e.x,e.y,b.col,3,.6);
 if(GO34[b.k]){GO34[b.k](b,e,R,dm);return;}
 if(b.k==='stone'){
  // 낙석 줄: 0.27초마다 한 줄, 예고 .62초. 빈칸(2칸)은 첫 줄에서 주인공 자리 → 두 줄마다 한 칸씩 옮겨 감
  const ys=[];for(let y=R.y0;y<R.y1;y++)ys.push(y);
  const sweep=(t0,list)=>{list.forEach((y,i)=>buAt(b,t0+i*.24,()=>{if(i===0)b.gx=clamp(Math.round(P.x-1),R.x0,R.x1-2);else if(i%2===0)b.gx=clamp(b.gx+(Math.random()<.5?-1:1),R.x0,R.x1-2);
   b.hz.push({k:'row',y,g0:b.gx,g1:b.gx+2,t:0,warn:.62,dmg:16*dm,seed:ri(0,999)});}));return t0+list.length*.24;};
  let t1=sweep(.4,ys);t1=sweep(t1+.6,ys.slice().reverse());
  buAt(b,t1+.75,()=>{e.st='ultF';e.t=0;G.shake=Math.max(G.shake,16);sfx('bSlam');sfx('bQuake');FX.push({k:'crack',x:e.x,y:e.y,R:3,t:0,dur:2.6,seed:Math.random()*99});
   b.safe=buSafe(b,1.15);for(const s of b.safe){b.hz.push({k:'pillar',x:s.x,y:s.y,t:0});dustRing(s.x,s.y,10,1.2);debris(s.x,s.y,8);}
   b.hz.push({k:'fin',t:0,dur:2.05});});
  b.end=t1+.75+2.05+1.5;}
 else if(b.k==='belian'){
  // 심연 강림: 바닥이 2×2칸 체크무늬로 번갈아 꺼짐(4번) → 심연 빛줄기 6개 회전(중간에 반대로) + 바깥에서 조여 드는 고리 → 심연 원 셋 밖은 즉사
  for(let i=0;i<4;i++)buAt(b,.35+i*.85,()=>{b.hz.push({k:'chk',par:i%2,t:0,warn:.6,dmg:15*dm});sfx('bCharge');G.shake=Math.max(G.shake,4);});
  buAt(b,3.9,()=>{b.hz.push({k:'beam',n:6,a:Math.atan2(P.y-e.y,P.x-e.x)+PI_/6,spd:.7,t:0,warn:.75,dur:6,w:.75,dmg:13*dm,hT:0,c:[BLC2,BLC]});sfx('uShine');});
  for(let i=0;i<4;i++)buAt(b,4.9+i*1.2,()=>{b.hz.push({k:'kring',R:13,spd:-5,max:13,t:0,w:.55,dmg:11*dm,hit:false,c:[BLC,'255,220,250']});sfx('bQuake');G.shake=Math.max(G.shake,6);});
  buAt(b,6.9,()=>{for(const h of b.hz)if(h.k==='beam')h.spd=-.95;sfx('uShine');G.shake=Math.max(G.shake,6);});
  buAt(b,10,()=>{for(const h of b.hz)if(h.k==='beam')h.dead=true;e.st='ultW';e.t=.3;sfx('uGhost');sfx('bRoar');G.shake=Math.max(G.shake,10);b.safe=buSafe(b,1.15);for(const s of b.safe){b.hz.push({k:'moon',x:s.x,y:s.y,t:0,c:'255,200,245'});uPix(s.x,s.y,10,10,BLC);}
   b.hz.push({k:'fin',t:0,dur:2.05});});
  b.end=10+2.05+1.5;}
 else if(b.k==='king'){
  // 왕의 심판: 보스에서 뻗는 월광 빛줄기 4개(예고 .8초 → 천천히 돌다 방향 바꿈) + 1.35초마다 퍼지는 초승달 고리(대시·점프로 넘기) → 달빛 원 셋 밖은 즉사
  const a0=Math.atan2(P.y-e.y,P.x-e.x)+Math.PI/4;b.hz.push({k:'beam',n:4,a:a0,spd:.6,t:0,warn:.8,dur:7.2,w:.8,dmg:12*dm,hT:0});sfx('uMoon');
  for(let i=0;i<4;i++)buAt(b,1.5+i*1.35,()=>{b.hz.push({k:'kring',R:.8,spd:5.2,max:15,t:0,w:.55,dmg:11*dm,hit:false});sfx('bQuake');G.shake=Math.max(G.shake,6);uDRing(e.x,e.y,2,b.col,.4,2);});
  buAt(b,4.1,()=>{for(const h of b.hz)if(h.k==='beam')h.spd=-.78;sfx('uMoon');G.shake=Math.max(G.shake,5);});
  buAt(b,8,()=>{for(const h of b.hz)if(h.k==='beam')h.dead=true;e.st='ultW';e.t=.3;sfx('uShine');G.shake=Math.max(G.shake,10);b.safe=buSafe(b,1.15);for(const s of b.safe){b.hz.push({k:'moon',x:s.x,y:s.y,t:0});uPix(s.x,s.y,10,10,'200,220,255');}
   b.hz.push({k:'fin',t:0,dur:2.05});});
  b.end=8+2.05+1.5;}
 else{
  // 가시 벽: [시작 시각, 방향, 빠르기(칸/초), 틈 개수]
  for(const[t0,dir,spd,ng]of[[.35,'x+',4.6,1],[1.4,'y+',4.4,1],[2.45,'x-',4.8,2],[3.5,'y-',4.6,1],[4.55,'x+',5,1],[4.95,'x-',5,1],[5.95,'y+',4.9,2]])
   buAt(b,t0,()=>{const vx=dir[0]==='x',sg=dir[1]==='+'?1:-1,a0=vx?R.y0:R.x0,a1=vx?R.y1:R.x1,gaps=[];
    for(let i=0;i<ng;i++){let g,k=0;do{g=rnd(a0+.3,a1-2.5);k++;}while(k<20&&gaps.some(q=>Math.abs(q[0]-g)<3.4));gaps.push([g,g+2.2]);}
    b.hz.push({k:'wall',vx,sg,pos:vx?(sg>0?R.x0+.2:R.x1-.2):(sg>0?R.y0+.2:R.y1-.2),end:vx?(sg>0?R.x1+.4:R.x0-.4):(sg>0?R.y1+.4:R.y0-.4),a0,a1,gaps,spd,t:0,grow:.4,hit:false,dmg:14*dm,seed:ri(0,999)});sfx('uVine');});
  buAt(b,7.9,()=>{for(const h of b.hz)if(h.k==='wall'){h.dead=true;for(let a=h.a0;a<h.a1;a+=.7)addP({kind:'tw',x:h.vx?h.pos:a,y:h.vx?a:h.pos,z:rnd(4,20),vx:rnd(-.6,.6),vy:rnd(-.6,.6),vz:rnd(30,70),g:40,dur:.6,s:2.4,c:Math.random()<.6?'224,71,95':'92,196,106'});}
   e.st='ultW';e.t=.3;sfx('uRose');G.shake=Math.max(G.shake,10);b.safe=buSafe(b,1.15);for(const s of b.safe){b.hz.push({k:'rose',x:s.x,y:s.y,t:0});uPix(s.x,s.y,10,10,'255,160,190');}
   b.hz.push({k:'fin',t:0,dur:2.05});});
  b.end=7.9+2.05+1.5;}}
function buAct(dt){const b=G.bu,e=b.e;b.t+=dt;const t=b.t;
 while(b.ev.length&&b.ev[0][0]<=t){const v=b.ev.shift();v[1]();}
 const R=buRoom();
 for(const h of b.hz){h.t+=dt;
  if(h.k==='row'){if(!h.hit&&h.t>=h.warn){h.hit=true;G.shake=Math.max(G.shake,5);sfx('bRock');
    for(let x=R.x0;x<R.x1;x++){if(x>=h.g0&&x<h.g1)continue;const cx=x+.5,cy=h.y+.5;if(Math.random()<.5)debris(cx,cy,2);if(Math.random()<.35)dust(cx,cy,2,1);}
    FX.push({k:'ring',x:(h.g0+R.x0)/2,y:h.y+.5,R:.9,t:0,dur:.22,c:'255,190,140'});
    const inRow=P.y>h.y-.12&&P.y<h.y+1.12,inGap=P.x>h.g0-.04&&P.x<h.g1+.04;if(inRow&&!inGap&&P.z<26)hurtPlayer(h.dmg,P.x,h.y-1,7);}
   if(h.t>=h.warn+.5)h.dead=true;}
  else if(h.k==='wall'){if(h.t>=h.grow){h.pos+=h.sg*h.spd*dt;const pp=h.vx?P.x:P.y,pa=h.vx?P.y:P.x;
    if(!h.hit&&Math.abs(pp-h.pos)<.42&&P.z<24&&!h.gaps.some(g=>pa>g[0]+.05&&pa<g[1]-.05)){h.hit=true;hurtPlayer(h.dmg,h.vx?h.pos-h.sg:P.x,h.vx?P.y:h.pos-h.sg,8);}
    if(Math.random()<.5){const a=rnd(h.a0,h.a1);if(!h.gaps.some(g=>a>g[0]&&a<g[1]))addP({kind:'tw',x:h.vx?h.pos:a,y:h.vx?a:h.pos,z:rnd(4,20),vx:rnd(-.5,.5),vy:rnd(-.5,.5),vz:rnd(20,50),g:20,dur:.5,s:2,c:Math.random()<.5?'92,196,106':'224,71,95'});}
    if((h.end-h.pos)*h.sg<0)h.dead=true;}}
  else if(h.k==='beam'){if(h.t>=h.warn){h.a+=h.spd*dt;h.hT-=dt;const dx=P.x-e.x,dy=P.y-e.y,dd=Math.hypot(dx,dy);
    if(h.hT<=0&&dd>e.r*.6&&P.z<30)for(let i=0;i<h.n;i++){const a=h.a+i*TAU/h.n,ux=Math.cos(a),uy=Math.sin(a),along=dx*ux+dy*uy,perp=Math.abs(-dx*uy+dy*ux);if(along>0&&perp<h.w*.5+P.r*.5){if(hurtPlayer(h.dmg,e.x,e.y,6))h.hT=.6;break;}}
    if(Math.random()<.7){const i=ri(0,h.n-1),a=h.a+i*TAU/h.n,r=rnd(1,10),x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;if(!solid(x,y))addP({kind:'tw',x,y,z:rnd(2,20),vx:0,vy:0,vz:rnd(20,50),g:0,dur:.4,s:2,c:Math.random()<.5?'176,140,255':'230,230,255'});}}
   if(h.t>=h.dur)h.dead=true;}
  else if(h.k==='chk'){if(!h.hit&&h.t>=h.warn){h.hit=true;G.shake=Math.max(G.shake,8);sfx('bSlam');const pc=Math.floor((P.x-R.x0)/2)+Math.floor((P.y-R.y0)/2);
    if((pc&1)===h.par&&P.z<24)hurtPlayer(h.dmg,P.x,P.y-1,5);
    for(let y=R.y0;y<R.y1;y+=2)for(let x=R.x0;x<R.x1;x+=2)if((((x-R.x0)+(y-R.y0))/2&1)===h.par&&Math.random()<.5)blCol(x+1,y+1);}
   if(h.t>=h.warn+.45)h.dead=true;}
  else if(h.k==='kring'){h.R+=h.spd*dt;if(h.R>=h.max+.01||h.R<.5)h.dead=true;const d=Math.hypot(P.x-e.x,P.y-e.y);if(!h.hit&&Math.abs(d-h.R)<h.w*.5+P.r*.6&&P.z<9){h.hit=true;hurtPlayer(h.dmg,e.x,e.y,7);}}
  else if(h.k==='fin'){const k=clamp(h.t/h.dur,0,1);G.shake=Math.max(G.shake,2+k*7);
   if(Math.random()<.25+k*.5){const x=rnd(R.x0+.3,R.x1-.3),y=rnd(R.y0+.3,R.y1-.3);if(!b.safe.some(s=>Math.hypot(x-s.x,y-s.y)<s.r+.2)){if(b.k==='thorn')b.hz.push({k:'sprout',x,y,t:0});else if(b.k==='king'||b.k==='belian')addP({kind:'tw',x,y,z:rnd(2,30),vx:0,vy:0,vz:rnd(30,80),g:0,dur:.6,s:2.4,c:b.k==='belian'?(Math.random()<.6?BLC:BLC2):Math.random()<.6?'176,140,255':'230,230,255'});else addP({kind:'chunk',x,y,z:rnd(180,280),vx:0,vy:0,vz:0,dur:1.1,s:rnd(1.5,3),c:'#8a7f6c',bounce:1});}}
   const bt=Math.floor(h.t/(.5-k*.3));if(bt!==h.bt){h.bt=bt;sfx('uBeat');}
   if(!h.done&&h.t>=h.dur){h.done=true;b.pit=1;G.flash=Math.max(G.flash,.65);G.shake=Math.max(G.shake,24);G.hs=Math.max(G.hs,.08);U.ca=Math.max(U.ca||0,.3);
    if(b.k==='stone'){sfx('bFall');sfx('bSlam');for(let i=0;i<40;i++){const x=rnd(R.x0,R.x1),y=rnd(R.y0,R.y1);if(!b.safe.some(s=>Math.hypot(x-s.x,y-s.y)<s.r))debris(x,y,2);}}
    else if(b.k==='belian'){sfx('bSlam');sfx('uShine');sfx('uGlass');for(let y=R.y0;y<R.y1;y+=1.5)for(let x=R.x0;x<R.x1;x+=1.5){const jx=x+rnd(0,1.5),jy=y+rnd(0,1.5);if(!b.safe.some(s=>Math.hypot(jx-s.x,jy-s.y)<s.r+.3)&&Math.random()<.6)blCol(jx,jy);}
     for(let i=0;i<5;i++)FX.push({k:'ring',x:e.x,y:e.y,R:2+i*2.2,t:-i*.05,dur:.45,c:i%2?BLC:BLC2});}
    else if(b.k==='king'){sfx('bSwing');sfx('bSlam');sfx('uShine');for(let i=0;i<6;i++){const y0=lerp(R.y0,R.y1,(i+.5)/6),sd=i%2?1:-1;FX.push({k:'u',t:-i*.035,dur:.45,draw:f=>{if(f.t<0)return;const k=f.t/f.dur,a=iso(R.x0-1,y0-sd*1.6,10),c=iso(R.x1+1,y0+sd*1.6,10);ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
      for(const[w,col]of[[16,'rgba(138,100,224,'],[7,'rgba(210,190,255,'],[2.5,'rgba(255,255,255,']]){ctx.strokeStyle=col+(1-k)+')';ctx.lineWidth=w*(1-k*.5);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(lerp(a[0],c[0],Math.min(1,k*4)),lerp(a[1],c[1],Math.min(1,k*4)));ctx.stroke();}ctx.restore();}});}
     for(let i=0;i<30;i++){const x=rnd(R.x0,R.x1),y=rnd(R.y0,R.y1);if(!b.safe.some(s=>Math.hypot(x-s.x,y-s.y)<s.r))addP({kind:'tw',x,y,z:rnd(2,20),vx:rnd(-1,1),vy:rnd(-1,1),vz:rnd(40,90),g:30,dur:.6,s:2.6,c:'176,140,255'});}}
    else if(FIN34[b.k])FIN34[b.k](b,R);
    else{sfx('bSpike');sfx('uRose');for(let y=R.y0+.5;y<R.y1;y+=1.05)for(let x=R.x0+.5;x<R.x1;x+=1.05){const jx=x+rnd(-.3,.3),jy=y+rnd(-.3,.3);if(!b.safe.some(s=>Math.hypot(jx-s.x,jy-s.y)<s.r+.25))FX.push({k:'spike',x:jx,y:jy,t:-rnd(0,.08),dur:.9,seed:Math.random()*9,th:1});}}
    for(const s of b.safe)FX.push({k:'ring',x:s.x,y:s.y,R:s.r+.2,t:0,dur:.4,c:'255,255,255'});
    buKill(b);e.st='slamR';e.t=0;}
   if(h.done&&h.t>=h.dur+1.3)h.dead=true;}
  else if(h.k==='sprout'){if(h.t>1.2)h.dead=true;}
  else if(H34[h.k])H34[h.k](h,dt,b,e,R);}
 b.hz=b.hz.filter(h=>!h.dead);
 if(b.pit>0)b.pit=Math.max(0,b.pit-dt/1.1);
 // 시전 중 분위기: 천장 먼지·돌가루 / 꽃잎
 if(Math.random()<dt*14){const x=rnd(R.x0,R.x1),y=rnd(R.y0,R.y1);if(b.k==='belian')addP({kind:'tw',x,y,z:rnd(0,20),vx:0,vy:0,vz:rnd(20,60),g:0,dur:rnd(.8,1.3),s:rnd(1.4,2.6),c:Math.random()<.6?BLC2:'40,10,50'});else if(b.k==='king')addP({kind:'tw',x,y,z:rnd(60,140),vx:0,vy:0,vz:-rnd(10,30),g:0,dur:rnd(.8,1.3),s:rnd(1.4,2.4),c:Math.random()<.6?'200,190,255':'143,227,255'});else if(b.k==='thorn')addP({kind:'tw',x,y,z:rnd(60,140),vx:rnd(-.6,.6),vy:rnd(-.2,.2),vz:-rnd(20,50),g:0,dur:rnd(.8,1.3),s:rnd(1.6,2.6),c:Math.random()<.7?'224,71,95':'255,192,198'});else addP({kind:'chunk',x,y,z:rnd(150,240),vx:0,vy:0,vz:0,dur:1,s:rnd(1,2),c:'#7a6f5e',bounce:1});}
 if(e.st==='ult'&&Math.random()<dt*6)addP({kind:'tw',x:e.x+rnd(-.6,.6),y:e.y+rnd(-.4,.4),z:rnd(30,110),vx:0,vy:0,vz:rnd(30,70),g:0,dur:.6,s:2.4,c:b.col});
 if(t>=b.end)buEnd();}
function buEnd(){const b=G.bu;if(!b)return;G.bu=null;const el=$('ultIn');if(el&&!U.on)el.hidden=true;const e=b.e;if(e&&!e.dead&&String(e.st).startsWith('ult')){e.st='chase';e.t=0;}if(e&&!e.dead){e.cd=Math.max(e.cd,.6);e.enr=true;}}
// ---- 그리기 ----
// 바닥(예고·안전지대·무너진 바닥): drawTG 다음에 부름
function buGround(){const b=G.bu;if(!b)return;const R=buRoom(),e_=b.e;
 for(const h of b.hz){
  if(h.k==='row'){const k=clamp(h.t/h.warn,0,1),hit=h.t>=h.warn;gpBegin(0);
   for(const[a,c]of[[R.x0,h.g0],[h.g1,R.x1]]){if(c<=a)continue;ctx.fillStyle=hit?`rgba(40,26,36,${.55*(1-(h.t-h.warn)/.5)})`:`rgba(255,70,60,${.14+.22*k})`;ctx.fillRect(a,h.y+.04,c-a,.92);if(!hit){ctx.fillStyle=`rgba(255,90,70,${.3+.3*k})`;ctx.fillRect(a,h.y+.5-.46*k,c-a,.92*k);ctx.strokeStyle='rgba(255,90,70,.85)';ctx.lineWidth=.04;ctx.strokeRect(a,h.y+.04,c-a,.92);}}
   if(!hit){ctx.strokeStyle=`rgba(255,240,200,${.5+.4*Math.sin(T*20)})`;ctx.lineWidth=.06;ctx.strokeRect(h.g0+.04,h.y+.06,h.g1-h.g0-.08,.88);}
   ctx.restore();}
  else if(h.k==='chk'){const k=clamp(h.t/h.warn,0,1),hit=h.t>=h.warn;gpBegin(0);
   for(let y=R.y0;y<R.y1;y+=2)for(let x=R.x0;x<R.x1;x+=2){if((((x-R.x0)+(y-R.y0))/2&1)!==h.par)continue;const w=Math.min(2,R.x1-x),hh=Math.min(2,R.y1-y);
    if(!hit){ctx.fillStyle=`rgba(${BLC},${.12+.2*k})`;ctx.fillRect(x,y,w,hh);ctx.fillStyle=`rgba(255,120,220,${.25+.25*k})`;ctx.fillRect(x+w/2*(1-k),y+hh/2*(1-k),w*k,hh*k);ctx.strokeStyle=`rgba(255,150,230,.8)`;ctx.lineWidth=.04;ctx.strokeRect(x+.05,y+.05,w-.1,hh-.1);}
    else{ctx.fillStyle=`rgba(20,6,26,${.7*(1-(h.t-h.warn)/.45)})`;ctx.fillRect(x,y,w,hh);}}
   ctx.restore();}
  else if(h.k==='beam'){const R2=22,wn=h.t<h.warn,k=wn?h.t/h.warn:1;gpBegin(0);for(let i=0;i<h.n;i++){const a=h.a+i*TAU/h.n,ex=e_.x+Math.cos(a)*R2,ey=e_.y+Math.sin(a)*R2;ctx.lineCap='butt';
    if(wn){ctx.strokeStyle=`rgba(255,70,60,${.35+.4*k})`;ctx.lineWidth=h.w*k;ctx.beginPath();ctx.moveTo(e_.x,e_.y);ctx.lineTo(ex,ey);ctx.stroke();}
    else{ctx.save();ctx.globalCompositeOperation='lighter';for(const[w,c]of[[h.w*1.4,`rgba(${h.c?h.c[0]:'120,80,230'},.35)`],[h.w,`rgba(${h.c?h.c[1]:'176,140,255'},.7)`],[h.w*.35,'rgba(255,255,255,.9)']]){ctx.strokeStyle=c;ctx.lineWidth=w*(.9+.1*Math.sin(T*30+i));ctx.beginPath();ctx.moveTo(e_.x,e_.y);ctx.lineTo(ex,ey);ctx.stroke();}ctx.restore();}}ctx.restore();}
  else if(h.k==='kring'){gpBegin(0);const a=h.spd<0?clamp((h.max-h.R)/2,0,1):1-h.R/h.max*.6;ctx.strokeStyle=`rgba(${h.c?h.c[0]:'176,140,255'},${.8*a})`;ctx.lineWidth=h.w*.6;ctx.beginPath();ctx.arc(e_.x,e_.y,h.R,0,TAU);ctx.stroke();ctx.strokeStyle=`rgba(${h.c?h.c[1]:'240,236,255'},${.9*a})`;ctx.lineWidth=h.w*.2;ctx.stroke();ctx.restore();}
  else if(h.k==='wall'&&h.t<h.grow){gpBegin(0);const k=h.t/h.grow;ctx.fillStyle=`rgba(255,70,60,${.25*k})`;if(h.vx)ctx.fillRect(h.pos-.3,h.a0,.6,h.a1-h.a0);else ctx.fillRect(h.a0,h.pos-.3,h.a1-h.a0,.6);ctx.restore();}
  else if(G34[h.k])G34[h.k](h,b,e_,R);}
 const fin=b.hz.find(h=>h.k==='fin');
 if(fin||b.pit>0){const k=fin?clamp(fin.t/fin.dur,0,1):1;gpBegin(0);ctx.beginPath();ctx.rect(R.x0,R.y0,R.x1-R.x0,R.y1-R.y0);for(const s of b.safe){ctx.moveTo(s.x+s.r,s.y);ctx.arc(s.x,s.y,s.r,0,TAU,true);}
  if(b.pit>0){ctx.fillStyle=FINC[b.k]?`rgba(${FINC[b.k][1]},${.92*b.pit})`:b.k==='thorn'?`rgba(46,15,26,${.9*b.pit})`:b.k==='king'||b.k==='belian'?`rgba(14,8,34,${.92*b.pit})`:`rgba(11,10,18,${.95*b.pit})`;ctx.fill('evenodd');}
  else{const pu=.5+.5*Math.sin(T*(8+k*14));ctx.fillStyle=`rgba(${FINC[b.k]?FINC[b.k][0]:b.k==='thorn'?'150,20,50':b.k==='king'?'90,50,200':b.k==='belian'?'200,40,170':'255,60,50'},${.1+.2*k+.08*pu})`;ctx.fill('evenodd');}
  ctx.restore();}
 for(const s of b.safe){const a=b.pit>0?b.pit:1;gpBegin(0);ctx.strokeStyle=`rgba(255,240,200,${(.6+.4*Math.sin(T*10))*a})`;ctx.lineWidth=.07;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,TAU);ctx.stroke();
  ctx.fillStyle=b.k==='thorn'?`rgba(255,160,190,${.18*a})`:b.k==='king'?`rgba(200,220,255,${.22*a})`:b.k==='belian'?`rgba(255,180,240,${.22*a})`:`rgba(255,220,150,${.16*a})`;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,TAU);ctx.fill();ctx.restore();}}
// 깊이 정렬 목록(L)에 넣는 것: 떨어지는 돌·돌기둥·가시 벽·장미·가시 싹
function buList(L){const b=G.bu;if(!b)return;const R=buRoom();
 for(const h of b.hz){
  if(h.k==='row'&&h.t<h.warn){const k=h.t/h.warn;if(k<.2)continue;const z=360*Math.pow(1-k,2);for(let x=R.x0;x<R.x1;x++){if(x>=h.g0&&x<h.g1)continue;const rx=x+.5+((h.seed*7+x*13)%10-5)*.03,ry=h.y+.5;L.push({d:ry,f:()=>{shadow(rx,ry,.3*(1-z/400),Math.min(z,200),.45);SS.draw('rock',rx,ry,z-13,h.t*7+x);}});}}
  else if(h.k==='pillar'){const k=eOut(clamp(h.t/.35,0,1)),cr=clamp((b.t-(b.end-.7))/.5,0,1);if(cr>=1)continue;L.push({d:h.y+.2,f:()=>{SS.draw('bpillar',h.x,h.y,-70*(1-k)-cr*60,.3+h.x,1-cr);}});}
  else if(h.k==='rose'){const k=eOut(clamp(h.t/.5,0,1));const cr=clamp((b.t-(b.end-.7))/.5,0,1);if(cr>=1)continue;L.push({d:h.y,f:()=>{SS.draw('trose',h.x,h.y,-22*(1-k)-cr*20,T*.4+h.x,1-cr);}});}
  else if(h.k==='moon'){const k=eOut(clamp(h.t/.4,0,1)),cr=clamp((b.t-(b.end-.7))/.5,0,1);if(cr>=1)continue;L.push({d:h.y-.5,f:()=>{const[sx,sy]=iso(h.x,h.y,0),a=k*(1-cr),w=TX*1.15;ctx.save();ctx.globalCompositeOperation='lighter';
    const mc=h.c||'200,220,255',g=ctx.createLinearGradient(sx,sy-300,sx,sy);g.addColorStop(0,`rgba(${mc},0)`);g.addColorStop(.7,`rgba(${mc},${.18*a})`);g.addColorStop(1,`rgba(${mc},${.4*a})`);ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(sx-w*.7+60,sy-300);ctx.lineTo(sx+w*.7+60,sy-300);ctx.lineTo(sx+w,sy);ctx.lineTo(sx-w,sy);ctx.closePath();ctx.fill();
    for(let i=0;i<3;i++){const yy=sy-((T*40+i*90)%260);ctx.fillStyle=`rgba(255,255,255,${.6*a})`;ctx.fillRect(sx+Math.sin(T+i)*w*.6+(sy-yy)*.2,yy,1.5,1.5);}ctx.restore();}});}
  else if(h.k==='sprout'){const k=eOut(clamp(h.t/.3,0,1))*(1-clamp((h.t-.9)/.3,0,1));L.push({d:h.y,f:()=>SS.draw('tthorn',h.x,h.y,-30*(1-k),h.x*3)});}
  else if(h.k==='wall'){const g=eOut(clamp(h.t/h.grow,0,1)),st=.55;for(let a=h.a0+.28;a<h.a1;a+=st){if(h.gaps.some(q=>a>q[0]&&a<q[1]))continue;const j=((h.seed+Math.round(a*7))%9)/9,x=h.vx?h.pos+(j-.5)*.2:a,y=h.vx?a:h.pos+(j-.5)*.2,yaw=j*TAU+Math.sin(T*3+a)*.15;
    L.push({d:y,f:()=>h.gs?SS.draw('gcGhost',x,y,-30*(1-g),(h.vx?0:PI_/2)+(h.sg<0?PI_:0),.78):SS.draw('tthorn',x,y,-30*(1-g),yaw)});}
   if(!h.gs)for(const q of h.gaps)for(const a of[q[0],q[1]]){const x=h.vx?h.pos:a,y=h.vx?a:h.pos;L.push({d:y+.01,f:()=>SS.draw('tbud',x,y,-14*(1-g)+4,T+a)});}}
  else if(L34[h.k])L34[h.k](h,b,L,R);}}
// 화면 위(양자화 뒤): 멈춘 세상 = 회색
function buPost(){const b=G.bu;if(!b||!(b.des>0))return;const k=b.des*.85,id=lctx.getImageData(0,0,LW,LH),d=id.data;
 for(let i=0;i<d.length;i+=4){const l=d[i]*.3+d[i+1]*.59+d[i+2]*.11;d[i]+=(l*.92+6-d[i])*k;d[i+1]+=(l*.92+4-d[i+1])*k;d[i+2]+=(l*.92+14-d[i+2])*k;}lctx.putImageData(id,0,0);}
// ================= 플레이어 =================
// 강화(버프): P.bf[k]={t,v} — aspd 공격 속도, crit 치명타 확률, ls 체력 흡수, wave 강타에 검기
function bfv(k){const b=P&&P.bf&&P.bf[k];return b&&b.t>0?b.v:0;}
function rollC(add){if(IA.atkCrit3&&HSRC==='atk'){P.ac3=(P.ac3||0)+1;if(P.ac3>=3){P.ac3=0;return true;}}return Math.random()<S.crit+bfv('crit')+ebv('crit')+(add||0)+(P.dcT>0?IA.dashCrit||0:0);}
// 지금 공격 속도(강화 버프 + 아이템 누적)
function aspdNow(){return S.aspd*(1+bfv('aspd')+ebv('aspd')+(P.stk&&P.stk.t>0?P.stk.n*(IA.atkStack||0):0));}
const heavyE=e=>e.type==='boss'||e.type==='dummy'||e.poise===2||e.root;
const HOLD_T=.3;
function hudHurt(){const e=document.getElementById('pf');if(!e)return;e.classList.remove('hurt');void e.offsetWidth;e.classList.add('hurt');}
function hurtPlayer(dmg,fx,fy,kb){
 if(P.inv>0||P.st==='dead'||P.st==='dash'||G.state!=='play')return false;if(TUT.on)dmg*=.35;
 dmg*=S.def*(1-ebv('def'));if(IA.chgGuard&&(P.st==='charge'||P.st==='auto'||P.st==='whirl'))dmg*=1-IA.chgGuard;if(IA.mvGuard&&P.st==='run')dmg*=1-IA.mvGuard;
 if(P.st==='gguard'&&Math.abs(angD(P.face,Math.atan2(fy-P.y,fx-P.x)))<1.75){guardBlock(fx,fy);return true;}
 if(P.st==='parry'){parryHit(dmg,fx,fy);return true;}
 if(GOD()){P.flash=.08;P.inv=.25;addTxt(P.x,P.y,52,'0','#c8c0d8',.6);return true;}
 {const r=itemHurt(dmg);if(r<0)return true;dmg=r;}
 P.hp-=dmg;P.inv=.75*(1+(IA.inv||0));P.flash=.16;G.red=.55;G.shake=Math.max(G.shake,7);G.hs=Math.max(G.hs,.07);sfx('hurt');hudHurt();
 addTxt(P.x,P.y,52,'-'+Math.round(dmg),'#ff6b6b',1.1);
 const dx=P.x-fx,dy=P.y-fy,l=Math.hypot(dx,dy)||1;
 if(P.hp<=0&&itemRevive())return true;
 if(P.hp<=0){P.hp=0;P.st='dead';P.t=0;P.vx=dx/l*4;P.vy=dy/l*4;G.ts=.3;G.tsT=1.1;return true;}
 if(!['skill','spin','lunge','counter','burst','whirl','yank','grab','act'].includes(P.st)){P.st='hurt';P.t=0;P.vx=dx/l*(kb||5.5);P.vy=dy/l*(kb||5.5);}
 return true;
}
function nearestEnemy(maxD,dirA,cone){
 let best=null,bd=1e9;
 for(const e of E){if(e.dead||e.hide||e.st==='drop')continue;const dx=e.x-P.x,dy=e.y-P.y,d=Math.hypot(dx,dy);if(d>maxD)continue;
  if(dirA!=null&&Math.abs(angD(dirA,Math.atan2(dy,dx)))>cone)continue;const sc=d+(dirA!=null?Math.abs(angD(dirA,Math.atan2(dy,dx)))*.8:0);if(sc<bd){bd=sc;best=e;}}
 return best;
}
// 26·27차: 조준 방식(설정) — 일반 공격 a / 스킬 s 따로. auto = 움직여도 가까운 몬스터 자동 조준, man = 버튼을 누른 채 끌어서(없으면 이동 방향) 직접 조준
let AIM={a:'auto',s:'auto'};try{const o=JSON.parse(localStorage.getItem('qk.aim.v1')||'null');if(o)AIM=Object.assign(AIM,o);}catch(e){}
const BDR=new Map();let AIMK='a';
function dragA(kind){for(const d of BDR.values()){if(kind==='a'?d.k!=='atk':!/^s\d/.test(d.k))continue;const dx=d.x-d.x0,dy=d.y-d.y0,l=Math.hypot(dx,dy);if(l<16)continue;const[wx,wy]=inpToWorld(dx/l,dy/l);return Math.atan2(wy,wx);}return null;}
function aimIn(kind,inp){AIMK=kind;if(AIM[kind]!=='man')return null;const d=dragA(kind);return d!=null?d:inp;}
function aimCone(){return AIM[AIMK]==='man'?.3:.9;}
function aimDir(inp,rng){
 if(P.aimMouse){const a=P.aimMouse;P.aimMouse=null;return Math.atan2(a[1]-P.y,a[0]-P.x);}
 rng=rng||WEP[CH.w].aim||2.8;const t=inp!=null?nearestEnemy(rng,inp,aimCone()):nearestEnemy(rng,null,0);
 if(t)return Math.atan2(t.y-P.y,t.x-P.x);
 return inp!=null?inp:P.face;
}
function startAttack(inpA){
 const CB=WEP[CH.w].combo,n=CB.length,idx=(P.st==='atk'||P.chainT>0)?(P.combo+1)%n:0;
 P.combo=idx;const c=CB[idx],a=aspdNow();P.mvRA=P.mvRB?1:0;P.mvRB=0;
 if(IA.atkNth){P.anC=(P.anC||0)+1;if(P.anC%4===0){const v=IA.atkNth;FX.push({k:'delay',t:0,dur:c.wind/a,f:()=>{if(P.st==='atk')itemBlade(P.face,v);}});}}
 P.cur=Object.assign({},c,{wind:c.wind/a,act:c.act/a,rec:c.rec/a,heavy:c.heavy!=null?!!c.heavy:(!!c.over||idx===n-1),multi:c.multi&&c.multi.map(t=>t/a)});
 P.st='atk';P.t=0;P.hit.clear();P.buf=0;P.didAct=false;P.hbDone=0;P.didImp=false;P.mI=0;P.face=aimDir(inpA);
}
function startDash(a){const D=DASH[CH.w],k=D.kind;hsEnd();
 P.cdD=S.dashCd;P.qD=0;P.dHit=new Set();P.dk=k;P.t=0;P.face=a;P.dashA=a;P.dn=0;P.hide=0;
 if(k==='guard'){xLog('dash');P.st='gguard';P.gT=0;P.vx*=.2;P.vy*=.2;sfx('slam');sfx('tink');G.shake=Math.max(G.shake,4);scrape(P.x+Math.cos(a)*.55,P.y+Math.sin(a)*.55,a);dust(P.x+Math.cos(a)*.5,P.y+Math.sin(a)*.5,6,1.2);return;}
 P.st='dash';P.inv=Math.max(P.inv,.2);itemDash();
 if(k==='dash'){sfx('dash');dust(P.x,P.y,7,1.6);FX.push({k:'ring',x:P.x,y:P.y,R:.7,t:0,dur:.2,c:'150,230,255'});}
 else if(k==='vault'){sfx('jump');scrape(P.x+Math.cos(a)*.5,P.y+Math.sin(a)*.5,a);dust(P.x,P.y,5,1.1);}
 else if(k==='roll'){sfx('dash');dust(P.x,P.y,6,1.3);}
 else if(k==='blink'){sfx('dash');smoke(P.x,P.y,14);}
 else if(k==='whipfly'){sfx('swing3');FX.push({k:'slash',own:P,x:P.x,y:P.y,z:18,face:a+PI_,over:1,e0:2.3,e1:-1.1,R:1.3,t:0,act:.08,dur:.1,col:'198,176,242'});}
 else if(k==='step'){sfx('dash');dust(P.x,P.y,4,1.2);FX.push({k:'ring',x:P.x,y:P.y,R:.5,t:0,dur:.15,c:'255,214,140'});}
}
// 연막(총잡이 대시): 회색 연기 알갱이 + 고리
function smoke(x,y,n){for(let i=0;i<n;i++){const a=rnd(0,TAU),s=rnd(.3,1.6);addP({kind:'dust',x:x+rnd(-.2,.2),y:y+rnd(-.15,.15),z:rnd(2,26),vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(10,40),g:20,dur:rnd(.5,.9),s:rnd(6,11)});}FX.push({k:'ring',x,y,R:1.1,t:0,dur:.3,c:'200,196,220'});}
// 대검 방어: 앞쪽(±100°)에서 온 공격은 막고 밀쳐 냄
function guardBlock(fx,fy){const a=Math.atan2(fy-P.y,fx-P.x);sfx('tink');sparks(P.x+Math.cos(a)*.5,P.y+Math.sin(a)*.5,26,9,'255,226,150');G.shake=Math.max(G.shake,3);G.hs=Math.max(G.hs,.04);P.gT=.18;
 addTxt(P.x,P.y,56,'BLOCK','#ffe08a',1);
 for(const e of E){if(e.dead||e.st==='drop'||heavyE(e))continue;const dx=e.x-P.x,dy=e.y-P.y,d=Math.hypot(dx,dy);if(d<2.1&&Math.abs(angD(P.face,Math.atan2(dy,dx)))<1.75){e.vx+=dx/(d||1)*7/e.mass;e.vy+=dy/(d||1)*7/e.mass;e.stun=Math.max(e.stun,.35);if(e.st==='wind'||e.st==='swing'){killTG(e);e.st='chase';e.cd=Math.max(e.cd,.6);}}}}
function startSkill(inpA,sd){
 let a=inpA!=null?inpA:P.face,tx,ty;const RG=sd.rng,R=sd.R*S.areaMul*(1+(IA.skLeap||0));
 const tgt=P.aimMouse?null:nearestEnemy(RG+1.2,inpA,inpA!=null?1.0:Math.PI);
 if(P.aimMouse){const m=P.aimMouse;P.aimMouse=null;a=Math.atan2(m[1]-P.y,m[0]-P.x);const dd=Math.min(RG,Math.hypot(m[0]-P.x,m[1]-P.y));tx=P.x+Math.cos(a)*dd;ty=P.y+Math.sin(a)*dd;}
 else if(tgt){a=Math.atan2(tgt.y-P.y,tgt.x-P.x);const dd=Math.min(RG,Math.max(0,Math.hypot(tgt.x-P.x,tgt.y-P.y)-.35));tx=P.x+Math.cos(a)*dd;ty=P.y+Math.sin(a)*dd;}
 else{tx=P.x+Math.cos(a)*RG*.85;ty=P.y+Math.sin(a)*RG*.85;}
 // 벽 앞까지만
 const L=Math.hypot(tx-P.x,ty-P.y);let fx=P.x,fy=P.y;for(let s=0;s<=L;s+=.1){const x=P.x+Math.cos(a)*s,y=P.y+Math.sin(a)*s;if(!walkable(x,y,P.r+.02))break;fx=x;fy=y;}
 P.st='skill';P.t=0;P.face=a;P.sk={sx:P.x,sy:P.y,tx:fx,ty:fy,landed:false,R,mul:sd.mul};P.vx=P.vy=0;
 P.skTg=addTG({type:'circle',x:fx,y:fy,r:R,dur:.49,ally:1});
}
const SK={c:.13,a:.36,r:.32};
function useSkill(i,inpA){const s=SKL[i];if(s.hc||s.gt){startSkc(i,s,inpA);return;}runSkill(s,i,inpA);}
// 25차: 꾹 차징/모으기 스킬은 startSkc → 떼면 runSkill(바뀐 값으로)
function runSkill(s,i,inpA){P.sd=s;P.sslot=i;itemSkill(s);if(s.hs){P.hsI=i;P.hsT0=T;P.hsB=null;P.hsN=0;}else P.hsI=-1;kAround(s.kind==='buff'||s.kind==='cry'?14:8);
 if(s.kind==='leap'){startSkill(inpA,s);sfx('jump');}else if(s.kind==='sweep')startSweep(inpA,s);else if(s.kind==='rush')startLunge(inpA,s);
 else if(s.kind==='parry')startParry();else if(s.kind==='shot')startShot(inpA,s);else if(s.kind==='burst')startBurst(inpA,s);
 else if(s.kind==='buff'||s.kind==='cry')startAct(s.kind==='cry'?'cry':'raise',.4,.1,()=>s.kind==='cry'?warCry(s):buffOn(s));
 else if(s.kind==='trap')startAct('low',.3,.12,()=>placeTrap(s));
 else if(s.kind==='rain'){P.face=aimDir(inpA,s.rng);startAct('aim',.34,.14,()=>boltRain(s));}
 else if(s.kind==='grab')startGrab(inpA,s);else if(s.kind==='kata')startKata(s);else if(s.kind==='summon')startAct('raise',.42,.16,()=>soulSummon(s));
 if(s.pull0)gatherNow(P.x+Math.cos(P.face)*(s.pull0.d||0),P.y+Math.sin(P.face)*(s.pull0.d||0),s.pull0.R*S.areaMul,s.pull0.ring);
 if(s.xw)kPush({look:'xw',x:P.x+Math.cos(P.face)*.5,y:P.y+Math.sin(P.face)*.5,z:16,vx:Math.cos(P.face)*12,vy:Math.sin(P.face)*12,face:P.face,r:.6+.15*s.xw,life:.5,dmg:S.atk*1.3*(1+.3*(s.xw-1)),pierce:99,kb:5,tier:'heavy',db:'brk'});}
// 짧은 동작(act): pose 자세로 dur초, fireT에 fn 한 번
function startAct(pose,dur,fireT,fn){P.st='act';P.t=0;P.actP=pose;P.actD=dur;P.actT=fireT;P.actF=fn;P.actF0=fn;P.vx*=.3;P.vy*=.3;}
function buffOn(s){P.bf=P.bf||{};const bt=s.dur*(1+(IA.skBuffT||0));for(const k in s.buf)P.bf[k]={t:bt,v:s.buf[k],c:s.col};if(s.blades)graceBlades(s);if(s.id==='deadeye'){P.deT=T+bt;for(const e of E)e.dEye=0;}if(s.id==='quick')P.qkOn=T+bt;kImpact(P.x,P.y,1,false);sfx('tink');sfx('swing3');G.flash=Math.max(G.flash,.12);
 FX.push({k:'ring',x:P.x,y:P.y,R:1.4,t:0,dur:.35,c:s.col||'255,214,90'});for(let i=0;i<14;i++){const a=i/14*TAU;addP({kind:'tw',x:P.x+Math.cos(a)*.4,y:P.y+Math.sin(a)*.4,z:rnd(6,40),vx:Math.cos(a)*1.2,vy:Math.sin(a)*1.2,vz:rnd(30,80),g:0,dur:.5,s:3,c:s.col||'255,214,90'});}}
// 함성: 주변 적 공포(보스 제외) + 체력 회복 + 체력 흡수 강화
function warCry(s){const R=s.R*S.areaMul;P.cryT=T+.6;kImpact(P.x,P.y,R*.55,true);sfx('slam');sfx('swing3');G.shake=Math.max(G.shake,9);G.hs=Math.max(G.hs,.06);G.flash=Math.max(G.flash,.14);
 for(let i=0;i<3;i++)FX.push({k:'ring',x:P.x,y:P.y,R:R*(.5+i*.25),t:-i*.07,dur:.45,c:s.col});dustRing(P.x,P.y,12,R*.6);
 for(const e of E){if(e.dead||e.st==='drop')continue;if(Math.hypot(e.x-P.x,e.y-P.y)>R+e.r)continue;if(!heavyE(e)){e.fear=s.fear*(1+(IA.skBuffT||0));kParts(e.x,e.y,20,3,'ember',null,.8);killTG(e);e.stun=Math.max(e.stun,.25);}e.flash=Math.max(e.flash,.12);addTxt(e.x,e.y,46,'!','#c6b0f2',1.2);}
 const h=Math.round(S.maxhp*s.heal);P.hp=Math.min(S.maxhp,P.hp+h);addTxt(P.x,P.y,56,'+'+h,'#7dffa8',1.2);buffOn(Object.assign({},s,{col:s.col}));}
// 덫: 발밑 앞에 놓음(최대 max개) → 밟은 적에게 피해 + 오래 묶음
function placeTrap(s){const x=P.x+Math.cos(P.face)*.7,y=P.y+Math.sin(P.face)*.7,tx=walkable(x,y,.2)?x:P.x,ty=walkable(x,y,.2)?y:P.y;
 const tr=B.filter(b=>b.type==='trap');if(tr.length>=s.max)tr[0].life=0;
 B.push({type:'trap',x:tx,y:ty,z:0,r:.5,life:14,t:0,arm:.35,mul:s.mul,stun:s.stun,snap:0,db:s.db,net:s.net});sfx('tink');dust(tx,ty,3,.6);}
// 볼트 비: 가까운 적 자리(없으면 앞)에 짧은 간격으로 볼트가 쏟아짐
function boltRain(s){let t=null;if(s.hunt){let bd=s.rng;for(const e of E){if(e.dead||e.hide||!(e.hunt>0))continue;const d=Math.hypot(e.x-P.x,e.y-P.y);if(d<bd){bd=d;t=e;}}}t=t||nearestEnemy(s.rng,P.face,1.2)||nearestEnemy(s.rng,null,0);let x,y;if(t){x=t.x;y=t.y;}else{x=P.x+Math.cos(P.face)*4;y=P.y+Math.sin(P.face)*4;}
 x=clamp(x,1.3,G.map.w-1.3);y=clamp(y,1.3,G.map.h-1.3);const R=s.R*S.areaMul,lead=.25;
 B.push({type:'rain',x,y,z:0,R,n:s.n_,iv:s.iv,i:0,t:-lead,life:lead+s.n_*s.iv+.3,mul:s.mul,db:s.db});addTG({type:'circle',x,y,r:R,dur:lead+s.n_*s.iv,ally:1});sfx('bolt');}
// 메치기: 앞의 적을 잡아 머리 위로 넘겨 뒤에 내리꽂음(보스·허수아비는 제자리에서 큰 피해)
function startGrab(inpA,s){const a=aimDir(inpA,s.rng+.5);P.face=a;const e=nearestEnemy(s.rng,a,.9);P.st='grab';P.t=0;P.gE=e;P.gDone=0;P.vx*=.2;P.vy*=.2;P.gs=s;
 if(e){P.gx0=e.x;P.gy0=e.y;killTG(e);sfx('punch');}else sfx('swing');}
// 휘두르기: rot>0이면 몸을 돌리며 원형, 0이면 앞쪽 부채꼴을 여러 번(채찍 연타·주먹 러시·끌어당기기)
function startSweep(inpA,s){P.st='spin';P.t=0;P.vx*=.3;P.vy*=.3;P.hitI=0;if(!s.rot)P.face=aimDir(inpA,s.R+1);sfx(s.rot?'swing3':WEP[CH.w].snd[0]);}
function sweepHit(s,i){KDB=s.db?{k:s.db,v:s.dbv}:null;try{sweepHit0(s,i);}finally{KDB=null;}
 if(s.moon){const K=KF(),a=P.face+(i%2?.35:-.35),x=P.x+Math.cos(a)*1.4,y=P.y+Math.sin(a)*1.4;FX.push({k:'hitf',x,y,z:16+P.z*.5,t:0,dur:.32,a,sh:'cres',s:3.4+i*.6,c:K.b,ring:true});kImpact(x,y,1.6,false);kParts(x,y,20,12,'moon',null,1.2);G.shake=Math.max(G.shake,5+i*3);sfx(i?'slam':'swing3');if(i||s.moon<2){U.ca=Math.max(U.ca||0,.1);uDRing(P.x,P.y,2.4,K.a,.4,3);}}
 if(s.pullIn)for(const e of E){if(e.dead||e.hide||heavyE(e))continue;const dx=P.x-e.x,dy=P.y-e.y,d=Math.hypot(dx,dy);if(d<s.R*S.areaMul*1.5&&d>.7){e.vx+=dx/d*3.2;e.vy+=dy/d*3.2;}}
 if(s.roseBoom&&!s.rbD){const x=P.x+Math.cos(P.face)*1.05,y=P.y+Math.sin(P.face)*1.05;FX.push({k:'delay',t:0,dur:.24,f:()=>roseBoom(x,y,1.45*S.areaMul,1.3,{k:'thorn'})});}}
function sweepHit0(s,i){const R=s.R*S.areaMul,arc=s.arc,full=arc>=3,mul=s.mul,F=P.face+(s.jit?rnd(-s.jit,s.jit):0),kb=s.kbS!=null?s.kbS:s.pull?0:full?6:3;G.shake=Math.max(G.shake,full?4:2);if(i>0||full)sfx(full?'swing3':WEP[CH.w].snd[0]);
 const sg=i%2?1:-1,th=s.jit!=null;FX.push({k:'slash',own:P,x:P.x,y:P.y,z:16,face:F,h0:full?-PI_:th?-.06:sg*arc*1.3,h1:full?PI_:th?.06:-sg*arc*1.3,e0:0,e1:0,R,t:0,act:full?.16:.08,dur:full?.16:.08,col:s.col||(s.pull?'255,226,160':'255,196,212')});
 wallArc(P.x,P.y,F-arc,F+arc,R,full?12:4,full?3:1);
 let any=false,crit=false;for(const e of E){if(e.dead||e.st==='drop'||e.z>60)continue;if(!inSector(e.x,e.y,P.x,P.y,F,R,arc,e.r))continue;const dx=e.x-P.x,dy=e.y-P.y,d=Math.hypot(dx,dy)||1;any=true;const cr=rollC(s.critAdd);crit=crit||cr;
  hurtEnemy(e,S.atk*mul*(cr?1.8:1),dx||.01,dy,kb,0,s.stun||.35,cr);hitSpark(e.x,e.y,e.z+18,cr,s.tier||'spin',e);
  if(s.pull&&!heavyE(e)){const k=Math.max(0,d-(P.r+e.r+.3))/d;e.vx=-dx*k*5.5;e.vy=-dy*k*5.5;dust(e.x,e.y,3,.8);}}
 for(const b of B)if(b.type==='orb'&&inSector(b.x,b.y,P.x,P.y,P.face,R,arc,b.r)){b.life=0;sparks(b.x,b.y,b.z,6,'200,160,255');}
 propsInArea(P.x+Math.cos(F)*(full?0:R*.5),P.y+Math.sin(F)*(full?0:R*.5),full?R:R*.5,q=>hitProp(q,1));if(any){feel(s.tier||'spin',crit);sfx(crit?'crit':'hit');}}
function startLunge(inpA,sd){kParts(P.x,P.y,12,6,null,null,.8);let a=inpA!=null?inpA:P.face;const t=P.aimMouse?null:nearestEnemy(5,inpA,inpA!=null?.9:Math.PI);if(P.aimMouse){const m=P.aimMouse;P.aimMouse=null;a=Math.atan2(m[1]-P.y,m[0]-P.x);}else if(t)a=Math.atan2(t.y-P.y,t.x-P.x);
 P.st='lunge';P.t=0;P.face=a;P.dashA=a;P.dHit=new Set();P.lwall=0;P.rs=sd;P.carry=[];P.rEnd=0;P.lx0=P.x;P.ly0=P.y;sfx('dash');FX.push({k:'ring',x:P.x,y:P.y,R:.6,t:0,dur:.2,c:KF().b});}
// 반격: 누르고 있는 동안 막기 자세 + 노란 방어막. 시작 0.3초 안에 맞으면 퍼펙트 패링(피해 0, 강한 반격), 그 뒤엔 피해 60% 상쇄 + 일반 공격보다 강한 반격
const PARRY={perf:.3,max:2.2,guard:.4,mulP:4.2,mulG:2};
function startParry(){P.st='parry';P.t=0;P.vx*=.2;P.vy*=.2;sfx('tink');FX.push({k:'ring',x:P.x,y:P.y,R:.75,t:0,dur:.2,c:'255,214,90'});}
function parryHit(dmg,fx,fy){const perf=P.t<=PARRY.perf,a=Math.atan2(fy-P.y,fx-P.x);P.face=a;
 if(!perf){const d=GOD()?0:dmg*PARRY.guard;P.hp=Math.max(1,P.hp-d);addTxt(P.x,P.y,52,'-'+Math.round(d),'#ffb0a0',1);hudHurt();}
 P.st='counter';P.t=0;P.cDone=0;P.cPerf=perf;P.cA=a;P.inv=Math.max(P.inv,.5);P.vx=P.vy=0;
 const hx=P.x+Math.cos(a)*.35,hy=P.y+Math.sin(a)*.35;
 for(let i=0;i<(perf?16:8);i++){const b=a+rnd(-1.2,1.2),v=rnd(3,8);addP({kind:'spark',x:hx,y:hy,z:22,vx:Math.cos(b)*v,vy:Math.sin(b)*v,vz:rnd(40,240),g:500,dur:rnd(.18,.34),c:'255,226,120'});}
 FX.push({k:'hitf',x:hx,y:hy,z:22,t:0,dur:perf?.22:.12,a:rnd(0,TAU),s:perf?1.8:1.1,c:'255,220,110',ring:true});
 if(perf){xLog('perfect');gatherNow(P.x,P.y,3.6,1.05);TXT.push({x:P.x,y:P.y,z:62,s:'PERFECT PARRY',c:'#ffd34d',sc:2,t:0,dur:1.1});G.flash=Math.max(G.flash,.3);G.hs=Math.max(G.hs,.16);G.ts=.35;G.tsT=.4;G.shake=Math.max(G.shake,8);sfx('tink');sfx('crit');
  FX.push({k:'ring',x:P.x,y:P.y,R:2.2,t:0,dur:.35,c:'255,214,90'});FX.push({k:'ring',x:P.x,y:P.y,R:1.2,t:0,dur:.25,c:'255,255,255'});}
 else{addTxt(P.x,P.y,62,'GUARD','#ffe6a8',1);G.hs=Math.max(G.hs,.07);G.shake=Math.max(G.shake,4);sfx('tink');}}
function counterHit(){KDB={k:'brk'};try{counterHit0();}finally{KDB=null;}}
function counterHit0(){const perf=P.cPerf,R=perf?2.6:2.1,mul=perf?PARRY.mulP:PARRY.mulG,tier=perf?'skill':'heavy';sfx('swing3');
 FX.push({k:'slash',own:P,x:P.x,y:P.y,z:16,face:P.cA,h0:-PI_,h1:PI_,e0:0,e1:0,R,t:0,act:.14,dur:.14,col:'255,214,90'});wallArc(P.x,P.y,P.cA-PI_,P.cA+PI_,R,12,2);
 let any=false,crit=false;for(const e of E){if(e.dead||e.st==='drop'||e.z>60)continue;const dx=e.x-P.x,dy=e.y-P.y;if(Math.hypot(dx,dy)>R+e.r)continue;any=true;const cr=rollC();crit=crit||cr;
  hurtEnemy(e,S.atk*mul*(cr?1.8:1),dx||.01,dy,perf?10:7,perf?240:0,perf?1.2:.6,cr);hitSpark(e.x,e.y,e.z+18,cr,tier,e);}
 for(const b of B)if(b.type==='orb'&&Math.hypot(b.x-P.x,b.y-P.y)<R){b.life=0;sparks(b.x,b.y,b.z,6,'255,226,120');}
 if(perf)B.push({type:'shot',look:'wave',x:P.x+Math.cos(P.cA)*.5,y:P.y+Math.sin(P.cA)*.5,z:14,vx:Math.cos(P.cA)*11,vy:Math.sin(P.cA)*11,face:P.cA,r:.6,life:.6,t:0,hit:new Set(),dmg:S.atk*2,pierce:99,kb:5,tier:'heavy',gold:1});
 propsInArea(P.x,P.y,R,q=>hitProp(q,1));if(any){feel(tier,crit);sfx(crit?'crit':'hit');}}
// 발사: (move: 뒤로/입력 방향 이동) → wind 뒤 burst발(iv 간격)
function startShot(inpA,s){P.st='cast';P.t=0;P.fired=0;P.vx*=.3;P.vy*=.3;
 if(s.move){const a0=aimDir(inpA,s.aim||WEP[CH.w].aim);P.mvA=s.move.a==='back'?a0+PI_:(inpA!=null?inpA:a0+PI_);P.face=s.move.a==='back'?a0:P.mvA;P.inv=Math.max(P.inv,s.move.dur+.08);sfx('dash');dust(P.x,P.y,5,1.2);}
 else P.face=aimDir(inpA,s.aim||WEP[CH.w].aim);
 if(s.wind>.25)FX.push({k:'ring',x:P.x,y:P.y,R:.7,t:0,dur:s.wind,c:'255,236,170'});}
function fireShot(o,dmg){const n=o.n_||1,lk=o.look;
 for(let k=0;k<n;k++){const a=P.face+(n>1?lerp(-o.spread,o.spread,k/(n-1)):0)+(o.jit?rnd(-o.jit,o.jit):0);
  if(lk==='nade'){const t=nearestEnemy(o.lob+1,null,0);let tx,ty;if(t){tx=t.x;ty=t.y;}else{tx=P.x+Math.cos(a)*o.lob*.7;ty=P.y+Math.sin(a)*o.lob*.7;}if(k>0){tx+=rnd(-1.3,1.3);ty+=rnd(-1.3,1.3);}
   const dd=Math.hypot(tx-P.x,ty-P.y);if(dd>o.lob){tx=P.x+(tx-P.x)/dd*o.lob;ty=P.y+(ty-P.y)/dd*o.lob;}tx=clamp(tx,1.2,G.map.w-1.2);ty=clamp(ty,1.2,G.map.h-1.2);
   const TT=.6,z0=26,R=o.boom*S.areaMul;B.push({type:'nade',x:P.x,y:P.y,z:z0,vx:(tx-P.x)/TT,vy:(ty-P.y)/TT,vz:(0-z0+.5*GRAV*TT*TT)/TT,r:.15,life:TT+.3,t:0,R,mul:o.boomMul,db:o.db,tg:addTG({type:'circle',x:tx,y:ty,r:R,dur:TT,ally:1})});continue;}
  B.push({type:'shot',look:lk,x:P.x+Math.cos(a)*.35,y:P.y+Math.sin(a)*.35,z:lk==='wave'||lk==='ki'?14:20,vx:Math.cos(a)*o.spd,vy:Math.sin(a)*o.spd,face:a,r:o.r||.18,life:o.life,t:0,hit:new Set(),
   dmg:dmg,src:SHOT_SRC,pierce:o.pierce||0,kb:o.kb||3,tier:o.tier||'light',boom:o.boom?o.boom*S.areaMul:0,boomMul:o.boomMul||0,ret:o.ret||0,db:o.db,dbv:o.dbv,pin:o.pin,drag:o.drag,fb:o.fb,blk:o.blk,ph:rnd(0,TAU)});}
 sfx(lk==='wisp'?'orb':lk==='bullet'||lk==='snipe'?'gun':lk==='nade'||lk==='jav'?'throw':lk==='wave'||lk==='ki'?'swing3':'bolt');
 if(lk==='bullet'||lk==='snipe'){const[x,y]=[P.x+Math.cos(P.face)*.55,P.y+Math.sin(P.face)*.55];FX.push({k:'hitf',x,y,z:20,t:0,dur:.06,a:0,s:lk==='snipe'?.9:.5,c:'255,226,160'});G.shake=Math.max(G.shake,lk==='snipe'?5:1.2);}
 if(lk==='snipe')P.vx-=Math.cos(P.face)*4,P.vy-=Math.sin(P.face)*4;}
// 앞쪽 폭발(채찍 땅 내려치기·승룡권): pts = [거리, 반지름, 시각]
function startBurst(inpA,s){P.st='burst';P.t=0;P.bI=0;P.vx*=.3;P.vy*=.3;P.face=aimDir(inpA,s.pts[s.pts.length-1][0]+.8);P.bx=P.x;P.by=P.y;sfx(s.hop?'punch':'swing3');if(s.bind&&!s.ghand)FX.push({k:'bind',x:P.x,y:P.y,R:s.pts[0][1]*S.areaMul,t:0,dur:.5});}
function burstHit(s,pt){if(s.ghand)ghandFx(s,pt);KDB=s.db?{k:s.db,v:s.dbv}:null;try{burstHit0(s,pt);}finally{KDB=null;}}
function burstHit0(s,pt){const x=P.bx+Math.cos(P.face)*pt[0],y=P.by+Math.sin(P.face)*pt[0],R=pt[1]*S.areaMul;if(solid(x,y)){wallHit(x,y,10,true);return;}
 FX.push({k:'ring',x,y,R:R*1.1,t:0,dur:.28,c:KF().b});kImpact(x,y,R,!!s.slam);if(s.bind)kParts(x,y,10,12,null,null,1.2);dust(x,y,5,1.4);if(!s.hop&&!s.bind){debris(x,y,6);scrapeLite(x,y,P.face);}G.shake=Math.max(G.shake,s.hop?6:5);sfx(s.hop?'hit':s.bind?'swing3':'slam');
 let any=false,crit=false;for(const e of E){if(e.dead||e.st==='drop'||e.z>70)continue;const dx=e.x-x,dy=e.y-y;if(Math.hypot(dx,dy)>R+e.r)continue;any=true;const cr=rollC();crit=crit||cr;
  hurtEnemy(e,S.atk*s.mul*(cr?1.8:1),(dx||Math.cos(P.face)*.1),(dy||Math.sin(P.face)*.1),s.bind?0:5,s.launch!=null?s.launch:120,s.stun||.6,cr);hitSpark(e.x,e.y,e.z+18,cr,s.bind?'heavy':'skill',e);
  if(s.bind&&!heavyE(e)){e.vx=-dx*2;e.vy=-dy*2;}}
 for(const b of B)if(b.type==='orb'&&Math.hypot(b.x-x,b.y-y)<R){b.life=0;sparks(b.x,b.y,b.z,6,'200,160,255');}
 propsInArea(x,y,R,q=>hitProp(q,1));if(any)feel('skill',crit);}
const skHeld=i=>PRV.on?(PRV.k==='skill'&&!!PRV.hold&&i===PRV.i):(i===0?keys.KeyK||keys.KeyX:keys['Key'+SKK[i]])||[...roles.values()].includes('s'+i);
function skillImpact(x,y,R,mul,big,skip){
 G.shake=Math.max(G.shake,big?12:7);G.hs=Math.max(G.hs,big?.09:.05);sfx('slam');
 const K_=KF();FX.push({k:'ring',x,y,R:R*1.1,t:0,dur:.38,c:K_.b});
 FX.push({k:'ring',x,y,R:R*.6,t:0,dur:.25,c:K_.a});kImpact(x,y,R,big);
 if(big){FX.push({k:'crack',x,y,R:R*.9,t:0,dur:1.4,seed:Math.random()*99});G.flash=Math.max(G.flash,.16);for(let i=0;i<6;i++)scrapeLite(x,y,i/6*TAU+rnd(-.3,.3));}
 debris(x,y,big?18:8);dustRing(x,y,big?14:8,R);
 for(const e of E){if(e.dead||e.st==='drop'||e===skip)continue;const dx=e.x-x,dy=e.y-y,d=Math.hypot(dx,dy);if(d>R+e.r)continue;
  const cr=rollC();hurtEnemy(e,S.atk*mul*(cr?1.8:1),dx||.01,dy,9,330,.7,cr);hitSpark(e.x,e.y,e.z+18,cr,'skill',e);}
 for(const b of B)if(b.type==='orb'&&Math.hypot(b.x-x,b.y-y)<R){b.life=0;sparks(b.x,b.y,b.z,6,'200,160,255');}
 propsInArea(x,y,R,q=>hitProp(q,2));crackNear(x,y,R*.8);
}
function doHits(c){
 const rng=c.rng,arc=c.arc,tier=c.heavy?'heavy':'light',tip=WEP[CH.w].tip;let any=false,crit=false,fh=null;HSRC='atk';try{
 for(const e of E){
  if(e.dead||e.st==='drop'||P.hit.has(e))continue;
  const zOk=e.z<70;if(!zOk)continue;
  if(!inSector(e.x,e.y,P.x,P.y,P.face,rng,arc,e.r))continue;
  P.hit.add(e);any=true;if(!fh)fh=e;const cr=rollC();crit=crit||cr;
  const dx=e.x-P.x,dy=e.y-P.y,sw=tip&&Math.hypot(dx,dy)>rng*tip;
  hurtEnemy(e,S.atk*c.dmg*(cr?1.8:1)*(sw?1.5:1),dx,dy,c.kb,c.launch,c.stun,cr);
  hitSpark(e.x-dx*.25,e.y-dy*.25,e.z+18,cr,sw?'heavy':tier,e);if(sw)sparks(e.x,e.y,e.z+20,6,'255,226,120');
  if(e.type==='boss'&&tier==='light')deflect(e.x-dx*.3,e.y-dy*.3,e.z+30,-dx,-dy,true); // 돌 갑옷: 약공격은 튕기는 불꽃
 }
 }finally{HSRC='skill';}
 for(const b of B){if((b.type!=='orb'&&b.type!=='thorn'&&b.type!=='arrow')||P.hit.has(b))continue;if(inSector(b.x,b.y,P.x,P.y,P.face,rng,arc,b.r)){b.life=0;P.hit.add(b);sparks(b.x,b.y,b.z,8,'210,180,255');G.hs=Math.max(G.hs,.04);}}
 if(G.map)for(const q of G.map.props.slice()){if(P.hit.has(q))continue;if(inSector(q.x,q.y,P.x,P.y,P.face,rng,arc,q.r)){P.hit.add(q);hitProp(q,1);}}
 if(any){feel(tier,crit);sfx(crit?'crit':'hit');}
 if(fh&&c.heavy&&IA.heavyBoom&&!P.hbDone){P.hbDone=1;itemBoom(fh.x,fh.y,1,IA.heavyBoom,'255,170,90');}
}

function getInput(){
 if(PRV.on)return PRV.inp||[0,0];
 let x=0,y=0;
 if(keys.KeyA||keys.ArrowLeft)x-=1;if(keys.KeyD||keys.ArrowRight)x+=1;if(keys.KeyW||keys.ArrowUp)y-=1;if(keys.KeyS||keys.ArrowDown)y+=1;
 if(x||y){const l=Math.hypot(x,y);return [x/l,y/l];}
 if(joy){const dx=joy.x-joy.bx,dy=joy.y-joy.by,l=Math.hypot(dx,dy);if(l<8)return [0,0];const m=Math.min(1,l/50);return [dx/l*m,dy/l*m];}
 return [0,0];
}
function updPlayer(dt){
 const p=P,cdt=dt*(1+ebv('cd'));p.t+=dt;p.inv-=dt;p.cdD-=cdt;p.buf-=dt;p.qD-=dt;p.flash-=dt;p.chainT-=dt;for(let i=0;i<4;i++){p.cdk[i]-=cdt;p.qk[i]-=dt;}p.cdU=(p.cdU||0)-dt;p.qU=(p.qU||0)-dt;let si=-1;
 const [ix,iy]=getInput(),mag=Math.min(1,Math.hypot(ix,iy)),mv=mag>.12;
 const [wx,wy]=mv?inpToWorld(ix,iy):[0,0];const inpA=mv?Math.atan2(wy,wx):null,aA=aimIn('a',inpA),aS=aimIn('s',inpA);
 const held=atkHeld();p.holdT=held?(p.holdT||0)+dt:0;for(const k in p.bf)p.bf[k].t-=dt;KDB=null;
 p.skA=(p.skA||0)-dt;p.dcT=(p.dcT||0)-dt;if(p.stk)p.stk.t-=dt;if(p.amp)p.amp.t-=dt;if(p.mvRB&&Math.random()<dt*10)addP({kind:'tw',x:p.x+rnd(-.3,.3),y:p.y,z:rnd(4,24),vx:0,vy:0,vz:40,g:0,dur:.3,s:2,c:'255,214,90'});
 if(p.st==='dead'){const f=Math.exp(-5*dt);p.vx*=f;p.vy*=f;moveEnt(p,dt);updScarf(dt);if(p.t>1.5&&G.state==='play'&&!TUT.on)gameOver();if(TUT.on&&TUT.st<8&&p.t>1.5){p.st='idle';p.hp=S.maxhp*.5;p.inv=1.5;}return;}
 const free=p.st==='idle'||p.st==='run';
 const c=p.cur,inRec=p.st==='atk'&&p.t>=c.wind+c.act,inWind=p.st==='atk'&&p.t<c.wind;
 // 대시: 이동/공격 후딜/선딜/피격 중 취소 가능
 const HW=WEP[CH.w].hold,canHold=HW&&held&&p.holdT>=HOLD_T&&(free||(p.st==='atk'&&p.t>=c.wind+c.act));
 const gC=p.st==='gguard'&&p.t>.3;
 U.inA=inpA;if(p.st==='ult'){p.pose=knightPose(p);updScarf(dt);return;}
 {const fs=p.qU>0&&U.ph!=='act'&&USUM.find(q=>q.fin&&!q.fz&&q.t>.9);if(fs){p.qU=0;fs.fz=1;fs.fin(fs);}} // 31차: 소환형 필살기는 다시 누르면 마지막 폭격 후 사라짐
 if(p.qU>0&&p.cdU<=0&&(free||inRec||inWind||gC||p.st==='charge'||p.st==='auto'||p.st==='hrec'||p.st==='skc'||p.st==='kata')){if(p.st==='kata'||p.st==='skc')hsEnd();p.qU=0;startUlt();p.pose=knightPose(p);return;}
 if(p.qD>0&&p.cdD<=0&&(free||inRec||inWind||p.st==='charge'||p.st==='auto'||p.st==='hrec'||p.st==='skc'||p.st==='kata'||(p.st==='skill'&&p.t>SK.c+SK.a+.08))){startDash(inpA!=null?inpA:p.face);}
 else if((free||inRec||gC||p.st==='hrec')&&(si=p.qk.findIndex((q,i)=>i<SKL.length&&q>0&&p.cdk[i]<=0))>=0){p.qk[si]=0;p.cdk[si]=SKL[si].cd();useSkill(si,aS);}
 else if(canHold){startHold(HW,aA);}
 else if(p.buf>0&&(free||gC)){startAttack(aA);}
 else if(p.buf>0&&p.st==='atk'&&inRec&&p.combo<WEP[CH.w].combo.length-1&&p.t>=c.wind+c.act+c.rec*.2){startAttack(aA);}
 switch(p.st){
 case 'idle':case 'run':{
  const sp=S.spd*mag*(T<P.slwT?.55:1),tvx=wx*sp,tvy=wy*sp,k=1-Math.exp(-18*dt);p.vx=lerp(p.vx,tvx,k);p.vy=lerp(p.vy,tvy,k);
  if(mv)p.face+=angD(p.face,inpA)*Math.min(1,dt*22);
  const s=Math.hypot(p.vx,p.vy);p.st=s>.6?'run':'idle';p.runP+=dt*s*2.7;if(p.st==='run'&&S.items.length)itemMove(dt,s);
  if(p.st==='run'){p.dustT-=dt;if(p.dustT<=0){p.dustT=.2;dust(p.x-Math.cos(p.face)*.15,p.y-Math.sin(p.face)*.15,1,.4);}}
  break;}
 case 'atk':{const c=p.cur;
  if(p.t<c.wind&&aA!=null)p.face+=angD(p.face,aA)*Math.min(1,dt*10);
  if(!p.didAct&&p.t>=c.wind&&c.shot){p.didAct=true;p.vx-=Math.cos(p.face)*1.2;p.vy-=Math.sin(p.face)*1.2;SHOT_SRC='atk';fireShot(c.shot,S.atk*c.dmg);SHOT_SRC='skill';}
  if(!p.didAct&&p.t>=c.wind){p.didAct=true;p.vx+=Math.cos(p.face)*c.lunge;p.vy+=Math.sin(p.face)*c.lunge;sfx(WEP[CH.w].snd[c.heavy?1:0]);
   FX.push({k:'slash',own:p,x:p.x,y:p.y,z:18,face:p.face,h0:c.h0,h1:c.h1,e0:c.e0,e1:c.e1,over:c.over,R:c.rng,t:0,act:c.multi?c.act/(c.multi.length+1):c.act,dur:c.act,col:c.heavy?'255,226,160':'196,230,255',hv:c.heavy});swingWall(p,c);
   if(c.heavy&&(S.wave||IA.wave||bfv('wave')))B.push({type:'wave',x:p.x+Math.cos(p.face)*.5,y:p.y+Math.sin(p.face)*.5,z:14,face:p.face,vx:Math.cos(p.face)*9,vy:Math.sin(p.face)*9,r:.5,life:.55,t:0,hit:new Set()});}
  if(c.multi)while(p.mI<c.multi.length&&p.t>=c.wind+c.multi[p.mI]){p.mI++;p.hit.clear();sfx(WEP[CH.w].snd[0]);FX.push({k:'slash',own:p,x:p.x,y:p.y,z:18,face:p.face+rnd(-.08,.08),h0:-.05,h1:.05,e0:0,e1:0,R:c.rng,t:0,act:.05,dur:.05,col:'255,226,160'});}
  if(!c.shot&&p.t>=c.wind&&p.t<c.wind+c.act+.03)doHits(c);
  if(c.over&&!p.didImp&&p.t>=c.wind+c.act*.85){p.didImp=true;const fx=p.x+Math.cos(p.face)*.85,fy=p.y+Math.sin(p.face)*.85;FX.push({k:'ring',x:fx,y:fy,R:.8,t:0,dur:.22,c:KF().b});uLight(fx,fy,KF().b,1,.3,.7);kParts(fx,fy,6,5,null,null,.9);dust(fx,fy,6,1.5);debris(fx,fy,5);scrape(fx,fy,p.face);}
  const f=Math.exp(-13*dt);p.vx*=f;p.vy*=f;
  if(p.t>=c.wind+c.act+c.rec){p.st='idle';p.t=0;p.chainT=.28;}
  break;}
 case 'dash':{
  const dk=p.dk||'dash',ca=Math.cos(p.dashA),sa=Math.sin(p.dashA);let D=.17,gh=.024;p.inv=Math.max(p.inv,.06);
  if(dk==='dash'){const k=p.t/D,sp=16*(1-k*k*.55);p.vx=ca*sp;p.vy=sa*sp;}
  else if(dk==='vault'){D=.44;if(p.t<.08){p.vx=ca*3;p.vy=sa*3;p.z=0;gh=1;}else{const k=(p.t-.08)/.36;p.vx=ca*11;p.vy=sa*11;p.z=46*Math.sin(PI_*clamp(k,0,1));gh=.035;}}
  else if(dk==='roll'){D=.27;const k=p.t/D,sp=14.5*(1-k*.55);p.vx=ca*sp;p.vy=sa*sp;gh=.03;if(Math.random()<dt*30)dust(p.x,p.y,1,.5);}
  else if(dk==='blink'){D=.24;p.vx=p.vy=0;gh=1;p.hide=p.t<.1?1:0;
   if(!p.dn&&p.t>=.1){p.dn=1;const x0=p.x,y0=p.y;let fx=p.x,fy=p.y;for(let s=.1;s<=3.7;s+=.1){const x=x0+ca*s,y=y0+sa*s;if(!walkable(x,y,p.r+.02))break;fx=x;fy=y;}p.x=fx;p.y=fy;smoke(fx,fy,10);sfx('tink');
    for(const e of E){if(e.dead||heavyE(e))continue;if(Math.hypot(e.x-x0,e.y-y0)<1.3){e.stun=Math.max(e.stun,.8);if(e.st==='wind'||e.st==='swing'){killTG(e);e.st='chase';}}}}}
  else if(dk==='whipfly'){D=.52;if(p.t<.1){p.vx=p.vy=0;gh=1;if(!p.dn&&p.t>=.05){p.dn=1;const fx=p.x-ca*.4,fy=p.y-sa*.4;sparks(fx,fy,2,8,'255,226,150');dust(fx,fy,6,1.4);G.shake=Math.max(G.shake,2.5);sfx('land');}}
   else{const k=(p.t-.1)/.42;p.vx=ca*9.5;p.vy=sa*9.5;p.z=56*Math.sin(PI_*clamp(k,0,1));gh=.04;}}
  else if(dk==='step'){D=.26;const on=p.t<.1||(p.t>=.14&&p.t<.24);if(!p.dn&&p.t>=.14){p.dn=1;const ip=getInput();if(Math.hypot(ip[0],ip[1])>.12){const w=inpToWorld(ip[0],ip[1]);p.dashA=Math.atan2(w[1],w[0]);p.face=p.dashA;}sfx('dash');dust(p.x,p.y,3,1);}
   const sp=on?19:2;p.vx=Math.cos(p.dashA)*sp;p.vy=Math.sin(p.dashA)*sp;gh=on?.02:1;}
  p.ghostT-=dt;if(gh<1&&p.ghostT<=0){p.ghostT=gh;GH.push({x:p.x,y:p.y,z:p.z,face:p.face,pose:knightPose(p),t:0,dur:.26});}
  if(S.dashHit||IA.dashHit)for(const e of E){if(e.dead||e.st==='drop'||p.dHit.has(e))continue;if(Math.hypot(e.x-p.x,e.y-p.y)<.6+e.r){p.dHit.add(e);const cr=rollC();HSRC='atk';hurtEnemy(e,S.atk*.6*(cr?1.8:1),-Math.sin(p.dashA),Math.cos(p.dashA),2,0,.25,cr);hitSpark(e.x,e.y,e.z+18,cr,'light',e);feel('light',cr);sfx('hit');}}
  if(p.t>=D){p.st='idle';p.t=0;p.vx*=.3;p.vy*=.3;p.hide=0;if(IA.dashBlast)itemBoom(p.x,p.y,1.4,IA.dashBlast,'150,230,255');if(p.z>0||dk==='vault'||dk==='whipfly'){p.z=0;dustRing(p.x,p.y,8,1.1);sfx('land');G.shake=Math.max(G.shake,2);}else dust(p.x,p.y,3,.8);}
  break;}
 case 'gguard':{const f=Math.exp(-14*dt);p.vx*=f;p.vy*=f;p.gT-=dt;if(mv)p.face+=angD(p.face,inpA)*Math.min(1,dt*5);if(p.t>=DASH[CH.w].dur){p.st='idle';p.t=0;}break;}
 case 'skill':{
  const s=p.sk;
  if(p.t<SK.c){p.vx=p.vy=0;}
  else if(p.t<SK.c+SK.a){const k=(p.t-SK.c)/SK.a;p.x=lerp(s.sx,s.tx,k);p.y=lerp(s.sy,s.ty,k);p.z=4*100*k*(1-k);p.vx=p.vy=0;p.inv=Math.max(p.inv,.12);
   p.ghostT-=dt;if(k>.7&&p.ghostT<=0){p.ghostT=.03;GH.push({x:p.x,y:p.y,z:p.z,face:p.face,pose:knightPose(p),t:0,dur:.2});}}
  else{if(!s.landed){s.landed=true;p.z=0;p.x=s.tx;p.y=s.ty;if(p.skTg)p.skTg.dead=true;const sd=p.sd||{};
    if(sd.quakeG)for(const e of E){if(e.dead||e.hide||e.st==='drop'||heavyE(e))continue;const d=Math.hypot(e.x-p.x,e.y-p.y);if(d<s.R*1.7&&d>.4){e.x=lerp(e.x,p.x,.6);e.y=lerp(e.y,p.y,.6);collide(e);}}
    KDB=sd.db?{k:sd.db,v:sd.dbv}:null;try{skillImpact(p.x,p.y,s.R,s.mul,true);}finally{KDB=null;}if(sd.quakeG)kSwirl(p.x,p.y,s.R*1.6,.25);if(sd.fis)fissure(p.x,p.y,p.face,3+3*sd.fis,1.1);
    if(S.quake)FX.push({k:'delay',t:0,dur:.4,f:()=>skillImpact(s.tx,s.ty,s.R*1.1,s.mul*.5,false)});
    if(IA.skLeap)FX.push({k:'delay',t:0,dur:.55,f:()=>itemBoom(s.tx,s.ty,s.R*1.15,s.mul*.4,'150,230,255')});}
   if(p.t>=SK.c+SK.a+SK.r){p.st='idle';p.t=0;}}
  break;}
 case 'spin':{const s=p.sd;if(s.rot)p.face+=dt*s.rot;if(s.moon)p.z=(s.z0||0)*Math.max(0,1-p.t/(s.dur*.85));
   if(s.move&&mv){const k=1-Math.exp(-10*dt);p.vx=lerp(p.vx,wx*S.spd*s.move,k);p.vy=lerp(p.vy,wy*S.spd*s.move,k);}
   else if(s.step&&p.t<.3){p.vx=Math.cos(p.face)*s.step;p.vy=Math.sin(p.face)*s.step;}else{const f=Math.exp(-8*dt);p.vx*=f;p.vy*=f;}
   while(p.hitI<s.hits.length&&p.t>=s.hits[p.hitI]){sweepHit(s,p.hitI);p.hitI++;}
   if(p.t>=s.dur){if(hsMore()){p.t=0;p.hitI=0;if(!s.rot)p.face=aimDir(aS,s.R+1);}else{p.st='idle';p.t=0;if(IA.skSweep)itemBlade(p.face,IA.skSweep);}}break;}
 case 'parry':{const f=Math.exp(-14*dt);p.vx*=f;p.vy*=f;if(mv)p.face+=angD(p.face,inpA)*Math.min(1,dt*8);
   if((!skHeld(p.sslot)&&p.t>=.12)||p.t>=PARRY.max){p.st='idle';p.t=0;}break;}
 case 'counter':{const f=Math.exp(-10*dt);p.vx*=f;p.vy*=f;if(!p.cDone&&p.t>=.04){p.cDone=1;counterHit();}if(p.t>=.36){p.st='idle';p.t=0;}break;}
 case 'cast':{const s=p.sd,m0=s.move,md=m0?m0.dur:0;
   if(m0&&p.t<md){p.vx=Math.cos(p.mvA)*m0.spd;p.vy=Math.sin(p.mvA)*m0.spd;p.ghostT-=dt;if(p.ghostT<=0){p.ghostT=.03;GH.push({x:p.x,y:p.y,z:p.z,face:p.face,pose:knightPose(p),t:0,dur:.2});}}
   else{const f=Math.exp(-12*dt);p.vx*=f;p.vy*=f;}
   const t0=md+s.wind,nb=s.burst||1,iv=s.iv||0;
   if(p.fired===0&&m0&&p.t>=md&&p.t-dt<md)p.face=aimDir(null,s.aim||WEP[CH.w].aim);
   while(p.fired<nb&&p.t>=t0+p.fired*iv){const xs=IA.skShot||0;fireShot(xs?Object.assign({},s,{n_:(s.n_||1)+xs,spread:Math.max(s.spread||0,.1)+.06*xs}):s,S.atk*s.mul);p.fired++;}
   if(p.t>=t0+(nb-1)*iv+s.rec){if(hsMore()){p.t=t0-1e-4;p.fired=0;p.face=aimDir(aS,s.aim||WEP[CH.w].aim);}else{p.st='idle';p.t=0;}}break;}
 case 'burst':{const s=p.sd;if(s.hs)HSRC=s.hs;const f=Math.exp(-10*dt);p.vx*=f;p.vy*=f;if(s.hop){const k=clamp(p.t/s.dur,0,1);p.z=Math.max(0,Math.sin(k*PI_)*34);}
   while(p.bI<s.pts.length&&p.t>=s.pts[p.bI][2]){burstHit(s,s.pts[p.bI]);p.bI++;}
   if(p.t>=s.dur){p.st='idle';p.t=0;p.z=0;}break;}
 case 'lunge':{const rs=p.rs;HSRC=rs.iai?'hold':'skill';if(p.t<rs.dur){p.vx=Math.cos(p.dashA)*rs.spd;p.vy=Math.sin(p.dashA)*rs.spd;p.inv=Math.max(p.inv,.1);
   p.carry.forEach((e,i)=>{if(e.dead)return;const d=.62+i*.16;e.x=p.x+Math.cos(p.dashA)*d;e.y=p.y+Math.sin(p.dashA)*d;e.vx=e.vy=0;e.stun=Math.max(e.stun,.4);});
   KDB=rs.db?{k:rs.db,v:rs.dbv}:null;if(Math.random()<.7)kParts(p.x,p.y,rnd(10,26),1,null,p.dashA+PI_,.5);
   for(const e of E){if(e.dead||e.st==='drop'||p.dHit.has(e))continue;if(Math.hypot(e.x-p.x,e.y-p.y)<rs.w+e.r){p.dHit.add(e);const cr=rollC(),tr=rs.tier||'lunge';hurtEnemy(e,S.atk*rs.mul*(cr?1.8:1),Math.cos(p.dashA),Math.sin(p.dashA),rs.carry?0:rs.kb,0,.6,cr);hitSpark(e.x,e.y,e.z+18,cr,tr,e);sfx(cr?'crit':'hit');feel(tr,cr);
     if(rs.carry&&!heavyE(e)&&!e.dead&&p.carry.length<5)p.carry.push(e);}}KDB=null;
   propsInArea(p.x,p.y,.55,q=>{if(!p.dHit.has(q)){p.dHit.add(q);hitProp(q,1);}});
   p.ghostT-=dt;if(p.ghostT<=0){p.ghostT=.028;GH.push({x:p.x,y:p.y,z:p.z,face:p.face,pose:knightPose(p),t:0,dur:.22});}}
  else{if(!p.rEnd){p.rEnd=1;lungeEnd(rs);}const f=Math.exp(-12*dt);p.vx*=f;p.vy*=f;if(p.t>=rs.end){p.st='idle';p.t=0;}}break;}
 case 'charge':{const h=HW,g=clamp(p.t/holdCh(h),0,1),pl=h.kind==='whirl';
   if(!pl&&mv){const k=1-Math.exp(-10*dt);p.vx=lerp(p.vx,wx*S.spd*.35,k);p.vy=lerp(p.vy,wy*S.spd*.35,k);}else{const f=Math.exp(-14*dt);p.vx*=f;p.vy*=f;}
   if(h.kind==='iai'||h.kind==='whirl'){if(aA!=null)p.face+=angD(p.face,aA)*Math.min(1,dt*8);}else{const t=nearestEnemy(WEP[CH.w].aim||h.rng||5,aA,aA!=null?aimCone():0);const a=t?Math.atan2(t.y-p.y,t.x-p.x):aA!=null?aA:p.face;p.face+=angD(p.face,a)*Math.min(1,dt*12);}
   if(pl&&p.t<.12&&!p.plant&&p.t>.05){p.plant=1;scrape(p.x+Math.cos(p.face)*.5,p.y+Math.sin(p.face)*.5,p.face);G.shake=Math.max(G.shake,3);}
   if(h.st){const sg=Math.min(h.st,Math.floor(g*h.st+1e-6));if(sg>(p.hst||0)){p.hst=sg;if(sg<h.st){sfx('tink');FX.push({k:'ring',x:p.x,y:p.y,R:.5+sg*.25,t:0,dur:.2,c:KF().b});kParts(p.x,p.y,30,4,null,null,.6);}}}
   if(g>=1&&!p.full){p.full=1;sfx('tink');const K=KF();FX.push({k:'ring',x:p.x,y:p.y,R:1,t:0,dur:.25,c:K.a});sparks(p.x,p.y,30,8,K.a);uDRing(p.x,p.y,1.2,K.b,.3,2);kParts(p.x,p.y,30,8,null,null,.8);}
   if(!p.full&&Math.random()<dt*14)addP({kind:'tw',x:p.x+rnd(-.5,.5),y:p.y+rnd(-.3,.3),z:rnd(2,10),vx:0,vy:0,vz:rnd(40,90),g:0,dur:.35,s:2.4,c:KF().b});
   if(h.auto&&g>=1&&held){releaseHold(h,g,aA);break;}
   if(!held){if(g>=1||(h.min&&g>=h.min))releaseHold(h,g,aA);else{p.st='idle';p.t=0;}}break;}
 case 'auto':{const h=HW;if(mv){const k=1-Math.exp(-10*dt);p.vx=lerp(p.vx,wx*S.spd*.45,k);p.vy=lerp(p.vy,wy*S.spd*.45,k);}else{const f=Math.exp(-14*dt);p.vx*=f;p.vy*=f;}
   p.aT-=dt;if(p.aT<=0){p.aT+=h.iv/aspdNow();SHOT_SRC='hold';try{autoShot(h,aA,mv);}finally{SHOT_SRC='skill';}}
   if(!held){SHOT_SRC='hold';try{autoEnd(h);}finally{SHOT_SRC='skill';}p.st='hrec';p.t=0;p.hrd=.14;}break;}
 case 'whirl':{const h=HW;HSRC='hold';p.face+=dt*19;if(mv){const k=1-Math.exp(-10*dt);p.vx=lerp(p.vx,wx*S.spd*.55,k);p.vy=lerp(p.vy,wy*S.spd*.55,k);}else{const f=Math.exp(-10*dt);p.vx*=f;p.vy*=f;}
   p.wT-=dt;if(p.wT<=0){p.wT+=h.iv;sweepHit({R:h.R,arc:PI_*1.01,mul:h.mul,tier:'spin',kbS:h.vortex?0:1.6,stun:.3,col:'255,226,160',db:h.db,dbv:h.dbv},p.wI++);}
   if(Math.random()<dt*20)dust(p.x+rnd(-.6,.6),p.y+rnd(-.6,.6),1,1.2);if(Math.random()<dt*16)kParts(p.x+rnd(-.8,.8),p.y+rnd(-.6,.6),rnd(8,28),1,null,p.face+PI_/2,.7);
   if(h.vortex)for(const e of E){if(e.dead||e.hide||e.st==='drop'||heavyE(e))continue;const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy);if(d<h.R*1.7&&d>.85){const k=1-Math.exp(-6*dt);e.vx=lerp(e.vx,dx/d*3.6-dy/d*2.2,k);e.vy=lerp(e.vy,dy/d*3.6+dx/d*2.2,k);}}
   {const mn=h.auto?h.dur*.6:h.dur,mx=h.auto?h.dur+(h.ext||0):h.dur;if(p.t>=mx||(p.t>=mn&&!(h.auto&&held))){p.hrd=h.auto&&p.t>h.dur?.45:.3;p.st='hrec';p.t=0;if(h.vortex)scatterFrom(p.x,p.y,h.R*1.3,11,{k:h.db,v:h.dbv});}}break;}
 case 'yank':{const e=p.gE,f=Math.exp(-14*dt);p.vx*=f;p.vy*=f;HSRC='hold';
   if(e&&!e.dead&&p.t<.2){if(heavyE(e)){e.stun=Math.max(e.stun,.3);}else{const k=eIn(p.t/.2),tx=p.x+Math.cos(p.face)*.95,ty=p.y+Math.sin(p.face)*.95;e.x=lerp(p.gx0,tx,k);e.y=lerp(p.gy0,ty,k);e.z=Math.sin(k*PI_)*34;e.vz=0;e.vx=e.vy=0;e.stun=Math.max(e.stun,.6);}}
   else if(!p.gDone){p.gDone=1;const h=HW,x=e&&!e.dead?e.x:p.x+Math.cos(p.face)*.95,y=e&&!e.dead?e.y:p.y+Math.sin(p.face)*.95;
    KDB=h.db?{k:h.db,v:h.dbv}:null;try{if(e&&!e.dead){e.z=0;const cr=rollC();hurtEnemy(e,S.atk*h.mul*(cr?1.8:1),Math.cos(p.face)*.1,Math.sin(p.face)*.1,2,180,1,cr);hitSpark(e.x,e.y,20,cr,'skill',e);feel('skill',cr);}
    if(CH.w==='whip')gatherNow(x,y,2.4*S.areaMul,.6);skillImpact(x,y,h.R*S.areaMul*(CH.w==='whip'?1.2:1),1.2,false,e);}finally{KDB=null;}}
   if(p.t>=.46){p.st='idle';p.t=0;}break;}
 case 'grab':{const e=p.gE,s=p.gs,f=Math.exp(-14*dt);p.vx*=f;p.vy*=f;
   if(e&&!e.dead&&!heavyE(e)&&p.t>=.1&&p.t<.42){const k=eIO((p.t-.1)/.32),fx=p.x+Math.cos(p.face)*.7,fy=p.y+Math.sin(p.face)*.7,bx=p.x-Math.cos(p.face)*1.2,by=p.y-Math.sin(p.face)*1.2;
     e.x=lerp(fx,bx,k);e.y=lerp(fy,by,k);e.z=Math.sin(k*PI_)*62;e.vz=0;e.vx=e.vy=0;e.stun=Math.max(e.stun,.8);if(k>.5)p.face=p.face;}
   if(!p.gDone&&p.t>=.42){p.gDone=1;if(e&&!e.dead){const cr=rollC();const hv=heavyE(e);if(!hv)e.z=0;hurtEnemy(e,S.atk*(s.mul+(hv?0:.8))*(cr?1.8:1),e.x-p.x||.01,e.y-p.y,4,hv?0:240,1.1,cr);hitSpark(e.x,e.y,18,cr,'skill',e);feel('skill',cr);
      skillImpact(e.x,e.y,s.R*S.areaMul,s.aoe*.6,true,e);if(s.scatterL)scatterFrom(e.x,e.y,2.7*S.areaMul,9);}else{p.st='idle';p.t=0;}}
   if(p.t>=.62){p.st='idle';p.t=0;}break;}
 case 'act':{const f=Math.exp(-12*dt);p.vx*=f;p.vy*=f;if(p.actF&&p.t>=p.actT){const fn=p.actF;p.actF=null;fn();}if(p.t>=p.actD){const s=p.sd;if(s&&s.kind==='rain'&&hsMore()){p.t=p.actT-s.n_*s.iv*.75;p.actF=p.actF0;p.face=aimDir(inpA,s.rng);}else{p.st='idle';p.t=0;}}break;}
 case 'skc':updSkc(dt,mv,aS,wx,wy);break;
 case 'kata':updKata(dt,mv,wx,wy);break;
 case 'hrec':{const f=Math.exp(-12*dt);p.vx*=f;p.vy*=f;if(p.t>=p.hrd){p.st='idle';p.t=0;}break;}
 case 'hurt':{const f=Math.exp(-9*dt);p.vx*=f;p.vy*=f;if(p.t>=.22){p.st='idle';p.t=0;}break;}
 }
 // 27차: 공격·스킬 중에도 이동(속도만 줄임, 묵직한 키트는 더 느리게)
 {const MVA={atk:.55,cast:.5,act:.45,burst:.35,counter:.35,parry:.3,hrec:.6,spin:.45},m0=MVA[p.st];
  if(mv&&m0&&!(p.st==='spin'&&p.sd&&(p.sd.move||p.sd.step||p.sd.moon))&&!(p.st==='cast'&&p.sd&&p.sd.move&&p.t<p.sd.move.dur)){const m=m0*(HEAVYK[CH.w]?.75:1),k=1-Math.exp(-7*dt);p.vx=lerp(p.vx,wx*S.spd*m,k);p.vy=lerp(p.vy,wy*S.spd*m,k);}
  if(p.st!=='idle'&&p.st!=='run'){const v=Math.hypot(p.vx,p.vy);p.mvL=mv&&v>.8?Math.min(1,v/(S.spd*.5)):0;if(p.mvL)p.runP+=dt*v*2.7;}else p.mvL=0;}
 HSRC='skill';
 if(p.st!=='skill'){const hw=moveEnt(p,dt);if(hw&&p.st==='lunge'&&p.t<p.rs.dur&&!p.lwall){p.lwall=1;wallHit(p.x+Math.cos(p.dashA)*.35,p.y+Math.sin(p.dashA)*.35,16,true);}}
 for(const k in p.bf){const b=p.bf[k];if(b.t>0&&Math.random()<dt*9)addP({kind:'tw',x:p.x+rnd(-.35,.35),y:p.y+rnd(-.2,.2),z:rnd(4,34),vx:0,vy:0,vz:rnd(30,60),g:0,dur:.4,s:2.2,c:b.c||'255,214,90'});}
 updScarf(dt);
 p.pose=knightPose(p);
}
// 꾹 누르기 시작/발동
const holdCh=h=>(h.ch||0)*(1-(IA.chgFast||0));
function startHold(h,inpA){const p=P;p.buf=0;if(h.kind==='auto'){p.st='auto';p.t=0;p.aT=0;itemHold();return;}
 p.st='charge';p.t=0;p.full=0;p.plant=0;p.hst=0;p.hit.clear();if(h.kind==='iai'||h.kind==='whirl')p.face=inpA!=null?inpA:p.face;sfx(h.kind==='whirl'?'scrape':'tink');}
function releaseHold(h,g,inpA){SHOT_SRC='hold';try{releaseHold0(h,g,inpA);}finally{SHOT_SRC='skill';}itemHold();}
function releaseHold0(h,g,inpA){const p=P;p.t=0;
 if(h.kind==='iai'){const t=nearestEnemy(4.2,inpA,inpA!=null?.9:PI_);const a=t?Math.atan2(t.y-p.y,t.x-p.x):(inpA!=null?inpA:p.face);
  p.st='lunge';p.face=a;p.dashA=a;p.dHit=new Set();p.lwall=0;p.carry=[];p.rEnd=0;p.lx0=p.x;p.ly0=p.y;const sg=h.st?g:1,fu=g>=1;p.rs={spd:lerp(21,30,sg),dur:lerp(.11,.17,sg),end:.42,mul:h.st?lerp(h.m0||2,h.m1||4.4,g):3.3,w:.85+.25*sg,kb:7,iai:1,tier:'skill',db:h.db,dbv:(h.dbv||1)*(fu?2:1),full:fu};sfx('dash');sfx('swing3');G.hs=Math.max(G.hs,.05);if(fu&&h.st){U.ca=Math.max(U.ca||0,.12);kAround(12);}return;}
 if(h.kind==='whirl'){p.st='whirl';p.wT=0;p.wI=0;sfx('swing3');G.shake=Math.max(G.shake,5);dustRing(p.x,p.y,10,1.4);return;}
 if(h.kind==='grab'){const e=nearestEnemy(h.rng,p.face,.9)||nearestEnemy(h.rng,null,0);p.st='yank';p.gE=e;p.gDone=0;if(e){p.face=Math.atan2(e.y-p.y,e.x-p.x);p.gx0=e.x;p.gy0=e.y;killTG(e);
   FX.push({k:'slash',own:p,x:p.x,y:p.y,z:18,face:p.face,h0:-.04,h1:.04,e0:0,e1:0,R:Math.hypot(e.x-p.x,e.y-p.y),t:0,act:.08,dur:.08,col:'198,176,242'});if(CH.w==='silk')silkRibbon(p.x,p.y,e.x,e.y,.42);else kParts(e.x,e.y,20,8,null,null,1);}sfx('swing3');return;}
 if(h.kind==='smash'){p.st='burst';p.bI=0;p.bx=p.x;p.by=p.y;p.sd={pts:[[1.15,lerp(1.5,2.6,g),.13]],mul:lerp(2,4.8,g),dur:.5,launch:220,stun:.7,hs:'hold',db:h.db,slam:1};sfx('swing3');G.shake=Math.max(G.shake,3);{const fx=p.x+Math.cos(p.face)*1.15,fy=p.y+Math.sin(p.face)*1.15,K=KF();for(let i=1;i<=(g>=1?3:2);i++)FX.push({k:'delay',t:0,dur:.13+i*.1,f:()=>{uDRing(fx,fy,1.2+i*.7,K.b,.4,3);uSand(fx,fy,6,'168,72,42');G.shake=Math.max(G.shake,4);}});if(g>=1)U.ca=Math.max(U.ca||0,.12);}return;}
 p.st='hrec';p.hrd=.26;
 if(h.kind==='javelin'){const fu=g>=1;fireShot({look:'jav',spd:fu?18:15,life:1.6,pierce:fu?99:3,kb:4,r:fu?.42:.3,tier:'heavy',ret:.34,db:h.db,dbv:fu?1.5:1,drag:fu?1:0},S.atk*lerp(1.7,2.8,g));if(fu){U.ca=Math.max(U.ca||0,.1);kAround(10);}return;}
 if(h.kind==='aim'){fireShot({look:'bigbolt',spd:22,life:.55,pierce:99,kb:3+5*g,r:.22,tier:g>=1?'skill':'heavy',db:h.db,fb:g>=1?1:0},S.atk*lerp(1.3,4.6,g));if(g>=1){U.ca=Math.max(U.ca||0,.1);kAround(10);}p.vx-=Math.cos(p.face)*3;p.vy-=Math.sin(p.face)*3;G.shake=Math.max(G.shake,2+4*g);return;}
 if(h.kind==='soul'){soulVolley(g);p.hrd=.3;return;}
 if(h.kind==='ki'){fireShot({look:'ki',spd:10,life:.42,pierce:99,r:lerp(.45,.95,g),kb:4+4*g,tier:g>=1?'skill':'heavy'},S.atk*lerp(1.3,4.2,g));kAround(8+Math.round(8*g));if(g>=1)U.ca=Math.max(U.ca||0,.12);G.shake=Math.max(G.shake,3+4*g);p.hrd=.32;return;}}
// 돌진 끝: 꿴 적 내던지기 · 끝 회전 타격 · 발도 빛줄기
function lungeEnd(rs){const p=P,dx=Math.cos(p.dashA),dy=Math.sin(p.dashA);
 if(p.carry&&p.carry.length){KDB=rs.db?{k:rs.db,v:rs.dbv}:null;for(const e of p.carry){if(e.dead)continue;const cr=rollC();hurtEnemy(e,S.atk*rs.endMul*(cr?1.8:1),dx,dy,rs.kb,140,.7,cr);hitSpark(e.x,e.y,e.z+18,cr,'skill',e);}feel('skill',false);sfx('slam');FX.push({k:'ring',x:p.x+dx*.7,y:p.y+dy*.7,R:1.2,t:0,dur:.3,c:KF().b});kImpact(p.x+dx*.7,p.y+dy*.7,1.2,false);p.carry=[];KDB=null;}
 if(IA.skRush&&!rs.iai)itemBoom(p.x+dx*.5,p.y+dy*.5,1.5,IA.skRush,'255,200,140');
 if(rs.endHit){sweepHit({R:rs.endHit.R,arc:PI_*1.01,mul:rs.endHit.mul,tier:'spin',kbS:6,stun:.5},1);}
 if(rs.iai){FX.push({k:'beam',x0:p.lx0,y0:p.ly0,x1:p.x,y1:p.y,t:0,dur:rs.full?.42:.32,c:KF().b,w:rs.full?1.7:1});if(rs.full){FX.push({k:'beam',x0:p.lx0,y0:p.ly0,x1:p.x,y1:p.y,t:-.05,dur:.3,c:KF().a,w:.8});uLight((p.lx0+p.x)/2,(p.ly0+p.y)/2,KF().b,2.4,.4,1);}sfx('crit');G.flash=Math.max(G.flash,.12);}}
function updScarf(dt){
 const p=P,dx=Math.cos(p.face),dy=Math.sin(p.face);
 let prev={x:p.x-dx*.1,y:p.y-dy*.1,z:p.z+27-(p.pose?p.pose.bob:0)};const L=.085;
 for(let i=0;i<p.scarf.length;i++){const s=p.scarf[i];s.z-=dt*42;s.x+=Math.sin(T*7+i)*.0025;s.y+=Math.cos(T*6+i)*.0025;
  let vx=s.x-prev.x,vy=s.y-prev.y,vz=(s.z-prev.z)/ZU;const l=Math.hypot(vx,vy,vz)||1e-4;
  s.x=prev.x+vx/l*L;s.y=prev.y+vy/l*L;s.z=Math.max(p.z+2,prev.z+vz/l*L*ZU);prev=s;}
}

// 기사 자세(모든 모션을 여기서 계산)
function knightPose0(p){
 const o={sqx:1,sqy:1,lean:0,bob:0,swH:1.25,swE:-.55,hF:.08,hS:.21,hZ:15,legA:0,legP:p.runP,rot:0,glow:0};
 const IH=1.25,IE=-.55;
 switch(p.st){
 case 'idle':{const b=Math.sin(T*2.3),s2=Math.sin(T*1.15+.6);o.bob=b*1.6;o.sqy=1+b*.04;o.sqx=1-b*.03;o.lean=s2*1.1;o.hZ=15+b*1.3;o.swE=IE+b*.06;o.swH=IH+s2*.05;o.hS=.21+s2*.012;break;}
 case 'run':o.legA=1;o.bob=Math.abs(Math.sin(p.runP))*2.8;o.lean=3.2;o.swH=1.55+Math.sin(p.runP)*.18;o.swE=-.15;o.hS=.22;o.hF=-.04;o.sqy=1-Math.abs(Math.sin(p.runP))*.03;break;
 case 'atk':{const c=p.cur,t=p.t,sg=v=>v>0?1:-1;
  if(c.shot){const k=t<c.wind?eOut(t/c.wind):1,r=t>c.wind?clamp((t-c.wind)/(c.act+c.rec),0,1):0;o.swH=0;o.swE=lerp(-.3,.04,k);o.hF=lerp(.12,.3,k);o.hS=.12;o.hZ=lerp(15,20,k);o.lean=t>c.wind?-3*(1-r):0;o.sqx=1+.05*k;break;}
  if(t<c.wind){const k=eOut(t/c.wind);o.sqx=1+.12*k;o.sqy=1-.09*k;o.lean=-2.5*k;
   if(c.over){o.swH=0;o.swE=lerp(IE,c.e0,k);o.hF=lerp(.08,-.06,k);o.hS=.04;o.hZ=lerp(15,32,k);o.sqy=1+.06*k;o.sqx=1-.04*k;}
   else{o.swH=lerp(IH,c.h0,k);o.swE=lerp(IE,c.e0,k);o.hS=lerp(.21,sg(c.h0)*.24,k);o.hF=lerp(.08,-.06,k);o.hZ=17;}}
  else if(t<c.wind+c.act){const k=eOut((t-c.wind)/c.act);o.sqx=1.12-.2*k;o.sqy=.91+.15*k;o.lean=-2.5+9.5*k;o.glow=1;
   if(c.over){o.swH=0;o.swE=lerp(c.e0,c.e1,k);o.hF=lerp(-.06,.32,k);o.hS=.04;o.hZ=lerp(32,10,k);o.sqy=lerp(1.06,.86,k);o.sqx=lerp(.96,1.16,k);}
   else{o.swH=lerp(c.h0,c.h1,k);o.swE=lerp(c.e0,c.e1,k);o.hS=lerp(sg(c.h0)*.24,sg(c.h1)*.24,k);o.hF=c.multi?-.06+.4*Math.abs(Math.sin(k*Math.PI*(c.multi.length+1)*.5)):-.06+.3*Math.sin(k*Math.PI*.5);o.hZ=17;}}
  else{const k=(t-c.wind-c.act)/c.rec,r=eIO(clamp((k-.4)/.6,0,1));o.lean=7*(1-k);
   if(c.over){o.sqy=lerp(.86,1,eOut(k));o.sqx=lerp(1.16,1,eOut(k));}
   const sh=c.over?0:c.h1,se=c.e1;o.swH=lerp(sh,IH,r);o.swE=lerp(se,IE,r);o.hS=lerp(c.over?.04:sg(c.h1)*.24,.21,r);o.hF=lerp(c.over?.32:.24,.08,r);o.hZ=lerp(c.over?10:17,15,r);}
  break;}
 case 'dash':{const dk=p.dk||'dash';
   if(dk==='vault'){if(p.t<.08){o.swH=0;o.swE=-1.38;o.hF=.28;o.hS=.02;o.hZ=13;o.sqx=1.1;o.sqy=.9;o.lean=3;}else{o.swH=0;o.swE=-1.05;o.hF=-.05;o.hS=.04;o.hZ=22;o.sqx=.92;o.sqy=1.08;o.lean=5;}}
   else if(dk==='roll'||dk==='blink'){const q=Math.sin(p.t*40);o.swH=0;o.swE=-.2;o.hF=.3;o.hS=.08;o.hZ=7;o.lean=7+q*2;o.sqy=.8;o.sqx=1.14;o.bob=-3;}
   else if(dk==='whipfly'){if(p.t<.1){o.swH=0;o.swE=-.6;o.hF=.32;o.hS=.04;o.hZ=10;o.lean=6;o.sqy=.88;o.sqx=1.1;}else{o.swH=1.7;o.swE=.35;o.hF=-.05;o.hS=.2;o.hZ=28;o.lean=4;o.sqx=.92;o.sqy=1.08;o.glow=1;}}
   else if(dk==='step'){o.sqx=1.1;o.sqy=.9;o.lean=8;o.swH=0;o.swE=.05;o.hF=.3;o.hS=.1;o.hZ=16;o.glow=1;}
   else{o.sqx=1.18;o.sqy=.84;o.lean=9;o.swH=Math.PI*.82;o.swE=.12;o.hS=.16;o.hF=-.12;o.hZ=16;o.bob=-1;}break;}
 case 'gguard':o.swH=0;o.swE=-1.38;o.hF=.3;o.hS=.02;o.hZ=13;o.lean=2+(p.gT>0?-2:0);o.sqy=.95;o.sqx=1.05;o.glow=p.gT>0?1:0;break;
 case 'skill':{const t=p.t;
  if(t<SK.c){const k=eOut(t/SK.c);o.sqx=1+.26*k;o.sqy=1-.26*k;o.swH=0;o.swE=lerp(IE,2.3,k);o.hZ=lerp(15,27,k);o.hF=lerp(.08,-.08,k);o.hS=.04;o.lean=-2*k;}
  else if(t<SK.c+SK.a){const k=(t-SK.c)/SK.a;o.swH=0;o.hS=.04;o.lean=3;
   o.sqx=k<.3?lerp(.82,1,k/.3):1;o.sqy=k<.3?lerp(1.22,1,k/.3):1;
   if(k<.68){o.swE=lerp(2.3,2.75,k/.68);o.hZ=32;o.hF=-.08;}else{const q=eIn((k-.68)/.32);o.swE=lerp(2.75,-.75,q);o.hZ=lerp(32,9,q);o.hF=lerp(-.08,.36,q);o.glow=1;}}
  else{const k=(t-SK.c-SK.a)/SK.r;o.sqx=lerp(1.3,1,eOut(k));o.sqy=lerp(.7,1,eOut(k));o.swH=0;o.hS=.04;const r=eIO(clamp((k-.5)/.5,0,1));o.swE=lerp(-.75,IE,r);o.hZ=lerp(8,15,r);o.hF=lerp(.36,.08,r);o.lean=lerp(5,0,k);}
  break;}
 case 'spin':{const s=p.sd||SKD.spin;if(s.rot){o.swH=1.55;o.swE=-.05;o.hS=.24;o.hF=.12;o.hZ=16;o.glow=1;o.lean=2;}
   else{const n=s.hits.length,ph=Math.sin(clamp(p.t/s.dur,0,1)*n*PI_);o.swH=ph*1.3;o.swE=.05;o.hS=.16+.08*ph;o.hF=.18+.14*Math.abs(ph);o.hZ=17;o.glow=1;o.lean=3+3*Math.abs(ph);}break;}
 case 'lunge':o.sqx=1.14;o.sqy=.88;o.lean=10;o.swH=0;o.swE=.05;o.hF=.36;o.hS=.08;o.hZ=17;o.glow=1;break;
 case 'parry':{const k=eOut(clamp(p.t/.08,0,1));o.swH=lerp(1.25,1.5,k);o.swE=lerp(-.55,.42,k);o.hF=lerp(.08,.24,k);o.hS=lerp(.21,.1,k);o.hZ=lerp(15,25,k);o.lean=-1.5*k;o.sqx=1+.06*k;o.sqy=1-.05*k;o.glow=p.t<PARRY.perf?1:0;break;}
 case 'counter':{const k=eOut(clamp(p.t/.14,0,1));o.swH=lerp(1.8,-1.7,k);o.swE=.05;o.hS=lerp(.24,-.24,k);o.hF=.2;o.hZ=17;o.lean=lerp(-2,8,k);o.glow=1;o.sqx=1.1;o.sqy=.92;break;}
 case 'cast':{const s=p.sd,md=s.move?s.move.dur:0;if(s.move&&p.t<md){o.sqx=1.16;o.sqy=.84;o.lean=s.move.a==='back'?-7:9;o.swH=0;o.swE=-.2;o.hF=.1;o.hZ=15;o.bob=-1;break;}
   const k=eOut(clamp((p.t-md)/Math.max(.04,s.wind),0,1));if(s.look==='nade'||s.look==='jav'){o.swH=s.look==='jav'?0:1.6;o.swE=lerp(.6,-.1,k);o.hZ=lerp(30,16,k);o.hF=lerp(-.22,.34,k);o.lean=lerp(-3,6,k);break;}
   if(s.look==='wave'||s.look==='ki'){o.swH=lerp(1.6,-1.2,k);o.swE=.1;o.hF=.24;o.hS=.14;o.hZ=18;o.lean=lerp(-2,7,k);o.glow=1;break;}
   o.swH=0;o.swE=.04;o.hF=.3;o.hS=.12;o.hZ=20;o.lean=s.wind>.25&&k<1?-2:-1;o.glow=s.wind>.25&&k<1?1:0;break;}
 case 'burst':{const s=p.sd,k=clamp(p.t/s.dur,0,1);if(s.bind){o.swH=k*TAU*2;o.swE=.3;o.hZ=24;o.hF=.05;o.hS=.12;o.glow=1;o.lean=1;}else if(s.hop){o.swH=0;o.swE=1.3;o.hF=.2;o.hS=.18;o.hZ=lerp(18,36,eOut(Math.min(1,k*3)));o.lean=4;o.sqy=1.08;o.glow=1;}
   else{const q=eOut(clamp(p.t/.12,0,1));o.swH=0;o.swE=lerp(2.3,-.6,q);o.hF=lerp(-.06,.3,q);o.hS=.04;o.hZ=lerp(30,10,q);o.lean=lerp(-2,7,q);o.glow=1;}break;}
 case 'charge':{const h=WEP[CH.w].hold,k=eOut(clamp(p.t/.12,0,1)),full=p.t>=holdCh(h),sh=full?Math.sin(T*50)*.7:0;o.glow=full?1:0;
   if(h.kind==='whirl'){o.swH=0;o.swE=lerp(IE,-1.38,k);o.hF=lerp(.08,.28,k);o.hS=.02;o.hZ=lerp(15,13,k);o.lean=2+sh;o.sqy=1-.05*k;o.sqx=1+.05*k;}
   else if(h.kind==='iai'){o.swH=lerp(IH,2.55,k);o.swE=lerp(IE,-.3,k);o.hF=-.1;o.hS=lerp(.21,-.2,k);o.hZ=lerp(15,12,k);o.lean=4*k+sh;o.sqy=1-.06*k;o.sqx=1+.05*k;}
   else if(h.kind==='javelin'){o.swH=0;o.swE=lerp(.2,.55,k);o.hZ=lerp(18,31,k);o.hF=lerp(.1,-.24,k);o.hS=.1;o.lean=-3*k+sh;}
   else if(h.kind==='grab'){o.swH=T*18;o.swE=.55;o.hZ=lerp(18,32,k);o.hF=0;o.hS=.1;o.glow=1;o.lean=sh;}
   else if(h.kind==='smash'){o.swH=0;o.swE=lerp(IE,2.45,k);o.hZ=lerp(15,29,k);o.hF=lerp(.08,-.06,k);o.hS=.04;o.lean=-2*k+sh;o.sqy=1+.04*k;}
   else if(h.kind==='ki'||h.kind==='soul'){o.swH=0;o.swE=.2;o.hF=.04;o.hS=.04;o.hZ=lerp(16,11,k);o.sqy=1-.06*k;o.sqx=1+.06*k;o.glow=1;o.lean=sh;}
   else{o.swH=0;o.swE=.04;o.hF=.3;o.hS=.12;o.hZ=20;o.lean=-1.5+sh;}break;}
 case 'auto':o.swH=0;o.swE=.04;o.hF=.3;o.hS=.12;o.hZ=20;o.lean=-1+Math.sin(T*70)*.9;o.sqx=1.03;break;
 case 'whirl':o.swH=1.55;o.swE=-.05;o.hS=.24;o.hF=.12;o.hZ=16;o.glow=1;o.lean=2;o.sqx=1.06;o.sqy=.95;break;
 case 'hrec':o.swH=0;o.swE=.04;o.hF=.24;o.hS=.12;o.hZ=18;o.lean=-2*(1-clamp(p.t/(p.hrd||.2),0,1));break;
 case 'yank':{if(p.t<.2){o.swH=0;o.swE=.1;o.hF=.34;o.hS=.08;o.hZ=20;o.glow=1;o.lean=-3;}else{const q=eOut(clamp((p.t-.2)/.1,0,1));o.swH=0;o.swE=lerp(2.3,-.6,q);o.hF=lerp(-.06,.3,q);o.hS=.04;o.hZ=lerp(30,10,q);o.lean=lerp(-2,7,q);o.glow=1;}break;}
 case 'grab':{const t=p.t;if(t<.1){o.swH=0;o.swE=.05;o.hF=.36;o.hS=.08;o.hZ=18;o.lean=6;}else if(t<.42){const k=eIO((t-.1)/.32);o.swH=0;o.swE=.6;o.hF=lerp(.3,-.1,k);o.hS=.06;o.hZ=lerp(20,40,k);o.lean=lerp(4,-6,k);o.sqy=1+.06*k;}else{const k=eOut(clamp((t-.42)/.1,0,1));o.swH=0;o.swE=.1;o.hF=.3;o.hS=.06;o.hZ=lerp(38,10,k);o.lean=lerp(-6,8,k);o.sqy=lerp(1.06,.88,k);o.sqx=lerp(1,1.12,k);o.glow=1;}break;}
 case 'act':{const k=eOut(clamp(p.t/.12,0,1)),a=p.actP;
   if(a==='raise'){o.swH=0;o.swE=lerp(IE,1.45,k);o.hF=.06;o.hS=.04;o.hZ=lerp(15,33,k);o.glow=1;o.sqy=1+.05*k;}
   else if(a==='cry'){o.swH=lerp(IH,1.7,k);o.swE=lerp(IE,.35,k);o.hZ=lerp(15,24,k);o.hF=-.02;o.lean=-3*k;o.sqx=1+.12*k;o.sqy=1-.08*k;o.glow=1;}
   else if(a==='low'){o.swH=0;o.swE=-.2;o.hF=.32;o.hS=.08;o.hZ=lerp(15,7,k);o.lean=6*k;o.sqy=1-.14*k;o.sqx=1+.08*k;}
   else{o.swH=0;o.swE=lerp(.04,.75,k);o.hF=.26;o.hS=.12;o.hZ=lerp(20,27,k);o.lean=-2*k;o.glow=1;}break;}
 case 'hurt':{const k=1-p.t/.22;o.lean=-6*k;o.sqx=1-.1*k;o.sqy=1+.1*k;o.swE=-.2;o.swH=1.6;break;}
 case 'dead':{const k=eOut(clamp(p.t/.45,0,1));o.rot=k*1.45;o.sqy=1-.1*k;o.swH=2.2;o.swE=-.1;o.hZ=lerp(15,6,k);break;}
 }
 return o;
}

// ===== 캐릭터별 자세(17차): 공통 자세(knightPose0)를 계산한 뒤 캐릭터마다 덮어씀. 판정·밸런스는 그대로, 그림만 =====
// 추가 자세 값: two = 반대 손이 무기 자루 위 비율에서 잡음(양손) · oh = 반대 손 [앞, 옆, 높이] · stW 발 벌림 · stF 앞발 내딛기 · tw 몸통 비틀기 · jz 몸 띄우기 · kick 발차기 {s,f,z}
function aPh(p){const c=p.cur,t=p.t;if(t<c.wind)return[0,eOut(t/c.wind)];if(t<c.wind+c.act)return[1,eOut((t-c.wind)/c.act)];return[2,clamp((t-c.wind-c.act)/c.rec,0,1)];}
const sgn=v=>v>0?1:-1;
const CPOSE={
 // 검사: 검을 앞으로 겨눈 자세 · 베기마다 몸 비틀며 내딛기 · 3타는 살짝 떠올라 내려찍기
 sword(p,o){const b=Math.sin(T*2.3),s2=Math.sin(T*1.15+.6);switch(p.st){
  case 'idle':Object.assign(o,{bob:b*1.2,lean:1.2+s2*.4,swH:.3+s2*.04,swE:.42+b*.04,hF:.19,hS:.08,hZ:15.5+b,stW:.22,stF:.12,oh:[.17,-.02,15+b*.8],tw:-.22});break; // 27차: 발 넓게 벌리고 양손으로 칼을 앞에 쥠
  case 'run':Object.assign(o,{swH:.85+Math.sin(p.runP)*.08,swE:-.78,hF:.03,hS:.21,hZ:12.5,lean:4.4,oh:[Math.sin(p.runP)*.15,-.2,15]});break; // 칼 끝을 아래로 내려 들고 뜀
  case 'atk':{const[ph,k]=aPh(p),c=p.cur;if(c.over){o.jz=ph===0?7*k:ph===1?7*(1-k):0;o.stF=ph===0?.05:ph===1?lerp(.05,.22,k):lerp(.22,.1,k);o.oh=[.05,-.17,ph===0?lerp(16,24,k):lerp(24,13,ph===1?k:1)];o.stW=.12;}
   else{const s=sgn(c.h0);o.tw=ph===0?s*.45*k:ph===1?lerp(s*.45,-s*.55,k):lerp(-s*.55,0,k);o.stF=ph===0?.1:ph===1?lerp(.1,.22,k):lerp(.22,.1,k);o.stW=.12;o.oh=[ph===1?lerp(.12,-.14,k):ph===2?lerp(-.14,.04,k):.12,-.22,17];}break;}
  case 'charge':Object.assign(o,{stF:.2,stW:.13,tw:.55,oh:[.0,.06,13]});break;
  case 'lunge':if(p.rs&&p.rs.iai){const k=clamp(p.t/(p.rs.dur+.1),0,1);Object.assign(o,{swH:lerp(1.9,-1.75,eOut(k)),swE:.08,hF:.3,hS:lerp(.2,-.12,k),hZ:16,stF:.24,stW:.13,tw:lerp(.4,-.55,k),oh:[-.16,-.2,17],lean:11});}break;
  case 'spin':{const s=p.sd,k=clamp(p.t/s.dur,0,1),f=k<.42,q=eOut(f?k/.42:(k-.42)/.58),d=f?1:-1;Object.assign(o,{swH:lerp(1.5*d,-1.35*d,q),swE:lerp(.95,-.6,q),hF:.2,hS:lerp(.22*d,-.18*d,q),hZ:lerp(25,13,q),tw:lerp(.4*d,-.5*d,q),stF:.2,stW:.12,lean:7,glow:1,oh:[-.1,-.2,17]});break;}
  case 'parry':Object.assign(o,{stF:-.05,stW:.13,tw:.22,oh:[.1,-.1,21]});break;
  case 'counter':Object.assign(o,{stF:.2,stW:.12,tw:lerp(.4,-.5,clamp(p.t/.14,0,1)),oh:[-.12,-.2,17]});break;
  case 'act':Object.assign(o,{oh:[.0,-.2,14],stW:.11,jz:p.actP==='raise'?2*eOut(clamp(p.t/.12,0,1)):0});break;
  case 'dash':Object.assign(o,{stF:.2,stW:.11,oh:[-.2,-.22,18]});break;}},
 // 창술사: 창을 낮게 비스듬히 양손으로 · 찌를 때 옆으로 선 채 깊게 내딛기 · 연환은 빠르게 연속
 spear(p,o){const b=Math.sin(T*2.3);switch(p.st){
  case 'idle':Object.assign(o,{bob:b*1.2,swH:.14,swE:-.17+b*.03,hF:-.03,hS:.12,hZ:14+b*.8,two:.36,stW:.13,stF:.15,lean:2.2,tw:-.38});break;
  case 'run':Object.assign(o,{swH:.45,swE:-.32,hF:.02,hS:.16,hZ:12.5,two:.3,lean:4.8});break; // 27차: 창끝을 아래로
  case 'atk':{const[ph,k]=aPh(p),c=p.cur;o.two=.36;o.tw=-.42;o.stW=.13;o.hZ=15;o.swE=.02;o.hS=.12;
   if(ph===0){o.hF=lerp(-.04,-.17,k);o.stF=.13;o.lean=-2.4*k;}
   else if(ph===1){const q=c.multi?Math.abs(Math.sin(k*PI_*(c.multi.length+1)*.5)):k;o.hF=lerp(-.17,.42,q);o.stF=lerp(.13,.26,k);o.lean=lerp(-2.4,9,q);}
   else{o.hF=lerp(.42,-.03,eIO(k));o.stF=lerp(.26,.15,k);o.lean=lerp(9,2.2,k);}break;}
  case 'charge':Object.assign(o,{stF:-.1,stW:.13,tw:.35,oh:[.26,-.1,25]});break;
  case 'hrec':{const k=clamp(p.t/(p.hrd||.2),0,1);Object.assign(o,{swH:.1,swE:-.15,hF:.34,hS:.1,hZ:19,oh:[-.08,-.21,15],stF:.18,stW:.12,lean:7*(1-k),tw:-.3});break;}
  case 'spin':{const s=p.sd;if(s.rot){Object.assign(o,{two:.3,stW:.15,jz:2});}else{const k=clamp(p.t/s.dur,0,1),q=Math.abs(Math.sin(k*PI_*s.hits.length));Object.assign(o,{two:.36,swH:Math.sin(k*61)*.14,swE:.03,hF:lerp(-.12,.44,q),hS:.12,hZ:15+Math.sin(k*37)*2,stF:.24,stW:.13,tw:-.45,lean:3+6*q,glow:1});}break;}
  case 'lunge':Object.assign(o,{two:.36,swH:.04,swE:.02,hF:.4,hS:.12,hZ:16,stF:.26,stW:.12,tw:-.42,lean:12});break;
  case 'dash':if(p.dk==='vault')Object.assign(o,{oh:[.1,.0,o.hZ-2],kick:p.t>=.08?{s:1,f:.14,z:6}:null});break;}},
 // 석궁수: 석궁을 반쯤 겨눈 자세 · 쏠 때마다 반동, 세 번째는 뒤로 반 발
 xbow(p,o){const b=Math.sin(T*2.3);switch(p.st){
  case 'idle':Object.assign(o,{bob:b*1.2,swH:.25,swE:-.72+b*.03,hF:.1,hS:.1,hZ:13+b*.8,two:.55,stW:.15,stF:.04,lean:.4,tw:-.08});break; // 27차: 무기를 아래로 내리고 다리 살짝 벌림
  case 'run':Object.assign(o,{swH:-1.25,swE:.3,hF:.1,hS:.03,hZ:19.5,two:.5,lean:4.2});break; // 가슴팍에 안고 뜀
  case 'atk':{const[ph,k]=aPh(p),hv=WEP[CH.w].combo.indexOf(p.cur)===2;Object.assign(o,{two:.62,swH:.04,swE:.02,hS:.06,hZ:ph===0?lerp(19,21.5,k):21.5,hF:ph===1?.07:ph===2?lerp(.07,.14,k):.14,lean:ph===1?(hv?-5:-3.2):ph===2?(hv?-5:-3.2)*(1-k):0,stF:hv&&ph>0?-.06:.08,stW:.1,tw:-.1});break;}
  case 'charge':Object.assign(o,{two:.62,swH:.02,swE:.03,hF:.12,hS:.06,hZ:21.5,stF:.12,stW:.12,lean:-1.2+(p.t>=holdCh(WEP[CH.w].hold)?Math.sin(T*50)*.6:0),tw:-.15});break;
  case 'hrec':{const k=clamp(p.t/(p.hrd||.2),0,1);Object.assign(o,{two:.62,swH:.04,swE:.16*(1-k),hF:.08,hS:.06,hZ:21.5,lean:-4*(1-k),stF:-.04,stW:.11});break;}
  case 'cast':Object.assign(o,{two:.62,hZ:21,swH:.03});if(p.sd&&p.sd.id==='scatter')o.stF=-.06;break;
  case 'act':if(p.actP==='low')Object.assign(o,{oh:[.3,-.06,4],stF:.16,stW:.13});else Object.assign(o,{two:.62,hZ:23,hF:.1,stF:.1});break;}},
 // 총잡이: 장총을 어깨에 걸치고 한 손은 허리 · 쏠 땐 어깨에 대고 반동 · 저격은 무릎 굽혀 조준 · 수류탄은 반대 손으로
 gun(p,o){const b=Math.sin(T*2.3),s2=Math.sin(T*1.15);switch(p.st){
  case 'idle':Object.assign(o,{bob:b*1.1,swH:2.85,swE:.9+b*.03,hF:.0,hS:.15,hZ:22+b*.7,oh:[-.02,-.21,11.5],stW:.11,stF:-.03,lean:-.3+s2*.4,tw:.12});break;
  case 'run':Object.assign(o,{swH:-1.3,swE:.38,hF:.1,hS:.03,hZ:19,two:.5,lean:4.2});break; // 27차: 장총을 가슴에 안고 뜀
  case 'atk':{const[ph,k]=aPh(p),hv=WEP.gun.combo.indexOf(p.cur)===2,r=ph===1?1:ph===2?1-k:0;Object.assign(o,{two:.48,swH:.02,swE:.04+r*(hv?.32:.12),hF:.2-r*.08,hS:.08,hZ:21,lean:-r*(hv?5:2.6),stF:hv?-.06*r+.04:.06,stW:.11,tw:-.15});break;}
  case 'auto':Object.assign(o,{two:.48,swH:Math.sin(T*55)*.05,swE:.06,hF:.18,hS:.08,hZ:20.5,stF:.05,stW:.12,tw:-.15});break;
  case 'cast':{const s=p.sd||{};if(s.id==='snipe')Object.assign(o,{two:.48,swH:0,swE:.03,hF:.2,hS:.07,hZ:17,sqy:.86,sqx:1.06,stF:.18,stW:.12,lean:1});
   else if(s.id==='nade'){const k=eOut(clamp(p.t/Math.max(.04,s.wind||.12),0,1));Object.assign(o,{swH:1.4,swE:-.6,hF:.04,hS:.2,hZ:14,oh:[lerp(-.12,.3,k),-.18,lerp(30,20,k)],stF:.12,tw:lerp(-.4,.4,k)});}
   else Object.assign(o,{two:.48,hZ:20});break;}
  case 'act':Object.assign(o,{swH:.3,swE:1.15,hF:.12,hS:.12,hZ:25,two:.35,lean:-1});break;
  case 'dash':if(p.dk==='blink')Object.assign(o,{two:.48});break;}},
 // 채찍술사: 채찍을 늘어뜨리고 한 손은 허리 · 팔을 높이 들었다 내려쳐 끝을 튕김
 whip(p,o){const b=Math.sin(T*2.3),s2=Math.sin(T*1.15+1);switch(p.st){
  case 'idle':Object.assign(o,{bob:b*.6,swH:.5,swE:-1.25,hF:.13,hS:.1,hZ:14.5+b*.4,oh:[.15,-.06,13.5+b*.4],stW:.07,stF:0,lean:-.6,tw:0,sqy:1.02});break; // 27차: 두 손으로 채찍 끝을 잡고 꼿꼿이
  case 'run':Object.assign(o,{swH:1.6,swE:-.9,hF:-.06+Math.sin(p.runP)*.1,hS:.22,hZ:13,oh:[-Math.sin(p.runP)*.13,-.2,15],lean:4});break;
  case 'atk':{const[ph,k]=aPh(p),c=p.cur;o.oh=[-.03,-.23,12];o.stF=ph===1?lerp(.06,.16,k):.08;o.stW=.11;
   if(!c.over){const s=sgn(c.h0);if(ph===0){o.hZ=lerp(14,29,k);o.hF=lerp(.06,-.12,k);o.tw=s*.35*k;}else if(ph===1){o.hZ=lerp(29,17,k);o.hF=lerp(-.12,.28,k);o.tw=lerp(s*.35,-s*.35,k);}else{o.hZ=lerp(17,13,k);o.hF=lerp(.28,.06,k);o.tw=-s*.35*(1-k);}}else o.jz=ph===0?3*k:ph===1?3*(1-k):0;break;}
  case 'charge':o.oh=[-.03,-.23,12];o.stW=.12;break;
  case 'spin':{const s=p.sd,k=clamp(p.t/s.dur,0,1);o.oh=[-.03,-.23,12];o.stW=.11;if(s.id==='pull'){if(k<.4){Object.assign(o,{hF:.3,hZ:20,swH:0,swE:.05,stF:.15,lean:5,glow:1});}else{const q=eOut((k-.4)/.6);Object.assign(o,{hF:lerp(.3,-.12,q),hZ:lerp(20,17,q),swH:0,swE:.15,stF:lerp(.15,-.1,q),lean:lerp(5,-5,q),glow:1});}}
   else{const n=s.hits.length,q=Math.sin(k*n*PI_);Object.assign(o,{hZ:21+8*q,hF:.08+.16*Math.abs(q),tw:.3*q,stF:.12});}break;}
  case 'burst':o.oh=[-.03,-.23,12];o.stW=.12;break;
  case 'yank':case 'hrec':o.oh=[-.03,-.23,12];break;}},
 // 대검사: 대검을 어깨에 메고 넓게 선 자세 · 양손으로 몸을 크게 비틀어 베기 · 꾹 = 땅에 박고 양손 충전
 gsword(p,o){const b=Math.sin(T*2.1);switch(p.st){
  case 'idle':Object.assign(o,{bob:b*1.4,sqy:1+b*.045,swH:2.7,swE:.88+b*.04,hF:.02,hS:.17,hZ:23.5+b*.8,oh:[.03,-.23,13],stW:.15,stF:.04,lean:-.6});break;
  case 'run':Object.assign(o,{swH:2.95,swE:.62,hF:-.02,hS:.15,hZ:24,lean:5.2,oh:[Math.sin(p.runP)*.14,-.2,15]});o.bob*=1.25;break; // 27차: 어깨 뒤로 넘겨 메고 뜀
  case 'atk':{const[ph,k]=aPh(p),c=p.cur,s=sgn(c.h0);o.two=.13;o.stW=.15;o.tw=ph===0?s*.62*k:ph===1?lerp(s*.62,-s*.72,k):lerp(-s*.72,0,eIO(k));o.stF=ph===0?.03:ph===1?lerp(.03,.2,k):lerp(.2,.06,k);if(ph===1)o.sqy*=.95;break;}
  case 'charge':Object.assign(o,{two:.12,stW:.15,stF:.06});break;
  case 'whirl':Object.assign(o,{two:.12,stW:.15,jz:1.5+Math.sin(T*30)*.8});break;
  case 'hrec':Object.assign(o,{two:.13,stW:.14});break;
  case 'skill':Object.assign(o,{two:.12,stW:.14});break;
  case 'lunge':Object.assign(o,{two:.13,swH:.35,swE:-.15,hF:.22,hS:.14,hZ:16,stF:.24,stW:.13,lean:13,tw:-.2});break;
  case 'cast':{const k=eOut(clamp(p.t/Math.max(.04,(p.sd&&p.sd.wind)||.2),0,1));Object.assign(o,{two:.13,stW:.15,stF:lerp(.04,.2,k),tw:lerp(.65,-.7,k)});break;}
  case 'act':if(p.actP==='cry')Object.assign(o,{oh:[.06,-.34,25],stW:.16,jz:2*eOut(clamp(p.t/.12,0,1)),lean:-3});break;
  case 'gguard':Object.assign(o,{two:.12,stW:.15,stF:.08});break;}},
 // 격투가: 가드 올리고 통통 뛰는 자세 · 잽(왼손)·잽(오른손)·훅·어퍼(점프) · 기공파는 허리에 모았다 두 손으로
 knuck(p,o){const q=Math.abs(Math.sin(T*6.2));switch(p.st){
  case 'idle':Object.assign(o,{bob:0,jz:q*2,sqy:1-(1-q)*.05,sqx:1+(1-q)*.04,swH:.1,swE:.25,hF:.17,hS:.1,hZ:24,oh:[.23,-.07,25.5],stW:.12,stF:.1,lean:1.5,tw:-.2});break;
  case 'run':{const r=Math.sin(p.runP);Object.assign(o,{hF:.1+r*.12,hS:.12,hZ:21,oh:[.1-r*.12,-.12,21],swH:0,swE:.1,lean:5.5});break;}
  case 'atk':{const[ph,k]=aPh(p),ci=WEP.knuck.combo.indexOf(p.cur),ex=ph===0?0:ph===1?k:1-eIO(k);o.stW=.12;o.stF=.12+.06*ex;
   if(ci===0)Object.assign(o,{hF:.16,hS:.1,hZ:24,swH:.1,swE:.2,oh:[lerp(.22,.54,ex),-.06,lerp(25.5,23,ex)],tw:.38*ex,lean:1.5+3.5*ex});
   else if(ci===1)Object.assign(o,{oh:[.2,-.08,25],hF:lerp(.16,.52,ex),hS:lerp(.1,.03,ex),hZ:lerp(24,23,ex),swH:0,swE:.05,tw:-.38*ex,lean:1.5+3.5*ex});
   else if(ci===2)Object.assign(o,{oh:[.2,-.08,25],hZ:23,tw:ph===0?.45*k:ph===1?lerp(.45,-.65,k):-.65*(1-k),lean:3});
   else{const u=ph===0?0:ph===1?k:1;Object.assign(o,{oh:[.18,-.1,24],hF:lerp(.12,.24,u),hS:.06,hZ:ph===2?lerp(38,24,k):lerp(12,38,u),swE:lerp(.2,1.4,u),swH:0,jz:ph===1?7*Math.sin(k*PI_*.5):ph===2?7*(1-k):0,sqy:ph===0?1-.12*k:1.05,stF:.06,tw:ph===0?.3*k:-.2});}
   break;}
  case 'charge':Object.assign(o,{swH:-.4,swE:.1,hF:-.06,hS:.15,hZ:13,oh:[-.04,.1,13.5],sqy:.93,sqx:1.06,stW:.15,stF:.06,tw:.4,lean:-1});break;
  case 'hrec':{const k=clamp(p.t/(p.hrd||.2),0,1);Object.assign(o,{swH:0,swE:.1,hF:.36,hS:.06,hZ:19,oh:[.36,-.06,19.5],stF:.2,stW:.13,lean:6*(1-k),tw:-.1});break;}
  case 'spin':{const s=p.sd,k=clamp(p.t/s.dur,0,1),i=Math.floor(k*s.hits.length*2)%2,e=Math.abs(Math.sin(k*s.hits.length*2*PI_*.5));Object.assign(o,{swH:0,swE:.08,hF:i?.18:lerp(.18,.52,e),hS:.08,hZ:23,oh:[i?lerp(.2,.54,e):.2,-.07,24],stF:.18,stW:.12,tw:i?.35*e:-.35*e,lean:6,glow:1});break;}
  case 'burst':if(p.sd&&p.sd.hop){const k=clamp(p.t/p.sd.dur,0,1);Object.assign(o,{hF:.16,hS:.06,hZ:lerp(22,42,eOut(Math.min(1,k*3))),swE:1.45,oh:[.06,-.16,17],stW:.06,kick:{s:-1,f:.08,z:7},tw:-.25});}break;
  case 'grab':Object.assign(o,{oh:[o.hF,-o.hS,o.hZ],stW:.13});break;
  case 'dash':Object.assign(o,{kick:p.t>.05?{s:1,f:.3,z:9}:null,oh:[.2,-.08,23],hF:.1,hS:.1,hZ:22});break;}}
};

// 19차: 여자 무기 자세
Object.assign(CPOSE,{
 rapier(p,o){const b=Math.sin(T*2.3);switch(p.st){
  case 'idle':Object.assign(o,{bob:b*1.1,swH:.05,swE:.1+b*.03,hF:.24,hS:.14,hZ:20+b*.6,stW:.17,stF:.18,lean:1.2,tw:-.4,oh:[-.12,-.18,27+b*.5]});break;
  case 'run':Object.assign(o,{swH:.9,swE:-.8,hF:.04,hS:.2,hZ:13,lean:4.4,oh:[-.1,-.2,22]});break; // 27차: 칼끝을 아래로
  case 'atk':{const[ph,k]=aPh(p),c=p.cur,q=ph===0?0:ph===1?(c.multi?Math.abs(Math.sin(k*PI_*(c.multi.length+1)*.5)):k):1-eIO(k);Object.assign(o,{swH:0,swE:.06,hS:.1,hZ:19,hF:lerp(.06,.48,q),stF:lerp(.12,.3,q),stW:.11,tw:-.45,lean:lerp(-1,9,q),oh:[-.14,-.18,27],glow:ph===1?1:0});break;}
  case 'charge':Object.assign(o,{swH:0,swE:.05,hF:-.02,hS:.12,hZ:19,stF:.05,stW:.12,tw:-.5,oh:[-.14,-.18,27],lean:-2});break;
  case 'lunge':Object.assign(o,{swH:0,swE:.04,hF:.5,hS:.08,hZ:18,stF:.3,stW:.12,tw:-.5,lean:12,oh:[-.18,-.18,26],glow:1});break;
  case 'spin':{const s=p.sd;if(!s.rot){const k=clamp(p.t/s.dur,0,1),q=Math.abs(Math.sin(k*PI_*s.hits.length));Object.assign(o,{swH:Math.sin(k*53)*.12,swE:.05,hF:lerp(.08,.5,q),hS:.1,hZ:19+Math.sin(k*41)*2,stF:.26,stW:.12,tw:-.45,lean:3+6*q,glow:1,oh:[-.14,-.18,27]});}break;}
  case 'act':Object.assign(o,{oh:[-.1,-.2,26]});break;
  case 'dash':Object.assign(o,{stF:.2,stW:.11,oh:[-.16,-.2,25],swH:0,swE:.05,hF:.3});break;}},
 glaive(p,o){const b=Math.sin(T*2.3);switch(p.st){
  case 'idle':Object.assign(o,{bob:b*1.2,swH:.5,swE:.55+b*.03,hF:.06,hS:.14,hZ:16+b*.8,two:.3,stW:.13,stF:.1,lean:1.4,tw:-.25});break;
  case 'run':Object.assign(o,{swH:.55,swE:-.4,hF:.02,hS:.17,hZ:12.5,two:.28,lean:4.6});break; // 27차: 날을 아래로
  case 'atk':case 'charge':case 'whirl':case 'hrec':o.two=.24;o.stW=.14;if(p.st==='atk'&&!p.cur.over){const[ph,k]=aPh(p),s=sgn(p.cur.h0);o.tw=ph===0?s*.5*k:ph===1?lerp(s*.5,-s*.6,k):lerp(-s*.6,0,k);o.stF=ph===1?lerp(.06,.22,k):.1;}break;
  case 'spin':case 'cast':o.two=.24;o.stW=.14;break;
  case 'dash':if(p.dk==='vault')Object.assign(o,{oh:[.1,0,o.hZ-2],kick:p.t>=.08?{s:1,f:.14,z:6}:null});break;}},
 bow(p,o){CPOSE.xbow(p,o);if(o.two!=null){o.two=null;const pl=p.st==='charge'?.26:p.st==='atk'&&aPh(p)[0]===0?.22:.14;o.oh=[o.hF-pl,-.05,o.hZ+1];}},
 pistol(p,o){const b=Math.sin(T*2.3),aim=z=>Object.assign(o,{swH:-.12,swE:.04,hF:.3,hS:.16,hZ:z,oh:[.3,-.16,z]});switch(p.st){
  case 'idle':Object.assign(o,{bob:b*1.1,swH:0,swE:1.25+b*.04,hF:.08,hS:.2,hZ:24+b*.6,oh:[.08,-.2,24+b*.6],stW:.11,stF:.04,lean:.4,tw:.1});break;
  case 'run':Object.assign(o,{swH:.15,swE:-.9,hF:.04,hS:.19,hZ:15,oh:[.04,-.19,15],lean:4.6});break; // 27차: 허리춤에 총구를 내리고
  case 'atk':{const[ph,k]=aPh(p),ci=WEP.pistol.combo.indexOf(p.cur),r=ph===1?1:ph===2?1-k:0;aim(20);if(ci%2)o.oh[0]-=.06*r;else o.hF-=.06*r;o.swE+=r*.15;o.stF=.06;o.stW=.12;o.lean=-r*1.8;break;}
  case 'auto':if(p._kt){const nA=a=>Math.atan2(Math.sin(a),Math.cos(a)),r1=nA(p.kA-p.face),r2=nA(p.kB-p.face),pk=Math.max(0,p.kPs||0)/.22;Object.assign(o,{swH:r1,swE:.04,hF:Math.cos(r1)*.34,hS:.08+Math.sin(r1)*.2,hZ:21,oh:[Math.cos(r2)*.32,-.08+Math.sin(r2)*.24,21],ohA:r2,stW:.17,stF:.08,tw:clamp(r2*.18,-.35,.35),lean:1.6+pk*1.2,jz:pk>.8?(pk-.8)*10:0});break;}
   aim(20);o.hF+=Math.sin(T*70)*.03;o.oh[0]+=Math.cos(T*70)*.03;o.stW=.13;break;
  case 'cast':case 'hrec':aim(20);o.stW=.12;break;
  case 'act':aim(23);o.swE=.9;break;}},
 silk(p,o){CPOSE.whip(p,o);},
 hammer(p,o){const c=p.cur;if(p.st==='atk'&&c&&c.over){const[ph,k]=aPh(p);o.two=.16;o.stW=.15;o.stF=ph===1?lerp(.03,.18,k):.06;o.jz=ph===0?2*k:0;return;}
  if(p.st==='charge'){Object.assign(o,{two:.16,stW:.15,stF:-.02});return;}if(p.st==='burst'){o.two=.16;o.stW=.15;return;}CPOSE.gsword(p,o);},
 claw(p,o){const q=Math.abs(Math.sin(T*6.2));switch(p.st){
  case 'idle':Object.assign(o,{jz:q*1.5,swH:.5,swE:.5,hF:.14,hS:.16,hZ:24,oh:[.16,-.14,25],stW:.13,stF:.08,lean:3,tw:-.15,sqy:1-(1-q)*.04});break;
  case 'run':{const r=Math.sin(p.runP);Object.assign(o,{swH:-.3,swE:-.75,hF:-.05+r*.12,hS:.2,hZ:14,oh:[-.05-r*.12,-.2,14],lean:7});break;}
  case 'atk':{const[ph,k]=aPh(p),c=p.cur,ci=WEP.claw.combo.indexOf(c),ex=ph===0?0:ph===1?k:1-eIO(k);o.stW=.12;o.stF=.12+.08*ex;o.lean=2+5*ex;
   if(c.over){o.oh=[.12,-.14,lerp(26,14,ex)];o.jz=ph===0?5*k:ph===1?5*(1-k):0;}
   else if(ci%2){o.oh=[lerp(.05,.42,ex),lerp(-.3,.05,ex),lerp(27,18,ex)];o.swH=.4;o.swE=.4;o.hF=.12;o.hS=.16;o.hZ=24;o.tw=-.35*ex;}
   else{o.oh=[.14,-.16,25];o.tw=.35*ex;}break;}
  default:CPOSE.knuck(p,o);}}});
function knightPose(p){if(p.st==='skc'||p.st==='kata'){const st=p.st,t=p.t;p.st=st==='kata'?'auto':'charge';p._kt=st==='kata';if(st==='skc')p.t=Math.min(t,.5);try{return knightPose(p);}finally{p.st=st;p.t=t;p._kt=0;}}const o=knightPose0(p);if(p.st==='ult'){if(U.pose)U.pose(o);return o;}const f=CH&&CPOSE[CH.w];if(f&&p.st!=='dead'&&p.st!=='hurt')f(p,o);if(p.mvL&&p.st!=='dead'&&p.st!=='hurt'&&!o.legA){o.legA=p.mvL;o.bob=(o.bob||0)+Math.abs(Math.sin(p.runP))*1.6*p.mvL;}return o;} // 27차: 공격하며 이동할 때 다리도 움직임

// ================= 투사체 / 이펙트 =================
function addP(o){FX.push(Object.assign({k:'p',t:0,z:0,vx:0,vy:0,vz:0,g:GRAV,dur:.5,s:3,c:'#fff',kind:'dot'},o));}
function dust(x,y,n,spd){for(let i=0;i<n;i++){const a=rnd(0,TAU),s=rnd(.3,1)*spd;addP({kind:'dust',x:x+rnd(-.1,.1),y:y+rnd(-.1,.1),z:rnd(0,4),vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(20,60),g:60,dur:rnd(.35,.6),s:rnd(3,6)});}}
function dustRing(x,y,n,R){for(let i=0;i<n;i++){const a=i/n*TAU+rnd(-.2,.2);addP({kind:'dust',x:x+Math.cos(a)*R*.3,y:y+Math.sin(a)*R*.3,z:2,vx:Math.cos(a)*R*2.2,vy:Math.sin(a)*R*2.2,vz:rnd(20,70),g:40,dur:rnd(.4,.7),s:rnd(5,9),fr:4});}}
function debris(x,y,n){for(let i=0;i<n;i++){const a=rnd(0,TAU),s=rnd(.8,3.5);addP({kind:'rock',x,y,z:4,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(160,380),dur:rnd(.7,1.1),s:rnd(2.5,5),c:'#5a6080',bounce:1,rot:rnd(0,6)});}}
function sparks(x,y,z,n,col){for(let i=0;i<n;i++){const a=rnd(0,TAU),s=rnd(3,8);addP({kind:'spark',x,y,z,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(-60,220),g:500,dur:rnd(.16,.3),c:col||'255,240,200'});}}
// 타격감 단계(히트 플래시·히트스탑·화면 흔들림): light = 1·2타·돌·대시 / heavy = 3타·충격파 / spin·lunge·skill = 스킬. 치명타는 한 단계 더 세게
const FEEL={light:{hs:.045,sh:2.6,fl:.09,st:1,c:'206,234,255',sp:6},heavy:{hs:.085,sh:6,fl:.13,st:1.35,c:'255,226,160',sp:10},
 spin:{hs:.06,sh:5,fl:.13,st:1.3,c:'255,196,212',sp:9},lunge:{hs:.09,sh:7,fl:.15,st:1.5,c:'255,196,212',sp:12},skill:{hs:.12,sh:11,fl:.18,st:1.8,c:'255,196,212',sp:14,scr:.22}};
const HEAVYK={gsword:1,hammer:1};function hsOk(){return !!(G.bu||(CH&&HEAVYK[CH.w]));}
function feel(tier,crit){const f=FEEL[tier];G.hs=Math.max(G.hs,(f.hs+(crit?.025:0))*(U.on||SUMF?(U.on&&U.hsm||.3):1)); // 필살기·소환물은(U.hsm = 필살기별 배율) 타격 멈춤을 짧게(여러 번 맞아도 연출 길이가 늘지 않게)
 G.shake=Math.max(G.shake,f.sh+(crit?2.5:0));if(f.scr||crit)G.flash=Math.max(G.flash,f.scr||.08);}
function hitSpark(x,y,z,crit,tier,e){const f=FEEL[tier||'light'];if(e)e.flash=Math.max(e.flash,e.rh?.04:f.fl+(crit?.04:0));const en=e&&e!==P&&e.type,ge=GE&&en?GE:null,K=en&&CH?KF():null,c0=K?(crit?K.a:K.b):(crit?'255,214,110':f.c),an=K?kHit(x,y,z,crit,tier):rnd(0,TAU); // 25차: 키트 색·타격 모양·재질 파편
 FX.push({k:'hitf',x,y,z,t:0,dur:(crit?.18:.13)*(tier&&tier!=='light'?1.15:1)*(ge&&ge.t>=2?1.15:1),a:an,sh:K?K.h:null,s:f.st*(crit?1.3:1)*(ge?1+ge.t*.08:1),c:c0,ring:(tier&&tier!=='light')||crit||(ge&&ge.t>=2)});
 sparks(x,y,z,f.sp+(crit?4:0)+(ge?ge.t*2:0),K?(crit?K.a:K.s):(crit?'255,220,120':f.c));if(ge&&ge.t>=3&&Math.random()<.5)uPix(x,y,5,8,ge.fx);}
// 벽에 맞음(돌 부스러기·불꽃·먼지) · 갑옷/돌에 튕김(되튀는 불꽃) · 바닥 긁힘(낮게 튀는 불꽃 + 긁힌 자국)
function scrapeLite(x,y,a){for(let i=0;i<3;i++){const s=rnd(3,6.5),b=a+rnd(-.2,.2);addP({kind:'spark',x,y,z:1,vx:Math.cos(b)*s,vy:Math.sin(b)*s,vz:rnd(20,110),g:500,dur:rnd(.16,.28),c:'255,206,150'});}}
function wallHit(x,y,z,big){crackNear(x,y,.45);const W=(THEME[G.map.theme]||THEME.prison).wall,n=big?7:4;
 for(let i=0;i<n;i++){const a=rnd(0,TAU),s=rnd(.8,2.6);addP({kind:'chunk',x,y,z:z+rnd(-4,4),vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(80,220),dur:rnd(.45,.75),s:rnd(1.6,3),c:W[Math.random()<.5?0:1],bounce:1});}
 sparks(x,y,z,big?7:4,'255,232,190');dust(x,y,big?3:2,.8);FX.push({k:'hitf',x,y,z,t:0,dur:.09,a:rnd(0,TAU),s:.7,c:'255,240,220'});sfx('thud');G.shake=Math.max(G.shake,big?3:1.5);}
function deflect(x,y,z,dx,dy,small){const a0=Math.atan2(dy,dx),n=small?5:9;
 for(let i=0;i<n;i++){const a=a0+rnd(-.9,.9),s=rnd(5,10);addP({kind:'spark',x,y,z,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(40,240),g:600,dur:rnd(.18,.34),c:'255,246,206'});}
 FX.push({k:'hitf',x,y,z,t:0,dur:.1,a:rnd(0,TAU),s:small?.8:1.1,c:'255,255,240',ring:!small});sfx('tink');G.hs=Math.max(G.hs,small?.02:.045);}
function scrape(x,y,face){const dx=Math.cos(face),dy=Math.sin(face);
 for(let i=0;i<10;i++){const k=rnd(-.15,.5),s=rnd(2,5.5),a=face+rnd(-.5,.5);addP({kind:'spark',x:x-dx*k,y:y-dy*k,z:1,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(30,140),g:500,dur:rnd(.16,.3),c:'255,206,150'});}
 for(let i=0;i<4;i++){const a=face+rnd(-1.2,1.2),s=rnd(.8,2);addP({kind:'chunk',x,y,z:2,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(60,150),dur:rnd(.4,.6),s:rnd(1.5,2.6),c:'#68607c',bounce:1});}
 FX.push({k:'scratch',x,y,face,t:0,dur:1.3,seed:rnd(0,9)});sfx('scrape');}
// 휘두른 부채꼴을 몇 줄로 훑어 처음 닿은 벽 지점에 한 번만 / 원형(회전 공격)은 최대 max곳
function swingWall(p,c){const n=c.over?1:7,hv=c.heavy;for(let i=0;i<n;i++){const a=c.over?p.face:p.face+lerp(-c.arc,c.arc,i/(n-1));
  for(let r=.3;r<=c.rng;r+=.12){const x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;if(solid(x,y)){wallHit(x-Math.cos(a)*.08,y-Math.sin(a)*.08,c.over?8:18,hv);return;}}}}
function wallArc(x0,y0,a0,a1,R,n,max){let c=0;for(let i=0;i<n&&c<max;i++){const a=lerp(a0,a1,i/n);for(let r=.4;r<=R;r+=.15){const x=x0+Math.cos(a)*r,y=y0+Math.sin(a)*r;if(solid(x,y)){wallHit(x,y,14,false);c++;break;}}}}
function addTxt(x,y,z,s,c,sc){TXT.push({x:x+rnd(-.15,.15),y,z,s,c,sc:sc||1,t:0,dur:.75});}

function updProj(dt){
 for(const b of B){
  b.t+=dt;b.life-=dt;
  if(b.type==='orb'){b.x+=b.vx*dt;b.y+=b.vy*dt;if(Math.random()<.5)addP({kind:'glow',x:b.x,y:b.y,z:b.z,dur:.25,s:4,c:'180,120,255',g:0});
   if(solid(b.x,b.y)){b.life=0;sparks(b.x,b.y,b.z,5,'200,160,255');}
   else if(Math.hypot(b.x-P.x,b.y-P.y)<b.r+P.r&&P.z<40){if(hurtPlayer(b.dmg,b.x-b.vx,b.y-b.vy,4))b.life=0;}}
  else if(b.type==='fire'){b.tk-=dt;if(Math.random()<dt*9)addP({kind:'tw',x:b.x+rnd(-.25,.25),y:b.y+rnd(-.15,.15),z:rnd(2,14),vx:0,vy:0,vz:rnd(30,60),g:0,dur:.35,s:2.2,c:Math.random()<.5?'255,170,80':'255,110,70'});
   if(b.tk<=0){b.tk=.4;for(const e of E){if(e.dead||e.hide||e.st==='drop'||e.z>20)continue;if(Math.hypot(e.x-b.x,e.y-b.y)<b.r+e.r){dotHit(e,S.atk*b.mul*itemDmg(e,false),'#ffa860');if(!e.dead&&!(e.burn>0)){e.burn=1.2;e.bd=S.atk*.2;}}}}}
  else if(b.type==='seek'){let t=b.tg&&!b.tg.dead&&!b.tg.hide?b.tg:null;if(!t){let bd=6;for(const e of E){if(e.dead||e.hide||e.st==='drop')continue;const d=Math.hypot(e.x-b.x,e.y-b.y);if(d<bd){bd=d;t=e;}}b.tg=t;}
   if(t){const dx=t.x-b.x,dy=t.y-b.y,d=Math.hypot(dx,dy)||1,k=1-Math.exp(-7*dt);b.vx=lerp(b.vx,dx/d*12,k);b.vy=lerp(b.vy,dy/d*12,k);}b.x+=b.vx*dt;b.y+=b.vy*dt;
   if(Math.random()<.6)addP({kind:'glow',x:b.x,y:b.y,z:b.z,dur:.2,s:4,c:'160,220,255',g:0});
   if(solid(b.x,b.y))b.life=0;else for(const e of E){if(e.dead||e.hide||e.st==='drop'||e.z>50)continue;if(Math.hypot(e.x-b.x,e.y-b.y)<b.r+e.r){b.life=0;HSRC='item';const cr=rollC();hurtEnemy(e,b.dmg*(cr?1.8:1),b.vx,b.vy,1.5,0,.2,cr);HSRC='skill';hitSpark(e.x,e.y,e.z+16,cr,'light',e);sfx('tink');break;}}}
  else if(b.type==='mine'){if(b.t>=b.arm)for(const e of E){if(e.dead||e.hide||e.st==='drop'||e.z>30)continue;if(Math.hypot(e.x-b.x,e.y-b.y)<.75+e.r){b.life=0;itemBoom(b.x,b.y,1.5,b.mul,'255,150,90',true);break;}}}
  else if(b.type==='thorn'||b.type==='arrow'||b.type==='bshot'){b.x+=b.vx*dt;b.y+=b.vy*dt;
   if(solid(b.x,b.y)){b.life=0;sparks(b.x,b.y,b.z,4,b.type==='thorn'?'170,230,120':'255,236,200');}
   else if(Math.hypot(b.x-P.x,b.y-P.y)<b.r+P.r&&P.z<40){if(hurtPlayer(b.dmg,b.x-b.vx,b.y-b.vy,3))b.life=0;}}
  else if(b.type==='bfn'){if(b.u)b.u(b,dt);}
  else if(b.type==='qring'){b.R+=b.spd*dt;if(b.R>=b.max)b.life=0;const d=Math.hypot(P.x-b.x,P.y-b.y);if(!b.did&&Math.abs(d-b.R)<b.w*.5+P.r*.6&&P.z<9){b.did=true;hurtPlayer(b.dmg,b.x,b.y,7);}
   if(Math.random()<.9){const a=rnd(0,TAU),x=b.x+Math.cos(a)*b.R,y=b.y+Math.sin(a)*b.R;if(!solid(x,y))addP({kind:'dust',x,y,z:2,vx:Math.cos(a)*1.5,vy:Math.sin(a)*1.5,vz:rnd(20,60),g:60,dur:.4,s:rnd(4,7)});}}
  else if(b.type==='rock'){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vz-=GRAV*dt;b.z+=b.vz*dt;
   if(b.z<=0&&b.seed){b.life=0;if(b.tg)b.tg.dead=true;dust(b.x,b.y,4,1.2);sfx('bSpike');G.shake=Math.max(G.shake,3);FX.push({k:'ring',x:b.x,y:b.y,R:.9,t:0,dur:.25,c:'255,120,150'});rockSpike(b.x,b.y,0,false,1); // 23차: 가시 씨앗 → 터지며 가시 6발
    for(let i=0;i<6;i++){const a=i/6*TAU+rnd(-.2,.2);B.push({type:'thorn',x:b.x+Math.cos(a)*.3,y:b.y+Math.sin(a)*.3,z:14,vx:Math.cos(a)*6.2,vy:Math.sin(a)*6.2,r:.15,dmg:6*(b.dm||1),life:.75,t:0,face:a});}
    if(Math.hypot(P.x-b.x,P.y-b.y)<.7+P.r)hurtPlayer(b.dmg*.8,b.x,b.y,6);}
   else if(b.z<=0){b.life=0;if(b.tg)b.tg.dead=true;debris(b.x,b.y,8);dust(b.x,b.y,5,1.4);propsInArea(b.x,b.y,.6,q=>hitProp(q,2));FX.push({k:'ring',x:b.x,y:b.y,R:.9,t:0,dur:.25,c:'255,190,140'});G.shake=Math.max(G.shake,4);if(!b.fall||Math.random()<.45)sfx('bRock');
    if(Math.hypot(P.x-b.x,P.y-b.y)<.8+P.r)hurtPlayer(b.dmg,b.x,b.y,6);}}
  else if(b.type==='pebble'){b.x+=b.vx*dt;b.y+=b.vy*dt;b.spin+=dt*14;
   if(solid(b.x,b.y)){b.life=0;wallHit(b.x-b.vx*.02,b.y-b.vy*.02,b.z,false);}
   else{for(const e of E){if(e.dead||e.st==='drop'||b.hit.has(e)||e.z>50)continue;if(Math.hypot(e.x-b.x,e.y-b.y)<b.r+e.r){b.hit.add(e);const cr=rollC();hurtEnemy(e,b.dmg*(cr?1.8:1),b.vx,b.vy,3.5,0,.35,cr);hitSpark(e.x,e.y,e.z+16,cr,'light',e);feel('light',cr);sfx(cr?'crit':'hit');b.life=0;break;}}
    if(b.life>0)propsInArea(b.x,b.y,b.r,q=>{if(b.life>0){hitProp(q,1);b.life=0;}});}}
  else if(b.type==='trap'){if(b.snap){b.snapT+=dt;if(b.snapT>.45)b.life=0;}
   else if(b.t>=b.arm)for(const e of E){if(e.dead||e.st==='drop'||e.z>20)continue;if(Math.hypot(e.x-b.x,e.y-b.y)<b.r+e.r){b.snap=1;b.snapT=0;b.life=1;const cr=rollC(),hv=heavyE(e);
     hurtEnemy(e,S.atk*b.mul*(cr?1.8:1),.01,.01,0,0,hv?.3:b.stun,cr);if(!hv&&!e.dead){e.vx=e.vy=0;e.x=lerp(e.x,b.x,.6);e.y=lerp(e.y,b.y,.6);e.stun=Math.max(e.stun,b.stun);}
     hitSpark(b.x,b.y,8,cr,'heavy',e);feel('heavy',cr);sfx('tink');sfx(cr?'crit':'hit');sparks(b.x,b.y,6,8,'255,236,200');if(b.db)dbf(e,b.db);
     if(b.net){netFx(b.x,b.y,1.9);gatherNow(b.x,b.y,1.9,.35);for(const q of E){if(q.dead||q===e||q.hide)continue;if(Math.hypot(q.x-b.x,q.y-b.y)<1.9+q.r){if(!heavyE(q))q.stun=Math.max(q.stun,b.stun*.6);if(b.db)dbf(q,b.db);}}}break;}}}
  else if(b.type==='rain'){let any=false,crit=false;while(b.i<b.n&&b.t>=b.i*b.iv){b.i++;
    for(let k=0;k<3;k++){const a=rnd(0,TAU),r=Math.sqrt(Math.random())*b.R,x=b.x+Math.cos(a)*r,y=b.y+Math.sin(a)*r;addP({kind:'spark',x,y,z:150,vx:0,vy:0,vz:-1150,g:0,dur:.13,c:'255,236,170'});FX.push({k:'delay',t:0,dur:.12,f:()=>{dust(x,y,1,.6);sparks(x,y,2,2,'255,226,160');}});}
    if(b.i===1)propsInArea(b.x,b.y,b.R,q=>hitProp(q,1));
    KDB=b.db||null;for(const e of E){if(e.dead||e.st==='drop'||e.z>60)continue;if(Math.hypot(e.x-b.x,e.y-b.y)<b.R+e.r){any=true;const cr=rollC();crit=crit||cr;hurtEnemy(e,S.atk*b.mul*(cr?1.8:1),e.x-b.x||.01,e.y-b.y,.8,0,.25,cr);hitSpark(e.x,e.y,e.z+14,cr,'light',e);}}KDB=null;}
   if(any){feel('light',crit);sfx(crit?'crit':'hit');}}
  else if(b.type==='shot'){
   if(b.ret){if(!b.back&&(b.t>=b.ret||solid(b.x+b.vx*dt*2,b.y+b.vy*dt*2))){b.back=1;b.hit.clear();if(b.t<b.ret)wallHit(b.x,b.y,b.z,true);}
    if(b.back){const dx=P.x-b.x,dy=P.y-b.y,d=Math.hypot(dx,dy)||1;b.vx=dx/d*20;b.vy=dy/d*20;if(d<.5){b.life=0;sfx('tink');}}}
   b.x+=b.vx*dt;b.y+=b.vy*dt;kShotU(b,dt);if(b.look==='wisp')wispU(b,dt);
   if(b.look==='ki'&&Math.random()<.6)addP({kind:'glow',x:b.x,y:b.y,z:b.z,dur:.2,s:5,c:'255,190,110',g:0});
   if((b.look==='snipe'||b.look==='bigbolt')&&Math.random()<.8)addP({kind:'tw',x:b.x,y:b.y,z:b.z,vx:0,vy:0,vz:0,g:0,dur:.18,s:2.4,c:b.look==='snipe'?'200,240,255':'255,236,170'});
   if(solid(b.x,b.y)&&!b.ret){b.life=0;if(b.pin)b.wallP=1;if(!b.boom)wallHit(b.x-b.vx*.02,b.y-b.vy*.02,b.z,b.r>=.5||b.look==='jav');}
   else if(!b.vis){for(const e of E){if(e.dead||e.st==='drop'||b.hit.has(e)||e.z>50)continue;if(Math.hypot(e.x-b.x,e.y-b.y)<b.r+e.r){b.hit.add(e);if(b.boom){b.life=0;break;}
      HSRC=b.src||'skill';KDB=b.db?{k:b.db,v:b.dbv}:null;const cr=rollC();try{hurtEnemy(e,b.dmg*(cr?1.8:1),b.vx,b.vy,b.pin&&!heavyE(e)?0:b.kb,0,.3,cr);}finally{KDB=null;}HSRC='skill';hitSpark(e.x,e.y,e.z+16,cr,b.tier,e);feel(b.tier,cr);sfx(cr?'crit':'hit');
      if(b.lf)e.flash=Math.min(e.flash,.04);if(b.fb)fbBurst(b,e);if(b.pin&&!heavyE(e)&&!e.dead){(b.pinned||(b.pinned=[])).push(e);}if(b.drag&&b.back&&!heavyE(e)&&!e.dead){(b.dragged||(b.dragged=[])).push(e);}
      if(b.pierce--<=0){b.life=0;break;}}}
    if(b.ret&&b.life>0&&b.life<.1)b.life=.1;
    if(b.r>=.5||b.look==='jav')for(const o of B)if(o.type==='orb'&&Math.hypot(o.x-b.x,o.y-b.y)<b.r+.2){o.life=0;sparks(o.x,o.y,o.z,6,'200,160,255');}
    if(b.life>0)propsInArea(b.x,b.y,b.r,q=>{if(b.life>0&&!b.hit.has(q)){b.hit.add(q);hitProp(q,1);if(b.boom||b.pierce<=0)b.life=0;}});}
   if(b.life<=0&&b.boom&&!b.boomed){b.boomed=1;KDB=b.db?{k:b.db}:null;try{skillImpact(b.x,b.y,b.boom,b.boomMul,false);}finally{KDB=null;}}
   if(b.life<=0&&b.pin&&!b.pinD){b.pinD=1;pinBoom(b);}}
  else if(b.type==='nade'){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vz-=GRAV*dt;b.z+=b.vz*dt;if(Math.random()<.5)addP({kind:'spark',x:b.x,y:b.y,z:b.z+6,vx:rnd(-1,1),vy:rnd(-1,1),vz:rnd(20,80),g:200,dur:.15,c:'255,200,120'});
   if(b.z<=0){b.life=0;if(b.tg)b.tg.dead=true;KDB=b.db||null;try{skillImpact(b.x,b.y,b.R,b.mul,true);}finally{KDB=null;}kParts(b.x,b.y,10,14,'brass',null,1.6);}}
  else if(b.type==='wave'){b.x+=b.vx*dt;b.y+=b.vy*dt;if(solid(b.x,b.y)){b.life=0;wallHit(b.x,b.y,14,true);}
   propsInArea(b.x,b.y,b.r,q=>{if(!b.hit.has(q)){b.hit.add(q);hitProp(q,1);}});
   for(const e of E){if(e.dead||e.st==='drop'||b.hit.has(e))continue;if(Math.hypot(e.x-b.x,e.y-b.y)<b.r+e.r){b.hit.add(e);const cr=rollC();HSRC='atk';hurtEnemy(e,S.atk*1.2*(cr?1.8:1),b.vx,b.vy,3,0,.2,cr);HSRC='skill';hitSpark(e.x,e.y,e.z+18,cr,'heavy',e);feel('heavy',cr);}}}
 }
 B=B.filter(b=>b.life>0);
}
function updFX(dt){
 if(G.map)for(const q of G.map.props)if(q.hitT>0)q.hitT-=dt;
 for(const f of FX){f.t+=dt;
  if(f.k==='p'){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vz-=f.g*dt;f.z+=f.vz*dt;if(f.fr){const k=Math.exp(-f.fr*dt);f.vx*=k;f.vy*=k;}
   if(f.kind==='dust'){const k=Math.exp(-3*dt);f.vx*=k;f.vy*=k;}
   if(f.z<0){if(f.bounce&&f.vz<-60){f.z=0;f.vz*=-.35;f.vx*=.6;f.vy*=.6;}else{f.z=0;f.vz=0;f.vx*=.8;f.vy*=.8;}}
   if(solid(f.x,f.y)){f.vx*=-.3;f.vy*=-.3;}}
  else if(f.k==='slash'&&f.own&&f.t<f.act){f.x=f.own.x;f.y=f.own.y;
   if(f.own===P&&Math.random()<.7){const h=eOut(clamp(f.t/f.act,0,1));let x,y,z;
    if(f.over){const e=lerp(f.e0,f.e1,h),hr=Math.cos(e)*f.R*rnd(.75,1);x=f.x+Math.cos(f.face)*hr;y=f.y+Math.sin(f.face)*hr;z=f.z+Math.sin(e)*f.R*ZU;}
    else{const a=f.face+lerp(f.h0,f.h1,h),r=f.R*rnd(.7,1);x=f.x+Math.cos(a)*r;y=f.y+Math.sin(a)*r;z=f.z+lerp(f.e0||0,f.e1||0,h)*10;}
    if(CH&&Math.random()<.35)kParts(x,y,z,1,null,null,.4);else addP({kind:'tw',x,y,z,vx:0,vy:0,vz:rnd(10,30),g:0,dur:rnd(.25,.4),s:rnd(2.5,4),c:CH?(Math.random()<.5?KF().a:KF().b):f.col});}}
  else if(f.k==='delay'&&!f.fired&&f.t>=f.dur){f.fired=true;f.f();}
 }
 FX=FX.filter(f=>f.live?f.live():f.t<f.dur+(f.k==='slash'?.2:0));
 for(const g of TG){g.t+=dt;if(g.own){g.x=g.own.x;g.y=g.own.y;}if(g.done&&g.t>=g.dur&&!g.fired){g.fired=true;g.done();}}
 TG=TG.filter(g=>!g.dead&&g.t<g.dur+(g.type==='spawn'?0:.06)&&!(g.own&&g.own.dead));
 for(const t of TXT)t.t+=dt;TXT=TXT.filter(t=>t.t<t.dur);
 for(const g of GH)g.t+=dt;GH=GH.filter(g=>g.t<g.dur);
}
function separate(){
 const L=E.filter(e=>!e.dead&&!e.hide&&e.st!=='drop');
 for(let i=0;i<L.length;i++){const a=L[i];
  for(let j=i+1;j<L.length;j++){const b=L[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),m=a.r+b.r;if(d<m&&d>1e-4){const o=(m-d)/d*.5,wa=b.mass/(a.mass+b.mass),wb=1-wa;a.x-=dx*o*wa*2;a.y-=dy*o*wa*2;b.x+=dx*o*wb*2;b.y+=dy*o*wb*2;}}
  if(P.st!=='dash'&&P.st!=='skill'&&P.st!=='lunge'&&P.st!=='dead'&&a.z<30){const dx=P.x-a.x,dy=P.y-a.y,d=Math.hypot(dx,dy),m=a.r+P.r;if(d<m&&d>1e-4){const o=(m-d)/d,w=a.mass/(a.mass+1);P.x+=dx*o*w;P.y+=dy*o*w;a.x-=dx*o*(1-w);a.y-=dy*o*(1-w);}}
  collide(a);
 }
 collide(P);
}

// ================= 필살기(19차 → 20차: 훨씬 화려하게) =================
// 캐릭터(무기)마다 1개, 쿨타임 210초(테스트 모드 15초). 공통 연출: 0.5초 동안 주변이 어두워지며 발밑 마법진·먹물 기운·빛이 빨려 듦
// → 십자별로 '탁' 터짐 + 집중선 → 컷씬(어두운 사선 띠·속도선 위로 일러스트 상반신 + 큰 이름) → 필살기(무적·보스에게도 통함, 등 뒤로 기운이 타오름)
// → 마무리 uImpact(임팩트 프레임·집중선·고리 겹·빛기둥·바닥 그을음). 연출 중 세상은 멈춤. 색은 필살기마다 col
const ULT_CD=210,ultCd=()=>TEST?15:ULT_CD,UCUT=1.1; // UCUT = 컷씬 길이(초)
const U={on:false,ph:'',t:0,dark:0,ev:[],pose:null,d:null,imp:0,lines:0,col:'255,236,170'};
function ultReset(){G.bu=null;U.free=null;eyeDom(false);c2Hide();U.on=false;U.ph='';U.dark=0;U.ev=[];U.pose=null;U.tick=null;U.imp=0;U.lines=0;U.lx=null;U.ov=null;U.post=null;if(typeof USUM!=='undefined'){USUM=[];UQ.length=0;}const el=$('ultIn');if(el)el.hidden=true;if(P&&P.st==='ult'){P.st='idle';P.t=0;P.z=0;P.hide=0;}}
function startUlt(){const d=ULT[CH.w];if(!d||U.on)return;U.on=true;U.free=null;U.d=d;U.col=GE?GE.fx:(d.col||'255,236,170');U.ph='gather';U.t=0;U.ev=[];U.tick=null;U.ov=null;U.post=null;U.hsm=null;U.imp=0;U.lines=0;U.lx=null;U.pose=null;U.ox=P.x;U.oy=P.y;U.face=P.face;U.pose=UPOSE.cry;
 P.cdU=ultCd();P.st='ult';P.t=0;P.vx=P.vy=0;P.inv=99;P.buf=0;P.qk=[0,0,0,0];P.qD=0;sfx('tink');sfx('swing3');sfx('bCharge');uRune(P.x,P.y,1.8,U.col,1.7);}
// 연출(세상 멈춤): gather 0.5초 → burst → cut 0.86초
function ultPre(dt){U.t+=dt;const t=U.t;if(U.imp>0)U.imp-=dt;if(U.lines>0)U.lines-=dt;
 if(U.ph==='gather'){U.dark=Math.min(.5,t/.35*.5);
  for(let i=0;i<5;i++){const a=rnd(0,TAU),r=rnd(1.4,2.4);addP({kind:'tw',x:P.x+Math.cos(a)*r,y:P.y+Math.sin(a)*r,z:rnd(8,46),vx:-Math.cos(a)*r/.42,vy:-Math.sin(a)*r/.42,vz:0,g:0,dur:.42,s:rnd(2,3.6),c:Math.random()<.5?U.col:'255,255,255'});}
  for(let i=0;i<2;i++){const a=rnd(0,TAU),r=rnd(1.6,2.6);addP({kind:'ink',x:P.x+Math.cos(a)*r,y:P.y+Math.sin(a)*r,z:rnd(4,34),vx:(-Math.cos(a)-Math.sin(a)*1.3)*r/.5,vy:(-Math.sin(a)+Math.cos(a)*1.3)*r/.5,vz:rnd(0,30),g:0,dur:.5,s:rnd(5,9),c:'34,14,52'});}
  if(t>=.5){U.ph='cut';U.t=0;G.flash=Math.max(G.flash,.5);G.shake=Math.max(G.shake,10);U.lines=.95;sfx('crit');sfx('tink');
   FX.push({k:'u',t:0,dur:.5,x:P.x,y:P.y,draw:f=>uStarD(f.x,f.y,22,f.t/f.dur,64,U.col)});FX.push({k:'u',t:0,dur:.3,x:P.x,y:P.y,draw:f=>uStarD(f.x,f.y,22,f.t/f.dur,30,'255,255,255')});
   for(let i=0;i<3;i++)FX.push({k:'ring',x:P.x,y:P.y,R:1.6+i*1.1,t:-i*.05,dur:.35,c:i?U.col:'255,255,255'});dustRing(P.x,P.y,14,1.8);ultCut();}}
 else if(U.ph==='cut'){if(t>=Math.max(.12,U.cutT||0)){U.ph='act';U.t=0;U.ev=[];U.d.go(U);uAura();}}
 P.pose=knightPose(P);updScarf(dt);}
// 컷씬: 어두운 사선 띠(캔버스 uBand) 위로 일러스트 상반신이 위쪽 왼편/오른편에서 미끄러져 지나감 + 큰 이름(도장 찍듯)
// 일러스트 안 얼굴 위치(전신 그림 비율: 가로, 세로, 얼굴 크기/그림 높이). tools/rl_img.py --faces 가 출력 → 새 일러스트를 받으면 다시 만들어 붙여 넣기
const UFACE={sword_m:[0.644,0.392,0.145],sword_f:[0.676,0.247,0.132],spear_m:[0.539,0.325,0.138],spear_f:[0.501,0.295,0.132],xbow_m:[0.348,0.318,0.132],xbow_f:[0.379,0.397,0.138],gun_m:[0.425,0.263,0.138],gun_f:[0.39,0.255,0.138],whip_m:[0.554,0.264,0.132],whip_f:[0.421,0.239,0.132],gsword_m:[0.486,0.464,0.145],gsword_f:[0.46,0.247,0.131],knuck_m:[0.571,0.364,0.166],knuck_f:[0.501,0.366,0.145]};
// 컷씬 일러스트 자리: 얼굴이 칸 가운데(가로 50%·세로 38%)에 오고 얼굴 높이가 칸의 40%가 되게. 얼굴 정보가 없으면 위쪽 가운데
function ultImgFit(im,side){const f=UFACE[CH.id+'_'+SEL.g],box=im.parentNode.getBoundingClientRect(),bw=box.width,bh=box.height,nw=im.naturalWidth||661,nh=im.naturalHeight||900,full=side==='f',fh=full?Math.min(bh*.26,bw*.42):bh*.4;
 let hd,fx=.5,fy=.18;if(f){hd=fh/f[2];fx=f[0];fy=f[1];}else hd=bh*2.2;const wd=hd*nw/nh,mx=side==='r'?1-fx:fx;
 im.style.width=wd+'px';im.style.height=hd+'px';im.style.left=(bw*.5-mx*wd)+'px';im.style.top=(bh*(full?.36:.38)-fy*hd)+'px';im.style.transform=side==='r'?'scaleX(-1)':'none';}
// 컷씬: 어두운 사선 띠(캔버스 uBand) 위로 일러스트 상반신(얼굴 중심)이 크게 들어와 지나감 + 큰 이름(도장 찍듯)
// 29차: 시전 직후 컷씬 = 영상 컷씬(c2Show, 세상 멈춘 동안 C2T). 예전 일러스트 띠(#ultIn)와 발동 뒤 두 번째 컷씬은 안 씀(공격 모션을 가려서). 영상 조각이 없는 키트(궁수)는 바로 발동
function ultCut(){U.band=null;U.cutT=0;const el=$('ultIn');if(el)el.hidden=true;if(PRV.on||TUT.on)return;try{if(c2Prep()){c2Show();U.cutT=C2T/1000;}}catch(_){}}
// ===== 27차: 필살기 두 번째 컷씬 =====
// 첫 컷씬(#ultIn) 뒤 발동 순간에 1.25초. 키트마다 공격 모양을 따라 다른 조각: 가로로 베는 띠·가운데 세로선이 갈라짐·아래에서 솟음·사선·조준 확대·위에서 떨어짐·가운데서 터짐·조여 드는 원·내리꽂힘·흔들림·네 칸·세 줄 발톱
// 그림: C2F[무기]에 'v'면 rl_vid/cut2_{무기}.mp4, 'i'면 rl_img/cut2_{무기}.webp(받으면 여기에 적기), 없으면 캐릭터 일러스트를 얼굴 중심으로 확대해서 씀. 궁수(bow)도 시전 컷씬 = 눈 영상(29차, 발동 중 눈 띠는 미리보기에서만)
// 28차: 사용자 영상 13개(CX-01~14, 궁수 제외) → rl_vid/cut2_무기.mp4(2배속·무음·640×360). C2V = 영상 안 눈·얼굴 중심(비율)
const C2F={sword:'v',rapier:'v',spear:'v',glaive:'v',xbow:'v',gun:'v',pistol:'v',whip:'v',silk:'v',gsword:'v',hammer:'v',knuck:'v',claw:'v',bow:'v'},C2T=1250;
const C2V={sword:[.5,.5],rapier:[.3,.4],spear:[.42,.45],glaive:[.74,.52],xbow:[.55,.47],gun:[.56,.45],pistol:[.38,.48],whip:[.42,.45],silk:[.55,.53],gsword:[.5,.62],hammer:[.5,.45],knuck:[.48,.55],claw:[.45,.45],bow:[.45,.45]}; // 31차: 영상 프레임에서 다시 잰 눈 자리
const c2P=a=>'polygon('+a.map(q=>q[0]+'% '+q[1]+'%').join(',')+')';
function c2Wipe(full,st,en,o){return[{offset:0,clipPath:c2P(st)},{offset:o||.15,clipPath:c2P(full)},{offset:.8,clipPath:c2P(full)},{offset:1,clipPath:c2P(en||st)}];}
const C2L={
 sword:{f:[.5,.46],h:.2,box:[0,29,100,64],sl:'90deg',sx:'48px',T:[{k:c2Wipe([[0,34],[100,29],[100,59],[0,64]],[[0,34],[0,34],[0,64],[0,64]],[[100,29],[100,29],[100,59],[100,59]])}],m:['translateX(-5%) scale(1.08)','translateX(5%) scale(1)']},
 rapier:{f:[.5,.32],h:.15,box:[38,0,62,100],sl:'0deg',sx:'0px',sy:'48px',T:[{k:[{offset:0,clipPath:c2P([[50,0],[50,0],[50,100],[50,100]])},{offset:.16,clipPath:c2P([[38,0],[50,0],[50,100],[38,100]]),transform:'none',opacity:1},{offset:.78,clipPath:c2P([[38,0],[50,0],[50,100],[38,100]]),transform:'none',opacity:1},{offset:1,clipPath:c2P([[38,0],[50,0],[50,100],[38,100]]),transform:'translate(-16vw,4vh) rotate(-4deg)',opacity:0}]},
   {k:[{offset:0,clipPath:c2P([[50,0],[50,0],[50,100],[50,100]])},{offset:.16,clipPath:c2P([[50,0],[62,0],[62,100],[50,100]]),transform:'none',opacity:1},{offset:.78,clipPath:c2P([[50,0],[62,0],[62,100],[50,100]]),transform:'none',opacity:1},{offset:1,clipPath:c2P([[50,0],[62,0],[62,100],[50,100]]),transform:'translate(16vw,-4vh) rotate(4deg)',opacity:0}]}],m:['scale(1.12)','scale(1)']},
 spear:{f:[.5,.4],h:.2,box:[35,0,65,100],sl:'0deg',sx:'0px',sy:'-48px',T:[{k:c2Wipe([[35,0],[65,0],[65,100],[35,100]],[[35,100],[65,100],[65,100],[35,100]],[[35,0],[65,0],[65,0],[35,0]])}],m:['translateY(9%)','translateY(-9%)']},
 glaive:{f:[.5,.5],h:.17,box:[0,20,100,82],sl:'-17deg',sx:'48px',sy:'-15px',T:[{k:c2Wipe([[0,54],[100,20],[100,48],[0,82]],[[0,54],[0,54],[0,82],[0,82]],[[100,20],[100,20],[100,48],[100,48]])}],m:['translate(-5%,4%) rotate(-3deg)','translate(5%,-4%) rotate(0deg)']},
 silk:{f:[.5,.5],h:.17,box:[0,20,100,82],sl:'17deg',sx:'-48px',sy:'-15px',T:[{k:c2Wipe([[0,20],[100,54],[100,82],[0,48]],[[100,54],[100,54],[100,82],[100,82]],[[0,20],[0,20],[0,48],[0,48]])}],m:['translateX(5%) scale(1.06)','translateX(-5%) scale(1)']},
 bow:{f:[.5,.46],h:.16,box:[0,30,100,66],sl:'90deg',sx:'0px',T:[{k:c2Wipe([[0,30],[100,30],[100,66],[0,66]],[[0,48],[100,48],[100,48],[0,48]],null,.1)}],m:['scale(1)','scale(1.22)']},
 xbow:{f:[.5,.49],h:.16,box:[0,36,100,62],sl:'90deg',sx:'0px',T:[{k:c2Wipe([[0,36],[100,36],[100,62],[0,62]],[[0,49],[100,49],[100,49],[0,49]],null,.12)}],m:['scale(1)','scale(1.38)']},
 gun:{f:[.5,.22],h:.16,box:[0,6,100,40],sl:'0deg',sx:'0px',sy:'48px',T:[{k:[{offset:0,clipPath:c2P([[0,6],[100,6],[100,40],[0,40]]),transform:'translateY(-48vh)',opacity:1},{offset:.12,transform:'translateY(0)'},{offset:.17,transform:'translateY(-2.5vh)'},{offset:.23,transform:'translateY(0)'},{offset:.82,transform:'translateY(0)',opacity:1},{offset:1,clipPath:c2P([[0,6],[100,6],[100,40],[0,40]]),transform:'translateY(-8vh)',opacity:0}]}],m:['scale(1.1)','scale(1)'],shk:[130,10]},
 pistol:{f:[.5,.44],h:.24,box:[14,14,86,78],rad:1,sl:'45deg',sx:'40px',sy:'40px',T:[{k:[{offset:0,clipPath:'circle(0% at 50% 46%)',opacity:1},{offset:.14,clipPath:'circle(36% at 50% 46%)'},{offset:.8,clipPath:'circle(40% at 50% 46%)',opacity:1},{offset:1,clipPath:'circle(85% at 50% 46%)',opacity:0}]}],m:['rotate(-4deg) scale(1.15)','rotate(3deg) scale(1)']},
 whip:{f:[.5,.44],h:.2,box:[20,18,80,72],sl:'-45deg',sx:'40px',sy:'40px',T:[{k:[{offset:0,clipPath:'circle(0% at 50% 45%)'},{offset:.16,clipPath:'circle(31% at 50% 45%)'},{offset:.76,clipPath:'circle(29% at 50% 45%)'},{offset:1,clipPath:'circle(0% at 50% 45%)'}]}],m:['scale(1.18) rotate(5deg)','scale(1) rotate(-2deg)']},
 gsword:{f:[.5,.3],h:.2,box:[28,0,72,80],sl:'0deg',sx:'0px',sy:'60px',T:[{k:[{offset:0,clipPath:c2P([[28,0],[72,0],[72,80],[28,80]]),transform:'translateY(-100vh)',opacity:1},{offset:.1,transform:'translateY(0) scale(1,1)'},{offset:.14,transform:'translateY(0) scale(1.06,.9)'},{offset:.2,transform:'translateY(0) scale(1,1)'},{offset:.82,clipPath:c2P([[28,0],[72,0],[72,80],[28,80]]),transform:'translateY(0) scale(1,1)',opacity:1},{offset:1,clipPath:c2P([[28,80],[72,80],[72,80],[28,80]]),transform:'translateY(0) scale(1,1)',opacity:1}]}],m:['scale(1.12)','scale(1)'],org:'50% 80%',shk:[125,16]},
 hammer:{f:[.5,.5],h:.18,box:[0,34,100,66],sl:'90deg',sx:'0px',sy:'0px',T:[{k:[{offset:0,clipPath:c2P([[0,50],[100,50],[100,50],[0,50]]),transform:'translate(0,0)'},{offset:.13,clipPath:c2P([[0,34],[100,34],[100,66],[0,66]]),transform:'translate(0,0)'},{offset:.19,transform:'translate(-1.6vw,.9vh)'},{offset:.25,transform:'translate(1.5vw,-.7vh)'},{offset:.31,transform:'translate(-.9vw,.5vh)'},{offset:.38,transform:'translate(.4vw,0)'},{offset:.44,transform:'translate(0,0)'},{offset:.8,clipPath:c2P([[0,34],[100,34],[100,66],[0,66]]),transform:'translate(0,0)'},{offset:1,clipPath:c2P([[0,50],[100,50],[100,50],[0,50]]),transform:'translate(0,0)'}]}],m:['scale(1.15)','scale(1)'],shk:[150,14]},
 knuck:{f:[.5,.42],h:.26,box:[2,4,98,96],sl:'135deg',sx:'40px',sy:'-40px',T:[[2,4,49,47],[51,4,98,47],[2,53,49,96],[51,53,98,96]].map((b,i)=>({d:i*110,o:((b[0]+b[2])/2)+'% '+((b[1]+b[3])/2)+'%',k:[{offset:0,clipPath:c2P([[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]]),transform:'scale(1.4)',opacity:0},{offset:.1,transform:'scale(1)',opacity:1},{offset:.85,transform:'scale(1)',opacity:1},{offset:1,clipPath:c2P([[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]]),transform:'scale(.95)',opacity:0}]})),m:['scale(1.1)','scale(1)'],shk:[0,6]},
 claw:{f:[.5,.44],h:.24,box:[0,0,100,100],sl:'-62deg',sx:'-22px',sy:'44px',T:[0,1,2].map(i=>{const x=30+24*i;return{d:i*85,k:[{offset:0,clipPath:c2P([[x,0],[x+10,0],[x+10,0],[x,0]])},{offset:.13,clipPath:c2P([[x,0],[x+10,0],[x-14,100],[x-24,100]])},{offset:.8,clipPath:c2P([[x,0],[x+10,0],[x-14,100],[x-24,100]]),opacity:1},{offset:1,clipPath:c2P([[x-14,100],[x-4,100],[x-14,100],[x-24,100]]),opacity:.6}]};}),m:['translate(3%,-3%) scale(1.1)','translate(-3%,3%) scale(1)'],shk:[0,8]}
};
const c2Q=(a,b,c,d)=>c2P([[a,b],[c,b],[c,d],[a,d]]);
// 32차: 영상 컷씬은 모두 영상 비율(16:9) 그대로의 가로 상자 — 잘리지 않고 얼굴이 통째로 보임. 사선 없이 가로·세로 움직임만(키트마다 열리는 방향이 다름)
// 세로 화면 = 화면 폭 전체 띠(높이 = 폭×9/16), 가로 화면 = 높이 62% 상자를 가운데에
function c2Std(k,pt){const vw=innerWidth,vh=innerHeight;let bw,bh;if(pt){bw=100;bh=vw*9/16/vh*100;}else{bh=62;bw=vh*.62*16/9/vw*100;if(bw>96){bw=96;bh=vw*.96*9/16/vh*100;}}
 const cy=pt?44:50,x0=50-bw/2,x1=50+bw/2,y0=cy-bh/2,y1=cy+bh/2,xm=50,ym=cy,F=c2Q(x0,y0,x1,y1),
  K=(st,en,o,ex)=>[{offset:0,clipPath:st,transform:'none',opacity:1},{offset:o||.14,clipPath:F,transform:'none',opacity:1},{offset:.82,clipPath:F,transform:'none',opacity:1},Object.assign({offset:1,clipPath:en||st,transform:'none',opacity:1},ex||{})],
  shk=(a)=>[{offset:0,clipPath:c2Q(x0,ym,x1,ym),transform:'scale(1.12)'},{offset:.1,clipPath:F,transform:'scale(1)'},{offset:.14,transform:'translate(-'+a+'vw,.8vh)'},{offset:.19,transform:'translate('+a*.8+'vw,-.6vh)'},{offset:.24,transform:'translate(-'+a*.4+'vw,.3vh)'},{offset:.3,transform:'none'},{offset:.84,clipPath:F,transform:'none'},{offset:1,clipPath:c2Q(x0,ym,x1,ym),transform:'none'}],
  drop=[{offset:0,clipPath:F,transform:'translateY(-100vh)',opacity:1},{offset:.11,transform:'translateY(0)'},{offset:.16,transform:'translateY(-2.5vh)'},{offset:.22,transform:'translateY(0)'},{offset:.82,clipPath:F,transform:'translateY(0)',opacity:1},{offset:1,clipPath:F,transform:'translateY(-6vh)',opacity:0}];
 const B={box:[x0,y0,x1,y1],full:1,sl:'90deg',sx:'48px',sy:'0px',m:['scale(1.05)','scale(1)']};
 const S={
  sword:{T:[{k:K(c2Q(x0,y0,x0,y1),c2Q(x1,y0,x1,y1))}]},
  silk:{sx:'-48px',T:[{k:K(c2Q(x1,y0,x1,y1),c2Q(x0,y0,x0,y1))}]},
  glaive:{T:[{k:K(c2Q(x0,y0,x0,y1),F,.14,{transform:'translateX(40vw)',opacity:0})}]},
  spear:{sl:'0deg',sx:'0px',sy:'-48px',T:[{k:K(c2Q(x0,y1,x1,y1),c2Q(x0,y0,x1,y0))}]},
  bow:{sx:'0px',T:[{k:K(c2Q(x0,ym,x1,ym),null,.1)}],m:['scale(1)','scale(1.06)']},
  xbow:{sx:'0px',T:[{k:K(c2Q(x0,ym,x1,ym),null,.12)}],m:['scale(1)','scale(1.08)']},
  pistol:{sl:'0deg',sx:'40px',sy:'40px',T:[{k:K(c2Q(xm,ym,xm,ym),F,.14,{opacity:0,transform:'scale(1.15)'})}]},
  whip:{sl:'0deg',sx:'40px',sy:'40px',T:[{k:K(c2Q(xm,ym,xm,ym),c2Q(xm,ym,xm,ym),.16)}]},
  gun:{sl:'0deg',sx:'0px',sy:'48px',T:[{k:drop}],shk:[130,10]},
  gsword:{sl:'0deg',sx:'0px',sy:'60px',T:[{k:drop.map((f,i)=>i===5?{offset:1,clipPath:c2Q(x0,y1,x1,y1),transform:'translateY(0)',opacity:1}:f)}],shk:[130,16]},
  hammer:{sx:'0px',T:[{k:shk(1.6)}],shk:[150,14]},
  knuck:{sl:'135deg',sx:'40px',sy:'-40px',T:[{k:shk(1.4)}],m:['scale(1.08)','scale(1)']},
  rapier:{sl:'0deg',sx:'0px',sy:'48px',T:[[x0,xm,'translateX(-18vw)'],[xm,x1,'translateX(18vw)']].map(([a,b,tr])=>({k:K(c2Q(xm,y0,xm,y1),c2Q(a,y0,b,y1),.16,{transform:tr,opacity:0})}))},
  claw:{sl:'0deg',sx:'0px',sy:'48px',T:[0,1,2].map(i=>{const a=x0+bw*i/3,b=x0+bw*(i+1)/3;return{d:i*90,k:K(c2Q(a,y0,b,y0),c2Q(a,y1,b,y1),.14)};}),shk:[0,8]}};
 return Object.assign(B,S[k]||S.sword);}
const C2={kit:'',src:'',tok:0,L:null};
function c2Src(){const w=CH.w,f=C2F[w];return f==='v'?['v','rl_vid/cut2_'+w+'.mp4']:f==='i'?['i','rl_img/cut2_'+w+'.webp']:['f',imgP(CH,'full',SEL.g)];}
function c2Prep(){const w=$('c2w');if(!C2L[CH.w]||!w)return null;const sr=c2Src(),pt=innerHeight>=innerWidth,L=sr[0]==='v'?c2Std(CH.w,pt):C2L[CH.w],key=CH.w+'|'+sr[1]+'|'+innerWidth+'x'+innerHeight;if(C2.kit===key)return C2.L;C2.kit=key;C2.src=sr;C2.L=L;w.innerHTML='';
 for(const T of L.T){const t=document.createElement('div');t.className='c2t';t.style.setProperty('--sl',L.sl||'90deg');t.style.setProperty('--sx',L.sx||'40px');t.style.setProperty('--sy',L.sy||'0px');if(T.o||L.org)t.style.transformOrigin=T.o||L.org;
  const m=document.createElement('div');m.className='c2m';let el;if(sr[0]==='v'){el=document.createElement('video');el.muted=true;el.playsInline=true;el.setAttribute('playsinline','');el.preload='auto';el.src=sr[1];}else{el=new Image();el.alt='';el.onload=()=>c2Fit(el,L,sr[0]);if(sr[0]==='f')setImg(el,sr[1],fbP(CH,SEL.g));else el.src=sr[1];}
  el.className='c2i';m.appendChild(el);t.appendChild(m);w.appendChild(t);}
 return L;}
// 그림 자리: 전용 컷씬 그림은 조각 상자(box, 화면 %)를 덮게(cover), 일러스트는 얼굴을 f(화면 비율)에, 얼굴 높이 = 짧은 변 × h
function c2Fit(el,L,kind,tb){const vw=innerWidth,vh=innerHeight,nw=el.naturalWidth||el.videoWidth||661,nh=el.naturalHeight||el.videoHeight||900;let w,h,x,y;
 if(kind==='f'){const F=UFACE[CH.id+'_'+SEL.g]||[.5,.18,.14],fh=Math.min(vh,vw*1.7)*L.h;h=fh/F[2];w=h*nw/nh;x=L.f[0]*vw-F[0]*w;y=L.f[1]*vh-F[1]*h;}
 else if(kind==='v'&&L.full){const b=L.box,bx=b[0]/100*vw,by=b[1]/100*vh,bw=(b[2]-b[0])/100*vw,bh=(b[3]-b[1])/100*vh,s=Math.max(bw/nw,bh/nh)*1.01,F=C2V[CH.w]||[.5,.5];w=nw*s;h=nh*s;x=bx+bw/2-w/2;y=by+bh/2-h/2;if(el.parentNode)el.parentNode.style.transformOrigin=(x+F[0]*w)+'px '+(y+F[1]*h)+'px';}
 else if(kind==='v'){// 영상: 조각 상자를 덮되 눈·얼굴(C2V)을 상자 가운데로, 가장자리가 안 보이게 범위 제한
  const b=tb||L.box,bx=b[0]/100*vw,by=b[1]/100*vh,bw=(b[2]-b[0])/100*vw,bh=(b[3]-b[1])/100*vh,F=C2V[CH.w]||[.5,.5],s0=Math.max(bw/nw,bh/nh)*1.14,s=Math.min(s0*2.2,Math.max(s0,bw/(2*Math.max(.12,Math.min(F[0],1-F[0])-.02)*nw),bh/(2*Math.max(.12,Math.min(F[1],1-F[1])-.02)*nh))),mg=.03*Math.max(vw,vh);w=nw*s;h=nh*s; // 31차: 눈이 상자 가운데에 오도록 필요하면 더 확대
  x=clamp(bx+bw/2-F[0]*w,bx+bw-w+mg,bx-mg);y=clamp(by+bh/2-F[1]*h,by+bh-h+mg,by-mg);}
 else{const b=L.box,bx=b[0]/100*vw,by=b[1]/100*vh,bw=(b[2]-b[0])/100*vw,bh=(b[3]-b[1])/100*vh,s=Math.max(bw/nw,bh/nh)*1.04;w=nw*s;h=nh*s;x=bx+bw/2-w/2;y=by+bh/2-h/2;}
 el.style.width=w+'px';el.style.height=h+'px';el.style.left=x+'px';el.style.top=y+'px';}
function c2Show(){if(PRV.on)return;const L=c2Prep();if(!L)return;const el=$('cut2'),w=$('c2w');el.style.setProperty('--uc',U.col||'255,214,120');el.hidden=false;const tok=++C2.tok,ts=[...w.children];
 ts.forEach((t,i)=>{const T=L.T[i],me=t.firstChild.firstChild;if(C2.src[0]!=='v'){if(me.complete&&me.naturalWidth)c2Fit(me,L,C2.src[0]);}else{const go=()=>{c2Fit(me,L,'v',T.b);me.playbackRate=Math.min(2.5,Math.max(1,(me.duration||1.2)/(C2T/1000)));try{me.currentTime=0;}catch(_){}const pr=me.play();if(pr&&pr.catch)pr.catch(()=>{});};if(me.readyState>=1)go();else me.addEventListener('loadedmetadata',go,{once:true});}
  const d=T.d||0;if(t.animate){t.getAnimations&&t.getAnimations().forEach(a=>a.cancel());t.animate(T.k.map(f=>Object.assign({easing:'cubic-bezier(.25,.7,.35,1)'},f)),{duration:C2T-d,delay:d,fill:'both'});t.firstChild.animate(L.m.map(tr=>({transform:tr})),{duration:C2T,easing:'ease-out',fill:'both'});}});
 if(L.shk)setTimeout(()=>{if(C2.tok===tok&&U.on)G.shake=Math.max(G.shake,L.shk[1]);},L.shk[0]);
 setTimeout(()=>{if(C2.tok===tok)c2Hide();},C2T+60);}
function c2Hide(){const el=$('cut2');if(!el)return;C2.tok++;if(!el.hidden){el.hidden=true;for(const v of el.querySelectorAll('video'))v.pause();}}
function ultAct(dt){U.t+=dt;const t=U.t;if(U.imp>0)U.imp-=dt;if(U.lines>0)U.lines-=dt;U.dark=t<.25?lerp(.5,.32,t/.25):clamp(.32*(U.end-t)/.4,0,.32);
 while(U.ev.length&&U.ev[0][0]<=t){const e=U.ev.shift();e[1]();}
 if(U.tick)U.tick(dt,t);
 if(!P.hide&&Math.random()<.7)addP({kind:'mote',x:P.x+rnd(-.35,.35),y:P.y+rnd(-.2,.2),z:P.z+rnd(4,30),vx:0,vy:0,vz:rnd(40,90),g:0,dur:rnd(.4,.7),s:rnd(1.5,2.6),c:Math.random()<.6?U.col:'255,255,255'});
 // 31차: 장판형 필살기(U.free)는 판정이 시작되면 주인공을 풀어 줌 — 장판·연출은 그대로 이어짐
 if(U.free!=null&&t>=U.free&&P.st==='ult'){P.st='idle';P.t=0;P.z=0;P.hide=0;P.inv=.6;U.pose=null;}
 const held=P.st==='ult';
 if(held){for(const e of E)if(!e.dead&&!heavyE(e))e.stun=Math.max(e.stun,.25);P.inv=99;P.vx=P.vy=0;}
 if(t>=U.end){U.on=false;U.ph='';U.dark=0;U.tick=null;U.pose=null;U.lx=null;U.ov=null;U.post=null;U.free=null;eyeDom(false);if(held){P.st='idle';P.t=0;P.z=0;P.hide=0;P.inv=.6;}}}
function uAt(t,fn){U.ev.push([t,fn]);U.ev.sort((a,b)=>a[0]-b[0]);}
// ---- 도우미 ----
function uEn(R,x,y){x=x==null?P.x:x;y=y==null?P.y:y;return E.filter(e=>!e.dead&&!e.hide&&e.st!=='drop'&&Math.hypot(e.x-x,e.y-y)<R+e.r).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));}
function uHit(e,mul,tier,dx,dy,kb,launch){const cr=rollC(.15);HSRC='skill';hurtEnemy(e,S.atk*mul*(cr?1.8:1),dx||.01,dy||0,kb==null?3:kb,launch||0,.6,cr);hitSpark(e.x,e.y,e.z+18,cr,tier||'skill',e);return cr;}
// 그림 없이 피해만(범위)
function uDmg(x,y,R,mul,o){o=o||{};let any=0,cr=0;for(const e of uEn(R,x,y)){any=1;cr|=uHit(e,mul,o.tier||'skill',e.x-x,e.y-y,o.kb!=null?o.kb:6,o.launch||0);}if(any){feel(o.tier||'skill',!!cr);if(!o.quiet)sfx(cr?'crit':'hit');}if(o.prop!==false)propsInArea(x,y,R,q=>hitProp(q,2));return any;}
function uCircle(x,y,R,mul,col,o){o=o||{};col=col||'255,226,160';FX.push({k:'ring',x,y,R,t:0,dur:.35,c:col});sparks(x,y,14,10,col);uDmg(x,y,R,mul,o);G.shake=Math.max(G.shake,o.sh||6);uDRing(x,y,R*1.1,col,.4,3);uLight(x,y,col,R*1.3,.45);uPix(x,y,14,8,col);}
function uLine(x0,y0,x1,y1,w,mul,col,o){o=o||{};const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1;let any=0,cr=0;
 if(mul>0)for(const e of E){if(e.dead||e.hide||e.st==='drop')continue;const k=clamp(((e.x-x0)*dx+(e.y-y0)*dy)/(L*L),0,1);if(Math.hypot(e.x-x0-dx*k,e.y-y0-dy*k)>w+e.r)continue;any=1;cr|=uHit(e,mul,o.tier||'lunge',dx/L,dy/L,o.kb==null?3:o.kb,o.launch||0);}
 uFxLine(x0,y0,x1,y1,col||'255,214,120',o.wd||10,o.dur||.32,o.z||16,o.z1);if(any){feel(o.tier||'lunge',!!cr);sfx(cr?'crit':'hit');}}
function uSector(R,arc,mul,col,o){o=o||{};let any=0,cr=0;for(const e of E){if(e.dead||e.hide||e.st==='drop')continue;if(!inSector(e.x,e.y,P.x,P.y,P.face,R,arc,e.r))continue;any=1;cr|=uHit(e,mul,o.tier||'skill',e.x-P.x,e.y-P.y,o.kb==null?8:o.kb,o.launch||0);}
 FX.push({k:'slash',x:P.x,y:P.y,z:16,face:P.face,h0:-arc*1.1,h1:arc*1.1,e0:0,e1:0,R,t:0,act:.14,dur:.18,col:col||'255,226,160'});if(any){feel(o.tier||'skill',!!cr);sfx(cr?'crit':'hit');}G.shake=Math.max(G.shake,o.sh||8);}
// 화면에 보이는 범위의 약 70%(월드 좌표) 안 걸을 수 있는 점
function uPt(){const m=G.map,hw=W/2/ZOOM*.7,hh=H/2/ZOOM*.7;for(let i=0;i<40;i++){const w=scrToWorld(G.camX+rnd(-hw,hw),G.camY+rnd(-hh,hh)),x=clamp(w[0],1.2,m.w-1.2),y=clamp(w[1],1.2,m.h-1.2);if(walkable(x,y,.25))return[x,y];}return[P.x+rnd(-2,2),P.y+rnd(-2,2)];}
function uTg(n,R){const L=uEn(R||9).slice(0,n).map(e=>[e.x,e.y,e]);while(L.length<n){const p=uPt();L.push([p[0],p[1],null]);}return L;}
function uGhost(c){GH.push({x:P.x,y:P.y,z:P.z,face:P.face,pose:knightPose(P),t:0,dur:.3,c});}
function uMove(x,y,z){const n=5;for(let i=0;i<n;i++){const k=i/n;GH.push({x:lerp(P.x,x,k),y:lerp(P.y,y,k),z:lerp(P.z,z||0,k),face:P.face,pose:knightPose(P),t:0,dur:.26});}uSmear(P.x,P.y,P.z,x,y,z||0);P.x=x;P.y=y;P.z=z||0;}
// 벽까지의 거리(최대 M)
function uRayLen(x,y,a,M){let d=.3;while(d<M&&!solid(x+Math.cos(a)*d,y+Math.sin(a)*d))d+=.25;return d;}
// 남는 분신(잔상): 오래 남아 천천히 사라짐
function uClone(x,y,face,pose,c,dur){GH.push({x,y,z:0,face,pose,t:0,dur:dur||2,c,a:.9});}
// ---- 그림(월드) ----
function uFxLine(x0,y0,x1,y1,col,wd,dur,z,z1){FX.push({k:'u',t:0,dur,draw:f=>{const k=f.t/f.dur,a=iso(x0,y0,z),b=iso(x1,y1,z1==null?z:z1);ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 ln(a,b,wd*(1-k)+2,`rgba(${col},${.55*(1-k)})`);ln(a,b,wd*.35*(1-k)+1,`rgba(255,255,255,${1-k})`);ctx.restore();}});}
function uStarD(x,y,z,k,S0,col){const[sx,sy]=iso(x,y,z),s=S0*(.35+eOut(Math.min(1,k*2.4))),a=1-k;ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(${col},${.9*a})`;
 for(const[dx,dy,w]of[[1,0,2.4],[0,1,2.4],[.7,.7,1.2],[.7,-.7,1.2]]){ctx.beginPath();ctx.moveTo(sx-dx*s,sy-dy*s);ctx.lineTo(sx-dy*w,sy+dx*w);ctx.lineTo(sx+dx*s,sy+dy*s);ctx.lineTo(sx+dy*w,sy-dx*w);ctx.closePath();ctx.fill();}
 ctx.fillStyle=`rgba(255,255,255,${a})`;ctx.beginPath();ctx.arc(sx,sy,3.5*(1-k*.6),0,TAU);ctx.fill();ctx.restore();}
function uStar(x,y,z,S0,col,dur){FX.push({k:'u',t:0,dur:dur||.3,draw:f=>uStarD(x,y,z,f.t/f.dur,S0,col||'255,236,170')});}
function uCol(x,y,col,wd,dur){FX.push({k:'u',t:0,dur:dur||.35,draw:f=>{const k=f.t/f.dur,[sx,sy]=iso(x,y,0),w=wd*(1-k*.6);ctx.save();ctx.globalCompositeOperation='lighter';
 const g=ctx.createLinearGradient(0,sy-260,0,sy);g.addColorStop(0,`rgba(${col},0)`);g.addColorStop(1,`rgba(${col},${.85*(1-k)})`);ctx.fillStyle=g;ctx.fillRect(sx-w,sy-260,w*2,260);
 ctx.fillStyle=`rgba(255,255,255,${.9*(1-k)})`;ctx.fillRect(sx-w*.3,sy-260,w*.6,260);ctx.fillStyle=`rgba(${col},${.5*(1-k)})`;ctx.beginPath();ctx.ellipse(sx,sy,w*2.2,w*1.1,0,0,TAU);ctx.fill();ctx.restore();}});}
function uSwordD(x,y,z,a,al,glow){const[sx0,sy0]=iso(x,y,z),dx=Math.cos(a),dy=Math.sin(a),sx=sx0-dx*16,sy=sy0-dy*16;ctx.save();ctx.globalAlpha=al;ctx.lineCap='round';
 const tip=[sx+dx*22,sy+dy*22],g=[sx-dx*4,sy-dy*4],pm=[sx-dx*12,sy-dy*12];if(glow){ctx.globalCompositeOperation='lighter';ln(pm,tip,11,`rgba(255,214,120,${.3+.15*Math.sin(T*12+x)})`);ctx.globalCompositeOperation='source-over';}
 ln(g,tip,5,'#3b3e62');ln(g,tip,3,'#e6ecf7');ln([g[0]+dx*2,g[1]+dy*2],[tip[0]-dx*3,tip[1]-dy*3],1,'#ffffff');ln(pm,g,3.2,'#6a3a18');el(pm[0],pm[1],2,2,'#e8bb55');ln([g[0]-dy*6,g[1]+dx*6],[g[0]+dy*6,g[1]-dx*6],2.6,'#e8bb55');ctx.restore();}
// 번개 줄기
function uBoltArc(x0,y0,x1,y1,col,z0,z1){const pts=[],n=6;for(let i=0;i<=n;i++){const k=i/n,m=i&&i<n;pts.push([lerp(x0,x1,k)+(m?rnd(-.25,.25):0),lerp(y0,y1,k)+(m?rnd(-.25,.25):0),lerp(z0==null?24:z0,z1==null?4:z1,k)+(m?rnd(-8,8):0)]);}
 FX.push({k:'u',t:0,dur:.14,draw:f=>{const a=1-f.t/f.dur;ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.lineJoin='round';
  for(const[w,c]of[[4,`rgba(${col},${.55*a})`],[1.4,`rgba(255,255,255,${a})`]]){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();pts.forEach((p,i)=>{const q=iso(p[0],p[1],p[2]);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]);});ctx.stroke();}ctx.restore();}});}
// 마무리 일격: 임팩트 프레임(한 번 반전) + 집중선 + 고리 겹 + 빛기둥 + 큰 별 + 바닥 그을음 + 빛 조각
function uImpact(x,y,col,S0,z){S0=S0||1;col=col||U.col;z=z==null?20:z;U.imp=.06;U.lines=Math.max(U.lines,.5);U.lx=[x,y];
 for(let i=0;i<4;i++)FX.push({k:'ring',x,y,R:(1.3+i*1.2)*S0,t:-i*.06,dur:.5,c:i%2?'255,255,255':col});
 uCol(x,y,col,16*S0,.6);uStar(x,y,z,64*S0,col,.5);uStar(x,y,z,34*S0,'255,255,255',.3);uScorch(x,y,1.5*S0,col);
 for(let i=0;i<26;i++){const a=rnd(0,TAU),s=rnd(3,9)*S0;addP({kind:'tw',x,y,z:rnd(8,34),vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(40,170),g:140,dur:rnd(.5,.95),s:rnd(2.4,4.2),c:Math.random()<.5?col:'255,255,255'});}
 debris(x,y,10);G.flash=Math.max(G.flash,.5);G.hs=Math.max(G.hs,.12);G.shake=Math.max(G.shake,20);
 // 23차 도트 기법: 동적 조명·디더 고리 2겹·팔레트 순환 별·떨어지는 모래 파편·CRT 색수차
 uLight(x,y,col,4.2*S0,.8,1.2);uDRing(x,y,3.4*S0,col,.55,4);uDRing(x,y,2*S0,'255,255,255',.35,2);uPix(x,y,z,22,col,S0);uSand(x,y,26,col);U.ca=Math.max(U.ca||0,.2);}
// 바닥 그을음 + 빛나는 금(천천히 사라짐)
function uScorch(x,y,R,col,dur){const sd=Math.random()*99;FX.push({k:'ug',t:0,dur:dur||2.4,draw:f=>{const k=f.t/f.dur,a=1-eIn(k);gpBegin(0);
 ctx.fillStyle=`rgba(18,8,20,${.42*a})`;ctx.beginPath();ctx.ellipse(x,y,R,R*.9,0,0,TAU);ctx.fill();
 let s=sd;const rr=()=>{s=(s*9301+49297)%233280;return s/233280;};ctx.lineCap='round';
 for(let i=0;i<5;i++){let an=i/5*TAU+rr()*.8,px=x,py=y,r=0;ctx.beginPath();ctx.moveTo(px,py);while(r<R*(.55+rr()*.45)){r+=.2;an+=rr()*.6-.3;px=x+Math.cos(an)*r;py=y+Math.sin(an)*r;ctx.lineTo(px,py);}
  ctx.strokeStyle=`rgba(20,10,24,${.6*a})`;ctx.lineWidth=.06;ctx.stroke();const hot=Math.max(0,1-k*2.5);if(hot>0){ctx.strokeStyle=`rgba(${col},${.7*hot})`;ctx.lineWidth=.035;ctx.stroke();}}
 ctx.restore();}});}
// 발밑 마법진(회전하는 두 고리 + 육각별 + 눈금). fol이면 주인공을 따라감
function uRune(x,y,R,col,dur,fol){FX.push({k:'ug',t:0,dur,draw:f=>{const k=f.t/f.dur,cx=fol?P.x:x,cy=fol?P.y:y,s=R*eOut(Math.min(1,f.t/.3)),a=Math.min(1,(1-k)/.25);gpBegin(0);ctx.globalCompositeOperation='lighter';
 ctx.fillStyle=`rgba(${col},${.13*a})`;ctx.beginPath();ctx.arc(cx,cy,s,0,TAU);ctx.fill();
 ctx.strokeStyle=`rgba(${col},${.8*a})`;ctx.lineWidth=.06;ctx.beginPath();ctx.arc(cx,cy,s,0,TAU);ctx.stroke();ctx.lineWidth=.035;ctx.beginPath();ctx.arc(cx,cy,s*.8,0,TAU);ctx.stroke();
 const r0=f.t*1.6;for(const o of[0,PI_/3]){ctx.beginPath();for(let i=0;i<4;i++){const an=r0+o+i*TAU/3,px=cx+Math.cos(an)*s*.8,py=cy+Math.sin(an)*s*.8;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.stroke();}
 for(let i=0;i<24;i++){const an=-f.t*.9+i*TAU/24,r1=s*(i%3?1.05:1.14);ctx.beginPath();ctx.moveTo(cx+Math.cos(an)*s,cy+Math.sin(an)*s);ctx.lineTo(cx+Math.cos(an)*r1,cy+Math.sin(an)*r1);ctx.stroke();}
 ctx.strokeStyle=`rgba(255,255,255,${.5*a})`;ctx.lineWidth=.02;ctx.beginPath();ctx.arc(cx,cy,s*.42,0,TAU);ctx.stroke();ctx.restore();}});}
// 각성 기운: 주인공 등 뒤로 타오르는 먹빛 + 빛 불꽃(깊이는 주인공 바로 뒤)
function uAura(){FX.push({k:'uL',t:0,dur:U.end||3,dy:()=>P.y-.03,draw:f=>{if(P.hide||!U.on)return;const[sx,sy]=iso(P.x,P.y,P.z),a=Math.min(1,f.t/.2)*clamp((f.dur-f.t)/.3,0,1),col=U.col;ctx.save();
 for(let i=0;i<5;i++){const ph=T*6+i*1.7,w=9+i*2.2,h=(48+i*9)*(1+.12*Math.sin(ph*1.3)),ox=Math.sin(ph)*4+(i-2)*3;ctx.fillStyle=`rgba(30,12,46,${.22*a})`;ctx.beginPath();ctx.moveTo(sx-w-2,sy-4);ctx.quadraticCurveTo(sx+ox-w*.6,sy-h*.55,sx+ox*1.6,sy-h-8);ctx.quadraticCurveTo(sx+ox+w*.6,sy-h*.55,sx+w+2,sy-4);ctx.closePath();ctx.fill();}
 ctx.globalCompositeOperation='lighter';
 for(let i=0;i<4;i++){const ph=T*8+i*2.3,w=7+i*1.6,h=(38+i*8)*(1+.15*Math.sin(ph*1.7)),ox=Math.sin(ph)*3+(i-1.5)*3;ctx.fillStyle=`rgba(${col},${.22*a})`;ctx.beginPath();ctx.moveTo(sx-w,sy-2);ctx.quadraticCurveTo(sx+ox-w*.5,sy-h*.55,sx+ox*1.4,sy-h);ctx.quadraticCurveTo(sx+ox+w*.5,sy-h*.55,sx+w,sy-2);ctx.closePath();ctx.fill();}
 ctx.restore();}});}
// 하늘에서 내리꽂히는 공격: 짧은 경고 원 → 꼬리를 끌며 떨어짐 → 착지(빛기둥·고리·불꽃·그을음, stick이면 꽂혀 남음)
function uFall(x,y,t0,o){const fall=o.fall||.22,z0=o.z0||300,sx=o.sl?o.sl[0]:.6,sy=o.sl?o.sl[1]:-.3,R=o.R||1;
 uAt(t0,()=>{const tg=o.warn===false?null:addTG({type:'circle',x,y,r:R,dur:fall,ally:1});
  FX.push({k:'u',t:0,dur:fall,draw:f=>{const k=eIn(Math.min(1,f.t/f.dur)),k0=Math.max(0,k-.35);uFallD(o.kind,x+sx*(1-k)*2,y+sy*(1-k)*2,z0*(1-k),x+sx*(1-k0)*2,y+sy*(1-k0)*2,z0*(1-k0),o.col);}});
  uAt(U.t+fall,()=>{if(tg)tg.dead=true;uLand(x,y,o);});});}
function uFallD(kind,x,y,z,qx,qy,qz,col){const p=iso(x,y,z),q=iso(qx,qy,qz),dx=p[0]-q[0],dy=p[1]-q[1],L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L;ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 if(kind==='shell'){ln(q,p,7,`rgba(${col},.35)`);ln([p[0]-ux*18,p[1]-uy*18],p,4,'rgba(255,220,150,.85)');ctx.globalCompositeOperation='source-over';el(p[0],p[1],4.4,4.4,'#2f3050');el(p[0]-1.3,p[1]-1.5,1.5,1.5,'#93a0c4');}
 else if(kind==='arrow'){ln(q,p,3,`rgba(${col},.5)`);ln([p[0]-ux*14,p[1]-uy*14],p,1.4,'rgba(255,255,255,.95)');ctx.fillStyle='rgba(255,255,230,1)';ctx.beginPath();ctx.moveTo(p[0]+ux*5,p[1]+uy*5);ctx.lineTo(p[0]-uy*2.6,p[1]+ux*2.6);ctx.lineTo(p[0]+uy*2.6,p[1]-ux*2.6);ctx.fill();}
 else if(kind==='spear'){ln(q,p,9,`rgba(${col},.3)`);const b=[p[0]-ux*36,p[1]-uy*36];ln(b,p,4.4,`rgba(${col},.95)`);ln(b,p,1.6,'rgba(255,255,255,1)');ctx.fillStyle='rgba(230,250,255,1)';ctx.beginPath();ctx.moveTo(p[0]+ux*10,p[1]+uy*10);ctx.lineTo(p[0]-uy*4.4,p[1]+ux*4.4);ctx.lineTo(p[0]+uy*4.4,p[1]-ux*4.4);ctx.fill();}
 else{ln(q,p,18,`rgba(${col},.4)`);ln(q,p,6,'rgba(255,255,255,.75)');ctx.restore();uStarD(x,y,z,.25,34,col);return;}
 ctx.restore();}
function uLand(x,y,o){const col=o.col,R=o.R||1;uCol(x,y,col,o.cw||6,.3);FX.push({k:'ring',x,y,R:R*1.1,t:0,dur:.3,c:col});FX.push({k:'ring',x,y,R:R*.55,t:0,dur:.2,c:'255,255,255'});
 for(let i=0;i<(o.sp||6);i++){const a=rnd(0,TAU),s=rnd(2,6);addP({kind:'spark',x,y,z:4,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(60,200),g:500,dur:rnd(.15,.28),c:col});}
 if(o.deb)debris(x,y,o.deb);if(o.smoke)smoke(x,y,3);if(Math.random()<(o.scorch==null?.3:o.scorch))uScorch(x,y,R*.7,col,1.2);
 uDmg(x,y,R,o.mul||1,{tier:o.tier||'heavy',quiet:1,kb:o.kb||4,launch:o.launch||0});
 G.shake=Math.max(G.shake,o.sh||5);G.flash=Math.max(G.flash,.04);if(o.snd)sfx(o.snd);
 if(o.stick){const s={x,y,al:1,ph:Math.random()*6};o.stick.push(s);FX.push({k:'uL',t:0,dur:o.stickDur||3,dy:()=>s.y,draw:()=>{if(s.al>0)uSpearD(s.x,s.y,s.al,col,s.ph);}});}
 uLight(x,y,col,R*1.6,.32,.8);if(Math.random()<.5)uPix(x,y,8,4,col);if(o.fin)o.fin(x,y);}
// 폭발 그림만(멈춤·소리 없음): 고리 둘 + 불꽃 + 불빛 덩이 + 연기 조금
function uBoomFx(x,y,R,col){FX.push({k:'ring',x,y,R:R*1.05,t:0,dur:.3,c:col});FX.push({k:'ring',x,y,R:R*.55,t:0,dur:.2,c:'255,255,255'});sparks(x,y,10,8,col);
 for(let i=0;i<5;i++){const a=rnd(0,TAU),r=rnd(0,R*.5);addP({kind:'glow',x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,z:rnd(4,20),vx:0,vy:0,vz:rnd(20,60),g:0,dur:rnd(.25,.4),s:rnd(6,11)*R,c:i%2?col:'255,236,190'});}dust(x,y,3,1.2);G.shake=Math.max(G.shake,4);uLight(x,y,col,R*1.7,.35);uDRing(x,y,R*1.2,col,.32,2);}
// 땅에 꽂혀 빛나는 창
function uSpearD(x,y,al,col,ph){const[gx,gy]=iso(x,y,0),tx=gx+9,ty=gy-34,pu=.6+.4*Math.sin(T*10+ph);ctx.save();ctx.globalAlpha=al;ctx.lineCap='round';ctx.globalCompositeOperation='lighter';
 ln([gx,gy],[tx,ty],8,`rgba(${col},${.25*pu})`);ln([gx,gy],[tx,ty],3.4,`rgba(${col},.95)`);ln([gx,gy],[tx,ty],1.3,'rgba(255,255,255,1)');ln([tx-5,ty+4],[tx+3,ty+6],2,`rgba(${col},.9)`);
 ctx.fillStyle=`rgba(${col},${.35*pu})`;ctx.beginPath();ctx.ellipse(gx,gy,9,4,0,0,TAU);ctx.fill();ctx.restore();}
// 거대 볼트가 날아감(복셀 모델 + 꼬리)
function uBolt(x0,y0,x1,y1,z,dur,col,id){id=id||'gbolt';const a=Math.atan2(y1-y0,x1-x0);FX.push({k:'u',t:0,dur,draw:f=>{const k=Math.min(1,f.t/f.dur),x=lerp(x0,x1,k),y=lerp(y0,y1,k);ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 const p=iso(x,y,z),q=iso(lerp(x0,x1,Math.max(0,k-.5)),lerp(y0,y1,Math.max(0,k-.5)),z);ln(q,p,12,`rgba(${col},.4)`);ln(q,p,3,'rgba(255,255,255,.85)');ctx.restore();for(const[d,al]of[[.24,.25],[.12,.5]])if(k-d>0)SS.draw(id,lerp(x0,x1,k-d),lerp(y0,y1,k-d),z-4,a,al);SS.draw(id,x,y,z-4,a);}});}
// 거신 그림자(ref6 느낌, 대검사 모으기): 주인공 뒤로 거대한 먹빛 거인이 대검을 치켜들었다가 함께 내리찍음
function uGiant(gi){const s=gi.s;if(s<.03)return;const al=Math.min(1,s*1.4)*clamp((3.5-U.t)/.45,0,1);if(al<=0)return;const[bx,by0]=iso(P.x,P.y,0),by=by0-8,col=U.col,sw=gi.sw||0;ctx.save();
 const sh=[bx-48*s,by-96*s],sh2=[bx+48*s,by-96*s],hd=[bx,by-128*s];
 const ang=sw<1?lerp(-PI_/2-.35,-PI_/2-.55,sw):lerp(-PI_/2-.55,PI_/2-.25,eIn(Math.min(1,sw-1))),hx=bx+(sw<1?0:Math.cos(ang)*14*s),hy=by-(sw<1?150:150-110*eIn(Math.min(1,sw-1)))*s,L=150*s,tip=[hx+Math.cos(ang)*L,hy+Math.sin(ang)*L];
 ctx.fillStyle=`rgba(20,8,30,${.7*al})`;ctx.strokeStyle=`rgba(20,8,30,${.7*al})`;ctx.lineCap='round';
 ctx.lineWidth=20*s;ctx.beginPath();ctx.moveTo(sh[0],sh[1]);ctx.lineTo(hx-6*s,hy+8*s);ctx.moveTo(sh2[0],sh2[1]);ctx.lineTo(hx+6*s,hy+8*s);ctx.stroke();
 const bw=15*s,mx2=hx+Math.cos(ang)*L*.78,my2=hy+Math.sin(ang)*L*.78;ctx.beginPath();ctx.moveTo(hx-Math.sin(ang)*bw,hy+Math.cos(ang)*bw);ctx.lineTo(mx2-Math.sin(ang)*bw,my2+Math.cos(ang)*bw);ctx.lineTo(tip[0],tip[1]);ctx.lineTo(mx2+Math.sin(ang)*bw,my2-Math.cos(ang)*bw);ctx.lineTo(hx+Math.sin(ang)*bw,hy-Math.cos(ang)*bw);ctx.closePath();ctx.fill();
 ctx.lineWidth=6*s;ctx.beginPath();ctx.moveTo(hx-Math.sin(ang)*bw*1.9,hy+Math.cos(ang)*bw*1.9);ctx.lineTo(hx+Math.sin(ang)*bw*1.9,hy-Math.cos(ang)*bw*1.9);ctx.stroke();
 ctx.beginPath();ctx.moveTo(bx-20*s,by-14*s);ctx.lineTo(sh[0]-6*s,sh[1]);ctx.lineTo(bx-22*s,by-114*s);ctx.lineTo(bx+22*s,by-114*s);ctx.lineTo(sh2[0]+6*s,sh2[1]);ctx.lineTo(bx+20*s,by-14*s);ctx.closePath();ctx.fill();
 ctx.beginPath();ctx.arc(hd[0],hd[1],15*s,0,TAU);ctx.fill();ctx.beginPath();ctx.moveTo(hd[0]-10*s,hd[1]-8*s);ctx.lineTo(hd[0]-24*s,hd[1]-30*s);ctx.lineTo(hd[0]-4*s,hd[1]-13*s);ctx.moveTo(hd[0]+10*s,hd[1]-8*s);ctx.lineTo(hd[0]+24*s,hd[1]-30*s);ctx.lineTo(hd[0]+4*s,hd[1]-13*s);ctx.fill();
 for(let i=0;i<7;i++){const ph=T*3+i*1.9,x0=bx+(i-3)*14*s,y0=by-(30+((i*37)%70))*s;ctx.lineWidth=(5-i%3)*s;ctx.beginPath();ctx.moveTo(x0,y0);ctx.quadraticCurveTo(x0+Math.sin(ph)*26*s,y0-20*s,x0+Math.sin(ph*1.3)*40*s,y0-46*s);ctx.stroke();}
 ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgba(${col},${.5*al})`;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(sh[0]-6*s,sh[1]);ctx.lineTo(bx-22*s,by-114*s);ctx.moveTo(sh2[0]+6*s,sh2[1]);ctx.lineTo(bx+22*s,by-114*s);ctx.stroke();
 for(const e of[-1,1]){ctx.beginPath();ctx.moveTo(hx+e*Math.sin(ang)*bw,hy-e*Math.cos(ang)*bw);ctx.lineTo(mx2+e*Math.sin(ang)*bw,my2-e*Math.cos(ang)*bw);ctx.lineTo(tip[0],tip[1]);ctx.strokeStyle=`rgba(${col},${.75*al})`;ctx.lineWidth=2;ctx.stroke();}
 ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(tip[0],tip[1]);ctx.strokeStyle=`rgba(255,255,255,${.5*al})`;ctx.lineWidth=1;ctx.stroke();
 ctx.fillStyle=`rgba(255,110,70,${al})`;for(const e of[-1,1]){ctx.beginPath();ctx.ellipse(hd[0]+e*6*s,hd[1]+1*s,3.4*s,1.6*s,e*.25,0,TAU);ctx.fill();}
 ctx.strokeStyle=`rgba(${col},${(.5+.4*Math.sin(T*14))*al})`;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(bx,by-92*s);ctx.lineTo(bx-9*s,by-78*s);ctx.lineTo(bx+4*s,by-66*s);ctx.lineTo(bx-6*s,by-50*s);ctx.moveTo(bx-9*s,by-78*s);ctx.lineTo(bx-20*s,by-84*s);ctx.moveTo(bx+4*s,by-66*s);ctx.lineTo(bx+16*s,by-70*s);ctx.stroke();
 ctx.fillStyle=`rgba(255,255,255,${(.6+.4*Math.sin(T*20))*al})`;ctx.beginPath();ctx.arc(bx-3*s,by-74*s,3*s,0,TAU);ctx.fill();ctx.restore();}
// 비단 나비 날개(채찍술사 여): 등 뒤로 큰 날개가 펄럭임
function uWings(f){if(P.hide)return;const[sx,sy]=iso(P.x,P.y,P.z+30),k=Math.min(1,f.t/.3)*clamp((f.dur-f.t)/.4,0,1),fl=Math.sin(T*9)*.18;ctx.save();ctx.globalCompositeOperation='lighter';
 for(const s of[-1,1]){ctx.save();ctx.translate(sx,sy);ctx.scale(s,1);ctx.rotate(-.15+fl);
  ctx.fillStyle=`rgba(168,138,230,${.45*k})`;ctx.beginPath();ctx.moveTo(2,0);ctx.bezierCurveTo(30,-52,82,-48,76,-12);ctx.bezierCurveTo(70,6,30,8,2,4);ctx.fill();
  ctx.fillStyle=`rgba(244,166,184,${.45*k})`;ctx.beginPath();ctx.moveTo(2,4);ctx.bezierCurveTo(36,10,58,30,40,48);ctx.bezierCurveTo(24,58,8,30,2,8);ctx.fill();
  ctx.strokeStyle=`rgba(255,255,255,${.6*k})`;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(4,0);ctx.quadraticCurveTo(40,-30,72,-16);ctx.moveTo(4,4);ctx.quadraticCurveTo(30,24,38,44);ctx.stroke();
  ctx.fillStyle=`rgba(255,240,255,${.8*k})`;ctx.beginPath();ctx.arc(52,-22,4,0,TAU);ctx.arc(28,26,3,0,TAU);ctx.fill();ctx.restore();}
 ctx.restore();}
// 어두워짐(주인공 둘레만 밝게) + 기 모임 고리 + 컷씬 띠 + 집중선
function ultOverlay(ox,oy,psx,psy){
 if(U.dark>0){const cx=ox+psx*WS,cy=oy+(psy-16)*WS,g=lctx.createRadialGradient(cx,cy,10,cx,cy,Math.max(LW,LH)*.6);
  g.addColorStop(0,`rgba(8,4,16,0)`);g.addColorStop(.3,`rgba(8,4,16,${U.dark*.7})`);g.addColorStop(1,`rgba(8,4,16,${U.dark})`);lctx.fillStyle=g;lctx.fillRect(0,0,LW,LH);
  if(U.ph==='gather'){const k=U.t/.5,r=lerp(52,4,eIn(k));lctx.save();lctx.globalCompositeOperation='lighter';lctx.strokeStyle=`rgba(${U.col},${.4+.6*k})`;lctx.lineWidth=1+2*k;lctx.beginPath();lctx.arc(cx,cy,r,0,TAU);lctx.stroke();
   lctx.strokeStyle=`rgba(255,255,255,${.3*k})`;lctx.beginPath();lctx.arc(cx,cy,r*1.5,0,TAU);lctx.stroke();lctx.restore();}}
 if(U.ph==='gather')uMeta(ox+psx*WS,oy+(psy-16)*WS,clamp(U.t/.5,0,1));
 if(U.ph==='cut'&&U.band&&!(U.d&&U.d.cut==='full'))uBand();
 if(G.bu&&G.bu.ph!=='act'){const b=G.bu,e=b.e,[bx,by]=iso(e.x,e.y,e.z+50),cx=ox+bx*WS,cy=oy+by*WS,dk=b.ph==='stop'?.35*Math.min(1,b.t/.2):b.ph==='cut'?.55:.6,g=lctx.createRadialGradient(cx,cy,14,cx,cy,Math.max(LW,LH)*.62);
  g.addColorStop(0,'rgba(8,4,16,0)');g.addColorStop(.32,`rgba(8,4,16,${dk*.6})`);g.addColorStop(1,`rgba(8,4,16,${dk})`);lctx.fillStyle=g;lctx.fillRect(0,0,LW,LH);
  if(b.ph==='gather'){const k=clamp(b.t/.8,0,1),r=lerp(70,6,eIn(k));lctx.save();lctx.globalCompositeOperation='lighter';lctx.strokeStyle=`rgba(${b.col},${.35+.6*k})`;lctx.lineWidth=1+2*k;lctx.beginPath();lctx.arc(cx,cy,r,0,TAU);lctx.stroke();lctx.strokeStyle=`rgba(255,255,255,${.3*k})`;lctx.beginPath();lctx.arc(cx,cy,r*1.6,0,TAU);lctx.stroke();lctx.restore();}
  if(b.ph==='cut'&&b.band)uBand(b);}
 if(U.on&&U.ov)U.ov(ox,oy,psx,psy);
 for(const s of USUM)if(s.ov)s.ov(s);
 if(U.lines>0)uLines(ox,oy,psx,psy);}
// 컷씬 띠: 화면을 가로지르는 어두운 사선 띠 + 미끄러지는 속도선 + 색 테두리(DOM 일러스트 뒤)
function uBand(o){o=o||U;const[y0,h,side]=o.band,k=clamp(o.t/UCUT,0,1),op=eOut(Math.min(1,k/.1))*(k>.84?Math.max(0,(1-k)/.16):1),s=LW*.07,dir=side==='l'?1:-1,col=o.col,yc=y0+h/2,hh=h/2*op;if(hh<1)return;
 const quad=(a,b)=>{lctx.beginPath();lctx.moveTo(0,yc-a+s);lctx.lineTo(LW,yc-a-s);lctx.lineTo(LW,yc+b-s);lctx.lineTo(0,yc+b+s);lctx.closePath();};
 lctx.save();quad(hh+3,hh+3);lctx.fillStyle=`rgba(${col},.9)`;lctx.fill();quad(hh,hh);lctx.fillStyle='rgba(12,6,20,.92)';lctx.fill();lctx.clip();
 lctx.globalCompositeOperation='lighter';for(let i=0;i<34;i++){const r1=(i*.618)%1,r2=(i*.377+.21)%1,len=18+r2*70,sp=(260+r1*520)*dir,yy=yc-hh+r1*hh*2,xx=((r2*LW*3+o.t*sp)%(LW+len)+LW+len)%(LW+len)-len;
  lctx.fillStyle=i%3?`rgba(255,255,255,${.18+.25*r2})`:`rgba(${col},${.5+.3*r1})`;lctx.fillRect(Math.round(xx),Math.round(yy+(xx/LW)*(-2*s)+s),Math.round(len),i%5?1:2);}
 const g=lctx.createLinearGradient(0,0,LW,0);g.addColorStop(side==='l'?0:1,`rgba(${col},.45)`);g.addColorStop(.6,`rgba(${col},0)`);lctx.fillStyle=g;lctx.fillRect(0,yc-hh-s,LW,hh*2+s*2);lctx.globalCompositeOperation='source-over';lctx.fillStyle='rgba(0,0,0,.22)';for(let yy=Math.round(yc-hh-s);yy<yc+hh+s;yy+=2)lctx.fillRect(0,yy,LW,1);lctx.restore();
 lctx.save();lctx.strokeStyle='#ffffff';lctx.lineWidth=1;quad(hh,hh);lctx.stroke();lctx.restore();}
// 집중선(만화식): 화면 가장자리에서 가운데로 모이는 쐐기 선(매 프레임 다시 뽑아 깜빡임)
function uLines(ox,oy,psx,psy){const k=Math.min(1,U.lines/.25),c=U.lx?iso(U.lx[0],U.lx[1],16):[psx,psy-16],cx=ox+c[0]*WS,cy=oy+c[1]*WS,R=Math.hypot(LW,LH);lctx.save();
 for(let i=0;i<48;i++){const a=rnd(0,TAU),r0=rnd(.3,.5)*Math.min(LW,LH),w=rnd(1,3.4),ca=Math.cos(a),sa=Math.sin(a);lctx.fillStyle=i%3?`rgba(255,255,255,${.5*k})`:`rgba(${U.col},${.65*k})`;
  lctx.beginPath();lctx.moveTo(cx+ca*R-sa*w,cy+sa*R+ca*w);lctx.lineTo(cx+ca*r0,cy+sa*r0);lctx.lineTo(cx+ca*R+sa*w,cy+sa*R-ca*w);lctx.closePath();lctx.fill();}
 lctx.restore();}
// 임팩트 프레임: 아주 짧게 화면 색 반전
function uImpFrame(){if(U.imp>0){lctx.save();lctx.setTransform(1,0,0,1,0,0);lctx.globalCompositeOperation='difference';lctx.fillStyle='#ffffff';lctx.fillRect(0,0,LW,LH);lctx.restore();}}
// 필살기 자세
const UPOSE={raise:o=>Object.assign(o,{swH:0,swE:1.45,hF:.06,hS:.04,hZ:33,glow:1}),thrust:o=>Object.assign(o,{swH:0,swE:.05,hF:.44,hS:.08,hZ:18,lean:10,glow:1,stF:.26}),
 slash:o=>Object.assign(o,{swH:Math.sin(T*38)*1.6,swE:.05,hS:.2,hF:.2,hZ:17,glow:1,lean:6}),spin:o=>Object.assign(o,{swH:1.55,swE:-.05,hS:.24,hF:.12,hZ:16,glow:1}),
 aim:o=>Object.assign(o,{swH:0,swE:.04,hF:.3,hS:.12,hZ:20}),up:o=>Object.assign(o,{swH:0,swE:1.3,hF:.12,hS:.08,hZ:26}),
 slam:o=>Object.assign(o,{swH:0,swE:-.6,hF:.36,hS:.04,hZ:10,lean:7,glow:1,sqy:.88,sqx:1.12}),
 punch:o=>{const a=Math.abs(Math.sin(T*55)),b=Math.abs(Math.cos(T*55));Object.assign(o,{swH:0,swE:.1,hF:.15+.3*a,hS:.1,hZ:22,oh:[.15+.3*b,-.1,22],glow:1,lean:5});},
 cry:o=>Object.assign(o,{swH:1.7,swE:.35,hZ:24,lean:-3,glow:1,oh:[.06,-.34,25]}),
 // 20차: 모으기(웅크리고 대검을 낮게 뒤로) · 대형 무기 들기(두 손 앞, 자기 무기 숨김)
 charge:o=>{const j=Math.sin(T*50)*.4;Object.assign(o,{swH:2.3,swE:-.25,hF:-.04,hS:.2,hZ:12+j,lean:-4,glow:1,sqy:.88,sqx:1.1,bob:-2});},
 hold:o=>Object.assign(o,{swH:0,swE:0,hF:.32,hS:.1,hZ:14,oh:[.3,-.12,14],noW:1,lean:-3,glow:1})};
// ================= 21차: 필살기마다 구조를 다르게 — 화면 기준 도우미 · 소환(필살기가 끝나도 남아 싸우는 것) · 붓글씨 =================
// 보이는 화면(미리보기 창이면 그 칸) [x, y, 폭, 높이] — 저해상도 캔버스(lctx) 픽셀
function uView(){if(PRV.on){const c=$('skC');if(c&&c.width)return[Math.round(LW/2-c.width/2),Math.round(LH/2-c.height/2),c.width,c.height];}return[0,0,LW,LH];}
function w2l(x,y,z){const[sx,sy]=iso(x,y,z||0);return[CAMO[0]+sx*WS,CAMO[1]+sy*WS];}
function l2w(lx,ly){return scrToWorld((lx-CAMO[0])/WS,(ly-CAMO[1])/WS);}
function uOnScr(e,m){const[x,y]=w2l(e.x,e.y,0),[vx,vy,vw,vh]=uView();m=m==null?2:m;return x>vx-m&&x<vx+vw+m&&y>vy-m&&y<vy+vh+m+12;}
function uScrEn(){return E.filter(e=>!e.dead&&!e.hide&&e.st!=='drop'&&uOnScr(e));}
// 가장 센 적: 보스 → 최대 체력 큰 순 → 가까운 순
function uStrong(R){const L=uEn(R||10);if(!L.length)return null;return L.slice().sort((a,b)=>((b.type==='boss')-(a.type==='boss'))||(b.max-a.max)||(Math.hypot(a.x-P.x,a.y-P.y)-Math.hypot(b.x-P.x,b.y-P.y)))[0];}
// 화면 각도 → 월드 방향(단위 벡터)
function uWDir(a){const x=Math.cos(a)/TX,y=Math.sin(a)/TY,l=Math.hypot(x,y)||1;return[x/l,y/l];}
// 걸을 수 있는 가까운 자리
function uWalk(x,y){const m=G.map;x=clamp(x,1.1,m.w-1.1);y=clamp(y,1.1,m.h-1.1);if(walkable(x,y,.2))return[x,y];for(let k=1;k<=14;k++){const a=k*2.4,r=k*.22,qx=x+Math.cos(a)*r,qy=y+Math.sin(a)*r;if(walkable(qx,qy,.2))return[qx,qy];}return[P.x,P.y];}
// 화면 기준 십자별
function uStarL(x,y,S,col,a){a=a==null?1:a;const g=lctx;g.save();g.globalCompositeOperation='lighter';g.fillStyle=`rgba(${col},${.9*a})`;
 for(const[dx,dy,w]of[[1,0,1.6],[0,1,1.6],[.7,.7,.8],[.7,-.7,.8]]){g.beginPath();g.moveTo(x-dx*S,y-dy*S);g.lineTo(x-dy*w,y+dx*w);g.lineTo(x+dx*S,y+dy*S);g.lineTo(x+dy*w,y-dx*w);g.closePath();g.fill();}
 g.fillStyle=`rgba(255,255,255,${a})`;g.beginPath();g.arc(x,y,2,0,TAU);g.fill();g.restore();}
// 소환물: USUM(매 프레임 tick, 화면 그림 ov) · UQ(소환물 전용 시간표, USC = 소환 시계). 소환물 피해는 타격 멈춤을 짧게(SUMF)
var USUM=[],USC=0,SUMF=false;const UQ=[];
function uLater(d,fn){UQ.push([USC+d,fn]);}
function sumTick(dt){USC+=dt;for(let i=0;i<UQ.length;i++)if(UQ[i][0]<=USC){const f=UQ[i][1];UQ.splice(i--,1);SUMF=true;try{f();}finally{SUMF=false;}}
 for(const s of USUM){s.t+=dt;if(s.tick){SUMF=true;try{s.tick(dt,s);}finally{SUMF=false;}}if(s.t>=s.dur)s.dead=1;}if(USUM.some(s=>s.dead))USUM=USUM.filter(s=>!s.dead);}
// 멈춘 세계 사진(색 빠지고 푸르스름하게)
function uSnap(v){const c=document.createElement('canvas');c.width=v[2];c.height=v[3];const g=c.getContext('2d');g.drawImage(LC,v[0],v[1],v[2],v[3],0,0,v[2],v[3]);
 const id=g.getImageData(0,0,v[2],v[3]),d=id.data;for(let i=0;i<d.length;i+=4){const l=d[i]*.3+d[i+1]*.59+d[i+2]*.11;d[i]=l*.8+8;d[i+1]=l*.86+12;d[i+2]=Math.min(255,l*.96+28);}g.putImageData(id,0,0);return c;}
// 붓글씨 획(0~1 칸 좌표, 획 순서대로) — 刹那千打(찰나천타): 찰나에 천 번 친다
const HJ={
 '刹':[[[.40,.06],[.12,.33]],[[.12,.08],[.46,.34]],[[.05,.46],[.58,.43]],[[.32,.34],[.32,.95],[.25,.88]],[[.29,.57],[.06,.80]],[[.37,.60],[.56,.77]],[[.71,.20],[.71,.68]],[[.89,.06],[.89,.95],[.79,.88]]],
 '那':[[[.07,.12],[.52,.12],[.48,.86],[.40,.80]],[[.10,.38],[.50,.37]],[[.03,.60],[.57,.59]],[[.26,.14],[.25,.62],[.07,.92]],[[.65,.09],[.91,.10],[.76,.33],[.95,.50],[.80,.64]],[[.65,.09],[.65,.97]]],
 '千':[[[.66,.07],[.28,.24]],[[.08,.47],[.92,.43]],[[.50,.20],[.50,.97]]],
 '打':[[[.04,.32],[.40,.29]],[[.22,.06],[.22,.88],[.13,.81]],[[.04,.68],[.42,.52]],[[.46,.19],[.95,.17]],[[.72,.19],[.72,.93],[.60,.85]]]};
// 붓으로 쓰기: k = 0~1(획마다 차례로), 시작은 눌러 굵고 끝은 가늘게, 흰 테두리 → 먹
function uBrush(g,str,x,y,S,k,a){const n=str.length;g.save();g.globalAlpha=a==null?1:a;
 for(const pass of[0,1]){g.fillStyle=pass?'#14121f':'#fbf5ea';
  for(let s=0;s<n;s++){const kk=clamp(k*n-s,0,1);if(kk<=0)break;const pts=str[s],seg=[];let L=0;
   for(let i=1;i<pts.length;i++){const l=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);seg.push(l);L+=l;}
   const lim=L*eOut(kk),N=Math.max(8,Math.ceil(L*S/1.1));
   for(let j=0;j<=N;j++){const d=j/N*L;if(d>lim)break;let r=d,i=0;while(i<seg.length-1&&r>seg[i]){r-=seg[i];i++;}const q=Math.min(1,seg[i]?r/seg[i]:0),px=lerp(pts[i][0],pts[i+1][0],q),py=lerp(pts[i][1],pts[i+1][1],q),u=d/L;
    const w=S*.072*(u<.08?1.3:1)*(u>.62?1-(u-.62)/.38*.62:1)+(pass?0:1.3);g.beginPath();g.arc(x+px*S,y+py*S,Math.max(.6,w),0,TAU);g.fill();}
   if(pass&&kk>=1){const e=pts[0];g.fillRect(Math.round(x+e[0]*S-S*.1),Math.round(y+e[1]*S+S*.03),1,1);}}}
 g.restore();}
// 찢긴 발톱 자국(화면 기준): fresh = 막 할퀸 빛, 아니면 남은 붉은 상처
function uTear(g,x0,y0,x1,y1,W,a,sd,fresh){const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,N=16;
 const path=sc=>{g.beginPath();for(let i=0;i<=N;i++){const k=i/N,w=W*sc*Math.sin(k*PI_)*(.72+.28*Math.sin(i*2.7+sd));const x=x0+dx*k+nx*w,y=y0+dy*k+ny*w;i?g.lineTo(x,y):g.moveTo(x,y);}
  for(let i=N;i>=0;i--){const k=i/N,w=W*sc*.55*Math.sin(k*PI_)*(.8+.2*Math.cos(i*3.1+sd));g.lineTo(x0+dx*k-nx*w,y0+dy*k-ny*w);}g.closePath();};
 g.save();if(fresh){g.globalCompositeOperation='lighter';g.fillStyle=`rgba(255,70,90,${.55*a})`;path(1.9);g.fill();g.fillStyle=`rgba(255,170,170,${.8*a})`;path(1);g.fill();g.fillStyle=`rgba(255,255,255,${a})`;path(.45);g.fill();}
 else{g.fillStyle=`rgba(40,6,16,${.8*a})`;path(1);g.fill();g.globalCompositeOperation='lighter';g.fillStyle=`rgba(255,80,96,${.45*a})`;path(.4);g.fill();}
 g.restore();}
// 초승달 칼날(월드, 꼬리 잔상)
function uMoonD(b){const col='190,240,255';ctx.save();ctx.globalCompositeOperation='lighter';
 ctx.fillStyle='rgba(143,227,255,.1)';{const p=b.tr[0];if(p){const[sx,sy]=iso(p[0],p[1],18);ctx.beginPath();ctx.arc(sx,sy,24,0,TAU);ctx.fill();}}
 b.tr.forEach((p,i)=>{const[sx,sy]=iso(p[0],p[1],18),a=(1-i/b.tr.length)*(i?.35:1),r=21-i*1.4,rot=T*22+b.i*1.3-i*.5;ctx.save();ctx.translate(sx,sy);ctx.rotate(rot);
  ctx.fillStyle=i?`rgba(${col},${a})`:`rgba(${col},.55)`;ctx.beginPath();ctx.arc(0,0,r,-1.9,1.9);ctx.arc(r*.42,0,r*.8,1.75,-1.75,true);ctx.closePath();ctx.fill();
  if(!i){ctx.fillStyle='rgba(255,255,255,.95)';ctx.beginPath();ctx.arc(0,0,r*.82,-1.7,1.7);ctx.arc(r*.4,0,r*.66,1.55,-1.55,true);ctx.closePath();ctx.fill();}ctx.restore();});ctx.restore();}
// 나비 떼(월드): 사방으로 흩어지며 날갯짓
function uBflies(x,y,z,n,R){const L=[];for(let i=0;i<n;i++)L.push({a:rnd(0,TAU),sp:rnd(1.2,3.2)*(R||1),vz:rnd(20,70),ph:rnd(0,6),c:['214,190,255','244,166,184','255,255,255','168,138,230'][i%4],s:rnd(.8,1.3)});
 FX.push({k:'u',t:0,dur:1.4,draw:f=>{const t=f.t,al=1-eIn(t/f.dur);ctx.save();for(const b of L){const[sx,sy]=iso(x+Math.cos(b.a)*b.sp*t,y+Math.sin(b.a)*b.sp*t,z+b.vz*t+Math.sin(t*9+b.ph)*5),w=(1.6+2.6*Math.abs(Math.sin(T*24+b.ph)))*b.s;
  ctx.fillStyle=`rgba(${b.c},${al})`;for(const s of[-1,1]){ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+s*w,sy-3*b.s);ctx.lineTo(sx+s*w*.8,sy+1.5*b.s);ctx.closePath();ctx.fill();}ctx.fillStyle=`rgba(40,20,60,${al})`;ctx.fillRect(Math.round(sx),Math.round(sy-2),1,3);}ctx.restore();}});}
// 31차: 비단 나비 떼 — 장막이 걷힌 뒤 화면 곳곳에 반투명하게 반짝이며 너울너울 날아다니는 나비(빛 번짐 + 반짝이)
function uSwarm(dur,n){const L=[];for(let i=0;i<n;i++){const p=uPt();L.push({x:p[0],y:p[1],z:rnd(14,70),a:rnd(0,TAU),sp:rnd(.5,1.4),ph:rnd(0,9),s:rnd(1.5,2.6),c:['214,190,255','244,166,184','255,240,255','168,138,230','190,220,255'][i%5],d0:rnd(0,.7)});}
 FX.push({k:'u',t:0,dur,draw:f=>{const t=f.t;ctx.save();
  for(const b of L){const lt=t-b.d0;if(lt<0)continue;const al=Math.min(1,lt/.4)*clamp((f.dur-t)/.6,0,1)*.72;if(al<=0)continue;
   b.a+=Math.sin(T*1.7+b.ph)*.03;const x=b.x+Math.cos(b.a)*b.sp*lt+Math.sin(T*2+b.ph)*.25,y=b.y+Math.sin(b.a)*b.sp*lt*.7,z=b.z+lt*10+Math.sin(T*5+b.ph)*7,[sx,sy]=iso(x,y,z),fl=Math.abs(Math.sin(T*16+b.ph)),w=(2+4*fl)*b.s,h=4*b.s;
   ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(sx,sy,0,sx,sy,12*b.s);g.addColorStop(0,`rgba(${b.c},${.35*al})`);g.addColorStop(1,`rgba(${b.c},0)`);ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,12*b.s,0,TAU);ctx.fill();
   ctx.globalCompositeOperation='source-over';ctx.fillStyle=`rgba(${b.c},${al})`;
   for(const sd of[-1,1]){ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+sd*w,sy-h);ctx.lineTo(sx+sd*w*1.1,sy-h*.2);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+sd*w*.75,sy+h*.6);ctx.lineTo(sx+sd*w*.3,sy+h*.7);ctx.closePath();ctx.fill();}
   ctx.fillStyle=`rgba(255,255,255,${al})`;ctx.fillRect(Math.round(sx),Math.round(sy-h*.5),1,Math.round(h));
   if(Math.sin(T*9+b.ph*3)>.82){ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(255,255,255,${al*1.4})`;ctx.fillRect(Math.round(sx)-2,Math.round(sy-h)-1,5,1);ctx.fillRect(Math.round(sx),Math.round(sy-h)-3,1,5);}
   if(Math.random()<.04)addP({kind:'tw',x,y,z:z-3,vx:0,vy:0,vz:-14,g:0,dur:rnd(.4,.8),s:rnd(1.6,2.6),c:Math.random()<.5?b.c:'255,255,255'});}
  ctx.restore();}});}
// 비단 고치(월드, 적을 감쌈)
function uCocoonD(c){if(!c.on)return;const x=c.e&&!c.e.dead?c.e.x:c.x,y=c.e&&!c.e.dead?c.e.y:c.y,[sx,sy0]=iso(x,y,0),s=c.s,h=24*s,w=10*s,sh=c.shk?Math.sin(T*70)*1.2:0,sx2=sx+sh,sy=sy0-h*.5-2;ctx.save();
 const g=ctx.createLinearGradient(sx2-w,sy-h*.5,sx2+w,sy+h*.5);g.addColorStop(0,'#fbf5ff');g.addColorStop(.55,'#d8c8f8');g.addColorStop(1,'#8c74c8');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(sx2,sy,w,h*.5,0,0,TAU);ctx.fill();
 ctx.strokeStyle='rgba(120,92,190,.85)';ctx.lineWidth=1;for(let i=0;i<5;i++){const yy=sy-h*.38+i*h*.19;ctx.beginPath();ctx.ellipse(sx2,yy,w*.98,2.2*s,.35,.1,PI_-.1);ctx.stroke();}
 ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(214,190,255,${.25+.15*Math.sin(T*6+x)})`;ctx.beginPath();ctx.ellipse(sx2,sy,w*1.35,h*.62,0,0,TAU);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.7)';ctx.beginPath();ctx.ellipse(sx2-w*.4,sy-h*.2,w*.22,h*.16,-.3,0,TAU);ctx.fill();ctx.restore();}
// 비단 장막(화면 기준): k = 덮인 정도 0~1, 여러 폭이 아래로 늘어졌다가 위로 걷힘
function uCurtainD(k,t){if(k<=0)return;const[vx,vy,vw,vh]=uView(),g=lctx,n=6;g.save();g.globalAlpha=.6;
 for(let i=0;i<n;i++){const x0=vx+vw*i/n-5,x1=vx+vw*(i+1)/n+5,kk=clamp(k*(1.08-((i*37)%5)*.02),0,1),yb=vy-14+(vh*.38+30)*eOut(kk),sw=Math.sin(t*5+i*1.7)*4;
  const gr=g.createLinearGradient(0,vy,0,yb);gr.addColorStop(0,'#3a2460');gr.addColorStop(.55,'#8c74c8');gr.addColorStop(1,i%2?'#f4a6b8':'#c6b0f2');g.fillStyle=gr;
  g.beginPath();g.moveTo(x0,vy-14);g.lineTo(x1,vy-14);for(let j=0;j<=8;j++){const xx=lerp(x1,x0,j/8);g.lineTo(xx+sw*.3,yb+Math.sin(xx*.09+t*7+i)*5+(j%2?3:0));}g.closePath();g.fill();
  g.strokeStyle='#e8bb55';g.lineWidth=1;g.beginPath();for(let j=0;j<=8;j++){const xx=lerp(x1,x0,j/8),yy=yb+Math.sin(xx*.09+t*7+i)*5+(j%2?3:0);j?g.lineTo(xx+sw*.3,yy):g.moveTo(xx+sw*.3,yy);}g.stroke();
  g.globalCompositeOperation='lighter';for(let j=0;j<3;j++){const xx=lerp(x0,x1,(j+.5)/3)+Math.sin(t*3+i+j)*3;g.strokeStyle=`rgba(255,240,255,${.18+.1*j})`;g.beginPath();g.moveTo(xx,vy-14);g.quadraticCurveTo(xx+sw,(vy+yb)/2,xx-sw*.5,yb-4);g.stroke();}
  g.globalCompositeOperation='source-over';g.fillStyle='rgba(20,10,30,.25)';g.fillRect(Math.round(x1-4),vy-14,2,yb-vy+10);}
 g.restore();}
// 세워 두는 공성 발리스타(23차: 크고 화려하게·공격 이펙트 강렬하게): 하늘에서 떨어져 꽂히고, 가장 가까운 적을 스스로 노려 거대 볼트. 네 발마다 룬 볼트(충전·폭발 기둥·색수차)
function uSummonBallista(x,y,a0){const DUR=8.6,b={x,y,a:a0,ta:a0,kick:0,load:0,glow:0,vib:0},s={t:0,dur:DUR,nf:.75,k:0};
 uRune(x,y,1.9,'255,200,140',1.5);sfx('swing3');uCol(x,y,'255,214,150',10,.3);
 uLater(.2,()=>{b.load=1;uCol(x,y,'255,200,140',22,.45);uDRing(x,y,2.6,'255,214,150',.5,3);uLight(x,y,'255,190,120',2.6,.6);dustRing(x,y,18,2.2);debris(x,y,8);uSand(x,y,16,'255,200,140');G.shake=Math.max(G.shake,13);sfx('slam');});
 const shoot=big=>{const ta=b.a;b.load=0;b.kick=1;b.vib=1;const mx=b.x+Math.cos(ta)*1.4,my=b.y+Math.sin(ta)*1.4,L=uRayLen(mx,my,ta,12),x1=mx+Math.cos(ta)*L,y1=my+Math.sin(ta)*L,col=big?'200,245,255':'255,190,120';
  uBolt(mx,my,x1,y1,24,big?.14:.1,col,'gbolt2');uStar(mx,my,24,big?60:34,big?'200,245,255':'255,236,170',.25);uDRing(mx,my,big?1.8:1.1,big?'200,245,255':'255,214,150',.3,2);uLight(mx,my,col,big?2.6:1.6,.35);
  for(let i=0;i<(big?10:5);i++){const a=ta+rnd(-.5,.5),sp=rnd(3,8);addP({kind:'spark',x:mx,y:my,z:24,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:rnd(-30,90),g:300,dur:rnd(.2,.35),c:big?'200,245,255':'255,214,150'});}
  smoke(mx,my,big?7:3);G.shake=Math.max(G.shake,big?16:8);if(big)U.ca=Math.max(U.ca||0,.12);sfx('bolt');sfx('gun');if(big)sfx('crit');
  if(big)for(let i=1;i<=5;i++){const k=i/6;uLater(.02*i,()=>FX.push({k:'ring',x:lerp(mx,x1,k),y:lerp(my,y1,k),R:.7,t:0,dur:.3,c:'200,245,255'}));}
  uLater(big?.14:.1,()=>{if(big){uLine(mx,my,x1,y1,1.2,4.4,'200,245,255',{wd:30,tier:'skill',kb:10,z:24,dur:.5});uDmg(x1,y1,2.4,3.2,{tier:'skill',launch:160,kb:8,quiet:1});uImpact(x1,y1,'143,227,255',1.05,14);uCol(x1,y1,'200,245,255',18,.5);}
   else{uLine(mx,my,x1,y1,.75,2.3,'255,190,120',{wd:18,tier:'heavy',kb:6,z:24});uDmg(x1,y1,1.5,1.3,{tier:'heavy',quiet:1,kb:5});uBoomFx(x1,y1,1.5,'255,190,120');uCol(x1,y1,'255,214,150',10,.3);uPix(x1,y1,12,8,'255,214,150');uSand(x1,y1,10,'255,190,120');debris(x1,y1,4);}});
  uLater(.24,()=>{b.load=1;});};
 s.tick=(dt,s)=>{b.kick=Math.max(0,b.kick-dt*5);b.vib=Math.max(0,b.vib-dt*4);const e=uEn(12,b.x,b.y)[0];if(s.fz)return;if(e)b.ta=Math.atan2(e.y-b.y,e.x-b.x);const d=angD(b.a,b.ta);b.a+=clamp(d,-dt*6,dt*6);
  const big=(s.k+1)%4===0;b.glow=big&&s.t>s.nf-.45?Math.min(1,b.glow+dt*2.6):Math.max(0,b.glow-dt*4);
  if(b.glow>0&&Math.random()<.8){const a=rnd(0,TAU);addP({kind:'px4',x:b.x+Math.cos(a)*1.6,y:b.y+Math.sin(a)*1.6,z:rnd(10,44),vx:-Math.cos(a)*3.6,vy:-Math.sin(a)*3.6,vz:0,g:0,dur:.42,s:3,c:'143,227,255',ph:rnd(0,9)});}
  if(Math.random()<dt*3){const a=rnd(0,TAU);addP({kind:'tw',x:b.x+Math.cos(a)*.8,y:b.y+Math.sin(a)*.8,z:rnd(14,30),vx:0,vy:0,vz:rnd(10,30),g:0,dur:.6,s:2,c:'143,227,255'});}
  if(s.t>=s.nf&&s.t<DUR-.5&&e&&Math.abs(angD(b.a,b.ta))<.3){s.k++;s.nf=s.t+.55;shoot(big);}};
 // 31차: 다시 누르면 2초 동안 연속 발사(4발마다 룬 볼트) → 마지막 큰 한 발 → 사라짐
 s.fin=s=>{sfx('bCharge');uDRing(b.x,b.y,2,'200,245,255',.4,3);b.glow=1;for(let i=0;i<16;i++)uLater(i*.12,()=>{const L=uEn(12,b.x,b.y),e=L[i%Math.max(1,Math.min(3,L.length))];if(e)b.a=b.ta=Math.atan2(e.y-b.y,e.x-b.x);else b.a+=.4;shoot(i%8===7);});
  uLater(2.0,()=>{const e=uEn(14,b.x,b.y)[0];if(e)b.a=Math.atan2(e.y-b.y,e.x-b.x);shoot(true);uImpact(b.x+Math.cos(b.a)*1.4,b.y+Math.sin(b.a)*1.4,'143,227,255',.8,20);});s.dur=s.t+2.45;};
 FX.push({k:'uL',t:0,dur:99,live:()=>USUM.includes(s),dy:()=>b.y,draw:()=>{const k=clamp(s.t/.2,0,1),z=lerp(160,0,eIn(k)),al=clamp((s.dur-s.t)/.4,0,1)*.58,kb=b.kick*.45,px=b.x-Math.cos(b.a)*kb,py=b.y-Math.sin(b.a)*kb;
  shadow(b.x,b.y,1.4,z,.5*al);const[gx,gy]=iso(b.x,b.y,0);ctx.save();ctx.globalCompositeOperation='lighter';const gr=ctx.createRadialGradient(gx,gy,0,gx,gy,60);gr.addColorStop(0,`rgba(143,227,255,${.22*al*(.8+.2*Math.sin(T*5))})`);gr.addColorStop(1,'rgba(143,227,255,0)');ctx.fillStyle=gr;ctx.beginPath();ctx.ellipse(gx,gy,60,52,0,0,TAU);ctx.fill();ctx.restore();
  SS.draw('ballista2',px+(b.vib?Math.sin(T*90)*.02*b.vib:0),py,z,b.a,al);if(b.load&&al>.5)SS.draw('gbolt2',px+Math.cos(b.a)*.35,py+Math.sin(b.a)*.35,z+20,b.a,al);
  const[cx,cy]=iso(px+Math.cos(b.a)*1.15,py+Math.sin(b.a)*1.15,z+20),gl=.35+.65*b.glow;ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(cx,cy,0,cx,cy,14+22*b.glow);g.addColorStop(0,`rgba(220,250,255,${.8*gl*al})`);g.addColorStop(1,'rgba(143,227,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,14+22*b.glow,0,TAU);ctx.fill();ctx.restore();}});
 uLater(DUR-.45,()=>{if(s.fz)return;uCol(b.x,b.y,'255,214,150',16,.45);uDRing(b.x,b.y,2.2,'255,214,150',.4,2);uPix(b.x,b.y,20,14,'255,214,150');sfx('tink');});
 USUM.push(s);}
// 하늘빛 용(창술사 남): 길(path, 누적 길이 cl)을 따라 머리가 나아가고 몸통 마디가 뒤따름
function uDragonPt(D,s){const cl=D.cl,p=D.path;if(s<=0)return p[0];if(s>=cl[cl.length-1])return p[p.length-1];let lo=0,hi=cl.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(cl[m]<=s)lo=m;else hi=m;}const k=(s-cl[lo])/((cl[hi]-cl[lo])||1),a=p[lo],b=p[hi];return[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)];}
function uDragonD(D){if(D.s<=0)return;const n=D.n,sp=D.sp,pts=[];for(let k=0;k<=n;k++){const sk=D.s-k*sp;if(sk<0)break;const q=uDragonPt(D,sk);pts.push(iso(q[0],q[1],q[2]));}if(pts.length<2)return;
 const T0=U.t;ctx.save();ctx.lineCap='round';
 // 흔들림(뱀처럼)
 const P2=pts.map((p,k)=>{const q=pts[Math.min(pts.length-1,k+1)],r=pts[Math.max(0,k-1)],dx=r[0]-q[0],dy=r[1]-q[1],l=Math.hypot(dx,dy)||1,w=Math.sin(k*.75-T0*10)*2.6*Math.min(1,k/4);return[p[0]-dy/l*w,p[1]+dx/l*w,dx/l,dy/l];});
 const RB=k=>17*(1-.75*k/n); // 몸통 반지름(머리 쪽 굵게 → 꼬리 가늘게)
 ctx.globalCompositeOperation='lighter';for(let k=P2.length-1;k>=0;k-=2){ctx.fillStyle='rgba(143,227,255,.13)';ctx.beginPath();ctx.arc(P2[k][0],P2[k][1],RB(k)*1.7,0,TAU);ctx.fill();}
 ctx.globalCompositeOperation='source-over';
 const tube=(w,col,oy)=>{ctx.strokeStyle=col;for(let k=P2.length-1;k>=1;k--){ctx.lineWidth=Math.max(1,w(k));ctx.beginPath();ctx.moveTo(P2[k][0],P2[k][1]+oy(k));ctx.lineTo(P2[k-1][0],P2[k-1][1]+oy(k-1));ctx.stroke();}};
 for(let k=P2.length-1;k>=2;k-=3){const[x,y,dx,dy]=P2[k],r=RB(k);ctx.fillStyle='#c8f4ff';ctx.beginPath();ctx.moveTo(x-dx*r*.5,y-dy*r*.5-r*.55);ctx.lineTo(x-dx*r*1.1,y-dy*r*1.1-r*1.45);ctx.lineTo(x+dx*r*.4,y+dy*r*.4-r*.6);ctx.fill();}
 tube(k=>RB(k)*2+2,'#1d5a7e',()=>0);tube(k=>RB(k)*2,'#3fa6d6',()=>0);tube(k=>RB(k)*1.25,'#6fd2f2',k=>-RB(k)*.32);tube(k=>RB(k)*.55,'#c8f4ff',k=>-RB(k)*.55);tube(k=>RB(k)*.7,'#eafcff',k=>RB(k)*.55);
 ctx.fillStyle='#1d5a7e';for(let k=P2.length-1;k>=1;k--){const[x,y]=P2[k],r=RB(k);if(k%2)ctx.fillRect(Math.round(x-r*.35),Math.round(y-r*.15),2,1);else ctx.fillRect(Math.round(x+r*.2),Math.round(y+r*.05),1,1);}
 for(let k=6;k<P2.length-1;k+=9){const[x,y,dx,dy]=P2[k],r=RB(k);ctx.fillStyle='#eafcff';for(const s of[-1,1]){ctx.beginPath();ctx.moveTo(x+s*dy*r*.6,y-s*dx*r*.6+r*.3);ctx.lineTo(x+s*dy*r*1.5+dx*r*.6,y-s*dx*r*1.5+dy*r*.6+r*.9);ctx.lineTo(x+s*dy*r*.7+dx*r*.5,y-s*dx*r*.7+dy*r*.5+r*.4);ctx.fill();}}
 // 머리(크게)
 const[hx,hy,hdx,hdy]=P2[0],fx=-hdx,fy=-hdy,R=11,nx=-fy,ny=fx,open=.35+.25*Math.abs(Math.sin(T0*9));ctx.translate(hx,hy);ctx.scale(1.7,1.7);ctx.translate(-hx,-hy);
 ctx.strokeStyle='#eafcff';ctx.lineWidth=1.2;for(const s of[-1,1]){ctx.beginPath();ctx.moveTo(hx+fx*R*.9+nx*s*3,hy+fy*R*.9+ny*s*3);ctx.quadraticCurveTo(hx-fx*R*.8+nx*s*14,hy-fy*R*.8+ny*s*14+Math.sin(T0*8+s)*5,hx-fx*R*2.2+nx*s*10,hy-fy*R*2.2+ny*s*10+Math.sin(T0*6+s)*7);ctx.stroke();}
 ctx.fillStyle='#e8f0ff';for(const s of[-1,1]){ctx.beginPath();ctx.moveTo(hx-fx*R*.2+nx*s*4,hy-fy*R*.2+ny*s*4-4);ctx.lineTo(hx-fx*R*1.6+nx*s*9,hy-fy*R*1.6+ny*s*9-14);ctx.lineTo(hx-fx*R*.9+nx*s*3,hy-fy*R*.9+ny*s*3-5);ctx.fill();}
 ctx.fillStyle='#8fe3ff';for(let i=0;i<4;i++){const b=-.8+i*.55;ctx.beginPath();ctx.moveTo(hx-fx*R*.5,hy-fy*R*.5-3);ctx.lineTo(hx-fx*R*1.5+nx*b*10,hy-fy*R*1.5+ny*b*10-6);ctx.lineTo(hx-fx*R*.9+nx*b*4,hy-fy*R*.9+ny*b*4);ctx.fill();}
 ctx.fillStyle='#2f7fa8';ctx.beginPath();ctx.ellipse(hx+fx*3,hy+fy*3,R+1,R*.72+1,Math.atan2(fy,fx),0,TAU);ctx.fill();ctx.fillStyle='#5cc8ee';ctx.beginPath();ctx.ellipse(hx+fx*3,hy+fy*3,R,R*.72,Math.atan2(fy,fx),0,TAU);ctx.fill();
 const sx=hx+fx*R*1.15,sy=hy+fy*R*1.15;ctx.fillStyle='#5cc8ee';ctx.beginPath();ctx.moveTo(sx+nx*4,sy+ny*4-2);ctx.lineTo(sx+fx*9,sy+fy*9-1);ctx.lineTo(sx-nx*1,sy-ny*1);ctx.fill();
 ctx.fillStyle='#14121f';ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+fx*9+nx*open*8,sy+fy*9+ny*open*8+3);ctx.lineTo(sx-nx*2,sy-ny*2+2);ctx.fill();ctx.fillStyle='#ffffff';ctx.fillRect(Math.round(sx+fx*4),Math.round(sy+fy*4),1,2);ctx.fillRect(Math.round(sx+fx*7),Math.round(sy+fy*7+1),1,1);
 ctx.fillStyle='#a8ecff';ctx.beginPath();ctx.ellipse(hx+fx*2-2,hy+fy*2-4,R*.55,R*.32,Math.atan2(fy,fx),0,TAU);ctx.fill();
 ctx.globalCompositeOperation='lighter';const ex=hx+fx*4-nx*3,ey=hy+fy*4-ny*3-3;ctx.fillStyle='rgba(255,250,200,1)';ctx.fillRect(Math.round(ex)-1,Math.round(ey),3,2);const eg=ctx.createRadialGradient(ex,ey,0,ex,ey,7);eg.addColorStop(0,'rgba(255,255,220,.8)');eg.addColorStop(1,'rgba(143,227,255,0)');ctx.fillStyle=eg;ctx.beginPath();ctx.arc(ex,ey,7,0,TAU);ctx.fill();
 ctx.restore();}

// ================= 22차: 용 승천·초승달 소환·유령 전함(스프라이트 스태킹)·몸 기운·발톱 자국(도트)·진동 =================
// 궁수 눈 클로즈업 그림(rl_img/eye_bow.webp가 있으면 씀, 없으면 코드 그림)
function eyeDom(on,top,h,op,k,gl){const el=$('eyeCut');if(!el)return;if(!on){if(!el.hidden){el.hidden=true;if(EYEV.v)EYEV.v.pause();}el._vs=0;return;}let im=$('eyeImg');if(!im.getAttribute('src')){im.src=EYEI.im.src;el.style.setProperty('--ebg',`url("${EYEI.im.src}")`);}el.hidden=false;
 const vd=EYEV.ok&&EYEV.v;if(vd){im.hidden=true;im=EYEV.v;im.hidden=false;if(!el._vs){el._vs=1;try{im.currentTime=0;}catch(_){}const pr=im.play();if(pr&&pr.catch)pr.catch(()=>{});}gl=0;}
 el.style.top=top+'px';el.style.height=h+'px';el.style.opacity=op;const ar=vd?(im.videoWidth||8)/(im.videoHeight||3):(EYEI.im.naturalWidth||3)/(EYEI.im.naturalHeight||1),cw=el.clientWidth,s=(1.1-.1*eOut(Math.min(1,k/.5)))*Math.min(1,cw*1.1/(h*ar));im.style.transform=`translate(-50%,-50%) scale(${s})`;el.style.setProperty('--gx',(cw/2+(.459-.5)*h*ar*s)+'px');el.style.setProperty('--gy',(h/2+(.4375-.5)*h*s)+'px');el.style.setProperty('--g',gl);}
const EYEI={im:null,ok:false},EYEV={v:null,ok:false};function eyeImg(){if(EYEI.im)return;const im=new Image();im.onload=()=>{EYEI.ok=true;};im.src='rl_img/eye_bow.webp';EYEI.im=im;
 // 27차: 사냥꾼의 눈 영상(rl_vid/cut2_bow.mp4, 2배속·무음) — 읽으면 정지 그림 대신
 const v=$('eyeVid');if(v){v.addEventListener('loadeddata',()=>{EYEV.ok=true;},{once:true});EYEV.v=v;}}
// 용 승천(22차 2): 땅에서 일직선으로 길게 솟구침 — 몸 마디 k는 머리에서 gap씩 아래(땅 아래면 안 그림), 몸이 땅에서 계속 솟아오르다 꼬리가 빠져나가며 마무리. 몸은 살짝 S자로 흔들림
function uDragonQ(D,k){const s=k*D.gap,z=D.hz-s;return[D.cx+Math.sin(s*.021+D.ph+U.t*3)*.34,D.cy+Math.cos(s*.016+D.ph)*.16,z];}
function uDragonSS(D){if(D.hz<=0)return;const n=D.n,parts=[],kMin=Math.max(0,Math.floor((D.hz-560)/D.gap)),kMax=Math.min(n,Math.floor(D.hz/D.gap));
 for(let k=kMin;k<=kMax;k++){const p=uDragonQ(D,k),tk=n-k,id=k===0?'dhead':k===n?'dtail':tk<4?'dseg4':tk<8?'dseg3':tk<13?'dseg2':(k%5===2?'dseg1':'dseg0');parts.push({p,id,k,yaw:D.a0+Math.sin(k*D.gap*.02+D.ph)*.7});}
 ctx.save();ctx.globalCompositeOperation='lighter';for(const s of parts)if(s.k%4===0){const[sx,sy]=iso(s.p[0],s.p[1],s.p[2]+16),R=s.k?30:40,g=ctx.createRadialGradient(sx,sy,0,sx,sy,R);g.addColorStop(0,'rgba(143,227,255,.22)');g.addColorStop(1,'rgba(143,227,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,R,0,TAU);ctx.fill();}ctx.restore();
 parts.sort((a,b)=>a.p[2]-b.p[2]);for(const s of parts)SS.draw(s.id,s.p[0],s.p[1],s.p[2],s.yaw,1);}
// 땅에서 솟는 푸른 불꽃 혀(용이 나오는 구멍 둘레)
function uBlueFlame(x,y,a,t){if(a<=0)return;const[sx,sy]=iso(x,y,0);ctx.save();ctx.globalCompositeOperation='lighter';
 const g=ctx.createRadialGradient(sx,sy,2,sx,sy,46);g.addColorStop(0,`rgba(200,245,255,${.5*a})`);g.addColorStop(.4,`rgba(79,179,217,${.3*a})`);g.addColorStop(1,'rgba(47,127,168,0)');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(sx,sy,46,30,0,0,TAU);ctx.fill();
 for(let i=0;i<9;i++){const ph=t*11+i*1.9,ox=(i-4)*5.5+Math.sin(ph)*2.5,w=5+((i*7)%4),h=(26+((i*13)%5)*9)*(1+.25*Math.sin(ph*1.4));ctx.fillStyle=i%3?`rgba(79,179,217,${.38*a})`:`rgba(200,245,255,${.5*a})`;
  ctx.beginPath();ctx.moveTo(sx+ox-w,sy+2);ctx.quadraticCurveTo(sx+ox-w*.5+Math.sin(ph)*3,sy-h*.5,sx+ox+Math.sin(ph*1.3)*4,sy-h);ctx.quadraticCurveTo(sx+ox+w*.5+Math.sin(ph)*3,sy-h*.5,sx+ox+w,sy+2);ctx.closePath();ctx.fill();}
 ctx.restore();}
// 몸에 모이는 기운(대검사 남): 몸을 감싼 빛·가슴 핵·빨려 드는 빛줄기·튀는 번개(세기 a.s 0~1)
function uBodyAura(a){a.s+=(a.ts-a.s)*.12;const fade=clamp((3.3-U.t)/.45,0,1),s=a.s*fade;if(s<.02||P.hide)return;const[sx,sy]=iso(P.x,P.y,P.z+20),col=U.col,fl=.85+.15*Math.sin(T*38);ctx.save();ctx.globalCompositeOperation='lighter';
 let g=ctx.createRadialGradient(sx,sy,2,sx,sy,16+26*s);g.addColorStop(0,`rgba(255,240,200,${.55*s*fl})`);g.addColorStop(.35,`rgba(${col},${.42*s*fl})`);g.addColorStop(1,`rgba(${col},0)`);ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,16+26*s,0,TAU);ctx.fill();
 for(let i=0;i<14;i++){const an=i*TAU/14+i*.37,ph=(T*1.6+i*.29)%1,r0=lerp(48,7,eIn(ph))*(.6+.4*s),r1=r0+8*(1-ph);ctx.strokeStyle=`rgba(${i%3?col:'255,250,220'},${.75*s*Math.sin(ph*PI_)})`;ctx.lineWidth=1+s;ctx.beginPath();ctx.moveTo(sx+Math.cos(an)*r1,sy+Math.sin(an)*r1*.75);ctx.lineTo(sx+Math.cos(an)*r0,sy+Math.sin(an)*r0*.75);ctx.stroke();}
 for(let i=0;i<4;i++){const ph=T*9+i*1.6,w=6+i*2+4*s,h=(26+i*7)*(.7+.5*s)*(1+.15*Math.sin(ph));ctx.fillStyle=`rgba(${col},${.16*s})`;ctx.beginPath();ctx.moveTo(sx-w,sy+16);ctx.quadraticCurveTo(sx-w*.4+Math.sin(ph)*3,sy-h*.4,sx+Math.sin(ph*1.3)*3,sy-h);ctx.quadraticCurveTo(sx+w*.4+Math.sin(ph)*3,sy-h*.4,sx+w,sy+16);ctx.closePath();ctx.fill();}
 if(s>.5&&Math.random()<s*.8){ctx.strokeStyle=`rgba(255,240,210,${s})`;ctx.lineWidth=1;ctx.beginPath();let x=sx+rnd(-14,14),y=sy+rnd(-24,10);ctx.moveTo(x,y);for(let k=0;k<4;k++){x+=rnd(-7,7);y+=rnd(-7,7);ctx.lineTo(x,y);}ctx.stroke();}
 ctx.fillStyle=`rgba(255,255,255,${.85*s*fl})`;ctx.beginPath();ctx.arc(sx,sy-2,2+3*s,0,TAU);ctx.fill();ctx.restore();}
// 글레이버 초승달 소환: 밤(주인공 둘레는 달빛) + 칼날 여섯이 곁을 돌다가 적에게 차례로 날아갔다 돌아옴(9초, 그동안 자유롭게 움직임)
function uSummonMoon(){const NB=6,s={t:0,dur:9,nl:.7,bl:[],li:0};
 for(let i=0;i<NB;i++)s.bl.push({i,m:0,tr:[],hit:new Map(),x:P.x,y:P.y});
 const orb=b=>{const a=s.t*2.4+b.i*TAU/NB,r=1.35+.15*Math.sin(s.t*3+b.i);return[P.x+Math.cos(a)*r,P.y+Math.sin(a)*r];};
 s.tick=(dt,s)=>{const live=s.t<s.dur-.8;
  if(live&&s.t>=s.nl){s.nl=s.t+(s.fz?.07:.38);const L=uEn(7.5),b=s.bl.find(q=>!q.m);if(b&&L.length){const e=L[(s.li++)%Math.min(3,L.length)],a=Math.atan2(e.y-b.y,e.x-b.x);Object.assign(b,{m:1,t0:s.t,ox:b.x,oy:b.y,tx:e.x+Math.cos(a)*1.5,ty:e.y+Math.sin(a)*1.5,sd:Math.random()<.5?1:-1});if(s.li%2)sfx('uMoon');}}
  let any=0;
  for(const b of s.bl){let x,y;const[qx,qy]=orb(b);
   if(b.m){const k=(s.t-b.t0)/(s.fz?.5:.8);if(k>=1){b.m=0;x=qx;y=qy;}else{const out=k<.5,kk=out?eOut(k*2):eIn((k-.5)*2),ax=out?b.ox:b.tx,ay=out?b.oy:b.ty,bx=out?b.tx:qx,by=out?b.ty:qy,dx=bx-ax,dy=by-ay,L=Math.hypot(dx,dy)||1,c=Math.sin(kk*PI_)*.9*b.sd;x=lerp(ax,bx,kk)-dy/L*c;y=lerp(ay,by,kk)+dx/L*c;}}
   else{x=qx;y=qy;}
   if(s.t>s.dur-.8){const k=(s.t-(s.dur-.8))/.8;x=lerp(x,P.x,k);y=lerp(y,P.y,k);}
   b.x=x;b.y=y;b.tr.unshift([x,y]);if(b.tr.length>10)b.tr.pop();
   for(const e of E){if(e.dead||e.hide||e.st==='drop')continue;if(Math.hypot(e.x-x,e.y-y)>.85+e.r)continue;const lt=b.hit.get(e);if(lt!=null&&s.t-lt<.3)continue;b.hit.set(e,s.t);uHit(e,b.m?1.05:.5,'light',e.x-x||.01,e.y-y,1.4);sparks(e.x,e.y,18,5,'190,240,255');any=1;}
   if(Math.random()<dt*12)addP({kind:'tw',x:x+rnd(-.2,.2),y:y+rnd(-.2,.2),z:rnd(10,24),vx:0,vy:0,vz:rnd(-10,25),g:0,dur:rnd(.3,.6),s:rnd(1.6,2.8),c:Math.random()<.5?'190,240,255':'255,255,255'});}
  if(any&&Math.random()<.35)sfx('hit');};
 // 31차: 다시 누르면 2초 동안 칼날이 쉴 새 없이 날아가 벰 → 주인공에게 모여 터짐 → 사라짐
 s.fin=s=>{sfx('uMoon');sfx('bCharge');uDRing(P.x,P.y,2,'190,240,255',.4,3);s.dur=s.t+2.8;uLater(2.75,()=>{uCircle(P.x,P.y,3.2,2.6,'190,240,255',{tier:'skill',kb:7});uImpact(P.x,P.y,'143,227,255',.9,16);});};
 s.ov=s=>{const[vx,vy,vw,vh]=uView(),k=Math.min(1,s.t/.5)*clamp((s.dur-s.t)/.6,0,1);if(k<=0)return;const g=lctx,[px,py]=w2l(P.x,P.y,16);g.save();
  const gr=g.createRadialGradient(px,py,18,px,py,Math.max(vw,vh)*.7);gr.addColorStop(0,'rgba(8,12,40,0)');gr.addColorStop(.18,`rgba(8,12,40,${.3*k})`);gr.addColorStop(1,`rgba(6,8,30,${.5*k})`);g.fillStyle=gr;g.fillRect(vx,vy,vw,vh);
  g.globalCompositeOperation='lighter';for(let i=0;i<46;i++){const sx=vx+((i*97+13)%vw),sy=vy+((i*53+i*i*7)%Math.max(1,Math.round(vh*.6))),tw=.5+.5*Math.sin(T*4+i*1.7);g.fillStyle=`rgba(220,235,255,${.7*k*tw})`;g.fillRect(sx,sy,i%7?1:2,i%7?1:2);}
  const mx=vx+vw*.76,my=vy+Math.max(40,vh*.14),R=Math.max(10,Math.min(vw,vh)*.1),gl=g.createRadialGradient(mx,my,R*.4,mx,my,R*2.8);gl.addColorStop(0,`rgba(200,230,255,${.35*k})`);gl.addColorStop(1,'rgba(200,230,255,0)');g.fillStyle=gl;g.beginPath();g.arc(mx,my,R*2.8,0,TAU);g.fill();
  g.globalCompositeOperation='source-over';g.save();g.beginPath();g.rect(vx,vy,vw,vh);g.arc(mx+R*.45,my-R*.22,R*.86,0,TAU);g.clip('evenodd');g.fillStyle=`rgba(250,246,220,${k})`;g.beginPath();g.arc(mx,my,R,0,TAU);g.fill();
  g.fillStyle=`rgba(220,212,180,${k})`;for(const[cx,cy,cr]of[[-.35,.2,.16],[-.1,-.35,.1],[-.45,-.2,.08]]){g.beginPath();g.arc(mx+cx*R,my+cy*R,cr*R,0,TAU);g.fill();}g.restore();
  // 칼날: 꼬리 빛 띠 → 빛 → 복셀 칼날
  g.setTransform(WS,0,0,WS,CAMO[0],CAMO[1]);g.globalCompositeOperation='lighter';g.lineCap='round';
  for(const b of s.bl){const tr=b.tr;for(let i=1;i<tr.length;i++){const a=iso(tr[i-1][0],tr[i-1][1],16),c=iso(tr[i][0],tr[i][1],16),q=1-i/tr.length;g.strokeStyle=`rgba(143,227,255,${.5*q*k})`;g.lineWidth=2+9*q;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(c[0],c[1]);g.stroke();g.strokeStyle=`rgba(255,255,255,${.6*q*k})`;g.lineWidth=1+2*q;g.stroke();}
   const[sx,sy]=iso(b.x,b.y,18),gg=g.createRadialGradient(sx,sy,0,sx,sy,20);gg.addColorStop(0,`rgba(200,245,255,${.45*k})`);gg.addColorStop(1,'rgba(143,227,255,0)');g.fillStyle=gg;g.beginPath();g.arc(sx,sy,20,0,TAU);g.fill();}
  g.restore();for(const b of s.bl)SS.draw('moonB',b.x,b.y,14,s.t*24+b.i*1.7,k*.62);};
 USUM.push(s);}
// 유령 전함(22차 2): 좌우로 천천히 오가며 뱃머리를 살짝 돌리고 위아래로 출렁, 돛 펄럭임(3장), 쏠 때 반동, 등불 빛
const SHIP_P=[14,22,30,38,46],SHIP_L=[[3,-5,26],[3,5,26],[30,0,19],[48,0,19],[40,0,40]];
function shipZ(s){const t=s.t;return s.z+Math.sin(t*1.3)*6+Math.sin(t*.7)*3+s.kick*3+(t<.7?(1-eOut(t/.7))*150:0)+(t>s.dur-.8?eIn((t-(s.dur-.8))/.8)*170:0);}
function shipAl(s){return Math.min(1,s.t/.5)*clamp((s.dur-s.t)/.7,0,1);}
function shipW(s,lx,ly,lz){const c=Math.cos(s.a),sn=Math.sin(s.a),X=(lx+.5-36)/13,Y=ly/13;return[s.x+c*X-sn*Y,s.y+sn*X+c*Y,shipZ(s)+lz*2.4];}
function shipPort(s,i){return shipW(s,SHIP_P[i],7.4,9.8);}
function drawShipSS(s){const al=shipAl(s);if(al<=0)return;const z=shipZ(s);shadow(s.x,s.y,2.8,z*.25,.32*al);
 const[gx,gy]=iso(s.x,s.y,z+60);ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(gx,gy,10,gx,gy,150);g.addColorStop(0,`rgba(143,227,255,${.22*al})`);g.addColorStop(1,'rgba(143,227,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(gx,gy,150,0,TAU);ctx.fill();ctx.restore();
 SS.draw('gship'+(Math.floor(s.t*7)%3),s.x,s.y,z,s.a,al*.5);
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(const[lx,ly,lz]of SHIP_L){const[px,py,pz]=shipW(s,lx,ly,lz),[qx,qy]=iso(px,py,pz),r=9+2*Math.sin(T*6+lx),gg=ctx.createRadialGradient(qx,qy,0,qx,qy,r);gg.addColorStop(0,`rgba(255,220,150,${.6*al})`);gg.addColorStop(1,'rgba(255,170,90,0)');ctx.fillStyle=gg;ctx.beginPath();ctx.arc(qx,qy,r,0,TAU);ctx.fill();}
 for(let i=0;i<5;i++){const f=s.pf[i];if(f<=0)continue;const[px,py,pz]=shipPort(s,i),[qx,qy]=iso(px,py,pz),r=5+f*16,gg=ctx.createRadialGradient(qx,qy,0,qx,qy,r);gg.addColorStop(0,`rgba(255,240,200,${f})`);gg.addColorStop(1,'rgba(255,150,80,0)');ctx.fillStyle=gg;ctx.beginPath();ctx.arc(qx,qy,r,0,TAU);ctx.fill();}ctx.restore();}
function uSummonShip(){const tgt=()=>{const[vx,vy,vw,vh]=uView();return l2w(vx+vw/2,vy+vh*(PRV.on?.92:.46));},s={t:0,dur:9.6,nf:1.1,k:0,x:0,y:0,z:PRV.on?30:118,pf:[0,0,0,0,0],a:-.16,kick:0};[s.x,s.y]=tgt();sfx('uGhost');G.flash=Math.max(G.flash,.25);
 s.tick=(dt,s)=>{const[tx,ty]=tgt(),dr=Math.sin(s.t*.55),f=Math.min(1,dt*1.4);s.x+=(tx+dr*1.6-s.x)*f;s.y+=(ty+Math.sin(s.t*.9)*.25-s.y)*f;s.a=-.12+Math.cos(s.t*.55)*.2;s.kick=Math.max(0,s.kick-dt*4);for(let i=0;i<5;i++)s.pf[i]=Math.max(0,s.pf[i]-dt*3);
  if(!s.fz&&s.t>=s.nf&&s.t<s.dur-1.2){s.nf=s.t+.5;s.k++;const vol=s.k%5===0?3:1;for(let j=0;j<vol;j++)uLater(j*.12,()=>{s.kick=1;shipFire(s);});}
  if(Math.random()<dt*9){const[px,py,pz]=shipW(s,rnd(8,62),rnd(-4,4),rnd(17,30));addP({kind:'tw',x:px,y:py,z:pz,vx:0,vy:0,vz:rnd(20,50),g:0,dur:rnd(.6,1),s:rnd(2,3.4),c:Math.random()<.6?'143,227,255':'228,214,255'});}
  if(Math.random()<dt*6){const[px,py,pz]=shipW(s,rnd(4,60),rnd(-5,5),0);addP({kind:'tw',x:px,y:py,z:pz-rnd(0,8),vx:-Math.cos(s.a)*rnd(.5,1.5),vy:-Math.sin(s.a)*rnd(.5,1.5),vz:rnd(-30,-10),g:0,dur:rnd(.5,.9),s:rnd(2.4,4),c:'143,227,255'});}};
 // 31차: 다시 누르면 2초 동안 모든 포문이 쉴 새 없이 쏟아붓고 바로 떠남
 s.fin=s=>{sfx('uGhost');sfx('bCharge');G.flash=Math.max(G.flash,.15);for(let i=0;i<22;i++)uLater(i*.09,()=>{s.kick=1;shipFire(s);if(i%4===0)sfx('uCannon');});s.dur=s.t+2.8;};
 FX.push({k:'u',t:0,dur:99,live:()=>USUM.includes(s),draw:()=>drawShipSS(s)});USUM.push(s);}
function shipFire(s){const L=uScrEn();let x,y;if(L.length){const e=L[Math.floor(Math.random()*L.length)];x=e.x+rnd(-.35,.35);y=e.y+rnd(-.35,.35);}else[x,y]=uPt();
 const i=Math.floor(Math.random()*5),[px,py,pz]=shipPort(s,i);s.pf[i]=1;uStar(px,py,pz,22,'255,220,150',.16);for(let k=0;k<3;k++)addP({kind:'dust',x:px+rnd(-.15,.15),y:py+rnd(.05,.3),z:pz+rnd(-4,4),vx:rnd(-.4,.4),vy:rnd(.3,.9),vz:rnd(-10,10),g:-10,dur:rnd(.5,.8),s:rnd(5,8)});sfx('uCannon');
 const fall=.55,col='143,227,255',o={kind:'shell',col,R:1.35,mul:1.6,tier:'skill',deb:4,sh:6,cw:8,smoke:1,scorch:.3,fin:(x,y)=>uBoomFx(x,y,1.35,col)},tg=addTG({type:'circle',x,y,r:o.R,dur:fall,ally:1});
 FX.push({k:'u',t:0,dur:fall,draw:f=>{const k=Math.min(1,f.t/f.dur),k0=Math.max(0,k-.14),P0=[lerp(px,x,k),lerp(py,y,k),lerp(pz,0,k)+Math.sin(k*PI_)*36],P1=[lerp(px,x,k0),lerp(py,y,k0),lerp(pz,0,k0)+Math.sin(k0*PI_)*36],a=iso(...P1),b=iso(...P0);
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ln(a,b,7,`rgba(${col},.45)`);ln(a,b,2.5,'rgba(255,255,255,.8)');ctx.globalCompositeOperation='source-over';el(b[0],b[1],3.6,3.6,'#1d4a6e');el(b[0]-1,b[1]-1.2,1.3,1.3,'#c8f4ff');ctx.restore();}});
 uLater(fall,()=>{tg.dead=true;uLand(x,y,o);});}
// 발톱 자국(도트): 굽은 상처 한 줄을 띠 색(테두리 → 붉음 → 분홍 → 흰 속)으로 한 번 찍어 두고 회전해서 그림. dark = 남은 흉
function uGashC(L,W,cv,sd,dark){const pad=Math.ceil(W*1.3+Math.abs(cv)+3),w=Math.ceil(L)+4,h=pad*2,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),id=g.createImageData(w,h),d=id.data;
 const col=dark?[[30,8,16],[70,16,32],[120,30,48],[170,44,66]]:[[110,20,40],[224,60,84],[255,170,180],[255,255,255]];
 for(let x=0;x<w;x++){const k=clamp((x-2)/L,0,1),hw=W*Math.pow(Math.sin(k*PI_),.65)*(.82+.18*Math.sin(x*.7+sd)),yc=pad+cv*Math.sin(k*PI_);if(hw<.45)continue;
  for(let y=0;y<h;y++){const q=Math.abs(y+.5-yc)/hw,jag=(((x*31+y*17+sd*7)>>>0)%5)/10;if(q>1+jag*.45)continue;const ci=q>.8?0:q>.52?1:q>.24?2:3,p=(y*w+x)*4,cc=col[ci];d[p]=cc[0];d[p+1]=cc[1];d[p+2]=cc[2];d[p+3]=255;}}
 g.putImageData(id,0,0);return{c,pad};}
function uGashD(m,cv,rev,al){const g=lctx;g.save();g.imageSmoothingEnabled=false;g.globalAlpha=al;g.translate(Math.round(m.x),Math.round(m.y));g.rotate(m.a);g.beginPath();g.rect(-2,-cv.pad,m.L*rev+4,cv.pad*2);g.clip();g.drawImage(cv.c,-2,-cv.pad);g.restore();}

// ================= 23차: 도트 기법 총동원(도감) — 동적 조명·디더 충격 고리·CRT 색수차·메타볼 기 모음·스미어·팔레트 순환 별·떨어지는 모래 파편 =================
const BAYER4=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
// 동적 조명(노멀맵 조명 대용): 바닥에 색 빛이 번졌다 사라짐(깜빡임)
function uLight(x,y,col,R,dur,I){FX.push({k:'ug',t:0,dur:dur||.5,draw:f=>{const k=f.t/f.dur,a=(I||1)*(1-k)*(.85+.15*Math.sin(T*40)),[sx,sy]=iso(x,y,0),rr=R*TX*(1+k*.3);ctx.save();ctx.globalCompositeOperation='lighter';
 const g=ctx.createRadialGradient(sx,sy,0,sx,sy,rr);g.addColorStop(0,`rgba(${col},${.55*a})`);g.addColorStop(.5,`rgba(${col},${.2*a})`);g.addColorStop(1,`rgba(${col},0)`);ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(sx,sy,rr,rr*TY/TX,0,0,TAU);ctx.fill();ctx.restore();}});}
// 디더 충격 고리(도트 한 칸씩 · 바이어 무늬로 사라짐)
function uDRing(x,y,R,col,dur,w){FX.push({k:'u',t:0,dur:dur||.45,draw:f=>{const k=f.t/f.dur,r=R*eOut(k),a=1-k,[sx,sy]=iso(x,y,0),cx=CAMO[0]+sx*WS,cy=CAMO[1]+sy*WS,rx=Math.max(1,r*TX*WS),ry=r*TY*WS,th=Math.max(1,Math.round((w||3)*(1-k*.5))),n=Math.max(16,Math.ceil(TAU*rx));
 lctx.save();lctx.setTransform(1,0,0,1,0,0);lctx.fillStyle=`rgb(${col})`;
 for(let i=0;i<n;i++){const an=i/n*TAU,ca=Math.cos(an),sa=Math.sin(an);for(let j=0;j<th;j++){const px=Math.round(cx+ca*(rx-j)),py=Math.round(cy+sa*(ry-j*ry/rx));if(BAYER4[(px&3)+((py&3)<<2)]/16<a*(1-j/th*.6))lctx.fillRect(px,py,1,1);}}
 lctx.fillStyle='#ffffff';for(let i=0;i<n;i+=2){const an=i/n*TAU,px=Math.round(cx+Math.cos(an)*rx),py=Math.round(cy+Math.sin(an)*ry);if(BAYER4[(px&3)+((py&3)<<2)]/16<a*.8)lctx.fillRect(px,py,1,1);}
 lctx.restore();}});}
// CRT 색수차: 큰 타격 순간 빨강·파랑 채널이 좌우로 벌어짐(U.ca 초)
function uCA(){const k=Math.min(1,U.ca/.2),d=Math.max(1,Math.round(2.6*k)),id=lctx.getImageData(0,0,LW,LH),s=id.data,o=new Uint8ClampedArray(s),W4=LW*4;
 for(let y=0;y<LH;y++){const r=y*W4;for(let x=0;x<LW;x++){const p=r+x*4;s[p]=o[r+Math.min(LW-1,x+d)*4];s[p+2]=o[r+Math.max(0,x-d)*4+2];}}lctx.putImageData(id,0,0);}
// 메타볼 기 모음(모이는 동안): 구슬 여럿이 녹아 붙으며 몸으로 빨려 듦(띠 색 + 가장자리 디더)
const MBC=document.createElement('canvas');MBC.width=MBC.height=88;
function uMeta(cx,cy,k,cl){const S=88,g=MBC.getContext('2d'),id=g.createImageData(S,S),d=id.data,N=7,orbs=[],col=(cl||U.col).split(',').map(Number);
 for(let i=0;i<N;i++){const a=i/N*TAU+k*4,r=lerp(38,3,eIn(k))*(i%2?1:.8);orbs.push([S/2+Math.cos(a)*r,S/2+Math.sin(a)*r*.8,lerp(3.2,4.2,k)]);}orbs.push([S/2,S/2,2+3*k]);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){let f=0;for(const[ox,oy,r]of orbs){const dx=x-ox,dy=y-oy;f+=r*r/(dx*dx+dy*dy+.5);}if(f<.75)continue;
  const p=(y*S+x)*4;let c;if(f>5)c=[255,255,255];else if(f>2.2)c=[Math.min(255,col[0]+60),Math.min(255,col[1]+60),Math.min(255,col[2]+60)];else if(f>1)c=col;else{if(BAYER4[(x&3)+((y&3)<<2)]/16>(f-.75)/.25)continue;c=col.map(v=>v*.55);}
  d[p]=c[0];d[p+1]=c[1];d[p+2]=c[2];d[p+3]=255;}
 g.putImageData(id,0,0);lctx.save();lctx.globalCompositeOperation='lighter';lctx.drawImage(MBC,Math.round(cx-S/2),Math.round(cy-S/2));lctx.restore();}
// 스미어 프레임: 순간 이동 길에 캐릭터 폭의 빛 띠가 남았다 사라짐
function uSmear(x0,y0,z0,x1,y1,z1){const col=U.col;FX.push({k:'u',t:0,dur:.16,draw:f=>{const k=f.t/f.dur,a=iso(x0,y0,z0+16),b=iso(x1,y1,z1+16);ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ln(a,b,22*(1-k)+1,`rgba(${col},${.35*(1-k)})`);ln(a,b,9*(1-k)+1,`rgba(255,255,255,${.7*(1-k)})`);ctx.restore();}});}
// 팔레트 순환 별 + 떨어지는 모래 파편(폴링 샌드 느낌)
function uPix(x,y,z,n,col,sp){for(let i=0;i<n;i++){const a=rnd(0,TAU),s=rnd(2,7)*(sp||1);addP({kind:'px4',x,y,z:z+rnd(-4,8),vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(40,190),g:180,dur:rnd(.45,.9),s:rnd(2,4),c:col,ph:rnd(0,9),fr:2});}}
function uSand(x,y,n,col){for(let i=0;i<n;i++){const a=rnd(0,TAU),s=rnd(.8,4.2);addP({kind:'chunk',x,y,z:rnd(2,10),vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(120,320),dur:rnd(.9,1.4),s:rnd(1.2,2.2),c:i%3?`rgb(${col})`:'#ffffff',bounce:1});}}
// ================= 25차: 일반 스킬 개성 — 키트 색·재질(KFX) · 스킬 꾹(차징 hc·유지 hs·모으기 gt·퍼트리기 sc) · 디버프(머리 위 도트 아이콘) · 건 카타 · 총 난사 =================
// KFX[무기] = a 밝음 · b 중간 · c 어둠 · s 불꽃 · m 파편 재질 · h 타격 모양 · au 버프 오라 재질 (전용 무기 GE 색이 있으면 b·a를 덮어씀)
const KFX={
 sword:{a:'255,244,200',b:'255,206,90',c:'168,100,42',s:'255,226,120',m:'metal',h:'x',au:'feath'},
 rapier:{a:'236,246,255',b:'166,196,255',c:'95,134,224',s:'200,230,255',m:'star',h:'pierce',au:'star'},
 spear:{a:'220,250,255',b:'143,227,255',c:'47,127,168',s:'200,244,255',m:'wind',h:'pierce'},
 glaive:{a:'244,236,255',b:'176,140,255',c:'116,88,192',s:'228,214,255',m:'moon',h:'cres'},
 xbow:{a:'226,255,206',b:'92,196,106',c:'47,138,70',s:'200,255,170',m:'wood',h:'star'},
 bow:{a:'255,248,206',b:'255,200,90',c:'92,160,80',s:'240,255,190',m:'feather',h:'pierce'},
 gun:{a:'255,240,200',b:'255,170,80',c:'168,100,42',s:'255,200,120',m:'brass',h:'burst',au:'eye'},
 pistol:{a:'255,232,240',b:'255,120,170',c:'196,71,95',s:'255,200,150',m:'rose',h:'petal',au:'rose'},
 whip:{a:'255,206,230',b:'200,100,190',c:'90,63,154',s:'230,170,255',m:'thorn',h:'claw'},
 silk:{a:'255,240,255',b:'214,190,255',c:'168,138,230',s:'255,200,240',m:'silk',h:'petal'},
 gsword:{a:'255,206,180',b:'232,72,72',c:'92,26,42',s:'255,130,90',m:'ember',h:'x',au:'ember'},
 hammer:{a:'255,232,160',b:'255,150,60',c:'168,72,42',s:'255,180,100',m:'lava',h:'burst'},
 knuck:{a:'255,250,224',b:'255,214,90',c:'232,150,58',s:'255,240,180',m:'ki',h:'burst',au:'ki'},
 claw:{a:'255,214,214',b:'224,71,95',c:'110,31,51',s:'255,120,130',m:'blood',h:'claw',au:'blood'}};
let KFc=null,KFk='';
function KF(){const w=(CH&&CH.w)||'sword',key=w+'|'+(GE?GE.fx:'');if(key===KFk&&KFc)return KFc;const k=KFX[w]||KFX.sword;KFk=key;KFc=GE?Object.assign({},k,{b:GE.fx,a:GE.fx2||k.a,s:GE.fx}):k;return KFc;}
const rgbA=s=>s.split(',').map(Number);
// 재질별 파편(파티클): metal 금속 조각 · star 팔레트 순환 별 · wind 바람 줄 · moon 초승달 조각 · wood 나무 조각+잎 · feather 깃털 · brass 탄피 조각+연기 · rose 장미 꽃잎 · thorn 가시+꽃잎
//  · silk 비단 조각+나비 · ember 흑염 불티+돌 · lava 용암 덩어리 · ki 기 별+줄 · blood 핏방울+붉은 조각 · feath 깃털(오라) · eye 붉은 조준 빛
function kParts(x,y,z,n,m,a0,sp){const K=KF();m=m||K.m;sp=sp||1;
 for(let i=0;i<n;i++){const a=a0!=null?a0+rnd(-1,1):rnd(0,TAU),s=rnd(1.2,4.5)*sp,vx=Math.cos(a)*s,vy=Math.sin(a)*s,c2=i%2?K.a:K.b;
  if(m==='metal')addP({kind:'shard',x,y,z,vx:vx*1.5,vy:vy*1.5,vz:rnd(60,260),g:640,dur:rnd(.25,.45),s:rnd(1.6,2.8),c:c2,rot:rnd(0,6),bounce:1});
  else if(m==='star')addP({kind:'px4',x,y,z,vx:vx*.7,vy:vy*.7,vz:rnd(30,150),g:110,dur:rnd(.4,.8),s:rnd(2,3.4),c:c2,ph:rnd(0,9),fr:2});
  else if(m==='wind')addP({kind:'streak',x,y,z,vx:vx*1.4,vy:vy*1.4,vz:rnd(-20,60),g:0,dur:rnd(.18,.34),c:c2,fr:2.5});
  else if(m==='moon')addP({kind:'cres',x,y,z,vx,vy,vz:rnd(40,170),g:220,dur:rnd(.35,.6),s:rnd(2.6,4.2),c:c2,rot:a,fr:2});
  else if(m==='wood'){if(i%3===0)addP({kind:'leaf',x,y,z,vx:vx*.4,vy:vy*.4,vz:rnd(40,120),g:60,dur:rnd(.8,1.3),c:'#5cc46a',ph:rnd(0,9),fr:3});else addP({kind:'shard',x,y,z,vx,vy,vz:rnd(80,220),g:600,dur:rnd(.4,.7),s:rnd(1.6,2.6),c:i%2?'168,116,68':'220,188,140',rot:rnd(0,6),bounce:1});}
  else if(m==='feather')addP({kind:'feath',x,y,z,vx:vx*.5,vy:vy*.5,vz:rnd(40,140),g:60,dur:rnd(.7,1.2),c:i%2?K.a:'166,230,140',ph:rnd(0,9),fr:3});
  else if(m==='brass'){if(i%3===0)addP({kind:'dust',x,y,z,vx:vx*.3,vy:vy*.3,vz:rnd(10,40),g:10,dur:rnd(.4,.7),s:rnd(3,6)});else addP({kind:'shard',x,y,z,vx:vx*1.3,vy:vy*1.3,vz:rnd(80,240),g:640,dur:rnd(.3,.5),s:rnd(1.4,2.4),c:i%2?'255,200,90':'255,150,70',rot:rnd(0,6),bounce:1});}
  else if(m==='rose')addP({kind:'petal',x,y,z,vx:vx*.6,vy:vy*.6,vz:rnd(40,150),g:80,dur:rnd(.6,1.1),c:i%3?K.b:'224,71,95',ph:rnd(0,9),fr:3});
  else if(m==='thorn'){if(i%2)addP({kind:'petal',x,y,z,vx:vx*.6,vy:vy*.6,vz:rnd(40,150),g:80,dur:rnd(.6,1),c:'200,100,190',ph:rnd(0,9),fr:3});else addP({kind:'shard',x,y,z,vx,vy,vz:rnd(80,220),g:600,dur:rnd(.3,.55),s:rnd(1.6,2.6),c:'90,63,154',rot:rnd(0,6),bounce:1});}
  else if(m==='silk'){if(i%4===0)addP({kind:'bfly',x,y,z:z+6,vx:vx*.25,vy:vy*.25,vz:rnd(20,50),g:0,dur:rnd(.8,1.3),c:i%8?K.b:'244,166,184',ph:rnd(0,9),fr:1});else addP({kind:'petal',x,y,z,vx:vx*.5,vy:vy*.5,vz:rnd(40,120),g:50,dur:rnd(.7,1.2),c:c2,ph:rnd(0,9),fr:3,big:1});}
  else if(m==='ember'){if(i%2)addP({kind:'tw',x,y,z,vx:vx*.5,vy:vy*.5,vz:rnd(60,140),g:-30,dur:rnd(.35,.6),s:rnd(2,3),c:i%4===1?'60,24,48':K.b});else addP({kind:'chunk',x,y,z,vx,vy,vz:rnd(120,280),dur:rnd(.6,1),s:rnd(1.6,3),c:i%4?'#4a4462':'#2a1a24',bounce:1});}
  else if(m==='lava')addP({kind:'chunk',x,y,z,vx,vy,vz:rnd(140,320),dur:rnd(.6,1.1),s:rnd(1.6,3.2),c:i%3===0?'#ffc85a':i%3===1?'#e8963a':'#5a4a5e',bounce:1});
  else if(m==='ki'){if(i%2)addP({kind:'px4',x,y,z,vx:vx*.8,vy:vy*.8,vz:rnd(30,140),g:100,dur:rnd(.35,.7),s:rnd(2,3.2),c:K.a,ph:rnd(0,9),fr:2});else addP({kind:'streak',x,y,z,vx:vx*1.5,vy:vy*1.5,vz:rnd(-10,40),g:0,dur:rnd(.16,.28),c:K.b,fr:2});}
  else if(m==='blood'){if(i%2)addP({kind:'drop',x,y,z,vx:vx*.8,vy:vy*.8,vz:rnd(60,200),g:700,dur:rnd(.4,.7),c:i%4===1?'110,31,51':'224,71,95'});else addP({kind:'shard',x,y,z,vx:vx*1.3,vy:vy*1.3,vz:rnd(40,200),g:600,dur:rnd(.25,.45),s:rnd(1.4,2.4),c:K.a,rot:rnd(0,6)});}
  else if(m==='feath')addP({kind:'feath',x,y,z,vx:vx*.4,vy:vy*.4,vz:rnd(30,90),g:40,dur:rnd(.8,1.3),c:i%2?K.a:K.b,ph:rnd(0,9),fr:3});
  else if(m==='eye')addP({kind:'tw',x,y,z,vx:vx*.3,vy:vy*.3,vz:rnd(20,50),g:0,dur:.4,s:2.4,c:'255,110,110'});}}
// 스킬 쓸 때 캐릭터 둘레로 흩어지는 키트 파편 + 작은 고리
function kAround(n,m){const K=KF();for(let i=0;i<n;i++){const a=i/n*TAU+rnd(-.2,.2);kParts(P.x+Math.cos(a)*.35,P.y+Math.sin(a)*.3,rnd(8,30),1,m,a,1.1);}FX.push({k:'ring',x:P.x,y:P.y,R:.9,t:0,dur:.22,c:K.b});}
// 스킬 충격(바닥 색 빛 + 디더 고리 + 재질 파편 + 돌·흙 키트는 떨어지는 모래)
function kImpact(x,y,R,big){const K=KF();uLight(x,y,K.b,R*(big?1.5:1.1),big?.55:.4,big?1.1:.8);uDRing(x,y,R*(big?1.15:.95),K.b,big?.45:.35,big?4:3);if(big)uDRing(x,y,R*.6,K.a,.3,2);kParts(x,y,8,big?14:8,K.m,null,big?1.3:1);
 if(K.m==='lava'||K.m==='ember'||K.m==='metal'||K.m==='wood')uSand(x,y,big?14:7,K.m==='lava'?'232,150,58':K.m==='ember'?'92,26,42':K.m==='wood'?'168,116,68':'147,160,196');}
// 타격(적): 키트 재질 파편 + 치명타 별 · 화면 방향(타격 모양 회전용)
function kHit(x,y,z,crit,tier){const K=KF(),[ax,ay]=iso(P.x,P.y,0),[bx,by]=iso(x,y,0),big=tier&&tier!=='light';
 kParts(x,y,z,(big?5:3)+(crit?3:0),K.m,Math.atan2(y-P.y,x-P.x),big?1.2:1);if(crit||tier==='skill')uPix(x,y,z,crit?6:3,K.a);return Math.atan2(by-ay,bx-ax)||0;}
// 타격 모양(Squash & Stretch): x 십자 베기 · pierce 늘어난 찌르기 · claw 세 줄 · burst 터짐 · petal 꽃잎 · cres 초승달 · 그 외 별
function kHitDraw(f){const k=f.t/f.dur,[sx,sy]=iso(f.x,f.y,f.z),r=(9+16*eOut(k))*f.s,c=f.c||'255,255,240',a=1-k,W=tintW(c,.45); // 27차: 가운데도 흰색 대신 키트 색을 옅게ctx.save();ctx.globalCompositeOperation='lighter';ctx.translate(sx,sy);
 if(f.ring){ctx.strokeStyle=`rgba(${c},${.75*a})`;ctx.lineWidth=2.2*a+.6;ctx.beginPath();ctx.ellipse(0,0,r*1.15,r*.88,0,0,TAU);ctx.stroke();}
 ctx.rotate(f.a||0);
 if(f.sh==='x'){for(const s of[-1,1]){ctx.save();ctx.rotate(s*.8);const L=r*1.25,w=3.4*a+1;ctx.fillStyle=`rgba(${c},${.9*a})`;ctx.beginPath();ctx.moveTo(-L,0);ctx.lineTo(0,-w);ctx.lineTo(L,0);ctx.lineTo(0,w);ctx.closePath();ctx.fill();ctx.fillStyle=`rgba(${W},${a})`;ctx.fillRect(-L*.7,-.6,L*1.4,1.2);ctx.restore();}}
 else if(f.sh==='pierce'){const L=r*(1.5+.9*k),w=r*.26*a+1;ctx.fillStyle=`rgba(${c},${.9*a})`;ctx.beginPath();ctx.moveTo(-L*.35,0);ctx.lineTo(0,-w);ctx.lineTo(L,0);ctx.lineTo(0,w);ctx.closePath();ctx.fill();
  ctx.fillStyle=`rgba(${W},${a})`;ctx.beginPath();ctx.moveTo(-L*.15,0);ctx.lineTo(0,-w*.4);ctx.lineTo(L*.7,0);ctx.lineTo(0,w*.4);ctx.closePath();ctx.fill();ctx.strokeStyle=`rgba(${c},${.6*a})`;ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,0,r*.35,r*.6,0,0,TAU);ctx.stroke();}
 else if(f.sh==='claw'){ctx.rotate(.9);for(let i=-1;i<=1;i++){const L=r*(1.1-.15*Math.abs(i)),y=i*r*.34;ctx.fillStyle=`rgba(${c},${.9*a})`;ctx.beginPath();ctx.moveTo(-L,y+L*.12);ctx.lineTo(0,y-1.8*a-.6);ctx.lineTo(L,y-L*.12);ctx.lineTo(0,y+1.8*a+.6);ctx.closePath();ctx.fill();ctx.fillStyle=`rgba(${W},${a})`;ctx.fillRect(-L*.6,y-.5,L*1.2,1);}}
 else if(f.sh==='burst'){ctx.fillStyle=`rgba(${c},${.55*a})`;ctx.beginPath();ctx.arc(0,0,r*.6,0,TAU);ctx.fill();ctx.strokeStyle=`rgba(${c},${.9*a})`;ctx.lineWidth=1.6;ctx.beginPath();for(let i=0;i<10;i++){const q=i/10*TAU,r0=r*.45,r1=r*(i%2?.95:1.35);ctx.moveTo(Math.cos(q)*r0,Math.sin(q)*r0*.8);ctx.lineTo(Math.cos(q)*r1,Math.sin(q)*r1*.8);}ctx.stroke();ctx.fillStyle=`rgba(${W},${a})`;ctx.beginPath();ctx.arc(0,0,r*.3,0,TAU);ctx.fill();}
 else if(f.sh==='petal'){for(let i=0;i<5;i++){ctx.save();ctx.rotate(i/5*TAU+k*1.2);ctx.fillStyle=`rgba(${c},${.85*a})`;ctx.beginPath();ctx.ellipse(r*.5,0,r*.45,r*.2,0,0,TAU);ctx.fill();ctx.restore();}ctx.fillStyle=`rgba(${W},${a})`;ctx.beginPath();ctx.arc(0,0,r*.22,0,TAU);ctx.fill();}
 else if(f.sh==='cres'){ctx.fillStyle=`rgba(${c},${.9*a})`;ctx.beginPath();for(let j=0;j<=12;j++){const q=lerp(-2.2,2.2,j/12);ctx.lineTo(Math.cos(q)*r,Math.sin(q)*r*.85);}for(let j=12;j>=0;j--){const q=lerp(-2.2,2.2,j/12);ctx.lineTo(Math.cos(q)*r*.6+r*.3,Math.sin(q)*r*.6);}ctx.closePath();ctx.fill();ctx.fillStyle=`rgba(${W},${a})`;ctx.beginPath();ctx.arc(r*.1,0,r*.2,0,TAU);ctx.fill();}
 else{const st=r0=>{ctx.beginPath();for(let i=0;i<8;i++){const q=i*Math.PI/4,rr=i%2?r0*.22:r0;ctx.lineTo(Math.cos(q)*rr,Math.sin(q)*rr*.8);}ctx.closePath();ctx.fill();};ctx.fillStyle=`rgba(${c},${.9*a})`;st(r);ctx.fillStyle=`rgba(${W},${a})`;st(r*.55);}
 ctx.restore();}
// 총구 섬광(모양 3가지 번갈아): 0 길쭉한 별 · 1 원뿔 · 2 십자
function kMfl(f){const k=f.t/f.dur,[sx,sy]=iso(f.x,f.y,f.z),[ex,ey]=iso(f.x+Math.cos(f.a),f.y+Math.sin(f.a),f.z),r=(7+5*k)*f.s,a=1-k;ctx.save();ctx.globalCompositeOperation='lighter';ctx.translate(sx,sy);ctx.rotate(Math.atan2(ey-sy,ex-sx));ctx.fillStyle=`rgba(${f.c},${.85*a})`;
 if(f.sh===0){ctx.beginPath();ctx.moveTo(0,-r*.35);ctx.lineTo(r*1.6,0);ctx.lineTo(0,r*.35);ctx.lineTo(-r*.3,0);ctx.closePath();ctx.fill();ctx.fillRect(r*.2,-r*.9,1.6,r*1.8);}
 else if(f.sh===1){ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(r*1.3,-r*.7);ctx.lineTo(r*1.05,0);ctx.lineTo(r*1.3,r*.7);ctx.closePath();ctx.fill();}
 else{ctx.fillRect(-r*.2,-1.2,r*1.7,2.4);ctx.fillRect(r*.35,-r*.6,2.2,r*1.2);ctx.beginPath();ctx.arc(r*.4,0,r*.4,0,TAU);ctx.fill();}
 ctx.fillStyle=`rgba(255,255,255,${a})`;ctx.beginPath();ctx.arc(r*.25,0,r*.28,0,TAU);ctx.fill();ctx.restore();}
// 베기 궤적 꼬리를 바이어 무늬 점으로(Palette & Dithering): 화면 픽셀 단위로 찍음
function kDither(o,i_,N,fade,col){const g=lctx;g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='lighter';g.fillStyle=`rgb(${col})`;const n=Math.floor(N*.45);
 for(let i=0;i<n;i++){const th=i/n*fade*.9;for(let j=0;j<4;j++){const w=j/4,x=CAMO[0]+lerp(i_[i][0],o[i][0],w)*WS,y=CAMO[1]+lerp(i_[i][1],o[i][1],w)*WS;for(let dx=0;dx<2;dx++){const px=Math.round(x)+dx,py=Math.round(y);if(BAYER4[(px&3)+((py&3)<<2)]/16<th)g.fillRect(px,py,1,1);}}}g.restore();}
// 키트 발사체 그림: pbul 관통탄(굵은 주황) · rose 장미탄(분홍 나선) · slug 과열 강탄 · kbul 건 카타 탄 · xw 십자 검기 · cres 회전 초승달(RotSprite)
function kProj(b){const lk=b.look;if(lk!=='pbul'&&lk!=='rose'&&lk!=='slug'&&lk!=='kbul'&&lk!=='xw'&&lk!=='cres')return false;
 const[hx,hy]=iso(b.x,b.y,b.z),sp=Math.hypot(b.vx,b.vy)||1,ux=b.vx/sp,uy=b.vy/sp,K=KF(),hd=[hx,hy];shadow(b.x,b.y,.08,b.z,.3);ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 if(lk==='pbul'){ln(iso(b.x-ux*1.1,b.y-uy*1.1,b.z),hd,5,'rgba(255,120,50,.5)');ln(iso(b.x-ux*.7,b.y-uy*.7,b.z),hd,3,'rgba(255,190,90,.95)');ln(iso(b.x-ux*.3,b.y-uy*.3,b.z),hd,1.4,'rgba(255,255,230,1)');}
 else if(lk==='rose'){for(let j=0;j<10;j++){const q=j/10,ph=(b.ph||0)+b.t*38-q*7,o=.16*(1-q*.4),px=-uy*Math.cos(ph)*o,py=ux*Math.cos(ph)*o,[x,y]=iso(b.x-ux*q*1.1+px,b.y-uy*q*1.1+py,b.z+Math.sin(ph)*o*ZU*.8);ctx.fillStyle=`rgba(${j%2?K.b:'255,210,230'},${1-q})`;ctx.fillRect(x-1.2,y-1.2,2.4,2.4);}
  ln(iso(b.x-ux*.5,b.y-uy*.5,b.z),hd,2.6,`rgba(${K.b},.9)`);ln(iso(b.x-ux*.2,b.y-uy*.2,b.z),hd,1.2,'rgba(255,255,255,1)');}
 else if(lk==='slug'){ln(iso(b.x-ux*1.3,b.y-uy*1.3,b.z),hd,9,'rgba(255,90,40,.4)');ln(iso(b.x-ux*.8,b.y-uy*.8,b.z),hd,5,'rgba(255,160,70,.85)');const g=ctx.createRadialGradient(hx,hy,0,hx,hy,11);g.addColorStop(0,'rgba(255,250,220,1)');g.addColorStop(.5,'rgba(255,150,60,.7)');g.addColorStop(1,'rgba(255,80,40,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(hx,hy,11,0,TAU);ctx.fill();}
 else if(lk==='kbul'){ln(iso(b.x-ux*.55,b.y-uy*.55,b.z),hd,2.4,`rgba(${K.b},.85)`);ln(iso(b.x-ux*.2,b.y-uy*.2,b.z),hd,1.1,'rgba(255,240,200,1)');}
 else if(lk==='xw'){const r=b.r*1.3,a2=1-b.t/(b.t+b.life)*.5;for(const s of[-1,1]){const a=b.face+s*PI_/4,p1=iso(b.x+Math.cos(a)*r,b.y+Math.sin(a)*r,b.z),p2=iso(b.x-Math.cos(a)*r,b.y-Math.sin(a)*r,b.z);ln(p1,p2,9,`rgba(${K.c},${.5*a2})`);ln(p1,p2,5,`rgba(${K.b},${.85*a2})`);ln(p1,p2,1.8,`rgba(255,255,255,${a2})`);}}
 else if(lk==='cres'){const r=b.r*TX*.9;ctx.translate(hx,hy);ctx.scale(1,TY/TX);ctx.rotate(b.face+Math.sin(b.t*20)*.12);const pth=(R0,ri,off)=>{ctx.beginPath();for(let j=0;j<=12;j++){const q=lerp(-2.3,2.3,j/12);ctx.lineTo(Math.cos(q)*R0,Math.sin(q)*R0);}for(let j=12;j>=0;j--){const q=lerp(-2.3,2.3,j/12);ctx.lineTo(Math.cos(q)*R0*ri+R0*off,Math.sin(q)*R0*ri*1.05);}ctx.closePath();ctx.fill();};
  ctx.fillStyle=`rgba(${K.c},.5)`;pth(r*1.08,.62,.36);ctx.fillStyle=`rgba(${K.b},.85)`;pth(r,.6,.38);ctx.fillStyle='rgba(255,255,255,.9)';pth(r*.96,.82,.16);}
 ctx.restore();return true;}
// 키트 탄 한 발(손 위치: 쌍권총은 좌우 손, sd=±1) + 총구 섬광 + 탄피(옆으로 튀어 바닥에서 튕김)
function kGun(a,sd,o){const p=P,ca=Math.cos(a),sa=Math.sin(a),dual=WEP[CH.w].dual,off=dual?sd*.17:0,mx=p.x+ca*.5-sa*off,my=p.y+sa*.5+ca*off;
 if(!o.nob)B.push({type:'shot',look:o.look||'bullet',x:mx,y:my,z:20,vx:ca*o.spd,vy:sa*o.spd,face:a,r:o.r||.18,life:o.life,t:0,hit:new Set(),dmg:o.dmg,src:SHOT_SRC,pierce:o.pierce||0,vis:o.vis||0,kb:o.kb||2,tier:o.tier||'light',boom:o.boom?o.boom*S.areaMul:0,boomMul:o.boomMul||0,ret:0,db:o.db,dbv:o.dbv,lf:o.tier==='light'?1:0,ph:rnd(0,TAU)});
 if(o.nofx)return;FX.push({k:'mfl',x:mx,y:my,z:20,a,t:0,dur:o.big?.08:.06,sh:(p.aN||p.kTot||0)%3,s:o.big?1.5:1,c:KF().b});
 const ea=a+(dual?sd:1)*PI_/2+rnd(-.4,.4),es=rnd(1.4,2.8);addP({kind:'case',x:mx-ca*.2,y:my-sa*.2,z:22,vx:Math.cos(ea)*es,vy:Math.sin(ea)*es,vz:rnd(110,220),g:800,dur:rnd(.9,1.4),c:'255,200,90',rot:rnd(0,6),bounce:1,fr:1.2});sfx('gun');}
function kPush(o){B.push(Object.assign({type:'shot',z:20,t:0,hit:new Set(),src:SHOT_SRC,pierce:0,kb:3,tier:'light',boom:0,boomMul:0,ret:0,ph:rnd(0,TAU)},o));}

// ---- 디버프(적) ----
// 출혈 bld(중첩 bldN, 최대 5) · 화상 burn · 독 poi · 둔화 slow · 휘감김 ent · 갑옷 깨기 brk(받는 피해 +25%) · 별빛 표식 mk(5 → 별빛 폭발)
// · 사냥 표식 hunt(치명 피해 +35%) · 가시 thn(움직인 거리만큼 피해) · 공포 fear · 기절 stun · 데드아이 표식 dEye
let KDB=null; // 지금 맞히는 기술의 디버프({k,v} 또는 이름)
// 26차: 캐릭터(키트)별 패시브 — 그 캐릭터 디버프를 활용. db = 그 키트가 거는 디버프(설명용)
const DBD={brk:['갑옷 깨기','받는 피해 +25%(보스 +15%), 4초'],mark:['별빛 표식','5번 쌓이면 별빛 폭발'],bleed:['출혈','0.5초마다 피해, 최대 5중첩'],slow:['둔화','이동이 느려짐'],
 poison:['독','오래 지속되는 피해, 최대 3중첩'],hunt:['사냥 표식','치명타 피해 +35%'],burn:['화상','짧고 센 지속 피해'],thorn:['가시 박힘','움직일수록 피해'],ent:['휘감김','묶여서 거의 못 움직임'],fear:['공포','달아나고 공격 못 함'],stun:['기절','잠깐 아무것도 못 함'],ki:['기 게이지','때릴 때마다 쌓여 공격력 +2.5%씩(최대 10)']};
const PASV={sword:{n:'기사의 결단',db:['brk'],d:'갑옷 깨진 적에게 주는 피해 +20% · 그 적을 쓰러뜨리면 스킬 쿨타임 1초 감소'},
 rapier:{n:'별의 궤적',db:['mark'],d:'별빛 표식 4번이면 폭발 · 폭발 피해 +70% · 폭발마다 체력 2% 회복'},
 spear:{n:'상처 벌리기',db:['bleed'],d:'출혈 중첩마다 주는 피해 +5%(최대 +25%)'},
 glaive:{n:'달빛 수확',db:['slow'],d:'둔화된 적에게 주는 피해 +20% · 둔화된 적을 쓰러뜨리면 초승달 검기 발사'},
 xbow:{n:'맹독 화살',db:['poison'],d:'독 최대 5중첩 · 독에 걸린 적이 쓰러지면 독이 주변 적에게 번짐'},
 bow:{n:'사냥 본능',db:['hunt'],d:'사냥 표식 적에게 주는 피해 +20% · 그 적이 쓰러지면 가장 가까운 적에게 표식이 옮겨 감'},
 gun:{n:'화약 연쇄',db:['burn'],d:'화상 입은 적이 쓰러지면 폭발해 주변에 피해와 화상'},
 pistol:{n:'장미 출혈',db:['bleed'],d:'출혈 최대 8중첩 · 출혈 피해 +50%'},
 whip:{n:'가시 고문',db:['thorn'],d:'가시 박힌 적에게 주는 피해 +15% · 가시 피해 2배'},
 silk:{n:'비단 고치',db:['ent'],d:'휘감긴 적에게 주는 피해 +25% · 휘감김 시간 +50%'},
 gsword:{n:'공포의 군주',db:['fear','stun'],d:'공포·기절에 걸린 적에게 주는 피해 +30%'},
 hammer:{n:'분쇄',db:['brk','stun'],d:'갑옷 깨기 효과 강화(받는 피해 +40%, 보스 +25%) · 기절한 적 피해 +15%'},
 knuck:{n:'기 해방',db:['ki','stun'],d:'기 게이지가 가득(10)이면 다음 타격이 기공 폭발(주변 큰 피해) 후 기 게이지 절반'},
 claw:{n:'피의 축제',db:['bleed'],d:'출혈 중인 적을 때리면 피해의 3% 회복 · 출혈 5중첩 이상인 적 피해 +20%'}};
function pW(){return CH&&CH.w;}
function pasKill(e){const w=pW();if(!w||e.type==='dummy')return;const kd=KDB;
 try{if(w==='sword'&&e.brk>0){for(let i=0;i<P.cdk.length;i++)P.cdk[i]=Math.max(0,P.cdk[i]-1);FX.push({k:'ring',x:P.x,y:P.y,R:.8,t:0,dur:.25,c:'255,220,120'});}
 else if(w==='glaive'&&e.slow>0){const t=nearestEnemy(8,null,0);itemBlade(t?Math.atan2(t.y-P.y,t.x-P.x):Math.atan2(e.y-P.y,e.x-P.x),1.2);}
 else if(w==='xbow'&&e.poi>0){KDB={k:'poison'};itemBoom(e.x,e.y,1.6,.4,'150,220,110');for(let i=0;i<10;i++)addP({kind:'glow',x:e.x+rnd(-.8,.8),y:e.y+rnd(-.6,.6),z:rnd(6,20),dur:.7,s:5,c:'140,210,100',g:0});}
 else if(w==='bow'&&e.hunt>0){let b=null,bd=9;for(const q of E){if(q===e||q.dead||q.hide)continue;const d=Math.hypot(q.x-e.x,q.y-e.y);if(d<bd){bd=d;b=q;}}if(b){dbf(b,'hunt',6);FX.push({k:'ring',x:b.x,y:b.y,R:.7,t:0,dur:.3,c:'255,214,110'});}}
 else if(w==='gun'&&e.burn>0){KDB={k:'burn'};itemBoom(e.x,e.y,1.7,.9,'255,150,70',true);}
 else if(w==='soul'){for(const k of SKEL)if(k.dead)k.rv=Math.max(0,k.rv-2);for(let j=0;j<5;j++)addP({kind:'glow',x:e.x+rnd(-.3,.3),y:e.y+rnd(-.3,.3),z:rnd(8,24),vx:(P.x-e.x)*.8,vy:(P.y-e.y)*.8,vz:rnd(10,40),g:0,dur:.7,s:4,c:'176,120,255'});}}finally{KDB=kd;}}
function kiBurst(e){const p=P;p.ki=5;const K=KF();G.flash=Math.max(G.flash,.15);U.ca=Math.max(U.ca||0,.1);uDRing(p.x,p.y,2.2,K.a,.4,3);const kd=KDB;KDB={k:'stun',v:.6};try{itemBoom(p.x+Math.cos(p.face)*.8,p.y+Math.sin(p.face)*.8,2.1,2.6,K.b,true);}finally{KDB=kd;p.kiB=0;}}
function dbf(e,k,v){if(!e||e.dead||e.hide||!k||!S)return;if(Array.isArray(k)){for(const q of k)dbf(e,q,v);return;}
 const bs=e.type==='boss'||e.type==='dummy',hv=heavyE(e),Tm=bs?.6:1;
 if(k==='bleed'){e.bld=Math.max(e.bld||0,3);e.bldN=Math.min(pW()==='pistol'?8:5,(e.bldN||0)+(v||1));e.bldD=S.atk*.06*(pW()==='pistol'?1.5:1);}
 else if(k==='burn'){e.burn=Math.max(e.burn||0,2.5);e.bd=Math.max(e.bd||0,S.atk*.3);}
 else if(k==='poison'){e.poi=4;e.pn=Math.min(pW()==='xbow'?5:3,(e.pn||0)+1);e.pd=Math.max(e.pd||0,S.atk*.14);}
 else if(k==='slow')e.slow=Math.max(e.slow||0,(v||2)*Tm);
 else if(k==='ent'){e.ent=Math.max(e.ent||0,(v||2.4)*Tm*(pW()==='silk'?1.5:1));e.slow=Math.max(e.slow||0,e.ent);}
 else if(k==='brk')e.brk=Math.max(e.brk||0,v||4);
 else if(k==='mark'){e.mk=(e.mk||0)+(v||1);e.mkT=4;if(e.mk>=(pW()==='rapier'?4:5)){e.mk=0;markBurst(e);}}
 else if(k==='hunt')e.hunt=Math.max(e.hunt||0,v||5);
 else if(k==='thorn'){if(!(e.thn>0)){e.thX=e.x;e.thY=e.y;e.thA=0;}e.thn=Math.max(e.thn||0,v||3.2);}
 else if(k==='fear'){if(!hv){e.fear=Math.max(e.fear||0,v||1.2);killTG(e);}else if(pW()==='soul')e.slow=Math.max(e.slow||0,(v||1.2)*Tm);}
 else if(k==='stun'){if(!hv){e.stun=Math.max(e.stun,v||.7);killTG(e);}}}
function markBurst(e){const K=KFX.rapier,x=e.x,y=e.y;sfx('crit');sfx('tink');G.shake=Math.max(G.shake,5);G.hs=Math.max(G.hs,.05);
 uDRing(x,y,1.5,K.b,.4,3);uDRing(x,y,.9,'255,255,255',.28,2);uLight(x,y,K.b,2,.45,1);uPix(x,y,24,14,K.a,1.2);FX.push({k:'hitf',x,y,z:24,t:0,dur:.24,a:0,s:2,c:K.a,ring:true});
 const kd=KDB,h0=HSRC;KDB=null;HSRC='skill';try{for(const q of E){if(q.dead||q.hide||q.st==='drop')continue;if(Math.hypot(q.x-x,q.y-y)<1.25+q.r){const cr=rollC();hurtEnemy(q,S.atk*1.8*(pW()==='rapier'?1.7:1)*(cr?1.8:1),q.x-x||.01,q.y-y,3,60,.35,cr);}}}finally{KDB=kd;HSRC=h0;}if(pW()==='rapier'&&P.hp>0)P.hp=Math.min(S.maxhp,P.hp+S.maxhp*.02);}
function kDmg(e,crit){let m=1;const w=pW();if(e.brk>0)m*=w==='hammer'?(e.type==='boss'?1.25:1.4):(e.type==='boss'?1.15:1.25);
 if(w==='sword'&&e.brk>0)m*=1.2;else if(w==='spear'&&e.bldN>0)m*=1+.05*Math.min(5,e.bldN);else if(w==='glaive'&&e.slow>0)m*=1.2;else if(w==='bow'&&e.hunt>0)m*=1.2;
 else if(w==='whip'&&e.thn>0)m*=1.15;else if(w==='silk'&&e.ent>0)m*=1.25;else if(w==='gsword'&&(e.fear>0||e.stun>0))m*=1.3;else if(w==='hammer'&&e.stun>0)m*=1.15;else if(w==='soul'&&(e.fear>0||(heavyE(e)&&e.slow>0)))m*=1.2;else if(w==='claw'&&e.bldN>=5)m*=1.2;if(crit&&e.hunt>0)m*=1.35;if(CH&&CH.w==='knuck'&&P.ki>0&&HSRC!=='item')m*=1+.025*P.ki;return m;}
function kAfterHit(e){if(KDB&&!e.dead)dbf(e,KDB.k||KDB,KDB.v);if(!CH)return;const w=CH.w;
 if(w==='knuck'&&(HSRC==='atk'||HSRC==='skill'||HSRC==='hold')){if(P.ki>=10&&!P.kiB){P.kiB=1;kiBurst(e);}else{P.ki=Math.min(10,(P.ki||0)+1);P.kiT=2.6;}}
 if(w==='claw'&&e.bldN>0&&P.hp>0&&P.hp<S.maxhp&&e.lastD)P.hp=Math.min(S.maxhp,P.hp+e.lastD*.03);
 if(w==='claw'&&HSRC==='atk'&&!e.dead&&Math.random()<.5)dbf(e,'bleed',1);
 if(P.deT>T&&!e.dead)e.dEye=1;}
// 매 프레임: 디버프 시간·지속 피해 · 기 게이지 감소 · 버프 오라 · 야성 잔상 · 데드아이 끝 · 과열 식음
function kTick(dt){if(!S)return;
 for(const e of E){if(e.dead)continue;
  if(e.bld>0){e.bld-=dt;e.blT=(e.blT||0)+dt;if(Math.random()<dt*(3+e.bldN*1.5))addP({kind:'drop',x:e.x+rnd(-.2,.2),y:e.y,z:e.z+rnd(10,30),vx:rnd(-.4,.4),vy:rnd(-.2,.2),vz:rnd(0,40),g:500,dur:.45,c:'224,71,95'});if(e.blT>=.5){e.blT-=.5;dotHit(e,e.bldD*e.bldN,'#ff7a8a');}}else e.bldN=0;
  if(e.ent>0){e.ent-=dt;if(Math.random()<dt*5)addP({kind:'petal',x:e.x+rnd(-.25,.25),y:e.y,z:e.z+rnd(8,30),vx:0,vy:0,vz:-8,g:0,dur:.5,c:'214,190,255',ph:rnd(0,9)});}
  if(e.brk>0)e.brk-=dt;if(e.hunt>0)e.hunt-=dt;if(e.mkT>0){e.mkT-=dt;if(e.mkT<=0)e.mk=0;}
  if(e.thn>0){e.thn-=dt;const d=Math.hypot(e.x-e.thX,e.y-e.thY);e.thA+=d;e.thX=e.x;e.thY=e.y;if(e.thA>=.55){e.thA-=.55;dotHit(e,S.atk*.32*(pW()==='whip'?2:1),'#e4a6ff');sparks(e.x,e.y,e.z+18,3,'230,170,255');}}}
 const p=P;if(p.kiT>0)p.kiT-=dt;else if(p.ki>0){p.kiD=(p.kiD||0)+dt;if(p.kiD>=.3){p.kiD=0;p.ki--;}}
 if(kBuffOn()&&Math.random()<dt*14){const K=KF(),a=rnd(0,TAU),r=rnd(.35,.6);kParts(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.8,rnd(6,36),1,K.au||K.m,a+PI_/2,.35);}
 if(CH&&CH.w==='claw'&&p.bf&&p.bf.ls&&p.bf.ls.t>0&&p.st!=='idle'){p.gaT=(p.gaT||0)-dt;if(p.gaT<=0){p.gaT=.07;GH.push({x:p.x,y:p.y,z:p.z,face:p.face,pose:knightPose(p),t:0,dur:.24});}}
 if(p.deT&&T>=p.deT){p.deT=0;deadVolley();}
 if(p.heat>0&&p.st!=='auto')p.heat=Math.max(0,p.heat-dt*.8);
 if(p.heat>.8&&Math.random()<dt*10){const a=p.face;addP({kind:'dust',x:p.x+Math.cos(a)*.5,y:p.y+Math.sin(a)*.5,z:24,vx:0,vy:0,vz:rnd(30,60),g:-10,dur:.5,s:rnd(2,4)});}}
function kBuffOn(){const b=P.bf;if(!b)return false;for(const k in b)if(b[k].t>0)return true;return false;}
// 버프·최대 차징·기 게이지 가득·건 카타 중엔 외곽선이 키트 색으로 순환(Palette Swap)
function kSAO(){if(P.st==='dead'||P.hide||!CH)return false;const sc=P.st==='skc'&&P.scS&&P.scS.hc&&P.scK>=P.scS.hc.n;if(!(kBuffOn()||P.ki>=8||P.st==='kata'||sc))return false;const K=KF();return{a:rgbA(K.a),b:rgbA(K.b)};}
// 데드아이 끝: 표식 남은 적에게 차례로 붉은 한 발(치명타)
function deadVolley(){const L=E.filter(e=>e.dEye&&!e.dead&&!e.hide);for(const e of E)e.dEye=0;if(!L.length)return;sfx('crit');G.flash=Math.max(G.flash,.15);U.ca=Math.max(U.ca||0,.12);
 L.forEach((e,i)=>FX.push({k:'delay',t:0,dur:.04+i*.06,f:()=>{if(e.dead||P.st==='dead')return;const a=Math.atan2(e.y-P.y,e.x-P.x);P.face=a;FX.push({k:'beam',x0:P.x+Math.cos(a)*.4,y0:P.y+Math.sin(a)*.4,x1:e.x,y1:e.y,t:0,dur:.18,c:'255,110,110'});FX.push({k:'mfl',x:P.x+Math.cos(a)*.5,y:P.y+Math.sin(a)*.5,z:20,a,t:0,dur:.08,sh:0,s:1.4,c:'255,110,110'});sfx('gun');
  const h0=HSRC;HSRC='skill';try{hurtEnemy(e,S.atk*2.6*1.8,Math.cos(a),Math.sin(a),5,0,.4,true);}finally{HSRC=h0;}hitSpark(e.x,e.y,e.z+18,true,'skill',e);feel('heavy',true);}}));}

// ---- 스킬 꾹: hc 차징 · hs 유지 · gt 모으기 · sc 퍼트리기 · pull0 쓰는 순간 끌어모음 ----
const SKC_T=.16;
function startSkc(i,s,inpA){const p=P;p.st='skc';p.t=0;p.scI=i;p.scS=s;p.scK=0;p.vx*=.3;p.vy*=.3;p.sd=s;p.sslot=i;p.face=inpA!=null?inpA:aimDir(null,s.aim||s.rng||(s.R||2)+1.5);
 if(s.gt)FX.push({k:'ug',t:0,dur:9,own:'skc',draw:kGatherDraw});}
function updSkc(dt,mv,inpA,wx,wy){const p=P,s=p.scS,held=skHeld(p.scI),h=s.hc||{n:0,t:.4};
 if(mv){const k=1-Math.exp(-10*dt);p.vx=lerp(p.vx,wx*S.spd*.3,k);p.vy=lerp(p.vy,wy*S.spd*.3,k);}else{const f=Math.exp(-14*dt);p.vx*=f;p.vy*=f;}
 const t=s.kind==='sweep'&&s.rot?null:nearestEnemy(s.aim||WEP[CH.w].aim||s.rng||4.5,inpA,inpA!=null?aimCone():0),a=t?Math.atan2(t.y-p.y,t.x-p.x):inpA!=null?inpA:p.face;p.face+=angD(p.face,a)*Math.min(1,dt*10);
 const k=held&&p.t>=SKC_T&&h.n?clamp(Math.floor((p.t-SKC_T)/h.t)+1,0,h.n):p.scK;
 if(k>p.scK){p.scK=k;const K=KF(),mx=k>=h.n;sfx('tink');FX.push({k:'ring',x:p.x,y:p.y,R:.6+k*.25,t:0,dur:.22,c:mx?K.a:K.b});kParts(p.x,p.y,30,mx?10:5,null,null,.7);if(mx){uDRing(p.x,p.y,1.3,K.a,.35,2);G.shake=Math.max(G.shake,2);}}
 if(held&&p.t>=SKC_T&&Math.random()<dt*22){const K=KF(),a2=rnd(0,TAU),r=rnd(.7,1.2);addP({kind:'tw',x:p.x+Math.cos(a2)*r,y:p.y+Math.sin(a2)*r*.8,z:rnd(10,40),vx:-Math.cos(a2)*r*2.6,vy:-Math.sin(a2)*r*2.1,vz:0,g:0,dur:.36,s:2.2,c:h.n&&p.scK>=h.n?K.a:K.b});}
 if(s.gt&&held&&p.t>=SKC_T)gatherTick(dt,s);
 if(s.rise){const zt=held&&p.t>=SKC_T?14+12*p.scK:p.z;p.z=lerp(p.z,zt,1-Math.exp(-6*dt));}
 const mxT=SKC_T+h.n*h.t+(s.gt?1.1:.9);if(!held||p.t>=mxT)scRelease(inpA);}
function scRelease(inpA){const p=P,s=p.scS,i=p.scI,k=p.scK,mx=s.hc&&k>=s.hc.n;for(const f of FX)if(f.own==='skc')f.dur=0;
 const s2=Object.assign({},s,s.hf?s.hf(s,k):{},{scK:k});p.cdk[i]=s.cd();
 if(mx){const K=KF();U.ca=Math.max(U.ca||0,.14);G.flash=Math.max(G.flash,.12);uDRing(p.x,p.y,1.8,K.b,.4,3);uLight(p.x,p.y,K.b,2.2,.4,1);}
 if(s.sc&&s.gt&&p.t>=SKC_T+.15)scatterFrom(p.x,p.y,(s.R||2.4)*S.areaMul*1.2,s.sc);
 if(s.rise&&!s2.moon)p.z=0;p.st='idle';p.t=0;runSkill(s2,i,inpA);}
function gatherTick(dt,s){const g=s.gt,px=P.x+Math.cos(P.face)*(g.d||0),py=P.y+Math.sin(P.face)*(g.d||0),R=g.R*S.areaMul;
 for(const e of E){if(e.dead||e.hide||e.st==='drop'||heavyE(e))continue;const dx=px-e.x,dy=py-e.y,d=Math.hypot(dx,dy);if(d>R||d<.35)continue;const sp=(g.s||5.5)*(.6+.4*(1-d/R)),k=1-Math.exp(-9*dt);e.vx=lerp(e.vx,dx/d*sp,k);e.vy=lerp(e.vy,dy/d*sp,k);e.stun=Math.max(e.stun,.15);killTG(e);if(Math.random()<dt*6)dust(e.x,e.y,1,.6);}}
// 바로 끌어모음(위치 절반 + 속도) / 사방으로 날려 보냄
function gatherNow(x,y,R,ring){const r0=ring||.5;for(const e of E){if(e.dead||e.hide||e.st==='drop'||heavyE(e))continue;const dx=x-e.x,dy=y-e.y,d=Math.hypot(dx,dy);if(d>R||d<r0)continue;const k=(d-r0)/d;e.x+=dx*k*.5;e.y+=dy*k*.5;collide(e);e.vx=dx*k*3;e.vy=dy*k*3;e.stun=Math.max(e.stun,.35);killTG(e);dust(e.x,e.y,2,.7);}kSwirl(x,y,R,.3);}
function scatterFrom(x,y,R,kb,db){const K=KF();for(const e of E){if(e.dead||e.hide||e.st==='drop')continue;const dx=e.x-x,dy=e.y-y,d=Math.hypot(dx,dy)||.01;if(d>R+e.r)continue;if(db)dbf(e,db.k||db,db.v);if(heavyE(e))continue;e.vx+=dx/d*kb/e.mass;e.vy+=dy/d*kb/e.mass;e.vz=Math.max(e.vz,120);e.stun=Math.max(e.stun,.45);killTG(e);}
 dustRing(x,y,14,R*.6);uDRing(x,y,R,K.b,.4,3);for(let i=0;i<16;i++){const a=i/16*TAU;addP({kind:'streak',x:x+Math.cos(a)*.5,y:y+Math.sin(a)*.4,z:rnd(6,24),vx:Math.cos(a)*R*3,vy:Math.sin(a)*R*3,vz:0,g:0,dur:.28,c:i%2?K.a:K.b,fr:2});}G.shake=Math.max(G.shake,6);sfx('swing3');}
function kSwirl(x,y,R,dur){const K=KF();for(let i=0;i<18;i++){const a=i/18*TAU,r=R*rnd(.6,1);addP({kind:'streak',x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,z:rnd(6,28),vx:-Math.cos(a)*r/dur-Math.sin(a)*2,vy:-Math.sin(a)*r/dur+Math.cos(a)*2,vz:0,g:0,dur,c:i%2?K.a:K.b});}}
// 모으는 동안 바닥: 안으로 좁아지는 점선 고리 셋 + 소용돌이 줄
function kGatherDraw(f){if(P.st!=='skc'||!P.scS||!P.scS.gt){f.dur=0;return;}const g=P.scS.gt,K=KF(),x=P.x+Math.cos(P.face)*(g.d||0),y=P.y+Math.sin(P.face)*(g.d||0),R=g.R*S.areaMul;gpBegin(0);ctx.lineWidth=.05;ctx.setLineDash([.3,.2]);
 for(let j=0;j<3;j++){const r=R*(1-((T*.75+j/3)%1));ctx.lineDashOffset=-T*2*(j+1);ctx.strokeStyle=`rgba(${K.b},${.25+.45*(1-r/R)})`;ctx.beginPath();ctx.arc(x,y,Math.max(.05,r),0,TAU);ctx.stroke();}
 ctx.setLineDash([]);ctx.strokeStyle=`rgba(${K.a},.45)`;ctx.lineWidth=.035;for(let i=0;i<6;i++){const a=i/6*TAU+T*2.5;ctx.beginPath();for(let s=0;s<=10;s++){const q=s/10,rr=R*(1-q),aa=a+q*2.2;s?ctx.lineTo(x+Math.cos(aa)*rr,y+Math.sin(aa)*rr):ctx.moveTo(x+Math.cos(aa)*rr,y+Math.sin(aa)*rr);}ctx.stroke();}ctx.restore();}
// 유지(hs): 기술이 한 바퀴 끝날 때 아직 누르고 있으면 다시(최대 max초), 끝나면 넘긴 시간 × cd만큼 쿨타임 +
function hsMore(){const p=P,s=p.sd;if(!s||!s.hs||p.hsI==null||p.hsI<0)return false;const el=T-p.hsT0;if(p.hsB==null)p.hsB=el;
 if(skHeld(p.hsI)&&el<s.hs.max){p.hsN=(p.hsN||0)+1;const K=KF();FX.push({k:'ring',x:p.x,y:p.y,R:.7,t:0,dur:.18,c:K.b});return true;}hsEnd();return false;}
function hsEnd(){const p=P;if(p.hsI==null||p.hsI<0)return;const s=p.sd,el=T-p.hsT0,ex=s&&s.hs?Math.max(0,el-(p.hsB==null?el:p.hsB))*s.hs.cd:0;if(ex>0)p.cdk[p.hsI]+=ex;p.hsI=-1;}

// ---- 건 카타(쌍권총사): 제자리에서 몸을 돌리며 가까운 적부터 360° 자동 난사, 꾹 유지 ----
function startKata(s){const p=P;p.st='kata';p.t=0;p.kF=0;p.kI=0;p.kA=p.face;p.kB=p.face+PI_;p.kTot=0;p.kF0=p.face;p.kD=p.face;p.kPs=0;p.vx*=.2;p.vy*=.2;sfx('swing3');const K=KF();uDRing(p.x,p.y,1.4,K.b,.3,2);}
// 31차: 빙빙 돌지 않고 0.22초마다 새 자세로 홱 — 몸·머리가 오른손 총구 쪽을 보고, 왼손은 다른 쪽을 겨눔(총알은 안 보임, 판정은 둘레 펄스)
function updKata(dt,mv,wx,wy){const p=P,s=p.sd,K=KF();
 if(mv){const k=1-Math.exp(-8*dt);p.vx=lerp(p.vx,wx*S.spd*.3,k);p.vy=lerp(p.vy,wy*S.spd*.3,k);}else{const f=Math.exp(-12*dt);p.vx*=f;p.vy*=f;}
 p.kPs-=dt;if(p.kPs<=0){p.kPs=.22/Math.min(1.6,aspdNow());p.kD=p.kD+(Math.random()<.5?1:-1)*rnd(1,2.6);p.kA=p.kD+rnd(-.2,.2);p.kB=p.kD+(Math.random()<.5?1:-1)*rnd(1.1,2.3);}
 {let d=p.kD-p.face;d=Math.atan2(Math.sin(d),Math.cos(d));p.face+=d*(1-Math.exp(-28*dt));}p.kF-=dt;
 while(p.kF<=0){p.kF+=s.iv/aspdNow();p.kTot++;const sd=p.kTot%2?1:-1;
  // 쏠 때마다 그 손의 총구를 새 방향으로(몸 기준 앞 반원 + 가끔 뒤로 넘겨 쏘기)
  const na=(sd>0?p.kA:p.kB)+rnd(-.12,.12);
  kGun(na,sd,{nob:1,tier:'light',nofx:p.kTot%3===2});}
 p.kP=(p.kP||0)-dt;if(p.kP<=0){p.kP+=.15/aspdNow();const R=s.R*.62*S.areaMul;KDB={k:'bleed',v:.34};HSRC='skill';
  for(const e of E){if(e.dead||e.hide||e.st==='drop'||e.z>60)continue;const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy);if(d>R+e.r)continue;const cr=rollC();hurtEnemy(e,S.atk*s.mul*2*(cr?1.8:1),dx/(d||1),dy/(d||1),1.2,0,.12,cr);hitSpark(e.x+rnd(-.2,.2),e.y+rnd(-.2,.2),e.z+14,cr,'light',e);}
  KDB=null;}
 for(const e of E){if(e.dead||e.hide||heavyE(e))continue;if(Math.hypot(e.x-p.x,e.y-p.y)<3.2)e.slow=Math.max(e.slow||0,.3);}
 if(Math.random()<dt*16){const a=rnd(0,TAU),r=rnd(.5,.95);addP({kind:'petal',x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r*.8,z:rnd(10,30),vx:-Math.sin(a)*1.5,vy:Math.cos(a)*1.5,vz:rnd(10,40),g:30,dur:.6,c:Math.random()<.5?K.b:'224,71,95',ph:rnd(0,9),fr:2});}
 p.kL=(p.kL||0)-dt;if(p.kL<=0){p.kL=.18;uLight(p.x,p.y,K.b,1.6,.25,.6);FX.push({k:'ring',x:p.x,y:p.y,R:1.1,t:0,dur:.18,c:K.b});}
 if(p.t>=s.dur){if(hsMore())p.t=0;else kataEnd(s);}}
function kataEnd(s){const p=P,K=KF(),R=s.R*.7*S.areaMul;for(let i=0;i<8;i++)kGun(p.face+i/8*TAU,i%2?1:-1,{nob:1,big:1,nofx:i%2});
 KDB={k:'bleed',v:.5};HSRC='skill';for(const e of E){if(e.dead||e.hide||e.st==='drop'||e.z>60)continue;const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy);if(d>R+e.r)continue;const cr=rollC();hurtEnemy(e,S.atk*s.mul*3.2*(cr?1.8:1),dx/(d||1),dy/(d||1),3,0,.2,cr);hitSpark(e.x,e.y,e.z+14,cr,'heavy',e);}KDB=null;
 uDRing(p.x,p.y,2.4,K.b,.4,3);uDRing(p.x,p.y,1.4,K.a,.3,2);G.shake=Math.max(G.shake,7);sfx('crit');U.ca=Math.max(U.ca||0,.1);p.st='hrec';p.t=0;p.hrd=.2;}

// ---- 꾹 난사(총잡이·쌍권총사를 다르게) ----
// 총잡이: 다섯 발마다 관통탄(굵은 주황 · 화상), 오래 쏘면 총열 과열(붉어짐·흔들림↑) → 떼면 과열 강탄(작은 폭발)
// 쌍권총사: 좌우 손 번갈아, 여덟 발마다 장미탄(분홍 나선 · 관통 · 출혈, 속사 모드 중엔 네 발마다), 움직이며 쏘면 부채꼴, 탄피 두 줄
function autoShot(h,inpA,mv){const p=P,pi=CH.w==='pistol';p.aN=(p.aN||0)+1;const n=p.aN,a=aimDir(inpA);p.face=a;
 if(pi){const sd=n%2?1:-1,qk=P.qkOn>T,every=qk?4:8,aa=a+(mv?sd*rnd(.14,.34):rnd(-.05,.05));
  if(n%every===0){kGun(a,sd,{look:'rose',spd:23,life:.42,kb:3,dmg:S.atk*h.mul*2.6,pierce:4,db:'bleed',tier:'heavy',big:1});sfx('crit');}
  else kGun(aa,sd,{look:'bullet',spd:25,life:.34,kb:1.3,dmg:S.atk*h.mul,tier:'light'});
  p.vx-=Math.cos(a)*.5;p.vy-=Math.sin(a)*.5;}
 else{p.heat=Math.min(1.3,(p.heat||0)+.055);const jit=.08+Math.max(0,p.heat-.6)*.2;
  if(n%5===0){kGun(a,1,{look:'pbul',spd:30,life:.36,kb:3.5,dmg:S.atk*h.mul*2.4,pierce:3,db:'burn',tier:'heavy',big:1});G.shake=Math.max(G.shake,2.5);}
  else kGun(a+rnd(-jit,jit),1,{look:'bullet',spd:25,life:.36,kb:1.3,dmg:S.atk*h.mul,tier:'light'});
  if(n%4===0)addP({kind:'dust',x:p.x+Math.cos(a)*.6,y:p.y+Math.sin(a)*.6,z:20,vx:Math.cos(a)*.6,vy:Math.sin(a)*.6,vz:20,g:0,dur:.45,s:rnd(3,5)});
  p.vx-=Math.cos(a)*.6;p.vy-=Math.sin(a)*.6;}}
function autoEnd(h){const p=P;
 if(CH.w==='gun'&&p.heat>=.8){const a=p.face;kGun(a,1,{look:'slug',spd:24,life:.5,kb:8,dmg:S.atk*h.mul*7,pierce:5,boom:.9,boomMul:1.4,db:'burn',tier:'skill',r:.3,big:1});G.shake=Math.max(G.shake,7);G.hs=Math.max(G.hs,.05);U.ca=Math.max(U.ca||0,.1);sfx('crit');p.vx-=Math.cos(a)*5;p.vy-=Math.sin(a)*5;smoke(p.x+Math.cos(a)*.5,p.y+Math.sin(a)*.5,6);p.heat=0;}
 else if(CH.w==='pistol'&&(p.aN||0)>=14){for(const sd of[-1,1])kGun(p.face+sd*.08,sd,{look:'rose',spd:23,life:.42,kb:3,dmg:S.atk*h.mul*2.2,pierce:3,db:'bleed',tier:'heavy'});sfx('crit');}
 p.aN=0;}

// ---- 춤추는 검(펜서): 둘레를 도는 레이피어 3자루 ----
function graceBlades(s){const dur=s.dur*(1+(IA.skBuffT||0)),b={type:'bfn',x:P.x,y:P.y,z:0,life:dur,t:0,n:s.blades,hT:new Map()};
 const pos=i=>{const a=b.t*5.2+i/b.n*TAU;return[P.x+Math.cos(a)*.95,P.y+Math.sin(a)*.95,a];};
 b.u=(b_,dt)=>{for(let i=0;i<b.n;i++){const[x,y]=pos(i);if(Math.random()<dt*8)addP({kind:'px4',x,y,z:22,vx:0,vy:0,vz:10,g:0,dur:.3,s:2,c:KF().a,ph:rnd(0,9)});
  for(const e of E){if(e.dead||e.hide||e.st==='drop'||e.z>50)continue;if(Math.hypot(e.x-x,e.y-y)<.42+e.r){if(T-(b.hT.get(e)||0)<.38)continue;b.hT.set(e,T);const cr=rollC(),h0=HSRC;KDB={k:'mark',v:.5};HSRC='skill';try{hurtEnemy(e,S.atk*.32*(cr?1.8:1),e.x-P.x||.01,e.y-P.y,1.5,0,.15,cr);}finally{KDB=null;HSRC=h0;}hitSpark(e.x,e.y,e.z+18,cr,'light',e);sfx('tink');}}}};
 b.L=L=>{for(let i=0;i<b.n;i++){const[x,y,a]=pos(i);L.push({d:y,f:()=>{const K=KF(),da=a+PI_/2,ca=Math.cos(da),sa=Math.sin(da),al=Math.min(1,b.life/.3),tip=iso(x+ca*.42,y+sa*.42,24),hl=iso(x-ca*.2,y-sa*.2,22),gd=iso(x-ca*.1,y-sa*.1,22);
   ctx.save();ctx.globalAlpha=al;ctx.lineCap='round';ln(hl,tip,3.2,`rgb(${K.c})`);ln(hl,tip,1.6,`rgb(${K.a})`);ctx.globalCompositeOperation='lighter';ln(gd,tip,5,`rgba(${K.b},.35)`);el(gd[0],gd[1],2.2,1.4,`rgb(${K.b})`);ctx.restore();}});}};
 B.push(b);}
// 비단 리본(Verlet 느낌): 손에서 대상까지 물결치며 감기는 넓은 띠
function silkRibbon(x0,y0,x1,y1,dur){FX.push({k:'u',t:0,dur:dur||.4,draw:f=>{const K=KF(),k=f.t/f.dur,a=1-eIn(k),N=12,pts=[];for(let i=0;i<=N;i++){const q=i/N,w=Math.sin(q*PI_)*(.35*(1-k)),ph=f.t*24-q*8,dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1;pts.push(iso(lerp(x0,x1,q)-dy/l*Math.sin(ph)*w,lerp(y0,y1,q)+dx/l*Math.sin(ph)*w,18+Math.cos(ph)*6*(1-k)));}
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';for(const[w,c]of[[7,`rgba(${K.c},${.7*a})`],[4.5,`rgba(${K.b},${.9*a})`],[1.6,`rgba(255,255,255,${a})`]]){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();}ctx.restore();}});}
// 그물 덫(석궁수): 펼쳐졌다 조여 드는 그물
function netFx(x,y,R){FX.push({k:'ug',t:0,dur:.55,draw:f=>{const K=KF(),k=f.t/f.dur,r=R*(k<.35?eOut(k/.35):1-.6*eIn((k-.35)/.65)),a=1-k*.6;gpBegin(0);ctx.strokeStyle=`rgba(${K.a},${.8*a})`;ctx.lineWidth=.035;
 for(let i=0;i<10;i++){const q=i/10*TAU;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(q)*r,y+Math.sin(q)*r);ctx.stroke();}for(const m of[.35,.7,1]){ctx.beginPath();for(let i=0;i<=10;i++){const q=i/10*TAU;ctx.lineTo(x+Math.cos(q)*r*m,y+Math.sin(q)*r*m);}ctx.stroke();}ctx.restore();}});}
// 장미 폭발(채찍술사 끌어당기기 끝)
function roseBoom(x,y,R,mul,db){const K=KF();kImpact(x,y,R,false);kParts(x,y,14,14,'rose',null,1.3);G.shake=Math.max(G.shake,5);sfx('slam');FX.push({k:'hitf',x,y,z:16,t:0,dur:.22,a:0,sh:'petal',s:1.8,c:K.b,ring:true});
 const kd=KDB,h0=HSRC;KDB=db||null;HSRC='skill';try{for(const e of E){if(e.dead||e.hide||e.st==='drop')continue;if(Math.hypot(e.x-x,e.y-y)<R+e.r){const cr=rollC();hurtEnemy(e,S.atk*mul*(cr?1.8:1),e.x-x||.01,e.y-y,4,140,.5,cr);hitSpark(e.x,e.y,e.z+18,cr,'heavy',e);}}}finally{KDB=kd;HSRC=h0;}}
// 대지 균열(대검사 대지 가르기 차징): 앞으로 균열 + 바위 가시가 차례로 솟음
function fissure(x,y,a,n,mul){for(let i=0;i<n;i++){const d=.9+i*.6,fx=x+Math.cos(a)*d,fy=y+Math.sin(a)*d;if(solid(fx,fy))break;FX.push({k:'delay',t:0,dur:.06+i*.06,f:()=>{FX.push({k:'spike',x:fx,y:fy,t:0,dur:.62,seed:rnd(0,9)});scrapeLite(fx,fy,a);kParts(fx,fy,4,3,null,null,.8);G.shake=Math.max(G.shake,4);if(i%2===0)sfx('slam');
  const kd=KDB,h0=HSRC;KDB='stun';HSRC='skill';try{for(const e of E){if(e.dead||e.hide||e.st==='drop'||e.z>40)continue;if(Math.hypot(e.x-fx,e.y-fy)<.6+e.r){const cr=rollC();hurtEnemy(e,S.atk*mul*(cr?1.8:1),Math.cos(a)*.2,Math.sin(a)*.2,2,260,.6,cr);hitSpark(e.x,e.y,e.z+18,cr,'heavy',e);}}}finally{KDB=kd;HSRC=h0;}}});}}
// 꿰뚫는 화살(궁수): 꿰인 적을 끌고 가다 벽·끝에서 폭발
function pinBoom(b){const n=(b.pinned||[]).filter(e=>!e.dead).length;if(!n&&!b.wallP)return;const x=b.x-b.vx*.02,y=b.y-b.vy*.02;kImpact(x,y,1.4,true);kParts(x,y,14,10,'feather',null,1.4);G.shake=Math.max(G.shake,8);sfx('slam');
 const kd=KDB;KDB={k:'hunt'};try{skillImpact(x,y,1.4*S.areaMul,1.5+.3*n,false);}finally{KDB=kd;}for(const e of b.pinned||[])if(!e.dead&&!heavyE(e))e.stun=Math.max(e.stun,1.1);}
// 강궁·조준 사격 끝까지: 맞은 자리 깃털/독 파편 폭발
function fbBurst(b,e){const x=e.x,y=e.y,K=KF();kParts(x,y,16,10,null,null,1.3);uDRing(x,y,1,K.b,.3,2);
 const kd=KDB,h0=HSRC;KDB=b.db?{k:b.db}:null;HSRC='skill';try{for(const q of E){if(q===e||q.dead||q.hide||q.st==='drop')continue;if(Math.hypot(q.x-x,q.y-y)<1+q.r){const cr=rollC();hurtEnemy(q,S.atk*.7*(cr?1.8:1),q.x-x||.01,q.y-y,3,0,.3,cr);hitSpark(q.x,q.y,q.z+16,cr,'light',q);}}}finally{KDB=kd;HSRC=h0;}}

// ---- 화면 위(양자화 전): 차징 메타볼·단계 표시·저격 조준선·수류탄 궤적·과열 총열·기 구슬 / 함성 붉은 기운 ----
function kOverlay(ox,oy,psx,psy){const p=P;if(!G.map||p.hide||!CH||p.st==='dead')return;const K=KF(),cx=ox+psx*WS,cy=oy+(psy-16)*WS,g=lctx;
 if(p.st==='skc'&&p.scS&&p.t>=SKC_T){const s=p.scS,h=s.hc;
  if(h){const k=clamp((p.t-SKC_T)/(h.n*h.t),0,1);kMeta(cx,cy-4,.1+.9*k,p.scK>=h.n?K.a:K.b);
   const n=h.n,y=Math.round(oy+(psy-64)*WS),x0=Math.round(cx-(n*6-1)/2),fl=p.scK>=n&&Math.floor(T*16)%2;for(let j=0;j<n;j++){const x=x0+j*6,on=j<p.scK;g.fillStyle='#1a1420';g.fillRect(x-1,y-2,7,7);g.fillStyle=on?(fl?'#ffffff':`rgb(${K.b})`):'#4a3a54';g.fillRect(x+1,y,3,3);g.fillRect(x+2,y-1,1,5);g.fillRect(x,y+1,5,1);}}
  if(s.id==='snipe'){const a=p.face,L=s.aim||12;let ex=p.x,ey=p.y;for(let d=.5;d<=L;d+=.1){const x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d;if(solid(x,y))break;ex=x;ey=y;}
   const A=iso(p.x+Math.cos(a)*.55,p.y+Math.sin(a)*.55,20),B2=iso(ex,ey,20),st=h?p.scK/h.n:0;g.save();g.globalCompositeOperation='lighter';g.strokeStyle=`rgba(255,80,60,${.25+.5*st})`;g.lineWidth=Math.max(1,3-2*st);g.beginPath();g.moveTo(ox+A[0]*WS,oy+A[1]*WS);g.lineTo(ox+B2[0]*WS,oy+B2[1]*WS);g.stroke();g.fillStyle='rgba(255,220,200,.9)';g.fillRect(Math.round(ox+B2[0]*WS)-1,Math.round(oy+B2[1]*WS)-1,3,3);g.restore();}
  if(s.id==='nade'&&s.hf){const s2=Object.assign({},s,s.hf(s,p.scK)),t=nearestEnemy(s2.lob+1,null,0);let tx,ty;if(t){tx=t.x;ty=t.y;}else{tx=p.x+Math.cos(p.face)*s2.lob*.7;ty=p.y+Math.sin(p.face)*s2.lob*.7;}const dd=Math.hypot(tx-p.x,ty-p.y);if(dd>s2.lob){tx=p.x+(tx-p.x)/dd*s2.lob;ty=p.y+(ty-p.y)/dd*s2.lob;}
   const TT=.6,z0=26,vz=(0-z0+.5*GRAV*TT*TT)/TT;g.fillStyle=`rgb(${K.a})`;for(let j=1;j<16;j++){if((j+Math.floor(T*12))%3===0)continue;const q=j/16,tt=q*TT,z=z0+vz*tt-.5*GRAV*tt*tt,[a2,b2]=iso(lerp(p.x,tx,q),lerp(p.y,ty,q),Math.max(0,z));g.fillRect(Math.round(ox+a2*WS),Math.round(oy+b2*WS),2,2);}
   const R=s2.boom*S.areaMul,[c2,d2]=iso(tx,ty,0);g.strokeStyle=`rgba(${K.b},.8)`;g.lineWidth=1;g.beginPath();g.ellipse(ox+c2*WS,oy+d2*WS,R*TX*WS,R*TY*WS,0,0,TAU);g.stroke();}}
 if(CH.w==='gun'&&p.st==='auto'&&p.heat>.55){const a=p.face,[mx,my]=iso(p.x+Math.cos(a)*.55,p.y+Math.sin(a)*.55,20),X=ox+mx*WS,Y=oy+my*WS,r=4+7*(p.heat-.55),gr=g.createRadialGradient(X,Y,0,X,Y,r*2);gr.addColorStop(0,`rgba(255,${Math.round(200-110*Math.min(1,p.heat))},80,.85)`);gr.addColorStop(1,'rgba(255,60,40,0)');g.save();g.globalCompositeOperation='lighter';g.fillStyle=gr;g.fillRect(X-r*2,Y-r*2,r*4,r*4);g.restore();}
 if(CH.w==='knuck'&&p.ki>0){const n=Math.ceil(p.ki/2);for(let j=0;j<n;j++){const a=T*3+j/n*TAU,X=Math.round(cx+Math.cos(a)*11),Y=Math.round(cy+Math.sin(a)*5);g.fillStyle=p.ki>=8?'#ffffff':`rgb(${K.b})`;g.fillRect(X-1,Y-1,2,2);}}
 if(p.cryT>T){const k=1-(p.cryT-T)/.6;kMeta(cx,cy-4,Math.max(.02,1-k),'232,72,72');}}
// 디버프 아이콘(양자화 뒤, 화면 픽셀): 적 체력 막대 위에 5×5 도트, 표식·출혈은 아래 점으로 중첩 수
const DBIC={bld:['..r..','.rrr.','rrrrr','rrRrr','.rrr.'],burn:['..o..','.oo..','.oyo.','oyyyo','.ooo.'],poi:['.g...','...g.','.ggg.','ggGgg','.ggg.'],slow:['..b..','b.b.b','.bbb.','b.b.b','..b..'],
 ent:['ll...','.ll.l','..ll.','l.ll.','...ll'],brk:['wwwww','w.r.w','wrr.w','.wrw.','..w..'],mk:['..s..','sssss','.sss.','.s.s.','s...s'],hunt:['..y..','.y.y.','yy.yy','.y.y.','..y..'],
 thn:['k...k','.kpk.','.pkp.','.kpk.','k...k'],fear:['.ppp.','p.p.p','ppppp','.p.p.','.ppp.'],eye:['.rrr.','r...r','r.R.r','r...r','.rrr.']};
const DBC={r:'#e0475f',R:'#ffc0c6',o:'#e8963a',y:'#ffe08a',g:'#5cc46a',G:'#a6ffb8',b:'#8fe3ff',l:'#b08cff',w:'#e6ecf7',s:'#c8f4ff',k:'#a88ae6',p:'#b08cff'};
function kIcons(ox,oy){const g=lctx;for(const e of E){if(e.dead||e.hide||e.st==='drop')continue;const L=[];
 if(e.bld>0)L.push('bld');if(e.burn>0)L.push('burn');if(e.poi>0)L.push('poi');if(e.ent>0)L.push('ent');else if(e.slow>.35)L.push('slow');if(e.brk>0)L.push('brk');if(e.mk>0)L.push('mk');if(e.hunt>0)L.push('hunt');if(e.thn>0)L.push('thn');if(e.fear>0)L.push('fear');if(e.dEye)L.push('eye');
 if(!L.length)continue;const[ax,ay]=iso(e.x,e.y,e.z),hb=e.type==='boss'?104:(HBH[e.type]||40)+6,n=L.length,x0=Math.round(ox+ax*WS-(n*6-1)/2),y0=Math.round(oy+(ay-hb)*WS)-6;
 for(let j=0;j<n;j++){const ic=DBIC[L[j]],x=x0+j*6;g.fillStyle='#1a1420';g.fillRect(x-1,y0-1,7,7);for(let yy=0;yy<5;yy++)for(let xx=0;xx<5;xx++){const c=ic[yy][xx];if(c!=='.'){g.fillStyle=DBC[c];g.fillRect(x+xx,y0+yy,1,1);}}
  const m=L[j]==='mk'?Math.floor(e.mk):L[j]==='bld'&&e.bldN>1?e.bldN:0;for(let q=0;q<m;q++){g.fillStyle=L[j]==='mk'?'#ffffff':'#ff7a8a';g.fillRect(x+q,y0+6,1,1);}}}}

// ---- 키트별 일반 스킬 설정: db 디버프(dbv 세기) · hc/hf 차징 · hs 유지 · gt 모으기 · sc 퍼트리기 · pull0 시작 때 모음 · 그 밖은 기술별 표시 ----
const KSK={
 cross:{db:'brk',hc:{n:2,t:.32},hf:(s,k)=>({R:s.R*(1+.12*k),mul:s.mul*(1+.22*k),xw:k})},
 pierce:{db:'mark',dbv:.5,hs:{max:2.2,cd:1.4}},grace:{blades:3},fleche:{db:'mark',dbv:2},
 skewer:{db:'bleed',hc:{n:3,t:.28},hf:(s,k)=>({dur:s.dur*(1+.3*k),mul:s.mul*(1+.18*k),endMul:s.endMul*(1+.2*k),kb:s.kb+2*k})},
 thrusts:{db:'bleed',dbv:.5,hs:{max:2.2,cd:1.2}},
 repel:{gt:{R:3.6,d:0,s:6},hc:{n:2,t:.4},sc:9,hf:(s,k)=>({R:s.R*(1+.15*k),mul:s.mul*(1+.3*k),kbS:s.kbS+3*k})},
 reap:{db:'slow',rise:1,gt:{R:3.6,d:1.6,s:6.5},hc:{n:2,t:.38},hf:(s,k)=>k>0?{kind:'sweep',moon:k,R:3.3,arc:1.25,hits:k>=2?[.07,.27]:[.09],dur:k>=2?.5:.36,rot:0,mul:s.mul*(k>=2?1.9:2.3),stun:.9,tier:'skill',z0:P.z}:{}}, // 27차: 모으며 떠오름 → 초승달 베기 1(덜 참)/2(가득)
 crescent:{db:'slow',look:'cres',hc:{n:2,t:.3},hf:(s,k)=>({n_:1+k,spread:k?.2+.05*k:0,mul:s.mul*(1+.1*k),r:s.r*(1+.15*k)})},
 gsweep:{db:'slow',kbS:9},
 scatter:{db:'poison',hc:{n:2,t:.32},hf:(s,k)=>({n_:s.n_+2*k,spread:s.spread*(1-.22*k),mul:s.mul*(1+.1*k),spd:s.spd*(1+.1*k)})},
 trap:{db:'poison',net:1},rain:{db:'poison',hs:{max:2.6,cd:1.5}},
 multi:{db:'hunt',hs:{max:2.2,cd:1.3}},pin:{db:'hunt',pin:1},arrowrain:{db:'hunt',hunt:1},
 snipe:{db:'burn',hc:{n:3,t:.26},hf:(s,k)=>({mul:s.mul*(1+.25*k),pierce:s.pierce+3*k,spd:s.spd*(1+.1*k),kb:s.kb+2*k,wind:Math.max(.12,s.wind-.1*k)})},
 nade:{db:'burn',hc:{n:2,t:.35},hf:(s,k)=>({lob:s.lob*(1+.4*k),boom:s.boom*(1+.15*k),boomMul:s.boomMul*(1+.15*k)})},
 fan:{db:'bleed',dbv:.5,hc:{n:2,t:.3},hf:(s,k)=>({burst:s.burst+k,n_:s.n_+k,spread:s.spread*(1+.1*k)})},
 lash:{db:'thorn',hs:{max:2.4,cd:1.3}},pull:{db:'thorn',roseBoom:1},bind:{db:'thorn'},
 silkspin:{db:'ent',gt:{R:3.8,d:0,s:6},hc:{n:2,t:.45},sc:9,hf:(s,k)=>({R:s.R*(1+.12*k),mul:s.mul*(1+.25*k)})},
 petal:{db:'ent',hc:{n:2,t:.32},hf:(s,k)=>({n_:s.n_+2*k,spread:s.spread*(1+.25*k),mul:s.mul*(1+.08*k)})},
 veil:{db:'ent',dbv:3},
 cleave:{db:'stun',hc:{n:2,t:.38},hf:(s,k)=>({R:s.R*(1+.15*k),mul:s.mul*(1+.2*k),fis:k})},
 gale:{db:'fear',dbv:.8,hc:{n:2,t:.35},hf:(s,k)=>({r:s.r*(1+.25*k),mul:s.mul*(1+.25*k),spd:s.spd*(1+.1*k),blk:k>=2?1:0})},
 hquake:{db:'brk',quakeG:1},hspin:{db:'stun',dbv:.4,hs:{max:2.4,cd:1.3},pullIn:1},
 hline:{db:'brk',hc:{n:2,t:.35},hf:(s,k)=>({pts:s.pts.concat(Array.from({length:2*k},(_,j)=>[5.5+j*1.1,1.35+j*.08,.5+j*.1])),dur:s.dur+.2*k})},
 upper:{pull0:{R:2.6,d:.75,ring:.45}},flurry:{hs:{max:2.4,cd:1.2}},suplex:{scatterL:1},
 pounce:{db:'bleed',hc:{n:3,t:.26},hf:(s,k)=>({dur:s.dur*(1+.3*k),mul:s.mul*(1+.15*k)})},
 rend:{db:'bleed',hs:{max:2.2,cd:1.2}}};
for(const id in KSK)if(SKD[id])Object.assign(SKD[id],KSK[id]);
SKD.kata={n:'건 카타',lbl:'KATA',kind:'kata',cd:7,dur:.9,iv:.05,mul:.36,R:6.5,hs:{max:2.6,cd:1.3},icon:'kata'};
FKIT.gun.sk=['fan','kata','quick'];
// 꾹 누르기(일반 공격) 단계·디버프
Object.assign(WEP.sword.hold,{ch:1,min:.33,st:3,m0:2.2,m1:4.6,db:'brk'});
Object.assign(WEP.rapier.hold,{ch:.7,min:.35,st:2,m0:2,m1:4,db:'mark',dbv:1});
Object.assign(WEP.claw.hold,{ch:.75,min:.35,st:2,m0:2,m1:4,db:'bleed',dbv:2});
Object.assign(WEP.spear.hold,{ch:.9,min:.3,st:2,db:'bleed'});
Object.assign(WEP.glaive.hold,{auto:1,ext:1.4,db:'slow'});
Object.assign(WEP.xbow.hold,{st:3,db:'poison'});Object.assign(WEP.bow.hold,{st:3,db:'hunt'});
Object.assign(WEP.gun.hold,{mul:.36});Object.assign(WEP.pistol.hold,{mul:.3});
Object.assign(WEP.whip.hold,{db:'thorn'});Object.assign(WEP.silk.hold,{db:'ent'});
Object.assign(WEP.gsword.hold,{db:'fear',dbv:.7,vortex:1});Object.assign(WEP.hammer.hold,{st:2,db:'brk'});Object.assign(WEP.knuck.hold,{st:3});
Object.assign(SKDD,{
 cross:'X자로 두 번 베기 · 치명타 +35% · 꾹: 2단계 차징, 십자 검기 발사 · 갑옷 깨기',oath:'5초 동안 공격 속도 +35% · 강타에 검기 · 금빛 깃털 오라',parry:'누르는 동안 막기 자세 · 막 맞는 순간이면 피해 0 + 주변 적을 끌어모아 원형 반격 · 갑옷 깨기',
 pierce:'여덟 번 빠르게 찌르기 · 치명타 +25% · 꾹: 누르는 동안 계속(쿨타임 증가) · 별빛 표식',grace:'5초 동안 치명타 +30% · 공격 속도 +25% · 둘레를 도는 레이피어 3자루',fleche:'빛처럼 돌진하며 찌르기 · 지나간 적 별빛 표식 +2',
 skewer:'적을 꿰어 끌고 돌진한 뒤 내던지기 · 꾹: 3단계로 거리 증가 · 출혈',thrusts:'일곱 번 빠르게 찌르기 · 꾹: 누르는 동안 계속(쿨타임 증가) · 출혈',repel:'창을 크게 휘돌려 밀어내기 · 기절 · 꾹: 회오리로 끌어모은 뒤 쳐내기',
 reap:'넓게 베며 끌어당기기 · 꾹: 끌어모으며 공중으로 떠올라 초승달 베기(덜 차면 1번, 가득 차면 2번) · 둔화',crescent:'초승달 참격 관통 · 꾹: 2단계로 1→3장 · 둔화',gsweep:'글레이브를 크게 휘돌려 두 번 베기 · 사방으로 날림 · 둔화',
 scatter:'볼트 다섯 발 부채꼴 · 꾹: 2단계로 발 수 증가·퍼짐 감소 · 독',trap:'밟으면 그물로 주변 적까지 끌어당겨 묶는 덫 · 최대 3개 · 독',rain:'가까운 적 주변 볼트 비 · 꾹: 누르는 동안 계속(쿨타임 증가) · 독',
 multi:'관통 화살 세 발 연속 · 꾹: 누르는 동안 계속(쿨타임 증가) · 사냥 표식',pin:'잠깐 조준 후 적을 꿰어 끌고 가다 벽·끝에서 폭발 · 사냥 표식',arrowrain:'사냥 표식 적 우선 화살비 · 사냥 표식',
 snipe:'잠깐 조준 후 일직선 관통 저격 · 꾹: 3단계로 관통·피해 증가 · 화상',nade:'던지면 터지는 수류탄 · 꾹: 멀리 던지기(궤적 표시) · 파편 화상',deadeye:'4초 동안 치명타 100% · 공격 속도 +30% · 맞힌 적 표식, 끝날 때 표식 적에게 자동 한 발',
 fan:'부채꼴로 세 번 연사 · 꾹: 2단계로 연사 증가 · 출혈',kata:'제자리에서 몸을 돌리며 사방으로 난사, 둘레의 적 모두에게 계속 피해 · 꾹: 누르는 동안 계속(쿨타임 증가) · 주변 둔화 · 출혈',quick:'4초 동안 공격 속도 +50% · 치명타 +20% · 장미탄 두 배',
 lash:'네 번 연속 채찍질 · 꾹: 누르는 동안 계속(쿨타임 증가) · 가시 박힘',pull:'적들을 끌어당겨 모은 자리에 장미 폭발 · 기절 · 가시 박힘',bind:'주변 적 1.9초 속박 · 가시 박힘',
 silkspin:'비단을 휘감아 돌며 다섯 번 베기 · 꾹: 끌어모았다 놓으면 퍼트림 · 휘감김',petal:'꽃잎 바람 세 갈래 관통 · 꾹: 2단계로 갈래 증가 · 휘감김',veil:'주변 적을 비단으로 묶기 · 긴 휘감김',
 cleave:'뛰어올라 땅 가르기 · 꾹: 2단계로 앞으로 균열과 바위 솟음 · 기절',warcry:'주변 적 공포 · 체력 12% 회복 · 6초 동안 흡수 12% · 붉은 기운',gale:'넓은 검풍 관통 · 꾹: 2단계로 크기·피해 증가, 끝까지 모으면 흑염 · 공포',
 hquake:'뛰어올라 땅 내려찍기 · 주변 적을 끌어모아 띄움 · 갑옷 깨기',hspin:'해머를 돌리며 세 번 강타 · 꾹: 누르는 동안 계속, 끌어당김(쿨타임 증가) · 기절',hline:'앞으로 이어지는 지진파 · 꾹: 2단계로 길이 증가 · 갑옷 깨기',
 upper:'회오리로 끌어모아 함께 올려치기',flurry:'나아가며 여섯 번 연타 · 꾹: 누르는 동안 계속(쿨타임 증가)',suplex:'적을 붙잡아 뒤로 내리꽂기 · 충격파로 주변 퍼트림',
 pounce:'덮쳐 들어가 끝에 회전 할퀴기 · 꾹: 3단계로 거리 증가 · 출혈',rend:'나아가며 여섯 번 할퀴기 · 꾹: 누르는 동안 계속(쿨타임 증가) · 출혈',frenzy:'5초 동안 공격 속도 +40% · 흡수 6% · 붉은 오라·잔상'});
Object.assign(HOLDD,{sword:'3단계로 모은 만큼 강해지는 빛줄기 돌진 베기 · 갑옷 깨기',rapier:'2단계로 모았다가 꿰뚫는 돌진 찌르기 · 별빛 표식',spear:'모은 만큼 강한 창 투척 · 끝까지 모으면 모두 꿰뚫고 돌아오며 적을 끌고 옴 · 출혈',
 glaive:'모았다가 누르는 동안 계속 회전 베기 · 둔화',xbow:'3단계로 모으는 관통 볼트 · 끝까지 모으면 독 파편 폭발',bow:'3단계로 당기는 관통 화살 · 끝까지 당기면 깃털 폭발 · 사냥 표식',
 gun:'누르는 동안 연사 · 다섯 발마다 관통탄 · 오래 쏘면 과열, 떼면 마지막 강탄 · 화상',pistol:'누르는 동안 좌우 번갈아 연사 · 여덟 발마다 장미탄 · 움직이며 쏘면 부채꼴 · 출혈',
 whip:'먼 적을 감아 끌어와 내리꽂고 주변 휩쓸기 · 가시 박힘',silk:'먼 적을 비단 리본으로 감아 끌어와 내리꽂기 · 휘감김',gsword:'칼을 땅에 박고 모았다가 2초 대회전 · 빨아들였다 날려 보냄 · 공포',
 hammer:'2단계로 치켜들었다 내려찍기 · 갑옷 깨기',knuck:'3단계로 모은 만큼 커지는 기공파 · 타격마다 기 게이지(공격력 증가)',claw:'2단계로 모았다가 질풍처럼 돌진하며 할퀴기 · 출혈'});
resolveCH();buildSkl();
// 키트 발사체 꼬리(장미 꽃잎·불티·연기·초승달 조각·흑염) + 꿰인 적 끌고 가기(꿰뚫는 화살) + 돌아오는 창에 끌려옴
function kShotU(b,dt){const lk=b.look;
 if(lk==='rose'&&Math.random()<.45)addP({kind:'petal',x:b.x,y:b.y,z:b.z,vx:rnd(-.5,.5),vy:rnd(-.5,.5),vz:rnd(0,30),g:40,dur:.5,c:Math.random()<.5?KF().b:'224,71,95',ph:rnd(0,9)});
 else if(lk==='pbul'&&Math.random()<.6)addP({kind:'spark',x:b.x,y:b.y,z:b.z,vx:-b.vx*.05+rnd(-.5,.5),vy:-b.vy*.05+rnd(-.5,.5),vz:rnd(0,40),g:200,dur:.15,c:'255,170,80'});
 else if(lk==='slug'&&Math.random()<.8)addP({kind:'dust',x:b.x,y:b.y,z:b.z,vx:0,vy:0,vz:15,g:0,dur:.4,s:rnd(3,5)});
 else if(lk==='cres'&&Math.random()<.5)kParts(b.x,b.y,b.z,1,'moon',null,.4);
 else if(lk==='xw'&&Math.random()<.5)kParts(b.x,b.y,b.z,1,null,null,.4);
 else if(lk==='wave'&&b.src&&Math.random()<.45){if(b.blk)addP({kind:'tw',x:b.x+rnd(-.4,.4),y:b.y+rnd(-.4,.4),z:b.z+rnd(0,10),vx:0,vy:0,vz:rnd(40,90),g:-20,dur:.45,s:rnd(2.5,3.5),c:Math.random()<.5?'60,24,48':'232,72,72'});else kParts(b.x,b.y,b.z,1,null,null,.5);}
 else if((lk==='bigbolt'||lk==='jav'||lk==='snipe')&&Math.random()<.5)kParts(b.x,b.y,b.z,1,null,null,.4);
 if(b.pinned){const sp=Math.hypot(b.vx,b.vy)||1,ux=b.vx/sp,uy=b.vy/sp;b.pinned.forEach((e,i)=>{if(e.dead)return;const nx=b.x-ux*(.3+i*.25),ny=b.y-uy*(.3+i*.25);if(walkable(nx,ny,e.r*.5)){e.x=nx;e.y=ny;}e.vx=e.vy=0;e.stun=Math.max(e.stun,.3);killTG(e);});}
 if(b.dragged&&b.back){const dd=Math.hypot(P.x-b.x,P.y-b.y);for(const e of b.dragged){if(e.dead)continue;if(dd>1.1&&walkable(b.x,b.y,e.r*.5)){e.x=b.x;e.y=b.y;}e.vx=e.vy=0;e.stun=Math.max(e.stun,.5);}}}
// 검풍·초승달 같은 파동 탄 바깥 선(픽셀 외곽선, 키트 어둠 색)
function kWaveEdge(b,K,k){if(!b.src)return;ctx.save();ctx.strokeStyle=`rgba(${K.c},${.6*(1-k*.6)})`;ctx.lineWidth=2;ctx.beginPath();for(let j=0;j<=10;j++){const a=b.face+lerp(-1,1,j/10),q=iso(b.x+Math.cos(a)*b.r*1.04,b.y+Math.sin(a)*b.r*1.04,b.z);j?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]);}ctx.stroke();ctx.restore();}
// 작은 메타볼(스킬 차징): 키트 색 구슬 여섯이 가슴 앞으로 녹아 붙음(가장자리 디더) — 필살기 uMeta보다 작고 가운데만 밝게
const MBC2=document.createElement('canvas');MBC2.width=MBC2.height=36;
function kMeta(cx,cy,k,cl){const S=36,g=MBC2.getContext('2d'),id=g.createImageData(S,S),d=id.data,col=cl.split(',').map(Number),orbs=[];
 for(let i=0;i<6;i++){const a=i/6*TAU+T*5,r=lerp(14,2.5,eIn(k))*(i%2?1:.8);orbs.push([S/2+Math.cos(a)*r,S/2+Math.sin(a)*r*.8,lerp(1.5,2.1,k)]);}orbs.push([S/2,S/2,1+2.2*k]);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){let f=0;for(const[ox,oy,r]of orbs){const dx=x-ox,dy=y-oy;f+=r*r/(dx*dx+dy*dy+.5);}if(f<.8)continue;const p=(y*S+x)*4;let c;
  if(f>4&&k>.6)c=[255,255,255];else if(f>2)c=[Math.min(255,col[0]+50),Math.min(255,col[1]+50),Math.min(255,col[2]+50)];else if(f>1.1)c=col;else{if(BAYER4[(x&3)+((y&3)<<2)]/16>(f-.8)/.3)continue;c=col.map(v=>v*.6);}
  d[p]=c[0];d[p+1]=c[1];d[p+2]=c[2];d[p+3]=255;}
 g.putImageData(id,0,0);lctx.save();lctx.globalCompositeOperation='lighter';lctx.drawImage(MBC2,Math.round(cx-S/2),Math.round(cy-S/2));lctx.restore();}
// ---- 필살기 14개 ----
const ULT={
 // 검사(남): 검을 위로 던지면 등 뒤로 칼 스물두 자루가 부채처럼 펼쳐졌다가(ref7) 화면 곳곳(공중·바닥·벽)에 꽂힘
 // → 매번 '지금 위치에서 가장 먼 칼'로 가로질러 벰(화면을 지그재그로 가름) → 남은 궤적이 차례로 터짐 → 제자리로 돌아와 원형 발도 (21차: 12 → 22자루, 이 공식은 검사(남)만)
 sword:{n:'천검 난무',col:'255,214,120',d:'칼 스물두 자루를 펼쳐 곳곳에 꽂고, 매번 가장 먼 칼로 가로지르며 벤 뒤 모든 궤적을 터뜨리고 원형 발도로 마무리',go(u){const NS=22,IV=.07;u.end=4.1;u.hsm=.12;u.pose=UPOSE.raise;const o=[P.x,P.y],m=G.map,sw=[],cuts=[];
   uTg(NS,11).forEach((q,i)=>{let x=q[0]+(q[2]?rnd(-.6,.6):0),y=q[1]+(q[2]?rnd(-.6,.6):0),z=i%3===1?rnd(30,46):0;x=clamp(x,1.1,m.w-1.1);y=clamp(y,1.1,m.h-1.1);if(!walkable(x,y,.15)){x=q[0];y=q[1];}
    const wall=!walkable(x,y-.9,.1)&&z===0,fa=-PI_/2+(i-(NS-1)/2)/((NS-1)/2)*1.5;sw.push({x,y,z:wall?22:z,a:z>0?PI_/2+rnd(-.3,.3):wall?PI_/2-.9:PI_/2+rnd(-.5,.5),fa,on:0,al:1,row:i%2});});
   uAt(0,()=>{sfx('swing3');FX.push({k:'u',t:0,dur:.34,draw:f=>uSwordD(o[0],o[1],30+f.t*520,-PI_/2+f.t*30,1,1)});
    sw.forEach((s,i)=>{s.fx=P.x+Math.cos(s.fa)*(1.45+s.row*.4);s.fy=P.y-.05;s.fz=40-Math.sin(s.fa)*(56+s.row*16);uAt(.06+i*.016,()=>{s.on=2;sparks(s.fx,s.fy,s.fz,3,'255,236,170');if(i%4===0)sfx('tink');});});});
   sw.forEach((s,i)=>{uAt(.55+i*.022,()=>{s.on=3;s.ft=U.t;if(i%3===0)sfx('swing');});uAt(.55+i*.022+.16,()=>{s.on=1;sparks(s.x,s.y,s.z,8,'255,236,170');uStar(s.x,s.y,s.z+8,16,'255,236,170',.2);if(!s.z)dust(s.x,s.y,4,1);if(i%2)sfx('tink');});});
   FX.push({k:'u',t:0,dur:4.1,draw:()=>{for(const s of sw){if(!s.on||s.al<=0)continue;
     if(s.on===2)uSwordD(s.fx,s.fy,s.fz,s.fa,1,1);
     else if(s.on===3){const k=eIn(clamp((U.t-s.ft)/.16,0,1));uSwordD(lerp(s.fx,s.x,k),lerp(s.fy,s.y,k),lerp(s.fz,s.z,k),lerp(s.fa,s.a,k),1,1);}
     else uSwordD(s.x,s.y,s.z,s.a,s.al,1);}
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';for(const c of cuts){if(c.al<=0)continue;const a=iso(c.x0,c.y0,c.z0),b=iso(c.x1,c.y1,c.z1),w=c.boom?10*(1-c.k)+2:3+Math.sin(T*30+c.x0);
     ln(a,b,w,`rgba(255,214,120,${.45*c.al})`);ln(a,b,Math.max(1,w*.35),`rgba(255,255,255,${.85*c.al})`);}ctx.restore();}});
   const T0=1.2;
   for(let i=0;i<NS;i++)uAt(T0+i*IV,()=>{let bi=-1,bd=-1;sw.forEach((s,j)=>{if(s.used)return;const d=Math.hypot(s.x-P.x,s.y-P.y);if(d>bd){bd=d;bi=j;}});if(bi<0)return;const s=sw[bi];s.used=1;
     const x0=P.x,y0=P.y,z0=P.z;P.face=Math.atan2(s.y-y0,s.x-x0);u.pose=UPOSE.slash;uMove(s.x,s.y,s.z);s.al=.3;cuts.push({x0,y0,z0:16+z0,x1:s.x,y1:s.y,z1:16+s.z,al:1,k:0});
     uLine(x0,y0,s.x,s.y,.9,1.2,'255,214,120',{z:16+z0,z1:16+s.z,wd:14});uStar(s.x,s.y,20+s.z,22,'255,236,170',.25);G.flash=Math.max(G.flash,.07);G.shake=Math.max(G.shake,5);sfx(i%2?'swing3':'swing');});
   const T1=T0+NS*IV+.12;
   uAt(T1-.06,()=>{u.pose=UPOSE.raise;uStar(P.x,P.y,30,30,'255,255,255',.3);U.lines=.4;sfx('tink');});
   for(let i=0;i<NS;i++)uAt(T1+i*.025,()=>{const c=cuts[i];if(!c)return;c.boom=1;FX.push({k:'u',t:0,dur:.3,draw:f=>{c.k=f.t/f.dur;c.al=1-c.k;}});
     uLine(c.x0,c.y0,c.x1,c.y1,1,.6,'255,236,170',{z:c.z0,z1:c.z1,wd:22,dur:.3,tier:'heavy'});for(let j=0;j<2;j++){const k=rnd(0,1);uStar(lerp(c.x0,c.x1,k),lerp(c.y0,c.y1,k),lerp(c.z0,c.z1,k),18,'255,236,170',.25);}
     G.shake=Math.max(G.shake,9);G.flash=Math.max(G.flash,.1);if(i%3===0)sfx('slam');});
   const T2=T1+NS*.025+.12;
   uAt(T2,()=>{P.face=Math.atan2(o[1]-P.y,o[0]-P.x);uMove(o[0],o[1],0);u.pose=UPOSE.spin;});
   uAt(T2+.2,()=>{sw.forEach(s=>s.al=0);FX.push({k:'slash',x:P.x,y:P.y,z:16,face:P.face,h0:-PI_,h1:PI_,e0:0,e1:0,R:3.6,t:0,act:.18,dur:.26,col:'255,226,160'});
     uCircle(P.x,P.y,3.6,9,'255,226,160',{launch:260,kb:10,sh:16});uImpact(P.x,P.y,'255,214,120',1.1);sfx('slam');});}},
 // 펜서(검사 여): 천지 양단 — 화면 전체 컷씬 → 세상이 멈춤(색 빠진 사진) → 화면 한가운데를 위에서 아래로 가로지름
 // → 화면이 좌우 두 조각으로 갈라져 어긋남 → 판정 순간 유리처럼 산산조각 + 보이는 모든 적 큰 피해(단 한 번)
 rapier:{n:'천지 양단',col:'190,215,255',d:'세상을 멈추고 화면 한가운데를 가로질러, 둘로 갈라진 세상이 산산조각 나는 순간 보이는 모든 적을 벰',go(u){u.end=2.75;u.pose=UPOSE.raise;const col='190,215,255',st={c:null,v:null,sh:null,t0:0};
   u.tick=()=>{U.dark=0;};
   uAt(.2,()=>{u.pose=UPOSE.thrust;sfx('dash');sfx('swing3');});
   uAt(.5,()=>{sfx('tink');});
   uAt(.66,()=>{G.shake=Math.max(G.shake,8);sfx('swing');});
   uAt(.66,()=>{st.hit=uScrEn();for(const e of st.hit)uHit(e,4,'skill',(e.x-P.x)||.01,e.y-P.y,2,0);});
   uAt(1.25,()=>{if(!st.v){st.v=uView();st.c=uSnap(st.v);}const[vx,vy,vw,vh]=st.v,cx=vx+Math.round(vw/2),R=8,GX=[];
     for(let i=0;i<=4;i++){GX.push([]);for(let j=0;j<=R;j++){const ex=i===0||i===2||i===4,ey=j===0||j===R,bx=[vx,vx+vw*.25,cx,vx+vw*.75,vx+vw][i];GX[i].push([bx+(ex?0:rnd(-.4,.4)*vw*.1),vy+vh*j/R+(ey?0:rnd(-.35,.35)*vh/R)]);}}
     st.sh=[];for(let i=0;i<4;i++)for(let j=0;j<R;j++){const a=GX[i][j],b=GX[i+1][j],c=GX[i+1][j+1],d=GX[i][j+1],sd=i<2?-1:1;
      for(const tri of(Math.random()<.5?[[a,b,c],[a,c,d]]:[[a,b,d],[b,c,d]])){const ccx=(tri[0][0]+tri[1][0]+tri[2][0])/3,ccy=(tri[0][1]+tri[1][1]+tri[2][1])/3;
       st.sh.push({p:tri,cx:ccx,cy:ccy,ox:sd*5,oy:sd*14,vx:sd*rnd(40,150)+(ccx-cx)*.7,vy:rnd(-170,-30)+(ccy-(vy+vh/2))*.6,w:rnd(-6,6)});}}
     st.t0=U.t;u.pose=UPOSE.thrust;const L=[...new Set([...(st.hit||[]),...uScrEn()])].filter(e=>!e.dead);st.L=L;for(const e of L){uHit(e,16,'skill',(e.x-P.x)||.01,e.y-P.y,8,180);uStar(e.x,e.y,22,34,col,.35);uCol(e.x,e.y,col,8,.4);sparks(e.x,e.y,20,8,col);}
     if(L.length)feel('skill',true);G.flash=Math.max(G.flash,.55);G.shake=Math.max(G.shake,22);U.lines=.5;U.lx=[P.x,P.y];sfx('uGlass');sfx('slam');});
   U.post=()=>{const t=U.t;if(!st.c){st.v=uView();st.c=uSnap(st.v);sfx('uFreeze');}const[vx,vy,vw,vh]=st.v,c=st.c,cx=Math.round(vw/2),g=lctx;g.save();g.setTransform(1,0,0,1,0,0);
    if(!st.sh){const sp=t<.66?0:eOut(clamp((t-.66)/.5,0,1)),dx=Math.round(sp*5),dy=Math.round(sp*14);
     g.fillStyle='#0b0a12';g.fillRect(vx,vy,vw,vh);g.drawImage(c,0,0,cx,vh,vx-dx,vy-dy,cx,vh);g.drawImage(c,cx,0,vw-cx,vh,vx+cx+dx,vy+dy,vw-cx,vh);
     g.globalCompositeOperation='lighter';
     if(st.hit&&t>.66){for(const e of st.hit){if(e.dead)continue;const[ex,ey]=w2l(e.x,e.y,(e.z||0)+14),k=clamp((t-.66)/.2,0,1),L_=10;g.fillStyle=`rgba(${col},.95)`;for(let i=-L_;i<=-L_+2*L_*k;i++)g.fillRect(Math.round(ex+i),Math.round(ey-i*.9),2,1);g.fillStyle='#ffffff';for(let i=-L_+3;i<=-L_+2*L_*k-3;i++)g.fillRect(Math.round(ex+i),Math.round(ey-i*.9),1,1);}}
     if(sp>0){const w=dx*2+14,gr=g.createLinearGradient(vx+cx-w/2,0,vx+cx+w/2,0);gr.addColorStop(0,`rgba(${col},0)`);gr.addColorStop(.5,'rgba(255,255,255,.95)');gr.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gr;g.fillRect(vx+cx-w/2,vy,w,vh);}
     if(t>.2){const k=clamp((t-.2)/.3,0,1),yh=vy+vh*eIO(k);g.fillStyle=`rgba(${col},.6)`;g.fillRect(vx+cx-2,vy,4,yh-vy);g.fillStyle='#ffffff';g.fillRect(vx+cx-1,vy,2,yh-vy);
      if(k<1){g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.ellipse(vx+cx,yh-9,3,6,0,0,TAU);g.fill();g.fillRect(vx+cx-1,yh-6,2,16);g.restore();uStarL(vx+cx,yh+8,20,col);g.save();g.setTransform(1,0,0,1,0,0);}}}
    else{const tt=t-st.t0;g.fillStyle=`rgba(255,255,255,${Math.max(0,.22-tt*1.2)})`;g.fillRect(vx,vy,vw,vh);
     for(const s of st.sh){const a=1-tt/1.1;if(a<=0)continue;g.save();g.globalAlpha=a;g.translate(s.cx+s.ox+s.vx*tt,s.cy+s.oy+s.vy*tt+260*tt*tt);g.rotate(s.w*tt);g.translate(-s.cx,-s.cy);
      g.beginPath();g.moveTo(s.p[0][0],s.p[0][1]);g.lineTo(s.p[1][0],s.p[1][1]);g.lineTo(s.p[2][0],s.p[2][1]);g.closePath();g.save();g.clip();g.drawImage(c,vx,vy);g.restore();g.strokeStyle='rgba(235,244,255,.85)';g.lineWidth=1;g.stroke();g.restore();}}
    g.restore();};}},
 // 창술사(남): 용아 승천 — 창을 땅에 내리꽂으면 그 자리에서 하늘빛 용(복셀)이 일직선으로 길게 솟구쳐 오름. 땅에서 푸른 불꽃·파편이 흩어지고, 몸이 지속시간 내내 이어서 솟다가 꼬리가 빠져나가며 승천 마무리
 spear:{n:'용아 승천',col:'143,227,255',d:'땅에 꽂은 창에서 하늘빛 용이 일직선으로 길게 솟구쳐 푸른 불꽃을 흩뿌리고, 끝까지 이어져 하늘로 승천',go(u){u.end=4.1;u.pose=UPOSE.raise;u.free=.5;
   const e0=uStrong(7),[cx,cy]=uWalk(e0?e0.x:P.x+Math.cos(U.face)*2.2,e0?e0.y:P.y+Math.sin(U.face)*2.2),V=560,T0=.5,TT=3,D={cx,cy,hz:0,gap:11,n:Math.round(V*(TT-T0)/11),ph:rnd(0,6),a0:rnd(0,TAU)},hitT=new Map();let acc=0;
   uAt(0,()=>{sfx('swing3');FX.push({k:'u',t:0,dur:.3,draw:f=>{const k=eIn(Math.min(1,f.t/f.dur));uSpearD(lerp(P.x,cx,k),lerp(P.y,cy,k),1,'143,227,255',0);}});});
   uAt(.3,()=>{u.pose=UPOSE.slam;FX.push({k:'crack',x:cx,y:cy,R:2.6,t:0,dur:3.8,seed:Math.random()*99});uRune(cx,cy,2.7,'143,227,255',3.6);dustRing(cx,cy,16,2);debris(cx,cy,10);G.shake=Math.max(G.shake,12);sfx('slam');
     FX.push({k:'uL',t:0,dur:3.8,dy:()=>cy,draw:f=>uSpearD(cx,cy,clamp((3.8-f.t)/.4,0,1),'143,227,255',0)});});
   uAt(T0,()=>{uCircle(cx,cy,2.6,2.4,'143,227,255',{launch:200,kb:6,sh:16});uCol(cx,cy,'190,240,255',24,.8);uStar(cx,cy,30,60,'200,245,255',.45);G.flash=Math.max(G.flash,.35);U.lines=.5;U.lx=[cx,cy];debris(cx,cy,18);sfx('uDragon');u.pose=UPOSE.cry;});
   uAt(T0+1.25,()=>sfx('uDragon'));
   uAt(TT+.55,()=>{uCol(cx,cy,'200,245,255',28,.9);for(let i=0;i<3;i++)FX.push({k:'ring',x:cx,y:cy,R:1.4+i*1.1,t:-i*.06,dur:.45,c:i%2?'255,255,255':'143,227,255'});G.flash=Math.max(G.flash,.3);U.lines=.35;U.lx=[cx,cy];sfx('tink');sfx('uGlass');u.pose=UPOSE.raise;
     for(let i=0;i<34;i++){const a=rnd(0,TAU),r=rnd(0,3.4);addP({kind:'tw',x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r,z:rnd(140,260),vx:0,vy:0,vz:rnd(-120,-50),g:0,dur:rnd(1,1.5),s:rnd(2,3.6),c:Math.random()<.5?'143,227,255':'255,255,255'});}});
   FX.push({k:'u',t:0,dur:4.1,draw:()=>{const t=U.t,a=t<T0?0:Math.min(1,(t-T0)/.15)*clamp((TT+.4-t)/.5,0,1);uBlueFlame(cx,cy,a,t);uDragonSS(D);}});
   u.tick=(dt,t)=>{D.hz=t<T0?0:V*(t-T0);if(t<T0)return;const on=t<TT+.3;
    if(on){for(let i=0;i<6;i++){const a=rnd(0,TAU),sp=rnd(1.5,5.5),sk=i<4;addP({kind:sk?'tw':'spark',x:cx+Math.cos(a)*.35,y:cy+Math.sin(a)*.35,z:rnd(2,16),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:rnd(90,280),g:sk?170:440,dur:rnd(.45,.95),s:rnd(2,3.8),c:['143,227,255','79,179,217','200,245,255','255,255,255','143,227,255','200,245,255'][i]});}
     for(const e of uEn(3.6,cx,cy)){if(heavyE(e))continue;const dx=cx-e.x,dy=cy-e.y,d=Math.hypot(dx,dy)||1;e.vx=dx/d*1.6-dy/d*1.2;e.vy=dy/d*1.6+dx/d*1.2;}
     G.shake=Math.max(G.shake,3);}
    acc+=dt;if(acc<.1||!on)return;acc=0;let any=0;
    for(const e of uEn(3.3,cx,cy)){const lt=hitT.get(e)||-9;if(t-lt<.14)continue;hitT.set(e,t);const near=Math.hypot(e.x-cx,e.y-cy)<1.4+e.r;uHit(e,near?.85:.45,'light',(e.x-cx)||.01,e.y-cy,near?.6:.2,near?140:30);sparks(e.x,e.y,20,5,'143,227,255');any=1;}
    if(any){G.shake=Math.max(G.shake,5);if(Math.random()<.5)sfx('hit');}};}},
 // 글레이버(창술사 여): 초승달 폭풍 — 밤이 내려앉으면 초승달 칼날 여섯(복셀)이 곁을 돌다가 적에게 차례로 날아갔다 돌아오기를 9초 동안 되풀이. 연출은 바로 끝나 자유롭게 움직이고 싸움
 glaive:{n:'초승달 폭풍',col:'143,227,255',d:'밤이 내려앉고 초승달 칼날 여섯이 곁을 돌며 적에게 날아갔다 돌아오기를 되풀이(그동안 자유롭게 움직임)',go(u){u.end=.75;u.pose=UPOSE.spin;
   uAt(.05,()=>{uSummonMoon();sfx('uMoon');uStar(P.x,P.y,30,30,'190,240,255',.35);for(let i=0;i<3;i++)FX.push({k:'ring',x:P.x,y:P.y,R:1+i*.6,t:-i*.06,dur:.35,c:'190,240,255'});});
   u.tick=(dt,t)=>{if(t<.5)P.face+=dt*16;};uAt(.45,()=>{u.pose=UPOSE.raise;});}},
 // 석궁수(남): 공성 발리스타 — 설치형. 발리스타를 세우면 필살기 연출은 바로 끝나고 주인공은 자유롭게 움직임, 발리스타가 약 8초 동안 스스로 가장 가까운 적을 노려 쏨
 xbow:{n:'공성 발리스타',col:'255,190,120',d:'금 장식 거대 공성 발리스타를 세워 두면 주인공은 바로 자유롭게 싸우고, 발리스타가 한동안 스스로 적을 노려 거대 볼트와 룬 볼트를 쏨',go(u){u.end=.8;u.pose=UPOSE.cry;
   const t0=nearestEnemy(9,null,0),a0=t0?Math.atan2(t0.y-P.y,t0.x-P.x):U.face,sd=a0+PI_/2*(Math.cos(a0)>=0?-1:1),[bx,by]=uWalk(P.x+Math.cos(sd)*1.5-Math.cos(a0)*.2,P.y+Math.sin(sd)*1.5-Math.sin(a0)*.2);
   uAt(0,()=>uSummonBallista(bx,by,a0));uAt(.45,()=>{u.pose=UPOSE.raise;});}},
 // 궁수(석궁수 여): 사냥꾼의 눈 — 스나이퍼. 조준점이 적들을 훑는 동안 주변이 점점 어두워지고(주인공·조준점만 밝음, 심장 박동) → 가장 센 적에 조준 고정
 // → 사냥감을 찾은 사냥꾼의 눈이 번뜩임(눈 클로즈업) → 한 발의 필살 화살(관통 + 탄도선)
 bow:{n:'사냥꾼의 눈',col:'166,255,184',d:'조준점이 사냥감을 훑다가 가장 센 적에 멈추고, 사냥꾼의 눈이 번뜩이는 순간 한 발로 꿰뚫음',go(u){u.pose=UPOSE.aim;const col='166,255,184';eyeImg();
   const sn={x:P.x+Math.cos(U.face)*1.6,y:P.y+Math.sin(U.face)*1.6,lock:null,lk:0,eye:-1,mv:null,dk:0};
   const L=uScrEn().sort((a,b)=>Math.hypot(a.x-P.x,a.y-P.y)-Math.hypot(b.x-P.x,b.y-P.y)).slice(0,4),pts=L.map(e=>[e.x,e.y]);while(pts.length<3)pts.push(uPt());
   pts.forEach((q,i)=>uAt(.18+i*.3,()=>{sn.mv=[[sn.x,sn.y],q,U.t];sfx('uAim');}));
   const cutV=C2F.bow&&!PRV.on,vid=false,tLock=.18+pts.length*.3+.05,tEye=tLock+.4,tShot=tEye+(vid?1.32:.62);u.end=tShot+.8;
   {let bt=.1,iv=.5;while(bt<tShot-.1){uAt(bt,()=>sfx('uBeat'));bt+=iv;iv=Math.max(.2,iv*.84);}}
   uAt(tLock,()=>{const e=uStrong(14)||L[0]||null;sn.lock=e;sn.mv=[[sn.x,sn.y],e?[e.x,e.y]:uPt(),U.t];sn.lk=U.t;sfx('uLock');});
   uAt(tEye,()=>{if(!cutV)sn.eye=U.t;});uAt(tEye+(vid?1.08:.3),()=>{sfx('uShine');});
   uAt(tShot,()=>{const e=sn.lock&&!sn.lock.dead?sn.lock:null,tx=e?e.x:sn.x,ty=e?e.y:sn.y,a=Math.atan2(ty-P.y,tx-P.x);P.face=a;
     const Lr=uRayLen(P.x,P.y,a,18),x1=P.x+Math.cos(a)*Lr,y1=P.y+Math.sin(a)*Lr;uLine(P.x,P.y,x1,y1,.55,3,col,{wd:24,tier:'skill',kb:10,dur:.9,z:18});
     if(e)uHit(e,24,'skill',Math.cos(a),Math.sin(a),12,160);uImpact(tx,ty,col,1.1,18);uStar(P.x+Math.cos(a)*.6,P.y+Math.sin(a)*.6,20,34,'255,255,255',.3);
     for(let i=1;i<7;i++){const k=i/7;uAt(U.t+i*.025,()=>FX.push({k:'ring',x:lerp(P.x,x1,k),y:lerp(P.y,y1,k),R:.8,t:0,dur:.3,c:'220,255,225'}));}
     G.flash=Math.max(G.flash,.6);U.lines=.5;U.lx=[tx,ty];sfx('uSnipe');sfx('slam');});
   u.tick=(dt,t)=>{if(sn.mv){const[a,b,t0]=sn.mv,k=eIO(clamp((t-t0)/.22,0,1));sn.x=lerp(a[0],b[0],k);sn.y=lerp(a[1],b[1],k);}
    if(sn.lock&&!sn.lock.dead&&t-sn.lk>.22){sn.x=sn.lock.x;sn.y=sn.lock.y;}
    sn.dk=t<tShot?Math.min(.6,t/1.1*.6):Math.max(0,.6-(t-tShot)/.3*.6);U.dark=0;if(t<tShot)P.face=Math.atan2(sn.y-P.y,sn.x-P.x);};
   const DK=document.createElement('canvas');
   U.ov=(ox,oy,psx,psy)=>{const[vx,vy,vw,vh]=uView(),g=lctx,t=U.t,[cx,cy]=w2l(sn.x,sn.y,16),px=ox+psx*WS,py=oy+(psy-14)*WS;
    if(sn.dk>0){if(DK.width!==LW||DK.height!==LH){DK.width=LW;DK.height=LH;}const d=DK.getContext('2d');d.globalCompositeOperation='source-over';d.clearRect(0,0,LW,LH);d.fillStyle=`rgba(4,3,10,${sn.dk})`;d.fillRect(0,0,LW,LH);d.globalCompositeOperation='destination-out';
     for(const[x,y,r]of[[px,py,24],[cx,cy,20]]){const gr=d.createRadialGradient(x,y,r*.3,x,y,r);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');d.fillStyle=gr;d.beginPath();d.arc(x,y,r,0,TAU);d.fill();}g.drawImage(DK,0,0);}
    if(t<tShot+.1){const lk=sn.lock&&t>=sn.lk,k=lk?eOut(clamp((t-sn.lk)/.25,0,1)):0,r=lerp(15,9,k),c2=lk?'255,90,90':'230,255,235',rot=lk?0:t*2.2;g.save();g.translate(Math.round(cx),Math.round(cy));
     g.strokeStyle=`rgba(${c2},.95)`;g.lineWidth=1;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();g.rotate(rot);for(let i=0;i<4;i++){g.rotate(PI_/2);g.beginPath();g.moveTo(r*.45,0);g.lineTo(r*1.5,0);g.stroke();}
     g.rotate(-rot);if(lk){const b=r+4+Math.sin(t*20)*1;g.strokeStyle='rgba(255,90,90,.9)';for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]]){g.beginPath();g.moveTo(sx*b,sy*(b-4));g.lineTo(sx*b,sy*b);g.lineTo(sx*(b-4),sy*b);g.stroke();}}
     g.fillStyle=`rgba(${c2},1)`;g.fillRect(-1,-1,2,2);g.restore();}
    // 사냥꾼의 눈(클로즈업 띠)
    if(!(sn.eye>=0&&t<tShot+.12))eyeDom(false);
    if(sn.eye>=0&&t<tShot+.12){const k=t-sn.eye,op=eOut(Math.min(1,k/.12))*(t>tShot?Math.max(0,1-(t-tShot)/.12):1),bh=Math.round(Math.min(vh*.4,vw*.46)*op),yc=vy+Math.round(vh*.42);if(bh>2){
     g.save();g.fillStyle='#0b0a12';g.fillRect(vx,yc-bh/2,vw,bh);g.fillStyle=`rgba(${col},.9)`;g.fillRect(vx,yc-bh/2-1,vw,1);g.fillRect(vx,yc+bh/2,vw,1);
     g.beginPath();g.rect(vx,yc-bh/2,vw,bh);g.clip();const ex=vx+vw/2,ew=Math.min(vw*.34,bh*1.6),eh=bh*.46,ir=eh*.62,pk=PK||{};
     if(EYEI.ok&&EYEI.im.naturalWidth&&!PRV.on){g.restore();eyeDom(true,(yc-bh/2)*PX,bh*PX,op,k,t>=tEye+.3?Math.sin(clamp((t-tEye-.3)/.28,0,1)*PI_):0);}
     else if(EYEI.ok&&EYEI.im.naturalWidth){const im=EYEI.im,nw=im.naturalWidth,nh=im.naturalHeight,sc=Math.min(bh/nh,vw*1.1/nw)*(1.1-.1*eOut(Math.min(1,k/.5)));g.imageSmoothingEnabled=true;g.drawImage(im,ex-nw*sc/2,yc-nh*sc/2,nw*sc,nh*sc);g.imageSmoothingEnabled=false;g.restore(); // 22차: GPT 눈 그림
      if(t>=tEye+.3){const s=clamp((t-tEye-.3)/.28,0,1);uStarL(ex-bh*.125,yc-bh*.065,bh*.9*Math.sin(s*PI_)+2,col,1-s*.4);uStarL(ex-bh*.125,yc-bh*.065,bh*.45*Math.sin(s*PI_)+1,'255,255,255',1);}}else{
     g.fillStyle=pk.skin||'#f0cba8';g.fillRect(vx,yc-bh/2,vw,bh);g.fillStyle=pk.skinD||'#d8a888';g.fillRect(vx,yc-bh/2,vw,Math.round(bh*.16));
     g.beginPath();g.moveTo(ex-ew,yc);g.quadraticCurveTo(ex,yc-eh*1.25,ex+ew,yc-eh*.15);g.quadraticCurveTo(ex,yc+eh*1.05,ex-ew,yc);g.closePath();g.save();g.clip();g.fillStyle='#fbf5ea';g.fillRect(ex-ew,yc-eh*1.3,ew*2,eh*2.6);
     const ig=g.createRadialGradient(ex,yc-ir*.2,ir*.1,ex,yc,ir);ig.addColorStop(0,pk.irisH||'#c8ffd0');ig.addColorStop(.45,pk.irisL||'#6fd88a');ig.addColorStop(.8,pk.iris||'#2f8a46');ig.addColorStop(1,pk.irisD||'#1d5030');g.fillStyle=ig;g.beginPath();g.arc(ex,yc,ir,0,TAU);g.fill();
     const pr=ir*lerp(.55,.22,eOut(clamp((k-.15)/.25,0,1)));g.fillStyle='#14121f';g.beginPath();g.ellipse(ex,yc,pr*.7,pr*1.15,0,0,TAU);g.fill();
     g.fillStyle='rgba(255,90,90,.9)';g.fillRect(Math.round(ex-pr*.6),Math.round(yc),Math.round(pr*1.2),1);g.fillRect(Math.round(ex),Math.round(yc-pr*.6),1,Math.round(pr*1.2));
     g.fillStyle='#ffffff';g.beginPath();g.arc(ex-ir*.38,yc-ir*.4,ir*.2,0,TAU);g.fill();g.beginPath();g.arc(ex+ir*.35,yc+ir*.3,ir*.09,0,TAU);g.fill();g.restore();
     g.strokeStyle='#14121f';g.lineWidth=Math.max(2,eh*.22);g.beginPath();g.moveTo(ex-ew-2,yc+1);g.quadraticCurveTo(ex,yc-eh*1.3,ex+ew+3,yc-eh*.2);g.stroke();
     g.lineWidth=1.4;for(let i=0;i<5;i++){const q=.55+i*.11,lx=lerp(ex,ex+ew,q),ly=yc-eh*(1.05-q*.85);g.beginPath();g.moveTo(lx,ly);g.lineTo(lx+eh*.35,ly-eh*.3-i*.6);g.stroke();}
     g.lineWidth=1;g.beginPath();g.moveTo(ex-ew*.8,yc+eh*.35);g.quadraticCurveTo(ex,yc+eh*1.05,ex+ew*.9,yc+eh*.1);g.stroke();g.restore();
     if(t>=tEye+.3){const s=clamp((t-tEye-.3)/.28,0,1);uStarL(ex-ir*.38,yc-ir*.4,ir*2.4*Math.sin(s*PI_)+2,col,1-s*.4);uStarL(ex-ir*.38,yc-ir*.4,ir*1.2*Math.sin(s*PI_)+1,'255,255,255',1);}}}}};}},
 // 총잡이(남): 유령 전함 — 신호탄으로 하늘에 거대한 유령 전함을 불러냄. 연출은 바로 끝나 주인공은 자유롭게 이동·공격, 전함은 약 9초 동안 화면 위쪽에 떠서 적을 조준해 포격
 gun:{n:'유령 전함',col:'143,227,255',d:'신호탄으로 유령 전함을 불러내면 주인공은 바로 자유롭게 싸우고, 전함은 한동안 화면 위에 떠서 적에게 포격을 퍼부음',go(u){u.end=.95;u.pose=UPOSE.raise;sfx('tink');
   uAt(.05,()=>{uFxLine(P.x,P.y,P.x,P.y,'143,227,255',5,.45,30,300);uStar(P.x,P.y,140,26,'190,240,255',.4);sfx('gun');});
   uAt(.3,()=>{uSummonShip();U.lines=.3;});}},
 // 총잡이(여): 개틀링 카니발 — 쌍권총을 던져 올리고 거대한 개틀링을 받아 들어 부채꼴로 쓸어 쏨 → 달아오른 총열로 거대한 화염탄
 pistol:{n:'개틀링 카니발',col:'255,120,90',d:'쌍권총을 던져 올리고 거대한 개틀링을 꺼내 부채꼴로 쓸어 쏜 뒤, 달아오른 총열로 거대한 화염탄을 쏘아 마무리',go(u){u.end=3.1;u.pose=UPOSE.raise;
   const t0=nearestEnemy(9,null,0),a0=t0?Math.atan2(t0.y-P.y,t0.x-P.x):U.face,gt={on:0,t0:0,heat:0,kick:0,spin:0,ba:a0};P.face=a0;
   // 31차: 쏘는 동안 이동 입력 쪽으로 총구 방향이 따라 돎
   const gAim=()=>{if(AIM.s!=='man'){const t=nearestEnemy(10,null,0);if(t){let d=Math.atan2(t.y-P.y,t.x-P.x)-gt.ba;d=Math.atan2(Math.sin(d),Math.cos(d));gt.ba+=clamp(d,-.2,.2);}return;}if(U.inA!=null){let d=U.inA-gt.ba;d=Math.atan2(Math.sin(d),Math.cos(d));gt.ba+=clamp(d,-.16,.16);}};
   uAt(0,()=>{sfx('swing3');for(const s of[-1,1])FX.push({k:'u',t:0,dur:.5,draw:f=>{const k=f.t/f.dur,[sx,sy]=iso(P.x+s*.25,P.y,30+Math.sin(k*PI_)*90);ctx.save();ctx.translate(sx,sy);ctx.rotate(k*20*s);ctx.fillStyle='#3b3e62';ctx.fillRect(-6,-1.5,12,3);ctx.fillStyle='#6a3a18';ctx.fillRect(-6,0,4,6);ctx.fillStyle='#e8bb55';ctx.fillRect(-2,-1.5,2,3);ctx.restore();}});});
   uAt(.22,()=>{gt.on=1;gt.t0=U.t;u.pose=UPOSE.hold;uCol(P.x+Math.cos(a0)*.6,P.y+Math.sin(a0)*.6,'255,170,120',10,.3);sfx('slam');G.shake=Math.max(G.shake,7);});
   FX.push({k:'uL',t:0,dur:3.1,dy:()=>P.y+Math.sin(P.face)*.3+.01,draw:()=>{if(!gt.on)return;const k=clamp((U.t-gt.t0)/.12,0,1),al=U.t>2.75?clamp((3.05-U.t)/.3,0,1):1,a=P.face,kb=gt.kick*.1,x=P.x+Math.cos(a)*(.82-kb),y=P.y+Math.sin(a)*(.82-kb);
     SS.draw(gt.spin&&Math.floor(T*40)%2?'gatling2':'gatling',x,y,lerp(70,1,eIn(k)),a,al);
     if(gt.heat>0){const[mx,my]=iso(x+Math.cos(a)*.7,y+Math.sin(a)*.7,15);ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(255,110,60,${.45*gt.heat*al})`;ctx.beginPath();ctx.arc(mx,my,6+gt.heat*7,0,TAU);ctx.fill();ctx.restore();}}});
   for(let i=0;i<58;i++)uAt(.4+i*.03,()=>{gt.spin=1;gAim();P.face=gt.ba+Math.sin(i*.16)*(AIM.s!=='man'?.04:U.inA!=null?.3:.75);gt.kick=1;FX.push({k:'u',t:0,dur:.03,draw:f=>{gt.kick=1-f.t/f.dur;}});SHOT_SRC='skill';fireShot({look:'bullet',spd:28,life:.45,kb:1.4,n_:2,spread:AIM.s!=='man'?.035:.09,jit:AIM.s!=='man'?.012:.05},S.atk*.52);
     const mx=P.x+Math.cos(P.face)*1.68,my=P.y+Math.sin(P.face)*1.68;uStar(mx,my,15,i%2?11:17,'255,220,150',.05);
     if(i%2){const pa=P.face+PI_/2;addP({kind:'chunk',x:P.x+Math.cos(pa)*.35,y:P.y+Math.sin(pa)*.35,z:15,vx:Math.cos(pa)*rnd(2,4),vy:Math.sin(pa)*rnd(2,4),vz:rnd(80,170),dur:.7,s:2,c:'#e8bb55',bounce:1});}
     if(i%6===0)smoke(mx,my,1);G.shake=Math.max(G.shake,3.5);gt.heat=Math.min(1,i/50);if(i%2)sfx('gun');});
   uAt(2.2,()=>{gt.spin=0;const t=nearestEnemy(9,null,0);P.face=AIM.s!=='man'?(t?Math.atan2(t.y-P.y,t.x-P.x):gt.ba):U.inA!=null?U.inA:t?Math.atan2(t.y-P.y,t.x-P.x):gt.ba;U.lines=.35;sfx('bCharge');});
   uAt(2.42,()=>{const mx=P.x+Math.cos(P.face)*1.68,my=P.y+Math.sin(P.face)*1.68;uSector(6.5,.5,6,'255,120,90',{launch:200,kb:12,sh:18});uLine(mx,my,mx+Math.cos(P.face)*6.5,my+Math.sin(P.face)*6.5,1,0,'255,150,90',{wd:40,dur:.5,z:15});
     for(let i=1;i<=5;i++)uAt(U.t+i*.04,()=>uBoomFx(mx+Math.cos(P.face)*i*1.2,my+Math.sin(P.face)*i*1.2,.9+i*.15,'255,120,90'));uImpact(mx,my,'255,120,90',.9,15);gt.heat=0;sfx('gun');sfx('slam');});}},
 // 채찍술사(남): 가시 장미 감옥 — 채찍으로 땅을 치면 바닥 전체로 가시 덩굴이 퍼져 화면 안 모든 적을 묶고, 장미가 하나씩 피어날 때마다 그 자리의 적을 찌름(묶기·지속, 마무리 일격 없음)
 whip:{n:'가시 장미 감옥',col:'244,166,184',d:'바닥 전체로 가시 덩굴이 퍼져 모든 적을 묶고, 장미가 하나씩 피어날 때마다 그 자리의 적을 찌름',go(u){u.end=3.9;u.pose=UPOSE.slam;u.free=.2;
   const[vx,vy,vw,vh]=uView(),Rw=Math.hypot(vw/2/WS/TX,vh/2/WS/TY)*.92,vines=[],bound=[],roses=[],GROW=.85;
   for(let i=0;i<16;i++){let a=i/16*TAU+rnd(-.15,.15),x=P.x,y=P.y;const pts=[[x,y]],L=Rw*rnd(.75,1.05);let d=0;while(d<L){a+=rnd(-.35,.35);x+=Math.cos(a)*.35;y+=Math.sin(a)*.35;d+=.35;pts.push([x,y]);}vines.push({pts,st:0});}
   for(let i=0;i<22;i++){const v=vines[i%16],j=Math.floor(rnd(.2,.8)*v.pts.length),p=v.pts[j];let a=rnd(0,TAU),x=p[0],y=p[1];const pts=[[x,y]];for(let k=0;k<6;k++){a+=rnd(-.5,.5);x+=Math.cos(a)*.3;y+=Math.sin(a)*.3;pts.push([x,y]);}vines.push({pts,st:j/v.pts.length});}
   uAt(0,()=>{sfx('uVine');sfx('slam');dustRing(P.x,P.y,12,1.6);FX.push({k:'crack',x:P.x,y:P.y,R:1.6,t:0,dur:3.6,seed:Math.random()*99});G.shake=Math.max(G.shake,10);});
   FX.push({k:'ug',t:0,dur:3.9,draw:f=>{const k=Math.min(1,f.t/GROW),al=clamp((3.9-f.t)/.5,0,1);gpBegin(0);ctx.lineCap='round';ctx.lineJoin='round';
    for(const v of vines){const kk=clamp((k-v.st*.8)/(1-v.st*.8),0,1),n=Math.floor(kk*(v.pts.length-1));if(n<1)continue;const P0=v.pts;
     ctx.beginPath();ctx.moveTo(P0[0][0],P0[0][1]);for(let i=1;i<=n;i++)ctx.lineTo(P0[i][0],P0[i][1]);ctx.strokeStyle=`rgba(26,36,22,${.9*al})`;ctx.lineWidth=v.st?.09:.13;ctx.stroke();ctx.strokeStyle=`rgba(80,120,62,${al})`;ctx.lineWidth=v.st?.04:.06;ctx.stroke();
     for(let i=1;i<=n;i++){const p=P0[i],q=P0[i-1],dx=p[0]-q[0],dy=p[1]-q[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,s=i%2?1:-1;
      if(i%2===0){ctx.fillStyle=`rgba(214,120,140,${al})`;ctx.beginPath();ctx.moveTo(p[0]-dx/l*.06,p[1]-dy/l*.06);ctx.lineTo(p[0]+nx*s*.16,p[1]+ny*s*.16);ctx.lineTo(p[0]+dx/l*.06,p[1]+dy/l*.06);ctx.fill();}
      if(i%3===0){ctx.fillStyle=`rgba(74,128,62,${al})`;ctx.beginPath();ctx.ellipse(p[0]-nx*s*.12,p[1]-ny*s*.12,.1,.05,Math.atan2(ny,nx),0,TAU);ctx.fill();}}}
    ctx.restore();}});
   // 덩굴이 닿는 순서대로 묶기
   const L=uScrEn();L.forEach(e=>{const d=Math.hypot(e.x-P.x,e.y-P.y);uAt(.15+Math.min(.75,d/Rw*GROW),()=>{if(e.dead)return;e.stun=Math.max(e.stun,4);bound.push(e);uHit(e,.8,'light',.01,0,0);sparks(e.x,e.y,10,5,'120,170,90');if(bound.length%3===1)sfx('uVine');
    const s=e.type==='boss'?2.2:heavyE(e)?1.4:1;FX.push({k:'uL',t:0,dur:3.9-U.t,dy:()=>e.y+.02,draw:f=>{if(e.dead)return;const[sx,sy]=iso(e.x,e.y,0),gr=Math.min(1,f.t/.25),al=clamp((f.dur-f.t)/.3,0,1);ctx.save();ctx.globalAlpha=al;ctx.lineCap='round';
     for(const[h,w]of[[5,11],[12,10],[19,9]]){const r=w*s*gr,yy=sy-h*s;ctx.strokeStyle='#1a2a18';ctx.lineWidth=2.6;ctx.beginPath();ctx.ellipse(sx,yy,r,r*.38,.15,.15,PI_-.15);ctx.stroke();ctx.strokeStyle='#5a8a46';ctx.lineWidth=1.2;ctx.stroke();
      ctx.fillStyle='#d6788c';for(const q of[.5,1.4,2.3]){ctx.fillRect(Math.round(sx+Math.cos(q)*r),Math.round(yy+Math.sin(q)*r*.38+1),1,2);}}
     ctx.restore();}});});});
   const NR=clamp(L.length*4,12,24);
   for(let i=0;i<NR;i++)uAt(1.05+i*(2.25/NR),()=>{const live=bound.filter(e=>!e.dead);let x,y;if(live.length&&i<live.length*4){const e=live[i%live.length];x=e.x+rnd(-.25,.25);y=e.y+rnd(-.2,.2);}else{const v=vines[Math.floor(Math.random()*16)],p=v.pts[Math.floor(rnd(.3,1)*v.pts.length)];x=p[0];y=p[1];}
     const r={x,y,t0:U.t,s:rnd(.85,1.2)};roses.push(r);uDmg(x,y,.95,3.2,{tier:'heavy',quiet:1,kb:0});sfx('uRose');if(i%3===0)sfx('hit');
     for(let j=0;j<8;j++){const a=rnd(0,TAU),sp=rnd(1,3);addP({kind:'tw',x,y,z:rnd(8,18),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:rnd(30,90),g:80,dur:rnd(.5,.9),s:rnd(2.4,3.6),c:Math.random()<.7?'224,71,95':'244,166,184'});}
     FX.push({k:'uL',t:0,dur:3.9-U.t,dy:()=>y+.03,draw:f=>{const k=eOut(Math.min(1,f.t/.3)),al=clamp((f.dur-f.t)/.35,0,1),[sx,sy]=iso(x,y,10),R=11*r.s*k;ctx.save();ctx.globalAlpha=al;
      ctx.fillStyle='#3d6a34';for(const s of[-1,1]){ctx.beginPath();ctx.ellipse(sx+s*R*.9,sy+R*.45,R*.55,R*.22,s*.4,0,TAU);ctx.fill();}
      for(let p=0;p<6;p++){const a=p/6*TAU+f.t*.6;ctx.fillStyle=p%2?'#8a2034':'#c4304a';ctx.beginPath();ctx.ellipse(sx+Math.cos(a)*R*.55,sy+Math.sin(a)*R*.35,R*.55,R*.38,a,0,TAU);ctx.fill();}
      ctx.fillStyle='#e0475f';ctx.beginPath();ctx.arc(sx,sy-1,R*.48,0,TAU);ctx.fill();ctx.strokeStyle='#8a2034';ctx.lineWidth=1;ctx.beginPath();ctx.arc(sx,sy-1,R*.25,.5,5);ctx.stroke();ctx.fillStyle='#f4a6b8';ctx.fillRect(Math.round(sx-R*.3),Math.round(sy-R*.4),1,1);
      if(f.t<.3){ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(255,180,200,${.5*(1-f.t/.3)})`;ctx.beginPath();ctx.arc(sx,sy,R*1.6,0,TAU);ctx.fill();}ctx.restore();}});});}},
 // 비단술사(채찍술사 여): 비단 나비 무도 — 비단 장막이 화면을 덮었다 걷히면 적들이 나비 고치에 갇혀 있고, 고치가 차례로 터지며 나비 떼가 흩어짐(비단 휘날리는 소리)
 silk:{n:'비단 나비 무도',col:'214,190,255',d:'비단 장막이 화면을 덮었다 걷히면 적들이 나비 고치에 갇혀 있고, 고치가 차례로 터지며 나비 떼가 흩어짐',go(u){u.end=3.9;u.pose=UPOSE.spin;u.free=.62;
   FX.push({k:'uL',t:0,dur:3.8,dy:()=>P.y-.05,draw:f=>uWings(f)});
   uAt(.9,()=>uSwarm(4.8,30));uAt(2.2,()=>uSwarm(3.6,16));
   const cv={k:0},coc=[];
   uAt(0,()=>{sfx('uSilk');});
   uAt(.62,()=>{for(const e of uScrEn()){e.stun=Math.max(e.stun,4);coc.push({e,x:e.x,y:e.y,s:e.type==='boss'?2.1:heavyE(e)?1.4:1,on:1});}
     if(!coc.length)for(let i=0;i<4;i++){const p=uPt();coc.push({e:null,x:p[0],y:p[1],s:.8,on:1});}
     for(const c of coc)FX.push({k:'uL',t:0,dur:3.3,dy:()=>(c.e&&!c.e.dead?c.e.y:c.y)+.03,draw:()=>uCocoonD(c)});});
   uAt(.95,()=>sfx('uSilk'));
   u.tick=(dt,t)=>{cv.k=t<.55?eOut(t/.55):t<.95?1:Math.max(0,1-eIn(Math.min(1,(t-.95)/.5)));U.dark=Math.min(U.dark,.2);if(t>.9&&t<1.3&&P.st==='ult')P.face+=dt*10;
    for(const c of coc)if(c.e&&!c.e.dead&&c.on){c.e.vx=c.e.vy=0;c.x=c.e.x;c.y=c.e.y;}};
   U.ov=()=>uCurtainD(cv.k,U.t);
   uAt(1.5,()=>{coc.sort((a,b)=>a.x-b.x||a.y-b.y);const iv=Math.min(.16,1.6/Math.max(1,coc.length));coc.forEach((c,i)=>{uAt(U.t+i*iv-.18,()=>{c.shk=1;});uAt(U.t+i*iv,()=>{c.on=0;const x=c.e&&!c.e.dead?c.e.x:c.x,y=c.e&&!c.e.dead?c.e.y:c.y;
     FX.push({k:'ring',x,y,R:1.1*c.s,t:0,dur:.3,c:'214,190,255'});uStar(x,y,14*c.s,22*c.s,'244,200,255',.3);uBflies(x,y,14*c.s,Math.round(8*c.s),c.s);
     for(let j=0;j<10;j++){const a=rnd(0,TAU),sp=rnd(1.5,4);addP({kind:'tw',x,y,z:rnd(6,24)*c.s,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,vz:rnd(40,120),g:120,dur:rnd(.4,.8),s:rnd(2,3.4),c:j%2?'240,230,255':'198,176,242'});}
     if(c.e&&!c.e.dead)uHit(c.e,7.5,'skill',.01,0,4,120);uDmg(x,y,1,1,{tier:'light',quiet:1,kb:2,prop:false});feel('heavy',false);sfx('uPop');if(i%2)sfx('tink');});});});
   uAt(3.45,()=>{u.pose=UPOSE.raise;sfx('uSilk');});}},
 // 대검사(남): 패왕 붕천 — 온몸에 기운이 세 번 모여(몸을 감싼 빛·빨려 드는 빛줄기·번개, 땅이 갈라짐) → 뛰어올라 한 번에 내리찍음(화면 크게 흔들림·번쩍·폰 진동)
 gsword:{n:'패왕 붕천',col:'255,120,60',d:'온몸으로 기운을 세 번 끌어모아 땅을 가르고, 대검을 한 번에 내리찍어 모든 것을 무너뜨림',go(u){u.end=3.5;u.pose=UPOSE.charge;const au={s:0,ts:0};
   FX.push({k:'u',t:0,dur:3.5,draw:()=>uBodyAura(au)});
   [[0,.4,1.2],[.78,.72,2.2],[1.56,1,3.2]].forEach(([s,as,cr],i)=>uAt(s,()=>{au.ts=as;sfx('bCharge');if(i)sfx('bRoar');
     FX.push({k:'crack',x:P.x,y:P.y,R:cr,t:0,dur:3.4-s,seed:Math.random()*99});dustRing(P.x,P.y,10+i*6,cr*.8);G.flash=Math.max(G.flash,.1+i*.06);uStar(P.x,P.y,22,22+i*12,U.col,.3);U.lines=Math.max(U.lines,.2+i*.1);uRune(P.x,P.y,1.2+i*.7,U.col,.75);
     for(let k=0;k<3;k++)FX.push({k:'u',t:-k*.07,dur:.42,draw:f=>{if(f.t<0)return;const q=eIn(f.t/f.dur),R=lerp(cr*1.3+.6,.12,q);gpBegin(2);ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgba(${U.col},${.9*(1-q*.4)})`;ctx.lineWidth=.08;ctx.beginPath();ctx.ellipse(P.x,P.y,R,R,0,0,TAU);ctx.stroke();ctx.restore();}});}));
   u.tick=(dt,t)=>{const st=t<.78?0:t<1.56?1:2;
    if(t<2.3){G.shake=Math.max(G.shake,2+st*3+Math.sin(t*40)*1.2);
     if(Math.random()<.35+st*.25){const a=rnd(0,TAU),r=rnd(.4,1.8+st*.6);addP({kind:'chunk',x:P.x+Math.cos(a)*r,y:P.y+Math.sin(a)*r,z:0,vx:0,vy:0,vz:rnd(30,70+st*30),g:-20,dur:rnd(.6,1),s:rnd(2,3.5+st),c:'#5a6080'});}
     for(let j=0;j<1+st;j++){const a=rnd(0,TAU),r=rnd(1.2,2.6);addP({kind:'tw',x:P.x+Math.cos(a)*r,y:P.y+Math.sin(a)*r,z:rnd(6,46),vx:-Math.cos(a)*r*2.6,vy:-Math.sin(a)*r*2.6,vz:rnd(-10,20),g:0,dur:.38,s:rnd(2,3.6),c:Math.random()<.5?U.col:'255,236,170'});}
     if(st>=1&&Math.random()<.06*st){const a=rnd(0,TAU),r=rnd(.5,1.2);uBoltArc(P.x+Math.cos(a)*r,P.y+Math.sin(a)*r,P.x,P.y,'255,170,110',30,18);}}
    P.z=t<2.3?0:t<2.55?Math.sin((t-2.3)/.25*PI_*.5)*48:t<2.62?lerp(48,0,(t-2.55)/.07):0;};
   uAt(2.3,()=>{u.pose=UPOSE.raise;sfx('jump');uGhost();au.ts=1;});
   uAt(2.55,()=>{u.pose=UPOSE.slam;});
   uAt(2.62,()=>{const fx=P.x+Math.cos(P.face)*.7,fy=P.y+Math.sin(P.face)*.7;au.ts=0;
     uCircle(fx,fy,4.2,16,'255,140,80',{launch:340,kb:12,sh:30});uDmg(fx,fy,7,4,{tier:'heavy',launch:200,kb:14,quiet:1});
     uImpact(fx,fy,'255,120,60',1.6,10);FX.push({k:'crack',x:fx,y:fy,R:5.2,t:0,dur:2.6,seed:Math.random()*99});dustRing(fx,fy,26,4);debris(fx,fy,30);scrape(fx,fy,P.face);sfx('slam');sfx('bQuake');
     G.shake=Math.max(G.shake,38);G.flash=Math.max(G.flash,.75);uAt(U.t+.12,()=>{G.shake=Math.max(G.shake,22);G.flash=Math.max(G.flash,.3);});uAt(U.t+.28,()=>{G.shake=Math.max(G.shake,12);});
     for(let d=0;d<8;d++){const a=d*TAU/8+.2;for(let j=0;j<5;j++)uAt(2.68+j*.07,()=>{const x=fx+Math.cos(a)*(1.6+j*1.1),y=fy+Math.sin(a)*(1.6+j*1.1);if(solid(x,y))return;uCol(x,y,'255,140,80',6,.28);uDmg(x,y,.9,.8,{tier:'heavy',quiet:1,launch:120});debris(x,y,2);if(d===0)sfx('slam');});}});}},
 // 대검사(여): 대지 분쇄 — 해머로 세 번 내려찍을수록 커지는 지진, 마지막엔 여덟 갈래로 땅이 솟구침
 hammer:{n:'대지 분쇄',col:'255,190,120',d:'해머로 세 번 내려찍으며 점점 커지는 지진을 일으키고, 마지막 일격에 땅을 솟구치게 해 모두 띄움',go(u){u.end=3;
   [[.0,.4,2,3],[.75,1.15,3,4],[1.55,2.0,4.4,6.5]].forEach(([s,h,R,mul],i)=>{uAt(s,()=>{u.pose=UPOSE.raise;sfx('swingC');uRune(P.x,P.y,R*.7,'255,190,120',.6);});uAt(h-.08,()=>{u.pose=UPOSE.slam;});
    uAt(h,()=>{const cx=P.x+Math.cos(P.face)*.8,cy=P.y+Math.sin(P.face)*.8;uCircle(cx,cy,R,mul,'255,190,120',{launch:i===2?320:120,kb:i===2?12:5,sh:10+i*5});for(let k=0;k<3;k++)FX.push({k:'ring',x:P.x,y:P.y,R:R*(.5+k*.35),t:-k*.08,dur:.45,c:'255,214,150'});
     FX.push({k:'crack',x:cx,y:cy,R:R*.8,t:0,dur:2.2,seed:Math.random()*99});uCol(cx,cy,'255,190,120',8+i*4,.35);dustRing(P.x,P.y,10+i*5,R*.7);debris(P.x,P.y,8+i*6);scrape(P.x+Math.cos(P.face)*.7,P.y+Math.sin(P.face)*.7,P.face);G.hs=Math.max(G.hs,.06+i*.04);sfx('slam');
     if(i===2){uImpact(cx,cy,'255,190,120',1.3,10);sfx('bQuake');for(let d=0;d<8;d++){const a=d*TAU/8;for(let j=0;j<4;j++)uAt(U.t+.06+j*.07,()=>{const x=cx+Math.cos(a)*(1.8+j*1.1),y=cy+Math.sin(a)*(1.8+j*1.1);if(solid(x,y))return;uCol(x,y,'255,190,120',5,.25);uDmg(x,y,.9,.7,{tier:'heavy',quiet:1,launch:140});debris(x,y,2);});}}});});
   u.tick=(dt,t)=>{const hop=(a,b)=>t>a&&t<b?Math.sin((t-a)/(b-a)*PI_)*26:0;P.z=hop(.02,.4)+hop(.77,1.15)+hop(1.57,2.0);if(t<2)G.shake=Math.max(G.shake,2+t*2);};}},
 // 격투가(남): 찰나천타(刹那千打) — 한 명을 붙잡고 천 번(프레임마다 몰아서 판정). 주변이 반투명하게 점점 어두워지고 타격 이펙트가 점점 화려해짐(붉음→주황→노랑→흰빛, 고리·별·주먹 잔상).
 // 붓글씨 한자 0.3초마다 좌상→우상→좌하→우하, 'N HIT'
 knuck:{n:'찰나천타',col:'255,214,110',d:'한 명을 딱 붙잡아 찰나에 천 번을 퍼부음',go(u){u.end=3;u.pose=UPOSE.punch;
   const tg=uEn(9).find(e=>e.type==='boss')||nearestEnemy(7,null,0),st={n:0,hj:[],rel:0,k:0},N=1000,T0=.3,T1=2.3,HJ_T=.3,CC=['255,80,80','255,150,70','255,220,110','255,255,255'];
   uAt(0,()=>{if(tg){P.face=Math.atan2(tg.y-P.y,tg.x-P.x);const d=Math.hypot(tg.x-P.x,tg.y-P.y)-(tg.r+.42);if(d>0)uMove(P.x+Math.cos(P.face)*d,P.y+Math.sin(P.face)*d,0);tg.gx=tg.x;tg.gy=tg.y;uHit(tg,.3,'heavy',.01,0,0);}
     sfx('dash');sfx('punch');G.shake=Math.max(G.shake,10);U.lines=.3;});
   const burst=(add,k)=>{const e=tg&&!tg.dead?tg:null,c=Math.cos(P.face),s=Math.sin(P.face),fx=P.x+c*.8,fy=P.y+s*.8,col=CC[Math.min(3,Math.floor(k*4))],tx=e?e.x:fx,ty=e?e.y:fy;
    if(e){uHit(e,.025*add,'light',c*.01,s*.01,0);e.flash=Math.max(e.flash,.05);}
    const nl=1+Math.floor(k*4);for(let j=0;j<nl;j++){const ox=rnd(-.35,.35),oz=rnd(-12,12);uFxLine(P.x+c*.2-s*ox*.4,P.y+s*.2+c*ox*.4,fx-s*ox,fy+c*ox,col,5+7*k,.09,20+oz);}
    uStar(tx+rnd(-.3,.3),ty+rnd(-.3,.3),18+rnd(-10,10),10+22*k,col,.12);if(Math.random()<.3+k*.6)sparks(tx,ty,18,2+Math.floor(k*6),col);
    const m0=Math.floor((st.n-add)/50),m1=Math.floor(st.n/50);if(m1>m0){FX.push({k:'ring',x:tx,y:ty,R:.5+k*1.6,t:0,dur:.25,c:col});if(m1%2===0)uClone(P.x+Math.cos(P.face+PI_/2*(m1%4?1:-1))*.45,P.y+Math.sin(P.face+PI_/2*(m1%4?1:-1))*.45,P.face,knightPose(P),'#ffc85a',.4);}
    const h0=Math.floor((st.n-add)/100),h1=Math.floor(st.n/100);if(h1>h0){uStar(tx,ty,24,40+40*k,'255,255,255',.25);for(let i=0;i<2;i++)FX.push({k:'ring',x:tx,y:ty,R:1.2+k*2.4+i*.6,t:-i*.05,dur:.32,c:i?col:'255,255,255'});G.flash=Math.max(G.flash,.08+.14*k);sfx('crit');}
    if(Math.random()<.5)sfx(Math.random()<.5?'punch':'hit');G.shake=Math.max(G.shake,3+7*k);};
   '刹那千打'.split('').forEach((ch,i)=>uAt(T0+.03+i*HJ_T,()=>{st.hj.push({ch,t:U.t,i});sfx('uBrush');}));
   uAt(T1+.04,()=>{const e=tg&&!tg.dead?tg:null;if(e){e.gx=null;uHit(e,1.2,'heavy',Math.cos(P.face),Math.sin(P.face),9,90);}u.pose=UPOSE.raise;st.rel=U.t;G.shake=Math.max(G.shake,14);sfx('slam');});
   u.tick=(dt,t)=>{if(tg&&!tg.dead&&tg.gx!=null&&t<T1+.04){tg.x=tg.gx;tg.y=tg.gy;tg.vx=tg.vy=0;tg.stun=Math.max(tg.stun,.5);}
    if(t>T0&&t<T1+.04){const want=Math.min(N,Math.floor(N*(t-T0)/(T1-T0))),add=want-st.n;if(add>0){st.n=want;st.k=st.n/N;burst(add,st.k);}U.dark=0;U.lines=Math.max(U.lines,.18+.25*st.k);U.lx=tg&&!tg.dead?[tg.x,tg.y]:[P.x,P.y];}};
   U.ov=(ox,oy,psx,psy)=>{const[vx,vy,vw,vh]=uView(),g=lctx,rk=st.rel?clamp(1-(U.t-st.rel)/.5,0,1):1,dk=(U.t>T0?.16+.44*st.k:0)*rk;g.save();
    if(dk>0){const m=tg&&!tg.dead?w2l((P.x+tg.x)/2,(P.y+tg.y)/2,18):[ox+psx*WS,oy+(psy-16)*WS],R=Math.max(vw,vh)*.62,gr=g.createRadialGradient(m[0],m[1],18,m[0],m[1],R);
     gr.addColorStop(0,'rgba(10,4,14,0)');gr.addColorStop(.1,`rgba(10,4,14,${dk*.6})`);gr.addColorStop(.3,`rgba(10,4,14,${dk*.92})`);gr.addColorStop(1,`rgba(8,2,10,${dk})`);g.fillStyle=gr;g.fillRect(vx,vy,vw,vh);
     if(st.k>.25){g.globalCompositeOperation='lighter';const col=CC[Math.min(3,Math.floor(st.k*4))],gl=g.createRadialGradient(m[0],m[1],0,m[0],m[1],26+40*st.k);gl.addColorStop(0,`rgba(${col},${.35*st.k*rk*(.7+.3*Math.sin(T*50))})`);gl.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gl;g.beginPath();g.arc(m[0],m[1],26+40*st.k,0,TAU);g.fill();g.globalCompositeOperation='source-over';}}
    const S=Math.round(Math.min(vw,vh)*.3),mg=Math.max(5,Math.round(vw*.03));for(const h of st.hj){const k=clamp((U.t-h.t)/.2,0,1),a=st.rel?clamp(1-(U.t-st.rel)/.45,0,1):1;if(a<=0)continue;
     const x=h.i%2?vx+vw-S-mg:vx+mg,y=h.i<2?vy+Math.round(vh*.12):vy+vh-S-Math.round(vh*.2);uBrush(g,HJ[h.ch],x,y,S,k,a);}
    if(st.n>0){const a=st.rel?clamp(1-(U.t-st.rel)/.6,0,1):1;if(a>0&&(a>.5||Math.floor(U.t*20)%2)){const sc=st.n>=N?3:2,col=st.n>=N?'#ffe08a':'#ffffff';ptext(st.n+' HIT',vx+vw/2+1,vy+Math.round(vh*.6)+1,'#14121f',sc,'c');ptext(st.n+' HIT',vx+vw/2,vy+Math.round(vh*.6),col,sc,'c');}}
    g.restore();};}},
 // 클로전사(격투가 여): 맹수의 발톱 — 방향을 바꿔 가며 굽은 세 줄 발톱(도트 띠 색)이 화면 전체를 아홉 번 빠르게 할큄, 매번 보이는 모든 적에게 같은 피해. 붉은 분신·번개는 곁들임
 claw:{n:'맹수의 발톱',col:'255,110,110',d:'굽은 세 줄 발톱으로 화면 전체를 아홉 번 빠르게 할퀴어, 보이는 모든 적에게 매번 같은 피해',go(u){u.end=2.3;u.pose=UPOSE.slash;const o=[P.x,P.y],marks=[],sp=[],AN=[.62,PI_-.55,.08,PI_/2+.3,-.5,PI_-.15,.38,PI_/2-.28,-.86],IV=.19;
   AN.forEach((a,i)=>{const t0=.12+i*IV;
    uAt(t0-.06,()=>{u.pose=UPOSE.raise;});
    uAt(t0,()=>{const[vx,vy,vw,vh]=uView(),cx=vx+vw/2+rnd(-vw*.08,vw*.08),cy=vy+vh/2+rnd(-vh*.08,vh*.08),D=Math.hypot(vw,vh)*1.15,ca=Math.cos(a),sa=Math.sin(a),nx=-sa,ny=ca,cv=(i%2?1:-1)*rnd(8,14);
      for(const s of[-1,0,1]){const W=s?6.5:8.5,x0=cx+nx*s*20-ca*D/2,y0=cy+ny*s*20-sa*D/2,sd=i*3+s+1;marks.push({x:x0,y:y0,a,L:D,t:U.t,fr:uGashC(D,W,cv,sd,0),dk:uGashC(D,W*.8,cv,sd,1),pad:0});
       for(let j=0;j<7;j++){const q=rnd(.1,.9);sp.push({x:x0+ca*D*q,y:y0+sa*D*q,vx:nx*rnd(-60,60)+ca*rnd(20,90),vy:ny*rnd(-60,60)+sa*rnd(20,90),t:U.t,c:j%2?'#ffffff':'#ff7a8a'});}}
      u.pose=UPOSE.slash;const[wx,wy]=uWDir(a),sd=i%2?-1:1,[nx2,ny2]=uWalk(o[0]+wx*1.4*sd,o[1]+wy*1.4*sd);
      uBoltArc(P.x,P.y,nx2,ny2,'255,150,120',20,20);uClone(P.x,P.y,P.face,knightPose(P),'#ff7a8a',.55);P.face=Math.atan2(ny2-P.y,nx2-P.x);uMove(nx2,ny2,0);
      const L=uScrEn();for(const e of L){uHit(e,1.9,'heavy',wx,wy,2.5,0);sparks(e.x,e.y,20,5,'255,150,130');}if(L.length)feel('heavy',false);
      G.shake=Math.max(G.shake,12);G.flash=Math.max(G.flash,.1);sfx('uClaw');if(i%2)sfx('swing3');});});
   uAt(2.0,()=>{uMove(o[0],o[1],0);u.pose=UPOSE.raise;});
   U.ov=()=>{const t=U.t;
    for(const m of marks){const tt=t-m.t,rev=eOut(clamp(tt/.055,0,1)),fresh=tt<.11,fade=fresh?1:1-clamp((tt-.11)/.75,0,1);if(fade<=0)continue;
     if(fresh){uGashD(m,m.fr,rev,1);lctx.save();lctx.globalCompositeOperation='lighter';uGashD(m,m.fr,rev,.35);lctx.restore();}else uGashD(m,m.dk,1,fade*.85);}
    const g=lctx;for(const p of sp){const tt=t-p.t;if(tt>.45)continue;g.fillStyle=p.c;g.globalAlpha=1-tt/.45;g.fillRect(Math.round(p.x+p.vx*tt),Math.round(p.y+p.vy*tt+120*tt*tt),tt<.2?2:1,tt<.2?2:1);}g.globalAlpha=1;};}}};

// ================= 메인 갱신 =================
function update(dt){
 T+=dt;if(U.ca>0)U.ca-=dt;if(!U.on){if(U.imp>0)U.imp-=dt;if(U.lines>0)U.lines-=dt;} // 27차: 소환형이 필살기 끝난 뒤 켠 반전·집중선도 꺼지게
 const m=G.map;
 if(G.frz){const e=G.boss,f=G.frz;if(e){f.tt=(f.tt||0)+dt;e.st=f.st;e.t=f.t+(f.adv?f.tt%(f.adv):0);e.vx=f.vx||0;e.vy=f.vy||0;if(f.face!=null)e.face=f.face;e.enr=!!f.enr;e.flash=0;e.stun=0;}P.inv=9;updFX(dt);return;} // 테스트: 보스 자세 고정
 if(G.bi&&G.state==='play'){bossIntroTick(dt);return;}
 if(G.bu&&G.bu.ph!=='act'){buPre(dt);return;}
 if(U.on&&U.ph!=='act'){ultPre(dt);updFX(dt);return;}
 if(!G.cleared&&G.state==='play'&&m.reg){
  // 구역: 주인공이 들어간 구역의 적 무리가 나옴(앞 구역을 다 정리해야 다음 구역이 깨어남)
  if(G.act==null){const i=m.reg.findIndex(r=>r.st===0&&inReg(r,P.x,P.y));if(i>=0){const r=m.reg[i];r.st=1;G.act=i;G.waves=r.waves;G.waveI=0;G.waveDelay=i===0?.7:.35;}}
  const alive=E.filter(e=>!e.dead&&!e.den).length+G.pend;
  if(G.act!=null&&alive===0){if(G.waveI<G.waves.length){G.waveDelay-=dt;if(G.waveDelay<=0){spawnWave(G.waves[G.waveI++],m.reg[G.act]);G.waveDelay=.5;}}
   else{m.reg[G.act].st=2;G.act=null;G.waves=[];if(m.reg.every(r=>r.st===2))roomClear();}}
 }
 // 숨겨진 방: 소굴은 들어가면 적, 다 잡으면 상자 / 제단은 다가가면 무료 강화
 const sc=m.sec;
 if(sc&&sc.open&&G.state==='play'){const inS=inReg(sc,P.x,P.y);
  if(sc.kind==='den'){if(sc.st===0&&inS){sc.st=1;spawnWave(sc.waves[0],sc,true);}
   else if(sc.st===1&&G.pendD===0&&!E.some(e=>e.den&&!e.dead)){sc.st=2;const cx=(sc.x0+sc.x1+1)/2,cy=(sc.y0+sc.y1+1)/2;TG.push({type:'spawn',x:cx,y:cy,r:.6,t:0,dur:.5,done:()=>{m.props.push({x:cx,y:cy,k:'chest',yaw:0,r:.34,hp:2,hitT:0,sec:1});dust(cx,cy,8,1.2);sfx('pick');}});}}
  if(sc.kind==='shrine'&&!sc.used){const q=m.props.find(p=>p.k==='shrine');if(q&&Math.hypot(P.x-q.x,P.y-q.y)<q.r+P.r+.35&&P.st!=='dead'){sc.used=true;q.used=1;dropScroll(q.x,q.y+.5);sparks(q.x,q.y,40,16,'200,170,255');G.flash=Math.max(G.flash,.2);sfx('portal');openChoose(true);}}}
 if(G.merPend>0){G.merPend-=dt;if(G.merPend<=0)merSpawnRun();}
 if(G.cleared){G.clearT+=dt;const dr=m.door;
  if(G.doorK===0&&G.clearT>.5){G.doorK=.001;sfx('gate');dust(dr.x+.5,dr.y+1.05,6,1);G.shake=Math.max(G.shake,2);G.flowK='';}
  if(G.doorK>0&&G.doorK<1){G.doorK=Math.min(1,G.doorK+dt/1.0);if(G.doorK>=1){G.shake=Math.max(G.shake,3);dust(dr.x+.5,dr.y+1.05,5,.8);}}
  if(G.doorK>=.95&&!G.exit&&P.st!=='dead'&&!(G.mer&&(G.mer.st==='in'||G.mer.st==='stop'))&&!(G.merPend>0)&&P.y<dr.y+.85&&Math.abs(P.x-(dr.x+.5))<.7){G.exit=true;if(m.trial){endTrial();return;}if(m.camp)openMap();else if(m.boss)openClear();else openChoose();}}
 for(const q of m.props)if(q.cache&&Math.random()<dt*4)addP({kind:'tw',x:q.x+rnd(-.25,.25),y:q.y,z:rnd(8,30),vx:0,vy:0,vz:20,g:0,dur:.5,s:2,c:'255,230,150'});
 flowUpd();updLoot(dt);decorTick(dt);lavaTick(dt);soulTick(dt);if(sc&&!sc.open&&Math.random()<dt*.7){const c=sc.crack,fx=c.x+.5+(sc.side==='left'?.6:sc.side==='right'?-.6:rnd(-.25,.25)),fy=sc.side==='top'?c.y+1.02:c.y+.5+rnd(-.3,.3);addP({kind:'chunk',x:fx,y:fy,z:sc.side==='top'?rnd(20,40):48,vx:rnd(-.3,.3),vy:sc.side==='top'?.3:0,vz:0,dur:.9,s:rnd(1.5,2.4),c:(THEME[m.theme]||THEME.prison).wall[1],bounce:1});}if(sc)sc.crack.shk=(sc.crack.shk||0)-dt;G.goldT=Math.max(0,(G.goldT||0)-dt);
 if(m.camp){const fg=m.props.find(q=>q.k==='forge');G.forgeNear=!!fg&&P.st!=='dead'&&Math.hypot(fg.x-P.x,fg.y-P.y)<1.5;if(G.forgeNear&&G.state==='play'&&P.buf>0&&(P.st==='idle'||P.st==='run')){openForge();return;}
  if(fg&&Math.random()<dt*3)addP({kind:'tw',x:fg.x+.2+rnd(-.1,.1),y:fg.y,z:26,vx:rnd(-.2,.2),vy:0,vz:rnd(20,40),g:0,dur:.6,s:1.6,c:'255,170,80'});
  const fq=m.props.find(q=>q.k==='fire');G.fireNear=!!fq&&P.st!=='dead'&&Math.hypot(fq.x-P.x,fq.y-P.y)<1.45;if(G.fireNear&&G.state==='play'&&P.buf>0&&(P.st==='idle'||P.st==='run')){openCsel();return;}}else G.fireNear=false;
 if(U.on&&U.ph==='act')ultAct(dt);
 if(G.bu&&G.bu.ph==='act')buAct(dt);
 if(USUM.length||UQ.length)sumTick(dt);
 merTick(dt);updPlayer(dt);merBlock();itemTick(dt);kTick(dt);if(G.state==='play'&&P.st!=='dead')ebTick(dt);mTick(dt);
 for(const e of E)updEnemy(e,dt);
 E=E.filter(e=>!e.dead);updDead(dt);
 separate();updProj(dt);updFX(dt);
 for(const t of G.map.torches)t.f+=dt;
 if(G.map.camp&&G.state==='play'){const nearP=P.st!=='dead'&&G.map.props.some(q=>q.k==='pedestal'&&Math.hypot(q.x-P.x,q.y-P.y)<.85);if(nearP&&!G.cxNear)openCodex();G.cxNear=nearP;}
 if(G.map.camp){const ph=G.map.photo,on=Math.hypot(P.x-ph.x,P.y-ph.y)<1.05&&(P.st==='idle');G.photo=clamp((G.photo||0)+(on?dt*1.2:-dt*3),0,1);
  if(Math.random()<dt*9)addP({kind:'mote',x:15.5+rnd(-.25,.25),y:5.7+rnd(-.15,.15),z:rnd(14,24),vx:rnd(-.3,.3),vy:0,vz:rnd(30,70),g:-10,dur:rnd(.8,1.4),s:rnd(1.5,2.6),c:Math.random()<.5?'255,200,110':'255,150,80'});}
}

// ================= 그리기 도우미 =================
let CO=null;
function el(x,y,rx,ry,f){ctx.fillStyle=CO||f;ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);ctx.fill();}
function ln(a,b,w,s){ctx.strokeStyle=CO||s;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();}
function gpBegin(z){ctx.save();ctx.transform(TX,0,0,TY,0,-(z||0));}
function shadow(x,y,r,z,a){if(SPR)return;const k=clamp(1-z/230,.35,1);const[sx,sy]=iso(x,y,0);ctx.fillStyle=`rgba(0,0,0,${(a||.4)*k})`;ctx.beginPath();ctx.ellipse(sx,sy,r*TX*k,r*TY*.8*k,0,0,TAU);ctx.fill();}
function grad(x0,y0,x1,y1,c0,c1){if(CO)return CO;const g=ctx.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,c0);g.addColorStop(1,c1);return g;}

// 블록(벽·기둥): 사각 쿼터뷰라 윗면 + 앞면(아래쪽 면)만 보임. 트인 쪽 모서리는 어둡게
function drawBlock(tx,ty,h,pal,alpha,sty,win){
 const x0=tx*TX,x1=x0+TX,yb=(ty+1)*TY,yf=yb-h,yt=ty*TY-h,hedge=sty==='hedge';
 const M=G.map,ov=(x,y)=>{const t=tile(x,y);return t===0||t===4||(M.secM&&x>=0&&y>=0&&x<M.w&&y<M.h&&M.secM[y*M.w+x]===1);},opL=ov(tx-1,ty),opR=ov(tx+1,ty),opU=ov(tx,ty-1),opD=ov(tx,ty+1)||ty+2===M.h;
 ctx.globalAlpha=alpha;
 // 앞면
 ctx.fillStyle=pal[1];ctx.fillRect(x0,yf,TX,h);
 if(h>20&&!hedge){ctx.strokeStyle='rgba(0,0,0,.22)';ctx.lineWidth=1.7;ctx.beginPath();
  for(let z=14;z<h-4;z+=14){ctx.moveTo(x0,yb-z);ctx.lineTo(x1,yb-z);}
  const o=((tx*7+ty*3)%2)?.5:.25;
  for(let z=0;z<h-14;z+=14){const sh=(z/14)%2?o:o+.25;for(const k of[sh,sh+.5]){if(k>=.98)continue;const x=lerp(x0,x1,k);ctx.moveTo(x,yb-z);ctx.lineTo(x,yb-z-14);}}
  ctx.stroke();}
 if(hedge){for(let k=0;k<16;k++){const r1=((tx*73+ty*37+k*19)%97)/97,r2=((tx*31+ty*91+k*53)%89)/89;ctx.fillStyle=k%3?'#3d6a34':'#162a1a';ctx.fillRect(lerp(x0,x1,r1)-1.5,yb-r2*h-1.5,3,3);}}
 if(win&&win!=='y')drawWallDeco(win,tx,ty,x0,x1,yb);
 else if(win){const Pq=(k,z)=>[lerp(x0,x1,k),yb-z];ctx.fillStyle='#0b0a12';ctx.fillRect(lerp(x0,x1,.3),yb-40,TX*.4,16);ctx.strokeStyle='#5e5a72';ctx.lineWidth=1.6;ctx.beginPath();for(const k of[.4,.5,.6]){const a=Pq(k,24),b=Pq(k,40);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);}ctx.stroke();}
 ctx.fillStyle=pal[2];if(opR)ctx.fillRect(x1-3,yf,3,h);if(opL)ctx.fillRect(x0,yf,2,h);
 ctx.fillStyle='rgba(0,0,0,.28)';ctx.fillRect(x0,yb-3,TX,3);
 // 윗면
 ctx.fillStyle=pal[0];ctx.fillRect(x0,yt,TX,TY);
 if(hedge){for(let k=0;k<8;k++){const r1=((tx*13+ty*71+k*29)%83)/83,r2=((tx*59+ty*17+k*41)%79)/79;ctx.fillStyle=k%2?'#5c8a34':'#2b4a2a';ctx.fillRect(lerp(x0,x1,r1)-1.5,yt+r2*TY-1.5,3,3);}}
 if(!hedge){ctx.fillStyle='rgba(0,0,0,.17)';if(!opU)ctx.fillRect(x0,yt,TX,1.3);const k=(tx+ty)%2?.5:.3;ctx.fillRect(lerp(x0,x1,k),yt,1.3,TY);}
 if(opD){ctx.fillStyle='rgba(255,255,255,.13)';ctx.fillRect(x0,yf-1.7,TX,1.7);}
 ctx.fillStyle='rgba(0,0,0,.3)';if(opL)ctx.fillRect(x0,yt,1.7,TY);if(opR)ctx.fillRect(x1-1.7,yt,1.7,TY);if(opU)ctx.fillRect(x0,yt,TX,1.7);
 ctx.globalAlpha=1;
}
// 쇠창살 문: 벽 앞면에 돌 아치 + 창살(G.doorK 0→1 로 위로 올라감)
function drawDoor(tx,ty,h,pal,sty){
 drawBlock(tx,ty,h,pal,1,sty);
 const Wp=iso(tx,ty+1),S_=iso(tx+1,ty+1),P=(k,z)=>[lerp(Wp[0],S_[0],k),lerp(Wp[1],S_[1],k)-z],k0=.14,k1=.86,oh=44,K=G.doorK;
 const quad=(pts,f)=>{ctx.fillStyle=f;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();ctx.fill();};
 quad([P(k0-.07,0),P(k1+.07,0),P(k1+.07,oh+7),P(k0-.07,oh+7)],'#6e6688');
 quad([P(k0,0),P(k1,0),P(k1,oh),P(k0,oh)],'#0b0a12');
 if(K>0){const a=P(.5,0),b=P(.5,oh),g=ctx.createLinearGradient(a[0],a[1],b[0],b[1]);g.addColorStop(0,`rgba(255,226,160,${.6*K})`);g.addColorStop(1,'rgba(255,226,160,0)');quad([P(k0,0),P(k1,0),P(k1,oh),P(k0,oh)],g);}
 const lift=eIO(K)*oh*.94;ctx.lineCap='butt';
 if(lift<oh-1){for(let i=0;i<6;i++){const k=lerp(k0+.06,k1-.06,i/5),b=P(k,lift),t=P(k,oh);ln(b,t,2.6,'#2a2840');ln([b[0]-.7,b[1]],[t[0]-.7,t[1]],1,'#8f8bab');
   ctx.fillStyle='#5e5a72';ctx.beginPath();ctx.moveTo(b[0]-1.7,b[1]-2);ctx.lineTo(b[0]+1.7,b[1]-2);ctx.lineTo(b[0],b[1]+2.6);ctx.fill();}
  for(const zz of[12,28]){const z=lift+zz;if(z<oh-1)ln(P(k0,z),P(k1,z),2,'#3b3e62');}}
 quad([P(k0-.07,oh),P(k1+.07,oh),P(k1+.07,oh+7),P(k0-.07,oh+7)],'#9a90b0');
 ctx.lineCap='round';
}
// 금 간 벽: 뒷벽이면 앞면, 옆벽이면 윗면에 갈라진 금(맞을수록 커짐) + 바닥 부스러기
function drawCrack(tx,ty,h,front){const sc=G.map.sec;if(!sc)return;const c=sc.crack,dmg=3-c.hp,hd=G.map.theme==='forest',sh=c.shk>0?Math.sin(T*80)*1.2:0;
 const x0=tx*TX+sh,yb=(ty+1)*TY,H=(i)=>{const n=Math.sin((tx*31+ty*17+i)*12.9898)*43758.5453;return n-Math.floor(n);};
 const P_=front?(u,v)=>[x0+u*TX,yb-v*h]:(u,v)=>[x0+u*TX,ty*TY-h+(1-v)*TY];
 const dk=hd?'#2a1a14':'#14121f',lt=hd?'#8a6a3e':'rgba(255,255,255,.28)';
 const br=(u,v,a,len,n,w)=>{let p=[u,v];const pts=[p];for(let i=0;i<n;i++){a+=(H(u*99+v*77+i)-.5)*1.3;p=[p[0]+Math.cos(a)*len/n*.55,p[1]+Math.sin(a)*len/n];pts.push(p);}
  const S_=pts.map(q=>P_(q[0],q[1]));ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=lt;ctx.lineWidth=w*.7;ctx.beginPath();S_.forEach((q,i)=>i?ctx.lineTo(q[0]+1.2,q[1]+.8):ctx.moveTo(q[0]+1.2,q[1]+.8));ctx.stroke();
  ctx.strokeStyle=dk;ctx.lineWidth=w;ctx.beginPath();S_.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();return pts;};
 // 숲 덤불은 말라 갈색으로, 돌벽은 벽돌이 빠진 자리 + 굵은 금
 if(hd){for(let k=0;k<26;k++){const q=P_(.08+H(k+3)*.84,.05+H(k+9)*.9);ctx.fillStyle=k%3?'#8a6a3e':k%2?'#b08a5a':'#5a3a24';ctx.fillRect(q[0]-2,q[1]-2,4,4);}}
 else{const ys=front?[.18,.5]:[.3];for(const v of ys){const u=.2+H(v*9)*.45,a=P_(u,v),b=P_(u+.28,v+(front?.2:-.3));ctx.fillStyle='rgba(20,16,30,.55)';ctx.fillRect(a[0],Math.min(a[1],b[1]),b[0]-a[0],Math.abs(b[1]-a[1]));ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(a[0],Math.max(a[1],b[1])-1.4,b[0]-a[0],1.4);}}
 const m0=br(.5,0,PI_/2,.85+dmg*.1,5,3.4);br(m0[2][0],m0[2][1],PI_/2-.9,.4+dmg*.12,3,2.6);br(m0[3][0],m0[3][1],PI_/2+.8,.36+dmg*.12,3,2.4);br(m0[1][0],m0[1][1],PI_/2+1.1,.3,2,2.2);
 if(dmg>=1){br(.12,.25,.3,.45,3,2.4);br(.88,.4,PI_-.4,.42,3,2.4);}
 if(dmg>=2){br(.5,.9,-PI_/2+.4,.55,3,3);br(.3,.6,-.5,.35,2,2.2);ctx.fillStyle=dk;const q=P_(.5,.45);ctx.fillRect(q[0]-4,q[1]-4,8,8);}
 ctx.lineCap='round';
 if(front){ctx.fillStyle=hd?'#4a3424':(THEME[G.map.theme]||THEME.prison).wall[1];for(let i=0;i<7+dmg*2;i++){const u=.1+H(i+40)*.8,v=H(i+50)*.4;ctx.fillRect(x0+u*TX-2,yb+v*TY*.45,4,3);}}
 else{const sd=sc.side==='left'?1:-1;ctx.fillStyle=hd?'#4a3424':(THEME[G.map.theme]||THEME.prison).wall[1];for(let i=0;i<8+dmg*2;i++){const u=H(i+40)*.45,v=.15+H(i+50)*.7;ctx.fillRect(x0+(sd>0?TX+u*TX:-u*TX)-2,ty*TY+v*TY,4,3);}}}
// 골드(빙글 도는 동전)·회복 하트: 화면 픽셀에 바로 찍음
const HEART=['.##.##.','#######','#######','.#####.','..###..','...#...'];
function drawLoot(l){const bob=l.z<=0?Math.sin(T*4+l.sp)*1.2:0,[sx,sy]=iso(l.x,l.y,l.z+(l.k==='gold'?4:6)+bob),X=Math.round(CAMO[0]+sx*WS),Y=Math.round(CAMO[1]+sy*WS),g=lctx;g.save();g.setTransform(1,0,0,1,0,0);
 if(l.k==='gold'&&(l.v||1)>=15){const hw=Math.round(Math.abs(Math.cos(l.sp*6))*3);g.fillStyle='#2a1a24';g.fillRect(X-hw-1,Y-3,hw*2+3,7);g.fillRect(X-hw,Y-4,hw*2+1,9);g.fillStyle='#ffc85a';g.fillRect(X-hw,Y-3,hw*2+1,7);g.fillStyle='#fff0b0';if(hw>0)g.fillRect(X-hw,Y-3,1,4);g.fillStyle='#9a6f22';if(hw>0)g.fillRect(X+hw,Y-1,1,3);if(Math.sin(T*6+l.sp)>.7){g.fillStyle='#ffffff';g.fillRect(X,Y-6,1,3);g.fillRect(X-1,Y-5,3,1);}g.restore();return;}
 if(l.k==='gold'){const hw=Math.round(Math.abs(Math.cos(l.sp*6))*2);g.fillStyle='#2a1a24';g.fillRect(X-hw-1,Y-2,hw*2+3,5);g.fillRect(X-hw,Y-3,hw*2+1,7);
  g.fillStyle='#e8bb55';g.fillRect(X-hw,Y-2,hw*2+1,5);if(hw>0){g.fillStyle='#fff0b0';g.fillRect(X-hw,Y-2,1,3);g.fillStyle='#9a6f22';g.fillRect(X+hw,Y-1,1,3);}}
 else if(l.k==='item'||l.k==='scroll'||l.k==='ebf'){const ic=l.k==='item'?ITEMI[l.id].ic:l.k==='ebf'?EBF[l.b].ic:ICN_SCROLL,yy=Y-5-(l.z<=0?Math.round(Math.sin(T*3+l.sp)*1.5):0);
  if(Math.sin(T*5+l.sp)>.3){g.fillStyle=l.k==='item'?'rgba(255,224,140,.55)':l.k==='ebf'?'rgba(255,150,210,.6)':'rgba(220,200,255,.5)';g.fillRect(X-7,yy-2,14,14);}g.drawImage(ic,X-5,yy);}
 else{const x0=X-3,y0=Y-3,pul=Math.sin(T*6)>.6;g.fillStyle='#2a1a24';for(let j=0;j<6;j++)for(let i=0;i<7;i++)if(HEART[j][i]==='#')g.fillRect(x0+i-1,y0+j-1,3,3);
  for(let j=0;j<6;j++)for(let i=0;i<7;i++)if(HEART[j][i]==='#'){g.fillStyle=(j===1&&(i===1||i===2))||(j===0&&i===1)?'#ffd0d8':pul?'#ff6a80':'#e0475f';g.fillRect(x0+i,y0+j,1,1);}}
 g.restore();}
const PAL_WALL=['#6e6688','#524a6a','#3a3450'],PAL_LOW=['#625a7c','#4a4462','#352f48'],PAL_PIL=['#7e7698','#5e5678','#443e5a'];
const THEME={
 camp:{wall:['#9a8e9e','#7a6e80','#5a5064'],low:['#aa9eae','#8a7e90','#6a5e72'],pil:['#aa9eae','#8a7e90','#6a5e72'],style:'brick'},
 prison:{wall:PAL_WALL,low:PAL_LOW,pil:PAL_PIL,style:'brick'},
 castle:{wall:['#9a8e9e','#7a6e80','#5a5064'],low:['#8a7e90','#6a5e72','#4e4458'],pil:['#aa9eae','#8a7e90','#6a5e72'],style:'brick'},
 forest:{wall:['#4c7a46','#3d6a34','#2b4a2a'],low:['#4c7a46','#3d6a34','#2b4a2a'],pil:['#4c7a46','#3d6a34','#2b4a2a'],style:'hedge'},
 keep:{wall:['#6a7298','#4e5476','#343a58'],low:['#5e6688','#464c6c','#30344e'],pil:['#7a82a8','#5a6288','#3a4060'],style:'brick'},
 abyss:{wall:['#4a3a5e','#2e2040','#180e22'],low:['#3e3050','#261a34','#140c1c'],pil:['#5a4870','#3a2a50','#1e1428'],style:'brick'}};

function buildFloor(){
 const m=G.map,maxX=m.w*TX,maxY=m.h*TY;
 const x0=-2,y0=-2,x1=Math.ceil(maxX*WS)+2,y1=Math.ceil(maxY*WS)+2,w=x1-x0,h=y1-y0;
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');const id=g.createImageData(w,h),d=id.data;
 const hash=(a,b)=>{let n=(a*374761393+b*668265263+G.room*1442695)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;};
 const moss=m.deco.filter(q=>q.k===0),TH=m.theme,DX=m.door.x+.5,SG=TH==='abyss'&&m.amb?m.amb.sg:null;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const X=(i+x0+.5)/WS,Y=(j+y0+.5)/WS,wx=X/TX,wy=Y/TY,tx=Math.floor(wx),ty=Math.floor(wy);
  const tv=tile(tx,ty);
  if(tv===6){const fx=wx-tx,fy=wy-ty,up=tile(tx,ty-1)!==6,lf=tile(tx-1,ty)!==6,rt=tile(tx+1,ty)!==6,dn=tile(tx,ty+1)!==6,n1=hash(i+x0+3,j+y0*5);
   const fo=TH==='forest',W0=fo?[74,58,40]:TH==='castle'?[96,86,98]:TH==='keep'?[60,64,96]:TH==='abyss'?[44,24,60]:[64,58,82];let c=[18,12,24];if(n1>.985)c=[40,32,52];
   if(up&&fy<.42){const k=fy/.42;c=[W0[0]*(1-k*.7),W0[1]*(1-k*.7),W0[2]*(1-k*.7)];if(fy<.05)c=W0.map(z=>z*1.35);else if(((fx*6)|0)%2===0&&Math.abs(fy-.2)<.02)c=c.map(z=>z*.7);}
   if((lf&&fx<.05)||(rt&&fx>.95))c=c.map(z=>z*.6+18);if(dn&&fy>.93)c=fo?[96,140,80]:[110,100,130];
   const p=(j*w+i)*4;d[p]=c[0];d[p+1]=c[1];d[p+2]=c[2];d[p+3]=255;continue;}
  if(tv!==0&&!(TH==='forest'&&tv===2))continue;if(m.secM&&m.secM[ty*m.w+tx])continue;
  const fx=wx-tx,fy=wy-ty,hv=hash(tx,ty);
  if(TH==='forest'){const n1=hash(i+x0+7,j+y0*3),pd=(m.reg&&!inReg(m.reg[m.reg.length-1],wx,wy))?9:Math.abs(wx-DX)+(hash(tx,ty+11)-.5)*.5;let c=n1<.5?[76,122,70]:[68,112,64];if(n1>.975)c=[140,186,106];else if(n1<.02)c=[46,74,44];
   if(pd<.95)c=n1<.5?[132,104,76]:[120,94,68];else if(pd<1.15&&n1<.55)c=[104,116,74];
   for(const q of moss){const a=wx-q.x,b=wy-q.y;if(a*a+b*b<.006){c=q.r<.5?[236,220,150]:[230,170,190];break;}}
   c=fdecCol(m,wx,wy,tx,ty,c,i,j);
   if(((tile(tx-1,ty)|4)===5&&fx<.22)||(tile(tx,ty-1)%2&&fy<.34))c=c.map(z=>z*.62);else if((tile(tx+1,ty)|4)===5&&fx>.86)c=c.map(z=>z*.78);
   const p=(j*w+i)*4;d[p]=c[0];d[p+1]=c[1];d[p+2]=c[2];d[p+3]=255;continue;}
 if(TH==='camp'){const n1=hash(i+x0+7,j+y0*3);let c;
   if(wx<10.45){c=((tx+ty)&1)?[90,80,108]:[82,72,100];if(fx<.03||fy<.03)c=[112,102,132];else if(fx>.97||fy>.97)c=[56,48,70];const ry=Math.abs(wy-6.05);if(ry<1.05&&wx>1.5&&wx<9.7)c=ry>.9?[214,170,86]:(n1<.5?[146,48,70]:[134,42,62]);}
   else if(wx<20.55){const pd=Math.min(Math.abs(wx-15.5)+(hash(tx,ty+11)-.5)*.4+(wy>5.7?9:0),Math.abs(Math.hypot(wx-15.5,(wy-5.7)*1.15)-1.9)*1.6);c=n1<.5?[76,122,70]:[68,112,64];if(n1>.975)c=[140,186,106];else if(n1<.02)c=[46,74,44];
    if(pd<.75)c=n1<.5?[132,104,76]:[120,94,68];else if(pd<.95&&n1<.55)c=[104,116,74];}
   else{c=((tx+ty)&1)?[188,180,200]:[172,164,188];if(n1>.985)c=[226,220,236];else if(n1<.015)c=[140,132,156];if(fx<.025||fy<.025)c=[212,206,224];}
   if((wx>10.4&&wx<10.62)||(wx>20.45&&wx<20.67))c=[120,110,128];
   if(((tile(tx-1,ty)|4)===5&&fx<.22)||(tile(tx,ty-1)%2&&fy<.34))c=c.map(z=>z*.62);else if((tile(tx+1,ty)|4)===5&&fx>.86)c=c.map(z=>z*.78);
   const p=(j*w+i)*4;d[p]=c[0];d[p+1]=c[1];d[p+2]=c[2];d[p+3]=255;continue;}
  if(TH==='abyss'){const n1=hash(i+x0+7,j+y0*3),sx_=Math.floor(wx/1.5),sy_=Math.floor(wy/1.5),gx=wx/1.5-sx_,gy=wy/1.5-sy_,hv2=hash(sx_,sy_+77);
   let col=hv2<.5?[34,24,46]:[26,19,38];if(hv2>.85)col=[40,28,54];if(n1>.994)col=[78,56,100];else if(n1<.01)col=[14,10,22];
   if(gx<.03||gy<.03)col=[54,38,72];else if(gx>.97||gy>.97)col=[12,8,18];
   const vn=Math.sin(wx*2.3+Math.sin(wy*1.7+hash(Math.floor(wx/4),Math.floor(wy/4))*6)*2.2)+Math.sin(wy*2.9-wx*.7)*.6;if(Math.abs(vn)<.03)col=[208,74,184];else if(Math.abs(vn)<.065)col=[90,26,96];
   if(SG){const dx=wx-SG.x,dy=wy-SG.y,r=Math.hypot(dx,dy),an=Math.atan2(dy,dx),ap=r*Math.cos(((an%(Math.PI/3))+Math.PI/3)%(Math.PI/3)-Math.PI/6);
    if(Math.abs(r-SG.r)<.045||Math.abs(r-SG.r*.62)<.04||Math.abs(ap-SG.r*.8*.866)<.04)col=[150,50,150];if(Math.abs(r-SG.r)<.02)col=[236,130,220];
    if(r>SG.r*.62+.05&&r<SG.r-.05&&((an*6/Math.PI+60)%1)<.05)col=[120,40,124];if(r<.55)col=r<.4?[20,6,26]:[170,60,170];}
   col=fdecCol(m,wx,wy,tx,ty,col,i,j);
   if(((tile(tx-1,ty)|4)===5&&fx<.22)||(tile(tx,ty-1)%2&&fy<.34))col=col.map(z=>z*.62);else if((tile(tx+1,ty)|4)===5&&fx>.86)col=col.map(z=>z*.78);
   const p=(j*w+i)*4;d[p]=col[0];d[p+1]=col[1];d[p+2]=col[2];d[p+3]=255;continue;}
  if(TH==='keep'){const n1=hash(i+x0+7,j+y0*3),sx_=Math.floor(wx/2),sy_=Math.floor(wy/2),gx=wx/2-sx_,gy=wy/2-sy_,dk=(sx_+sy_)&1,vn=Math.sin(wx*3.1+Math.sin(wy*2.3+sx_)*1.7+hash(sx_,sy_)*9);
   let col=dk?[46,50,82]:[84,90,128];if(Math.abs(vn)<.05)col=dk?[70,76,116]:[112,118,156];if(n1>.996)col=[150,156,196];else if(n1<.006)col=dk?[34,36,62]:[66,70,104];
   if(fx<.025||fy<.025)col=col.map(z=>z*.82);
   if(gx<.02||gy<.02)col=[196,150,70];else if(gx>.985||gy>.985)col=[120,88,40];
   if(m.carpet&&(!m.reg||inReg(m.reg[m.reg.length-1],wx,wy))){const cd=Math.abs(wx-DX);if(cd<1.05){col=cd>.94?[214,170,86]:cd>.86?[24,30,62]:cd>.8?[200,206,230]:(n1<.5?[44,60,128]:[40,54,118]);
    const py=((wy+.5)%2)/2,mr=Math.hypot((cd)*1.1,(py-.5)*2.4);if(cd<.6&&mr<.42&&Math.hypot(cd*1.1+.14,(py-.5)*2.4)>.36)col=mr<.36?[230,232,250]:[200,206,230];}}
   col=fdecCol(m,wx,wy,tx,ty,col,i,j);
   if(((tile(tx-1,ty)|4)===5&&fx<.22)||(tile(tx,ty-1)%2&&fy<.34))col=col.map(z=>z*.62);else if((tile(tx+1,ty)|4)===5&&fx>.86)col=col.map(z=>z*.78);
   const p=(j*w+i)*4;d[p]=col[0];d[p+1]=col[1];d[p+2]=col[2];d[p+3]=255;continue;}
  if(TH==='hall'||TH==='armory'){let col=floor34(TH,m,wx,wy,tx,ty,fx,fy,i+x0,j+y0,hash,DX);col=fdecCol(m,wx,wy,tx,ty,col,i,j);
   if(((tile(tx-1,ty)|4)===5&&fx<.22)||(tile(tx,ty-1)%2&&fy<.34))col=col.map(z=>z*.62);else if((tile(tx+1,ty)|4)===5&&fx>.86)col=col.map(z=>z*.78);
   const p=(j*w+i)*4;d[p]=col[0];d[p+1]=col[1];d[p+2]=col[2];d[p+3]=255;continue;}
  const cs=TH==='castle';let col=cs?(((tx+ty)&1)?[118,104,122]:[98,86,106]):(((tx+ty)&1)?[78,72,96]:[70,64,88]);if(hv<.18)col=cs?[104,94,106]:[74,68,92];
  const ex=.032,ey=.032;
  if(fx<ex||fy<ey)col=cs?[140,130,140]:[104,96,124];else if(fx>1-ex||fy>1-ey)col=cs?[54,46,58]:[44,36,54];
  else{const s=hash(i+x0+999,j+y0*7);if(s<.03)col=cs?[78,68,82]:[56,48,66];else if(s>.988)col=cs?[150,140,150]:[112,104,132];
   if(hv>.82){const cx=.3+hash(tx,ty+5)*.4,cy=.3+hash(tx+3,ty)*.4;const dd=Math.abs((fx-cx)-(fy-cy)*.6);if(dd<.03&&Math.abs(fx-cx)<.25)col=[44,36,54];}}
  if(TH==='prison')for(const q of moss){const dx=wx-q.x,dy=wy-q.y,rr=.25+q.r*.3;if(dx*dx+dy*dy<rr*rr){col=[col[0]*.6+36,col[1]*.6+70,col[2]*.6+40];break;}}
  if(cs&&m.carpet&&(!m.reg||inReg(m.reg[m.reg.length-1],wx,wy))){const cd=Math.abs(wx-DX);if(cd<.95){const n1=hash(i+x0+7,j+y0*3);col=cd>.84?[214,170,86]:cd>.76?[94,28,44]:(n1<.5?[146,48,70]:[134,42,62]);if(cd<.62&&Math.abs(((wy+.25)%1)-.5)*1.15+cd<.3)col=cd<.12?[255,200,90]:[214,170,86];}} // 23차: 성 붉은 융단 길
  col=fdecCol(m,wx,wy,tx,ty,col,i,j);
  if(((tile(tx-1,ty)|4)===5&&fx<.22)||(tile(tx,ty-1)%2&&fy<.34))col=col.map(z=>z*.62);else if((tile(tx+1,ty)|4)===5&&fx>.86)col=col.map(z=>z*.78);
  const p=(j*w+i)*4;d[p]=col[0];d[p+1]=col[1];d[p+2]=col[2];d[p+3]=255;
 }
 g.putImageData(id,0,0);G.floorC={c,x0,y0};G.floorDirty=false;
}

// ================= 캐릭터 그리기 =================
// 기본 캐릭터: 경갑(강철 판 + 진홍 누빔옷) · 가죽 신발 · 철검
const PKB={skin:'#f0cba8',skinD:'#d9a582',cloth:'#9a2a3c',clothD:'#5c1a2a',clothL:'#e0475f',steel:'#93a0c4',steelL:'#b9c4de',steelD:'#5d6590',steelH:'#e6ecf7',steelK:'#3b3e62',
 leather:'#7a5636',leatherD:'#4a3424',buckle:'#ffc85a',pants:'#3a3a4e',shoe:'#7a5636',shoeD:'#4a3424',glove:'#93a0c4',grip:'#4a3424',
 wood:'#a8774e',woodD:'#4a3424',woodL:'#dcbc8c',metal:'#b9c4de',metalD:'#5e5a72',blade:'#b9c4de',bladeE:'#2f3050',bladeH:'#e6ecf7',rope:'#a89b84',scarf:'#ff5a6e',
 cape:'#9a2a3c',capeD:'#5c1a2a',lin:'#2a3a7a',trim:'#ffc85a',trimD:'#a8642a',gem:'#5f86e0',acc:'#e0475f',accD:'#9a2a3c',accL:'#ff7a8a',fur:'#f2e7d6',furD:'#cbc2d6',wrap:'#fbf5ea',wrapD:'#cbc2d6',feather:'#fbf5ea',featherD:'#cbc2d6'};
const HAIR={m:{hair:'#6a3a18',hairL:'#a8642a',hairD:'#3a200e',hairO:'#3a200e',irisD:'#2a3a7a',iris:'#3f5cb8',irisL:'#5f86e0',irisH:'#a6c4ff'},f:{hair:'#a8643e',hairL:'#e8963a',hairD:'#7a4228',hairO:'#6a3a18',irisD:'#46307e',iris:'#7458c0',irisL:'#b08cff',irisH:'#e4d6ff'}};
let PK=Object.assign({},PKB,HAIR.m);
const PG=Object.fromEntries(Object.keys(PK).map(k=>[k,'#8fe3ff']));
// ===== 치비 머리(18차 2번): 코드로 만드는 도트 머리 =====
// 머리를 3D 타원체 둘(바깥 = 머리카락 껍질, 안 = 얼굴)로 보고 9방향(정면 0 ~ 뒤 180°, 22.5° 간격, 왼쪽은 좌우 반전)으로 한 번씩 찍어 캐시(HMAP).
// 캐릭터마다 머리 모양 HSTY(앞머리 bang·뒷머리 길이 len·옆머리 side·옆으로 뻗친 끝 fl·바보털 ah), 눈매·얼굴 장식 FACE.
// 문자: h/H/d 머리(기본·빛·그늘) o 머리 안쪽 선 s/S 피부 l 속눈썹 I/i/j/k 홍채(어둠→밝음) p 동공 g 반짝임 b 볼터치 q 입 e 눈썹
//       n/m/M/w/v 투구(그늘·기본·밝음·광택·챙) x/X/y 복면·가면·안대(기본·어둠·테) z 흉터·칠 f 주근깨 u 반창고
// 바깥 외곽선은 sprite()가 부위 색을 어둡게 해서 둘러 줌(머리는 짙은 머리색)
let HR=7.5; // 머리 껍질 반지름(px). 정면(아래를 볼 때)만 이 크기. 21차: 9 → 7.5(머리만 작게, 이목구비 픽셀은 그대로)
let HR2=7; // 정면 외 방향 머리 껍질 반지름. 20차 8 → 21차 7
const HRF=[9,8]; // 이목구비 기준 반지름(20차 크기): 눈·볼·장식의 가로 간격(px)을 예전 그대로 두려고 따로 둠
function headYi(fsx,fsy){const l=Math.hypot(fsx,fsy)||1,ang=Math.atan2(Math.abs(fsx)/l,fsy/l);return clamp(Math.round(ang/(Math.PI/8)),0,8);}
const hrOf=yi=>yi===0?HR:HR2;
let BSC=.88; // 몸 크기 배율
let EYA=.56; // 두 눈 사이(얼굴 정면에서 돈 각)
const HSTY={
 sword:{m:{bang:'part',len:-.45,side:-.05,fl:1,ah:1},f:{bang:'part',len:-.95,side:-.8,fl:1}},
 spear:{m:{bang:'spiky',len:-.55,side:-.25,fl:2},f:{bang:'swept',len:-.6,side:-.75,fl:1}},
 xbow:{m:{bang:'messy',len:-.5,side:-.15,fl:1},f:{bang:'part',len:-.85,side:-.7,fl:1,ah:1}},
 gun:{m:{bang:'swept',len:-.45,side:-.15,fl:1},f:{bang:'blunt',len:-.8,side:-.85,fl:0}},
 whip:{m:{bang:'slick',len:-.4,side:-.05,fl:0},f:{bang:'part',len:-.75,side:-.7,fl:2}},
 gsword:{m:{bang:'spiky',len:-.6,side:-.35,fl:2},f:{bang:'blunt',len:-.7,side:-.6,fl:1}},
 knuck:{m:{bang:'spiky',len:-.35,side:-.05,fl:2,ah:1},f:{bang:'blunt',len:-.6,side:-.6,fl:1}}};
const FACE={sword:{m:{e:'base'},f:{e:'base'}},spear:{m:{e:'sharp'},f:{e:'cat'}},xbow:{m:{e:'base',x:'lower'},f:{e:'big',x:'freckle'}},
 gun:{m:{e:'sharp',x:'patch'},f:{e:'lid',x:'mole'}},whip:{m:{e:'base',x:'mask'},f:{e:'lid',wing:1}},gsword:{m:{e:'fierce',x:'scar'},f:{e:'fierce',x:'paint'}},knuck:{m:{e:'fierce',x:'band'},f:{e:'big',x:'blush'}}};
const FCOL={xbow:{x:'#2f8a46',X:'#1d5030',y:'#5cc46a'},gun:{x:'#4e4560',X:'#2c2436',y:'#ffc85a'},whip:{x:'#2c2436',X:'#14121f',y:'#ffc85a'},gsword:{z:'#c4475f',zf:'#2c2436'}};
const tri01=t=>{t=t-Math.floor(t);return 1-Math.abs(t*2-1);};
// 앞머리 아래 끝 높이(바깥 껍질 위 el, -1~1). az = 얼굴 정면에서 돈 각
function bangEl(b,az){
 if(b==='spiky')return .36-.34*tri01(az/.5+.5);
 if(b==='blunt')return .12+.05*tri01(az/.3);
 if(b==='swept')return .44-.22*(az+1)/2-.16*tri01(az/.42+.2);
 if(b==='slick')return .5-.08*tri01(az/.6);
 if(b==='messy')return .3-.24*tri01(az/.38+.3)-.06*Math.sin(az*9);
 return .32+.1*az-.2*tri01(az/.45+.15); // part 가르마
}
const HMAP={};
function buildHead(id,gd,helm,yi){
 const R=hrOf(yi),key=id+gd+(helm?1:0)+'_'+yi+'_'+R;if(HMAP[key])return HMAP[key];
 const st=(HSTY[id]||HSTY.sword)[gd],F=(FACE[id]||{})[gd]||{},N=Math.ceil(R*2.9)|1,C=(N-1)/2,a=yi*Math.PI/8,pt=.2;
 const ca=Math.cos(a),sa=Math.sin(a),cp=Math.cos(pt),sp=Math.sin(pt),up=[0,cp,-sp],cam=[0,sp,cp];
 const toW=(x,y,z)=>[x*ca+z*sa,y,-x*sa+z*ca],toL=(x,y,z)=>[x*ca-z*sa,y,x*sa+z*ca];
 const scr=w=>[C+w[0],C-(w[1]*up[1]+w[2]*up[2])];
 const OUT={c:[0,0,0],r:[R-.5,R*.98,R*.97]},IN={c:[0,-R*.13,R*.08],r:[R*.8-.5,R*.8,R*.84]},DIR=toL(0,-sp,-cp);
 // 21차: 투구 = 머리보다 한 칸 큰 껍질(머리 위에 얹혀 테두리 아래로 머리카락이 보임 → 쓴 느낌)
 const HL=helm?{c:[0,R*.2,-R*.03],r:[R+1.15,R*.96+.9,R*.97+1.15]}:null,helmAt=u=>{const az=Math.atan2(u[0],u[2]),aa=Math.abs(az);return u[1]>(aa<1.15?.12:.12-(aa-1.15)*.36);};
 const ray=(i,j)=>{const u=i-C,v=C-j;return toL(u+up[0]*v+cam[0]*60,up[1]*v+cam[1]*60,up[2]*v+cam[2]*60);};
 const hit=(E,o,d)=>{const oo=[0,1,2].map(k=>(o[k]-E.c[k])/E.r[k]),dd=[0,1,2].map(k=>d[k]/E.r[k]);
  const A=dd[0]**2+dd[1]**2+dd[2]**2,B=2*(oo[0]*dd[0]+oo[1]*dd[1]+oo[2]*dd[2]),Cc=oo[0]**2+oo[1]**2+oo[2]**2-1,D=B*B-4*A*Cc;if(D<0)return null;
  const t=(-B-Math.sqrt(D))/(2*A),p=[0,1,2].map(k=>o[k]+d[k]*t),u=[0,1,2].map(k=>(p[k]-E.c[k])/E.r[k]),n=[0,1,2].map(k=>u[k]/E.r[k]),l=Math.hypot(...n);
  return{p,u,n:n.map(q=>q/l)};};
 const hairCov=u=>{const az=Math.atan2(u[0],u[2]),el=u[1],aa=Math.abs(az);
  if(aa<1.3){if(el>bangEl(st.bang,az))return 1;if(aa>.86&&el>st.side)return 1;if(aa>1.12&&el>st.len)return 1;return 0;}
  return el>st.len?1:0;};
 const g=[];for(let j=0;j<N;j++)g.push(new Array(N).fill('.'));
 const L=[-.45,.72,.53],Ll=Math.hypot(...L);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const o=ray(i,j),hm2=HL?hit(HL,o,DIR):null;
  if(hm2&&helmAt(hm2.u)){const n=toW(...hm2.n),ny=n[1]*up[1]+n[2]*up[2],nz=n[1]*cam[1]+n[2]*cam[2],lum=(n[0]*L[0]+ny*L[1]+nz*L[2])/Ll;g[j][i]=ny>.62&&ny<.86&&n[0]<.3?'w':lum>.62?'M':lum>.2?'m':'n';continue;}
  const ho=hit(OUT,o,DIR),hi=hit(IN,o,DIR);let ch='.',m=ho?hairCov(ho.u):0;
  if(m){const n=toW(...ho.n),ny=n[1]*up[1]+n[2]*up[2],nz=n[1]*cam[1]+n[2]*cam[2],lum=(n[0]*L[0]+ny*L[1]+nz*L[2])/Ll;
   if(m===2)ch=ny>.62&&ny<.86&&n[0]<.3?'w':lum>.62?'M':lum>.2?'m':'n';
   else{ch=lum>.12?'h':'d';const az=Math.atan2(ho.u[0],ho.u[2]);if(ny>.5&&ny<.74&&lum>.25)ch='H';
    let fr=(az/.42+.15)%1;if(fr<0)fr+=1;if(Math.abs(az)<1.5&&ho.u[1]<.62&&ho.u[1]>-.2&&fr<.14&&ch!=='H')ch='d';
    let fb=(az*2.2+10)%1;if(Math.abs(az)>1.6&&ho.u[1]<.45&&fb<.18)ch='d';}}
  else if(hi){const n=toW(...hi.n),lum=n[0]*-.35+(n[1]*cam[1]+n[2]*cam[2])*.6;ch=lum<.12?'S':'s';}
  g[j][i]=ch;}
 const at=(i,j)=>i<0||j<0||i>=N||j>=N?'.':g[j][i],isH=c=>'hHd'.includes(c),isS=c=>'sS'.includes(c);
 const proj=(x,y,z)=>scr(toW(x,y,z));
 // 옆으로 뻗친 끝(fl)·긴 머리 끝 · 바보털(ah): 빈 칸에만 그림
 const triF=(A,B,Cp)=>{const s=(p,q,r)=>(p[0]-r[0])*(q[1]-r[1])-(q[0]-r[0])*(p[1]-r[1]),top=Math.min(A[1],B[1]),bot=Math.max(A[1],B[1],Cp[1]);
  for(let y=Math.floor(Math.min(A[1],B[1],Cp[1])-1);y<=Math.ceil(bot+1);y++)for(let x=Math.floor(Math.min(A[0],B[0],Cp[0])-1);x<=Math.ceil(Math.max(A[0],B[0],Cp[0])+1);x++){
   if(x<0||y<0||x>=N||y>=N||g[y][x]!=='.')continue;const P=[x,y],d1=s(P,A,B),d2=s(P,B,Cp),d3=s(P,Cp,A);
   if(!((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0)))g[y][x]=y>top+(bot-top)*.55?'d':'h';}};
 const spikes=[];
 if(st.fl)for(const sd of[-1,1])for(const[el,ln]of(st.fl>1?[[-.05,.3],[-.45,.26]]:[[-.3,.3]])){const az=sd*1.45,r=[R*Math.sin(az)*.96,R*.98*el,R*.97*Math.cos(az)*.96];
  spikes.push([proj(r[0],r[1]+R*.26,r[2]),proj(r[0],r[1]-R*.2,r[2]),proj(r[0]+sd*R*ln,r[1]-R*.36,r[2]-R*.08)]);}
 if(!helm&&st.len<-.7)for(const sd of[-1,1]){const az=sd*1.25,r=[R*Math.sin(az),-R*.93*.62,R*.97*Math.cos(az)];spikes.push([proj(r[0],r[1]+R*.3,r[2]),proj(r[0]-sd*R*.15,r[1]-R*.05,r[2]),proj(r[0]+sd*R*.3,r[1]-R*.4,r[2])]);}
 for(const[A,B,Cp]of spikes)triF(A,B,Cp);
 if(st.ah&&!helm){const b=proj(R*.05,R*.9,R*.15),t=proj(R*.3,R*1.25,-R*.05),t2=proj(R*.55,R*1.15,-R*.2);for(const q of[[b,t],[t,t2]])for(let k=0;k<=4;k++){const x=Math.round(lerp(q[0][0],q[1][0],k/4)),y=Math.round(lerp(q[0][1],q[1][1],k/4));if(x>=0&&y>=0&&x<N&&y<N&&g[y][x]==='.')g[y][x]='h';}}
 // 머리 안쪽 선(아래가 피부인 머리칸 o) · 투구 챙(아래가 머리·피부 v) · 앞머리 그늘(S)
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const c=g[j][i];if(isH(c)&&isS(at(i,j+1)))g[j][i]='o';}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++)if('nmMw'.includes(g[j][i])&&!'nmMw'.includes(at(i,j+1)))g[j][i]='v';
 if(helm)for(let j=N-2;j>=0;j--)for(let i=0;i<N;i++)if(g[j][i]==='v'&&isH(at(i,j+1)))g[j+1][i]='o'; // 투구 테 아래 머리카락에 그늘 한 줄
 for(let j=1;j<N;j++)for(let i=0;i<N;i++)if(g[j][i]==='s'&&'ov'.includes(g[j-1][i]))g[j][i]='S';
 // 얼굴 기준점(안 타원체 표면) → 화면 칸 · 보이는 정도(vis) · 정면에 가까운 정도(fx)
 const fp=(az,el)=>{const ce=Math.cos(el),l=[IN.c[0]+IN.r[0]*Math.sin(az)*ce,IN.c[1]+IN.r[1]*Math.sin(el),IN.c[2]+IN.r[2]*Math.cos(az)*ce],
  nl=[Math.sin(az)*ce/IN.r[0],Math.sin(el)/IN.r[1],Math.cos(az)*ce/IN.r[2]],nn=Math.hypot(...nl),nw=toW(...nl.map(q=>q/nn)),[x,y]=scr(toW(...l));
  return{x,y,vis:nw[1]*cam[1]+nw[2]*cam[2],fx:Math.max(0,nw[2])};};
 const ov={},put=(x,y,ch,force)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=N||y>=N)return;if(!force&&!isS(g[y][x]))return;ov[y*N+x]=ch;};
 const RF=yi===0?HRF[0]:HRF[1],azF=a=>Math.sign(a)*Math.asin(Math.min(.97,Math.abs(Math.sin(a))*RF*.8/IN.r[0])); // 예전 머리에서 a만큼 돈 자리 = 같은 픽셀 간격
 const eyeT=-.2,eyeA=azF(EYA),es=F.e||'base',eyes=[];
 for(const sd of[-1,1]){const e=fp(sd*eyeA,eyeT);if(e.vis<.2)continue;const f=e.fx,w=f>.72?3:f>.4?2:1,x0=Math.round(e.x-w/2),y0=Math.round(e.y-2),outer=sd>0?x0+w:x0-1;
  eyes.push({x0,y0,w,sd});
  const row=(r,s)=>{const q=w===1?s[1]:w===2?(sd>0?s[0]+s[2]:s[0]+s[2]):s;for(let k=0;k<w;k++)if(q[k]!=='.')put(x0+k,y0+r,q[k],1);};
  if(es==='lid'){row(0,'sss');row(1,'lll');put(outer,y0+1,'l');if(F.wing)put(outer+sd,y0,'l');row(2,'IIg');row(3,'jjk');}
  else if(es==='sharp'){row(0,'lll');put(outer,y0,'l');put(outer+sd,y0-1,'l');row(1,'gII');row(2,'jik');}
  else if(es==='cat'){row(0,'lll');put(outer,y0,'l');put(outer+sd,y0-1,'l');row(1,'gpI');row(2,'ipi');row(3,'jpk');}
  else{row(0,'lll');put(outer,y0,'l');row(1,es==='big'?'ggI':'gII');row(2,'Iii');row(3,es==='big'?'jkg':'jjk');
   if(es==='fierce'){put(outer,y0-1,'e',1);put(x0+(sd>0?w-1:0),y0-1,'e',1);put(x0+(sd>0?0:w-1),y0,'e',1);}}}
 const mo=fp(0,-.62);if(mo.vis>.3){const w=mo.fx>.85?2:1;for(let k=0;k<w;k++)put(Math.round(mo.x-w/2)+k,mo.y,'q');}
 for(const sd of[-1,1]){const b=fp(sd*azF(.66),-.43);if(b.vis>.3){const n=(b.fx>.5?2:1)+(F.x==='blush'?1:0);for(let k=0;k<n;k++)put(Math.round(b.x)-1+k,b.y,'b');}}
 // 얼굴 장식
 const eyeSet=new Set(Object.keys(ov).map(Number)),eRow=eyes.length?eyes[0].y0:Math.round(fp(0,eyeT).y-2);
 const ring=(nx,ny,nz,d,th,ch)=>{for(let j=0;j<N;j++)for(let i=0;i<N;i++){const c=g[j][i];if(!(isH(c)||c==='o'))continue;const hh=hit(OUT,ray(i,j),DIR);if(!hh)continue;
   if(Math.abs(hh.u[0]*nx+hh.u[1]*ny+hh.u[2]*nz-d)<th)ov[j*N+i]=ch;}};
 if(F.x==='lower'){for(let j=0;j<N;j++)for(let i=0;i<N;i++)if(isS(g[j][i])&&j>=eRow+4&&!eyeSet.has(j*N+i))ov[j*N+i]=j===eRow+4?'y':'x';ring(0,1,0,-.42,.12,'X');}
 else if(F.x==='mask'){for(let j=eRow-1;j<=eRow+3;j++)for(let i=0;i<N;i++)if(j>=0&&j<N&&isS(g[j][i])&&!eyeSet.has(j*N+i))ov[j*N+i]=j===eRow-1?'y':'x';ring(0,1,0,-.12,.1,'X');}
 else if(F.x==='patch'){const e=eyes.find(q=>q.sd>0);if(e)for(let j=e.y0-1;j<=e.y0+3;j++)for(let i=e.x0-1;i<=e.x0+e.w;i++){if(i<0||j<0||i>=N||j>=N||g[j][i]==='.')continue;ov[j*N+i]=(j===e.y0+1&&i>=e.x0&&i<e.x0+e.w)?'x':'X';}
  ring(-.45,.75,.25,.32,.09,'X');}
 else if(F.x==='scar'){const c=fp(.05,-.36);if(c.vis>.3){put(c.x-1,c.y-1,'z');put(c.x,c.y,'z');put(c.x+1,c.y+1,'z');}}
 else if(F.x==='paint'){for(const e of eyes){const ix=e.sd>0?e.x0:e.x0+e.w-1;put(ix,e.y0+4,'z');put(ix+e.sd,e.y0+4,'z');put(ix,e.y0+5,'z');}}
 else if(F.x==='freckle'){for(const sd of[-1,1]){const b=fp(sd*azF(.5),-.38);if(b.vis>.3){put(b.x-1,b.y,'f');put(b.x+1,b.y,'f');put(b.x,b.y+1,'f');}}}
 else if(F.x==='mole'){const e=eyes.find(q=>q.sd>0);if(e)put(e.x0+e.w,e.y0+4,'l');}
 else if(F.x==='band'){const b=fp(azF(-.55),-.45);if(b.vis>.3){put(b.x-1,b.y,'u');put(b.x,b.y,'u');put(b.x+1,b.y,'u');put(b.x,b.y-1,'u');}}
 return HMAP[key]={N,C,g:g.map((r,j)=>r.map((c,i)=>ov[j*N+i]||c))};
}
function drawHead(hx,hy,fsx,fsy,pal,gd){
 const yi=headYi(fsx,fsy),mir=fsx<0&&yi>0&&yi<8,R=hrOf(yi);
 const id=CH?CH.id:'sword',hm=buildHead(id,gd,!!PK.helm,yi),N=hm.N,m=ctx.getTransform(),X=m.a*hx+m.c*hy+m.e,Y=m.b*hx+m.d*hy+m.f;
 const sc=Math.hypot(m.c,m.d)||WS,x0=Math.round(X-hm.C),y0=Math.round(Y+6.4*sc-R*.95-hm.C),blink=!CO&&((T%3.3)<.12||(U.on&&U.d&&U.d.eyes&&U.t<U.d.eyes)),fc=FCOL[id]||{};
 const Cm={o:pal.hairO,h:pal.hair,H:pal.hairL,d:pal.hairD,s:pal.skin,S:pal.skinD,l:'#14121f',I:pal.irisD,i:pal.iris,j:pal.irisL,k:pal.irisH,p:'#14121f',g:'#ffffff',b:'#ff9aa8',q:'#a8324a',
  n:pal.steelD,m:pal.steel,M:pal.steelL,w:pal.steelH,v:pal.steelK,x:fc.x||'#2c2436',X:fc.X||'#14121f',y:fc.y||'#ffc85a',e:pal.hairO,z:gd==='f'&&fc.zf?fc.zf:(fc.z||'#c4475f'),f:'#c08a5a',u:'#fbf5ea'};
 if(SPR)HBX=[x0,y0,x0+N,y0+N];
 ctx.save();ctx.setTransform(1,0,0,1,0,0);
 for(let j=0;j<N;j++){const row=hm.g[j];for(let i=0;i<N;i++){const si=mir?N-1-i:i;let ch=row[si];if(ch==='.')continue;if(blink&&'gIijkp'.includes(ch))ch=j>0&&hm.g[j-1][si]==='l'?'S':'s';ctx.fillStyle=CO||Cm[ch];ctx.fillRect(x0+i,y0+j,1,1);}}
 ctx.restore();
}
function drawWeapon(h,t,pal,kind,glow){
 ctx.lineCap='round';
 if(kind==='club'){ln(h,t,8,'#2a1d14');ln(h,t,5,'#8a5a34');el(t[0],t[1],5.5,5.5,'#6e4426');el(t[0]-1.5,t[1]-1.5,2,2,'#a87444');return;}
 const vx=t[0]-h[0],vy=t[1]-h[1],l=Math.hypot(vx,vy)||1,ux=vx/l,uy=vy/l;
 if(glow&&!CO&&!SPR&&kind!=='fist'){ctx.save();ctx.globalCompositeOperation='lighter';ln(h,t,9,'rgba(255,220,160,.3)');ctx.restore();}
 if(kind==='fist'){el(h[0],h[1],3.7,3.4,pal.glove);const nx=-uy,ny=ux;ln([h[0]+ux*1.8+nx*2.6,h[1]+uy*1.8+ny*2.6],[h[0]+ux*1.8-nx*2.6,h[1]+uy*1.8-ny*2.6],2.6,'#e8bb55');if(!CO)for(const k of[-1.5,-.5,.5,1.5])el(h[0]+ux*2.9+nx*k*1.5,h[1]+uy*2.9+ny*k*1.5,.9,.9,'#e6ecf7');return;}
 if(kind==='soul'){const b=[h[0]-ux*6,h[1]-uy*6],k=[t[0]-ux*3.4,t[1]-uy*3.4];ln(b,k,2.8,'#5a3a24');ln(b,k,1.4,'#8a5a34');el(k[0],k[1],1.7,1.4,'#e8bb55');
  el(t[0],t[1]-3.6,2.2,3.2,'#a88ae6');el(t[0],t[1]-4.2,1.1,1.9,'#e4d6ff');el(t[0],t[1],3.4,3,'#f2e7d6');if(!CO){el(t[0]-1.2,t[1]-.3,.8,.8,'#2a1848');el(t[0]+1.2,t[1]-.3,.8,.8,'#2a1848');el(t[0],t[1]+1.5,1.8,.6,'#c8bfa8');}
  el(h[0],h[1],3.2,3.2,pal.glove);return;}
 if(kind==='rapier'){const nx=-uy,ny=ux,g=[h[0]+ux*2.6,h[1]+uy*2.6],pm=[h[0]-ux*2.4,h[1]-uy*2.4];ln(pm,g,2.2,pal.grip);el(pm[0],pm[1],1.5,1.5,'#e8bb55');
  ctx.strokeStyle=CO||'#e8bb55';ctx.lineWidth=1.1;ctx.beginPath();ctx.ellipse(h[0]+ux*1.2,h[1]+uy*1.2,3.2,2.4,Math.atan2(uy,ux),-1.6,1.6);ctx.stroke();
  ln([g[0]-nx*3,g[1]-ny*3],[g[0]+nx*3,g[1]+ny*3],1.6,'#e8bb55');ln(g,t,2.4,pal.bladeE);ln(g,t,1.2,'#e6ecf7');el(h[0],h[1],3,3,pal.glove);return;}
 if(kind==='glaive'){const nx=-uy,ny=ux,b=[h[0]-ux*l*.3,h[1]-uy*l*.3],k=[t[0]-ux*10,t[1]-uy*10];ln(b,k,3.6,pal.woodD);ln(b,k,2,'#4fb3d9');
  ctx.fillStyle=CO||'#5d6590';ctx.beginPath();ctx.moveTo(k[0]-nx*2,k[1]-ny*2);ctx.quadraticCurveTo(t[0]+nx*7,t[1]+ny*7,t[0]+ux*3,t[1]+uy*3);ctx.quadraticCurveTo(t[0]-nx,t[1]-ny,k[0]+nx*1.5,k[1]+ny*1.5);ctx.closePath();ctx.fill();
  if(!CO){ctx.strokeStyle='#e6ecf7';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(k[0],k[1]);ctx.quadraticCurveTo(t[0]+nx*5,t[1]+ny*5,t[0]+ux*2,t[1]+uy*2);ctx.stroke();el(k[0],k[1],1.6,1.6,'#8fe3ff');}
  el(h[0],h[1],3.4,3.4,pal.glove);return;}
 if(kind==='bow'){const nx=-uy,ny=ux,c=[h[0]+ux*1.5,h[1]+uy*1.5],A=[c[0]+nx*11-ux*4,c[1]+ny*11-uy*4],Bq=[c[0]-nx*11-ux*4,c[1]-ny*11-uy*4];
  ctx.strokeStyle=CO||'#6a3a18';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.quadraticCurveTo(c[0]+ux*5,c[1]+uy*5,Bq[0],Bq[1]);ctx.stroke();ctx.strokeStyle=CO||'#5cc46a';ctx.lineWidth=1.4;ctx.stroke();
  const pl=glow?5:1.5,s0=[h[0]-ux*pl,h[1]-uy*pl];if(!CO){ln(A,s0,.7,'#f2e7d6');ln(Bq,s0,.7,'#f2e7d6');}el(h[0],h[1],3,3,pal.glove);return;}
 if(kind==='pistol'){const b=[h[0]-ux*2,h[1]-uy*2+2.2],m=[h[0]+ux*1.5,h[1]+uy*1.5];ln(b,h,3.2,'#6a3a18');ln(m,t,2.8,'#2f3050');ln(m,t,1.3,'#e8bb55');if(!CO)el(t[0],t[1],1,1,'#14121f');el(h[0],h[1],3,3,pal.glove);return;}
 if(kind==='silk'){const hd=[h[0]+ux*3,h[1]+uy*3];ln(h,hd,2.6,'#e8bb55');
  if(!glow){ctx.strokeStyle=CO||'#7458c0';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(hd[0],hd[1]);ctx.bezierCurveTo(hd[0]+6,hd[1]+8,h[0]-6,h[1]+12+Math.sin(T*3)*2,h[0]-3,h[1]+18);ctx.stroke();ctx.strokeStyle=CO||'#a88ae6';ctx.lineWidth=3.4;ctx.stroke();if(!CO){ctx.strokeStyle='#e4d6ff';ctx.lineWidth=1;ctx.stroke();}}
  else{const nx=-uy,ny=ux,w=Math.sin(T*30)*l*.14,c1=[hd[0]+(t[0]-hd[0])*.35+nx*(l*.22+w),hd[1]+(t[1]-hd[1])*.35+ny*(l*.22+w)],c2=[hd[0]+(t[0]-hd[0])*.7-nx*(l*.16-w),hd[1]+(t[1]-hd[1])*.7-ny*(l*.16-w)];
   ctx.strokeStyle=CO||'#7458c0';ctx.lineWidth=6.5;ctx.beginPath();ctx.moveTo(hd[0],hd[1]);ctx.bezierCurveTo(c1[0],c1[1],c2[0],c2[1],t[0],t[1]);ctx.stroke();ctx.strokeStyle=CO||'#a88ae6';ctx.lineWidth=4.4;ctx.stroke();if(!CO){ctx.strokeStyle='#f4a6b8';ctx.lineWidth=1.2;ctx.stroke();el(t[0],t[1],1.6,1.6,'#e8bb55');}}
  el(h[0],h[1],3.2,3.2,pal.glove);return;}
 if(kind==='hammer'){const nx=-uy,ny=ux,pm=[h[0]-ux*5,h[1]-uy*5],k=[t[0]-ux*2,t[1]-uy*2];ln(pm,k,3.4,'#4a3424');ln(pm,k,2,'#8a5a34');el(pm[0],pm[1],2,2,pal.steelD);
  const A=[k[0]+nx*6,k[1]+ny*6],Bq=[k[0]-nx*6,k[1]-ny*6];ln(A,Bq,8.5,'#3b3e62');ln(A,Bq,6.4,'#93a0c4');if(!CO){ln([A[0]+ux*1.5,A[1]+uy*1.5],[Bq[0]+ux*1.5,Bq[1]+uy*1.5],1.4,'#e6ecf7');ln([k[0]+nx*1.5,k[1]+ny*1.5],[k[0]-nx*1.5,k[1]-ny*1.5],2.2,'#e8bb55');el(k[0],k[1],1.3,1.3,'#e0475f');}
  el(h[0],h[1],3.6,3.6,pal.glove);return;}
 if(kind==='claw'){el(h[0],h[1],3.6,3.3,pal.glove);el(h[0]-ux*1.5,h[1]-uy*1.5,2.6,2.2,'#e8bb55');const nx=-uy,ny=ux;for(const q of[-1,0,1]){const a=[h[0]+ux*2+nx*q*1.6,h[1]+uy*2+ny*q*1.6],b=[h[0]+ux*8.5+nx*q*2.6,h[1]+uy*8.5+ny*q*2.6];ln(a,b,1.6,'#5d6590');if(!CO)ln(a,b,.7,'#e6ecf7');}return;}
 if(kind==='whip'){const hd=[h[0]+ux*4.5,h[1]+uy*4.5];ln(h,hd,3,pal.leatherD);
  if(!glow){ctx.strokeStyle=CO||pal.leather;ctx.lineWidth=1.8;for(const r of[3,4.2]){ctx.beginPath();ctx.ellipse(h[0]+1.5,h[1]+4,r,r*.65,0,0,TAU);ctx.stroke();}}
  else{const nx=-uy,ny=ux,w=Math.sin(T*40)*l*.12,c=[(hd[0]+t[0])/2+nx*(l*.18+w),(hd[1]+t[1])/2+ny*(l*.18+w)+l*.08];ctx.strokeStyle=CO||pal.leatherD;ctx.lineWidth=2.6;ctx.beginPath();ctx.moveTo(hd[0],hd[1]);ctx.quadraticCurveTo(c[0],c[1],t[0],t[1]);ctx.stroke();ctx.strokeStyle=CO||pal.leather;ctx.lineWidth=1.2;ctx.stroke();el(t[0],t[1],1.6,1.6,pal.steelL);}
  el(h[0],h[1],3.2,3.2,pal.glove);return;}
 if(kind==='gsword'){const nx=-uy,ny=ux,g=[h[0]+ux*4,h[1]+uy*4],pm=[h[0]-ux*5,h[1]-uy*5];ln(pm,g,3.2,pal.grip);el(pm[0],pm[1],2.2,2.2,pal.steelD);
  ln(g,t,8.4,pal.bladeE);ln(g,t,5.8,pal.blade);if(!CO)ln([g[0]+ux*2,g[1]+uy*2],[t[0]-ux*4,t[1]-uy*4],1.4,pal.bladeH);
  ln([g[0]-nx*7,g[1]-ny*7],[g[0]+nx*7,g[1]+ny*7],3.6,pal.steelD);if(!CO)el(g[0],g[1],1.6,1.6,pal.buckle);el(h[0],h[1],3.6,3.6,pal.glove);return;}
 if(kind==='xbow'){const nx=-uy,ny=ux,b=[h[0]-ux*5,h[1]-uy*5],lm=[t[0]-ux*3,t[1]-uy*3];ln(b,t,4.2,pal.woodD);ln(b,t,2.4,pal.wood);
  const L1=[lm[0]+nx*8-ux*3,lm[1]+ny*8-uy*3],L2=[lm[0]-nx*8-ux*3,lm[1]-ny*8-uy*3];ln(L1,lm,2.6,pal.metalD);ln(lm,L2,2.6,pal.metalD);if(!CO){const s0=[h[0]+ux*3,h[1]+uy*3];ln(L1,s0,.8,'#e6ecf7');ln(L2,s0,.8,'#e6ecf7');}
  el(h[0],h[1],3.2,3.2,pal.glove);return;}
 if(kind==='gun'){const b=[h[0]-ux*7,h[1]-uy*7],m=[h[0]+ux*3,h[1]+uy*3];ln(b,m,4.6,pal.woodD);ln(b,m,3,pal.wood);ln(m,t,3,'#2f3050');ln(m,t,1.6,pal.metal);
  if(!CO){el(m[0],m[1],1.6,1.6,pal.buckle);el(t[0],t[1],1.4,1.4,'#14121f');}el(h[0],h[1],3.2,3.2,pal.glove);return;}
 if(kind==='spear'){const b=[h[0]-ux*l*.32,h[1]-uy*l*.32],k=[t[0]-ux*9,t[1]-uy*9];ln(b,k,3.8,pal.woodD);ln(b,k,2.1,pal.wood);
  ln(k,[t[0]+ux*2,t[1]+uy*2],4.8,pal.metalD);ln(k,[t[0]+ux,t[1]+uy],2.4,pal.metal);el(k[0],k[1],2.2,2.2,pal.rope);el(h[0],h[1],3.4,3.4,pal.glove);return;}
 if(kind==='pclub'){ln(h,t,6.4,pal.woodD);ln(h,t,4,pal.wood);el(t[0],t[1],5.2,5.2,pal.woodD);el(t[0],t[1],4,4,pal.wood);el(t[0]-1.3,t[1]-1.3,1.5,1.5,pal.woodL);el(h[0],h[1],3.4,3.4,pal.glove);return;}
 // 철검: 가죽 손잡이·쇠 폼멜 → 쇠 코등이 → 강철 날(어두운 테두리 + 가운데 광택 줄)
 const nx=-uy,ny=ux,g=[h[0]+ux*3.4,h[1]+uy*3.4],pm=[h[0]-ux*2.8,h[1]-uy*2.8];
 ln(pm,g,2.8,pal.grip);el(pm[0],pm[1],1.8,1.8,pal.steelD);
 ln(g,t,5.4,pal.bladeE);ln(g,t,3.2,pal.blade);if(!CO)ln([g[0]+ux*2,g[1]+uy*2],[t[0]-ux*3,t[1]-uy*3],1.1,pal.bladeH);
 ln([g[0]-nx*5,g[1]-ny*5],[g[0]+nx*5,g[1]+ny*5],3,pal.steelD);if(!CO)el(g[0],g[1],1.3,1.3,pal.steelL);
 el(h[0],h[1],3.4,3.4,pal.glove);
}
// ================= 캐릭터 의상(17차): 캐릭터마다 다른 차려입은 옷 =================
// 몸은 CHR(옛 마름모) 좌표계. K = drawKnight가 넘기는 자세·좌표 묶음. 망토·코트 자락·리본은 이동 속도(p.vx,vy)에 따라 뒤로 날림
function poly(pts,f){ctx.fillStyle=CO||f;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();ctx.fill();}
function polyS(pts,w,s){ctx.strokeStyle=CO||s;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.stroke();}
const L2=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
// 망토: 어깨 → 목 → 뒤로 늘어진 아랫단(물결). 앞을 보면 안감, 뒤를 보면 겉감
function oCape(K,c){
 const{p,o,pal,px,py,tx,ty,spd,P3,SH,bx,by,fsy,z}=K;const R=SH(1),L=SH(-1),nk=[bx,by-7.2*o.sqy];
 const n=6,back=(c.back||.13)+spd*.34,lift=spd*(c.lift||9),cx=p.x+tx*back,cy=p.y+ty*back,pts=[];
 for(let i=0;i<=n;i++){const u=1-2*i/n,s=u*(c.w||.22),wv=Math.sin(T*6.2+i*1.5+(c.ph||0))*(.5+spd*1.8)*(c.wv||1),rg=c.rag?(i%2?c.rag:-c.rag*.4):0;
  pts.push(P3(cx+px*s,cy+py*s,z+(c.bot||3)+lift*(.55+.45*Math.abs(u))+wv+rg-o.bob*.5));}
 const top=[[R[0]+(R[0]-bx)*.12,R[1]-1.6],nk,[L[0]+(L[0]-bx)*.12,L[1]-1.6]],all=top.concat(pts.slice().reverse());
 const out=c.c||pal.cape,outD=c.cD||pal.capeD;
 if(fsy>.25){poly(all,out);const ins=all.map((q,i)=>i<3?[lerp(q[0],bx,.25),q[1]+1.2]:[lerp(q[0],bx,.16),q[1]-1.4]);poly(ins,c.lin||pal.lin);}
 else{poly(all,grad(bx,by-8,bx,by+16,out,outD));if(!CO&&!c.noFold)for(const u of[.34,.67]){const a=L2(top[0],top[2],u),b=pts[Math.round(u*n)];ln([a[0],a[1]+2],[lerp(a[0],b[0],.9),lerp(a[1],b[1],.9)],1,outD);}}
 if(c.trim!==0)polyS(pts,c.tw||1.8,c.trim||pal.trim);
}
// 치마·코트 자락: 허리 고리 → 아랫단 고리(원뿔). part 'pre'=먼 쪽 반(다리보다 먼저), 'post'=가까운 쪽 반. open=앞 트임 반각, gap=뒤 트임 반각
function oSkirt(K,c,part){
 const{p,o,dx,dy,px,py,tx,ty,spd,P3,z}=K,N=18,top=z+(c.top||11)*o.sqy-o.bob,wv=c.wv==null?1:c.wv,op=c.open||0,gp=c.gap||0;
 const dirOf=a=>{const ca=Math.cos(a),sa=Math.sin(a);return[dx*ca+px*sa,dy*ca+py*sa,ca];};
 const ok=a=>{const aa=Math.abs(angD(0,a));return aa>=op&&PI_-aa>=gp;};
 const near=a=>{const d=dirOf(a);return d[0]+d[1]>=0;};
 const runs=[];let cur=null;
 for(let i=0;i<N;i++){const a0=-PI_+i/N*TAU,a1=-PI_+(i+1)/N*TAU,am=(a0+a1)/2;const use=ok(am)&&(near(am)===(part==='post'));
  if(use){if(!cur){cur=[a0];runs.push(cur);}cur.push(a1);}else cur=null;}
 if(runs.length>1&&runs[0][0]===-PI_&&runs[runs.length-1][runs[runs.length-1].length-1]>=PI_-1e-6){const last=runs.pop();runs[0]=last.concat(runs[0].slice(1).map(a=>a+TAU));}
 for(const run of runs){const W=[],Hm=[];
  for(let j=0;j<run.length;j++){const a=run[j],d=dirOf(a),bk=Math.max(0,-d[2]),tr=spd*(c.fl||.22)*bk,w=Math.sin(T*7.5+a*3)*spd*1.4*wv+(c.rag?(j%2?c.rag:-c.rag*.5):0);
   W.push(P3(p.x+d[0]*c.r0,p.y+d[1]*c.r0,top));Hm.push(P3(p.x+d[0]*c.r1+tx*tr,p.y+d[1]*c.r1+ty*tr,z+c.bot-o.bob*.4+spd*6*bk*(c.lift==null?.6:c.lift)+w));}
  const pts=W.concat(Hm.slice().reverse());poly(pts,grad(0,W[0][1],0,Hm[0][1]+2,c.col,c.colD));
  if(!CO&&c.fold)for(let i=1;i<run.length-1;i+=2)ln(L2(W[i],Hm[i],.15),L2(W[i],Hm[i],.95),.9,c.colD);
  if(!CO&&c.stud)for(let i=0;i<run.length;i+=2)el(...L2(W[i],Hm[i],.55),.9,.9,c.stud);
  if(c.trim)polyS(Hm,c.tw||1.6,c.trim);}
}
// 리본·머리 꼬리·띠: 기준점에서 뒤로 늘어지며 펄럭임
function oRibbon(K,a,c){
 const{p,tx,ty,spd,P3}=K,n=c.n||5,sg=c.sg||.05,pts=[a.s];let wx=a.x,wy=a.y,wz=a.z;
 for(let i=1;i<=n;i++){const fl=Math.sin(T*(c.f||9)-i*.9+(c.ph||0))*(.35+spd*.9)*(c.amp||1),dr=lerp(c.drop||2.2,(c.drop||2.2)*.35,Math.min(1,spd));
  wx+=tx*sg*(.35+spd*.9);wy+=ty*sg*(.35+spd*.9);wz-=dr-fl*.6;
  pts.push(P3(wx+K.px*fl*.025,wy+K.py*fl*.025,Math.max(p.z+1,wz)));}
 for(let i=0;i<n;i++){const w=lerp(c.w0||3,c.w1||1.4,i/n);ln(pts[i],pts[i+1],w,i===n-1&&c.tip?c.tip:c.col);if(!CO&&c.colL&&w>2.2)ln(pts[i],pts[i+1],w*.35,c.colL);}
 return pts;
}
// 머리 기준 3D 점(앞 f·옆 s는 월드 단위, 위 u는 화면 단위) · 머리 중심보다 뒤(화면 안쪽)인지
function hP(K,f,s,u){const{dx,dy,px,py,hx,hy}=K,X=dx*f+px*s,Y=dy*f+py*s;return[hx+(X-Y)*32,hy+(X+Y)*16-u];}
function hW(K,f,s,u){const{dx,dy,px,py,p,z,o}=K;return{s:hP(K,f,s,u),x:p.x+dx*f+px*s,y:p.y+dy*f+py*s,z:z+31*o.sqy+u-o.bob*1.2};}
function hDep(K,f,s){const{dx,dy,px,py}=K;return(dx*f+px*s)+(dy*f+py*s);}
// 견갑
function oPad(sh,s,pd,K){const rx=pd.rx,ry=pd.ry,x=sh[0]+s*K.sxp[0]*.6,y=sh[1]-1.2;
 el(x,y,rx,ry,pd.cD);el(x-.3,y-.5,rx-.8,ry-.7,pd.c);if(!CO&&pd.cL)el(x-rx*.3,y-ry*.45,rx*.38,ry*.3,pd.cL);
 if(pd.trim){ctx.strokeStyle=CO||pd.trim;ctx.lineWidth=1.1;ctx.beginPath();ctx.ellipse(x,y,rx-.4,ry-.4,0,.15,PI_-.15);ctx.stroke();}
 if(pd.low){el(x+s*K.sxp[0]*.5,y+ry*.9,rx*.8,ry*.55,pd.cD);if(pd.trim&&!CO)ln([x-rx*.6,y+ry*1.3],[x+rx*.6,y+ry*1.3],.9,pd.trim);}
 if(pd.spike)poly([[x-1.6,y-ry+.6],[x+1.6,y-ry+.6],[x,y-ry-3.2]],pd.cL||pd.c);
 if(pd.fringe&&!CO)for(let i=-2;i<=2;i++)ln([x+i*rx*.32,y+ry*.6],[x+i*rx*.34,y+ry*.6+2.4],.9,pd.fringe);}
// 다리: 허벅지 → 무릎 → 정강이 → 신발
function oLeg(K,l,L){const{fsx}=K,an=[l.f[0],l.f[1]-3],kn=[lerp(l.hp[0],an[0],.42),lerp(l.hp[1],an[1],.42)];
 ln(l.hp,kn,L.tw||5,L.th);
 if(L.wide){ln(kn,[an[0],an[1]-1.2],L.wide,L.th);if(!CO)ln([kn[0]+.6,kn[1]],[an[0]+.6,an[1]-1.4],1,L.thD||L.th);}
 else{ln(kn,an,L.sw||5.4,L.shD);ln([kn[0]-.5,kn[1]],[an[0]-.5,an[1]],2.6,L.sh);}
 if(L.knee)el(kn[0],kn[1]-.3,2.9,2.3,L.knee);
 if(L.cuff)el(lerp(kn[0],an[0],.3),lerp(kn[1],an[1],.3),3.4,1.9,L.cuff);
 if(L.wrap){ln([an[0],an[1]-2.6],[an[0],an[1]+.2],4.2,L.wrap);if(!CO)ln([an[0]-1.8,an[1]-1.4],[an[0]+1.8,an[1]-1],.8,L.wrapD||L.wrap);}
 el(l.f[0]+fsx*1.6,l.f[1]-2,4.4,2.9,grad(l.f[0]-3,l.f[1]-5,l.f[0]+3,l.f[1],L.boot,L.bootD));
 if(L.toe&&!CO)el(l.f[0]+fsx*3.6,l.f[1]-2.2,1.2,1,L.toe);
 ln([l.f[0]-2.4,l.f[1]-3.6],[l.f[0]+2.4,l.f[1]-3.6],1.4,L.bootD);}
// 팔: 소매 → 팔 보호대 → 손(장갑) + 견갑
function oArm(K,s,h,off,A){const sh=K.SH(s),w0=L2(sh,h,.7);
 ln(sh,w0,A.uw||4.4,A.up);if(A.upL&&!CO)ln([sh[0]-.6,sh[1]],[w0[0]-.6,w0[1]],1.2,A.upL);
 if(A.fore){ln(w0,h,A.fw||3.8,A.foreD);ln(w0,h,(A.fw||3.8)-1.8,A.fore);}else ln(w0,h,A.fw||3.4,A.up);
 if(A.cuff)el(w0[0],w0[1],A.cr||2.8,(A.cr||2.8)*.8,A.cuff);
 if(A.ring&&!CO)ln(L2(w0,h,.5),L2(w0,h,.66),(A.fw||3.4)+.3,A.ring);
 const pd=(s<0&&A.padL)||A.pad;if(pd)oPad(sh,s,pd,K);
 if(off)el(h[0],h[1],2.9,2.9,A.hand||K.pal.glove);}
function oBody(K,col,colL,colD){const{bx,by,tw,th}=K;el(bx,by,tw,th,grad(bx-6,by-8,bx+6,by+9,colL,colD));}
function oBelt(K,c,buckle,gem,w){const{bx,by,tw,o,fsy,fsx}=K;ctx.strokeStyle=CO||c;ctx.lineWidth=w||1.9;ctx.beginPath();ctx.ellipse(bx,by+3.2*o.sqy,tw*.95,2.6,0,.1,PI_-.1);ctx.stroke();
 if(fsy>-.3&&buckle){const x=bx+fsx*tw*.5,y=by+3.2*o.sqy+2.3;el(x,y,1.9,1.6,buckle);if(gem&&!CO)el(x,y,.9,.8,gem);}}
function oQuiver(K){const{W3,pal}=K,a=W3(-.15,.05,8.5),b=W3(-.18,-.07,27);ln(a,b,5,'#4a3424');ln(a,b,3.4,'#7a5636');if(!CO){ln(L2(a,b,.2),L2(a,b,.26),5.2,pal.trim);ln(L2(a,b,.8),L2(a,b,.86),5.2,pal.trim);}
 for(const k of[-1.6,0,1.6]){const t=[b[0]+k,b[1]-3.2];ln([b[0]+k*.6,b[1]],t,1,'#dcbc8c');el(t[0],t[1],1.3,1.6,k?'#fbf5ea':'#e0475f');}}
// 머리 장식 모음: [머리 뒤에 그릴 것, 머리 앞에 그릴 것]
const HQ=(pre,post)=>[()=>pre.forEach(f=>f()),sh=>post.forEach(f=>{if(!(sh&&f.ns))f();})],HAIRF=f=>(f.ns=1,f); // HAIRF: 머리카락(포니테일·경단 등)은 장식 그늘 안 줌
const AKS=1.1,ACC_SH='#14121f'; // 21차: 장식 배율(머리 가운데 기준)·장식 아래 그늘색
const OUTF={
 // 검사: 왕국 기사 — 진홍 망토(남색 안감·금 테), 금 테 두른 흉갑·십자 문장, 큰 견갑, 투구 깃 장식, 앞 휘장. 여: 진홍 주름 치마
 sword:{pal:{cape:'#9a2a3c',capeD:'#5c1a2a',lin:'#2a3a7a',trim:'#ffc85a',gem:'#5f86e0',acc:'#e0475f',accD:'#9a2a3c',accL:'#ff7a8a'},
  leg:pal=>({th:pal.clothD,sh:pal.steel,shD:pal.steelD,knee:pal.trim,boot:pal.steelL,bootD:pal.steelD,toe:pal.trim}),
  arm:pal=>({up:pal.cloth,fore:pal.steel,foreD:pal.steelD,cuff:pal.trim,cr:2.2,pad:{rx:4,ry:3,c:pal.steel,cD:pal.steelD,cL:pal.steelH,trim:pal.trim,low:1}}),
  back(K){oCape(K,{bot:2.5,w:.23});},
  skirt(K,part){if(K.fem)oSkirt(K,{top:11,bot:5,r0:.15,r1:.26,col:K.pal.cloth,colD:K.pal.clothD,trim:K.pal.trim,fold:1},part);},
  torso(K){const{bx,by,tw,th,o,pal,fsy,fsx}=K;oBody(K,pal.cloth,pal.clothL,pal.clothD);
   el(bx,by-2.6*o.sqy,tw*.92,th*.62,grad(bx-6,by-9,bx+5,by+2,pal.steelL,pal.steelD));
   if(!CO){ctx.strokeStyle=pal.trim;ctx.lineWidth=1.1;ctx.beginPath();ctx.ellipse(bx,by-2.6*o.sqy,tw*.9,th*.6,0,.25,PI_-.25);ctx.stroke();el(bx-2.4,by-5*o.sqy,1.8,1.2,pal.steelH);
    if(fsy>-.3){const x=bx+fsx*tw*.45,y=by-3.4*o.sqy;ln([x,y-2.4],[x,y+2.2],1.2,pal.trim);ln([x-1.6,y-.8],[x+1.6,y-.8],1.2,pal.trim);}}
   oBelt(K,pal.leatherD,pal.trim,pal.gem);},
  low(K){const{fsy,fsx,bx,by,tw,o,pal,fem}=K;if(fem||fsy<=-.4)return;const x=bx+fsx*tw*.42,y0=by+4*o.sqy;poly([[x-2.6,y0],[x+2.6,y0],[x+2.2,y0+8.5],[x-2.2,y0+8.5]],pal.cloth);if(!CO){polyS([[x-2.2,y0+8.5],[x+2.2,y0+8.5]],1.2,pal.trim);ln([x,y0+2],[x,y0+5.5],1,pal.trim);}},
  head(K){const pl=K.pal,top=13.5,a=hP(K,.02,0,top);
   const pts=[a,hP(K,-.04,0,top+3.2),hP(K,-.11,0,top+3.6),hP(K,-.18,0,top+1.4),hP(K,-.22,0,top-3),hP(K,-.23,0,top-7.5)];
   const fn=()=>{for(let i=0;i<pts.length-1;i++)ln(pts[i],pts[i+1],i<3?4.4:3.2-i*.3,pl.acc);if(!CO){ln(pts[0],pts[2],1.5,pl.accL);el(a[0],a[1]+1.2,1.6,1.3,pl.trim);}};
   return hDep(K,-.12,0)<0?HQ([fn],[]):HQ([],[fn]);}},
 // 창술사: 바람의 창기사 — 앞이 트인 긴 청색 코트(은 테), 높은 깃, 하늘색 긴 목도리, 왼쪽 큰 은 견갑, 날개 장식 머리띠. 여: 은발 높은 포니테일
 spear:{pal:{trim:'#e6ecf7',gem:'#8fe3ff',acc:'#8fe3ff',accD:'#4fb3d9',accL:'#c8f4ff',lin:'#c8f4ff'},
  leg:pal=>({th:'#1d4a6e',sh:pal.steel,shD:pal.steelD,knee:pal.steelL,boot:'#2f3050',bootD:'#14121f',toe:pal.steelL}),
  arm:pal=>({up:pal.cloth,upL:pal.clothL,fore:pal.steel,foreD:pal.steelD,cuff:pal.trim,cr:2.1,hand:'#2f3050',pad:{rx:2.6,ry:2,c:pal.steel,cD:pal.steelD},padL:{rx:4.6,ry:3.4,c:pal.steelL,cD:pal.steelD,cL:pal.steelH,trim:pal.accD,low:1}}),
  skirt(K,part){oSkirt(K,{top:11,bot:2.2,r0:.15,r1:.26,col:K.pal.cloth,colD:K.pal.clothD,trim:K.pal.trim,tw:1.3,open:.62,gap:.14,fl:.14,fold:1},part);},
  neckB(K){const{bx,by,o,pal}=K;el(bx,by-9.5*o.sqy,6.4,3.4,pal.accD);el(bx,by-10*o.sqy,5.4,2.6,pal.acc);},
  torso(K){const{bx,by,tw,th,o,pal,fsy,fsx}=K;oBody(K,pal.cloth,pal.clothL,pal.clothD);
   if(fsy>-.3){const x=bx+fsx*tw*.42,y=by-3*o.sqy;poly([[x-4.6,y-4],[x+4.6,y-4],[x+3.6,y+2.6],[x,y+4.2],[x-3.6,y+2.6]],grad(x-4,y-4,x+4,y+4,pal.steelL,pal.steelD));if(!CO){el(x,y-.4,1.5,1.4,pal.gem);el(x-.4,y-.9,.6,.5,'#ffffff');ln([x-4.6,y-4],[x+4.6,y-4],1,pal.trim);}}
   oBelt(K,pal.steelD,pal.steelL,pal.gem,1.6);},
  over(K){const{bx,by,o,pal,W3,p,dx,dy,px,py,z}=K;
   oRibbon(K,{s:W3(-.06,.07,24),x:p.x-dx*.06+px*.07,y:p.y-dy*.06+py*.07,z:z+24-o.bob},{n:6,sg:.07,w0:3.4,w1:2,col:pal.acc,colL:pal.accL,drop:2.1,f:8});
   oRibbon(K,{s:W3(-.06,-.05,23.5),x:p.x-dx*.06-px*.05,y:p.y-dy*.06-py*.05,z:z+23.5-o.bob},{n:5,sg:.06,w0:3,w1:1.8,col:pal.accD,drop:2.4,ph:1.3,f:8.6});
   el(bx,by-8.6*o.sqy,5.6,2.4,pal.acc);},
  head(K){const pl=K.pal,pre=[],post=[];
   const band=()=>{const q=[];for(let i=0;i<=8;i++){const a=-PI_*.55+i/8*PI_*1.1;q.push(hP(K,Math.cos(a)*.2,Math.sin(a)*.21,6.5));}polyS(q,1.6,pl.steelL);};
   for(const sd of[-1,1]){const b=hP(K,-.01,sd*.21,7),m=hP(K,-.05,sd*.3,8.4),t=hP(K,-.12,sd*.35,10.2);(hDep(K,-.05,sd*.22)<0?pre:post).push(()=>{ln(b,m,2.8,pl.accD);ln(m,t,1.7,pl.accD);if(!CO){ln(b,m,1,pl.accL);el(b[0],b[1],1.4,1.4,pl.steelL);}});}
   if(K.fem)(hDep(K,-.14,0)<0?pre:post).unshift(HAIRF(()=>oRibbon(K,hW(K,-.16,0,10),{n:5,sg:.045,w0:4.4,w1:2.2,col:pl.hair,colL:pl.hairL,drop:3.4,f:6,amp:.7,tip:pl.hairD})));
   post.push(band);return HQ(pre,post);}},
 // 석궁수: 숲의 순찰자 — 잎 모양 단의 녹색 어깨 망토 + 등 두건, 가죽 조끼·교차 끈, 등 화살통, 깃털 모자. 여: 잎 머리띠 + 땋은 머리
 xbow:{pal:{trim:'#ffc85a',acc:'#e0475f',accL:'#fbf5ea',lin:'#1d5030',cape:'#2f8a46',capeD:'#1d5030'},
  leg:pal=>({th:'#4a3424',sh:'#7a5636',shD:'#4a3424',cuff:'#b08a5a',boot:'#7a5636',bootD:'#4a3424'}),
  arm:pal=>({up:'#f2e7d6',upL:'#fbf5ea',fore:'#b08a5a',foreD:'#7a5636',ring:pal.trim,hand:'#7a5636'}),
  back(K){if(K.fsy>-.2)oQuiver(K);},
  skirt(K,part){oSkirt(K,{top:11,bot:6.2,r0:.15,r1:.22,col:'#7a5636',colD:'#4a3424',rag:1.1},part);},
  torso(K){const{bx,by,tw,th,o,pal,fsy,fsx}=K;oBody(K,'#f2e7d6','#fbf5ea','#cbc2d6');
   el(bx,by+1*o.sqy,tw*.94,th*.72,grad(bx-5,by-4,bx+5,by+6,'#b08a5a','#7a5636'));
   if(fsy>-.3&&!CO){const x=bx+fsx*tw*.4;ln([x-4.4,by-6*o.sqy],[x+3.6,by+2],1.3,'#4a3424');ln([x+4.4,by-6*o.sqy],[x-3.6,by+2],1.3,'#4a3424');el(x,by-2*o.sqy,1.3,1.2,pal.trim);}
   oBelt(K,'#4a3424',pal.trim,0,1.8);if(!CO)el(bx-fsx*tw*.55,by+5*o.sqy,2.2,1.8,'#7a5636');
   if(fsy<=-.2)oQuiver(K);},
  over(K){const{pal}=K,cp={top:25,bot:16.2,r0:.08,r1:.25,col:pal.cape,colD:pal.capeD,rag:1.4,wv:.4,fl:.05,lift:.25,open:.75};oSkirt(K,cp,'pre');oSkirt(K,cp,'post');
   if(K.fsy<.3){const h=K.W3(-.15,0,23);el(h[0],h[1],5.2,3.6,pal.capeD);el(h[0],h[1]-.8,4.2,2.6,pal.cape);}},
  head(K){const pl=K.pal,pre=[],post=[];
   if(!K.fem){const ring=[];for(let i=0;i<10;i++){const a=i/10*TAU;ring.push(hP(K,Math.cos(a)*.23-.02,Math.sin(a)*.24,7.4+Math.cos(a)*1.2));}
    const tipB=hP(K,-.34,0,9),tipT=hP(K,-.06,0,16.5);
    post.push(()=>{poly(ring,pl.clothD);poly([hP(K,.2,0,8.4),hP(K,0,.22,9),tipT,hP(K,0,-.22,9)],pl.cloth);poly([hP(K,-.1,.18,9),tipB,hP(K,-.1,-.18,9),tipT],pl.clothD);
     const f0=hP(K,-.04,.21,10),f1=hP(K,-.12,.3,11.5),f2=hP(K,-.24,.35,12);ln(f0,f1,2.4,pl.accL);ln(f1,f2,1.8,pl.accL);if(!CO)ln(f0,f1,1,pl.acc);});}
   else{const q=[];for(let i=0;i<=8;i++){const a=-PI_*.6+i/8*PI_*1.2;q.push(hP(K,Math.cos(a)*.2,Math.sin(a)*.215,7));}
    post.push(()=>{polyS(q,1.5,pl.clothL);for(const i of[1,4,7])el(q[i][0],q[i][1]-.6,1.5,1.1,pl.cloth);});
    (hDep(K,-.17,.07)<0?pre:post).push(HAIRF(()=>{const pts=oRibbon(K,hW(K,-.17,.07,0),{n:4,sg:.02,w0:3.4,w1:2.4,col:pl.hair,drop:2.4,amp:.3,f:4});
     if(!CO)for(let i=1;i<pts.length;i++)el(pts[i][0],pts[i][1],1.6,1,pl.hairD);const e=pts[pts.length-1];el(e[0],e[1],1.6,1.4,pl.clothL);}));
    const f0=hP(K,-.02,.21,8),f1=hP(K,-.1,.3,9.5);post.push(()=>{ln(f0,f1,2,pl.accL);if(!CO)el(f0[0],f0[1],1,1,pl.acc);});}
   return HQ(pre,post);}},
 // 총잡이: 제독 총사 — 금 테 긴 남색 코트(앞 트임, 뒤로 날림), 흰 주름 목장식, 붉은 허리띠, 금 견장, 깃털 챙모자. 여: 삼각 모자
 gun:{pal:{trim:'#ffc85a',trimD:'#a8642a',acc:'#e0475f',accD:'#9a2a3c',accL:'#fbf5ea',feather:'#fbf5ea',featherD:'#cbc2d6'},
  leg:pal=>({th:'#f2e7d6',sh:'#2c2436',shD:'#14121f',cuff:'#7a5636',boot:'#2c2436',bootD:'#14121f',toe:'#5e5a72'}),
  arm:pal=>({up:pal.cloth,upL:pal.clothL,cuff:pal.trim,cr:2.9,fw:3.6,hand:'#fbf5ea',pad:{rx:3.4,ry:2.2,c:pal.trim,cD:pal.trimD,fringe:pal.trimD}}),
  skirt(K,part){oSkirt(K,{top:11,bot:1.8,r0:.15,r1:.27,col:K.pal.cloth,colD:K.pal.clothD,trim:K.pal.trim,tw:1.2,open:.5,gap:.14,fl:.15,fold:1},part);},
  torso(K){const{bx,by,tw,th,o,pal,fsy,fsx}=K;oBody(K,pal.cloth,pal.clothL,pal.clothD);
   if(fsy>-.3){const x=bx+fsx*tw*.4;poly([[x-3,by-7*o.sqy],[x+3,by-7*o.sqy],[x+2,by+3],[x-2,by+3]],'#f2e7d6');
    if(!CO){ln([x-3.2,by-7*o.sqy],[x-2.2,by+3],1.1,pal.trim);ln([x+3.2,by-7*o.sqy],[x+2.2,by+3],1.1,pal.trim);for(const yy of[-4,-1.5,1])for(const sd of[-1,1])el(x+sd*4.4,by+yy*o.sqy,.8,.8,pal.trim);}
    el(x,by-7.4*o.sqy,3.4,2.4,'#fbf5ea');if(!CO)el(x,by-6*o.sqy,1,1,pal.acc);}
   ctx.strokeStyle=CO||pal.acc;ctx.lineWidth=2.6;ctx.beginPath();ctx.ellipse(bx,by+3.4*o.sqy,tw*.96,2.6,0,.1,PI_-.1);ctx.stroke();},
  low(K){const{pal,W3,p,dx,dy,px,py,z,o}=K;oRibbon(K,{s:W3(.02,-.16,10),x:p.x+dx*.02-px*.16,y:p.y+dy*.02-py*.16,z:z+10-o.bob},{n:3,sg:.03,w0:2.6,w1:2,col:pal.acc,drop:1.8,amp:.5,f:7,tip:pal.accD});},
  head(K){const pl=K.pal,post=[];
   if(!K.fem){const br=[];for(let i=0;i<14;i++){const a=i/14*TAU;br.push(hP(K,Math.cos(a)*.3,Math.sin(a)*.29,8.2+Math.cos(a)*1.2));}
    const cr=[hP(K,.13,-.15,9),hP(K,.13,.15,9),hP(K,.08,.13,16),hP(K,-.06,0,17.5),hP(K,.08,-.13,16)];
    post.push(()=>{poly(br,pl.clothD);if(!CO)polyS(br.concat([br[0]]),1,pl.trimD);poly(cr,pl.cloth);ln(hP(K,.13,-.16,10),hP(K,.13,.16,10),1.6,pl.trim);
     const a=hP(K,.02,.16,12.5),b=hP(K,-.14,.28,15.5),c=hP(K,-.32,.3,12.5),d=hP(K,-.42,.26,7.5);ln(a,b,3.6,pl.feather);ln(b,c,3,pl.feather);ln(c,d,2.2,pl.featherD);if(!CO)ln(a,b,1.2,pl.acc);});}
   else{const tri=[0,1,2].map(i=>{const a=i/3*TAU;return hP(K,Math.cos(a)*.34,Math.sin(a)*.32,9.4+(i?0:-.6));}),mid=[0,1,2].map(i=>{const a=(i+.5)/3*TAU;return hP(K,Math.cos(a)*.17,Math.sin(a)*.16,12.5);});
    post.push(()=>{const rim=[tri[0],mid[0],tri[1],mid[1],tri[2],mid[2]];poly(rim,pl.clothD);poly(mid.concat([hP(K,0,0,15.5)]),pl.cloth);if(!CO)polyS(rim.concat([tri[0]]),1.1,pl.trim);
     const a=hP(K,-.02,.14,13),b=hP(K,-.16,.22,15.5),c=hP(K,-.3,.2,12);ln(a,b,3,pl.feather);ln(b,c,2.2,pl.featherD);});}
   return HQ([],post);}},
 // 채찍술사: 장미 결투가 — 보라 연미복(뒤 꼬리 둘), 검은 깃·흰 주름 목장식·분홍 보석, 금 견장, 검은 허리 코르셋, 장미 단 실크해트. 여: 프릴 치마·장미·옆 포니테일
 whip:{pal:{trim:'#ffc85a',trimD:'#a8642a',acc:'#f4a6b8',accD:'#c4475f',accL:'#ffc0c6',lin:'#2c2436'},
  leg:pal=>({th:'#2c2436',sh:'#2c2436',shD:'#14121f',knee:'#4e4560',boot:'#2c2436',bootD:'#14121f',toe:pal.trim}),
  arm:pal=>({up:pal.cloth,upL:pal.clothL,cuff:'#fbf5ea',cr:2.6,fw:3.4,hand:'#2c2436',pad:{rx:3.2,ry:2.1,c:pal.trim,cD:pal.trimD,fringe:pal.trimD}}),
  skirt(K,part){const pl=K.pal;if(K.fem)oSkirt(K,{top:11,bot:7,r0:.15,r1:.26,col:pl.clothL,colD:pl.cloth,trim:'#fbf5ea',tw:1.8,fold:1},part);
   oSkirt(K,{top:11,bot:3.6,r0:.16,r1:.23,col:pl.cloth,colD:pl.clothD,trim:pl.trim,open:1.75,gap:.2,fl:.2},part);},
  torso(K){const{bx,by,tw,th,o,pal,fsy,fsx}=K;oBody(K,pal.cloth,pal.clothL,pal.clothD);
   if(fsy>-.3){const x=bx+fsx*tw*.42;poly([[x-4.4,by-7*o.sqy],[x-.8,by+1],[x-2.6,by+2.6]],'#2c2436');poly([[x+4.4,by-7*o.sqy],[x+.8,by+1],[x+2.6,by+2.6]],'#2c2436');
    el(x,by-6.4*o.sqy,2.6,2.6,'#fbf5ea');el(x,by-4.2*o.sqy,2,1.6,'#fbf5ea');if(!CO){el(x,by-6.8*o.sqy,1.1,1,pal.accD);el(x-.3,by-7.1*o.sqy,.5,.4,pal.accL);}}
   ctx.strokeStyle=CO||'#2c2436';ctx.lineWidth=3.4;ctx.beginPath();ctx.ellipse(bx,by+2.8*o.sqy,tw*.92,2.6,0,.1,PI_-.1);ctx.stroke();if(fsy>-.3)el(bx+fsx*tw*.5,by+5,1.5,1.3,pal.trim);},
  head(K){const pl=K.pal,pre=[],post=[];
   const rose=c=>{el(c[0],c[1],2.6,2.3,pl.accD);el(c[0]-.3,c[1]-.4,1.9,1.6,pl.acc);if(!CO)el(c[0]-.5,c[1]-.7,.8,.7,pl.accL);el(c[0]+2,c[1]+1.4,1.6,.9,'#3d6a34');};
   if(!K.fem){const tl=.035,br=[];for(let i=0;i<12;i++){const a=i/12*TAU;br.push(hP(K,Math.cos(a)*.27,Math.sin(a)*.26+tl,9+Math.cos(a)*.8+Math.sin(a)*1.4));}
    const b0=hP(K,.15,-.13+tl,9.6),b1=hP(K,.15,.15+tl,10.6),t0=hP(K,.13,-.11+tl*3,22),t1=hP(K,.13,.13+tl*3,23);
    post.push(()=>{poly(br,pl.clothD);poly([b0,b1,t1,t0],grad(0,t0[1],0,b0[1],pl.clothL,pl.clothD));const k0=L2(b0,t0,.12),k1=L2(b1,t1,.12),k2=L2(b0,t0,.32),k3=L2(b1,t1,.32);poly([k0,k1,k3,k2],'#2c2436');rose(L2(k1,k3,.5));if(!CO)ln(L2(t0,t1,.1),L2(t0,t1,.9),1,pl.accL);});}
   else{const q=[];for(let i=0;i<=8;i++){const a=-PI_*.55+i/8*PI_*1.1;q.push(hP(K,Math.cos(a)*.12,Math.sin(a)*.215,11.4));}post.push(()=>{polyS(q,1.8,'#2c2436');if(!CO)for(let i=1;i<8;i+=2)el(q[i][0],q[i][1]-.8,.9,.9,'#fbf5ea');rose(hP(K,.02,.22,8));});
    (hDep(K,-.06,-.21)<0?pre:post).push(HAIRF(()=>oRibbon(K,hW(K,-.06,-.21,7),{n:4,sg:.035,w0:4.2,w1:2.2,col:pl.hair,colL:pl.hairL,drop:2.6,f:5,amp:.6,tip:pl.hairD})));}
   return HQ(pre,post);}},
 // 대검사: 북방 전쟁군주 — 흰 털 망토 깃, 해진 짙은 진홍 반망토, 가시 박힌 큰 견갑, 금 원형 버클(붉은 보석), 징 박힌 가죽 갑주 치마, 뿔 투구. 여: 긴 검은 포니테일
 gsword:{pal:{cape:'#6e1f33',capeD:'#2e0f1a',lin:'#4a3424',trim:'#ffc85a',gem:'#e0475f',fur:'#f2e7d6',furD:'#cbc2d6',acc:'#fbf5ea',accD:'#a89b84'},
  leg:pal=>({th:'#4a3424',sh:pal.steel,shD:pal.steelD,knee:pal.steelL,cuff:pal.fur,boot:pal.steelD,bootD:pal.steelK,toe:pal.steelL}),
  arm:pal=>({up:pal.clothD,uw:4.8,fore:pal.steel,foreD:pal.steelD,fw:4.4,cuff:pal.leather,cr:2.4,pad:{rx:5,ry:3.8,c:pal.steel,cD:pal.steelD,cL:pal.steelH,trim:pal.trim,low:1,spike:1}}),
  back(K){oCape(K,{bot:8.5,w:.22,rag:1.6,back:.1,lift:5,wv:.7});},
  skirt(K,part){oSkirt(K,{top:11,bot:4.8,r0:.16,r1:.27,col:K.pal.leather,colD:K.pal.leatherD,fold:1,stud:K.pal.steelL,trim:K.pal.steelD,tw:1.2},part);},
  torso(K){const{bx,by,tw,th,o,pal,fsy,fsx}=K;oBody(K,pal.cloth,pal.clothL,pal.clothD);
   el(bx,by-2.2*o.sqy,tw*.95,th*.66,grad(bx-6,by-9,bx+5,by+3,pal.steelL,pal.steelD));if(!CO){el(bx-2.6,by-5*o.sqy,1.9,1.2,pal.steelH);ln([bx+tw*.7,by-6*o.sqy],[bx-tw*.6,by+2],1.6,pal.leatherD);}
   oBelt(K,pal.leatherD,0,0,3);if(fsy>-.3){const x=bx+fsx*tw*.5,y=by+5.4*o.sqy;el(x,y,2.4,2.1,pal.trim);if(!CO)el(x,y,1.1,1,pal.gem);}},
  over(K){const{p,o,pal,dx,dy,px,py,P3,z}=K,N=11,pts=[];for(let i=0;i<N;i++){const a=i/N*TAU,ca=Math.cos(a),sa=Math.sin(a),wx=dx*ca*.15+px*sa*.25,wy=dy*ca*.15+py*sa*.25;pts.push({d:wx+wy,q:P3(p.x+wx,p.y+wy,z+24.5-o.bob-Math.abs(sa)*1.4)});}
   pts.sort((a,b)=>a.d-b.d);for(const s of pts){el(s.q[0],s.q[1],3.6,3,pal.furD);el(s.q[0]-.4,s.q[1]-.6,2.8,2.2,pal.fur);}},
  head(K){const pl=K.pal,pre=[],post=[];
   for(const sd of[-1,1]){const b=hP(K,.02,sd*.2,8.5),m=hP(K,0,sd*.31,12),t=hP(K,-.04,sd*.33,19);(hDep(K,0,sd*.25)<-.05?pre:post).push(()=>{ln(b,m,3.6,pl.acc);ln(m,t,2.2,pl.acc);if(!CO){ln(b,m,1.2,pl.accD);el(b[0],b[1],1.6,1.6,pl.steelD);}});}
   if(K.fem)(hDep(K,-.17,0)<0?pre:post).unshift(HAIRF(()=>oRibbon(K,hW(K,-.17,0,6),{n:5,sg:.045,w0:4.6,w1:2.2,col:pl.hair,colL:pl.hairL,drop:2.6,f:6,amp:.7,tip:pl.hairD})));
   return HQ(pre,post);}},
 // 격투가: 무투가 — 주황 테 흰 도복 상의(민소매·교차 깃), 넓은 붉은 띠 + 긴 띠 끝, 팔 붕대·금 팔찌, 검은 통바지·발목 붕대, 긴 꼬리 머리띠. 남: 삐죽 머리 / 여: 경단 머리 둘
 knuck:{pal:{trim:'#ffc85a',acc:'#e0475f',accD:'#9a2a3c',accL:'#ff7a8a',wrap:'#fbf5ea',wrapD:'#cbc2d6'},
  leg:pal=>({th:'#2f3050',tw:5.6,wide:6.4,thD:'#1d1b2e',wrap:pal.wrap,wrapD:pal.wrapD,boot:'#2f3050',bootD:'#14121f'}),
  arm:pal=>({up:pal.skin,upL:'#f8dcc0',uw:4,fore:pal.wrap,foreD:pal.wrapD,fw:3.8,ring:pal.trim,hand:pal.glove}),
  torso(K){const{bx,by,tw,th,o,pal,fsy,fsx}=K;oBody(K,pal.steel,pal.steelL,pal.steelD);
   if(fsy>-.3&&!CO){const x=bx+fsx*tw*.4;ln([x-4.6,by-7*o.sqy],[x+1.6,by+1.6],1.8,pal.cloth);ln([x+4.6,by-7*o.sqy],[x-1.2,by+.6],1.8,pal.cloth);if(!K.fem)poly([[x-2.6,by-7.2*o.sqy],[x+2.6,by-7.2*o.sqy],[x+.2,by-2.6*o.sqy]],pal.skin);}
   ctx.strokeStyle=CO||pal.acc;ctx.lineWidth=3.4;ctx.beginPath();ctx.ellipse(bx,by+3.4*o.sqy,tw*.97,2.7,0,.05,PI_-.05);ctx.stroke();
   if(fsy>-.6)el(bx-fsx*tw*.2-K.sxp[0]*tw*.7,by+4.6*o.sqy,2.2,1.8,pal.accD);},
  skirt(K,part){oSkirt(K,{top:11,bot:8.4,r0:.15,r1:.175,col:K.pal.steel,colD:K.pal.steelD,trim:K.pal.cloth,tw:1.3,wv:.5},part);},
  low(K){const{pal,W3,p,dx,dy,px,py,z,o}=K;for(const[sg,ph]of[[-.17,0],[-.13,1.1]])oRibbon(K,{s:W3(-.03,sg,10.5),x:p.x-dx*.03+px*sg,y:p.y-dy*.03+py*sg,z:z+10.5-o.bob},{n:4,sg:.04,w0:2.8,w1:2.2,col:pal.acc,drop:1.9,amp:.8,f:8,ph,tip:pal.accD});},
  head(K){const pl=K.pal,pre=[],post=[];
   const band=()=>{const q=[];for(let i=0;i<=8;i++){const a=-PI_*.58+i/8*PI_*1.16;q.push(hP(K,Math.cos(a)*.205,Math.sin(a)*.22,6.4));}polyS(q,2.2,K.fem?pl.trim:pl.acc);if(!CO)el(q[4][0],q[4][1],1.3,1,K.fem?pl.acc:pl.trim);};
   (hDep(K,-.2,0)<0?pre:post).push(HAIRF(()=>{for(const[sg,ph]of[[.05,0],[-.05,1.6]])oRibbon(K,hW(K,-.2,sg,6.4),{n:5,sg:.06,w0:2.6,w1:1.8,col:K.fem?pl.trim:pl.acc,drop:1.5,f:10,ph,amp:1.1,tip:K.fem?'#e8963a':pl.accD});}));
   if(!K.fem){for(const[f,s,u]of[[.04,-.12,12],[-.06,.02,13.5],[-.14,.12,12],[-.18,-.06,10]]){const b0=hP(K,f+.04,s-.06,u-3),b1=hP(K,f-.04,s+.06,u-3),t=hP(K,f-.08,s,u+3.2);(hDep(K,f,s)<-.08?pre:post).push(HAIRF(()=>{poly([b0,b1,t],pl.hair);if(!CO)ln(L2(b0,t,.2),L2(b0,t,.75),.9,pl.hairL);}));}}
   else for(const sd of[-1,1]){const c=hP(K,-.06,sd*.17,11.5);(hDep(K,-.06,sd*.17)<0?pre:post).push(HAIRF(()=>{el(c[0],c[1],3.8,3.4,pl.hair);if(!CO)el(c[0]-.8,c[1]-1,1.6,1.2,pl.hairL);ctx.strokeStyle=CO||pl.trim;ctx.lineWidth=1.1;ctx.beginPath();ctx.ellipse(c[0],c[1]+2.2,2.6,1,0,0,PI_);ctx.stroke();}));}
   post.push(band);return HQ(pre,post);}}
};
// 주인공: 망토(앞을 볼 때) → 치마 먼 쪽 → 다리 → 치마 가까운 쪽 → 뒤쪽 팔 → 몸통 → (뒤를 볼 때 망토) → 앞쪽 팔 → 어깨 장식 → 머리 + 머리 장식, 무기는 깊이에 따라 앞/뒤
function drawKnight(p,o,pal){
 const OF=OUTF[CH.id]||OUTF.sword,fem=SEL.g==='f';
 const[gx,gy]=iso(p.x,p.y,0),dx=Math.cos(p.face),dy=Math.sin(p.face),px=-dy,py=dx,[fsx,fsy]=scrDir(p.face),z=p.z+(o.jz||0);
 const lx=fsx*o.lean,ly=fsy*o.lean*.5,WP=WEP[CH.w];
 const P3=(x,y,zz)=>{const s=iso(x,y,zz);return[s[0]+lx,s[1]+ly];};
 const W3=(f,s,zz)=>P3(p.x+dx*f+px*s,p.y+dy*f+py*s,z+zz-o.bob);
 ctx.save();ctx.translate(gx,gy-z);ctx.scale(BSC,BSC);ctx.translate(-gx,-(gy-z)); // 몸은 조금 작게(18차 2번)
 if(o.rot){ctx.save();ctx.translate(gx,gy-z);ctx.rotate(o.rot*(fsx>=0?-1:1));ctx.translate(-gx,-(gy-z));}
 const sxp=scrDir(p.face+Math.PI/2+(o.tw||0));ctx.lineCap='round';ctx.lineJoin='round';
 const vx=p.vx||0,vy=p.vy||0,vs=Math.hypot(vx,vy),spd=clamp(vs/4.6,0,1.3);let tx=-dx,ty=-dy;if(vs>.4){tx=lerp(tx,-vx/vs,.75);ty=lerp(ty,-vy/vs,.75);const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;}
 const bx=gx+lx,by=gy-z-17*o.sqy-o.bob+ly,hx=gx+lx*1.35,hy=gy-z-31*o.sqy-o.bob*1.2+ly*1.2;
 const tw=(fem?6.9:7.6)*o.sqx,th=8*o.sqy;
 const SH=s=>[bx+sxp[0]*6.4*s*o.sqx,by-4*o.sqy+sxp[1]*2.3*s];
 const K={p,o,pal,dx,dy,px,py,fsx,fsy,sxp,bx,by,hx,hy,tw,th,z,fem,spd,tx,ty,P3,W3,SH},front=fsy>-.2;
 // 무기 좌표
 const hand=[p.x+dx*o.hF+px*o.hS,p.y+dy*o.hF+py*o.hS,z+o.hZ-o.bob];
 const A=p.face+o.swH,ce=Math.cos(o.swE),se=Math.sin(o.swE),L=WP.len;
 const tip=[hand[0]+Math.cos(A)*ce*L,hand[1]+Math.sin(A)*ce*L,hand[2]+se*L*ZU];
 const hS=P3(...hand),tS=P3(...tip);
 const swBehind=((tip[0]+tip[1])*.6+(hand[0]+hand[1])*.4)<p.x+p.y-.03;
 // 반대 손: two = 무기 자루 위 비율(양손 잡기) · oh = [앞, 옆, 높이] · 없으면 허리 옆
 let oh;if(o.two!=null)oh=P3(lerp(hand[0],tip[0],o.two),lerp(hand[1],tip[1],o.two),lerp(hand[2],tip[2],o.two));
 else if(o.oh)oh=W3(o.oh[0],o.oh[1],o.oh[2]);else oh=W3(.06,-.2,15);
 // 다리(발 벌림 stW·앞뒤 stF·발차기 kick)
 const stW=o.stW!=null?o.stW:.09,stF=o.stF||0;
 const legs=[1,-1].map(sd=>{const ph=o.legP+(sd>0?0:Math.PI),sw=Math.sin(ph)*.16*o.legA,lift=Math.max(0,Math.cos(ph))*4.5*o.legA,ff=sw+stF*sd;
  let f=iso(p.x+px*stW*sd+dx*ff,p.y+py*stW*sd+dy*ff,z+lift);
  if(o.kick&&o.kick.s===sd)f=P3(p.x+dx*o.kick.f+px*.04*sd,p.y+dy*o.kick.f+py*.04*sd,z+o.kick.z-o.bob);
  return{f,hp:P3(p.x+px*.07*sd+dx*stF*sd*.25,p.y+py*.07*sd+dy*stF*sd*.25,z+9*o.sqy-o.bob),fr:sxp[1]*sd};});
 legs.sort((a,b)=>a.fr-b.fr);
 const LG=OF.leg(pal),AR=OF.arm(pal);
 if(front)drawWings(K);
 if(front&&OF.back)OF.back(K);
 if(OF.skirt)OF.skirt(K,'pre');
 for(const l of legs)oLeg(K,l,LG);
 if(OF.skirt)OF.skirt(K,'post');
 if(OF.low)OF.low(K);
 const arms=[{s:1,h:hS,off:0},{s:-1,h:oh,off:1}].map(a=>Object.assign(a,{fr:sxp[1]*a.s+(a.s>0?.01:0)}));
 if(swBehind&&!o.noW)gearWeapon(hS,tS,pal,WP.kind,o.glow);
 for(const a of arms)if(a.fr<0)oArm(K,a.s,a.h,a.off,AR);
 OF.torso(K);
 if(!front&&OF.back)OF.back(K);
 if(!front)drawWings(K);
 for(const a of arms)if(a.fr>=0)oArm(K,a.s,a.h,a.off,AR);
 if(OF.over)OF.over(K);
 if(OF.neckB&&fsy<.6)OF.neckB(K);
 const hd=OF.head?OF.head(K):null;
 // 21차: 머리 장식은 머리보다 조금 크게(머리 가운데 기준 AKS배) 띄우고, 앞에 그리는 장식은 아래로 1px 그늘(머리카락·얼굴과 떨어져 '쓴' 느낌)
 const hr0=hrOf(headYi(fsx,fsy)),hk=hr0/(6*BSC),hm0=ctx.getTransform(),hsc=Math.hypot(hm0.c,hm0.d)||WS,hcY=hy+6.4-hr0*.95/hsc,
  hAcc=(f,sh)=>{ctx.save();ctx.translate(hx,hcY);ctx.scale(AKS,AKS);ctx.translate(-hx,-hcY);ctx.translate(hx,hy+6.4);ctx.scale(hk,hk);ctx.translate(-hx,-(hy+6.4));
   try{if(sh&&!CO){const m=ctx.getTransform();CO=ACC_SH;try{for(const[dx,dy]of[[0,1]]){ctx.setTransform(m.a,m.b,m.c,m.d,m.e+dx,m.f+dy);f(1);}}finally{CO=null;ctx.setTransform(m);}}f();}finally{ctx.restore();}};
 if(hd)hAcc(hd[0]);
 drawHead(hx,hy,fsx,fsy,pal,SEL.g);
 if(hd)hAcc(hd[1],1);
 if(!swBehind&&!o.noW)gearWeapon(hS,tS,pal,WP.kind,o.glow);
 if(WP.dual&&o.two==null&&!o.noW){if(o.ohA!=null){const A2=p.face+o.ohA,c2=Math.cos(o.swE),hp=[p.x+dx*o.oh[0]+px*o.oh[1],p.y+dy*o.oh[0]+py*o.oh[1],z+o.oh[2]-o.bob],t2=P3(hp[0]+Math.cos(A2)*c2*L,hp[1]+Math.sin(A2)*c2*L,hp[2]+Math.sin(o.swE)*L*ZU);gearWeapon(oh,t2,pal,WP.kind,o.glow);}else gearWeapon(oh,[oh[0]+(tS[0]-hS[0]),oh[1]+(tS[1]-hS[1])],pal,WP.kind,o.glow);} // 쌍권총·클로: 반대 손에도
 if(o.rot)ctx.restore();
 ctx.restore();
}
// 반격 자세의 노란 방어막(처음 0.3초는 더 밝고 크게)
function drawGuardS(){const[sx,sy]=iso(P.x+Math.cos(P.face)*.55,P.y+Math.sin(P.face)*.55,P.z+22),[fx,fy]=scrDir(P.face),k=P.gT>0?1:0,pul=Math.sin(T*14)*.5+.5;
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgba(255,${200+40*k},${120+60*k},${.35+.25*pul+.4*k})`;ctx.lineWidth=2+2*k;const a0=Math.atan2(fy,fx);ctx.beginPath();ctx.ellipse(sx-fx*8,sy-fy*4,22,26,0,a0-1.1,a0+1.1);ctx.stroke();ctx.restore();}
function drawGuard(){const k=P.t,perf=k<=PARRY.perf,e=perf?1-k/PARRY.perf:0,[sx,sy]=iso(P.x,P.y,P.z+20),pul=Math.sin(T*16)*.5+.5,rx=21+3*e,ry=25+3*e;
 ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(sx,sy,rx*.3,sx,sy,rx*1.08);g.addColorStop(0,'rgba(255,214,90,0)');g.addColorStop(.8,`rgba(255,214,90,${perf?.34:.17+.06*pul})`);g.addColorStop(1,'rgba(255,236,150,0)');
 ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(sx,sy,rx*1.08,ry*1.08,0,0,TAU);ctx.fill();
 ctx.strokeStyle=`rgba(255,226,120,${perf?.95:.55+.2*pul})`;ctx.lineWidth=perf?2.2:1.4;ctx.beginPath();ctx.ellipse(sx,sy,rx,ry,0,0,TAU);ctx.stroke();
 ctx.fillStyle='rgba(255,246,200,.85)';for(let i=0;i<6;i++){const a=i/6*TAU+T*2.2;ctx.fillRect(sx+Math.cos(a)*rx-1,sy+Math.sin(a)*ry-1,2,2);}
 ctx.restore();}
// 꾹 누르기 충전 게이지(머리 위, 가득 차면 금빛 깜빡임)
function drawGauge(){const h=WEP[CH.w].hold,g=clamp(P.t/holdCh(h),0,1),[sx,sy]=iso(P.x,P.y,P.z+60),w=26,x=Math.round(sx-w/2),y=Math.round(sy);
 ctx.fillStyle='#2a1a24';ctx.fillRect(x-1,y-1,w+2,6);ctx.fillStyle='#3a1424';ctx.fillRect(x,y,w,4);ctx.fillStyle=g>=1?(Math.floor(T*16)%2?'#ffffff':'#ffc85a'):'#e8bb55';ctx.fillRect(x,y,Math.round(w*g),4);
 if(h.min){ctx.fillStyle='#dcbc8c';ctx.fillRect(x+Math.round(w*h.min),y-1,1,6);}if(h.st)for(let j=1;j<h.st;j++){ctx.fillStyle=g>=j/h.st?'#ffffff':'#2a1a24';ctx.fillRect(x+Math.round(w*j/h.st),y-2,1,8);}}
function drawScarf(p,pal,lx,ly){
 const dx=Math.cos(p.face),dy=Math.sin(p.face);let pr=iso(p.x-dx*.1,p.y-dy*.1,p.z+27-(p.pose?p.pose.bob:0));pr=[pr[0]+lx,pr[1]+ly];
 ctx.lineCap='round';
 for(let i=0;i<p.scarf.length;i++){const s=p.scarf[i],q=iso(s.x,s.y,s.z);ln(pr,q,5-i*.6,pal.scarf);pr=q;}
}
function drawGhost(g){
 const k=1-g.t/g.dur;ctx.globalAlpha=(g.a||.5)*k;CO=g.c||'#8fe3ff';
 drawKnight({x:g.x,y:g.y,z:g.z,face:g.face,scarf:[],pose:g.pose},g.pose,PG);
 CO=null;ctx.globalAlpha=1;
}

function eyesAt(cx,cy,face,sp,col,w,h){const[fsx,fsy]=scrDir(face);if(fsy<-.4)return;const sx=scrDir(face+Math.PI/2);const vx=cx+fsx*sp,vy=cy+fsy*sp*.5;ctx.fillStyle=CO||col;for(const s of[1,-1])ctx.fillRect(vx+sx[0]*3.2*s-w/2,vy+sx[1]*1.4*s-h/2,w,h);}
function drawSlime(e){
 const[gx,gy]=iso(e.x,e.y,0);shadow(e.x,e.y,.32,e.z);
 let sqx=1,sqy=1,jx=0;const b=Math.sin(T*6+e.seed);
 if(e.st==='wind'){const k=e.t/.5;sqx=1+.3*k;sqy=1-.3*k;jx=Math.sin(T*70)*1.6*k;}
 else if(e.z>0){sqx=e.vz>0?.84:.92;sqy=e.vz>0?1.22:1.1;}
 else if(e.land>0){const k=e.land/.3;sqx=1+.32*k;sqy=1-.3*k;}
 else{sqx=1-b*.05;sqy=1+b*.06;}
 if(e.stun>0){jx+=Math.sin(T*60)*1.2;}
 const rx=13*sqx,ry=11*sqy,cx=gx+jx,cy=gy-e.z-ry+1;
 let c0=e.type==='rslime'?'#e0b090':'#d4f8e6',c1=e.type==='rslime'?'#8a4a2a':'#3f9a7a';if(e.st==='wind'){const k=(Math.sin(T*30)+1)/2;c0=k>.5?'#fff0b0':'#ffd0a0';c1='#e05a3a';}
 el(cx,cy,rx,ry,grad(cx-6,cy-10,cx+6,cy+10,c0,c1));
 if(!CO){el(cx-rx*.35,cy-ry*.45,rx*.25,ry*.18,'rgba(255,255,255,.7)');}
 pxEyes(cx,cy-1,e.face,5,4.4,'#2a6a56','#173a30',e.st==='dead');
 if(!CO&&e.st!=='dead'&&scrDir(e.face)[1]>-.2){el(cx-rx*.45,cy+2,2.2,1.2,'#f4a6b8');el(cx+rx*.45,cy+2,2.2,1.2,'#f4a6b8');}
}
function drawGrunt(e){
 const[gx,gy]=iso(e.x,e.y,0);shadow(e.x,e.y,.34,e.z);
 const dx=Math.cos(e.face),dy=Math.sin(e.face),px=-dy,py=dx,[fsx,fsy]=scrDir(e.face),sxp=scrDir(e.face+Math.PI/2);
 let lean=0,sqx=1,sqy=1,E_=1.25,H_=.9,hz=18,hF=.05,hS=.22,jx=0,walk=Math.hypot(e.vx,e.vy)>.3?1:0;
 if(e.st==='wind'){const k=eOut(Math.min(1,e.t/.3));E_=lerp(1.2,2.45,k);H_=lerp(.9,.15,k);hz=lerp(18,30,k);hF=-.05;lean=-3*k;sqy=1+.06*k;jx=Math.sin(T*55)*1.1*(e.t/.42);}
 else if(e.st==='swing'){const k=eOut(Math.min(1,e.t/.08));E_=lerp(2.45,-.45,k);H_=.1;hz=lerp(30,10,k);hF=lerp(-.05,.3,k);lean=lerp(-3,7,k);sqy=lerp(1.06,.88,k);sqx=lerp(1,1.12,k);}
 else if(e.st==='rec'){E_=-.45;H_=.1;hz=10;hF=.3;lean=5*(1-e.t/.55);sqy=.92+.08*e.t/.55;}
 if(e.stun>0){lean=-5;jx=Math.sin(T*60)*1.4;}
 if(e.land>0){sqy*=1-.2*e.land/.28;sqx*=1+.2*e.land/.28;}
 const z=e.z,lx=fsx*lean+jx,ly=fsy*lean*.5;
 const ph=T*11+e.seed;for(const sd of[1,-1]){const sw=Math.sin(ph+(sd>0?0:Math.PI))*.14*walk;const f=iso(e.x+px*.12*sd+dx*sw,e.y+py*.12*sd+dy*sw,z+Math.max(0,Math.cos(ph+(sd>0?0:Math.PI)))*4*walk);el(f[0],f[1]-2,5,3.5,'#2b2418');}
 const bob=walk?Math.abs(Math.sin(ph))*2:Math.sin(T*2.6+e.seed)*1.5;if(!walk&&e.st==='chase'){const q=Math.sin(T*2.6+e.seed);sqy*=1+q*.035;sqx*=1-q*.025;}
 const bx=gx+lx,by=gy-z-14*sqy-bob+ly,hx=gx+lx*1.4,hy=gy-z-29*sqy-bob+ly*1.2;
 const hand=[e.x+dx*hF+px*hS,e.y+dy*hF+py*hS,z+hz-bob],A=e.face+H_,tip=[hand[0]+Math.cos(A)*Math.cos(E_)*.55,hand[1]+Math.sin(A)*Math.cos(E_)*.55,hand[2]+Math.sin(E_)*.55*ZU];
 const hs=iso(...hand),ts=iso(...tip);hs[0]+=lx;hs[1]+=ly;ts[0]+=lx;ts[1]+=ly;
 const behind=(tip[0]+tip[1])<e.x+e.y-.03;
 if(behind)drawWeapon(hs,ts,null,'club');
 el(bx,by,11.5*sqx,11*sqy,grad(bx-8,by-8,bx+8,by+10,'#c08a5a','#5a3a24'));
 ctx.strokeStyle=CO||'#3a2418';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(bx,by+3,10.5*sqx,3.5,0,.2,Math.PI-.2);ctx.stroke();
 // 귀
 for(const s of[1,-1]){const ex=hx+sxp[0]*9*s,ey=hy+sxp[1]*4*s-1;ctx.fillStyle=CO||'#8cba6a';ctx.beginPath();ctx.moveTo(ex-sxp[0]*4*s,ey-3);ctx.lineTo(ex+sxp[0]*7*s,ey-6);ctx.lineTo(ex-sxp[0]*3*s,ey+3);ctx.fill();}
 el(hx,hy,9.5,9,grad(hx-6,hy-7,hx+6,hy+7,'#c4e6a0','#5e8a3c'));
 pxEyes(hx,hy,e.face,4.5,4.2,e.st==='wind'?'#ffffff':'#e8963a','#3a200e',e.st==='dead');
 el(hs[0],hs[1],3.4,3.4,'#7fae5a');
 if(!behind)drawWeapon(hs,ts,null,'club');
 if(e.st==='wind'&&!CO){ctx.fillStyle='#ffc85a';const by=hy-30-Math.sin(e.t*30)*1.5;ctx.fillRect(hx-2.4,by,4.8,10);ctx.fillRect(hx-2.4,by+13,4.8,4.8);}
}
function drawCaster(e){
 const hov=6+Math.sin(T*3+e.seed)*2.5,z=e.z+hov;const[gx,gy]=iso(e.x,e.y,0);shadow(e.x,e.y,.28,z);
 const[fsx,fsy]=scrDir(e.face);let jx=e.stun>0?Math.sin(T*60)*1.4:0,lean=e.st==='rec'?-3*(1-e.t/.5):0;
 const lx=fsx*lean+jx,ly=fsy*lean*.5,bx=gx+lx,by=gy-z+ly;
 const orbW=e.st==='wind'?e.t/.55:0;
 const ow=iso(e.x+Math.cos(e.face)*.34,e.y+Math.sin(e.face)*.34,z+20);ow[0]+=lx;ow[1]+=ly;
 const orbBehind=fsy<-.2;
 const drawOrb=()=>{const r=3+orbW*6;if(!CO&&!SPR){ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(ow[0],ow[1],0,ow[0],ow[1],r*3);g.addColorStop(0,MAGEC?'rgba(170,210,255,.9)':'rgba(220,180,255,.9)');g.addColorStop(1,MAGEC?'rgba(80,120,255,0)':'rgba(140,80,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(ow[0],ow[1],r*3,0,TAU);ctx.fill();ctx.restore();}el(ow[0],ow[1],r,r,MAGEC?'#e6f2ff':'#f2e6ff');};
 if(orbBehind)drawOrb();
 ctx.fillStyle=grad(bx-10,by-30,bx+10,by,MAGEC?'#8fa0d8':'#c6b0f2',MAGEC?'#2c3a7a':'#5a3f9a');ctx.beginPath();ctx.moveTo(bx-12,by);ctx.quadraticCurveTo(bx-10,by-18,bx-5,by-26);ctx.lineTo(bx+5,by-26);ctx.quadraticCurveTo(bx+10,by-18,bx+12,by);ctx.quadraticCurveTo(bx,by+4,bx-12,by);ctx.fill();
 if(!CO){ctx.strokeStyle=MAGEC?'#cfd8f0':'#e8bb55';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(bx-11.5,by-.5);ctx.quadraticCurveTo(bx,by+3.5,bx+11.5,by-.5);ctx.stroke();}
 const hx=bx+fsx*1.5,hy=by-30;el(hx,hy,9,9.5,grad(hx-6,hy-8,hx+6,hy+8,MAGEC?'#6a7ab8':'#a88ae6',MAGEC?'#1e2850':'#3e2a78'));
 if(fsy>-.4){el(hx+fsx*3,hy+2+fsy,5.6,4.4,'#24183a');eyesAt(hx,hy+2,e.face,3,MAGEC?'#8fe3ff':'#ffd36a',2.4,2.4);}
 if(!orbBehind)drawOrb();
}
// 돌 간수(14차 외형): 기둥 다리 + 면이 나뉜 돌 몸통(밝은 윗면·어두운 아랫면) + 빛나는 룬 금 + 이끼 덮인 어깨 바위 + 등 뒤 보랏빛 결정
// + 쇠고랑 찬 주먹(끊어진 사슬) + 뿔 돌 머리·눈빛. 패턴마다 자세(내려찍기·휘두르기·발 구르기·가시·낙석 포효)
// 23차: 보스 = 복셀 부위(스프라이트 스태킹 bs*·bt*)를 자세값대로 배치해서 그림. 돌 간수(bk 'stone') · 가시 간수(bk 'thorn')
// 흰 번쩍임(CO)은 부위 그림의 흰 실루엣, 슈퍼아머 테·디졸브는 sprite()가 그대로 처리
function ssWhite(c){const w=document.createElement('canvas');w.width=c.width;w.height=c.height;const g=w.getContext('2d');g.drawImage(c,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#ffffff';g.fillRect(0,0,w.width,w.height);return w;}
function bvDraw(id,x,y,z,yaw){const m=SS.M[id];if(!m)return;const f=SS.frame(m,yaw);let c=f.c;if(CO)c=f.w||(f.w=ssWhite(f.c));const[sx,sy]=iso(x,y,z);ctx.imageSmoothingEnabled=false;ctx.drawImage(c,sx-f.ax/WS,sy-f.ay/WS,c.width/WS,c.height/WS);}
// 자세값: 상태별 몸 기울기(lean)·찌그러짐(sq)·주먹 높이(fz)·앞(fF)·옆(fS)·비틀기(tw)·들림(lift)…
function bossPose(e){let lean=0,sqx=1,sqy=1,fz=24,fF=.35,fS=.62,jx=0,rock=0,tw=0,lift=0,fzR=null,fFR=null,roar=0,arms=0;const st=BALI[e.st]||e.st,TF=e.enr?.78:1,t=e.t;
 if(st==='slamW'){const k=eOut(Math.min(1,t/(.5*TF)));fz=lerp(24,92,k);fF=lerp(.35,.05,k);fS=lerp(.62,.4,k);lean=-5*k;sqy=1+.08*k;sqx=1-.05*k;jx=Math.sin(T*50)*1.5*k;}
 else if(st==='slamD'){const k=Math.min(1,t/.09);fz=lerp(92,4,eIn(k));fF=lerp(.05,.62,k);fS=.4;lean=lerp(-5,9,k);sqy=lerp(1.08,.84,k);sqx=lerp(.95,1.15,k);}
 else if(st==='slamR'){const k=t/(.8*TF);fz=4;fF=.62;fS=.4;lean=9*(1-k);sqy=.84+.16*eOut(k);sqx=1.15-.15*eOut(k);}
 else if(st==='swW'){const k=eOut(Math.min(1,t/(.42*TF)));tw=.55*k;lean=-4*k;fz=30;fF=lerp(.35,.1,k);jx=Math.sin(T*45)*k;}
 else if(st==='sw'){const k=eOut(Math.min(1,t/.14));tw=lerp(.55,-.7,k);lean=lerp(-4,8,k);fz=30;fF=lerp(.1,.7,k);fS=.72;sqx=1.06;}
 else if(st==='swR'){const k=t/(.65*TF);tw=-.7*(1-eOut(k));lean=8*(1-k);fz=30-6*k;fF=lerp(.7,.35,k);}
 else if(st==='chW'){const k=Math.min(1,t/(.4*TF));lean=lerp(0,-6,k);fF=lerp(.35,-.25,k);fz=30;jx=Math.sin(T*45)*1.2*k;sqy=1-.08*k;}
 else if(st==='ch'){lean=11;fF=-.35;fz=26;sqx=1.08;sqy=.94;}
 else if(st==='dizzy'){lean=-4;jx=Math.sin(T*10)*2;}
 else if(st==='thW'){const k=eOut(Math.min(1,t/(.45*TF)));fz=lerp(24,96,k);fF=lerp(.35,0,k);fS=lerp(.62,.28,k);rock=k;lean=-4*k;}
 else if(st==='thR'){const k=t/(.6*TF);fz=lerp(60,24,k);fF=lerp(.5,.35,k);lean=6*(1-k);}
 else if(st==='qkW'){const k=eOut(Math.min(1,t/(.45*TF)));lift=14*k;sqy=1+.07*k;sqx=1-.05*k;fz=lerp(24,44,k);fS=lerp(.62,.8,k);lean=-3*k;}
 else if(st==='qk'){const ph=(t%.32)/.32,k=ph<.2?eIn(ph/.2):1;lift=ph<.2?14*(1-k):ph>.75?14*eOut((ph-.75)/.25):0;sqy=ph<.35&&ph>=.2?.86:1;sqx=ph<.35&&ph>=.2?1.12:1;fz=36;fS=.8;}
 else if(st==='qkR'){const k=t/(.75*TF);sqy=.9+.1*eOut(k);sqx=1.08-.08*eOut(k);fz=lerp(36,24,k);fS=lerp(.8,.62,k);}
 else if(st==='spW'){const k=eOut(Math.min(1,t/(.38*TF)));fzR=lerp(24,98,k);fFR=lerp(.35,.15,k);lean=-4*k;tw=.2*k;jx=Math.sin(T*48)*k;}
 else if(st==='spR'){const k=Math.min(1,t/.08),r=clamp((t-.3)/(.5*TF),0,1);fzR=lerp(98,3,eIn(k))+21*eOut(r);fFR=lerp(.15,.95,k)-.6*eOut(r);lean=lerp(-4,9,k)*(1-r);sqy=1-.1*(1-r);sqx=1+.08*(1-r);}
 else if(st==='rfW'){const k=eOut(Math.min(1,t/(.4*TF)));fz=lerp(24,112,k);fF=lerp(.35,-.05,k);fS=lerp(.62,.8,k);lean=-6*k;sqy=1+.08*k;roar=k;jx=Math.sin(T*55)*1.6*k;}
 else if(st==='rfR'){const k=clamp(t/(.5*TF),0,1);fz=lerp(112,24,eOut(k));fF=lerp(-.05,.35,k);fS=lerp(.8,.62,k);lean=-6*(1-k);roar=1-k;}
 else if(st==='intro'){const q=Math.sin(T*1.6);sqy=1+q*.03;sqx=1-q*.02;fz=24+q*2;}
 else if(st==='lpW'){const k=eOut(Math.min(1,t/(.5*TF)));sqy=1-.16*k;sqx=1+.1*k;fz=lerp(24,10,k);fF=lerp(.35,-.1,k);fS=lerp(.62,.78,k);lean=-3*k;jx=Math.sin(T*50)*1.2*k;}
 else if(st==='lp'){const k=Math.min(1,t/.72);sqy=k<.5?1.12:lerp(1.12,.96,(k-.5)*2);sqx=k<.5?.92:1;fz=lerp(70,96,Math.sin(k*Math.PI));fF=.1;fS=.8;lean=k<.5?-4:6;}
 else if(st==='lpR'){const k=t/(.75*TF);sqy=.82+.18*eOut(k);sqx=1.16-.16*eOut(k);fz=lerp(6,24,eOut(k));fF=lerp(.62,.35,k);fS=lerp(.46,.62,k);lean=8*(1-k);}
 else if(st==='tpW'){const k=Math.min(1,t/(.42*TF));sqy=1-.45*k;sqx=1+.18*k;fz=lerp(24,6,k);lift=-10*k;jx=Math.sin(T*60)*2*k;}
 else if(st==='tpE'){const k=Math.min(1,t/.3);sqy=lerp(.6,1.06,eOut(k));sqx=lerp(1.2,.96,eOut(k));fz=lerp(10,92,eOut(k));fF=lerp(.2,0,k);fS=.5;lean=-4*(1-k);}
 // 23차 필살기 자세: 기 모음(두 팔 번쩍 + 포효) → 시전 중(팔 든 채 떨림) → 마무리 내려찍기
 else if(st==='ultW'){const k=eOut(Math.min(1,t/.5));fz=lerp(24,118,k);fF=lerp(.35,-.1,k);fS=lerp(.62,.95,k);lean=-7*k;sqy=1+.1*k;roar=k;jx=Math.sin(T*60)*2*k;arms=1;}
 else if(st==='ult'){fz=112+Math.sin(T*9)*6;fF=-.05;fS=.95;lean=-6;sqy=1.08+Math.sin(T*9)*.02;roar=.8+.2*Math.sin(T*14);jx=Math.sin(T*55)*1.4;arms=1;}
 else if(st==='ultF'){const k=Math.min(1,t/.12);fz=lerp(118,4,eIn(k));fF=lerp(-.1,.7,k);fS=lerp(.95,.45,k);lean=lerp(-7,10,k);sqy=lerp(1.1,.84,k);sqx=lerp(.95,1.15,k);roar=1-k;}
 if(e.land>0){sqy*=1-.2*e.land/.28;sqx*=1+.2*e.land/.28;}
 return{lean,sqx,sqy,fz,fF,fS,jx,rock,tw,lift,fzR,fFR,roar,arms};}
// 28차: 천(망토·허리 천) — 윗변이 몸에 붙어 늘어지고 바람·움직임에 펄럭임, 아랫단은 해짐. out=겉감이 보임(아니면 안감), tr=가장자리 금실
function bossCloth(e,o){const NU=5,NV=6,ph=(e.seed||0)*3.1,vx=e.vx||0,vy=e.vy||0,R=[];
 for(let j=0;j<=NV;j++){const v=j/NV,row=[];for(let i=0;i<=NU;i++){const u=i/NU*2-1,tat=j===NV?(((i*7+3)*13)%5)/5:0;
   const fl=(Math.sin(T*2.4+v*3.1+u*1.7+ph)*.07+Math.sin(T*3.9+u*2.6+ph*1.7)*.035)*v*(o.fl||1);
   let z=o.az-o.len*v*(1-.22*tat),bk=(o.bk||.06)*v*v+fl;if(z<1.5){bk+=(1.5-z)*.01;z=1.5;}
   const sp=1+(o.sp||.18)*v;row.push(iso(o.ax+o.ux*u*o.w*sp+o.bx*bk-vx*.07*v,o.ay+o.uy*u*o.w*sp+o.by*bk-vy*.07*v,z));}R.push(row);}
 const C=o.out?o.c:o.ci;ctx.lineJoin='round';
 for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const a=R[j][i],b=R[j][i+1],c=R[j+1][i+1],d=R[j+1][i],f=Math.sin(i*1.9+ph)+Math.sin(T*2.4+j*.9+i)*.6,col=CO||(f>.7?C[0]:f<-.5?C[2]:C[1]);
  ctx.fillStyle=col;ctx.strokeStyle=col;ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.lineTo(d[0],d[1]);ctx.closePath();ctx.fill();ctx.stroke();}
 if(o.tr&&!CO){ctx.strokeStyle=o.tr;ctx.lineWidth=1.3;ctx.beginPath();for(let j=0;j<=NV;j++)ctx.lineTo(R[j][0][0],R[j][0][1]);for(let i=1;i<=NU;i++)ctx.lineTo(R[NV][i][0],R[NV][i][1]);for(let j=NV-1;j>=0;j--)ctx.lineTo(R[j][NU][0],R[j][NU][1]);ctx.stroke();}}
// 28차: 보스 위엄 — 상체를 앞으로 숙인 무게 있는 자세 · 어깨→팔꿈치→주먹으로 이어진 팔 · 숨 쉴 때 견갑·가슴이 크게 오르내림 · 걸을 때 몸이 좌우로 실림
function drawBoss(e){
 if(CHR){const c=CHR,f=e.face;CHR=null;e.face=c.f0!=null?c.f0:f;try{drawBoss(e);}finally{CHR=c;e.face=f;}return;}
 if(e.bk==='king'||e.bk==='belian'){drawKing(e);return;}
 if(e.bk==='guard'){drawGuard(e);return;}if(e.bk==='vulca'){drawVulca(e);return;}
 const th=e.bk==='thorn',st=BALI[e.st]||e.st,po=bossPose(e),{lean,sqy,fz,fF,fS,jx,rock,tw,lift,fzR,fFR,roar}=po;
 const dx=Math.cos(e.face),dy=Math.sin(e.face),px=-dy,py=dx;
 const walk=st==='chase'&&Math.hypot(e.vx,e.vy)>.3?1:0,ph=T*(th?5:6),bob=walk?Math.abs(Math.sin(ph))*3.4:0;
 const calm=(st==='chase'||st==='intro'||st==='dizzy')?1:.35,br=Math.sin(T*(th?1.5:1.8)+(th?1:0))*calm,sway=walk?Math.sin(ph)*.07:Math.sin(T*.9)*.012,L0=lean+(th?2.5:5)*calm;
 const J=jx/44,ex=e.x+px*J,ey=e.y+py*J,z0=e.z+lift,parts=[];const add=(id,x,y,z,yaw)=>parts.push({id,x,y,z,yaw,d:y+z*.0003}),addF=(d,f)=>parts.push({d,f});
 // 다리: 걸을 때 앞뒤로 엇갈리며 크게 들림(돌 간수는 발을 벌려 버팀)
 for(const sd of[1,-1]){const q=ph+(sd>0?0:Math.PI),sw=Math.sin(q)*.22*walk,lz=Math.max(0,Math.cos(q))*8*walk;add(th?'btLeg':'bsLeg',ex+px*(th?.3:.36)*sd+dx*sw,ey+py*(th?.3:.36)*sd+dy*sw,e.z+lz,e.face+(th?sd*.25:sd*.14));}
 // 몸통·머리: 숨(위아래) + 숙임(L0) + 비틀기 + 찌그러짐, 걸을 때 디딘 발 쪽으로 실림. 돌 간수는 머리가 어깨 사이로 묻힘
 const tsw=th?Math.sin(T*1.3)*.06:0,tY=e.face+tw*.55+tsw,hY=e.face+tw*.3+tsw*1.6,tz=z0+(th?20:18)+(sqy-1)*40+bob*.6+br*1.3;
 const tx=ex+px*sway+dx*L0*.007,ty=ey+py*sway+dy*L0*.007;add(th?'btTorso':'bsTorso',tx,ty,tz,tY);
 const hl=L0*.022+(th?.05:.1),hz=tz+(th?33:26.5)*BLH*Math.min(1,sqy)+bob*.5-Math.max(0,L0)*.6+roar*4+br*1.8-(th?0:2),hx_=tx+dx*hl,hy_=ty+dy*hl;
 add((th?'btHead':'bsHead')+(e.enr?'R':''),hx_,hy_,hz,hY);
 const shz=tz+(th?28.5:22)*BLH+br*3+roar*3,SH=s=>({x:tx+px*s*(th?.46:.6)-dx*.03,y:ty+py*s*(th?.46:.6)-dy*.03,z:shz});
 const hand=s=>{const R=s>0&&fzR!=null,ff=(R?fFR:fF)+(th?0:.12*calm*calm),zz=(R?fzR:fz)+(th?0:9*calm*calm),a=tw*s,K=th?1.08:1.12;
  return{x:ex+dx*ff*1.1+px*fS*s*K+px*a*1.2+dx*Math.abs(a)*.3,y:ey+dy*ff*1.1+py*fS*s*K+py*a*1.2+dy*Math.abs(a)*.3,z:z0+zz-bob+br*1.4,s,yaw:e.face+a*.5-(th?s*.2:0)};};
 const H=[hand(1),hand(-1)],lp=(a,b,k)=>({x:lerp(a.x,b.x,k),y:lerp(a.y,b.y,k),z:lerp(a.z,b.z,k)});
 for(const h of H){const S=SH(h.s),E={x:(S.x+h.x)/2+px*h.s*.17-dx*.05,y:(S.y+h.y)/2+py*h.s*.17-dy*.05,z:(S.z+h.z)/2+5};
  if(!th){for(const q of[lp(S,E,.5),lp(E,h,.45)])add('bsArm',q.x,q.y,q.z-12,tY+h.s);if(!((e.ph||0)>=2||((e.ph||0)>=1&&h.s<0)))add('bsPaul',S.x+dx*.02,S.y+dy*.02,S.z-9,tY+h.s*.3);add('bsFist',h.x,h.y,h.z-17,h.yaw);}
  else{for(const q of[lp(S,E,.45),lp(E,h,.5)])add('btArm',q.x,q.y,q.z-12,tY+h.s*.7);add('btClaw',h.x,h.y,h.z-10,h.yaw);}}
 if(th){// 가시 채찍(오른손): 뒤로 늘어져 바닥에 끌림, 휘두를 때 앞으로 크게 휨. 마디마다 흰 가시, 네 마디마다 장미
  const h=H[0],sw=st==='sw'?1:st==='swW'?-.6:0,base=e.face+Math.PI*.78-sw*2.2+tw*1.4;
  const WL=e.st==='tw'?4:e.st==='twW'?2.2:1.6;for(let i=1;i<=14;i++){const k=i/14,a=base+Math.sin(T*2.2+k*4)*.35*k+sw*k*1.2,r=k*WL,zz=lerp(h.z-4,3,Math.min(1,k*1.6))+Math.sin(T*3+k*6)*3*(1-k);add(i%5===0?'btWhipR':'btWhip',h.x+Math.cos(a)*r,h.y+Math.sin(a)*r,Math.max(1,zz),a);}
  // 해진 진홍 허리 천(앞) + 등 뒤 긴 천 — 펄럭임
  const bz=tz+11*BLH,RC=['#c4475f','#9a2a3c','#6e1f33'],RI=['#9a2a3c','#6e1f33','#5c1a2a'];
  addF(ty+dy*.34+.002,()=>bossCloth(e,{ax:tx+dx*.33,ay:ty+dy*.33,az:bz,ux:px,uy:py,w:.17,len:(e.ph||0)>=1?20:34,bx:dx,by:dy,bk:.14,out:dy>-.2,c:RC,ci:RI,tr:'#e8bb55',fl:1.4}));
  if((e.ph||0)<2)addF(ty-dy*.3-.002,()=>bossCloth(e,{ax:tx-dx*.28,ay:ty-dy*.28,az:bz+6,ux:px,uy:py,w:.26,len:40,bx:-dx,by:-dy,bk:.24,sp:.3,out:dy<.2,c:RC,ci:RI,tr:'#e8bb55',fl:1.7}));}
 else{// 돌 간수: 허리띠 앞에 늘어진 보라 천
  const bz=tz+6*BLH;addF(ty+dy*.4+.002,()=>bossCloth(e,{ax:tx+dx*.4,ay:ty+dy*.4,az:bz,ux:px,uy:py,w:.15,len:26,bx:dx,by:dy,bk:.1,out:dy>-.2,c:['#7458c0','#46307e','#2a1848'],ci:['#46307e','#2a1848','#24183a'],fl:1}));}
 if(rock>0){const r=[ex+dx*.05,ey+dy*.05,z0+fz+20-bob];add(th?'tseed':'rock',r[0],r[1],r[2]-(th?10:13),T*3);}
 parts.sort((a,b)=>a.d-b.d);for(const q of parts){if(q.f)q.f();else bvDraw(q.id,q.x,q.y,q.z,q.yaw);}
 // 빛 자리(렌더의 빛 단계): 가슴 핵·눈 + 28차 덧빛(결정·장미)
 bossPhaseGlow(e,tx,ty,tz+(th?24:18)*BLH,th?30:34);
 e._core=[tx+dx*.42,ty+dy*.42,tz+(th?22:16.5)*BLH];e._eye=[hx_+dx*.3,hy_+dy*.3,hz+(th?9.4:7)*BLH];
 e._gl=th?[[hx_,hy_,hz+16*BLH,16,'255,122,138',.3],[tx-dx*.3,ty-dy*.3,tz+29*BLH,18,'224,71,95',.28]]
  :[[tx-dx*.3+px*.28,ty-dy*.3+py*.28,tz+32*BLH,22,'176,140,255',.4],[tx-dx*.3-px*.28,ty-dy*.3-py*.28,tz+32*BLH,22,'176,140,255',.4],[H[0].x,H[0].y,H[0].z,12,'255,200,110',.16],[H[1].x,H[1].y,H[1].z,12,'255,200,110',.16]];
 // 돌 간수: 쇠고랑에서 늘어진 끊어진 사슬(흔들림)
 if(!th&&!CO){for(const h of H){const[X,Y]=iso(h.x-dx*.2,h.y-dy*.2,h.z-14);ctx.strokeStyle='#3b3e62';ctx.lineWidth=1.6;for(let i=0;i<4;i++){const cx=X+Math.sin(T*3+i+h.s)*1.5*(i+1)*.5-(e.vx||0)*i*.8,cy=Y+5+i*5;ctx.beginPath();ctx.ellipse(cx,cy,2,2.8,0,0,TAU);ctx.stroke();}}}
 if(st==='dizzy'&&!CO){const[sx,sy]=iso(hx_,hy_,hz+30);for(let i=0;i<3;i++){const a=T*5+i*TAU/3;ctx.fillStyle='#ffe07a';star(sx+Math.cos(a)*16,sy+Math.sin(a)*5,4);}}
}
function star(x,y,r){ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,rr=i%2?r*.4:r;ctx.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}ctx.closePath();ctx.fill();}
// 픽셀 눈(치비풍, 화면 픽셀에 바로): 2×3 — 윗줄 진한 테, 아래 2줄 홍채 + 왼쪽 위 반짝임. 죽으면 감은 눈(가로줄)
function pxEyes(cx,cy,face,sp,gap,iris,dark,dead){const[fsx,fsy]=scrDir(face);if(fsy<-.4)return;const sx=scrDir(face+Math.PI/2);
 const m=ctx.getTransform(),pt=(x,y)=>[Math.round(m.a*x+m.c*y+m.e),Math.round(m.b*x+m.d*y+m.f)];
 ctx.save();ctx.setTransform(1,0,0,1,0,0);
 for(const s of[1,-1]){const[X,Y]=pt(cx+fsx*sp+sx[0]*gap*s,cy+fsy*sp*.5+sx[1]*gap*.45*s);
  if(CO){ctx.fillStyle=CO;ctx.fillRect(X-1,Y-1,2,3);continue;}
  if(dead){ctx.fillStyle=dark;ctx.fillRect(X-1,Y,2,1);continue;}
  ctx.fillStyle=dark;ctx.fillRect(X-1,Y-1,2,1);ctx.fillStyle=iris;ctx.fillRect(X-1,Y,2,2);ctx.fillStyle='#ffffff';ctx.fillRect(X-1,Y,1,1);}
 ctx.restore();}
// 쓰러지는 몸: 0.32초 동안 맞은 쪽으로 넘어짐(슬라임은 납작해짐, 보스는 기울며 주저앉음) → sprite()의 디졸브로 사라짐
function drawCorpse(c){const e=c.e,k=eOut(clamp(c.t/.32,0,1)),[gx,gy]=iso(e.x,e.y,0);if(c.t<.07)CO='#ffffff';
 const sv=[e.st,e.stun,e.flash,e.vx,e.vy];e.st='dead';e.stun=0;e.flash=0;e.vx=e.vy=0;ctx.save();
 if(e.type==='slime'){ctx.translate(gx,gy);ctx.scale(1+.4*k,1-.5*k);ctx.translate(-gx,-gy);}
 else{const ang=c.dir*k*(e.type==='boss'?.5:1.3),py=gy-e.z;ctx.translate(gx,py+(e.type==='boss'?k*10:0));ctx.rotate(ang);ctx.translate(-gx,-py);}
 (DRAWE[e.type]||drawSlime)(e);
 ctx.restore();[e.st,e.stun,e.flash,e.vx,e.vy]=sv;}
// 연습용 허수아비(캠프): 나무 기둥 + 짚 몸통 + 과녁 + 자루 머리, 맞으면 흔들림
function drawDummy(e){const[gx,gy]=iso(e.x,e.y,0),dt_=T-e.lastHit,wob=(dt_<.5?Math.sin(dt_*32)*.2*(1-dt_/.5)*(e.kdx>0?1:-1):0)+Math.sin(T*1.3+e.seed)*.035;shadow(e.x,e.y,.3,0);
 ctx.save();ctx.translate(gx,gy);ctx.rotate(wob);ctx.translate(-gx,-gy);ctx.lineCap='round';
 ln([gx,gy],[gx,gy-44],4.6,'#4a3424');ln([gx-.6,gy],[gx-.6,gy-44],2.2,'#7a5636');ln([gx-14,gy-30],[gx+14,gy-30],3.6,'#5a3a24');ln([gx-14,gy-31],[gx+14,gy-31],1.6,'#a8774e');
 for(const sd of[-1,1]){el(gx+sd*15,gy-30,2.6,2.2,'#e8c86a');ln([gx+sd*15,gy-30],[gx+sd*18,gy-27],1.2,'#dcbc8c');}
 el(gx,gy-25,9.5,11.5,'#b08a5a');el(gx-2.5,gy-28,4,5,'#c8a86a');ln([gx-9,gy-19],[gx+9,gy-19],1.6,'#a89b84');
 el(gx,gy-25,5.4,5.4,'#e0475f');el(gx,gy-25,3.6,3.6,'#fbf5ea');el(gx,gy-25,1.8,1.8,'#e0475f');
 el(gx,gy-43,7.4,7,'#dcbc8c');el(gx-2,gy-45,3,2.4,'#f2e7d6');if(!CO){ctx.strokeStyle='#4a3424';ctx.lineWidth=1.1;for(const sd of[-1,1]){const x=gx+sd*2.8,y=gy-43;ctx.beginPath();ctx.moveTo(x-1.3,y-1.3);ctx.lineTo(x+1.3,y+1.3);ctx.moveTo(x+1.3,y-1.3);ctx.lineTo(x-1.3,y+1.3);ctx.stroke();}}
 ln([gx-6,gy-49],[gx+6,gy-49],1.6,'#a8774e');ctx.restore();}
// ===== 16차 새 몬스터 그림(캐릭터 좌표계 CHR 안에서) =====
// 박쥐: 보랏빛 몸·날갯짓, 급강하 땐 낮게
function drawBat(e){const[gx,gy]=iso(e.x,e.y,0),dv=e.st==='dive'?1:e.st==='wind'?.35:0,hz=e.z+30-dv*16+Math.sin(T*7+e.seed)*3,cx=gx+(e.stun>0?Math.sin(T*60)*1.3:0),cy=gy-hz;
 const fl=Math.sin(T*(e.st==='wind'?34:22)+e.seed),[fsx,fsy]=scrDir(e.face);
 for(const s of[-1,1]){const up=fl*7;ctx.fillStyle=CO||'#4a2f60';ctx.beginPath();ctx.moveTo(cx+s*3,cy-2);ctx.lineTo(cx+s*16,cy-7-up);ctx.lineTo(cx+s*14,cy+1-up*.4);ctx.lineTo(cx+s*10,cy-1-up*.2);ctx.lineTo(cx+s*7,cy+3);ctx.closePath();ctx.fill();
  if(!CO){ctx.strokeStyle='#9a78bc';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx+s*3,cy-2);ctx.lineTo(cx+s*16,cy-7-up);ctx.stroke();}}
 for(const s of[-1,1]){ctx.fillStyle=CO||'#5a3f6e';ctx.beginPath();ctx.moveTo(cx+s*1.5,cy-4);ctx.lineTo(cx+s*4.5,cy-11);ctx.lineTo(cx+s*5.5,cy-3);ctx.fill();}
 el(cx,cy,6.8,6.2,grad(cx-4,cy-5,cx+4,cy+5,'#9a78bc','#3e2a52'));
 pxEyes(cx,cy,e.face,2,2.6,e.st==='wind'?'#ffffff':'#ff7a8a','#5c1a2a',e.st==='dead');
 if(!CO&&fsy>-.3){ctx.fillStyle='#f2e7d6';ctx.fillRect(cx-1.8+fsx*2,cy+3,1,2);ctx.fillRect(cx+.8+fsx*2,cy+3,1,2);}}
// 늑대: 네 발·긴 몸(옆에서 볼수록 길게)·꼬리·귀, 예고 땐 웅크림 + 붉은 눈
function drawWolf(e){const WC=e.type==='hound'?['#241e32','#3a3048','#7a6e8e','#5e5470','#2e2840','#1e1a2a','#6a5e7e','#9a2a3c']:['#5d6590','#7480a8','#d4dbe9','#b9c4de','#4a5078','#3b3e62','#c4ccdf','#e6ecf7'];const[gx,gy]=iso(e.x,e.y,0),[fsx,fsy]=scrDir(e.face),z=e.z,walk=Math.hypot(e.vx,e.vy)>.4?1:0,ph=T*14+e.seed;
 let cr=0,jx=e.stun>0?Math.sin(T*60)*1.3:0,lean=0;if(e.st==='wind'){cr=eOut(Math.min(1,e.t/.25));jx+=Math.sin(T*50)*.8;}else if(e.st==='swing')lean=6;
 const bob=walk?Math.abs(Math.sin(ph))*1.5:Math.sin(T*2.6+e.seed)*.6,bx=gx+jx+fsx*lean,by=gy-z-11+cr*3-bob+fsy*lean*.5,bl=5+Math.abs(fsx)*6;
 const tail=()=>{ln([bx-fsx*bl*.8,by-fsy*bl*.4-1],[bx-fsx*(bl+5),by-fsy*(bl+5)*.5-6+Math.sin(T*8+e.seed)*2],3.6,WC[0]);};
 const head=()=>{const hx=bx+fsx*(bl+2),hy=by-6+fsy*3+cr*2,sp=scrDir(e.face+Math.PI/2);
  for(const s of[-1,1]){ctx.fillStyle=CO||WC[1];ctx.beginPath();ctx.moveTo(hx+sp[0]*s*1.5,hy-4);ctx.lineTo(hx+sp[0]*s*5,hy-11);ctx.lineTo(hx+sp[0]*s*6.5,hy-3);ctx.fill();}
  el(hx,hy,6.6,6,grad(hx-4,hy-5,hx+4,hy+5,WC[2],WC[1]));
  if(fsy>-.5){el(hx+fsx*5,hy+2+fsy*2,3.4,2.6,WC[3]);if(!CO)el(hx+fsx*7.5,hy+1.5+fsy*2.6,1.3,1.1,'#2a1a24');}
  pxEyes(hx,hy-1,e.face,2.5,2.8,e.type==='hound'||e.st==='wind'||e.st==='swing'?'#ff5a5a':'#ffc85a','#3a200e',e.st==='dead');};
 if(fsy>=-.3)tail();else head();
 for(const[k,sd]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const sw=Math.sin(ph+(k>0?0:PI_)+(sd>0?0:PI_*.5))*2.5*walk,lx=bx+fsx*bl*.6*k+sd*3*(1-Math.abs(fsx)*.6)+fsx*sw,ly=gy-z-1+fsy*bl*.3*k;ln([lx,by+2],[lx,ly],2.8,sd>0?WC[4]:WC[5]);}
 el(bx,by,bl+3,7.5-cr,grad(bx-6,by-7,bx+6,by+7,WC[6],WC[0]));
 if(!CO)el(bx+fsx*1.5,by+3.2,bl+.5,2.4,WC[7]);
 if(fsy>=-.3)head();else tail();}
// 버섯: 크림색 줄기 + 점박이 갓, 예고 땐 갓이 부풀며 노랗게 깜빡
function drawShroom(e){const[gx,gy]=iso(e.x,e.y,0),z=e.z,wd=Math.hypot(e.vx,e.vy)>.2?1:0,ph=T*9+e.seed;let sw=1,jx=e.stun>0?Math.sin(T*60)*1.2:0;const bob=wd?Math.abs(Math.sin(ph))*2.2:Math.sin(T*2+e.seed)*.6;
 if(e.st==='wind'){const k=e.t/.62;sw=1+.28*k;jx+=Math.sin(T*55)*1.2*k;}else if(e.st==='rec')sw=1-.15*Math.max(0,1-e.t/.3);
 const cx=gx+jx,by=gy-z-bob;
 for(const s of[-1,1])el(cx+s*4+Math.sin(ph+(s>0?0:PI_))*1.5*wd,gy-z-1,3.2,2,'#a8774e');
 el(cx,by-8,7,8,grad(cx-5,by-14,cx+5,by,'#fbf5ea','#dcbc8c'));
 pxEyes(cx,by-7,e.face,2.5,3.2,'#4a3424','#2a1a24',e.st==='dead');
 const cy=by-17-(sw-1)*4,rx=14*sw,ry=8*sw;let c0='#ff8a9a',c1='#9a2a3c';if(e.st==='wind'&&Math.sin(T*30)>0){c0='#fff0b0';c1='#e8963a';}
 el(cx,cy,rx,ry,grad(cx-8,cy-8,cx+8,cy+6,c0,c1));
 if(!CO){ctx.fillStyle='rgba(42,26,36,.35)';ctx.fillRect(cx-rx+3,cy+ry-3,rx*2-6,2);for(const[a,b,r]of[[-6,-3,2.4],[3,-5,2],[7,0,1.8],[-1,1,1.6],[-9,1,1.4]])el(cx+a*sw,cy+b*sw,r*sw,r*.8*sw,'#fbf5ea');}}
// 가시 덩굴: 흙 둔덕에 뿌리박은 덩굴 셋 + 꽃봉오리 머리(쏠 때 벌어짐, 휘감을 때 덩굴이 바깥으로)
function drawVine(e){const[gx,gy]=iso(e.x,e.y,0),cx=gx+(e.stun>0?Math.sin(T*60)*1.2:0),by=gy;let op=0;if(e.st==='wind')op=Math.min(1,e.t/.3);else if(e.st==='wW')op=-Math.min(1,e.t/.2)*.6;
 const wh=e.st==='rec'&&e.wh>0?Math.max(0,1-e.t/.25):e.st==='wW'?Math.min(1,e.t/.48)*-.3:0;
 el(cx,by-2,13,5,'#5a3a24');if(!CO)el(cx-2,by-3.5,8,2.5,'#7a5636');
 ctx.lineCap='round';for(let i=0;i<3;i++){const a=(i-1)*.9+Math.sin(T*2+e.seed+i)*.15,R_=7+wh*12,x1=cx+Math.sin(a)*R_*1.3,y1=by-11-Math.cos(a)*4,x2=cx+Math.sin(a)*R_*.45,y2=by-23-i*1.5;
  ctx.strokeStyle=CO||'#2f6a2a';ctx.lineWidth=4.2;ctx.beginPath();ctx.moveTo(cx+(i-1)*3,by-2);ctx.quadraticCurveTo(x1,y1,x2,y2);ctx.stroke();
  if(!CO){ctx.strokeStyle='#6aa84a';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(cx+(i-1)*3,by-3);ctx.quadraticCurveTo(x1,y1-1,x2,y2);ctx.stroke();ctx.fillStyle='#e6ecf7';ctx.fillRect(Math.round(x1)-1,Math.round(y1)-1,2,2);}}
 const hx=cx,hy=by-31+Math.sin(T*2.4+e.seed)*1.5;
 for(let i=0;i<5;i++){const a=i/5*TAU-PI_/2,o=5+op*4;el(hx+Math.cos(a)*o,hy+Math.sin(a)*o*.8,5+op*1.5,4.2+op,i%2?'#e0607a':'#f4a6b8');}
 el(hx,hy,6,5.6,grad(hx-4,hy-4,hx+4,hy+4,'#ffd0a0','#c4475f'));
 pxEyes(hx,hy,e.face,1.6,2.6,e.st==='wind'?'#ffffff':'#2a1a24','#5c1a2a',e.st==='dead');}
// 방패병: 강철 갑옷·진홍 띠·깃털 투구(눈 틈 빛) + 앞에 든 큰 방패(앞을 보면 몸 앞, 뒤를 보면 몸 뒤)
function drawSoldier(e){const[gx,gy]=iso(e.x,e.y,0),dx=Math.cos(e.face),dy=Math.sin(e.face),[fsx,fsy]=scrDir(e.face),sp=scrDir(e.face+Math.PI/2),z=e.z,walk=Math.hypot(e.vx,e.vy)>.3?1:0,ph=T*9+e.seed;
 let lean=0,jx=e.stun>0?Math.sin(T*60)*1.3:0,sh=.42,shz=16;
 if(e.st==='wind'){lean=-3*eOut(Math.min(1,e.t/.4));sh=.3;}else if(e.st==='swing'){lean=7;sh=.7;}else if(e.st==='chW'){lean=-2;jx+=Math.sin(T*50)*.8;}else if(e.st==='rush'){lean=8;sh=.56;}else if(e.st==='rec'){lean=2;sh=.18;shz=9;}
 const lx=fsx*lean+jx,ly=fsy*lean*.5,bob=walk?Math.abs(Math.sin(ph))*1.6:Math.sin(T*2.2+e.seed)*.6;
 for(const s of[1,-1]){const w_=Math.sin(ph+(s>0?0:PI_))*.12*walk,f=iso(e.x-dy*.12*s+dx*w_,e.y+dx*.12*s+dy*w_,z);el(f[0]+lx*.3,f[1]-2,4.6,3.2,'#2f3050');}
 const bx=gx+lx,by=gy-z-15-bob+ly,hx=bx+fsx*1.2,hy=by-14,s0=iso(e.x+dx*sh,e.y+dy*sh,z+shz);s0[0]+=lx;s0[1]+=ly-bob;
 const shield=()=>{const w=9,h=12,px_=sp[0]*w,py_=sp[1]*w*.5,q=[[s0[0]-px_,s0[1]-h-py_],[s0[0]+px_,s0[1]-h+py_],[s0[0]+px_*.9,s0[1]+4+py_],[s0[0],s0[1]+h*.8],[s0[0]-px_*.9,s0[1]+4-py_]];
  const path=o=>{ctx.beginPath();q.forEach((p,i)=>{const X=p[0]+Math.sign(p[0]-s0[0])*o,Y=p[1]+Math.sign(p[1]-s0[1])*o;i?ctx.lineTo(X,Y):ctx.moveTo(X,Y);});ctx.closePath();};
  ctx.fillStyle=CO||'#3b3e62';path(1.6);ctx.fill();ctx.fillStyle=CO||grad(s0[0]-6,s0[1]-12,s0[0]+6,s0[1]+8,'#e6ecf7','#7480a8');path(0);ctx.fill();
  if(!CO&&Math.abs(sp[0])>.35){ctx.fillStyle='#e8bb55';ctx.fillRect(s0[0]-1,s0[1]-9,2,12);ctx.fillRect(s0[0]-4,s0[1]-5,8,2);}};
 const front=fsy>-.25;if(!front)shield();
 el(bx,by,10.5,10.5,grad(bx-7,by-8,bx+7,by+9,'#b9c4de','#4a5078'));if(!CO)el(bx,by+5,9.5,3,'#9a2a3c');
 el(hx,hy,8.5,8,grad(hx-6,hy-6,hx+6,hy+6,'#e6ecf7','#5d6590'));
 if(!CO&&fsy>-.4){const vx=hx+fsx*3,vy=hy+1+fsy;ctx.fillStyle='#2a1a24';ctx.fillRect(vx-5,vy-1,10,2.6);ctx.fillStyle=e.st==='wind'||e.st==='chW'?'#ff7a7a':'#ffc85a';ctx.fillRect(vx-3,vy-.4,2,1.4);ctx.fillRect(vx+1,vy-.4,2,1.4);}
 ctx.fillStyle=CO||'#e0475f';ctx.beginPath();ctx.moveTo(hx-fsx*2,hy-7);ctx.quadraticCurveTo(hx-fsx*9,hy-17,hx-fsx*12-2,hy-5);ctx.lineTo(hx-fsx*4,hy-5);ctx.fill();
 if(front)shield();}
// 석궁병: 초록 망토·두건 + 활(조준 땐 시위를 당김)
function drawArcher(e){const[gx,gy]=iso(e.x,e.y,0),dx=Math.cos(e.face),dy=Math.sin(e.face),[fsx,fsy]=scrDir(e.face),z=e.z,walk=Math.hypot(e.vx,e.vy)>.3?1:0,ph=T*10+e.seed;
 const jx=e.stun>0?Math.sin(T*60)*1.3:0,aim=e.st==='wind'?Math.min(1,e.t/.3):0,bob=walk?Math.abs(Math.sin(ph))*1.8:Math.sin(T*2.4+e.seed);
 for(const s of[1,-1]){const w_=Math.sin(ph+(s>0?0:PI_))*.12*walk,f=iso(e.x-dy*.1*s+dx*w_,e.y+dx*.1*s+dy*w_,z);el(f[0],f[1]-2,4,3,'#4a3424');}
 const bx=gx+jx,by=gy-z-13-bob,hx=bx+fsx*1.5,hy=by-14,hs=iso(e.x+dx*.32,e.y+dy*.32,z+18);hs[0]+=jx;hs[1]-=bob;
 const bow=()=>{const sp=scrDir(e.face+Math.PI/2),a=[hs[0]+sp[0]*9,hs[1]+sp[1]*4.5-8],b=[hs[0]-sp[0]*9,hs[1]-sp[1]*4.5+6],c=[hs[0]+fsx*6,hs[1]+fsy*3-1];
  ctx.strokeStyle=CO||'#7a5636';ctx.lineWidth=2.6;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.quadraticCurveTo(c[0],c[1],b[0],b[1]);ctx.stroke();
  const m=[hs[0]-fsx*aim*5,hs[1]-fsy*aim*2.5];ctx.strokeStyle=CO||'#f2e7d6';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(m[0],m[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
  if(aim>0&&!CO)ln(m,[hs[0]+fsx*9,hs[1]+fsy*4.5],1.6,'#b9c4de');};
 const behind=fsy<-.25;if(behind)bow();
 ctx.fillStyle=CO||grad(bx-10,by-12,bx+10,by+10,'#8fb06a','#2b4a2a');ctx.beginPath();ctx.moveTo(bx-11,by+9);ctx.quadraticCurveTo(bx-12,by-8,bx-6,by-12);ctx.lineTo(bx+6,by-12);ctx.quadraticCurveTo(bx+12,by-8,bx+11,by+9);ctx.quadraticCurveTo(bx,by+12,bx-11,by+9);ctx.fill();
 if(!CO){ctx.fillStyle='#7a5636';ctx.fillRect(bx-9,by+1,18,2);}
 el(hx,hy,8.5,8.5,grad(hx-6,hy-7,hx+6,hy+7,'#8fb06a','#2f5a2a'));
 if(fsy>-.4){el(hx+fsx*2.5,hy+2+fsy,5.4,4.4,'#f0cba8');pxEyes(hx+fsx*.5,hy+2,e.face,2,2.4,e.st==='wind'?'#ff7a7a':'#2f7fa8','#1d1b2e',e.st==='dead');}
 if(!behind)bow();}
// 슈퍼아머 표시: 정예(항상) · 보스(공격하는 동안)
function superA(e){if(e.poise!==2||e.dead||e.st==='drop')return false;if(e.type!=='boss')return true;return !['chase','kSwR','kSlR','kThR','kWvR','kSgR','kGdR','kRnR','kBl','kBlR','twR','tcR','tlR','toR','tsR','tuR','trR','rt','rtE','dizzy','intro','thR','slamR','chR','swR','qkR','spR','rfR','lpR','tpE','tp'].includes(e.st);}
const DRAWE={slime:drawSlime,grunt:drawGrunt,caster:drawCaster,boss:drawBoss,dummy:drawDummy,bat:drawBat,wolf:drawWolf,shroom:drawShroom,vine:drawVine,knight:drawSoldier,archer:drawArcher,rose:drawRose,larmor:drawLarmor,garg:drawGarg,mage:drawMage,hound:drawWolf};
const HBH={dummy:60,caster:54,grunt:46,slime:34,bat:54,wolf:34,shroom:42,vine:50,knight:52,archer:48,rose:44,larmor:56,garg:44,mage:54,hound:34};
function drawEnemy(e){
 if(e.flash>0)CO=CH?`rgb(${tintW(KF().b,.6)})`:'#ffffff'; // 27차: 맞은 번쩍임에 키트 색을 옅게
 if(e.st==='drop'&&e.z>0){shadow(e.x,e.y,e.r*1.3,0,.45*(1-e.z/300));}
 if(e.elite&&!e.dead&&e.st!=='drop'){gpBegin(0);const pu=.5+.5*Math.sin(T*4+e.seed);ctx.strokeStyle=`rgba(255,200,90,${.45+.3*pu})`;ctx.lineWidth=.05;ctx.beginPath();ctx.arc(e.x,e.y,e.r+.22+.04*pu,0,TAU);ctx.stroke();
  ctx.fillStyle=`rgba(255,190,80,${.1+.06*pu})`;ctx.beginPath();ctx.arc(e.x,e.y,e.r+.2,0,TAU);ctx.fill();ctx.restore();}
 if(e.sc){const[gx,gy]=iso(e.x,e.y,0);ctx.save();ctx.translate(gx,gy);ctx.scale(e.sc,e.sc);ctx.translate(-gx,-gy);(DRAWE[e.type]||drawSlime)(e);ctx.restore();}else
 (DRAWE[e.type]||drawSlime)(e);
 CO=null;
 if(e.king&&!e.dead){const[gx,gy]=iso(e.x,e.y,e.z);const w=40,y=gy-34*e.sc;ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(gx-w/2-1,y-1,w+2,5);ctx.fillStyle='#7fd8b0';ctx.fillRect(gx-w/2,y,w*Math.max(0,e.hp/e.max),3);
  const cx=Math.round(gx),cy=Math.round(gy-26*e.sc+Math.sin(T*3)*1);ctx.fillStyle='#2a1a24';ctx.fillRect(cx-8,cy-2,17,9);ctx.fillStyle='#e8bb55';ctx.fillRect(cx-7,cy+2,15,4);ctx.fillRect(cx-7,cy-1,3,3);ctx.fillRect(cx-1,cy-2,3,4);ctx.fillRect(cx+5,cy-1,3,3);ctx.fillStyle='#e0475f';ctx.fillRect(cx,cy+3,1,2);}
 if(e.elite&&e.type!=='boss'){const[gx,gy]=iso(e.x,e.y,e.z);const w=30,y=gy-(HBH[e.type]||40);ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(gx-w/2-1,y-1,w+2,5);ctx.fillStyle='#ffc85a';ctx.fillRect(gx-w/2,y,w*Math.max(0,e.hp/e.max),3);
  const cx=Math.round(gx),cy=Math.round(y-9+Math.sin(T*3+e.seed));ctx.fillStyle='#2a1a24';ctx.fillRect(cx-6,cy-1,13,8);ctx.fillStyle='#e8bb55';ctx.fillRect(cx-5,cy+2,11,4);ctx.fillRect(cx-5,cy,2,2);ctx.fillRect(cx-1,cy-1,3,3);ctx.fillRect(cx+4,cy,2,2);
  ctx.fillStyle='#fff0b0';ctx.fillRect(cx-5,cy+2,11,1);ctx.fillStyle='#e0475f';ctx.fillRect(cx,cy+3,1,2);}
 else if(e.hp<e.max&&e.type!=='boss'){const[gx,gy]=iso(e.x,e.y,e.z);const w=26,y=gy-(HBH[e.type]||40);ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(gx-w/2-1,y-1,w+2,5);ctx.fillStyle='#ff5a5f';ctx.fillRect(gx-w/2,y,w*Math.max(0,e.hp/e.max),3);}
}

// ================= 지면 이펙트 =================
function drawTG(g){
 if(g.wk)return; // 30차: 일반 몬스터 근거리 약공격은 예고를 안 그림(판정·시간은 그대로)
 if(g.type==='spawn'){const k=clamp(g.t/g.dur,0,1);if(g.t<0)return;gpBegin(0);ctx.strokeStyle=`rgba(190,120,255,${.4+.5*k})`;ctx.lineWidth=.05;ctx.beginPath();ctx.arc(g.x,g.y,g.r*(1.4-.4*k),0,TAU);ctx.stroke();
  ctx.fillStyle=`rgba(160,90,255,${.18*k})`;ctx.beginPath();ctx.arc(g.x,g.y,g.r*k,0,TAU);ctx.fill();
  for(let i=0;i<6;i++){const a=i/6*TAU+T*2;ctx.fillStyle=`rgba(220,180,255,${k})`;ctx.fillRect(g.x+Math.cos(a)*g.r*1.2-.04,g.y+Math.sin(a)*g.r*1.2-.04,.08,.08);}ctx.restore();return;}
 const k=clamp(g.t/g.dur,0,1),ally=g.ally,cs=ally?'127,216,255':'255,70,60',flash=k>=1?1:0;
 gpBegin(0);ctx.lineWidth=.045;ctx.strokeStyle=`rgba(${cs},${.75+flash*.25})`;ctx.fillStyle=`rgba(${cs},${ally?.08:.13})`;
 if(g.type==='circle'){ctx.beginPath();ctx.arc(g.x,g.y,g.r,0,TAU);ctx.fill();ctx.stroke();ctx.fillStyle=`rgba(${cs},${ally?.18:.3+.25*flash})`;ctx.beginPath();ctx.arc(g.x,g.y,g.r*k,0,TAU);ctx.fill();}
 else if(g.type==='sector'){const pth=r=>{ctx.beginPath();ctx.moveTo(g.x,g.y);ctx.arc(g.x,g.y,r,g.face-g.arc,g.face+g.arc);ctx.closePath();};pth(g.r);ctx.fill();ctx.stroke();ctx.fillStyle=`rgba(${cs},${.32+.25*flash})`;pth(g.r*k);ctx.fill();}
 else if(g.type==='rect'){const w=g.x1-g.x0,h=g.y1-g.y0;ctx.fillRect(g.x0,g.y0,w,h);ctx.strokeRect(g.x0,g.y0,w,h);ctx.fillStyle=`rgba(${cs},${.3+.25*flash})`;ctx.fillRect(g.x0+w*(1-k)/2,g.y0+h*(1-k)/2,w*k,h*k);}
 else if(g.type==='line'){ctx.translate(g.x,g.y);ctx.rotate(g.face);ctx.fillRect(0,-g.w/2,g.len,g.w);ctx.strokeRect(0,-g.w/2,g.len,g.w);ctx.fillStyle=`rgba(${cs},${.32+.25*flash})`;ctx.fillRect(0,-g.w/2*k,g.len*eOut(k),g.w*k);}
 ctx.restore();
}
function drawGroundFX(f){
 if(f.t<0)return;const k=clamp(f.t/f.dur,0,1);
 if(f.k==='bind'){gpBegin(0);const r=f.R*lerp(1.25,.9,eOut(k)),a=1-eIn(k);ctx.lineWidth=.06;ctx.setLineDash([.32,.14]);ctx.lineDashOffset=-f.t*3;ctx.strokeStyle=`rgba(198,176,242,${.9*a})`;ctx.beginPath();ctx.arc(f.x,f.y,r,0,TAU);ctx.stroke();
  ctx.lineDashOffset=f.t*4;ctx.strokeStyle=`rgba(122,86,54,${.9*a})`;ctx.beginPath();ctx.arc(f.x,f.y,r*.82,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.restore();return;}
 if(f.k==='scratch'){gpBegin(0);const dx=Math.cos(f.face),dy=Math.sin(f.face),px=-dy,py=dx;ctx.strokeStyle=`rgba(42,26,36,${.55*(1-eIn(k))})`;ctx.lineWidth=.035;ctx.lineCap='round';ctx.beginPath();
  for(let i=-1;i<=1;i++){const o=i*.07+Math.sin(f.seed+i)*.02,L=.35+.1*Math.cos(f.seed*3+i);ctx.moveTo(f.x+px*o-dx*.05,f.y+py*o-dy*.05);ctx.lineTo(f.x+px*o+dx*L,f.y+py*o+dy*L);}ctx.stroke();ctx.restore();return;}
 if(f.k==='ring'){gpBegin(0);ctx.strokeStyle=`rgba(${f.c},${(1-k)*.9})`;ctx.lineWidth=.04+.22*(1-k);ctx.beginPath();ctx.arc(f.x,f.y,Math.max(.01,f.R*eOut(k)),0,TAU);ctx.stroke();ctx.fillStyle=`rgba(${f.c},${(1-k)*.12})`;ctx.fill();ctx.restore();}
 else if(f.k==='crack'){gpBegin(0);let s=f.seed;const R=()=>{s=(s*9301+49297)%233280;return s/233280;};ctx.strokeStyle=`rgba(10,10,20,${.75*(1-eIn(k))})`;ctx.lineWidth=.05;ctx.lineCap='round';
  for(let i=0;i<9;i++){let a=i/9*TAU+R()*.5,x=f.x,y=f.y,r=0;ctx.beginPath();ctx.moveTo(x,y);while(r<f.R*(.6+R()*.5)){r+=.25;a+=R()*.6-.3;x=f.x+Math.cos(a)*r;y=f.y+Math.sin(a)*r;ctx.lineTo(x,y);}ctx.stroke();}
  ctx.strokeStyle=`rgba(127,216,255,${.35*(1-k)})`;ctx.lineWidth=.02;ctx.stroke();ctx.restore();}
}
function drawPortal(){
 const p=G.portal;if(!p)return;const k=clamp(p.t/.5,0,1);
 gpBegin(0);ctx.lineWidth=.06;ctx.strokeStyle=`rgba(127,216,255,${.9*k})`;ctx.beginPath();ctx.arc(p.x,p.y,.62*eOut(k),0,TAU);ctx.stroke();
 ctx.setLineDash([.25,.18]);ctx.lineDashOffset=-T*.8;ctx.beginPath();ctx.arc(p.x,p.y,.9*eOut(k),0,TAU);ctx.stroke();ctx.setLineDash([]);
 const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,.6);g.addColorStop(0,`rgba(180,240,255,${.55*k})`);g.addColorStop(1,'rgba(127,216,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,.6,0,TAU);ctx.fill();ctx.restore();
}
function drawPortalBeam(){
 const p=G.portal;if(!p)return;const k=clamp(p.t/.5,0,1),[sx,sy]=iso(p.x,p.y,0);
 ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createLinearGradient(0,sy,0,sy-170);g.addColorStop(0,`rgba(127,216,255,${.45*k})`);g.addColorStop(1,'rgba(127,216,255,0)');ctx.fillStyle=g;const w=22+Math.sin(T*4)*2;ctx.fillRect(sx-w,sy-170,w*2,170);ctx.restore();
}
function tintW(c,k){const q=c.split(',').map(Number);return q.map(v=>Math.round(v+(255-v)*k)).join(',');}
// 27차: 찌르기(좌우 폭이 거의 없는 일반 공격)는 송곳처럼 끝이 뾰족한 궤적
function drawThrust(f,head,fade){const K=KF(),a=f.face+((f.h0||0)+(f.h1||0))/2,ca=Math.cos(a),sa=Math.sin(a),px=-sa,py=ca,L=f.R*(.5+.62*head),r0=f.R*.18,z=f.z+(f.e0||0)*10;
 const P3=(d,w)=>iso(f.x+ca*d+px*w,f.y+sa*d+py*w,z),poly=(w,d0,c)=>{const A=P3(d0,w),B=P3(L,0),C=P3(d0,-w),M=P3(d0-w*1.4,0);ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(M[0],M[1]);ctx.lineTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.lineTo(C[0],C[1]);ctx.closePath();ctx.fill();};
 ctx.save();poly(.2,r0,`rgba(${K.c},${.55*fade})`);ctx.globalCompositeOperation='lighter';poly(.12,r0+.1,`rgba(${K.b},${.6*fade})`);poly(.05,r0+.25,`rgba(${K.a},${.7*fade})`);
 const T0=P3(L,0),T1=P3(L*.55,0);ctx.strokeStyle=`rgba(${tintW(K.a,.4)},${.9*fade})`;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(T1[0],T1[1]);ctx.lineTo(T0[0],T0[1]);ctx.stroke();
 if(head>.6){const g=(head-.6)/.4*fade;ctx.fillStyle=`rgba(${tintW(K.a,.5)},${g})`;ctx.fillRect(Math.round(T0[0])-2,Math.round(T0[1]),5,1);ctx.fillRect(Math.round(T0[0]),Math.round(T0[1])-2,1,5);}
 ctx.restore();}
function drawSlash(f){
 const act=f.act,t=f.t,head=eOut(clamp(t/act,0,1)),fade=t>act?1-clamp((t-act)/.2,0,1):1;if(fade<=0)return;
 if(f.own===P&&CH&&!f.over&&Math.abs((f.h1||0)-(f.h0||0))<.3){drawThrust(f,head,fade);return;}
 const tail=Math.max(0,head-.8-(t>act?(t-act)/.2*.3:0));
 const N=16,outer=[],inner=[],mid=[];
 const pt=(k,R)=>{if(f.over){const e=lerp(f.e0,f.e1,k),hr=Math.cos(e)*R;return iso(f.x+Math.cos(f.face)*hr,f.y+Math.sin(f.face)*hr,f.z+Math.sin(e)*R*ZU);}const a=f.face+lerp(f.h0,f.h1,k);return iso(f.x+Math.cos(a)*R,f.y+Math.sin(a)*R,f.z+lerp(f.e0||0,f.e1||0,k)*10);};
 for(let i=0;i<=N;i++){const k=lerp(tail,head,i/N),w=i/N;outer.push(pt(k,f.R));inner.push(pt(k,f.R*(1-.5*w)));mid.push(pt(k,f.R*(1-.17*w)));}
 ctx.save();ctx.globalCompositeOperation='lighter';
 const band=(A,B,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(A[0][0],A[0][1]);for(const q of A)ctx.lineTo(q[0],q[1]);for(let i=B.length-1;i>=0;i--)ctx.lineTo(B[i][0],B[i][1]);ctx.closePath();ctx.fill();};
 const ge=f.own===P&&GE,col=ge?GE.fx:f.col;
 if(f.own===P&&CH){const K=KF(),core=[];for(let i=0;i<=N;i++)core.push(pt(lerp(tail,head,i/N),f.R*(1-.08*(i/N))));
  ctx.globalCompositeOperation='source-over';ctx.strokeStyle=`rgba(${K.c},${.6*fade})`;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(outer[0][0],outer[0][1]);for(const q of outer)ctx.lineTo(q[0],q[1]);ctx.stroke();ctx.globalCompositeOperation='lighter';
  ctx.globalCompositeOperation='source-over';band(outer,inner,`rgba(${K.c},${(f.hv?.5:.4)*fade})`);band(outer,mid,`rgba(${K.b},${(f.hv?.62:.52)*fade})`);ctx.globalCompositeOperation='lighter';band(outer,core,`rgba(${K.a},${.4*fade})`);kDither(outer,inner,N,fade,K.b);} // 27차: 키트 색이 더 보이게(덧셈 줄임)
 else{band(outer,inner,`rgba(${col},${.45*fade})`);band(outer,mid,`rgba(255,255,255,${.38*fade})`);}
 if(ge&&GE.t>=2){ctx.strokeStyle=`rgba(${GE.fx},${.8*fade})`;ctx.lineWidth=GE.t>=3?4:2.6;ctx.beginPath();ctx.moveTo(outer[0][0],outer[0][1]);for(const q of outer)ctx.lineTo(q[0],q[1]);ctx.stroke();
  if(GE.t>=3){for(let i=2;i<=N;i+=3){const q=outer[i],a=(Math.sin(T*30+i)*.5+.5)*fade;if(a<.4)continue;ctx.fillStyle=`rgba(255,255,255,${a})`;ctx.fillRect(Math.round(q[0]),Math.round(q[1])-2,1,5);ctx.fillRect(Math.round(q[0])-2,Math.round(q[1]),5,1);}}}
 ctx.strokeStyle=f.own===P&&CH?`rgba(${tintW(KF().a,.35)},${.85*fade})`:`rgba(255,255,255,${.9*fade})`;ctx.lineWidth=f.own===P&&CH?1.5:2.2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(outer[Math.floor(N*.3)][0],outer[Math.floor(N*.3)][1]);for(let i=Math.floor(N*.3);i<=N;i++)ctx.lineTo(outer[i][0],outer[i][1]);ctx.stroke();
 ctx.restore();
}
function drawParticle(f){
 const k=clamp(f.t/f.dur,0,1),[sx,sy]=iso(f.x,f.y,f.z);
 if(f.kind==='dust'){ctx.fillStyle=`rgba(170,175,200,${.35*(1-k)})`;const r=f.s*(.6+k);ctx.beginPath();ctx.arc(sx,sy,r,0,TAU);ctx.fill();}
 else if(f.kind==='spark'){const[ex,ey]=iso(f.x-f.vx*.03,f.y-f.vy*.03,f.z-f.vz*.03);ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgba(${f.c},${1-k})`;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(ex,ey);ctx.stroke();ctx.restore();}
 else if(f.kind==='mote'){ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(${f.c},${.85*(1-k)})`;const r=f.s*(1-k*.4);ctx.fillRect(sx-r/2,sy-r/2,r,r);ctx.restore();}
 else if(f.kind==='tw'){ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(${f.c},${1-k})`;const r=f.s*(1-k*.5);ctx.fillRect(sx-r,sy-r*.3,r*2,r*.6);ctx.fillRect(sx-r*.3,sy-r,r*.6,r*2);ctx.restore();}
 else if(f.kind==='leaf'){const sw=Math.sin(f.t*3+f.ph)*4,a=k>.8?(1-k)/.2:1,fl=Math.sin(f.t*5+f.ph)>0;ctx.globalAlpha=a;ctx.fillStyle=f.c;if(f.z>1){const[gx,gy]=iso(f.x,f.y,0);ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(gx+sw-1,gy-.5,2,1);ctx.fillStyle=f.c;}ctx.fillRect(sx+sw-(fl?1.5:.8),sy-.8,fl?3:1.6,1.6);ctx.globalAlpha=1;}
 else if(f.kind==='ink'){ctx.fillStyle=`rgba(${f.c},${.55*(1-k)})`;ctx.beginPath();ctx.arc(sx,sy,f.s*(.5+k*.8),0,TAU);ctx.fill();}
 else if(f.kind==='glow'){ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(${f.c},${.7*(1-k)})`;ctx.beginPath();ctx.arc(sx,sy,f.s*(1-k*.5),0,TAU);ctx.fill();ctx.restore();}
 else if(f.kind==='px4'){const ramp=[f.c,'255,255,255','255,240,170',f.c],c=ramp[Math.floor(f.t*20+(f.ph||0))%4],a=1-k,s=Math.max(1,(f.s||3)*(1-k*.6));ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(${c},${a})`;ctx.fillRect(sx-s,sy-.5,s*2,1.2);ctx.fillRect(sx-.6,sy-s,1.2,s*2);ctx.fillStyle=`rgba(255,255,255,${a})`;ctx.fillRect(sx-.8,sy-.8,1.6,1.6);ctx.restore();}
 else if(f.kind==='shard'){const s=f.s*(1-k*.4),a=1-k;ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(${f.c},${a})`;ctx.translate(sx,sy);ctx.rotate(f.rot+(f.z>1?f.t*14:0));ctx.fillRect(-s,-s*.35,s*2,s*.7);ctx.fillStyle=`rgba(255,255,255,${a*.8})`;ctx.fillRect(-s*.4,-.4,s*.8,.8);ctx.restore();}
 else if(f.kind==='streak'){const[ex,ey]=iso(f.x-f.vx*.05,f.y-f.vy*.05,f.z-f.vz*.05);ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgba(${f.c},${.9*(1-k)})`;ctx.lineWidth=1.6*(1-k)+.6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(ex,ey);ctx.stroke();ctx.restore();}
 else if(f.kind==='cres'){const s=f.s*(1-k*.3);ctx.save();ctx.globalCompositeOperation='lighter';ctx.translate(sx,sy);ctx.rotate(f.rot+f.t*9);ctx.strokeStyle=`rgba(${f.c},${1-k})`;ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(0,0,s,-1.2,1.2);ctx.stroke();ctx.restore();}
 else if(f.kind==='feath'||f.kind==='petal'){const sw=Math.sin(f.t*(f.kind==='feath'?4:6)+f.ph)*3,a=k>.75?(1-k)/.25:1,fl=Math.cos(f.t*7+f.ph);ctx.globalAlpha=a;if(f.z>1){const[gx,gy]=iso(f.x,f.y,0);ctx.fillStyle='rgba(0,0,0,.16)';ctx.fillRect(gx+sw-1,gy-.5,2,1);}
  ctx.fillStyle=`rgb(${f.c})`;if(f.kind==='feath'){ctx.save();ctx.translate(sx+sw,sy);ctx.rotate(Math.sin(f.t*3+f.ph)*.8);ctx.fillRect(-3,-.8,6,1.6);ctx.fillStyle='rgba(255,255,255,.9)';ctx.fillRect(-3,-.25,5,.5);ctx.restore();}else{const w=(f.big?3.2:2.4)*Math.abs(fl)+.8;ctx.fillRect(sx+sw-w/2,sy-1,w,f.big?2.4:2);}ctx.globalAlpha=1;}
 else if(f.kind==='case'){if(f.z>1){const[gx,gy]=iso(f.x,f.y,0);ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(gx-1,gy-.5,2,1);}ctx.globalAlpha=k>.8?(1-k)/.2:1;ctx.save();ctx.translate(sx,sy);ctx.rotate(f.z>1?f.rot+f.t*22:f.rot);ctx.fillStyle=`rgb(${f.c})`;ctx.fillRect(-1.6,-.9,3.2,1.8);ctx.fillStyle='#fff0b0';ctx.fillRect(-1.6,-.9,1,1.8);ctx.restore();ctx.globalAlpha=1;}
 else if(f.kind==='bfly'){const fl=Math.abs(Math.sin(f.t*18+f.ph)),x=sx+Math.sin(f.t*3+f.ph)*4,y=sy+Math.cos(f.t*2.3+f.ph)*2,w=2.6*fl+.6;ctx.globalAlpha=k>.7?(1-k)/.3:1;ctx.fillStyle=`rgb(${f.c})`;ctx.fillRect(x-w-.5,y-1.5,w,2.4);ctx.fillRect(x+.5,y-1.5,w,2.4);ctx.fillStyle='#ffffff';ctx.fillRect(x-.5,y-1.5,1,2.6);ctx.globalAlpha=1;}
 else if(f.kind==='drop'){ctx.fillStyle=`rgba(${f.c},${1-k})`;ctx.fillRect(sx-1,sy-1.5,2,f.z>1?3:1.4);}
 else if(f.kind==='rock'||f.kind==='chunk'){if(f.z>1){const[gx,gy]=iso(f.x,f.y,0);ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(gx-f.s/2,gy-1,f.s,2);}ctx.globalAlpha=k>.7?(1-k)/.3:1;ctx.fillStyle=f.c;ctx.fillRect(sx-f.s/2,sy-f.s/2,f.s,f.s);ctx.globalAlpha=1;}
}
// 바위 가시(돌 간수): 솟구쳤다가 가라앉는 돌 조각 3개
function drawSpike(f){const t=f.t,h=t<.08?eOut(t/.08):t<.42?1:1-eIn(clamp((t-.42)/.2,0,1)),[gx,gy]=iso(f.x,f.y,0);if(h<=0)return;
 if(f.th){SS.draw('tthorn',f.x,f.y,-34*(1-h),f.seed);if(t<.1){ctx.fillStyle='rgba(255,190,200,.8)';ctx.fillRect(gx-1,gy-30*h,2,2);}return;} // 23차: 가시 간수는 복셀 가시 덤불
 const sh=[[-7,0,30,6],[0,-2,42,7],[7,1,26,5]];ctx.save();
 for(let i=0;i<3;i++){const[ox,oy,H,w]=sh[(i+Math.floor(f.seed))%3],x=gx+ox,y=gy+oy*.5,top=y-H*h,lean=(i-1)*3;
  ctx.fillStyle='#4e4560';ctx.beginPath();ctx.moveTo(x-w,y);ctx.lineTo(x+lean,top);ctx.lineTo(x+w,y);ctx.closePath();ctx.fill();
  ctx.fillStyle='#b4aac0';ctx.beginPath();ctx.moveTo(x-w,y);ctx.lineTo(x+lean,top);ctx.lineTo(x+lean*.3,y);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#2a1a24';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x-w,y);ctx.lineTo(x+lean,top);ctx.lineTo(x+w,y);ctx.stroke();
  if(t<.12){ctx.fillStyle='rgba(255,190,140,.8)';ctx.fillRect(x+lean-1,top-1,2,2);}}
 ctx.restore();}
function drawQring(b){const k=b.R/b.max;gpBegin(0);ctx.lineWidth=b.w*.55;ctx.strokeStyle=b.th?`rgba(70,150,80,${.8*(1-k*.6)})`:`rgba(255,150,90,${.75*(1-k*.6)})`;ctx.beginPath();ctx.arc(b.x,b.y,b.R,0,TAU);ctx.stroke();ctx.lineWidth=b.w*.18;ctx.strokeStyle=`rgba(255,236,190,${.9*(1-k*.5)})`;ctx.beginPath();ctx.arc(b.x,b.y,b.R,0,TAU);ctx.stroke();ctx.restore();}
function drawProj(b){if(b.type==='shot'&&b.look==='wisp'){shadow(b.x,b.y,.1,b.z,.25);wispD(b.x,b.y,b.z,b.vx,b.vy,b.r/.24*(b.back?.8:1),1,b.ph);return;}if(b.type==='shot'&&GE&&!CO)shotGlow(b);if(b.type==='shot'&&kProj(b))return;
 if(b.type==='orb'){shadow(b.x,b.y,.14,b.z,.35);const[sx,sy]=iso(b.x,b.y,b.z);ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(sx,sy,0,sx,sy,16);g.addColorStop(0,'rgba(230,200,255,1)');g.addColorStop(.4,'rgba(170,110,255,.7)');g.addColorStop(1,'rgba(120,60,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,16,0,TAU);ctx.fill();ctx.restore();el(sx,sy,4.5,4.5,'#fff');}
 else if(b.type==='rock'){shadow(b.x,b.y,.3*clamp(1.4-b.z/300,.4,1),Math.min(b.z,200),.45);SS.draw(b.seed?'tseed':'rock',b.x,b.y,b.z-13,b.t*7);}
 else if(b.type==='qring'){}
 else if(b.type==='fire'){const[sx,sy]=iso(b.x,b.y,0),k=Math.min(1,b.life/.5);ctx.globalAlpha=.85*k;el(sx,sy,12,7,'rgba(90,30,20,.5)');
  for(let i=0;i<3;i++){const f=Math.sin(T*14+i*2.1+b.x*7)*2,x=sx+(i-1)*6,h=7+f+(i===1?3:0);el(x,sy-h*.5,3.2,h*.6,'#e8963a');el(x,sy-h*.4,1.8,h*.35,'#ffe08a');}ctx.globalAlpha=1;}
 else if(b.type==='seek'){const[sx,sy]=iso(b.x,b.y,b.z);ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(sx,sy,0,sx,sy,11);g.addColorStop(0,'rgba(220,245,255,1)');g.addColorStop(1,'rgba(90,170,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,11,0,TAU);ctx.fill();ctx.restore();el(sx,sy,3,3,'#e6f6ff');}
 else if(b.type==='mine'){const[sx,sy]=iso(b.x,b.y,0);el(sx,sy,8,5.5,'#2a1a24');el(sx,sy-1,6.5,4.2,'#5d6590');if(b.t>=b.arm&&Math.sin(T*10)>0)el(sx,sy-2,2,1.6,'#ff5a5a');}
 else if(b.type==='bshot')drawBShot(b);
 else if(b.type==='thorn'||b.type==='arrow'){shadow(b.x,b.y,.08,b.z,.3);const sp=Math.hypot(b.vx,b.vy)||1,ux=b.vx/sp,uy=b.vy/sp,hd=iso(b.x,b.y,b.z);ctx.lineCap='round';
  if(b.type==='thorn'){const tl=iso(b.x-ux*.32,b.y-uy*.32,b.z);ln(tl,hd,3.4,'#2f6a2a');ln(tl,hd,1.5,'#a6e07a');el(hd[0],hd[1],2,2,'#e6ecf7');}
  else{const tl=iso(b.x-ux*.55,b.y-uy*.55,b.z),kn=iso(b.x-ux*.12,b.y-uy*.12,b.z);ln(tl,hd,2,'#4a3424');ln(tl,hd,1,'#a8774e');ln(kn,hd,2.6,'#e6ecf7');el(tl[0],tl[1],1.6,1.6,'#e0475f');}}

 else if(b.type==='pebble'){shadow(b.x,b.y,.12,b.z,.35);SS.draw('pebble',b.x,b.y,b.z-4,b.spin);}
 else if(b.type==='trap'){const[sx,sy]=iso(b.x,b.y,0),sn=b.snap,o=sn?4:9.5;ctx.globalAlpha=b.t<b.arm?.6:sn?Math.max(0,1-b.snapT/.45):1;el(sx,sy,12,8.5,'#2a1a24');el(sx,sy,10.5,7.2,'#5e5a72');el(sx,sy,6,4,'#3b3e62');el(sx,sy,3,2,'#a8642a');
  for(let i=0;i<10;i++){const a=i/10*TAU,x=sx+Math.cos(a)*o,y=sy+Math.sin(a)*o*.7-(sn?3:1);ctx.fillStyle='#e6ecf7';ctx.fillRect(Math.round(x)-1,Math.round(y)-2,2,3);}ctx.globalAlpha=1;}
 else if(b.type==='rain'){}
 else if(b.type==='nade'){shadow(b.x,b.y,.12,b.z,.35);const[sx,sy]=iso(b.x,b.y,b.z);el(sx,sy,4,4,'#3b3e62');el(sx-1.2,sy-1.2,1.4,1.4,'#93a0c4');el(sx+1.5,sy-4,1.3,1.3,Math.sin(T*40)>0?'#ffc85a':'#fff0b0');}
 else if(b.type==='shot'){const lk=b.look,[hx,hy]=iso(b.x,b.y,b.z),sp=Math.hypot(b.vx,b.vy)||1,fl=b.back?-1:1,ux=b.vx/sp*fl,uy=b.vy/sp*fl;ctx.lineCap='round';
  if(lk==='wave'){const k=b.t/(b.t+b.life),K=KF(),c=b.gold?K.a:K.b;kWaveEdge(b,K,k);ctx.save();ctx.globalCompositeOperation='lighter';const o=[],i_=[];for(let j=0;j<=10;j++){const a=b.face+lerp(-1,1,j/10);o.push(iso(b.x+Math.cos(a)*b.r,b.y+Math.sin(a)*b.r,b.z));i_.push(iso(b.x+Math.cos(a)*b.r*.55,b.y+Math.sin(a)*b.r*.55,b.z));}
   ctx.fillStyle=`rgba(${c},${.75*(1-k*.6)})`;ctx.beginPath();ctx.moveTo(o[0][0],o[0][1]);for(const q of o)ctx.lineTo(q[0],q[1]);for(let j=i_.length-1;j>=0;j--)ctx.lineTo(i_[j][0],i_[j][1]);ctx.fill();ctx.restore();return;}
  if(lk==='ki'){const q=b.r/.6,R_=17*q;shadow(b.x,b.y,.16*q,b.z,.3);ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(hx,hy,0,hx,hy,R_);g.addColorStop(0,'rgba(255,246,200,1)');g.addColorStop(.45,'rgba(255,170,80,.7)');g.addColorStop(1,'rgba(255,120,40,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(hx,hy,R_,0,TAU);ctx.fill();ctx.restore();el(hx,hy,4.5*q,4.5*q,'#fff0b0');return;}
  shadow(b.x,b.y,.08,b.z,.3);const L=lk==='jav'?.85:lk==='snipe'?1.1:lk==='bullet'?.45:lk==='bigbolt'?.6:.42,tl=iso(b.x-ux*L,b.y-uy*L,b.z),hd=[hx,hy];
  if(lk==='bullet'||lk==='snipe'){ctx.save();ctx.globalCompositeOperation='lighter';ln(tl,hd,lk==='snipe'?3.4:2.4,`rgba(${lk==='snipe'?KF().a:KF().b},.9)`);if(lk==='snipe')ln(tl,hd,7,`rgba(${KF().b},.3)`);ln(iso(b.x-ux*L*.4,b.y-uy*L*.4,b.z),hd,1.2,'rgba(255,255,255,1)');ctx.restore();return;}
  const kn=iso(b.x-ux*(lk==='jav'?.16:.1),b.y-uy*(lk==='jav'?.16:.1),b.z);
  if(lk==='jav'){if(b.drag){ctx.save();ctx.globalCompositeOperation='lighter';ln(tl,hd,9,`rgba(${KF().b},.35)`);ctx.restore();}ln(tl,hd,3.4,PKB.woodD);ln(tl,hd,2,PKB.wood);ln(kn,hd,3.8,PKB.steelD);ln(kn,hd,2,PKB.steelL);return;}
  const big=lk==='bigbolt';ln(tl,hd,big?3:2,'#4a3424');ln(tl,hd,big?1.6:1,'#a8774e');ln(kn,hd,big?3.4:2.4,lk==='boom'?'#e0475f':'#b9c4de');el(tl[0],tl[1],1.6,1.6,'#e6ecf7');
  if(lk==='boom'||big){ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(hx,hy,0,hx,hy,10);g.addColorStop(0,lk==='boom'?'rgba(255,120,90,.8)':`rgba(${KF().b},.75)`);g.addColorStop(1,'rgba(255,90,60,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(hx,hy,10,0,TAU);ctx.fill();ctx.restore();}}
 else if(b.type==='wave'){const k=b.t/.55;ctx.save();ctx.globalCompositeOperation='lighter';const o=[],i_=[];for(let j=0;j<=10;j++){const a=b.face+lerp(-1,1,j/10);o.push(iso(b.x+Math.cos(a)*.55,b.y+Math.sin(a)*.55,b.z));i_.push(iso(b.x+Math.cos(a)*.3,b.y+Math.sin(a)*.3,b.z));}
  ctx.fillStyle=`rgba(255,236,170,${.75*(1-k*.6)})`;ctx.beginPath();ctx.moveTo(o[0][0],o[0][1]);for(const q of o)ctx.lineTo(q[0],q[1]);for(let j=i_.length-1;j>=0;j--)ctx.lineTo(i_[j][0],i_[j][1]);ctx.fill();ctx.restore();}
}
// 캠프 하늘(벽 너머): 위는 별 가득한 우주, 아래는 노을. 왼쪽은 숲 그림자, 오른쪽 포토존은 고리 행성·먼 산·성·떠 있는 결정·빛줄기
function drawCampSky(m){const x0=-5*TX,x1=(m.w+5)*TX,y0=-360,y1=14,W_=x1-x0,H=(i,k)=>{const n=Math.sin(i*12.9898+k*78.233)*43758.5453;return n-Math.floor(n);};
 let g=ctx.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#0b0a18');g.addColorStop(.3,'#1d1838');g.addColorStop(.58,'#3e2a5a');g.addColorStop(.8,'#7a4270');g.addColorStop(1,'#c06a6a');ctx.fillStyle=g;ctx.fillRect(x0,y0,W_,y1-y0);
 const px=25.5*TX;let r=ctx.createRadialGradient(px,-20,10,px,-20,460);r.addColorStop(0,'rgba(255,196,120,.6)');r.addColorStop(.35,'rgba(236,120,120,.28)');r.addColorStop(1,'rgba(120,60,140,0)');ctx.fillStyle=r;ctx.fillRect(x0,y0,W_,y1-y0);
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let i=0;i<6;i++){const cx=px+(H(i,7)-.5)*520,cy=-250+H(i,8)*120,rr=60+H(i,9)*90,ng=ctx.createRadialGradient(cx,cy,0,cx,cy,rr);ng.addColorStop(0,i%2?'rgba(120,90,220,.22)':'rgba(80,180,230,.16)');ng.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=ng;ctx.fillRect(cx-rr,cy-rr,rr*2,rr*2);}
 for(let i=0;i<220;i++){const x=x0+H(i,1)*W_,y=y0+H(i,2)*250,tw=Math.sin(T*(1+H(i,3)*2)+i)>-.2;if(!tw)continue;const b=H(i,4);ctx.fillStyle=b>.85?'rgba(255,230,170,.95)':'rgba(230,224,255,.85)';const sz=b>.93?2.4:1.4;ctx.fillRect(x,y,sz,sz);}
 ctx.restore();
 // 고리 행성
 const pX=px+40,pY=-215,pR=74;ctx.save();ctx.translate(pX,pY);ctx.rotate(-.32);
 ctx.strokeStyle='rgba(220,190,240,.55)';ctx.lineWidth=7;ctx.beginPath();ctx.ellipse(0,0,pR*1.75,pR*.42,0,PI_,TAU);ctx.stroke();
 let pg=ctx.createRadialGradient(-pR*.35,-pR*.35,pR*.1,0,0,pR);pg.addColorStop(0,'#f6d0d8');pg.addColorStop(.45,'#b88ad0');pg.addColorStop(.8,'#5a3f9a');pg.addColorStop(1,'#2a1848');ctx.fillStyle=pg;ctx.beginPath();ctx.arc(0,0,pR,0,TAU);ctx.fill();
 ctx.strokeStyle='rgba(255,255,255,.12)';ctx.lineWidth=5;for(const k of[-.35,0,.3]){ctx.beginPath();ctx.ellipse(0,pR*k,pR*Math.sqrt(1-k*k),4,0,0,TAU);ctx.stroke();}
 ctx.strokeStyle='rgba(240,210,250,.8)';ctx.lineWidth=7;ctx.beginPath();ctx.ellipse(0,0,pR*1.75,pR*.42,0,0,PI_);ctx.stroke();ctx.strokeStyle='rgba(255,240,220,.6)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,pR*1.62,pR*.36,0,0,PI_);ctx.stroke();ctx.restore();
 // 작은 달(왼쪽)
 ctx.fillStyle='#f2e7d6';ctx.beginPath();ctx.arc(5*TX,-250,15,0,TAU);ctx.fill();ctx.fillStyle='#d8cbbe';ctx.beginPath();ctx.arc(5*TX-4,-253,4,0,TAU);ctx.arc(5*TX+5,-246,3,0,TAU);ctx.fill();
 // 빛줄기
 ctx.save();ctx.globalCompositeOperation='lighter';for(let i=0;i<5;i++){const a=-.5+i*.25+Math.sin(T*.4+i)*.03,L=360,w=.05+.02*Math.sin(T*.7+i*2);ctx.fillStyle=`rgba(255,220,170,${.07+.04*Math.sin(T*.9+i)})`;ctx.beginPath();ctx.moveTo(px,-30);ctx.lineTo(px+Math.sin(a-w)*L,-30-Math.cos(a-w)*L);ctx.lineTo(px+Math.sin(a+w)*L,-30-Math.cos(a+w)*L);ctx.fill();}ctx.restore();
 // 먼 산(겹겹이)
 const ridge=(base,amp,f,c,o)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x0,y1);for(let x=x0;x<=x1;x+=6){const k=x*f+o;ctx.lineTo(x,base-amp*(Math.sin(k)*.55+Math.sin(k*2.3+1.7)*.3+Math.sin(k*5.1)*.15)-(x>20*TX?amp*.6:0));}ctx.lineTo(x1,y1);ctx.fill();};
 ridge(-70,46,.012,'#4a2e5e',0);ridge(-40,30,.02,'#36244a',2);
 // 성(오른쪽 절벽 위)
 const cx=27.6*TX,cb=-96;ctx.fillStyle='#241a34';ctx.fillRect(cx-60,cb,150,40);ctx.beginPath();ctx.moveTo(cx-90,cb+60);ctx.lineTo(cx-60,cb);ctx.lineTo(cx+95,cb);ctx.lineTo(cx+120,cb+60);ctx.fill();
 for(const[tx_,tw,th]of[[-50,18,70],[-10,24,108],[28,18,84],[62,16,60]]){ctx.fillRect(cx+tx_,cb-th,tw,th);ctx.beginPath();ctx.moveTo(cx+tx_-3,cb-th);ctx.lineTo(cx+tx_+tw/2,cb-th-22);ctx.lineTo(cx+tx_+tw+3,cb-th);ctx.fill();}
 for(let i=0;i<9;i++){const wx_=cx-46+H(i,11)*120,wy_=cb-10-H(i,12)*70;ctx.fillStyle=Math.sin(T*1.5+i*2)>-.5?'#ffd98a':'#a8642a';ctx.fillRect(wx_,wy_,3,4);}
 ctx.fillStyle='#e8bb55';ctx.fillRect(cx+1,cb-150,1.6,20);ctx.fillStyle='#c4475f';ctx.fillRect(cx+2.6,cb-150+Math.sin(T*3),10,5);
 ridge(-18,16,.03,'#2a1d38',4);
 // 숲 그림자(왼쪽·가운데, 벽 위로 나무 꼭대기)
 ctx.fillStyle='#16201c';for(let x=x0;x<20.3*TX;x+=14){const hh=30+H(Math.floor(x),21)*34;ctx.beginPath();ctx.moveTo(x-12,-44);ctx.lineTo(x+2,-44-hh);ctx.lineTo(x+16,-44);ctx.fill();}
 ctx.fillStyle='#1d2a24';ctx.fillRect(x0,-48,20.3*TX-x0,14);
 // 떠 있는 결정(스태킹)
 SS.draw('crystalV',22.7,-.3,150+Math.sin(T*1.1)*8,T*.5);SS.draw('crystal',28.6,-.2,120+Math.sin(T*1.3+2)*7,-T*.4);SS.draw('portalC',25.6,-.5,200+Math.sin(T*.9+1)*6,T*.7);}
// 포토존 바닥 표식(금빛 원 + 육각, 서 있으면 밝아짐)
function drawPhotoMark(ph){const on=G.photo||0;gpBegin(0);ctx.lineWidth=.045;ctx.strokeStyle=`rgba(232,187,85,${.55+.4*on})`;ctx.beginPath();ctx.arc(ph.x,ph.y,1.05,0,TAU);ctx.stroke();ctx.beginPath();ctx.arc(ph.x,ph.y,.86,0,TAU);ctx.stroke();
 ctx.beginPath();for(let i=0;i<=6;i++){const a=i/6*TAU+T*.3;ctx.lineTo(ph.x+Math.cos(a)*.8,ph.y+Math.sin(a)*.8);}ctx.stroke();ctx.fillStyle=`rgba(255,226,160,${.08+.2*on})`;ctx.beginPath();ctx.arc(ph.x,ph.y,.86,0,TAU);ctx.fill();ctx.restore();}
// 모닥불 불꽃
function drawFireMark(q){const[sx,sy]=iso(q.x,q.y,52+Math.sin(T*4)*3),x=Math.round(sx),y=Math.round(sy);ctx.save();ctx.fillStyle='#2a1a24';ctx.fillRect(x-4,y-1,9,7);ctx.fillRect(x-2,y+6,5,2);
 ctx.fillStyle=Math.floor(T*4)%2?'#ffe08a':'#e8bb55';ctx.fillRect(x-3,y,7,5);ctx.fillRect(x-1,y+5,3,2);ctx.fillStyle='#fff0b0';ctx.fillRect(x-3,y,7,1);ctx.restore();}
function drawFlame(q){const[sx,sy]=iso(q.x,q.y,5);for(let i=0;i<5;i++){const a=i/5*TAU+T*2,fl=Math.sin(T*13+i*2.1)*2+Math.sin(T*7.7+i)*1.5,x=sx+Math.cos(a)*3.5,y=sy+Math.sin(a)*1.6;
  ctx.fillStyle='#e0475f';ctx.beginPath();ctx.ellipse(x,y-7-fl*.5,4,9+fl,0,0,TAU);ctx.fill();}
 const f2=Math.sin(T*11)*2;ctx.fillStyle='#ffb04a';ctx.beginPath();ctx.ellipse(sx,sy-9-f2*.4,5.5,11+f2,0,0,TAU);ctx.fill();ctx.fillStyle='#fff2b0';ctx.beginPath();ctx.ellipse(sx,sy-6,2.6,5.5,0,0,TAU);ctx.fill();}
function drawTorch(t){
 const[sx,sy]=iso(t.x,t.y,36),fl=Math.sin(t.f*13)*.5+Math.sin(t.f*7.3)*.5;
 ctx.fillStyle='#2a2230';ctx.fillRect(sx-2,sy-2,4,9);
 ctx.fillStyle='#ffb04a';ctx.beginPath();ctx.ellipse(sx,sy-6-fl,3.5,6+fl,0,0,TAU);ctx.fill();ctx.fillStyle='#fff2b0';ctx.beginPath();ctx.ellipse(sx,sy-4,1.6,3,0,0,TAU);ctx.fill();
}
function drawTorchLight(t){const[sx,sy]=iso(t.x,t.y,36),fl=Math.sin(t.f*11)*6;const r=95+fl;const g=ctx.createRadialGradient(sx,sy,0,sx,sy,r);g.addColorStop(0,'rgba(255,170,80,.28)');g.addColorStop(1,'rgba(255,140,60,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,r,0,TAU);ctx.fill();}

// ================= 스프라이트 스태킹 =================
// 복셀 모델 = 아래→위로 쌓은 층 그림. 쿼터뷰 바닥 변환(iso)에 층마다 얹고 위로 밀어서 입체로 보이게 함.
// 각도(48단계)별로 1번만 그려 캐시 → 매 프레임은 drawImage 1번. 외곽선 1px는 캐시할 때 같이 그림.
const SS={
 N:48,M:{},
 // fn(x,y,z,w,d,h) → '#rrggbb' 또는 null. z=0이 바닥. o: vs(복셀 1칸의 월드 크기), lh(층 높이, iso 픽셀), ao(아래층 어둡게 0~1), ol(외곽선)
 make(id,w,d,h,fn,o){o=o||{};const L=[];
  for(let z=0;z<h;z++){const c=document.createElement('canvas');c.width=w;c.height=d;const g=c.getContext('2d');let any=false;
   const sh=1-(o.ao==null?.3:o.ao)*(1-z/Math.max(1,h-1));
   for(let y=0;y<d;y++)for(let x=0;x<w;x++){const col=fn(x,y,z,w,d,h);if(!col)continue;any=true;
    const r=parseInt(col.slice(1,3),16)*sh|0,gg=parseInt(col.slice(3,5),16)*sh|0,b=parseInt(col.slice(5,7),16)*sh|0;g.fillStyle=`rgb(${r},${gg},${b})`;g.fillRect(x,y,1,1);}
   L.push(any?c:null);}
  const vs=o.vs||1/14;return this.M[id]={id,w,d,h,L,vs,lh:o.lh||vs*40,ol:o.ol!==false,cache:new Map()};},
 frame(m,a){const N=this.N,k=((Math.round(a/TAU*N)%N)+N)%N;let f=m.cache.get(k);if(f)return f;
  const ang=k/N*TAU,R=Math.hypot(m.w,m.d)/2*m.vs,hw=Math.ceil(R*TX*WS)+3,hd=Math.ceil(R*TY*WS)+3,top=Math.ceil(m.h*m.lh*WS)+2;
  const c=document.createElement('canvas');c.width=hw*2;c.height=hd*2+top;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;
  const ax=hw,ay=top+hd,step=m.lh*WS,sub=Math.max(1,Math.ceil(step/.8));
  for(let z=0;z<m.h;z++){const lay=m.L[z];if(!lay)continue;
   for(let s=0;s<sub;s++){const zo=(z+s/sub)*step;
    g.setTransform(TX*WS,0,0,TY*WS,ax,ay-zo);g.rotate(ang);g.scale(m.vs,m.vs);g.drawImage(lay,-m.w/2,-m.d/2);}}
  g.setTransform(1,0,0,1,0,0);
  if(m.ol){const id=g.getImageData(0,0,c.width,c.height),d=id.data,w=c.width,h=c.height,A=new Uint8Array(w*h);
   for(let i=0;i<w*h;i++)A[i]=d[i*4+3]>=96?1:0;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,p=i*4;if(A[i])d[p+3]=255;
    else if((x>0&&A[i-1])||(x<w-1&&A[i+1])||(y>0&&A[i-w])||(y<h-1&&A[i+w])){d[p]=42;d[p+1]=26;d[p+2]=36;d[p+3]=255;}else d[p+3]=0;}
   g.putImageData(id,0,0);}
  f={c,ax,ay};m.cache.set(k,f);return f;},
 // 월드 좌표(x,y,z)에 yaw 각도로 그리기 (렌더 중 lctx 위)
 draw(id,x,y,z,yaw,alpha){const m=typeof id==='string'?this.M[id]:id;if(!m)return;const f=this.frame(m,yaw||0),[sx,sy]=iso(x,y,z||0);
  lctx.save();lctx.setTransform(1,0,0,1,0,0);if(alpha!=null)lctx.globalAlpha=alpha;lctx.drawImage(f.c,Math.round(CAMO[0]+sx*WS)-f.ax,Math.round(CAMO[1]+sy*WS)-f.ay);lctx.restore();}
};
// 모델들
(()=>{const hx=(a,b,c)=>{let n=(a*73856093^b*19349663^c*83492791)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;};
 // 나무통
 SS.make('barrel',10,10,13,(x,y,z)=>{const dx=x-4.5,dy=y-4.5,r=Math.hypot(dx,dy),R=4.6-Math.abs(z-6)*.09;if(r>R)return null;
  if(z===12)return r>R-1.2?'#6a3a18':(((x+y)&1)?'#a8642a':'#b07038');
  if(z===2||z===10)return '#5e5a72';const st=Math.floor((Math.atan2(dy,dx)+Math.PI)/TAU*12);return st%2?'#a8642a':'#8f5424';},{vs:1/15});
 // 나무 상자
 SS.make('crate',10,10,9,(x,y,z)=>{const e=(x===0||x===9)+(y===0||y===9)+(z===0||z===8);if(e>=2)return '#5a3a1c';if(z===8||x===0||x===9||y===0||y===9){if((x+y+z)%5===0)return '#6a3a18';return (z===8?(x%3===0):(z%3===0))?'#8f5424':'#b08a5a';}return '#6a3a18';},{vs:1/15});
 // 육각 결정
 const crys=(id,c0,c1,c2,hgt,rad)=>SS.make(id,11,11,hgt,(x,y,z,w,d,h)=>{const dx=x-5,dy=y-5,t=z/(h-1),R=rad*(t<.72?1:1-(t-.72)/.28*.95);
   let m=0;for(let i=0;i<3;i++){const a=i*Math.PI/3;m=Math.max(m,Math.abs(dx*Math.cos(a)+dy*Math.sin(a)));}if(m>R)return null;
   if(m>R-1)return (dx+dy>0)?c2:c1;return hx(x,y,z)>.85?'#ffffff':c0;},{vs:1/18,ao:.45});
 crys('crystal','#c8f4ff','#4fb3d9','#2f7fa8',18,4.2);
 crys('crystalV','#e4d6ff','#b08cff','#7458c0',15,3.6);
 crys('portalC','#ffffff','#8fe3ff','#4fb3d9',14,3.4);
 // 깨진 석상 받침
 SS.make('plinth',11,11,11,(x,y,z)=>{const dx=Math.abs(x-5),dy=Math.abs(y-5),m=Math.max(dx,dy);if(z<3)return m<=5?(z===2?'#7480a8':'#4a5078'):null;
  if(m>3)return null;if(z>=9&&hx(x,y,1)>.5)return null;return (x+z)%4===0?'#3b3e62':'#5d6590';},{vs:1/16});
 // 보스 바위
 SS.make('rock',9,9,8,(x,y,z)=>{const dx=x-4,dy=y-4,dz=(z-3.5)*1.15,r=Math.hypot(dx,dy,dz)+hx(x,y,z)*.9;if(r>4.3)return null;return hx(x,z,y)>.7?'#5e5a72':(z>4?'#8a7a66':'#6a5a48');},{vs:1/12,ao:.4});
 SS.make('pebble',5,5,4,(x,y,z)=>{const r=Math.hypot(x-2,y-2,(z-1.5)*1.2);return r<2.3?(z>2?'#8f8bab':'#5e5a72'):null;},{vs:1/12,ao:.3});
 SS.make('bucket',7,7,6,(x,y,z)=>{const r=Math.hypot(x-3,y-3);if(r>3.2)return null;if(z===5)return r>2.2?'#6a3a18':'#3a3a4e';if(z===1||z===4)return '#5e5a72';return '#a8774e';},{vs:1/15});
 SS.make('bush',11,11,7,(x,y,z)=>{const dx=x-5,dy=y-5,r=Math.hypot(dx,dy,(z-2)*1.3)+hx(x,y,z)*1.3;if(r>5.4)return null;return hx(y,z,x)>.78?'#a0cc60':(z>3?'#5c8a34':'#2f8a46');},{vs:1/16,ao:.45});
 SS.make('stump',8,8,4,(x,y,z)=>{const r=Math.hypot(x-3.5,y-3.5);if(r>3.6)return null;if(z===3)return r>2.6?'#4a3424':((Math.round(r)%2)?'#b08a5a':'#dcbc8c');return '#7a5636';},{vs:1/15});
 SS.make('rock2',9,8,5,(x,y,z)=>{const r=Math.hypot((x-4)*.9,y-3.5,(z-.5)*1.25)+hx(x,y,z)*.9;if(r>4.2)return null;return hx(x,z,y)>.8?'#8f8bab':(z>2?'#5e5a72':'#3a3a4e');},{vs:1/14,ao:.4});
 SS.make('mush',7,7,7,(x,y,z)=>{const r=Math.hypot(x-3,y-3);if(z<3)return r<1.2?'#e6ecf7':null;if(z<6){const R=3.2-(z-3)*.6;if(r>R)return null;return hx(x,y,z)>.78?'#ffffff':'#e0475f';}return null;},{vs:1/16});
 SS.make('pedestal',9,9,10,(x,y,z)=>{const dx=Math.abs(x-4),dy=Math.abs(y-4),m=Math.max(dx,dy);if(z<2)return m<=4?(z===1?'#7a6e80':'#5a5064'):null;
  if(z<8)return Math.hypot(x-4,y-4)<2.6?(((x+z)%3===0)?'#8a7e90':'#aa9eae'):null;if(m>3)return null;return m===3?'#e8bb55':(z===9?'#e6ecf7':'#cbc2d6');},{vs:1/15});
 // 보물 상자(나무 + 금 띠 + 자물쇠)
 SS.make('chest',12,9,9,(x,y,z)=>{if(z>=6){const r=Math.hypot(y-4,(z-5.5)*1.5);if(r>4.4)return null;}if(z===0&&(x===0||x===11||y===0||y===8))return null;
  if(x===0||x===11||y===0||y===8||z===0){if(x===2||x===9)return '#e8bb55';if(z===5)return '#9a6f22';if(y===8&&(x===5||x===6)&&z>=4&&z<=6)return z===5?'#2a1a24':'#ffc85a';return (z+x)%3?'#a8642a':'#8f5424';}
  if(z>=6)return (x===2||x===9)?'#e8bb55':'#b07038';return null;},{vs:1/16,ao:.35});
 // 제단(숨겨진 방): 돌 받침 + 보라 결정이 위에 떠서 돎
 SS.make('shrine',11,11,9,(x,y,z)=>{const dx=Math.abs(x-5),dy=Math.abs(y-5),m=Math.max(dx,dy);if(z<2)return m<=5?(z===1?'#7480a8':'#4a5078'):null;
  if(z<7)return m<=3?(((x+z)%3===0)?'#5d6590':'#93a0c4'):null;return m<=4?(m===4?'#b08cff':z===8?'#e6ecf7':'#b9c4de'):null;},{vs:1/15,ao:.4});
 // 타이틀 캐릭터 받침(둥근 돌 + 금 테)
 SS.make('stand',17,17,3,(x,y,z)=>{const r=Math.hypot(x-8,y-8);if(r>8.3)return null;if(z===2)return r>7.3?'#e8bb55':r>6.4?'#9a6f22':(hx(x,y,2)>.8?'#544064':'#3a2a44');return r>7.4?'#2a1e33':'#3a2a44';},{vs:1/34,ao:.3});
 SS.make('tent',20,16,14,(x,y,z,w,d,h)=>{const hw=(1-z/(h-1))*9.6+.4;if(Math.abs(x-9.5)>hw)return null;const edge=Math.abs(x-9.5)>hw-1.2;
  if(y===d-1&&Math.abs(x-9.5)<hw*.45&&z<h*.7)return '#2a1a24';if(y===0||y===d-1)return edge?'#6e1f33':'#d8ccb4';if(!edge&&z<h-1)return null;return (Math.floor(y/3)%2)?'#a8324a':'#e8dcc4';},{vs:1/14,ao:.35});
 SS.make('log',12,5,4,(x,y,z)=>{const r=Math.hypot(y-2,(z-1.5)*1.1);if(r>2.3)return null;if(x===0||x===11)return r<1.2?'#dcbc8c':'#a8774e';return hx(x,y,z)>.8?'#4a3424':'#7a5636';},{vs:1/14,ao:.35});
 SS.make('fire',11,11,3,(x,y,z)=>{const r=Math.hypot(x-5,y-5);if(r>4.2&&r<5.4&&z<2)return hx(x,y,0)>.5?'#8f8bab':'#5e5a72';if(z===0&&r<4)return '#2a1a24';if(z>=1&&(Math.abs(x-y)<1.3||Math.abs(x+y-10)<1.3)&&r<3.8)return z===2?'#a8642a':'#5a3a24';return null;},{vs:1/15});
 SS.make('banner',6,5,28,(x,y,z)=>{if(x===1&&y===2)return z>26?'#e8bb55':'#5e5a72';if(y===2&&x>=2&&x<=5&&z>=11&&z<=25){const tip=z<14&&x>=4-(13-z);if(z<11+(x===3||x===4?0:2))return null;return (x===5||z===25)?'#e8bb55':(z===18&&x>2?'#ffc85a':'#a8324a');}return null;},{vs:1/12,lh:1.9,ao:.25});
 SS.make('tree',15,15,22,(x,y,z)=>{const dx=x-7,dy=y-7,r=Math.hypot(dx,dy);if(z<9)return r<1.6+(z<2?.8:0)?(hx(x,y,z)>.6?'#4a3424':'#7a5636'):null;
  const cz=14,R=6.6-Math.abs(z-cz)*.55+hx(x,y,z)*1.1;if(r>R)return null;return hx(z,x,y)>.8?'#a0cc60':(z>cz+2?'#5c8a34':z>cz-2?'#3d6a34':'#2b4a2a');},{vs:1/13,lh:2.6,ao:.5});
 // 20차 필살기 대형 무기: 공성 발리스타(석궁수 남) · 거대 볼트 · 개틀링(총잡이 여, 총열 회전 2장) · 함포(총잡이 남). +x = 쏘는 방향
 SS.make('ballista',28,24,13,(x,y,z)=>{const cy=11.5,ay=Math.abs(y-cy);
  for(const wx of[5,22])if((y<=1||y>=22)&&Math.hypot(x-wx,z-3)<=3.2){const r=Math.hypot(x-wx,z-3);return r<1?'#e8bb55':r>2.3?'#4a3424':(((x+z)&1)?'#7a5636':'#5a3a24');}
  if(z>=2&&z<=3&&((y>=2&&y<=4)||(y>=19&&y<=21))&&x>=2&&x<=25)return z===3?'#a8642a':'#6a3a18';
  if(z===3&&((x>=4&&x<=5)||(x>=20&&x<=21))&&y>=2&&y<=21)return '#7a5636';
  if(z>=4&&z<=6&&x>=11&&x<=14&&ay<=1.5)return '#6a3a18';
  if(z>=7&&z<=8&&x>=2&&x<=26&&ay<=2)return z===8?(ay<1?'#dcbc8c':'#a8642a'):'#6a3a18';
  if(z>=8&&z<=9){const ax=21-Math.pow(ay/11.5,2)*5;if(Math.abs(x-ax)<=1&&ay<=11.5)return ay>10.5?'#e8bb55':(z===9?'#dfe6f3':'#5f6b8a');}
  if(z===9){for(const ey of[0,23]){const dx=10,dy=ey-cy,t=clamp(((x-6)*dx+(y-cy)*dy)/(dx*dx+dy*dy),0,1);if(Math.hypot(x-6-dx*t,y-cy-dy*t)<.6)return '#f2e7d6';}}
  if(z===9&&x>=8&&x<=9&&ay<=.5)return '#ffc85a';
  return null;},{vs:1/16,ao:.35});
 SS.make('gbolt',26,7,4,(x,y,z)=>{const ay=Math.abs(y-3);if(z<1||z>2)return null;
  if(x>=20){const w=(25-x)*.55;return ay<=w?(x>=24?'#ffffff':(z===2?'#dfe6f3':'#93a0c4')):null;}
  if(x<=4&&ay<=3-x*.4)return x===0?'#6e1f33':'#e0475f';
  return ay<=.5?(z===2?'#a8642a':'#6a3a18'):null;},{vs:1/16,ao:.25});
 for(const[id,rot]of[['gatling',0],['gatling2',Math.PI/6]])SS.make(id,22,11,11,(x,y,z)=>{const dy=y-5,dz=z-5.5,r=Math.hypot(dy,dz);
  if(x<=6){if(Math.abs(dy)<=3&&z>=2&&z<=9)return z===9||Math.abs(dy)===3?'#5d6590':(x===6?'#3b3e62':'#2f3050');if(x>=2&&x<=5&&Math.abs(dy)<=2&&z<=1)return '#6a3a18';return null;}
  if(x===10||x===18)return r<=3.4?(r>2.6?'#e8bb55':'#3b3e62'):null;
  for(let k=0;k<6;k++){const a=rot+k*Math.PI/3,bx=Math.cos(a)*2.2,bz=Math.sin(a)*2.2;if(Math.hypot(dy-bx,dz-bz)<=.95)return x===21?'#14121f':(bz>0?'#dfe6f3':'#93a0c4');}
  if(x===21&&r<=3.2&&r>=2.2)return '#5d6590';
  return r<=.8&&x<21?'#3b3e62':null;},{vs:1/14,ao:.3});
 SS.make('cannon',30,16,13,(x,y,z)=>{const dy=y-7.5;
  for(const wx of[7,17])if((y<=1||y>=14)&&Math.hypot(x-wx,z-3)<=3.2){const r=Math.hypot(x-wx,z-3);return r<1?'#e8bb55':r>2.3?'#4a3424':'#7a5636';}
  if(z>=2&&z<=5&&x>=4&&x<=19&&Math.abs(dy)<=5.5)return z===5?'#a8642a':(Math.abs(dy)>4.5?'#6a3a18':'#7a5636');
  const R=x<4?2.2:4.2-(x-4)*.045,rr=Math.hypot(dy,z-8.5);
  if(x>=1&&rr<=R){if(x===29)return rr<R-1.4?'#0b0a12':'#e8bb55';if(x===9||x===19||x===27)return '#e8bb55';return z>=9&&Math.abs(dy)<1.5?'#7480a8':(rr>R-.9?'#2f3050':'#3b3e62');}
  return null;},{vs:1/16,ao:.3});
 // 22차 필살기 복셀 모델: 하늘빛 용(몸통 마디 5크기·머리·꼬리, 창술사 남) · 유령 전함(총잡이 남) · 초승달 칼날(글레이버). +x = 앞
 const DS=[6.6,5.9,5.1,4.3,3.5];
 DS.forEach((S,i)=>{const w=Math.ceil(S*2.5)+2,d=Math.ceil(S*2)+2,h=Math.ceil(S*2)+6,zc=S+.6,cx=w/2,cy=d/2;
  SS.make('dseg'+i,w,d,h,(x,y,z)=>{const dx=(x+.5-cx)/(S*1.18),dy=(y+.5-cy)/S,dz=(z+.5-zc)/S,r2=dx*dx+dy*dy+dz*dz;
   if(r2<=1){if(dz<-.4)return (x%2)?'#e6ecf7':'#fff0b0';const row=((x+(Math.abs(y+.5-cy)>S*.45?1:0))%3);if(Math.abs(dy)>.8)return '#1d4a6e';if(dz>.45)return row===0?'#8fe3ff':row===1?'#2f7fa8':'#3f86b8';return row===0?'#c8f4ff':'#4fb3d9';}
   const fy=Math.abs(y+.5-cy),fz=z+.5-(zc+S*.75),fx=(x+.5-cx)/(S*1.1);if(fy<=.8&&fz>0&&fz<=5.2*(1-Math.abs(fx+.2))&&Math.abs(fx+.2)<1)return fz>3.6?'#ffffff':fz>1.8?'#e6ecf7':'#8fe3ff';
   return null;},{vs:1/14,ao:.35});});
 SS.make('dhead',26,18,19,(x,y,z)=>{const ay=Math.abs(y+.5-9),X=x+.5,Z=z+.5;
  // 뿔(뒤로 올라감) · 수염(입가에서 뒤로 흩날림) · 갈기
  for(const s of[-1,1]){for(let k=0;k<=1;k+=.08){const hx2=lerp(9,1,k),hy=9+s*lerp(3.2,6.6,k),hz=lerp(12.5,18,k*k);if(Math.hypot(X-hx2,y+.5-hy,Z-hz)<=lerp(1.25,.6,k))return k>.75?'#fff0b0':'#ffc85a';}
   for(let k=0;k<=1;k+=.06){const wx=lerp(22,4,k),wy=9+s*lerp(3,8.3,k),wz=6-Math.sin(k*PI_)*3+k*1.5;if(Math.abs(X-wx)<=.6&&Math.abs(y+.5-wy)<=.6&&Math.abs(Z-wz)<=.6)return '#fff0b0';}}
  if(X<6.5&&ay<=4.5&&Z>4&&Z<15.5){const sp=(Math.floor(Z)%3);if(X>6-sp*1.6-(Z>12?1.5:0))return sp===0?'#ffffff':'#c8f4ff';}
  // 두개골(눈: 밝은 노랑 + 검은 동공)
  const sk=((X-9.5)/6.6)**2+((y+.5-9)/6)**2+((Z-9)/5.4)**2;
  if(sk<=1){for(const s of[-1,1])if(X>13.5&&Math.abs(y+.5-9-s*4.1)<1.1&&Z>9.6&&Z<11.8)return X>14.6?'#14121f':'#fff0b0';
   if(Z>12.6&&X>11)return '#2f7fa8';if(Z<5.6)return '#e6ecf7';return ((x+z)%3===0)?'#2f7fa8':(Z>11?'#8fe3ff':'#4fb3d9');}
  // 윗주둥이 · 아래턱(벌린 입) · 이빨 · 콧구멍 · 혀
  if(X>=13&&X<=24.5){const k=(X-13)/11.5,hw=lerp(4.3,2.3,k);if(ay<=hw){
   if(Z>=lerp(6.4,6,k)&&Z<=lerp(11,8.4,k)){if(X>23.4&&ay>.7&&ay<1.7&&Z>7.4)return '#14121f';if(Z<6.9&&(x%2)&&ay>hw-1.4)return '#ffffff';return Z>lerp(10,7.6,k)?'#8fe3ff':(ay>hw-.8?'#2f7fa8':'#4fb3d9');}
   if(X<=22.5&&Z>=2.2&&Z<=lerp(4.4,3.6,k)){if(Z>3.4&&(x%2)&&ay>hw-1.4)return '#ffffff';return Z<3?'#e6ecf7':'#4fb3d9';}
   if(X<=22&&Z>4.4&&Z<6&&ay<hw-1)return '#9a2a3c';}}
  return null;},{vs:1/14,ao:.3});
 SS.make('dtail',14,14,13,(x,y,z)=>{const X=x+.5,Y=y+.5-7,Z=z+.5;const r2=((X-9)/3.6)**2+(Y/3)**2+((Z-4)/3)**2;if(r2<=1)return Z>5?'#8fe3ff':'#4fb3d9';
  if(X<7.5&&Math.abs(Y)<=.7){const k=(7.5-X)/7;if(Z>1&&Z<4+k*9)return Z>2+k*8?'#ffffff':'#c8f4ff';}
  if(X<7.5&&Math.abs(Z-3)<=.7){const k=(7.5-X)/7;if(Math.abs(Y)<1+k*5.5)return '#c8f4ff';}return null;},{vs:1/14,ao:.3});
 // 유령 전함(22차 2: 더 화려하게 + 돛 펄럭임 3장 gship0~2): 푸른 판자 선체·금 테·푸른 룬 띠·빛나는 포문·금 테 고물 망루(창 불빛·등불)·망대·밧줄·
 // 앞뒤 방향 돛(찢김·가운데 돛에 금 테 해골 문장)·삼각돛·긴 깃발·뱃머리 금관 해골
 {const W=72,D=22,H=54,CY=D/2,SL=(a,b,P,r)=>{const vx=b[0]-a[0],vy=b[1]-a[1],vz=b[2]-a[2],L2=vx*vx+vy*vy+vz*vz,t=clamp(((P[0]-a[0])*vx+(P[1]-a[1])*vy+(P[2]-a[2])*vz)/L2,0,1);return Math.hypot(P[0]-a[0]-vx*t,P[1]-a[1]-vy*t,P[2]-a[2]-vz*t)<=r;};
  const deck=X=>X>60?lerp(16,20,(X-60)/12):16,hwOf=(X,Z)=>{let w=7.4*Math.pow(Math.min(1,(Z+1.2)/9),.55);if(X>54)w*=Math.pow(Math.max(0,(70-X)/16),.62);if(X<8)w*=Math.max(.2,Math.pow(Math.max(0,X-1)/7,.4));return w;};
  const MS=[[22,46],[40,52],[55,44]],ROPE=[[[22,0,46],[3,0,24]],[[22,0,46],[40,0,30]],[[40,0,52],[55,0,40]],[[55,0,44],[71,0,23]],[[40,0,52],[22,0,30]]];
  for(let ph=0;ph<3;ph++)SS.make('gship'+ph,W,D,H,(x,y,z)=>{const X=x+.5,Y=y+.5-CY,ay=Math.abs(Y),Z=z+.5,h=(x*73856093^y*19349663^z*83492791)>>>0,r=(h%1000)/1000,pa=ph*2.1;
   // 돛대·활대·망대·깃발
   for(const[mx,top]of MS){if(Math.abs(X-mx)<=.8&&ay<=.8&&Z>deck(X)&&Z<=top)return Z>top-1?'#ffc85a':'#14121f';
    if(Math.abs(Z-(top-4))<=.6&&ay<=.6&&X>mx-14&&X<mx+1.5)return '#2f3050';if(Math.abs(Z-(deck(X)+6))<=.6&&ay<=.6&&X>mx-15&&X<mx+1.5)return '#2f3050';
    if(mx===40&&Math.abs(Z-39)<=.6&&Math.hypot(X-mx,Y)<=2.8&&Math.hypot(X-mx,Y)>=.9)return Math.hypot(X-mx,Y)>2.1?'#e8bb55':'#2f3050';
    const fl=top+1.5+Math.sin(pa+(mx-X)*.7)*1.1;if(X>mx-10&&X<mx&&ay<=.6&&Math.abs(Z-fl)<=1.1*(1-(mx-X)/11)+.4)return (mx-X)<2?'#ffc85a':((x%3)?'#8fe3ff':'#c8f4ff');
    // 돛(돛대 뒤, 보는 쪽으로 부풂 + 물결)
    const z0=deck(X)+7,z1=top-4.5;if(X>mx-14&&X<mx-.5&&Z>z0&&Z<z1){const kx=(mx-X)/13.5,kz=(Z-z0)/(z1-z0),bul=Math.sin(kx*PI_)*Math.sin(kz*PI_)*(2.2+.9*Math.sin(pa+kx*3))+.5*Math.sin(kz*6+pa);
     if(Math.abs(Y-bul)<=.65){if(r>.92||(kz<.1&&r>.55)||(kx>.88&&r>.5))return null;
      if(mx===40){const ex=X-(mx-7),ez=Z-(z0+z1)/2,er=Math.hypot(ex,ez);if(er<=4.4){if(er>3.4)return '#ffc85a';if(er<2.2){if(ez>-.2&&ez<1.2&&Math.abs(Math.abs(ex)-.9)<.6)return '#0b0a12';return '#fbf5ea';}return '#5f86e0';}}
      return ((Z|0)%4===0)?'#a6c4ff':(kx<.12?'#e4d6ff':'#c8f4ff');}}}
   // 밧줄
   for(const[a,b]of ROPE)if(ay<=.6&&SL(a,b,[X,0,Z],.55))return '#5d6590';
   // 뱃머리 삼각돛·제1사장
   if(X>56&&X<70&&ay<=.6){const k=(X-56)/14,zt=lerp(42,22,k);if(Z>deck(X)+2&&Z<zt&&r<.92)return (Z|0)%5===0?'#a6c4ff':'#c8f4ff';}
   if(X>=66&&ay<=.7&&Math.abs(Z-(20+(X-66)*.9))<=.7)return '#2f3050';
   // 고물 망루(금 테·창 불빛)·등불
   if(X>=2&&X<=16&&Z>16&&Z<=24&&ay<=hwOf(X,14)-.3){const ed=ay>hwOf(X,14)-1.6,shell=ed||X<3||Z>23;if(!shell)return null;if(Z>23)return ed||X<3?'#e8bb55':(((x+y)%2)?'#8fe3ff':'#2f7fa8');
    if((X<3||(Y>0&&ed))&&(Z|0)%3===1&&((x>>1)%2===0||X<3)&&ay<6.5)return '#ffc85a';if(Math.abs(Z-17)<.6)return '#e8bb55';return ((Z|0)%3===0)?'#102a40':'#1d4a6e';}
   for(const ly of[-5,5])if(X>=2&&X<=4&&Math.abs(Y-ly)<=.7&&Z>24&&Z<=27)return Z>26?'#e8bb55':'#ffc85a';
   if(Math.abs(Y)<=.7&&Z>deck(X)&&Z<=deck(X)+3&&(Math.abs(X-30)<.8||Math.abs(X-48)<.8))return Z>deck(X)+2?'#ffc85a':'#2f3050';
   // 선체(금 테·푸른 룬 띠·보는 쪽 포문 다섯)
   const dk=deck(X);if(Z<=dk&&X>=1&&X<=70){const hw=hwOf(X,Z);if(ay<=hw){const shell=ay>hw-1.5||Z<1.5;
    if(Z>dk-1)return ay>hw-1.2?'#e8bb55':(((x>>1)%2)?'#2f7fa8':'#1d4a6e');if(!shell)return null;
    if(Y>0&&Z>8&&Z<11.5&&[14,22,30,38,46].some(px=>Math.abs(X-px)<=1.3))return Z>9.6?'#ffc85a':'#e8963a';
    if(Math.abs(Z-13)<.6)return '#e8bb55';if(Math.abs(Z-5)<.6)return ((x>>1)%3===0)?'#c8f4ff':'#4fb3d9';if(Math.abs(Z-2)<.6)return '#e8bb55';
    return ((Z|0)%3===0)?'#102a40':(r>.93?'#2f7fa8':'#1d4a6e');}}
   // 뱃머리 금관 해골
   if(X>68&&X<=71&&ay<=1.9&&Z>15&&Z<19.5)return (ay<.9&&Z>17&&Z<18.2&&X>70)?'#0b0a12':'#e6ecf7';
   if(X>67.5&&X<=70.5&&ay<=1.6&&Z>=19.5&&Z<21.5&&((x+y)%2||Z>20.5))return '#ffc85a';
   return null;},{vs:1/13,lh:2.4,ao:.25});}
 // 초승달 칼날(누운 채 빙글빙글)
 SS.make('moonB',22,22,3,(x,y,z)=>{const X=x+.5-11,Y=y+.5-11,ro=Math.hypot(X,Y),ri=Math.hypot(X-4.2,Y);if(ro>10||ri<8.4)return null;const e=Math.min(10-ro,ri-8.4);
  if(z!==1&&e<1)return null;return e<.9?'#ffffff':e<2?'#c8f4ff':'#8fe3ff';},{vs:1/16,ao:.15});
 // 23차 공성 발리스타(크고 화려하게): 금 장식 바퀴 넷·나무 틀·룬 고리 회전판·금 띠 몸통·강철 활 팔(끝에 푸른 결정)·시위·앞 룬 결정·방패판(붉은 문장)·양옆 깃발
 SS.make('ballista2',40,34,22,(x,y,z)=>{const X=x+.5,Y=y+.5-17,ay=Math.abs(Y),Z=z+.5;
  for(const wx of[8,31])if(ay>=14.5&&ay<=17&&Math.hypot(X-wx,Z-4.5)<=4.4){const r=Math.hypot(X-wx,Z-4.5),an=Math.atan2(Z-4.5,X-wx);if(r<1.3)return '#ffc85a';if(r>3.6)return(Math.round(an*4)%2)?'#e8bb55':'#4a3424';return Math.abs(Math.sin(an*3))<.3?'#a8642a':null;}
  if(Z>3&&Z<=6&&((ay>=10&&ay<=13.5)&&X>=3&&X<=37))return Z>5?(X%6<1?'#e8bb55':'#a8642a'):'#6a3a18';
  if(Z>3&&Z<=5&&((X>=6&&X<=8.5)||(X>=29&&X<=31.5))&&ay<=13.5)return '#6a3a18';
  const rp=Math.hypot(X-19,Y);if(Z>6&&Z<=8&&rp<=9.5){if(rp>8.8)return '#e8bb55';if(rp>6.4&&rp<7.4)return Z>7?'#8fe3ff':'#4fb3d9';return Z>7?'#5d6590':'#3b3e62';}
  if(Z>8&&Z<=12&&X>=4&&X<=37&&ay<=2.6){if([10,19,28].some(b=>Math.abs(X-b)<.8))return '#e8bb55';if(Z>11.4)return ay<1?'#dcbc8c':'#a8642a';return '#6a3a18';}
  if(Z>12&&Z<=14){const ax=30-Math.pow(ay/16,2)*8;if(Math.abs(X-ax)<=1.1&&ay<=16){if(ay>14.8)return Z>13?'#ffffff':'#8fe3ff';if(ay>13.5)return '#ffc85a';return Z>13?'#dfe6f3':'#5f6b8a';}}
  if(Z>13&&Z<=14){for(const s of[-1,1]){const ex=22,ey=s*16,dx=ex-10,dy=ey,t=clamp(((X-10)*dx+Y*dy)/(dx*dx+dy*dy),0,1);if(Math.hypot(X-10-dx*t,Y-dy*t)<.6)return '#fbf5ea';}}
  if(X>=35&&X<=39.5&&Z>8&&Z<=15&&ay<=2.6-Math.abs(Z-11.5)*.5){return(ay<.8&&Math.abs(Z-11.5)<1.2)?'#ffffff':(X>37.5?'#c8f4ff':'#8fe3ff');}
  if(X>=32&&X<=34&&Z>6&&Z<=11&&ay>=3&&ay<=8.5){if(ay>7.6||Z>10.4)return '#e8bb55';return (ay>4.6&&ay<6.6&&Z>7.4&&Z<9.6)?'#e0475f':'#5d6590';}
  for(const s of[-1,1]){const py=s*14.5;if(Math.abs(X-5)<=.7&&Math.abs(Y-py)<=.7&&Z>6&&Z<=21)return Z>20?'#ffc85a':'#3b3e62';
   if(X>=0.5&&X<4.4&&Math.abs(Y-py)<=.6&&Z>13.5&&Z<=20.5-(4.4-X)*.6)return (X<1.4||Z>19.6)?'#e8bb55':'#e0475f';}
  return null;},{vs:1/16,ao:.3});
 SS.make('gbolt2',36,9,5,(x,y,z)=>{const X=x+.5,ay=Math.abs(y+.5-4.5),Z=z+.5;if(Z<1||Z>4)return null;
  if(X>=27){const w=(36-X)*.5;if(ay<=w&&Math.abs(Z-2.5)<=1.4)return X>=34.5?'#ffffff':(ay>w-.8?'#8fe3ff':(Z>3?'#dfe6f3':'#93a0c4'));return null;}
  if(X<=6&&ay<=3.6-X*.45&&Math.abs(Z-2.5)<=.6)return X<1.5?'#e8bb55':'#e0475f';
  if(ay<=.7&&Math.abs(Z-2.5)<=.8){if(X>9&&X<26&&Math.floor(X)%5===0)return '#ffc85a';return Z>2.6?'#a8642a':'#6a3a18';}return null;},{vs:1/16,ao:.25});
})();

// 23차 보스 복셀 모델: 돌 간수(bs*) · 가시 간수(bt*). +x = 앞, z = 위. 1칸 = 1/22 타일(BVS), 층 높이 BLH
const BVS=1/22,BLH=2.3;
(()=>{const hx=(a,b,c)=>{let n=(a*73856093^b*19349663^c*83492791)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;};
 const sm=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
 // shape(X,Y,Z)=속, paint(X,Y,Z,s): s.top/fr/bk/l/r = 그 방향이 비어 있음(겉면)
 const V=(id,w,d,h,shape,paint,o)=>SS.make(id,w,d,h,(x,y,z)=>{const X=x+.5,Y=y+.5,Z=z+.5;if(!shape(X,Y,Z))return null;
  const s={top:!shape(X,Y,Z+1),bot:!shape(X,Y,Z-1),fr:!shape(X+1,Y,Z),bk:!shape(X-1,Y,Z),l:!shape(X,Y-1,Z),r:!shape(X,Y+1,Z)};s.out=s.top||s.fr||s.bk||s.l||s.r||s.bot;
  return paint(X,Y,Z,s,x,y,z);},Object.assign({vs:BVS,lh:BLH,ao:.28},o||{}));
 const se=(a,b,c,p)=>Math.pow(Math.abs(a),p)+Math.pow(Math.abs(b),p)+Math.pow(Math.abs(c),p);
 // ---------- 돌 간수: 라벤더 돌 골렘 + 쇠 투구 띠·쇠 목줄·허리 쇠띠·쇠고랑 주먹, 가슴 주황 핵과 빛나는 금, 등 보라 결정, 이끼 ----------
 const ST=['#cbc2d6','#b4aac0','#9a90b0','#7e7698','#5e5470','#4e4560'];
 const stone=(X,Y,Z,s,k)=>{const c=hx(Math.floor(X/4+Z*.13),Math.floor(Y/4),Math.floor(Z/4.6));const sx=(X/4+Z*.13)%1,sy=(Y/4)%1,sz=(Z/4.6)%1;
  const seam=(sx<.14||sy<.14||sz<.12)&&hx(Math.floor(X),Math.floor(Y),Math.floor(Z))>.25;
  let i=s.top?0:(s.fr||s.r)?1:s.l?2:3;i+=c>.7?1:c<.2?-1:0;if(seam)i+=s.top?2:1;if(k)i+=k;return ST[clamp(i,0,5)];};
 const moss=(X,Y,Z)=>{const n=hx(Math.floor(X/2),Math.floor(Y/2),7)+hx(Math.floor(X),Math.floor(Y),Math.floor(Z))*.3;return n>1?'#a0cc60':n>.82?'#7fae5a':'#5e8a3c';};
 const stShape=(X,Y,Z)=>{
  if(Z<=7){if(se((X-11)/7.4,(Y-17)/9.2,(Z-3.8)/4.2,2.6)<=1)return 1;}
  const wf=.74+.26*sm(5,20,Z);if(Z>=4&&Z<=28&&se((X-11)/9.6,(Y-17)/(11.6*wf),(Z-16.5)/12,2.7)<=1)return 1;
  for(const s of[-1,1]){const n=hx(Math.floor(X/2),Math.floor(Y/2),Math.floor(Z/2))*.7;if(Math.hypot((X-10.5)/1.05,Y-17-s*12.2,(Z-22.5)/.95)<=6.4-n)return 1;}
  if(Z>=26&&Z<=30&&Math.hypot(X-11,Y-17)<=6.2)return 1; // 목
  for(const c of[[4.2,10.5,22,13,2.6],[3.4,16.5,24,15,3],[4.6,22.5,22,11.5,2.4],[7.4,6.2,25,8,1.8]]){const k=(Z-c[2])/c[3];if(k<0||k>1)continue;const ax=c[0]-k*2.6,r=c[4]*Math.pow(1-k,.75)+.35;if(Math.max(Math.abs(X-ax),Math.abs(Y-c[1]))<=r&&Math.abs(X-ax)+Math.abs(Y-c[1])<=r*1.45)return 2;}
  return 0;};
 V('bsTorso',22,34,40,(X,Y,Z)=>stShape(X,Y,Z)>0,(X,Y,Z,s)=>{const sh=stShape(X,Y,Z);
  if(sh===2){const t=hx(Math.floor(X),Math.floor(Y),Math.floor(Z));return s.top||Z>34?'#e4d6ff':s.fr||s.r?(t>.5?'#c6b0f2':'#b08cff'):s.l?'#7458c0':'#46307e';}
  const ny=Y-17;
  if(Z>=26&&Z<=29&&s.out&&Math.hypot(X-11,ny)>4.6){if(Math.abs(ny)<1&&X>14)return '#e8bb55';return Z>=28.5?'#7480a8':(Math.floor(Math.atan2(ny,X-11)*3)%2?'#3b3e62':'#5d6590');} // 쇠 목줄
  if(Z>=5.5&&Z<=8.2&&s.out){if(X>16&&Math.abs(ny)<1.6)return Z>7?'#ffc85a':'#e8bb55';return Z>7.6?'#7480a8':((Math.floor(Y/3))%3===0&&s.fr?'#93a0c4':'#3b3e62');} // 허리 쇠띠 + 금 버클
  if(s.out&&X>12.4&&Z>=8.2&&Z<=27){for(const sd of[-1,1]){const c=sd*(3.2+(Z-8.2)*.4),q=Math.abs(ny-c);if(q<1.6&&Math.hypot(ny,Z-16.5)>4.9){if(q<.7&&Math.floor(Z)%3===0)return '#ffc85a';return q>1.05?'#2f3050':(s.top?'#93a0c4':'#5d6590');}}} // 28차: 가슴 쇠 띠(V자) + 금 리벳
  if(Z>=1&&Z<5.5&&s.out&&X>13.6){const f=Math.floor((ny+20)/3.4)%2;return Z<2.2?'#e8bb55':f?'#5d6590':'#4a5078';} // 허리 아래 쇠 판
  if(s.fr&&X>15){const cy=0,cz=16.5,r=Math.hypot(ny-cy,Z-cz);
   if(r<1.5)return '#fff0b0';if(r<2.6)return '#ffc85a';if(r<3.5)return '#e8963a';if(r<4.3)return '#2a1a24';
   for(const a of[-2.3,-.75,.6,2.15,1.35,-1.5]){const ux=Math.cos(a),uy=Math.sin(a),t=ny*ux+(Z-cz)*uy,q=Math.abs(-ny*uy+(Z-cz)*ux+Math.sin(t*1.3)*.8);if(t>3.8&&t<9.5-Math.abs(a)*.6&&q<.62)return t<5.6?'#ffc85a':'#e8963a';}}
  if(s.top&&Z>19&&(hx(Math.floor(X/3),Math.floor(Y/3),3)>.8||(Math.abs(Math.abs(ny)-12)<3.2&&hx(Math.floor(X/2),Math.floor(Y/2),4)>.72)))return moss(X,Y,Z);
  return stone(X,Y,Z,s);},{ao:.3});
 const hdShape=(X,Y,Z)=>{const ny=(Y-8.5);if(Z<4&&se((X-8.6)/6.2,ny/6.2,(Z-4)/3.6,2.4)<=1)return 1;if(Z>=3&&Z<=13&&se((X-8)/7,ny/7.4,(Z-8)/5.6,3)<=1)return 1;
  if(Z>=8.2&&Z<=10.2&&X>=12&&X<=15.6&&Math.abs(ny)<=6.6)return 1; // 이마 턱
  for(const s of[-1,1]){const k=(Z-11)/4.5;if(k>=0&&k<=1&&Math.hypot(X-7.4,ny-s*(5.6+k*1.6))<=1.9*(1-k)+.4)return 2;}return 0;};
 for(const enr of[0,1])V(enr?'bsHeadR':'bsHead',17,17,16,(X,Y,Z)=>hdShape(X,Y,Z)>0,(X,Y,Z,s)=>{const ny=Y-8.5,sh=hdShape(X,Y,Z);
  if(sh===2)return Z>14?'#e2dbea':s.fr||s.r?'#b4aac0':'#7e7698';
  if(s.fr&&X>=13&&Z>=6&&Z<=7.9&&Math.abs(ny)>=1.4&&Math.abs(ny)<=4.6){const c=Math.abs(Math.abs(ny)-3);return c<.6&&Z>6.8?(enr?'#ffffff':'#fff0b0'):(enr?'#ff7a8a':'#ffc85a');}
  if(s.fr&&X>=12.6&&Z>=5.2&&Z<=8.6&&Math.abs(ny)<=5.2)return '#2a1a24';
  if(s.fr&&Z>=2.4&&Z<=3.4&&Math.abs(ny)<=3)return '#2a1a24';
  if(s.out&&Z>=9.6&&Z<=11.6&&!(s.top&&Z>11)){if(Math.floor(Y+X)%4===0&&Z>10)return '#e6ecf7';return Z>11?'#93a0c4':'#5d6590';} // 쇠 투구 띠
  if(s.top&&Z>12&&hx(Math.floor(X/2),Math.floor(Y/2),5)>.86)return moss(X,Y,Z);
  return stone(X,Y,Z,s);});
 // 28차: 더 큰 쇠고랑 주먹(금 리벳) + 팔 덩어리(쇠 띠·금 리벳) + 견갑(쇠 판·금 테·리벳 + 보라 결정)
 const fsShape=(X,Y,Z)=>se((X-8.6)/7.6,(Y-8.5)/7.3,(Z-7.4)/6.8,3)<=1;
 V('bsFist',17,17,15,fsShape,(X,Y,Z,s)=>{
  if(X<6.6&&s.out){if(X<5.6&&X>4.4&&Math.floor(Y+Z)%4===0)return '#ffc85a';return Z>12.6?'#93a0c4':X<4.6?'#2f3050':(Z>11?'#7480a8':'#3b3e62');} // 쇠고랑
  if(s.fr&&X>13.4&&[5,8.5,12].some(v=>Math.abs(Y-v)<.6)&&Z<11)return '#4e4560';
  if((s.top||s.fr)&&X>11&&Z>10)return '#cbc2d6';
  return stone(X,Y,Z,s);},{ao:.25});
 V('bsArm',11,11,11,(X,Y,Z)=>se((X-5.5)/4.7,(Y-5.5)/4.5,(Z-5.5)/5.3,2.6)<=1,(X,Y,Z,s)=>{
  if(s.out&&Z>=4.6&&Z<=6.8){const a=Math.atan2(Y-5.5,X-5.5);if(Z>5.2&&Z<6.2&&Math.abs((((a+Math.PI)*3/Math.PI)%1)-.5)<.16)return '#ffc85a';return Z>6.2?'#7480a8':'#3b3e62';}
  return stone(X,Y,Z,s);},{ao:.25});
 V('bsPaul',16,16,14,(X,Y,Z)=>{if(Z>=.5&&se((X-8.4)/7.4,(Y-8)/7.4,(Z-4.6)/6.6,2.5)<=1)return 1;for(const[cx,cy,h,r]of[[4.6,6,13.6,1.9],[5.4,10.4,12,1.6]]){const k=(Z-6)/(h-6);if(k>=0&&k<=1&&Math.abs(X-cx)+Math.abs(Y-cy)<=r*(1-k)+.4)return 2;}return 0;},(X,Y,Z,s)=>{
  const sh=(()=>{if(Z>=.5&&se((X-8.4)/7.4,(Y-8)/7.4,(Z-4.6)/6.6,2.5)<=1)return 1;return 2;})();
  if(sh===2)return Z>11?'#e4d6ff':s.fr||s.r?'#b08cff':'#7458c0';
  if(Z>=5.4&&s.out){const d=Math.hypot(X-8.4,Y-8);if(Z<6.6)return Math.floor(Math.atan2(Y-8,X-8.4)*4)%2?'#e8bb55':'#a8642a'; // 금 테
   if(s.top&&Math.abs(d-4)<.6&&Math.floor(Math.atan2(Y-8,X-8.4)*1.9+9)%2===0)return '#ffc85a'; // 리벳
   return s.top?(d<2.4?'#93a0c4':'#7480a8'):(s.fr||s.r)?'#5d6590':'#3b3e62';}
  return stone(X,Y,Z,s);},{ao:.25});
 V('bsLeg',13,13,13,(X,Y,Z)=>{if(Z<=3.5)return se((X-7)/6.2,(Y-6.5)/5.6,(Z-2)/2.4,2.4)<=1;return se((X-6.4)/4.8,(Y-6.5)/4.9,(Z-8)/6,2.8)<=1;},(X,Y,Z,s)=>{if(Z<3&&X>10&&s.fr&&Math.abs(Y-6.5)%3<.8)return '#4e4560';return stone(X,Y,Z,s);},{ao:.32});
 // ---------- 가시 간수: 나무껍질 기사(덩굴·장미 감김, 가슴 호박빛 금, 왼어깨 강철 견갑, 등 큰 장미, 붉은 허리 천) + 뿔 관(꽃) + 초록 눈빛 ----------
 const BK=['#8a6a46','#7a5636','#6b5236','#4a3424','#3a200e'];
 const bark=(X,Y,Z,s,cx,cy)=>{const a=Math.atan2(Y-cy,(X-cx)*1.25),g=((a/TAU*9+Z*.035+hx(Math.floor(a*4),0,9)*.3)%1+1)%1;let i=s.top?0:g<.2?3:g>.86?0:(s.fr||s.r)?1:2;
  if(hx(Math.floor(X),Math.floor(Y),Math.floor(Z))>.93)i++;return BK[clamp(i,0,4)];};
 const rose=(t,k)=>t<.18?'#ff7a8a':t<.5?'#e0475f':t<.8?'#c4475f':k?'#6e1f33':'#9a2a3c';
 const tR=(Z)=>[5.6+1.8*sm(8,26,Z),6.4+5.4*sm(10,29,Z)-1.2*sm(31,35,Z)];
 const vinePt=(Z,ph,cx,cy)=>{const a=Z*.33+ph,[rx,ry]=tR(Z);return[cx+Math.cos(a)*rx,cy+Math.sin(a)*ry];};
 const ttShape=(X,Y,Z)=>{const cx=11,cy=15;
  if(Z<=35){const[rx,ry]=tR(Z);if(((X-cx)/rx)**2+((Y-cy)/ry)**2<=1)return 1;}
  if(Z>=27&&Z<=35){const d=Math.hypot((X-cx-.5)*1.05,Y-(cy-10.6),(Z-28.5)*1.25);if(d<=5.4)return 4;} // 왼어깨 견갑(둥근 판)
  {const d=Math.hypot(X-(cx-6.6),Y-(cy+1),(Z-29)*1);if(d<=5.6)return 5;} // 등 장미
  for(const ph of[0,2.1,4.2]){const[vx,vy]=vinePt(Z,ph,cx,cy);if(Z<=34&&Math.hypot(X-vx,Y-vy)<=1.3)return 6;}
  if(Z>=34&&Z<=37&&Math.hypot(X-cx,Y-cy)<=3.4)return 1;
  for(const[bx,bz,l]of[[12,33,5],[9,32,4]]){const k=(Z-bz)/l;if(k>=0&&k<=1&&Math.hypot(X-bx-k*.8,Y-(cy+10.5+k*1.6))<=1-k*.5+.2)return 7;} // 오른어깨 가지
  return 0;};
 V('btTorso',22,30,40,(X,Y,Z)=>ttShape(X,Y,Z)>0,(X,Y,Z,s)=>{const cx=11,cy=15,sh=ttShape(X,Y,Z),ny=Y-cy;
  if(sh===3){if(Z<1.6&&hx(Math.floor(Y),7,1)>.45)return '#6e1f33';const f=(Math.floor(Y)%3===0);return Z>9.6?'#e8bb55':f?'#6e1f33':s.fr?'#c4475f':'#a8324a';}
  if(sh===4){const d=Math.hypot((X-cx-.5)*1.05,Y-(cy-10.6));if(Math.abs(d-4.2)<.45||Math.abs(d-2.2)<.4)return '#5d6590';if(s.top&&hx(Math.floor(X),Math.floor(Y),3)>.82)return '#e8bb55';return s.top&&Z>33?'#e6ecf7':s.top?'#b9c4de':s.fr||s.r?'#93a0c4':'#5d6590';}
  if(sh===5){const dx=X-(cx-6.6),dy=Y-(cy+1),dz=Z-29,r=Math.hypot(dx,dy,dz),a=Math.atan2(dz,dy);if(r>4.9&&dx>-1)return '#2f8a46';const t=((a*2.5+r*1.2)%1+1)%1;return rose(t,r<2);}
  if(sh===6){if(hx(Math.floor(X),Math.floor(Y),Math.floor(Z))>.88)return '#dcbc8c';if(Math.floor(Z)%6===4&&s.out)return rose(hx(Math.floor(X),Math.floor(Y),Math.floor(Z)),0);return s.top||s.fr?'#5cc46a':'#2f8a46';}
  if(sh===7)return Z>36?'#5cc46a':'#4a3424';
  if(s.fr&&X>cx+3){const q=Math.abs(ny-Math.sin(Z*.9)*1.4-.3);if(Z>=15&&Z<=29&&q<1.2+(Math.abs(Z-22)<3?.9:0))return Math.abs(Z-22)<2.4&&q<1?'#fff0b0':q<.7?'#ffc85a':'#e8963a';}
  if(s.top&&hx(Math.floor(X/2),Math.floor(Y/2),11)>.78)return moss(X,Y,Z);
  if(Z>=10&&Z<=11.4&&s.out)return '#2f8a46'; // 덩굴 허리띠
  return bark(X,Y,Z,s,cx,cy);},{ao:.32});
 const antl=(X,Y,Z,sd)=>{const P=[[7,8+sd*3,15],[6.4,8+sd*5,19],[5.6,8+sd*7.4,23],[5,8+sd*8.4,25.4]],T=[[[6.4,8+sd*5,19],[8.6,8+sd*7.2,22.4]],[[5.6,8+sd*7.4,23],[7.4,8+sd*6.2,25.6]],[[6.6,8+sd*4.2,17],[4.4,8+sd*5.8,19.6]]];
  const seg=(a,b,r)=>{const vx=b[0]-a[0],vy=b[1]-a[1],vz=b[2]-a[2],L2=vx*vx+vy*vy+vz*vz,t=clamp(((X-a[0])*vx+(Y-a[1])*vy+(Z-a[2])*vz)/L2,0,1);return Math.hypot(X-a[0]-vx*t,Y-a[1]-vy*t,Z-a[2]-vz*t)<=r*(1-t*.35);};
  for(let i=0;i<P.length-1;i++)if(seg(P[i],P[i+1],1.05))return 1;for(const[a,b]of T)if(seg(a,b,.8))return 2;return 0;};
 const thShape=(X,Y,Z)=>{const ny=Y-8;if(Z>=1&&Z<=14.6&&se((X-7.2)/5.4,ny/5.2,(Z-7.6)/6.6,2.3)<=1)return 1;
  if(Z>=12&&Z<=15){const r=Math.hypot((X-7)/1.05,ny);if(r>=3.4&&r<=5.9)return 3;}for(const a of[.5,1.6,2.7,-.6,-1.7,-2.8]){if(Math.hypot(X-7-Math.cos(a)*5.2,Y-8-Math.sin(a)*5.4,Z-15.2)<=1.5)return 6;} // 꽃 관(잎 고리 + 장미 6)
  for(const sd of[-1,1]){const a=antl(X,Y,Z,sd);if(a)return 3+a;}return 0;};
 for(const enr of[0,1])V(enr?'btHeadR':'btHead',14,16,27,(X,Y,Z)=>thShape(X,Y,Z)>0,(X,Y,Z,s)=>{const ny=Y-8,sh=thShape(X,Y,Z),h=hx(Math.floor(X),Math.floor(Y),Math.floor(Z));
  if(sh===6){const a=Math.atan2(Y-8,X-7),q=((a*3+Z)%1+1)%1;return Z>15.6?(q<.4?'#ff7a8a':'#e0475f'):(q<.5?'#c4475f':'#9a2a3c');}
  if(sh===3){if(s.top&&h>.86)return '#fbf5ea';return s.top?(h>.5?'#5cc46a':'#7fae5a'):'#2f8a46';}
  if(sh===4||sh===5){if(sh===5&&!thShape(X,Y,Z+1))return '#dcbc8c';if(h>.94)return '#fbf5ea';return s.top?'#8a6a46':s.fr||s.r?'#6b5236':'#4a3424';}
  if(s.fr&&X>=11&&Z>=8.4&&Z<=10.4&&Math.abs(ny)>=1.2&&Math.abs(ny)<=3.6){const c=Math.abs(Math.abs(ny)-2.4)<.7&&Z>9.2;return c?(enr?'#ffffff':'#d4f8e6'):(enr?'#e0475f':'#5cc46a');}
  if(s.fr&&X>=10.6&&Z>=10.4&&Z<=11.6&&Math.abs(ny)<=4.2)return '#2a1a24';
  if(s.fr&&X>=10&&Z>=3.4&&Z<=5.2&&Math.abs(ny)<=2.4+(Z>4.3?0:-1)&&Math.abs(ny)%1.4>.3)return '#2a1a24';
  if(s.fr&&X>=10&&Z>5.2&&Z<8.4&&Math.abs(Math.abs(ny)-3.4)<.6)return '#8a6a46';
  return bark(X,Y,Z,s,7.2,8);},{ao:.25});
 V('btSeg',7,7,7,(X,Y,Z)=>Math.hypot(X-3.5,Y-3.5,Z-3.5)<=3.1||(Math.abs(X-3.5)<.6&&Y<1.2&&Math.abs(Z-4.5)<.6),(X,Y,Z,s)=>{if(Y<1.2)return '#dcbc8c';const a=Math.atan2(Z-3.5,Y-3.5);return Math.abs(((a+X*.9)%2.1+2.1)%2.1)<.7?'#2f8a46':s.top?'#8a6a46':'#6b5236';},{ao:.2});
 V('btClaw',13,12,10,(X,Y,Z)=>{if(se((X-4.6)/4,(Y-6)/4.6,(Z-5.6)/3.8,2.4)<=1)return 1;for(const v of[2.6,6,9.4]){const k=(X-7)/5.6;if(k>=0&&k<=1&&Math.abs(Y-v)<=1.1-k*.5&&Math.abs(Z-(5-k*k*3.6))<=1.1-k*.5)return 2;}return 0;},(X,Y,Z,s)=>{if(X>11.4)return '#fbf5ea';if(X>7)return s.top?'#8a6a46':'#4a3424';if(X<1.6&&s.out)return '#2f8a46';return bark(X,Y,Z,s,4.6,6);},{ao:.22});
 V('btArm',10,10,12,(X,Y,Z)=>se((X-5)/4.1,(Y-5)/4,(Z-6)/5.7,2.2)<=1,(X,Y,Z,s)=>{const a=Math.atan2(Y-5,X-5),v=((a/TAU+Z*.09)%1+1)%1;
  if(v<.17&&s.out){if(Math.floor(Z)%5===2)return rose(hx(Math.floor(X),Math.floor(Y),Math.floor(Z)),0);return hx(Math.floor(X),Math.floor(Y),Math.floor(Z))>.84?'#fbf5ea':(s.top||s.fr?'#5cc46a':'#2f8a46');}
  return bark(X,Y,Z,s,5,5);},{ao:.22}); // 28차: 넝쿨 감긴 나무 팔
 V('btWhipR',7,7,7,(X,Y,Z)=>Math.hypot(X-3.5,Y-3.5,(Z-3.5)*1.1)<=2.9,(X,Y,Z,s)=>{if(Z<2.2)return '#2f8a46';const a=Math.atan2(Y-3.5,X-3.5);return rose((((a*2.5+Z*.7)%1)+1)%1,0);},{ao:.15}); // 채찍 마디 장미
 V('btWhip',5,5,5,(X,Y,Z)=>Math.hypot(X-2.5,Y-2.5,Z-2.5)<=1.6||(Math.abs(X-2.5)<.6&&Math.abs(Y-2.5)<.6&&Z>3.6)||(Math.abs(Z-2.5)<.6&&Math.abs(X-2.5)<.6&&(Y<1||Y>4)),(X,Y,Z)=>Z>3.8||Y<1||Y>4?'#dcbc8c':Z>2.6?'#5cc46a':'#1d5030',{ao:.15});
 V('btLeg',14,14,15,(X,Y,Z)=>{if(Z<=2.6){const a=Math.atan2(Y-7,X-7),r=Math.hypot(X-7,Y-7);return r<=4.6||(r<=6.8&&Math.cos(a*5+1)>.55&&Z<=1.6);}return se((X-7)/4.7,(Y-7)/4.6,(Z-8.6)/6.6,2.4)<=1;},(X,Y,Z,s)=>{if(Z>9&&Z<12&&s.fr)return moss(X,Y,Z);if(Z<2&&Math.hypot(X-7,Y-7)>4.4)return '#4a3424';return bark(X,Y,Z,s,7,7);},{ao:.35});
 V('tseed',9,9,9,(X,Y,Z)=>se((X-4.5)/3.6,(Y-4.5)/3.6,(Z-4.2)/3.9,2.2)<=1||(Math.hypot(X-4.5,Y-4.5)<1&&Z>7.4),(X,Y,Z,s)=>{if(Z>7.4)return '#e0475f';const a=Math.atan2(Y-4.5,X-4.5);if(Math.abs(Math.sin(a*3))<.18&&s.out)return '#dcbc8c';return s.top?'#7fae5a':Z<3?'#1d5030':'#2f8a46';},{vs:1/14,ao:.3});
 // 23차 보스 필살기 소품: 돌기둥(안전지대) · 가시 덤불(가시 벽) · 큰 장미(안전지대) · 장미 봉오리
 V('bpillar',11,11,28,(X,Y,Z)=>{const r=Math.hypot(X-5.5,Y-5.5),n=hx(Math.floor(Math.atan2(Y-5.5,X-5.5)*2),0,Math.floor(Z/3))*.7;if(Z<=2)return r<=5.3;if(Z>=26)return r<=4.2-n*1.2&&hx(Math.floor(X),Math.floor(Y),1)>.25;return r<=4.4-n*.5;},
  (X,Y,Z,s)=>{if((Z>=4&&Z<=5.6)||(Z>=21&&Z<=22.6)){if(Math.floor(X+Y)%4===0)return '#b9c4de';return Z%2>1?'#5d6590':'#3b3e62';}if(s.top&&Z>24&&hx(Math.floor(X),Math.floor(Y),2)>.5)return moss(X,Y,Z);return stone(X,Y,Z,s);},{vs:1/16,lh:2.5,ao:.35});
 V('tthorn',10,10,13,(X,Y,Z)=>{if(Z<=2.4&&Math.hypot(X-5,Y-5)<=3.4)return 1;for(const[a,l,tilt]of[[0,12.4,.2],[2.1,10,.5],[4.2,11,.45],[1.1,8,.7],[3.2,7.6,.75],[5.3,8.6,.6]]){const k=Z/l;if(k>1)continue;const cx=5+Math.cos(a)*tilt*Z*.45,cy=5+Math.sin(a)*tilt*Z*.45,r=(1-k)*1.7+.25;if(Math.hypot(X-cx,Y-cy)<=r)return 2;}return 0;},
  (X,Y,Z,s)=>{const top=!s.top?0:1;if(Z>9)return '#fbf5ea';if(Z>6.4)return top?'#dcbc8c':'#a89b84';if(Z<=2.4)return '#1d5030';return (s.fr||s.r)?'#2f8a46':'#1d5030';},{vs:1/16,lh:2.6,ao:.4});
 V('trose',16,16,9,(X,Y,Z)=>{const r=Math.hypot(X-8,Y-8);if(Z<=1.6)return r<=7.6&&(r<=4.5||Math.cos(Math.atan2(Y-8,X-8)*5)>-.2);return r<=6.6-Z*.42;},
  (X,Y,Z,s)=>{const r=Math.hypot(X-8,Y-8),a=Math.atan2(Y-8,X-8);if(Z<=1.6&&r>4.8)return r>6.6?'#1d5030':'#2f8a46';const t=((a*2.2/TAU*5+r*.42+Z*.25)%1+1)%1;if(r<1.4&&s.top)return '#6e1f33';return s.top?(t<.22?'#ffc0c6':t<.55?'#ff7a8a':'#e0475f'):(t<.5?'#c4475f':'#9a2a3c');},{vs:1/16,lh:2.5,ao:.3});
 V('tbud',6,6,8,(X,Y,Z)=>{if(Z<4)return Math.hypot(X-3,Y-3)<=.9;return Math.hypot(X-3,Y-3)<=2.5-Math.abs(Z-5.8)*.55;},(X,Y,Z,s)=>Z<4?'#2f8a46':Z<4.8?'#5cc46a':(s.top?'#ff7a8a':'#c4475f'),{vs:1/16,lh:2.5,ao:.25});
 // 23차 맵 꾸밈 소품 — 감옥: 쇠 우리(막음)·해골·짚더미·쥐 / 숲: 풀·꽃 3색·작은 버섯 / 성: 갑옷 동상(막음)·촛대(막음)
 V('cage',12,12,20,(X,Y,Z)=>{const ax=Math.abs(X-6),ay=Math.abs(Y-6),e=Math.max(ax,ay);if(Z<=1.4)return e<=5.8;if(Z>=17&&Z<=18.6)return e<=5.8&&e>4.4;
  if(e>4.9&&e<=5.8&&((ax>4.9&&Math.round(Y)%3===0)||(ay>4.9&&Math.round(X)%3===0)||(ax>4.9&&ay>4.9)))return 1;if(Z<=3.4&&Math.hypot(X-5.6,Y-6.4,(Z-2.2)*1.2)<=1.6)return 2;return 0;},
  (X,Y,Z,s)=>{const e=Math.max(Math.abs(X-6),Math.abs(Y-6));if(e<4&&Z<=3.4)return (s.fr&&Z>1.8&&Z<2.8&&Math.abs(Y-6.4)>.4&&Math.abs(Y-6.4)<1.2)?'#2a1a24':'#f2e7d6';if(Z<=1.4)return s.top?'#5e5a72':'#3a3a4e';return s.top?'#93a0c4':(s.fr||s.r)?'#5d6590':'#3b3e62';},{vs:1/16,lh:2.5,ao:.3});
 V('skull',6,6,5,(X,Y,Z)=>Math.hypot(X-3,Y-3,(Z-2.6)*1.1)<=2.4||(Z<1.8&&X>3.2&&X<5.2&&Math.abs(Y-3)<1.3),(X,Y,Z,s)=>{if(s.fr&&X>4.3&&Z>2.2&&Z<3.4&&Math.abs(Math.abs(Y-3)-1)<.5)return '#2a1a24';return s.top?'#fbf5ea':'#cbc2d6';},{vs:1/20,lh:2,ao:.3});
 V('straw',12,9,3,(X,Y,Z)=>{const r=((X-6)/5.6)**2+((Y-4.5)/3.8)**2;return r<=1-Z*.22&&hx(Math.floor(X),Math.floor(Y),Math.floor(Z))>.18;},(X,Y,Z)=>{const h=hx(Math.floor(X),Math.floor(Y),Math.floor(Z));return h>.75?'#e8bb55':h>.4?'#dcbc8c':'#a89b84';},{vs:1/18,lh:2,ao:.35});
 V('rat',8,4,4,(X,Y,Z)=>Math.hypot((X-3.6)/2.6,Y-2,(Z-1.6)*1.2)<=1.5||(X>.4&&X<1.6&&Math.abs(Y-2)<.6&&Z<2),(X,Y,Z,s)=>{if(X<1.4)return '#c0b6cc';if(X>5.4)return Z>1.5&&Math.abs(Y-2)>.4?'#ff7a8a':'#8f8bab';return s.top?'#8f8bab':'#5e5a72';},{vs:1/20,lh:2,ao:.25});
 V('grass',7,7,6,(X,Y,Z)=>{for(const[bx,by,hh,lx,ly]of[[3.5,3.5,6,.3,0],[2,4.5,4.6,-.4,.3],[5,2.5,5,.4,-.3],[4.6,5,3.8,.2,.5],[2.4,2.2,4,-.3,-.4]]){if(Z<=hh&&Math.hypot(X-bx-lx*Z,Y-by-ly*Z)<=.75)return 1;}return 0;},(X,Y,Z)=>Z>4.4?'#a0cc60':Z>2.4?'#5cc46a':'#2f8a46',{vs:1/18,lh:2,ao:.4});
 for(const[id,c0,c1]of[['flowerP','#ff7a8a','#e0475f'],['flowerY','#fff0b0','#ffc85a'],['flowerW','#fbf5ea','#cbc2d6']])
  V(id,6,6,7,(X,Y,Z)=>{if(Z<=4.4)return Math.hypot(X-3,Y-3)<=.6||(Z<=1.6&&Math.hypot(X-2,Y-3.6)<=.7);if(Z<=6)return Math.hypot(X-3,Y-3)<=2.1&&(Math.hypot(X-3,Y-3)<=.8||Math.cos(Math.atan2(Y-3,X-3)*5)>-.1);return 0;},(X,Y,Z,s)=>{if(Z<=4.4)return '#2f8a46';if(Math.hypot(X-3,Y-3)<=.8)return id==='flowerY'?'#e8963a':'#ffc85a';return s.top?c0:c1;},{vs:1/18,lh:2,ao:.25});
 V('mushS',8,8,5,(X,Y,Z)=>{for(const[bx,by,hh,r]of[[3,3.6,4.6,2],[5.6,4.6,3.4,1.5],[4,6,2.6,1.2]]){if(Z<hh-1.2&&Math.hypot(X-bx,Y-by)<=.6)return 1;if(Z>=hh-1.2&&Z<=hh&&Math.hypot(X-bx,Y-by)<=r*(1-(Z-hh+1.2)*.25))return 2;}return 0;},(X,Y,Z,s)=>{const h=hx(Math.floor(X),Math.floor(Y),Math.floor(Z));if(Z<2.2&&Math.hypot(X-3,Y-3.6)>.7&&Math.hypot(X-5.6,Y-4.6)>.7)return '#e6ecf7';return s.top?(h>.7?'#fbf5ea':'#b08cff'):'#7458c0';},{vs:1/18,lh:2,ao:.3});
 V('armor',12,12,32,(X,Y,Z)=>{const ny=Y-6.5,nx=X-6;
  if(Z<=2.4)return Math.max(Math.abs(nx),Math.abs(ny))<=4.6; // 받침
  if(Math.abs(ny-(-4.6))<.7&&Math.abs(nx-1.2)<.7&&Z<=29)return 3; // 미늘창 자루
  if(Z>=24&&Z<=31&&Math.abs(ny+4.6)<.6&&nx>=1.2&&nx<=1.2+(31-Z)*.5&&nx<=4.2)return 4; // 창날
  if(Z<=11&&Math.abs(Math.abs(ny)-1.6)<1.3&&Math.abs(nx)<1.4)return 1; // 다리
  if(Z>11&&Z<=13&&Math.hypot(nx,ny/1.2)<=3.1)return 1; // 치마 판
  if(Z>13&&Z<=21&&Math.hypot(nx/2.4,ny/3.2)<=1-(Z<15?.1:0))return 1; // 몸통
  if(Z>18&&Z<=21.6&&Math.abs(Math.abs(ny)-3.2)<1.4&&Math.abs(nx)<2)return 1; // 견갑
  if(Z>21&&Z<=26&&Math.hypot(nx,ny,(Z-23.6)*.9)<=2.3)return 2; // 투구
  if(Z>26&&Z<=30&&Math.abs(ny)<.7&&Math.abs(nx+.6-(Z-26)*.25)<1.1)return 5; // 깃털
  return 0;},(X,Y,Z,s,sh)=>{const t=(X,Y,Z)=>0,nx=X-6,ny=Y-6.5;
  if(Z<=2.4)return s.top?'#9a90b0':'#5e5470';
  if(Math.abs(ny+4.6)<.7&&Math.abs(nx-1.2)<.7&&Z<=24)return '#6a3a18';
  if(Z>=24&&Math.abs(ny+4.6)<.6&&nx>=.5)return Z>28?'#e6ecf7':'#b9c4de';
  if(Z>26)return '#e0475f';
  if(Z>21&&Z<=26){if(s.fr&&nx>1.4&&Z>23&&Z<24.2)return '#0b0a12';return s.top?'#e6ecf7':(s.fr||s.r)?'#b9c4de':'#7480a8';}
  if(Z>13&&Z<=21&&s.fr&&nx>1.6&&Math.abs(ny)<.7)return '#e8bb55';
  if(Z>11&&Z<=13)return '#a8324a';
  return s.top?'#e6ecf7':(s.fr||s.r)?'#93a0c4':'#5d6590';},{vs:1/16,lh:2.5,ao:.3});
 V('candle',8,8,27,(X,Y,Z)=>{const r=Math.hypot(X-4,Y-4);if(Z<=1.4)return r<=3.4&&Math.cos(Math.atan2(Y-4,X-4)*3)>.2||r<=1.2;if(Z<=20)return r<=.8;if(Z<=21.4)return (Math.abs(X-4)<.8&&Math.abs(Y-4)<=3.4)||r<=.9;if(Z<=25.4)return Math.hypot(X-4,Y-.9)<=.8||Math.hypot(X-4,Y-7.1)<=.8||(r<=.8);return 0;},
  (X,Y,Z)=>Z>21.4?(Z>24.6?'#fff0b0':'#fbf5ea'):Z>20?'#e8bb55':Z<1.6?'#5d6590':'#3b3e62',{vs:1/16,lh:2.5,ao:.25});
})();
// 24차 스테이지 3 보스 '몰락한 왕'(kg*) 복셀 모델 + 성 안(keep) 소품. +x = 앞, z = 위
// 33차: 같은 모양을 심연 색으로 한 번 더 → 왕 벨리안(bl*, 소품은 bl_brazier·bl_throne). CM = 색 바꿈표
const BLCM={'#7480a8':'#4a285a','#5d6590':'#3a2c4c','#4a5078':'#2e2240','#3b3e62':'#261a32','#2f3050':'#1c1428','#262640':'#160e1e',
 '#ffc85a':'#ff8ae0','#e8bb55':'#d04ab8','#a8642a':'#8a2080','#4a62b8':'#8a1a3a','#34489a':'#6e1f33','#24326e':'#4a0a24','#18224a':'#2e0f1a',
 '#f4ecff':'#fff0fa','#c8a8ff':'#ff8ae0','#8a64e0':'#d04ab8','#a87cff':'#f060c0','#b08cff':'#e04ab0','#e4d6ff':'#ffd0f0','#c8b4ff':'#ff9ae0',
 '#eef2ff':'#f0beff','#c4cce6':'#aa3cc8','#8a94b8':'#6e1e6e','#dfe6f3':'#f0beff','#a3b1cd':'#9632a0','#5f6b8a':'#4a1048','#ffffff':'#fff0fa',
 '#7fb6ff':'#ff8ae0','#e4f2ff':'#ffd0f0','#ff7a8a':'#ff8ae0','#ffe0e4':'#fff0fa','#ff4a5a':'#ff4ac0'};
const kgBuild=(PF,CM)=>{const hx=(a,b,c)=>{let n=(a*73856093^b*19349663^c*83492791)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;};
 const sm=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);},se=(a,b,c,p)=>Math.pow(Math.abs(a),p)+Math.pow(Math.abs(b),p)+Math.pow(Math.abs(c),p);
 const V=(id,w,d,h,shape,paint,o)=>SS.make(PF==='kg'?id:id.startsWith('kg')?PF+id.slice(2):PF+'_'+id,w,d,h,(x,y,z)=>{const X=x+.5,Y=y+.5,Z=z+.5;if(!shape(X,Y,Z))return null;
  const s={top:!shape(X,Y,Z+1),bot:!shape(X,Y,Z-1),fr:!shape(X+1,Y,Z),bk:!shape(X-1,Y,Z),l:!shape(X,Y-1,Z),r:!shape(X,Y+1,Z)};s.out=s.top||s.fr||s.bk||s.l||s.r||s.bot;
  const c=paint(X,Y,Z,s,x,y,z);return CM&&c&&CM[c]?CM[c]:c;},Object.assign({vs:BVS,lh:BLH,ao:.28},o||{}));
 // 흑강철(밝음→어둠) · 금 테 · 왕실 청색 망토 · 월광 보라 빛
 const KS=['#7480a8','#5d6590','#4a5078','#3b3e62','#2f3050','#262640'],GD=['#ffc85a','#e8bb55','#a8642a'],CP=['#4a62b8','#34489a','#24326e','#18224a'];
 const steel=(s,k)=>{let i=s.top?0:(s.fr||s.r)?1:s.l?2:3;return KS[clamp(i+(k||0),0,5)];};
 const kgShape=(X,Y,Z)=>{const ny=Y-18;
  if(Z<=9&&se((X-12)/7.6,ny/9.6,(Z-5)/5.2,2.4)<=1)return 1; // 허리 아래 판
  const wf=.78+.22*sm(6,22,Z);if(Z>=6&&Z<=31&&se((X-12.4)/9.6,ny/(11.4*wf),(Z-18.5)/12.8,2.8)<=1)return 1; // 흉갑
  if(Z>=30&&Z<=33.5&&Math.hypot(X-12,ny)<=5.6)return 1; // 목 가리개
  return 0;};
 V('kgTorso',24,36,36,(X,Y,Z)=>kgShape(X,Y,Z)>0,(X,Y,Z,s)=>{const sh=kgShape(X,Y,Z),ny=Y-18;
  if(sh===3){if(Math.abs(ny)>9.2-(31-Z)*.06)return GD[1];if(s.bk)return CP[Z>20?2:3];const f=Math.floor(Y/3)%2;return CP[s.top?0:f?1:2];}
  if(sh===2){if(Z<23.6&&s.out)return GD[s.top?0:1];if(s.top&&Math.abs(Math.abs(ny)-12.6)<1)return GD[0];return steel(s,s.top?0:hx(Math.floor(X/3),Math.floor(Y/3),5)>.6?1:0);}
  if(Z>=30){return Z>=33?GD[0]:steel(s);}
  if(Z>=7.5&&Z<=9.6&&s.out){if(X>16&&Math.abs(ny)<1.8)return Z>8.6?GD[0]:GD[1];return '#3a2430';} // 허리띠 + 금 버클
  if(Z<7.5){if(s.out&&Math.floor(Z)%3===0)return GD[2];return steel(s,Math.floor(Math.atan2(ny,X-12)*4)%2?1:0);} // 허리 아래 판 겹
  if(s.fr&&X>17){const cz=19.5,r=Math.hypot(ny,(Z-cz)*1.05);
   if(r<1.4)return '#f4ecff';if(r<2.6)return '#c8a8ff';if(r<3.5)return '#8a64e0';if(r<4.2)return GD[1];
   if(Z>cz+3.2&&Z<cz+6.4&&Math.abs(ny)<4.4&&(Z<cz+4.4||Math.abs(Math.abs(ny)-((Math.round(ny*.5)*2)))<.6))return GD[Z>cz+5?0:1]; // 왕관 문장
   if(Math.abs(ny)<.6&&Z<cz-4)return GD[2];}
  if(s.out&&(Math.abs((Z-6)%6)<.7)&&Z<29)return GD[2]; // 판 이음 금줄
  return steel(s);},{ao:.3});
 const hdS=(X,Y,Z)=>{const ny=Y-9;if(Z<=13.6&&se((X-9.2)/6.8,ny/6.6,(Z-6.8)/7,3)<=1)return 1;
  if(Z>12.4&&Z<=14.4){const r=Math.hypot(X-9,ny);if(r>=4.4&&r<=6.4)return 2;}
  if(Z>14.4&&Z<=19.8){const a=Math.atan2(ny,X-9),r=Math.hypot(X-9,ny),k=(Z-14.4)/(PF==='bl'?5.4:4.6),sp=Math.cos(a*(PF==='bl'?5:6));if(k<=1&&r>=4.6-k*.8&&r<=6.2-k*1.2&&sp>.35+k*.55)return 2;}
  return 0;};
 for(const enr of[0,1])V(enr?'kgHeadR':'kgHead',18,18,20,(X,Y,Z)=>hdS(X,Y,Z)>0,(X,Y,Z,s)=>{const ny=Y-9,sh=hdS(X,Y,Z);
  if(sh===2&&PF==='bl'){const a=Math.atan2(ny,X-9);if(Z>12.6&&Z<14.2&&Math.cos(a*5)>.86&&s.out)return '#fff0fa';if(Z>17.6)return '#d04ab8';return s.top?'#2a1848':(s.fr||s.r)?'#1d1b2e':'#0b0a12';}
  if(sh===2){const a=Math.atan2(ny,X-9);if(Z>12.6&&Z<14.2&&Math.cos(a*6)>.9&&s.out)return enr?'#ff7a8a':'#c8a8ff';return GD[s.top?0:(s.fr||s.r)?1:2];}
  if(s.fr&&X>=14){if(Z>=7&&Z<=8.8&&Math.abs(ny)<=4.8){const c=Math.abs(Math.abs(ny)-2.4);return c<.9?(enr?'#ffe0e4':'#f4ecff'):(enr?'#ff4a5a':'#a87cff');}
   if(Math.abs(ny)<=.8&&Z>=2.6&&Z<7)return '#14121f';if(Z>=11.2&&Z<=12.4)return GD[1];}
  if(Z>=11.6&&Z<=12.6&&s.out)return GD[2];
  return steel(s,s.top?0:Z<4?1:0);},{ao:.3});
 V('kgHand',10,10,10,(X,Y,Z)=>se((X-5)/4.3,(Y-5)/3.8,(Z-5)/4.3,2.5)<=1,(X,Y,Z,s)=>{if(s.fr&&X>7.6&&Z>5&&Math.floor(Y)%2===0)return GD[0];if(s.top&&Z>8)return GD[1];return steel(s);},{ao:.2});
 V('kgLeg',13,13,17,(X,Y,Z)=>{if(Z<=3.4)return se((X-7.4)/5.6,(Y-6.5)/3.8,(Z-1.7)/1.9,2.6)<=1;return Math.hypot(X-6.5,Y-6.5)<=4.4-Z*.05||(Z>=10.6&&Z<=13.4&&X>=9&&X<=11.6&&Math.abs(Y-6.5)<=2.4);},
  (X,Y,Z,s)=>{if(Z>=10.6&&Z<=13.4&&X>=9.6)return GD[s.top?0:1];if(Z>=15.6)return GD[2];if(Z<=3.4&&s.top&&Math.floor(X)%2)return KS[1];return steel(s,Z<3.4?1:0);},{ao:.32});
 // 28차: 겹 견갑(금 테 3줄·보라 보석) · 팔 마디(금 고리)
 V('kgPaul',17,17,13,(X,Y,Z)=>Z>=.5&&se((X-8.6)/7.8,(Y-8.5)/7.9,(Z-4.4)/7,2.4)<=1&&!(Z<3.4&&X<4),(X,Y,Z,s)=>{const d=Math.hypot(X-8.6,Y-8.5);
  if(s.top&&Math.hypot(X-11.2,Y-8.5)<1.5)return Z>10.4?'#e4d6ff':'#b08cff';
  if(s.out&&[3.4,6.6,9.4].some(b=>Math.abs(Z-b)<.55))return GD[s.top?0:1];
  if(s.out&&Z<3.4)return GD[2];
  return steel(s,s.top?(d<3?0:1):0);},{ao:.28});
 V('kgArm',10,10,11,(X,Y,Z)=>se((X-5)/4.2,(Y-5)/4,(Z-5.5)/5.3,2.5)<=1,(X,Y,Z,s)=>{if(s.out&&Math.abs(Z-5.5)<.8)return GD[s.top?0:1];if(s.out&&Math.abs(Z-2)<.5)return GD[2];return steel(s);},{ao:.22});
 // 대검: 세운 모양(V, 칼날 위) · 눕힌 모양(H, 칼끝 +x). 칼날 가운데 월광 룬
 const bladeC=(s,Z,mid,rune)=>mid?(rune?'#f4ecff':'#a87cff'):(s.top?'#eef2ff':(s.fr||s.r)?'#c4cce6':'#8a94b8');
 V('kgSwordV',9,9,36,(X,Y,Z)=>{const ny=Y-4.5,nx=X-4.5;if(Z<=2.2)return Math.hypot(nx,ny,Z-1.2)<=1.6;if(Z<=7.4)return Math.hypot(nx,ny)<=.95;if(Z<=9)return Math.abs(nx)<=1.1&&Math.abs(ny)<=4.4-Math.abs(Z-8.2)*.5;
  const k=(Z-9)/27,w=(k<.86?2.2:2.2*(1-(k-.86)/.14))+.2;return k<=1&&Math.abs(ny)<=w&&Math.abs(nx)<=.85;},
  (X,Y,Z,s)=>{const ny=Y-4.5;if(Z<=2.2)return Z>1.6?GD[0]:GD[1];if(Z<=7.4)return Math.floor(Z)%2?'#3a2430':'#5a3646';if(Z<=9)return Math.abs(ny)<1?'#a87cff':GD[s.top?0:1];return bladeC(s,Z,Math.abs(ny)<.7,Math.floor(Z)%4===0);},{ao:.15});
 { const shp=(X,Y,Z)=>{const ny=Y-4.5,nx=X-4.5;if(Z<=2.2)return Math.hypot(nx,ny,Z-1.2)<=1.6;if(Z<=7.4)return Math.hypot(nx,ny)<=.95;if(Z<=9)return Math.abs(nx)<=1.1&&Math.abs(ny)<=4.4-Math.abs(Z-8.2)*.5;
   const k=(Z-9)/27,w=(k<.86?2.2:2.2*(1-(k-.86)/.14))+.2;return k<=1&&Math.abs(ny)<=w&&Math.abs(nx)<=.85;};
  // 28차: 칼끝이 아래인 대검(땅에 짚음) — 위 모양을 뒤집음, 층 높이 짧게
  V('kgSwordDn',9,9,36,(X,Y,Z)=>shp(X,Y,36-Z),(X,Y,Z,s)=>{const Zf=36-Z,ny=Y-4.5;if(Zf<=2.2)return Zf>1.6?GD[0]:GD[1];if(Zf<=7.4)return Math.floor(Zf)%2?'#3a2430':'#5a3646';if(Zf<=9)return Math.abs(ny)<1?'#b08cff':GD[s.bot?0:1];return Math.abs(ny)<.7?(Math.floor(Zf)%4===0?'#e4d6ff':'#b08cff'):(s.bot?'#dfe6f3':(s.fr||s.r)?'#a3b1cd':'#5f6b8a');},{ao:.12,lh:BLH*.72}); }
 V('kgSwordH',48,9,4,(X,Y,Z)=>{const ny=Y-4.5,nz=Z-2;if(X<=2.4)return Math.hypot(X-1.4,ny,nz)<=1.5;if(X<=8)return Math.hypot(ny,nz)<=.95;if(X<=9.6)return Math.abs(ny)<=4.4-Math.abs(X-8.8)*.5&&Math.abs(nz)<=1.1;
  const k=(X-9.6)/38,w=(k<.86?2.2:2.2*(1-(k-.86)/.14))+.2;return k<=1&&Math.abs(ny)<=w&&Math.abs(nz)<=.85;},
  (X,Y,Z,s)=>{const ny=Y-4.5;if(X<=2.4)return GD[0];if(X<=8)return Math.floor(X)%2?'#3a2430':'#5a3646';if(X<=9.6)return Math.abs(ny)<1?'#a87cff':GD[1];return bladeC(s,X,Math.abs(ny)<.7,Math.floor(X)%5===0);},{ao:.1});
 // 근위대 유령 검(필살기·검의 비): 내리꽂히는 빛 검
 V('kgSpec',7,7,26,(X,Y,Z)=>{const ny=Y-3.5,nx=X-3.5;if(Z>=22)return Math.hypot(nx,ny)<=.9;if(Z>=20)return Math.abs(nx)<=.8&&Math.abs(ny)<=3.2;const w=1.8*Math.min(1,Z/6)+.2;return Math.abs(ny)<=w&&Math.abs(nx)<=.6;},(X,Y,Z,s)=>Z>=20?'#e4d6ff':Math.abs(Y-3.5)<.6?'#ffffff':(s.top||s.fr)?'#c8b4ff':'#8a64e0',{vs:1/18,lh:2.6,ao:0});
 // 성 안 소품: 화로(푸른 불꽃, 막음) · 왕좌(보스 방 뒤, 막음) · 부서진 기둥 조각
 V('brazier',12,12,18,(X,Y,Z)=>{const r=Math.hypot(X-6,Y-6);if(Z<=1.6)return r<=4.2;if(Z<=11)return r<=1.1||(Z<=5&&Math.abs(r-(3.4-Z*.45))<.7&&Math.cos(Math.atan2(Y-6,X-6)*3)>.6);if(Z<=15)return r<=5.2-(15-Z)*.55&&(r>=3.8-(15-Z)*.5||Z<=12);return 0;},
  (X,Y,Z,s)=>{const r=Math.hypot(X-6,Y-6);if(Z>=13.6&&s.top&&r<4)return r<2?'#e4f2ff':'#7fb6ff';if(Z>11&&Math.abs(Z-13.8)<.7)return GD[1];return s.top?KS[1]:(s.fr||s.r)?KS[3]:KS[4];},{vs:1/16,lh:2.5,ao:.3});
 V('throne',20,22,34,(X,Y,Z)=>{const ny=Y-11,nx=X-10;if(Z<=3)return Math.abs(nx)<=9.6&&Math.abs(ny)<=10.6;if(Z<=11)return Math.abs(nx)<=6.4&&Math.abs(ny)<=7.6&&!(nx>-2&&Z>8&&Math.abs(ny)<5.6);
  if(nx<=-3.4&&nx>=-6.4&&Math.abs(ny)<=7.6-Math.max(0,Z-24)*.5&&Z<=33)return 1;if(Z<=15&&Math.abs(Math.abs(ny)-6.6)<1&&nx<=5.6)return 1;return 0;},
  (X,Y,Z,s)=>{const ny=Y-11,nx=X-10;if(Z<=3)return s.top?(Math.abs(ny)<3.4?CP[1]:KS[1]):KS[3];if(Z>8&&Z<=11&&s.top&&nx>-2)return CP[0];if(nx<=-3.4&&s.fr&&Math.abs(ny)<5&&Z>12&&Z<30)return Math.abs(ny)<4?CP[Z%4<2?1:2]:GD[1];
   if(Z>=30||(s.out&&(Z|0)%7===0))return GD[s.top?0:1];return steel(s);},{vs:1/16,lh:2.5,ao:.3});
};kgBuild('kg',null);kgBuild('bl',BLCM);


// ================= 도트 파이프라인 =================
const PAL=['#0b0a12','#14121f','#1d1b2e','#262640','#2f3050','#3b3e62','#4a5078','#5d6590','#7480a8','#93a0c4','#b9c4de','#e6ecf7','#ffffff',
'#102a40','#1d4a6e','#2f7fa8','#4fb3d9','#8fe3ff','#c8f4ff','#2a3a7a','#3f5cb8','#5f86e0','#a6c4ff',
'#2e0f1a','#5c1a2a','#9a2a3c','#e0475f','#ff7a8a','#ffc0c6',
'#3a200e','#6a3a18','#a8642a','#e8963a','#ffc85a','#fff0b0',
'#0f2a18','#1d5030','#2f8a46','#5cc46a','#a6ffb8',
'#2a1848','#46307e','#7458c0','#b08cff','#e4d6ff',
'#4a3424','#7a5636','#b08a5a','#dcbc8c','#344a1e','#5c8a34','#a0cc60','#3a3a4e','#5e5a72','#8f8bab',
'#4e463c','#5f564a','#7a6f5e','#8a7f6c','#a89b84','#f0cba8','#d9a582','#a8775a','#7a4228','#a8643e','#2b4a2a','#3d6a34','#1d3420','#6b5236','#8a6a46','#7a7890','#5e5c74','#46445a',
'#2a1a24','#1a1420','#4e4860','#46405a','#68607c','#2c2436','#38304a','#706886','#5a5272',
'#6e6688','#524a6a','#3a3450','#625a7c','#4a4462','#352f48','#7e7698','#5e5678','#443e5a','#9a90b0',
'#6e6470','#625866','#8c828e','#36303a','#9a8e9e','#7a6e80','#5a5064','#8a7e90','#6a5e72','#4e4458','#aa9eae',
'#4c7a46','#44703f','#84684c','#785e44','#2e4a2c','#8cba6a','#68744a',
'#d4f8e6','#7fd8b0','#3f9a7a','#2a6a56','#173a30','#c4e6a0','#7fae5a','#5e8a3c','#c08a5a','#5a3a24',
'#c6b0f2','#a88ae6','#5a3f9a','#3e2a78','#24183a','#e8bb55','#cbc2d6','#c0b6cc','#b4aac0','#5e5470','#4e4560','#f4a6b8',
'#c4475f','#a8324a','#6e1f33','#dfe6f3','#a3b1cd','#5f6b8a','#fbf5ea','#f2e7d6',
'#ff8ae0','#d04ab8','#8a2080','#4a1048','#2a0a2a','#f0beff','#6e1e6e','#160e1e','#261a32','#4a285a','#9632a0','#aa3cc8']; // 33차: 심연(왕 벨리안·왕의 방)
const PALRGB=PAL.map(h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
const LUT=new Uint32Array(32768);
(()=>{for(let r=0;r<32;r++)for(let g=0;g<32;g++)for(let b=0;b<32;b++){const R=r*8+4,Gg=g*8+4,B=b*8+4;let best=0,bd=1e9;
 for(let i=0;i<PALRGB.length;i++){const p=PALRGB[i],dr=R-p[0],dg=Gg-p[1],db=B-p[2],rm=(R+p[0])/2,dd=(2+rm/256)*dr*dr+4*dg*dg+(2+(255-rm)/256)*db*db;if(dd<bd){bd=dd;best=i;}}
 const p=PALRGB[best];LUT[(r<<10)|(g<<5)|b]=0xff000000|(p[2]<<16)|(p[1]<<8)|p[0];}})();
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function quantize(){
 const id=lctx.getImageData(0,0,LW,LH),u=new Uint32Array(id.data.buffer);
 for(let y=0;y<LH;y++){const by=(y&3)*4;for(let x=0;x<LW;x++){const i=y*LW+x,c=u[i],t=(BAY[by+(x&3)]-7.5)*.9;
  let r=(c&255)+t,g=((c>>>8)&255)+t,b=((c>>>16)&255)+t;r=r<0?0:r>255?255:r;g=g<0?0:g>255?255:g;b=b<0?0:b>255?255:b;
  u[i]=LUT[((r>>3)<<10)|((g>>3)<<5)|(b>>3)];}}
 lctx.putImageData(id,0,0);
}
let CAMO=[0,0],SA=null;
let SAO=false,SB2=null; // SAO: 이번 sprite를 슈퍼아머 외곽선으로
// 의상 또렷하게(18차 2번 ⑥): 주인공 그림의 중간색(가장자리 번짐·그라데이션)을 캐릭터 고유색 묶음으로 딱 떨어지게 정리 → 셀 채색처럼
let SPAL=null,HBX=null,CLEAN=2;const SPALC={}; // CLEAN: 0 끔 · 1 색 정리 · 2 색 정리 + 안쪽 선
function chrPal(){const key=(CH?CH.id:'sword')+SEL.g;if(SPALC[key])return SPALC[key];
 const hx=new Set(),add=v=>{if(typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v))hx.add(v.toLowerCase());};
 Object.values(PK).forEach(add);const OF=OUTF[CH?CH.id:'sword']||{};
 const src=[...Object.values(OF).map(f=>typeof f==='function'?f.toString():''),drawWeapon.toString(),oQuiver.toString(),drawHead.toString(),oLeg.toString(),oArm.toString()].join(' ');
 (src.match(/#[0-9a-fA-F]{6}\b/g)||[]).forEach(add);if(OF.pal)Object.values(OF.pal).forEach(add);
 const L=[...hx].map(h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
 return SPALC[key]={L,m:new Map()};}
function snapC(sp,r,g,b){const k=(r<<16)|(g<<8)|b;let v=sp.m.get(k);if(v!==undefined)return v;let bd=1e9;v=0;
 for(let i=0;i<sp.L.length;i++){const q=sp.L[i],dr=r-q[0],dg=g-q[1],db=b-q[2],rm=(r+q[0])/2,d=(2+rm/256)*dr*dr+4*dg*dg+(2+(255-rm)/256)*db*db;if(d<bd){bd=d;v=i;}}
 sp.m.set(k,v);return v;}
const SPT={g:null,x:0,y:0}; // 다른 캔버스에 그리기(선택 창 도트 모습)
function sprite(ax,ay,fn,alpha,dis,seed){
 const sx=CAMO[0]+ax*WS,sy=CAMO[1]+ay*WS,ix=Math.round(sx),iy=Math.round(sy),w=SC.width,h=SC.height;
 sctx.setTransform(1,0,0,1,0,0);sctx.clearRect(0,0,w,h);
 sctx.setTransform(WS,0,0,WS,SAX-ax*WS+(sx-ix),SAY-ay*WS+(sy-iy));
 SGLOW.length=0;const prev=ctx;ctx=sctx;SPR=true;try{fn();}finally{SPR=false;ctx=prev;CO=null;}
 const id=sctx.getImageData(0,0,w,h),d=id.data;if(!SA||SA.length!==w*h)SA=new Uint8Array(w*h);const A=SA;
 for(let i=0,n=w*h;i<n;i++)A[i]=d[i*4+3]>=96?1:0;
 if(SPAL){const sp=SPAL;for(let i=0,n=w*h;i<n;i++)if(A[i]){const p=i*4,q=sp.L[snapC(sp,d[p],d[p+1],d[p+2])];d[p]=q[0];d[p+1]=q[1];d[p+2]=q[2];}
  // 부위 경계 안쪽 선: 위·왼쪽 이웃보다 많이 어두운 칸을 한 단계 더 어둡게(머리 영역 제외)
  if(CLEAN>1){const lu=p=>d[p]*.3+d[p+1]*.59+d[p+2]*.11,hb=HBX,mk=[];
   for(let y=1;y<h;y++)for(let x=1;x<w;x++){const i=y*w+x;if(!A[i])continue;if(hb&&x>=hb[0]&&x<hb[2]&&y>=hb[1]&&y<hb[3])continue;const p=i*4,l0=lu(p);if(l0>185)continue;
    for(const q of[i-w,i-1])if(A[q]&&lu(q*4)-l0>46&&(d[q*4]!==d[p]||d[q*4+1]!==d[p+1])){mk.push(p);break;}}
   for(const p of mk){d[p]=d[p]*.62;d[p+1]=d[p+1]*.55;d[p+2]=d[p+2]*.66;}}}
 const sa=SAO,fr=(T*16)|0;if(sa&&(!SB2||SB2.length!==w*h))SB2=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,p=i*4;
  if(A[i])d[p+3]=255;
  else if((x>0&&A[i-1])||(x<w-1&&A[i+1])||(y>0&&A[i-w])||(y<h-1&&A[i+w])){if(sa){const yl=((x+y+fr)>>1)&1;if(sa.a){const c=yl?sa.a:sa.b;d[p]=c[0];d[p+1]=c[1];d[p+2]=c[2];}else{d[p]=yl?255:236;d[p+1]=yl?214:52;d[p+2]=yl?64:52;}SB2[i]=1;}else{let r=0,g2=0,b=0,n=0;for(const q of[i-1,i+1,i-w,i+w])if(q>=0&&q<w*h&&A[q]){const k=q*4;r+=d[k];g2+=d[k+1];b+=d[k+2];n++;}r/=n;g2/=n;b/=n;d[p]=r*.4+14;d[p+1]=g2*.28+8;d[p+2]=b*.34+18;}d[p+3]=255;}
  else{d[p+3]=0;if(sa)SB2[i]=0;}}
 if(sa){for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,p=i*4;if(A[i]||SB2[i])continue;if(SB2[i-1]||SB2[i+1]||SB2[i-w]||SB2[i+w]){const yl=((x-y+fr)>>1)&1;if(sa.a){const c=yl?sa.b:sa.a;d[p]=c[0];d[p+1]=c[1];d[p+2]=c[2];d[p+3]=(fr&1)?150:70;}else{d[p]=yl?236:255;d[p+1]=yl?52:180;d[p+2]=yl?52:40;d[p+3]=(fr&1)?230:150;}}}}
 // 디졸브: 고운 점 + 2x2 덩어리 노이즈가 dis보다 낮은 칸부터 사라지고, 경계 칸은 밝게 빛남
 if(dis>0){const sd=(seed||0)*131,th=dis*1.08;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=(y*w+x)*4;if(!d[p+3])continue;
   const n=(((x*73856093)^((y+sd)*19349663))>>>0)%1000/1000*.6+((((x>>1)*83492791)^(((y>>1)+sd)*2654435761))>>>0)%1000/1000*.4;
   if(n<th)d[p+3]=0;else if(n<th+.07){d[p]=255;d[p+1]=240;d[p+2]=214;}}}
 sctx.setTransform(1,0,0,1,0,0);sctx.putImageData(id,0,0);
 if(SPT.g){SPT.g.drawImage(SC,Math.round(SPT.x-SAX),Math.round(SPT.y-SAY));if(SGLOW.length){const g=SPT.g;g.save();g.setTransform(1,0,0,1,0,0);for(const f of SGLOW)f(g,Math.round(SPT.x-SAX),Math.round(SPT.y-SAY));g.restore();SGLOW.length=0;}return;}
 lctx.save();lctx.setTransform(1,0,0,1,0,0);lctx.globalAlpha=alpha==null?1:alpha;lctx.drawImage(SC,ix-SAX,iy-SAY);if(SGLOW.length&&!(dis>0)){for(const f of SGLOW)f(lctx,ix-SAX,iy-SAY);}SGLOW.length=0;lctx.restore();
}
// 3x5 글꼴
const FONT={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001010010','8':'111101111101111','9':'111101111001111',
'!':'010010010000010','?':'111001011000010','+':'000010111010000','-':'000000111000000','/':'001001010100100','.':'000000000000010',' ':'000000000000000',
A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'110101101101101',O:'010101101101010',P:'110101110100100',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010'};
function ptext(s,x,y,col,sc,al){
 sc=sc||1;s=String(s).toUpperCase();const adv=4*sc,tw=s.length*adv-sc;x=Math.round(al==='c'?x-tw/2:al==='r'?x-tw:x);y=Math.round(y);
 const draw=(ox,oy,c)=>{lctx.fillStyle=c;for(let k=0;k<s.length;k++){const gl=FONT[s[k]];if(!gl)continue;for(let q=0;q<15;q++)if(gl[q]==='1')lctx.fillRect(x+k*adv+(q%3)*sc+ox,y+((q/3)|0)*sc+oy,sc,sc);}};
 for(const[a,b]of[[-1,0],[1,0],[0,-1],[0,1],[1,1]])draw(a,b,'#2a1a24');draw(0,0,col);
}
function pdisc(cx,cy,r,col){cx=Math.round(cx);cy=Math.round(cy);lctx.fillStyle=col;for(let dy=-r;dy<=r;dy++){const dx=Math.floor(Math.sqrt(r*r-dy*dy+r*.8));lctx.fillRect(cx-dx,cy+dy,dx*2+1,1);}}
function pring(cx,cy,r,col){cx=Math.round(cx);cy=Math.round(cy);lctx.fillStyle=col;for(let dy=-r;dy<=r;dy++){const o=Math.floor(Math.sqrt(r*r-dy*dy+r*.8)),ii=Math.abs(dy)>=r-1?-1:Math.floor(Math.sqrt(Math.max(0,(r-1)*(r-1)-dy*dy+(r-1)*.8)));if(ii<0){lctx.fillRect(cx-o,cy+dy,o*2+1,1);}else{lctx.fillRect(cx-o,cy+dy,o-ii,1);lctx.fillRect(cx+ii+1,cy+dy,o-ii,1);}}}
const ICON={
 atk:['........##','.......#E#','......#E#.','.....#E#..','.#..#E#...','..##E#....','..#Y#.....','.#Y#Y.....','#Y#..#....','##........'],
 skill:['....#....','....#....','...#C#...','.##CCC##.','###C.C###','.##CCC##.','...#C#...','....#....','....#....'],
 dash:['#...#....','##..##...','.##..##..','..##..##.','...##..##','..##..##.','.##..##..','##..##...','#...#....'],
 atk_fist:['.#####...','#SSSSS#..','#S#S#S##.','#SSSSSSS#','#SSSSSSS#','.#SSSSS#.','..#####..'],
 atk_spear:['......#GG','.......GG','......B#.','.....B...','....B....','...B.....','..B......','.B.......','B........'],
 atk_club:['......##.','.....#BB#','....#BBB#','...#BBB#.','..#BB##..','.#B#.....','#B#......','##.......'],
 spin:['...####..','..#....#.','.#......#','#....E...','#...EEE..','#....E...','.#......#','..#...##.','...###.#.'],
 lunge:['....#....','....##...','E.######.','..#######','E.######.','....##...','....#....'],
 throw:['....###..','...#GGG#.','E.#GGGGG#','..#GGGGG#','E.#GGGG#.','...####..']};
ICON.atk_sword=ICON.atk.map(r=>r.replace(/E/g,'M'));ICON.slam=ICON.skill;ICON.atk_knuck=ICON.atk_fist;
ICON["parry"]=[".#######.", "#YYYYYYY#", "#YY#M#YY#", "#Y#MMM#Y#", "#YY#M#YY#", ".#YYYYY#.", "..#YYY#..", "...#Y#...", "....#...."];ICON["vault"]=["..EEEEE..", ".E.....E.", "E...#...E", "....#....", "....#....", "....#....", "...#M#...", "....M....", "..#####.."];ICON["jav"]=["......MM#", ".....BMM.", "....B....", "...B.....", "..B......", ".B.......", "B........", "..E.E....", ".E.E....."];ICON["scatter"]=["#.......#", ".#.....#.", "..#.#.#..", "...###...", "....#....", "....B....", "....B....", "...BBB...", "...B.B..."];ICON["pbolt"]=[".........", "......#..", "......##.", "EEBBBBMMM", "......##.", "......#..", "........."];ICON["backshot"]=[".E.....#.", "E......##", ".E.BBBMMM", "E......##", ".E.....#."];ICON["boom"]=[".Y..Y..Y.", "..Y.Y.Y..", "Y..YYY..Y", "..YY#YY..", "YYY#M#YYY", "..YY#YY..", ".B.YYY..Y", "B.Y.Y.Y..", "..Y.Y..Y."];ICON["rapid"]=[".........", "MMYY.....", ".........", "...MMYY..", ".........", "MMYY.....", ".........", "...MMYY..", "........."];ICON["snipe"]=["...#.#...", "..#...#..", ".#.....#.", "#...Y...#", "...YYY...", "#...Y...#", ".#.....#.", "..#...#..", "...#.#..."];ICON["roll"]=["...###...", "..#...#..", ".#.....#.", ".#.......", ".#...#...", ".#...##..", "..#.####.", "...#.##..", ".....#..."];ICON["nade"]=[".....Y...", "....Y.Y..", "...##....", "..#GG#...", ".#GGGG#..", "#GG#GGG#.", "#GGGGGG#.", ".#GGGG#..", "..####..."];ICON["lash"]=["B........", ".B.......", "..B....E.", "...B..E.E", "....BE...", "...E.....", "..E......", ".E.......", "E........"];ICON["pull"]=["....#....", "...##....", "..#######", "...##...B", "....#..B.", "......B..", ".....B...", "....B....", "...B....."];ICON["crack"]=[".........", "Y.......Y", ".Y..Y..Y.", "..YYYYY..", "YY#.#.#YY", "..YYYYY..", ".Y..Y..Y.", "Y.......Y", "........."];ICON["gale"]=["..EEE....", "....EE...", ".....EE..", "......E#.", "......E#.", "......E#.", ".....EE..", "....EE...", "..EEE...."];ICON["upper"]=["....#....", "...###...", "..#####..", "....S....", "..SSSSS..", ".SS#S#S#.", ".SSSSSSS.", "..SSSSS..", "...###..."];ICON["flurry"]=["SS...SS..", "SSS..SSS.", ".E.....E.", "...SS....", "...SSS...", ".E.....E.", "SS...SS..", "SSS..SSS.", "........."];ICON["ki"]=["Y...Y...Y", ".Y.....Y.", "...###...", "..#YYY#..", "Y.#Y#Y#.Y", "..#YYY#..", "...###...", ".Y.....Y.", "Y...Y...Y"];ICON["atk_gsword"]=["......###", ".....#MM#", "....#MM#.", "...#MM#..", ".#.#M#...", "..##Y....", "..#Y#....", ".#Y#Y....", "##......."];ICON["atk_xbow"]=["MMM......", "M..#.....", "M...#....", ".#...#...", "..#BBBB##", "...#.....", "...BB....", "....B....", "........."];ICON["atk_gun"]=[".........", ".........", "MMMMMMMB.", ".....BBBB", "......BB.", ".......B.", ".........", ".........", "........."];ICON["atk_whip"]=[".......BB", "......B..", ".....B...", "...BB....", "..B......", ".B.......", ".YY......", ".YY......", "Y........"];
Object.assign(ICON,{
 cross:["M.......M",".M.....M.","..M...M..","...M.M...","....Y....","...M.M...","..B...B..",".B.....B.","B.......B"],
 oath:["Y...M...Y","....M....","Y..MMM..Y","...MMM...","...MMM...","..YYYYY..","....B....","....B....","...YYY..."],
 thrust:[".........","BBBBBB#M.",".........","BBBBBBB#M",".........","BBBBBB#M.","........."],
 trap:[".........","M.M.M.M.M","MMMMMMMMM","#.......#","#..BBB..#","#.......#","MMMMMMMMM","M.M.M.M.M","........."],
 rain:["M..M..M..","B..B..B..","B..B..B..",".M..M..M.",".B..B..B.",".B..B..B.","..E..E..E","EEEEEEEEE","........."],
 eye:[".........","..#####..",".#.....#.","#..YYY..#","#.YY#YY.#","#..YYY..#",".#.....#.","..#####..","........."],
 bind:["..BBBBB..",".B.....B.","B..BBB..B","B.B...B.B","B.B.G.B.B","B.B...B.B","B..BBB..B",".B.....B.","..BBBBB.."],
 cry:["Y.......Y",".Y.....Y.","..Y...Y..","...###...","..#SSS#..","..#S#S#..","..#SSS#..","...###...","Y.......Y"],
 kick:[".........","E....SS..",".E...SS..","E....SSS.",".E..SSSSS","E...BBBBB","....BBBBB",".........","........."],
 grab:["...EEE...","..E...E..",".E.....E.","E.......E","S.S.S...E","SSSSS...E","SSSSS..E.",".SSS..E..","......#.."]});
Object.assign(ICON,{
 smoke:["...GGG...","..G...G..",".GGG.GGG.","G...G...G","G.......G",".G.....G.","..GG#GG..","....#....","...###..."],
 guardS:["...MMM...","..MMMMM..","..MEMEM..","..MMMMM..","..MEMEM..","..MMMMM..","...YYY...","....B....","....B...."],
 whipjump:["......#..",".....#.#.","....B...#","...B.....","..B......","..B......","...B.....","E...B....","EEE..BB.."]});
Object.assign(ICON,{
 atk_rapier:["........M",".......M.","......M..",".....M...","....M....","YY.M.....","Y#Y......","YY.......","B........"],
 atk_glaive:["....MMM..","...M..MM.","......MM.",".....BM..","....B....","...B.....","..B......",".B.......","B........"],
 atk_bow:["..BB.....",".B..#....","B....#...","B.....#..","B..MMMMYY","B.....#..","B....#...",".B..#....","..BB....."],
 atk_pistol:[".........","MMMMMMM..","#YYYYYY..",".BB.Y....",".BB......","BB.......","BB.......",".........","........."],
 atk_silk:["E........",".EE..EE..","...EE..E.","........E",".EE.....E","E..E..EE.","E...EE...",".E.......","YY......."],
 atk_hammer:[".MMMMM...",".MMYMM...",".MMMMM...","...B.....","...B.....","...B.....","...B.....","...B.....","..YYY...."],
 atk_claw:["M...M...M",".M...M...","..M...M..","...M...M.","..SSSSS..",".SSSSSSS.",".SSSSSSS.","..YYYYY..","........."],
 ult:["....Y....","....Y....","...YYY...","YY#Y#Y#YY",".YY###YY.","...Y#Y...","..Y...Y..",".Y.....Y.","Y.......Y"]});
// 20차: 필살기 아이콘(ult_무기) = 16×16 컨셉 그림(tools/rl_ult_icons.py로 만듦), 색 글자 추가
Object.assign(ICON,{
 ult_sword:[".......YY....F..",".......bb...FWF.",".F.....bb....F..","....yYYYYYYy...W",".......MW....WWY","..Y....MW..WWYY.","..b....MWWWYYb..",".YYY...WWYY.YYY.","..M..WWMW....M..","..MWWYYMW....M..",".WWYY..MW....M..","WYM....MW....M..","Y.M....MW....M..","..M..F.MW....M..","..m....M#....m..","..mmmmmmmmmmmm.."],
 ult_rapier:[".............E..","......F.....WEW.","...E.......EEWEE","..EFE.......WEW.","...E.......WEE..","..........WE....",".........WE.....","........WE......","...Y...WE......F","...YY.WE........","..Y..YE....E....","...YbEY...EFE...","...b...Y...E....","..b.Y...F.......",".Yy.............","................"],
 ult_spear:["..E...E........b","..E...E....E..bB","..E...E....E.bB.","..E...W....EbB..","..E........EB...","..W.......bW....",".........bB.....",".......YbB...E..","........YRR..E..","E....MMW.Rr..E..",".....MWM.....E..","...F.WMM.....W..",".EEFWEEE........","EFFWFF.EEF......","EE.F...EE.......",".EEFEEEE........"],
kata:['Y...P...Y','.kk.P.kk.','.kkP.Pkk.','..P...P..','PP..W..PP','..P...P..','.kkP.Pkk.','.kk.P.kk.','Y...P...Y'],
 ult_glaive:["................","......FW........","....EWWDDDDD....","...EEDDD...DFD..","..EEDD.EEEEFWFD.",".EEED.EE...EF.D.",".EEDD.E.........",".EEEW...........","EEEEW...........",".EEEEW..........",".EEEEWW.........",".EEEEEWW.....W..","..EEEEEEWWWWW.F.","...EEEEEEEEE....","....EEEEEEE.....",".......E........"],
 ult_xbow:["................","..........Gm....","........GGMm....",".......G...Mm...","......G....Mm...","RR..GG.....MmMM.",".WWWWWWWWWWWWMWW","RBBBBBBBBBBBMMM.",".bbGbbbbbbbbMm..","...bGG..b...Mm..","...b..G.b..Mm...",".bBBBbbGbBBMm...",".BB.BB..GGMmB...",".B.Y.B..B.GmB...",".BB.BB..BBbBB...","..BBB....BBB...."],
 ult_bow:["......LLLL......","....LL....LL....","...L...RR...L...","..L....RR....L..",".L............L.",".L...kkkkkk...L.","L...kWWNNWWk...L","LRR.kWNkkNWk.RRL","LRR.kWNkkFWk.RRL","L...kWWNNWWk...L",".L...kkkkkk...L.",".L............L.","..L....RR....L..","...L...RR...L...","....LL....LL....","......LLLL......"],
 ult_gun:["....W.....W.....","....k.....k.....","..EEEEE.EEEEE...","..EWEEE.EWEEE...","...EEEE..EEEE...","..EEEEEEEEEEEE..","..EEWEEEEEWEEE..","...EEEE..EEEE...","....k.....k....W","kk..k.....k...Wk","kmmmmmmmmmmmmmk.",".kDDYDDYDDYDDk..","..kDDDDDDDDDk...","...kkkkkkkkk....",".E..E...E...E.E.","E.E..E.E..E.E..E"],
 ult_pistol:["................","...........Y....",".........Y......","................",".............F..",".mkkkk.Y...Y...O","BkmmmMMYMMMYM.O.","kkkkkmmYmmmYmFFF","kkkkkMMYMMMYMFFF","kkkkkmmYmmmYm.O.",".kkkkk.Y...Y...O","..bbY.Y.Y....F..","..bbyYyYy.......","..bb.y.y..Y.....","............Y...","................"],
 ult_whip:["....N.....N.....","....nnnnnnnn....","...nn......nn...","..nn..rrrr..nn..",".nn..rPRRrP..nnN","Nn..rPrrPrrr..n.",".n..rRrPRRRr..n.",".n..rRrRRWRr..n.",".n..rrrrrRrr..n.",".n...rrRRrr...n.",".n....rrrr....nN","Nnn..N.n.....nn.","..nn..n.N...nn..","...nn.n....nn...","....nnnnnnnn....",".....N.....N...."],
 ult_silk:[".....Y....Y.....","vvvvvk....kvvvvv","vVVVV.k..k.VVVVv","vVWVVvk..kvVVVWv","vVVVPV.kk.VVPVVv",".vVVVVvvkvVVVVv.","..vVVVVvkVVVVv..","..vvv..vk..vvv..","...vvvvvkvvvv...","...PPPPvkPPPP...","..vPPWvvkvPWPv..","..vPPP.vk.PPPv..","F..vP......Pv...",".PP...........PP","..PPPPPPPPPPPPP.","...............F"],
 ult_gsword:[".......bb.......","...R...bb.....F.",".F..yYYYYYYyR.O.",".O.O.mmMMWM.O.O.",".O.O.mmkMWM.O.O.",".O.O.mmkMWM.O.O.",".O.O.mmkMWM.O.O.",".O.O.mmkMWM.O.O.",".O.O.mmkMWM.O...","...O.mmkMWM.O...",".....mmkMWM.....",".....mmMMWM.....",".....FMMMM.F....","O.....FWWFF....O",".....OOFFOO.....","..OOO..FF..OOO.."],
 ult_hammer:["................",".......WWYYWWW..",".......MMYYMMMm.","......mMMRRMMM.m",".....m.MMRRMMMm.",".......MMYYMMM..",".......mmYYmmm..","........bB......",".......bB......G","......bB.....G..",".....bB....G..G.","....bB........F.","...bB.O.....OFWF","..bB...O...O..FO",".bB.....O.OOOO..","bbbbbbbbbOObbbbb"],
 ult_knuck:["VVvVVvVVv.......","VVvVVvVVv......F","VVVMvVMvvM..M...","VVVbbvbb.bb.bb..","vvbSBbSBbSBbSBb.","vvbYYYYYYYYYYYb.","vvbSBbSBbSBbSBbF","FFbSBbSBbSBbSBFW","..bSSSSSSBbSBbbF","vvbbSSSSSSBbbb..","FFvbbbbbbbbb....","PPPPWWWWWWW.....","VVvVWGWGWGW.....","VVvVVvVVv.......","VVVVvVVvv......F","VVVVVvvv........"],
 ult_claw:["................",".rR..rR..rR...F.",".rP..rP..rP..FWF","..PR..PR..PR..F.","..rW..rW..rW....","...WR..WR..WR...","...rW..rW..rW...","....WR..WR..WR..","....rW..rW..rW..",".....WR..WR..WR.",".....rW..rW..rW.","......WR..WR..WR","......rP..rP..rR","F......PR..PR..P",".......rR..rR..r","................"]});
const ICOL={'#':'#e6ecf7',E:'#8fe3ff',Y:'#ffc85a',B:'#c08a5a',G:'#a8a4c0',S:'#f0cba8',M:'#b9c4de',W:'#ffffff',k:'#3b3e62',m:'#5d6590',y:'#b8862a',F:'#fff0b0',D:'#3f6fd8',R:'#e0475f',r:'#8a2034',O:'#ff9a4a',P:'#f4a6b8',V:'#a88ae6',v:'#5a3a8a',b:'#6a3a18',N:'#6fd88a',n:'#2f7a4a',L:'#c8ffd0'};
function picon(k,cx,cy,sc,g){g=g||lctx;const a=ICON[k]||ICON.skill,h=a.length,w=a[0].length;if(w>12)sc=Math.max(1,Math.round(sc/2));const x0=Math.round(cx-w*sc/2),y0=Math.round(cy-h*sc/2);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=a[y][x];if(c==='.')continue;g.fillStyle=ICOL[c]||'#8fe3ff';g.fillRect(x0+x*sc,y0+y*sc,sc,sc);}}

// ================= 렌더 =================
function render(){
 ctx=lctx;lctx.setTransform(1,0,0,1,0,0);lctx.globalAlpha=1;lctx.globalCompositeOperation='source-over';lctx.fillStyle=G.map&&G.map.theme==='abyss'?'#0c0614':'#1a1420';lctx.fillRect(0,0,LW,LH);if(G.map&&G.map.theme==='abyss')drawAbyssVoid();
 let ox=0,oy=0;
 if(G.map){
 if(G.floorDirty)buildFloor();
 const sh=G.shake*.45;ox=Math.round(LW/2-G.camX*WS+(Math.random()-.5)*sh);oy=Math.round(LH/2-G.camY*WS+(Math.random()-.5)*sh);CAMO=[ox,oy];
 if(G.map.camp){lctx.setTransform(WS,0,0,WS,ox,oy);drawCampSky(G.map);lctx.setTransform(1,0,0,1,0,0);}
 const F=G.floorC;lctx.drawImage(F.c,ox+F.x0,oy+F.y0);
 lctx.setTransform(WS,0,0,WS,ox,oy);
 if(G.map.camp)drawPhotoMark(G.map.photo);
 drawPortal();
 decorGround();
 for(const f of FX)if(f.k==='ug'){if(f.t>=0)f.draw(f);}else if(f.k==='ring'||f.k==='crack'||f.k==='scratch'||f.k==='bind')drawGroundFX(f);
 for(const g of TG)drawTG(g);
 buGround();
 for(const b of B)if(b.type==='qring')drawQring(b);else if(b.type==='bfn'&&b.g)b.g(b);
 // 그림자
 const SR={slime:.32,grunt:.34,caster:.28,boss:.85,dummy:.3,bat:.22,wolf:.34,shroom:.3,vine:.38,knight:.36,archer:.28,rose:.3,larmor:.38,garg:.28,mage:.28,hound:.34,rguard:.38,wraith:.3,rslime:.32,sentry:.34,lsword:.2,ember:.24,mgolem:.48,fhammer:.38};
 if(!P.hide)shadow(P.x,P.y,.32,P.z);
 for(const e of E)if(!e.hide)shadow(e.x,e.y,e.st==='drop'?e.r*1.3:SR[e.type],e.z+(e.type==='caster'?8:0),e.type==='boss'?.5:.4);
 for(const c of DEAD){const k=clamp((c.t-.3)/(c.dur-.3),0,1);shadow(c.e.x,c.e.y,SR[c.e.type]*(1-k*.7),c.e.z,(c.e.type==='boss'?.5:.4)*(1-k));}
 // 깊이 = 월드 y(화면 아래일수록 앞). 블록은 앞면 아래 끝(y+1) 기준
 const L=[],m=G.map,pd=P.y,[psx,psy]=iso(P.x,P.y,P.z),WINS=[];
 for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){const i=y*m.w+x,v=m.g[i];if(!v||v===4||v===6||(m.secM&&m.secM[i]))continue;
  const TP=THEME[m.theme],fo=m.theme==='forest',wt=m.camp?(y===0||((x===0||x===m.w-1)&&y<m.h-1)?1:2):m.wt[i],tall=wt===1,back=tall&&tileOf(m,x,y+1)===0,rail=m.camp&&y===0&&x>=21&&x<m.w-1,h=v===2?56:rail?14:tall?(fo&&v!==3?30:50):12,pal=v===2?TP.pil:rail?TP.low:tall?TP.wall:TP.low;
  let a=1;if(v===2||(tall&&!(m.camp&&y===0))){const bx=(x+.5)*TX,by=(y+1)*TY;if(P.y<y+1&&Math.abs(psx-bx)<TX*.5+10&&psy>y*TY-h-4&&psy-46<by)a=.45;}
  if(v===3)L.push({d:y+1,f:()=>drawDoor(x,y,58,fo?THEME.castle.wall:TP.wall,'brick')});
  else if(v===2&&fo)L.push({d:y+1,f:()=>SS.draw('tree',x+.5,y+.5,0,((x*7+y*13)%10)/10*TAU,a<1?.5:1)});
  else{const win=m.camp?null:wallDeco(m,x,y,h,back,v);if(win==='w')WINS.push([x,y]);L.push({d:y+1,f:()=>{drawBlock(x,y,h,pal,a,TP.style,win);if(v===5)drawCrack(x,y,h,back);}});}}
 if(m.trees)for(const t of m.trees)L.push({d:t.y+(t.side?1.2:.3),f:()=>SS.draw('tree',t.x,t.y,0,t.yaw)});
 drawMer(L);drawFai(L);blClones(L);abyssList(L);soulList(L);
 for(const l of LOOT){if(l.k==='gold')shadow(l.x,l.y,.09,l.z,.3);else shadow(l.x,l.y,.13,l.z,.3);L.push({d:l.y,f:()=>drawLoot(l)});}
 for(const t of m.torches)L.push({d:t.y+.01,f:()=>drawTorch(t)});
 for(const q of m.props){if(q.sec&&m.sec&&!m.sec.open)continue;shadow(q.x,q.y,q.r*1.15,0,.35);const near=q.y>pd&&Math.hypot(q.x-P.x,q.y-P.y)<1.1;
  L.push({d:q.y,f:()=>{const j=q.hitT>0?Math.sin(T*90)*.035:0;SS.draw(q.k,q.x+j,q.y-j,0,q.yaw+(q.k.startsWith('crystal')?Math.sin(T*.7+q.x)*.05:0),near?.55:1);if(q.k==='fire'){drawFlame(q);if(G.fireNear&&G.state==='play')drawFireMark(q);}if(q.k==='candle')drawCandleFlames(q);if(q.k==='forge'&&G.forgeNear&&G.state==='play')drawForgeMark(q);if(q.k==='brazier'||q.k==='bl_brazier')drawBrazierFlame(q);
   if(q.k==='shrine')SS.draw(q.used?'crystal':'crystalV',q.x,q.y,(q.used?22:30)+Math.sin(T*2.2)*3,T*(q.used?.3:1.2),q.used?.45:1);}});}
 if(G.portal){const p=G.portal,k=clamp(p.t/.5,0,1);L.push({d:p.y+.02,f:()=>SS.draw('portalC',p.x,p.y,lerp(0,34,eOut(k))+Math.sin(T*2.4)*4,T*1.3,k)});}
 for(const e of E)if(!e.hide)L.push({d:e.y,f:()=>{const[ax,ay]=iso(e.x,e.y,e.type==='boss'?e.z:0);SAO=superA(e);try{sprite(ax,ay,()=>withChr(e,()=>drawEnemy(e)));}finally{SAO=false;}}});
 for(const c of DEAD)L.push({d:c.e.y,f:()=>{const[ax,ay]=iso(c.e.x,c.e.y,c.e.type==='boss'?c.e.z:0);sprite(ax,ay,()=>withChr(c.e,()=>drawCorpse(c)),1,clamp((c.t-.3)/(c.dur-.3),0,1),c.seed);}});
 for(const g of GH)L.push({d:g.y-.01,f:()=>withChr(g,()=>drawGhost(g))});
 for(const b of B){if(b.type==='bfn'){if(b.L)b.L(L);continue;}L.push({d:b.y,f:()=>drawProj(b)});}
 for(const f of FX){if(f.k==='p')L.push({d:f.y+(f.kind==='dust'?-.2:0),f:()=>drawParticle(f)});else if(f.k==='slash')L.push({d:f.y+.05,f:()=>drawSlash(f)});else if(f.k==='spike')L.push({d:f.y,f:()=>drawSpike(f)});else if(f.k==='uL')L.push({d:f.dy(),f:()=>f.draw(f)});}
 L.push({d:pd,f:()=>{if(P.hide)return;const[ax,ay]=iso(P.x,P.y,0);const blink=P.inv>0&&P.st!=='dash'&&P.st!=='skill'&&P.st!=='dead'&&Math.floor(T*20)%2;SPAL=CLEAN?chrPal():null;HBX=null;SAO=kSAO();try{sprite(ax,ay,()=>{if(P.flash>0)CO='#ffffff';withChr(P,()=>drawKnight(P,P.pose||knightPose(P),PK));},blink?.5:1);}finally{SPAL=null;SAO=false;}if(P.st==='parry')drawGuard();if(P.st==='gguard')drawGuardS();if(P.st==='charge')drawGauge();}});
 decorList(L);buList(L);
 L.sort((a,b)=>a.d-b.d);for(const it of L)it.f();
 lctx.setTransform(WS,0,0,WS,ox,oy);
 // 빛
 ctx.save();ctx.globalCompositeOperation='lighter';for(const t of m.torches)drawTorchLight(t);decorLight(WINS);
 if(m.camp){const[x,y]=iso(15.5,5.7,14),r=120+Math.sin(T*9)*8+Math.sin(T*5.3)*6,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,170,80,.36)');g.addColorStop(1,'rgba(255,120,60,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
  for(const q of m.props)if(q.k==='pedestal'){const[a,b]=iso(q.x,q.y,32),g2=ctx.createRadialGradient(a,b,0,a,b,22);g2.addColorStop(0,'rgba(200,170,255,.3)');g2.addColorStop(1,'rgba(160,120,255,0)');ctx.fillStyle=g2;ctx.beginPath();ctx.arc(a,b,22,0,TAU);ctx.fill();}}
 if(m.sec&&m.sec.open&&m.sec.kind==='shrine'&&!m.sec.used){const q=m.props.find(p=>p.k==='shrine');if(q){const[x,y]=iso(q.x,q.y,32),r=40+Math.sin(T*3)*6,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(200,160,255,.4)');g.addColorStop(1,'rgba(160,120,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();}}
 if(G.doorK>0){const[x,y]=iso(m.door.x+.5,m.door.y+1.05,18),r=50+20*G.doorK,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,220,150,${.32*G.doorK})`);g.addColorStop(1,'rgba(255,200,120,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();}
 for(const e of E){if(e.type==='caster'){const k=e.st==='wind'?e.t/.55:0,hov=6+Math.sin(T*3+e.seed)*2.5,[x,y]=withChr(e,()=>iso(e.x+Math.cos(e.face)*.34,e.y+Math.sin(e.face)*.34,e.z+hov+20)),r=6+k*16;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(200,150,255,.45)');g.addColorStop(1,'rgba(140,80,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();}
  else if(e.type==='boss'){const th=e.bk==='thorn',kg=e.bk==='king'||e.bk==='belian',c=e._core||[e.x,e.y,e.z+40],[x,y]=iso(c[0],c[1],c[2]),r=(th?28:38)+Math.sin(T*(e.enr?10:4))*(th?5:9);const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,kg?'rgba(176,140,255,.42)':e.enr?'rgba(255,90,60,.45)':th?'rgba(255,190,90,.32)':'rgba(255,170,80,.35)');g.addColorStop(1,kg?'rgba(120,80,255,0)':'rgba(255,90,40,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
   {const gc=kg?'150,110,255':th?'92,196,106':'255,140,60',[ux,uy]=iso(e.x,e.y,0),ur=70+Math.sin(T*1.8)*6;ctx.save();ctx.translate(ux,uy);ctx.scale(1,.42);const ug=ctx.createRadialGradient(0,0,0,0,0,ur);ug.addColorStop(0,`rgba(${gc},${e.enr?.3:.2})`);ug.addColorStop(1,`rgba(${gc},0)`);ctx.fillStyle=ug;ctx.beginPath();ctx.arc(0,0,ur,0,TAU);ctx.fill();ctx.restore();} // 28차: 발밑 빛
   if(e._gl)for(const q of e._gl){const[a3,b3]=iso(q[0],q[1],q[2]),r3=q[3]*(1+.18*Math.sin(T*3.2+q[3])),g3=ctx.createRadialGradient(a3,b3,0,a3,b3,r3);g3.addColorStop(0,`rgba(${q[4]},${q[5]*(.8+.2*Math.sin(T*4+q[2]))})`);g3.addColorStop(1,`rgba(${q[4]},0)`);ctx.fillStyle=g3;ctx.beginPath();ctx.arc(a3,b3,r3,0,TAU);ctx.fill();}
   if(e._eye){const[a2,b2]=iso(e._eye[0],e._eye[1],e._eye[2]),r2=10+Math.sin(T*7)*2,g2=ctx.createRadialGradient(a2,b2,0,a2,b2,r2);g2.addColorStop(0,e.enr?'rgba(255,90,90,.55)':kg?'rgba(190,160,255,.55)':th?'rgba(120,255,150,.5)':'rgba(255,200,110,.45)');g2.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g2;ctx.beginPath();ctx.arc(a2,b2,r2,0,TAU);ctx.fill();}}}
 ctx.restore();
 drawPortalBeam();
for(const f of FX)if(f.k==='hitf'&&f.sh)kHitDraw(f);else if(f.k==='mfl')kMfl(f);
 else if(f.k==='hitf'){const k=f.t/f.dur,[sx,sy]=iso(f.x,f.y,f.z),r=(10+18*eOut(k))*f.s,c=f.c||'255,255,240',st=r0=>{ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,rr=i%2?r0*.22:r0;ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr*.8);}ctx.closePath();ctx.fill();};
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.translate(sx,sy);
  if(f.ring){ctx.strokeStyle=`rgba(${c},${.8*(1-k)})`;ctx.lineWidth=2.4*(1-k)+.6;ctx.beginPath();ctx.ellipse(0,0,r*1.15,r*.9,0,0,TAU);ctx.stroke();}
  ctx.rotate(Math.round(f.a/(Math.PI/4))*Math.PI/4);ctx.fillStyle=`rgba(${c},${.9*(1-k)})`;st(r);ctx.fillStyle=`rgba(255,255,255,${1-k})`;st(r*.55);ctx.restore();}
 else if(f.k==='u')f.draw(f);
 else if(f.k==='beam'){const k=clamp(f.t/f.dur,0,1),a=iso(f.x0,f.y0,16),b=iso(f.x1,f.y1,16),bc=f.c||'255,214,120',bw=f.w||1;ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ln(a,b,(14*(1-k)+2)*bw,`rgba(${bc},${.5*(1-k)})`);ln(a,b,(5*(1-k)+1)*bw,`rgba(255,255,255,${1-k})`);ctx.restore();}
 else if(f.k==='poof'){const k=f.t/f.dur,[sx,sy]=iso(f.x,f.y,f.z);ctx.fillStyle=`rgba(255,255,255,${.8*(1-k)})`;ctx.beginPath();ctx.arc(sx,sy,(10+26*eOut(k))*f.s,0,TAU);ctx.fill();}
 lctx.setTransform(1,0,0,1,0,0);
 ultOverlay(ox,oy,psx,psy);kOverlay(ox,oy,psx,psy);
 decorGrade(ox+psx*WS,oy+(psy-20)*WS); // 23차: 테마별 색 보정
 if(G.red>0){lctx.fillStyle=`rgba(255,40,50,${G.red*.4})`;lctx.fillRect(0,0,LW,LH);}
 if(G.flash>0){lctx.fillStyle=`rgba(255,246,236,${Math.min(.28,G.flash)})`;lctx.fillRect(0,0,LW,LH);}
 uImpFrame();
 }
 quantize();
 if(G.map&&U.ca>0)uCA(); // 23차: CRT 색수차
 if(G.map&&G.bu)buPost(); // 23차: 보스 필살기 — 멈춘 세상 회색
 if(G.map&&U.on&&U.post)U.post(); // 21차: 양자화 뒤 화면 그림(펜서 멈춘 세계·갈라짐·조각)
 if(G.map&&G.map.camp&&!(G.photo>.5)&&G.state!=='title'){const m=G.map,d=iso(m.door.x+.5,.4,74+Math.sin(T*3)*2);ptext('START',ox+d[0]*WS,oy+d[1]*WS,'#ffc85a',1,'c');const c=iso(5.6,2.1,64);ptext('ITEMS',ox+c[0]*WS,oy+c[1]*WS,'#c6b0f2',1,'c');
  let pi=0;const rec=ISN.slice(-8);for(const q of m.props)if(q.k==='pedestal'){const a=iso(q.x,q.y,40+Math.sin(T*2.4+q.x)*2.5),id=rec[pi++];if(id){lctx.save();lctx.setTransform(1,0,0,1,0,0);lctx.drawImage(ITEMI[id].ic,Math.round(ox+a[0]*WS)-5,Math.round(oy+a[1]*WS)-8);lctx.restore();}else ptext('?',ox+a[0]*WS,oy+a[1]*WS,'#e4d6ff',1,'c');}}
 if(G.map){kIcons(ox,oy);for(const t of TXT){const k=t.t/t.dur,[ax,ay]=iso(t.x,t.y,t.z+eOut(k)*34);if(k>.8&&Math.floor(T*30)%2)continue;ptext(t.s,ox+ax*WS,oy+ay*WS,t.c,(k<.1||t.sc>1.2)?2:1,'c');}
  if(!G.frz)drawHUD();}
 if(G.fade>0){lctx.fillStyle=`rgba(26,20,32,${G.fade})`;lctx.fillRect(0,0,LW,LH);}
 mctx.setTransform(1,0,0,1,0,0);mctx.imageSmoothingEnabled=false;mctx.fillStyle='#1a1420';mctx.fillRect(0,0,cv.width,cv.height);mctx.drawImage(LC,0,0,LW*PX*DPR,LH*PX*DPR);
}

// ================= HUD / 터치 =================
// 버튼(14차): 일반 공격(가장 큼) 왼쪽 둘레에 스킬 3개, 대시는 공격 바로 위. 위치는 설정에서 끌어서 바꾸고 브라우저에 저장(qk.btn.v2)
const BTN={atk:{x:0,y:0,r:44},s0:{x:0,y:0,r:27},s1:{x:0,y:0,r:27},s2:{x:0,y:0,r:27},dash:{x:0,y:0,r:28},ult:{x:0,y:0,r:27}},BKEYS=Object.keys(BTN);
let showBtn=matchMedia('(pointer: coarse)').matches,BPOS=null;try{BPOS=JSON.parse(localStorage.getItem('qk.btn.v2')||'null');}catch(e){}
// 20차: 필살기 버튼 자리를 대시 위로 옮김 → 예전에 저장한 필살기 위치는 한 번 버림(다른 버튼 위치는 그대로)
try{if(BPOS&&BPOS.ult&&!localStorage.getItem('qk.btn.u20')){delete BPOS.ult;localStorage.setItem('qk.btn.v2',JSON.stringify(BPOS));}localStorage.setItem('qk.btn.u20','1');}catch(e){}
function defPos(){const b=Math.max(18,H*.03),ax=W-72,ay=H-b-70,R=96,o={atk:[ax,ay]};[163,199,235].forEach((d,i)=>{const a=d*Math.PI/180;o['s'+i]=[ax+Math.cos(a)*R,ay+Math.sin(a)*R];});o.dash=[ax+4,ay-112];o.ult=[ax+4,ay-175];return o;}
function layoutBtns(){const d=defPos();for(const k of BKEYS){const b=BTN[k],s=BPOS&&BPOS[k];if(s){b.x=clamp(W-s[0],b.r,W-b.r);b.y=clamp(H-s[1],b.r,H-b.r);}else{b.x=d[k][0];b.y=d[k][1];}}
 if(!(BPOS&&BPOS.ult)){const u=BTN.ult,dd=BTN.dash;u.x=clamp(dd.x,u.r,W-u.r);u.y=clamp(dd.y-(dd.r+u.r+8),u.r,H-u.r);}}
function saveBtns(){BPOS={};for(const k of BKEYS)BPOS[k]=[W-BTN[k].x,H-BTN[k].y];try{localStorage.setItem('qk.btn.v2',JSON.stringify(BPOS));}catch(e){}}
function resetBtns(){BPOS=null;try{localStorage.removeItem('qk.btn.v2');}catch(e){}layoutBtns();}
function pbar(x,y,w,h,k,fg,hi){lctx.fillStyle='#2a1a24';lctx.fillRect(x-2,y-2,w+4,h+4);lctx.fillStyle='#e8bb55';lctx.fillRect(x-1,y-1,w+2,h+2);lctx.fillStyle='#3a1424';lctx.fillRect(x,y,w,h);const f=Math.round(w*clamp(k,0,1));lctx.fillStyle=fg;lctx.fillRect(x,y,f,h);if(hi){lctx.fillStyle=hi;lctx.fillRect(x,y,f,1);}}
// 안전 영역(노치·둥근 모서리) 픽셀: 가로 화면에서 초상화는 노치만큼 밀리므로 캔버스 HUD도 같이 밀어야 안 겹침
var SAFE=null,SAFEk='';function safeIns(){const k=W+'x'+H;if(SAFE&&SAFEk===k)return SAFE;const el=$('safeP'),cs=el?getComputedStyle(el):null;SAFEk=k;SAFE={t:cs?parseFloat(cs.paddingTop)||0:0,l:cs?parseFloat(cs.paddingLeft)||0:0,r:cs?parseFloat(cs.paddingRight)||0:0};return SAFE;}
function drawHUD(){
 lctx.setTransform(1,0,0,1,0,0);
 if(G.state==='title'||G.state==='prev'||((G.state==='settings'||G.state==='edit')&&prevState==='title'))return; // 타이틀·미리보기 뒤 방에는 HUD 안 그림
 if(!G.map)return;const sa=safeIns(),land=W>H&&H<=600,hpE=$('hudP'),hr=hpE&&!hpE.hidden?hpE.getBoundingClientRect():null,hok=hr&&hr.width>0, // 초상화 실제 자리 기준(회전해도 안 겹치게)
  top=hok?Math.round((hr.top-VVO.t)/PX):Math.round(((land?4:6)+sa.t)/PX),x=hok?Math.ceil((hr.right-VVO.l+8)/PX):Math.ceil(((land?60:76)+sa.l)/PX),y=top,w=Math.min(84,Math.round(LW*.4)),st=stageOf(G.room),rn=(G.room-1)%5+1;
 const ph=G.photo||0;
 if(ph<.5){pbar(x,y+2,w,7,P.hp/S.maxhp,'#e0475f','#ff7a8a');ptext(`${Math.ceil(P.hp)}/${S.maxhp}`,x+2,y+3,'#ffffff');
 ptext(TUT.on?'PROLOGUE':G.map&&G.map.trial?'TRIAL':G.map&&G.map.camp?'CAMP':`STAGE ${st.id}-${rn}`+(G.map&&G.map.boss?' BOSS':''),x,y+13,'#dcbc8c');}
 if(ph<.5&&G.map&&G.map.camp){const gy=y+21;lctx.fillStyle='#2a1a24';lctx.fillRect(x-1,gy-1,9,7);lctx.fillStyle='#e8bb55';lctx.fillRect(x,gy,7,5);lctx.fillStyle='#fff0b0';lctx.fillRect(x,gy,7,1);lctx.fillStyle='#9a6f22';lctx.fillRect(x,gy+4,7,1);ptext(TEST?'INF':String(CG),x+10,gy,'#ffc85a');}
 if(ph<.5&&G.map&&!G.map.camp){const gy=y+21,bm=G.goldT>0?1:0;lctx.fillStyle='#2a1a24';lctx.fillRect(x-1,gy-1-bm,7,7);lctx.fillStyle='#e8bb55';lctx.fillRect(x,gy-bm,5,5);lctx.fillStyle='#fff0b0';lctx.fillRect(x,gy-bm,1,3);lctx.fillStyle='#9a6f22';lctx.fillRect(x+4,gy+1-bm,1,3);
  ptext(TEST?'INF':String(G.gold||0),x+8,gy,bm?'#fff0b0':'#ffc85a');}
 const lx=land?x+w+6:x;if(ph<.5&&S&&S.items&&!G.map.camp){const iy=land?y+1:y+29;for(let i=0;i<3;i++){const ix=lx+i*13;lctx.fillStyle='#2a1a24';lctx.fillRect(ix-1,iy-1,12,12);lctx.fillStyle=S.items[i]?'#e8bb55':'#4a4462';lctx.fillRect(ix,iy,10,10);lctx.fillStyle='#3a1424';lctx.fillRect(ix+1,iy+1,8,8);if(S.items[i])lctx.drawImage(ITEMI[S.items[i]].ic,ix,iy);}
  if(G.shield>0)ptext('+'+Math.ceil(G.shield),lx+41,iy+3,'#a6c4ff');}
 let wy=land?y+29:y+43;if(ph<.5&&P.eb&&!G.map.camp){const ks=Object.keys(P.eb).filter(k=>P.eb[k].t>0);if(ks.length){ks.forEach((k,i)=>{const b=P.eb[k],ix=land?lx+(i+3)*13+(G.shield>0?12:0):x+i*13,iy=land?y+1:y+43,low=b.t<5&&Math.floor(T*6)%2;
   lctx.fillStyle='#2a1a24';lctx.fillRect(ix-1,iy-1,12,14);lctx.fillStyle='#5a2a44';lctx.fillRect(ix,iy,10,10);if(!low)lctx.drawImage(EBF[k].ic,ix,iy);
   lctx.fillStyle='#4a4462';lctx.fillRect(ix,iy+11,10,1);lctx.fillStyle='#ff9ad0';lctx.fillRect(ix,iy+11,Math.ceil(10*b.t/EBT),1);if(b.n>1)ptext(String(b.n),ix+7,iy+6,'#ffffff');});if(!land)wy+=15;}}
 if(!G.cleared&&G.act!=null&&G.waves.length>1)ptext(`WAVE ${Math.max(1,G.waveI)}/${G.waves.length}`,x,wy,'#8f8bab');
 const bo=G.boss;if(bo&&!bo.dead){const bw=Math.min(200,LW-40),bx=Math.round((LW-bw)/2),by=land?y+Math.ceil(52/PX)+8:y+64;ptext((BXN[bo.bk]||st).boss,LW/2,by-8,'#ffc85a',1,'c');pbar(bx,by,bw,4,bo.hp/bo.max,'#e8963a','#ffc85a');}
 if(G.banner&&G.banner.t<2.6&&G.state==='play'){const k=G.banner.t,a=k<.3?k/.3:k>2.1?(2.6-k)/.5:1,by=Math.round(LH*.3);lctx.globalAlpha=clamp(a,0,1);ptext('STAGE '+G.banner.st.id,LW/2,by,'#ffc85a',3,'c');ptext(G.banner.st.en,LW/2,by+20,'#e6ecf7',1,'c');lctx.globalAlpha=1;}
 const ed=G.state==='edit';
 lctx.globalAlpha=1-.8*ph;
 if(showBtn||ed){
  const dB=(b,k,cd,max,on)=>{const cx=Math.round(b.x/PX),cy=Math.round(b.y/PX),r=Math.round(b.r/PX);
   const atk=k.startsWith('atk');pdisc(cx,cy+2,r,'rgba(10,6,14,.55)');pdisc(cx,cy,r,on?'#5a2434':atk?'#3a1e2c':'#2a1e33');pring(cx,cy,r,'#1d1424');pring(cx,cy,r-1,ed||on?'#ffe08a':atk?'#e8bb55':'#8e84a8');pring(cx,cy,r-2,'#1d1424');
   picon(k,cx,cy,Math.max(1,Math.round(r/9)));
   if(cd>0&&!ed){const a1=TAU*cd/max;lctx.fillStyle='rgba(42,26,36,.72)';for(let dy=-r+1;dy<r;dy++)for(let dx=-r+1;dx<r;dx++){if(dx*dx+dy*dy>(r-1)*(r-1))continue;let a=Math.atan2(dx,-dy);if(a<0)a+=TAU;if(a<a1)lctx.fillRect(cx+dx,cy+dy,1,1);}ptext(cd.toFixed(1),cx,cy-2,'#ffffff',1,'c');}};
  dB(BTN.atk,'atk_'+CH.w,0,1,touchAtk);
  // 25차: 스킬 꾹 — 차징 단계만큼 버튼 둘레 고리(키트 색, 가득이면 흰색), 유지 중엔 도는 점
  if(P.st==='skc'&&P.scS&&BTN['s'+P.scI]){const b=BTN['s'+P.scI],cx=Math.round(b.x/PX),cy=Math.round(b.y/PX),r=Math.round(b.r/PX)+2,h=P.scS.hc,g=h?clamp((P.t-SKC_T)/(h.n*h.t),0,1):clamp(P.t/.9,0,1),mx=h&&P.scK>=h.n;lctx.fillStyle=mx&&Math.floor(T*16)%2?'#ffffff':`rgb(${KF().b})`;for(let a=0;a<g*TAU;a+=.7/r)lctx.fillRect(Math.round(cx+Math.sin(a)*r),Math.round(cy-Math.cos(a)*r),1,1);}
  if(P.hsI>=0&&P.sd&&P.sd.hs&&BTN['s'+P.hsI]&&['spin','cast','act','kata'].includes(P.st)){const b=BTN['s'+P.hsI],cx=Math.round(b.x/PX),cy=Math.round(b.y/PX),r=Math.round(b.r/PX)+2;lctx.fillStyle=`rgb(${KF().b})`;for(let j=0;j<3;j++){const a=T*9+j*TAU/3;lctx.fillRect(Math.round(cx+Math.sin(a)*r)-1,Math.round(cy-Math.cos(a)*r)-1,2,2);}}
  if(P.st==='charge'){const b=BTN.atk,cx=Math.round(b.x/PX),cy=Math.round(b.y/PX),r=Math.round(b.r/PX)+2,g=clamp(P.t/holdCh(WEP[CH.w].hold),0,1);lctx.fillStyle=g>=1?'#ffffff':'#ffc85a';for(let a=0;a<g*TAU;a+=.7/r)lctx.fillRect(Math.round(cx+Math.sin(a)*r),Math.round(cy-Math.cos(a)*r),1,1);}
  for(const d of BDR.values()){const dx=d.x-d.x0,dy=d.y-d.y0,l=Math.hypot(dx,dy),man=d.k==='atk'?AIM.a==='man':AIM.s==='man';if(!man||l<16)continue;const b=BTN[d.k];if(!b)continue; // 27차: 직접 조준 끌기 표시
   const cx=b.x/PX,cy=b.y/PX,r=b.r/PX,ux=dx/l,uy=dy/l;lctx.fillStyle='#ffe08a';for(let j=0;j<7;j++){const q=r+3+j*2;lctx.fillRect(Math.round(cx+ux*q)-(j>4?0:1),Math.round(cy+uy*q)-(j>4?0:1),j>4?1:2,j>4?1:2);}}
  SKL.forEach((s,i)=>dB(BTN['s'+i],s.icon,Math.max(0,P.cdk[i]),s.cd(),false));
  dB(BTN.dash,DASH[CH.w].icon||'dash',Math.max(0,P.cdD),S.dashCd,false);
  {const ur=Math.max(0,P.cdU||0),fin=USUM.some(q=>q.fin&&!q.fz&&q.t>.9);dB(BTN.ult,'ult_'+CH.w,fin?0:ur,ultCd(),U.on);if((ur<=0||fin)&&!ed){const b=BTN.ult,cx=Math.round(b.x/PX),cy=Math.round(b.y/PX),r=Math.round(b.r/PX)+1+(Math.floor(T*6)%2);pring(cx,cy,r,Math.floor(T*6)%2?'#fff0b0':'#e8bb55');}}
  if(joy&&!ed){const bx=joy.bx/PX,by=joy.by/PX,R=Math.round(50/PX);pring(bx,by,R,'#a3b1cd');const dx=joy.x-joy.bx,dy=joy.y-joy.by,l=Math.hypot(dx,dy),mm=Math.min(l,50)/(l||1);pdisc(bx+dx*mm/PX,by+dy*mm/PX,Math.round(20/PX),'#c4475f');}
 }else{
  const cdBar=(lbl,cd,max,i)=>{const bx=6,by=LH-12-i*11,bw=72;pbar(bx,by,bw,7,1-cd/max,cd>0?'#5e5470':'#e8bb55');ptext(lbl,bx+2,by+1,'#ffffff');};
  cdBar('SPC '+DASH[CH.w].lbl,Math.max(0,P.cdD),S.dashCd,0);cdBar('L ULT',Math.max(0,P.cdU||0),ultCd(),4);SKL.forEach((s,i)=>cdBar(s.key+' '+s.lbl,Math.max(0,P.cdk[i]),s.cd(),3-i));
 }
 lctx.globalAlpha=1;
}

// ================= 입력 =================
const keys={};let joy=null,touchAtk=false,mouseAtk=false;
const atkHeld=()=>PRV.on?(PRV.k==='hold'&&!!PRV.hold):(keys.KeyJ||keys.KeyZ||touchAtk||mouseAtk);
const pressAtk=()=>{P.buf=.3;};const pressSk=i=>{P.qk[i]=.18;};const pressDash=()=>{P.qD=.16;};const pressUlt=()=>{P.qU=.18;};
addEventListener('keydown',e=>{au();if(e.repeat){keys[e.code]=true;return;}keys[e.code]=true;if(G.state!=='play')return;
 if(e.code==='KeyJ'||e.code==='KeyZ')pressAtk();if(e.code==='KeyK'||e.code==='KeyX')pressSk(0);if(e.code==='KeyU')pressSk(1);if(e.code==='KeyI')pressSk(2);if(e.code==='Space'||e.code==='ShiftLeft'||e.code==='ShiftRight')pressDash();if(e.code==='KeyL'||e.code==='KeyO')pressUlt();
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;touchAtk=mouseAtk=false;joy=null;});
const roles=new Map();
let drag=null;
function editDown(e){e.preventDefault();const x=e.clientX,y=e.clientY;let best=null,bd=1e9;for(const k of BKEYS){const b=BTN[k],d=Math.hypot(x-b.x,y-b.y);if(d<b.r+18&&d<bd){bd=d;best=k;}}if(best){drag={k:best,id:e.pointerId,ox:BTN[best].x-x,oy:BTN[best].y-y};try{cv.setPointerCapture(e.pointerId);}catch(_){}}}
function editMove(e){if(!drag||e.pointerId!==drag.id)return;const b=BTN[drag.k],m=6;b.x=clamp(e.clientX+drag.ox,b.r+m,W-b.r-m);b.y=clamp(e.clientY+drag.oy,b.r+m,H-b.r-m);}
function mouseWorld(e){const sx=(e.clientX-W/2)/ZOOM+G.camX,sy=(e.clientY-H/2)/ZOOM+G.camY;return scrToWorld(sx,sy);}
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{au();if(G.state==='edit'){editDown(e);return;}if(G.state!=='play')return;e.preventDefault();
 if(e.pointerType==='mouse'){if(e.button===0){mouseAtk=true;P.aimMouse=mouseWorld(e);pressAtk();}else if(e.button===2){P.aimMouse=mouseWorld(e);pressSk(0);}return;}
 showBtn=true;try{cv.setPointerCapture(e.pointerId);}catch(_){}
 const x=e.clientX,y=e.clientY;let hit=null,hd=1e9;for(const k of BKEYS){const b=BTN[k],d=Math.hypot(x-b.x,y-b.y);if(d<b.r+10&&d<hd){hd=d;hit=k;}}
 if(hit){roles.set(e.pointerId,hit);if(hit==='atk'||/^s\d/.test(hit))BDR.set(e.pointerId,{k:hit,x0:x,y0:y,x,y});if(hit==='atk'){touchAtk=true;pressAtk();}else if(hit==='dash')pressDash();else if(hit==='ult')pressUlt();else pressSk(+hit[1]);}
 else if(x<W*.55&&!joy){joy={id:e.pointerId,bx:x,by:y,x,y};roles.set(e.pointerId,'joy');}
 else{roles.set(e.pointerId,'atk');BDR.set(e.pointerId,{k:'atk',x0:x,y0:y,x,y});touchAtk=true;pressAtk();}
},{passive:false});
cv.addEventListener('pointermove',e=>{if(G.state==='edit'){editMove(e);return;}{const d=BDR.get(e.pointerId);if(d){d.x=e.clientX;d.y=e.clientY;}}if(joy&&e.pointerId===joy.id){joy.x=e.clientX;joy.y=e.clientY;const dx=joy.x-joy.bx,dy=joy.y-joy.by,l=Math.hypot(dx,dy);if(l>70){joy.bx+=dx/l*(l-70);joy.by+=dy/l*(l-70);}}});
const pUp=e=>{if(drag&&e.pointerId===drag.id){drag=null;return;}if(e.pointerType==='mouse'){if(e.button===0)mouseAtk=false;return;}const r=roles.get(e.pointerId);roles.delete(e.pointerId);BDR.delete(e.pointerId);if(r==='joy')joy=null;if(r==='atk'&&![...roles.values()].includes('atk'))touchAtk=false;};
cv.addEventListener('pointerup',pUp);cv.addEventListener('pointercancel',pUp);
function sndUI(){for(const[id,n,off]of[['bgmBtn','배경음',bgmOff],['sfxBtn','효과음',muted]]){const b=document.getElementById(id);if(!b)continue;b.textContent=n+': '+(off?'끔':'켬');b.setAttribute('aria-pressed',off?'false':'true');b.classList.toggle('gold',!off);b.classList.toggle('sub',off);}}
function sndSave(){try{localStorage.setItem('qk.snd.v1',JSON.stringify({s:muted?1:0,b:bgmOff?1:0}));}catch(e){}}
document.getElementById('bgmBtn').addEventListener('click',()=>{au();bgmOff=!bgmOff;bgmMute();sndSave();sndUI();sfx('uiToggle');});
document.getElementById('sfxBtn').addEventListener('click',()=>{au();muted=!muted;sndSave();sndUI();if(!muted)sfx('uiToggle');});sndUI();

// ================= 화면 전환 =================
const $=id=>document.getElementById(id);
function openChoose(bonus){
 G.state='choose';G.bonus=!!bonus;touchAtk=mouseAtk=false;joy=null;roles.clear();sfx('uiOpen');
 const pool=UPG.filter(u=>!(u.once&&S.picked[u.id])&&(!u.ok||u.ok()));const pick=[];while(pick.length<3&&pool.length)pick.push(pool.splice(ri(0,pool.length-1),1)[0]);
 $('chooseSub').textContent=bonus?'SECRET SHRINE':`STAGE ${stageOf(G.room).id}-${(G.room-1)%5+1} CLEAR · 처치 ${G.kills}`;
 const box=$('cards');box.innerHTML='';
 pick.forEach((u,i)=>{const b=document.createElement('button');b.className='card';b.id='card'+i;b.innerHTML=`<span class="k">${(S.picked[u.id]||0)?'LV '+(S.picked[u.id]+1):'NEW'}</span><span class="t">${u.n}</span><span class="d">${u.d}</span>`;
  b.addEventListener('click',()=>{u.f();S.picked[u.id]=(S.picked[u.id]||0)+1;sfx('uiUpg');$('choose').hidden=true;if(G.bonus){G.bonus=false;G.state='play';return;}G.fade=1;G.room++;newRoom();G.state='play';});box.appendChild(b);});
 $('choose').hidden=false;
}
function gameOver(){G.state='dead';achBump('death',1);const c=stageEnd();$('deadStat').textContent=`STAGE ${stageOf(G.room).id}-${(G.room-1)%5+1} · 처치 ${G.kills} · 번 금화 ${G.goldE||0} · 반출 +${c} G`;$('dead').hidden=false;playBgm('over');}
$('startBtn').addEventListener('click',()=>{au();sfx('uiStart');if(!STORY.tut){proStart();return;}$('title').hidden=true;newRun();G.state='play';G.fade=1;bgfxOn();});
// ===== 19차: 캠프 모닥불 → 캐릭터 선택 창(게임 멈춤, 뒤 캠프가 보임). 고르면 캠프 주인공이 바로 바뀜 =====
function openCsel(){if(G.state!=='play')return;CLK=null;if(!isOpen(clsKey())){SEL.c='sword';SEL.g='m';applySel();campSwap();}G.state='csel';touchAtk=mouseAtk=false;joy=null;roles.clear();P.buf=0;P.vx=P.vy=0;sfx('uiOpen');CCAT=-1;renderChars();$('csel').hidden=false;document.body.classList.add('ovcsel');}
function closeCsel(){if(G.state!=='csel')return;CLK=null;$('csel').hidden=true;document.body.classList.remove('ovcsel');G.state='play';P.buf=0;sfx('uiClose');}
// 캐릭터를 바꾸면 런(캠프)을 새로 만들고 자리만 그대로
function campSwap(){if(!P||!G.map||!G.map.camp)return;const x=P.x,y=P.y,f=P.face;newRun();P.x=x;P.y=y;P.face=f;resetScarf();}
// 선택 창 도트 모습: 게임 속 그림 그대로(sprite) 8방향으로 돌며 숨쉼
const DOTP={x:0,y:0,z:0,vx:0,vy:0,face:0,st:'idle',t:0,runP:0,scarf:[],inv:0};
function cDotDraw(){const c=$('cDot');if(!c||$('csel').hidden)return;const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);
 g.fillStyle='rgba(20,12,26,.45)';g.fillRect(c.width/2-9,c.height-6,18,3);g.fillRect(c.width/2-6,c.height-7,12,5);
 DOTP.face=(Math.floor(T*.9)%8)*Math.PI/4+Math.PI/2;SPAL=CLEAN?chrPal():null;HBX=null;SPT.g=g;SPT.x=c.width/2;SPT.y=c.height-5;
 try{sprite(0,0,()=>withChr(DOTP,()=>drawKnight(DOTP,knightPose(DOTP),PK)));}finally{SPT.g=null;SPAL=null;}}
$('goBtn').addEventListener('click',()=>{au();closeCsel();});
$('retryBtn').addEventListener('click',()=>{au();sfx('uiGo');$('dead').hidden=true;newRun();G.state='play';G.fade=1;});
// 초상화: rl_img/portrait_m.webp · portrait_f.webp (제미나이 일러스트를 넣으면 교체), 없으면 임시 그림
const PORT={
 m:"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><defs><linearGradient id='b' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#f6e3d3'/><stop offset='1' stop-color='#d8cde8'/></linearGradient><linearGradient id='k' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#f6d6bc'/><stop offset='1' stop-color='#e8b896'/></linearGradient></defs><rect width='64' height='64' fill='url(#b)'/><path d='M4 64c2-11 11-16 28-16s26 5 28 16z' fill='#8a7f6c'/><path d='M10 64c1-6 3-9 6-11l3 11zM49 52c3 2 5 6 6 12h-8z' fill='#7a6f5e'/><path d='M41 55l5 1-1 5-5-1z' fill='#6b5236'/><path d='M14 60l3-2 1 3 2-2' fill='none' stroke='#5f564a' stroke-width='.9'/><path d='M26 40h12v10q-6 4-12 0z' fill='#e3b08e'/><path d='M23 48l9 6 9-6' fill='none' stroke='#5f564a' stroke-width='1.6'/><ellipse cx='32' cy='29' rx='11.5' ry='13.5' fill='url(#k)'/><path d='M19.6 30c-2.4-12 4.4-19 12.4-19 9 0 14.6 6.6 12.4 18-1.4-4.6-3.4-7-6-8.4-2.6 2.6-8.4 3.6-12.6 1.8-2.4 1.8-4.6 4.4-6.2 7.6z' fill='#4a2e1e'/><path d='M25 13c3-2 9-2 12 0' stroke='#7a4a2e' stroke-width='1.2' fill='none'/><path d='M23.6 27.4q2.8-1.6 5.4-.2M35 27.2q2.8-1.4 5.4.2' stroke='#4a2e1e' stroke-width='1.2' fill='none' stroke-linecap='round'/><ellipse cx='26.4' cy='31' rx='1.9' ry='2.3' fill='#3a2a2a'/><ellipse cx='37.6' cy='31' rx='1.9' ry='2.3' fill='#3a2a2a'/><circle cx='27' cy='30.2' r='.7' fill='#fff'/><circle cx='38.2' cy='30.2' r='.7' fill='#fff'/><path d='M32 32.5l-.8 3.2h1.8' fill='none' stroke='#c98f72' stroke-width='.8'/><path d='M29.4 38.6q2.6 1.1 5.2 0' stroke='#a86a58' stroke-width='1.1' fill='none' stroke-linecap='round'/><ellipse cx='23.6' cy='35' rx='2.6' ry='1.3' fill='#f2a2a0' opacity='.45'/><ellipse cx='40.4' cy='35' rx='2.6' ry='1.3' fill='#f2a2a0' opacity='.45'/><path d='M39 36.5l2.4-.8' stroke='#9a8a78' stroke-width='.9' opacity='.6'/></svg>",
 f:"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><defs><linearGradient id='b' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#f6e3d3'/><stop offset='1' stop-color='#e2d0ea'/></linearGradient><linearGradient id='k' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#f8dcc4'/><stop offset='1' stop-color='#ecbe9e'/></linearGradient></defs><rect width='64' height='64' fill='url(#b)'/><path d='M15 33c-3-15 6-24 17-24s20 9 17 24l2 22c-5 3-10 3-14 0l-2-12h-6l-2 12c-4 3-9 3-14 0z' fill='#7a4228'/><path d='M5 64c2-10 10-15 27-15s25 5 27 15z' fill='#8a7f6c'/><path d='M11 64c1-6 3-9 6-11l3 11zM48 53c3 2 5 6 6 11h-8z' fill='#7a6f5e'/><path d='M18 56l5-1 1 5-5 1z' fill='#6b5236'/><path d='M27 40h10v9q-5 4-10 0z' fill='#e6b494'/><path d='M24 49l8 5 8-5' fill='none' stroke='#5f564a' stroke-width='1.5'/><ellipse cx='32' cy='29' rx='11' ry='13' fill='url(#k)'/><path d='M20.5 29c-1.5-11 4.5-17 11.5-17 8 0 13.6 6 11.8 16.4-2.2-4.6-5.6-7.6-9.6-8.6-.8 2.6-2.8 4.4-5.4 5.4 1-2 1.2-3.6.8-5.2-3.6 1.6-6.6 4.8-9.1 9z' fill='#8a4a2e'/><path d='M20.4 30c-1 8 .4 13 2.6 17M43.6 30c1 8-.4 13-2.6 17' stroke='#7a4228' stroke-width='2.4' fill='none'/><path d='M26 14c3-1.6 8-1.6 11 .4' stroke='#b0704a' stroke-width='1.1' fill='none'/><path d='M24 27.6q2.6-1.2 5-.1M35 27.5q2.6-1.1 5 .1' stroke='#6a3a22' stroke-width='.9' fill='none' stroke-linecap='round'/><ellipse cx='26.6' cy='31.2' rx='2.1' ry='2.6' fill='#3a2a2a'/><ellipse cx='37.4' cy='31.2' rx='2.1' ry='2.6' fill='#3a2a2a'/><path d='M24.2 29.6l-1-.8M39.8 29.6l1-.8' stroke='#3a2a2a' stroke-width='.8'/><circle cx='27.3' cy='30.3' r='.8' fill='#fff'/><circle cx='38.1' cy='30.3' r='.8' fill='#fff'/><path d='M32 33l-.6 2.6h1.4' fill='none' stroke='#d09478' stroke-width='.7'/><path d='M29.8 38.4q2.2 1 4.4 0' stroke='#b06a60' stroke-width='1.1' fill='none' stroke-linecap='round'/><ellipse cx='24' cy='35' rx='2.6' ry='1.3' fill='#f2a2a0' opacity='.5'/><ellipse cx='40' cy='35' rx='2.6' ry='1.3' fill='#f2a2a0' opacity='.5'/><path d='M23 37.5l2.2.6' stroke='#a8968a' stroke-width='.8' opacity='.55'/></svg>"};
// 캐릭터 선택: 얼굴 아이콘(잠긴 캐릭터는 ?) · 고른 캐릭터 아래 남/여 얼굴 버튼(둘 다 바로 보임). 일러스트 파일 = rl_img/full_{캐릭터_}{m|f}{1|2}.webp(검사는 캐릭터 이름 없음), 얼굴 portrait_…
const GN={m:'남',f:'여'},STN=['공격력','체력','방어력','민첩성','조작 난이도'];
const imgP=(c,kind,g)=>'rl_img/'+kind+'_'+c.id+'_'+g+'.webp';
function fbP(c,g){if(c.id==='sword')return 'data:image/svg+xml,'+encodeURIComponent(PORT[g]);const p=c.pal||{},h=(c.hair&&c.hair[g])||HAIR[g];
 return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='${p.clothL||'#e0475f'}'/><path d='M6 64c2-13 12-19 26-19s24 6 26 19z' fill='${p.cloth||'#9a2a3c'}'/><circle cx='32' cy='29' r='14' fill='#f0cba8'/><path d='M17 29c0-11 7-17 15-17s15 6 15 17c-4-5-9-7-15-7s-11 2-15 7z' fill='${h.hair}'/><circle cx='26.5' cy='31' r='2.2' fill='${h.iris||'#3f5cb8'}'/><circle cx='37.5' cy='31' r='2.2' fill='${h.iris||'#3f5cb8'}'/></svg>`);}
// 23차: 선택 창 일러스트를 얼굴 기준으로 확대(첨부 참고 비율: 얼굴 높이 ≈ 칸의 19%, 얼굴은 가로 42%·세로 30%)
// 24차: 몸·무기가 오른쪽으로 뻗은 그림은 왼쪽으로(칸 폭 비율, 몸 무게중심 기준으로 잡음)
const CSX={xbow_m:-.16,xbow_f:-.14,gun_f:-.14,whip_f:-.12,gun_m:-.07,gsword_m:-.06,gsword_f:-.06};
function cselFit(){const im=$('cImg');if(!im||!im.naturalWidth)return;const box=im.parentNode.getBoundingClientRect(),bw=box.width,bh=box.height;if(bw<2||bh<2)return;const f=UFACE[CH.id+'_'+SEL.g]||[.5,.25,.14],nw=im.naturalWidth,nh=im.naturalHeight,
 cr=document.querySelector('#csel .cright'),rl=cr?cr.getBoundingClientRect().left-box.left:bw,vis=clamp(rl,bw*.3,bw),nar=vis<bw*.84, // 31차: 세로 화면은 오른쪽 상자에 가리지 않는 칸 가운데에 얼굴
 fh=Math.min(bh*.19,(nar?vis:bw)*.42),hd=fh/f[2],wd=hd*nw/nh,fx=nar?vis*(.5+(CSX[CH.id+'_'+SEL.g]||0)*.5):bw*(.42+(CSX[CH.id+'_'+SEL.g]||0));im.style.width=wd+'px';im.style.height=hd+'px';im.style.left=(fx-f[0]*wd)+'px';im.style.top=(bh*.3-f[1]*hd)+'px';}
function fitOpen(){try{if(!$('csel').hidden)cselFit();if(!$('smap').hidden)mapFit();}catch(e){}}addEventListener('resize',fitOpen);
function setImg(im,src,fb){im.onerror=()=>{im.onerror=null;im.src=fb;};im.src=src;}
function setPortrait(){const g=SEL.g;setImg($('pimg'),imgP(CH,'portrait',g),fbP(CH,g));}
// 캐릭터 고르기: 같은 크기 칸에 무기 모양(스태킹 도트 아이콘), 고른 칸은 무기가 천천히 돎 · 이름 옆 남/여
// 27차: 남/여 구분 대신 14클래스를 각자 무기 아이콘으로, 분류(근거리·중거리·원거리) 탭 아래에 펼침
const KCAT=[['근거리',[['sword','m'],['sword','f'],['gsword','m'],['gsword','f'],['knuck','m'],['knuck','f']]],['중거리',[['spear','m'],['spear','f'],['whip','m'],['whip','f']]],['원거리',[['xbow','m'],['xbow','f'],['gun','m'],['gun','f']]]];
let CCAT=-1,CLK=null;const kcatOf=(id,g)=>KCAT.findIndex(c=>c[1].some(q=>q[0]===id&&q[1]===g));
function renderChars(){if(CCAT<0)CCAT=Math.max(0,kcatOf(CH.id,SEL.g));const box=$('cicons');box.innerHTML='';
 const ct=$('ccat');ct.innerHTML='';KCAT.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.textContent=c[0];b.setAttribute('aria-selected',i===CCAT?'true':'false');
  b.addEventListener('click',()=>{au();if(CCAT===i)return;CCAT=i;sfx('uiCell');renderChars();});ct.appendChild(b);});
 for(const[id,g]of KCAT[CCAT][1]){const c=CHAR.find(q=>q.id===id);if(!c)continue;const w=document.createElement('div');w.className='cic';const b=document.createElement('button');b.type='button';b.className='face';const nm=g==='f'&&c.f&&c.f.n?c.f.n:c.n,lb=document.createElement('span');
  const key=id+'_'+g;if(!isOpen(key)){b.className='face lk';b.textContent='?';b.setAttribute('aria-label','잠긴 클래스');b.setAttribute('aria-pressed',CLK===key?'true':'false');lb.textContent='???';
   b.addEventListener('click',()=>{au();sfx('uiLock');CLK=key;renderChars();});w.appendChild(b);w.appendChild(lb);box.appendChild(w);continue;}
  const on=!CLK&&c.id===CH.id&&SEL.g===g;b.setAttribute('aria-pressed',on?'true':'false');b.setAttribute('aria-label',nm);lb.textContent=nm;
  const cv=document.createElement('canvas');cv.width=cv.height=20;cv.dataset.w=kw(c,g);wIcon(cv,kw(c,g),-.6);b.appendChild(cv);
  b.addEventListener('click',()=>{au();if(on)return;sfx('uiSel');CLK=null;if(c.id===CH.id&&SEL.g===g){renderChars();return;}SEL.c=c.id;SEL.g=g;applySel();const ws=WEP[kw(c,g)].snd[0];setTimeout(()=>sfx(ws),90);});w.appendChild(b);w.appendChild(lb);box.appendChild(w);}
 if(CLK){clsLocked(CLK);return;}$('cImg').classList.remove('lk');$('cDot').style.visibility='';
 $('cName').textContent=CH.n;$('cRng').textContent=KCAT[Math.max(0,kcatOf(CH.id,SEL.g))][0];
 {const pv=PASV[CH.w],el=$('cPas'),L=mLv(CH.w),o=MST[CH.w],mp=L>=MST_MAX?100:Math.round(100*((o&&o.x)||0)/mNeed(L));if(pv&&el){el.innerHTML=`<span class="cmast"><b>숙련도 Lv ${L}${L>=MST_MAX?' MAX':''}</b><span class="mbar"><i style="width:${mp}%"></i></span>${L?`<span class="mbon">${mDesc(L)}</span>`:''}</span><b>패시브 · ${pv.n}</b><br>${pv.d}`+pv.db.map(k=>DBD[k]?`<span class="dbl"><em>${DBD[k][0]}</em> ${DBD[k][1]}</span>`:'').join('');}}
 {const im=$('cImg');im.onload=cselFit;setImg(im,imgP(CH,'full',SEL.g),fbP(CH,SEL.g));im.alt=CH.n+'('+GN[SEL.g]+') 일러스트';if(im.complete&&im.naturalWidth)cselFit();}
 // 보유 기술: 꾹 누르기 · 스킬 3개 · 대시 (누르면 움직이는 미리보기 + 설명)
 const sr=$('skRow');sr.innerHTML='';const mk=(k,i,icon,badge,lbl)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',lbl);const c=document.createElement('canvas');c.width=c.height=22;skIcon(c,icon);b.appendChild(c);
  if(badge){const t=document.createElement('i');t.textContent=badge;b.appendChild(t);}b.addEventListener('click',()=>openSkP(k,i));sr.appendChild(b);};
 const sep=()=>{const d=document.createElement('span');d.className='sep';sr.appendChild(d);};
 mk('hold',0,'atk_'+CH.w,'꾹',WEP[CH.w].hold.n);sep();SKL.forEach((s,i)=>mk('skill',i,s.icon,'',s.n));sep();mk('dash',0,DASH[CH.w].icon,'대시',DASH[CH.w].n);sep();mk('ult',0,'ult_'+CH.w,'필',ULT[CH.w].n);
 clsBtns();
 $('cStats').innerHTML=CH.st.map((v,i)=>`<span>${STN[i]}</span><i class="${i===4?'dif':''}" aria-label="${STN[i]} ${v}/5">${[1,2,3,4,5].map(j=>`<b class="${j<=v?'on':''}"></b>`).join('')}</i>`).join('');}
// 잠긴 클래스: 이름·분류·능력치·기술은 ?, 그림은 검은 실루엣, 아래에 해금 방법만
function clsLocked(k){const u=UNLC[k]||{t:'???'},[id,g]=k.split('_'),c=CHAR.find(q=>q.id===id);
 $('cName').textContent='???';$('cRng').textContent='???';$('cDot').style.visibility='hidden';
 const im=$('cImg');im.classList.add('lk');im.onload=cselFit;if(c)setImg(im,imgP(c,'full',g),fbP(c,g));im.alt='잠긴 클래스';
 $('cStats').innerHTML=STN.map(()=>`<span>?</span><i aria-label="?">${[1,2,3,4,5].map(()=>'<b></b>').join('')}</i>`).join('');
 const sr=$('skRow');sr.innerHTML='';for(let i=0;i<6;i++){const b=document.createElement('button');b.type='button';b.className='lk';b.disabled=true;b.textContent='?';b.setAttribute('aria-label','알 수 없는 기술');sr.appendChild(b);}
 const cur=u.v?Math.min(u.v(),u.n):0,pct=u.n?Math.round(100*cur/u.n):0;
 $('cPas').innerHTML=`<b>해금 방법</b><br>${u.t}`+(u.n&&!u.h&&u.n>1?`<span class="cmast"><span class="mbar"><i style="width:${pct}%"></i></span><span class="mbon">${cur.toLocaleString()} / ${u.n.toLocaleString()}</span></span>`:'');
 clsBtns();}
// ===== 타이틀 도트 연출(11/26): 무기 아이콘(스프라이트 스태킹) · 쌓아 올린 도트 로고 · 고른 캐릭터 도트 미리보기 =====
// 무기 모델: 20×20 바닥에 눕힌 무기를 층(z)으로 쌓음. box(x0,y0,z0,x1,y1,z1,색)
const WMOD={
 sword:b=>{b(1,9,0,2,10,1,'#e8bb55');b(3,9,0,5,10,0,'#6a3a18');b(3,9,1,5,10,1,'#a8642a');b(6,6,0,6,13,1,'#e8bb55');b(6,7,2,6,12,2,'#ffe08a');b(7,8,0,17,11,0,'#5d6590');b(7,9,1,17,10,1,'#b9c4de');b(7,9,2,16,9,2,'#ffffff');b(18,9,0,18,10,1,'#93a0c4');},
 spear:b=>{b(0,9,0,13,10,0,'#7a5636');b(0,9,1,13,10,1,'#a8774e');b(11,8,0,12,11,1,'#e0475f');b(11,9,2,12,10,2,'#ff7a8a');b(13,9,0,14,10,2,'#5d6590');b(15,8,0,15,11,0,'#93a0c4');b(16,7,0,16,12,0,'#93a0c4');b(17,8,0,17,11,0,'#93a0c4');b(18,9,0,19,10,0,'#93a0c4');b(15,9,1,18,10,1,'#e6ecf7');b(16,9,2,17,9,2,'#ffffff');},
 xbow:b=>{b(1,8,0,4,11,0,'#8f5424');b(1,9,0,14,10,1,'#8f5424');b(1,9,2,13,10,2,'#b07038');for(let y=2;y<=17;y++){const x=Math.round(14-((y-9.5)**2)/22);b(x,y,1,x,y,2,'#5e5a72');b(x,y,3,x,y,3,'#93a0c4');}
  for(let i=0;i<=8;i++){const k=i/8;b(Math.round(12-4*k),Math.round(3+6.5*k),2,Math.round(12-4*k),Math.round(3+6.5*k),2,'#e6ecf7');b(Math.round(12-4*k),Math.round(16-6.5*k),2,Math.round(12-4*k),Math.round(16-6.5*k),2,'#e6ecf7');}
  b(8,9,3,16,9,3,'#ffe08a');b(17,9,3,18,9,3,'#e6ecf7');},
 gun:b=>{for(let y=11;y<=16;y++){const x=Math.round(5-(y-11)*.5);b(x,y,0,x+2,y,1,'#8f5424');b(x,y,2,x+2,y,2,y%2?'#b07038':'#a8642a');}b(4,8,0,10,11,1,'#2f3050');b(4,8,2,10,11,2,'#5d6590');b(5,9,3,9,10,3,'#93a0c4');
  b(11,9,0,18,10,1,'#3b3e62');b(11,9,2,18,10,2,'#93a0c4');b(19,9,1,19,10,2,'#2f3050');b(10,8,0,10,11,2,'#e8bb55');b(7,12,0,9,13,0,'#2f3050');b(3,9,3,3,10,3,'#e6ecf7');},
 whip:b=>{b(1,9,0,5,10,1,'#5a3a24');b(1,9,2,5,10,2,'#8a5a34');b(6,8,0,6,11,2,'#e8bb55');b(0,9,0,0,10,1,'#e8bb55');
  for(let y=0;y<20;y++)for(let x=0;x<20;x++){const d=Math.hypot(x-12.5,y-9.5);if(Math.abs(d-5)<.75&&!(x<9&&Math.abs(y-9.5)<1.5)){b(x,y,0,x,y,0,'#7a4a24');b(x,y,1,x,y,1,(x+y)%3?'#b07038':'#d29a5a');}}
  b(7,9,0,8,10,1,'#8a5a34');for(let i=0;i<6;i++)b(16+(i>>1),13+i,0,16+(i>>1),13+i,1,i>3?'#e0475f':'#8f5424');},
 gsword:b=>{b(0,8,0,0,11,1,'#e8bb55');b(1,9,0,3,10,1,'#6a3a18');b(1,9,2,3,10,2,'#a8642a');b(4,3,0,5,16,1,'#93a0c4');b(4,4,2,5,15,2,'#e8bb55');b(6,6,0,18,13,0,'#3b3e62');b(6,7,1,18,12,1,'#93a0c4');b(6,8,2,17,11,2,'#b9c4de');b(6,9,3,16,10,3,'#ffffff');b(19,8,0,19,11,1,'#5d6590');},
 rapier:b=>{b(1,9,0,1,10,1,'#e8bb55');b(2,9,0,4,10,1,'#6a3a18');for(let y=6;y<=13;y++)b(5,y,0,5,y,1,'#e8bb55');b(4,6,1,4,7,1,'#ffe08a');b(6,9,0,19,9,1,'#93a0c4');b(6,9,2,18,9,2,'#ffffff');b(6,10,0,16,10,0,'#5d6590');},
 glaive:b=>{b(0,9,0,12,10,0,'#1d4a6e');b(0,9,1,12,10,1,'#4fb3d9');b(12,9,2,12,10,2,'#8fe3ff');for(let x=13;x<=19;x++){const w=Math.round(4-Math.abs(x-15.5));for(let y=9-w;y<=10;y++)b(x,y,0,x,y,1,'#93a0c4');b(x,9-w,2,x,9-w,2,'#ffffff');}},
 bow:b=>{for(let x=2;x<=17;x++){const y=Math.round(3+((x-9.5)**2)/8);b(x,y,0,x,y,1,'#8f5424');b(x,y,2,x,y,2,'#5cc46a');}b(2,10,1,17,10,1,'#f2e7d6');b(9,3,0,10,5,2,'#6a3a18');b(9,6,3,9,17,3,'#e6ecf7');b(8,17,3,10,18,3,'#93a0c4');b(9,5,3,9,5,3,'#5cc46a');},
 pistol:b=>{for(const oy of[0,8]){b(3,oy+3,0,5,oy+7,1,'#8f5424');b(3,oy+3,2,5,oy+6,2,'#b07038');b(4,oy+2,0,15,oy+3,1,'#2f3050');b(4,oy+2,2,15,oy+2,2,'#93a0c4');b(6,oy+2,3,13,oy+2,3,'#e8bb55');b(16,oy+2,1,16,oy+3,2,'#14121f');}},
 silk:b=>{b(0,9,0,3,10,1,'#e8bb55');for(let x=4;x<20;x++){const yc=9.5+Math.sin(x*.55)*4;for(let y=Math.round(yc-2);y<=Math.round(yc+1);y++){b(x,y,0,x,y,0,'#46307e');b(x,y,1,x,y,1,y===Math.round(yc-2)?'#e4d6ff':'#a88ae6');}}b(17,12,2,18,13,2,'#f4a6b8');},
 hammer:b=>{b(0,9,0,12,10,1,'#6a3a18');b(0,9,2,12,10,2,'#a8642a');b(3,8,0,3,11,2,'#e8bb55');b(13,3,0,18,16,2,'#3b3e62');b(13,4,3,18,15,3,'#93a0c4');b(14,5,4,17,14,4,'#e6ecf7');b(15,9,4,16,10,4,'#e0475f');b(12,4,1,12,15,2,'#e8bb55');},
 claw:b=>{for(let y=5;y<=14;y++)for(let x=2;x<=8;x++){b(x,y,0,x,y,1,'#93a0c4');b(x,y,2,x,y,2,x>6?'#e8bb55':'#b9c4de');}for(const y of[5,9,13])for(let x=9;x<=18;x++){const yy=y+Math.round((x-9)*.25);b(x,yy,1,x,yy+1,1,'#5d6590');b(x,yy,2,x,yy,2,'#ffffff');}},
 knuck:b=>{for(let y=4;y<=15;y++)for(let x=5;x<=15;x++){const cx=Math.max(0,Math.abs(x-10)-3.5),cy=Math.max(0,Math.abs(y-9.5)-4);if(cx*cx+cy*cy>4)continue;b(x,y,0,x,y,1,'#5d6590');b(x,y,2,x,y,2,x>12?'#b9c4de':'#93a0c4');}
  for(const y of[5,8,11,14])b(14,y,3,15,y+1,3,'#e6ecf7');b(1,6,0,4,13,2,'#b03a52');b(1,6,3,4,13,3,'#e0475f');b(4,6,0,4,13,3,'#e8bb55');b(9,8,3,11,11,3,'#e8bb55');}
};
const WIC={};
function wModel(id){if(WIC[id])return WIC[id];const N=20,H=5,V=new Array(N*N*H).fill(null);
 (WMOD[id]||WMOD.sword)((x0,y0,z0,x1,y1,z1,c)=>{for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(x>=0&&y>=0&&z>=0&&x<N&&y<N&&z<H)V[(z*N+y)*N+x]=c;});
 const L=[];for(let z=0;z<H;z++){const c=document.createElement('canvas');c.width=N;c.height=N;const g=c.getContext('2d');let any=false;const sh=.68+.32*z/(H-1);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const col=V[(z*N+y)*N+x];if(!col)continue;any=true;g.fillStyle=`rgb(${parseInt(col.slice(1,3),16)*sh|0},${parseInt(col.slice(3,5),16)*sh|0},${parseInt(col.slice(5,7),16)*sh|0})`;g.fillRect(x,y,1,1);}
  L.push(any?c:null);}
 return WIC[id]={L,N,H};}
// 1px 외곽선(알파로 판정) — 아이콘·로고·미리보기 공용
function outline1(g,w,h,col){const id=g.getImageData(0,0,w,h),d=id.data,A=new Uint8Array(w*h);for(let i=0;i<w*h;i++)A[i]=d[i*4+3]>=96?1:0;
 const r=parseInt(col.slice(1,3),16),gg=parseInt(col.slice(3,5),16),bb=parseInt(col.slice(5,7),16);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,p=i*4;if(A[i])d[p+3]=255;else if((x>0&&A[i-1])||(x<w-1&&A[i+1])||(y>0&&A[i-w])||(y<h-1&&A[i+w])){d[p]=r;d[p+1]=gg;d[p+2]=bb;d[p+3]=255;}else d[p+3]=0;}
 g.putImageData(id,0,0);}
function wIcon(cv,id,a){const m=wModel(id),S=cv.width,g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,S,S);g.imageSmoothingEnabled=false;
 for(let z=0;z<m.H;z++){const l=m.L[z];if(!l)continue;for(const s of[0,.5]){g.setTransform(1,0,0,.72,S/2,S/2+2-(z+s));g.rotate(a);g.drawImage(l,-m.N/2,-m.N/2);}}
 g.setTransform(1,0,0,1,0,0);outline1(g,S,S,'#1d1424');}
// 쌓아 올린 도트 로고: 글자 한 장을 아래로 여러 겹(어두운 색) 쌓고 맨 위에 밝은 면 + 글자마다 살짝 출렁임 + 빛 줄 지나감
const LOGO={c:null,m:null,t:0};
function logoBuild(){const f='700 11px Galmuri11',lines=[['QUARTER','#f4f6ff','#93a0c4','#3b3e62'],['KNIGHT','#ffd6de','#e0475f','#6e1f33']],t=document.createElement('canvas'),g=t.getContext('2d',{willReadFrequently:true});
 g.font=f;const L=[];for(const[s,c0,c1,dk]of lines){const ch=[];for(const k of s){const w=Math.ceil(g.measureText(k).width);t.width=w+2;t.height=14;g.font=f;g.textBaseline='top';g.fillStyle='#fff';g.fillText(k,1,1);
   const d=g.getImageData(0,0,t.width,t.height).data,mk=[];for(let y=0;y<14;y++)for(let x=0;x<t.width;x++)if(d[(y*t.width+x)*4+3]>110)mk.push([x,y]);ch.push({w,mk});}L.push({ch,c0,c1,dk});}
 LOGO.m=L;}
function logoDraw(dt){const c=$('logoC');if(!c||!LOGO.m)return;LOGO.t+=dt;const t=LOGO.t,sp=1,D=4;
 const lw=l=>l.ch.reduce((a,q)=>a+q.w+sp,0)-sp,W1=lw(LOGO.m[0]),W2=lw(LOGO.m[1]),W=Math.max(W1+W2+6,60)+8,Hh=26;
 if(c.width!==W||c.height!==Hh){c.width=W;c.height=Hh;const k=innerWidth<360?2:3;c.style.width=W*k+'px';c.style.height=Hh*k+'px';}
 const g=c.getContext('2d');g.clearRect(0,0,W,Hh);let x=Math.round((W-(W1+W2+6))/2),i=0;const sw=((t*22)%(W*3))-W;
 for(const l of LOGO.m){for(const q of l.ch){const bob=Math.round(Math.sin(t*3-i*.55)*1),y0=4+bob;
   for(let z=D;z>=1;z--){g.fillStyle=z===D?'#1d1424':l.dk;for(const[a,b]of q.mk)g.fillRect(x+a,y0+b+z,1,1);}
   for(const[a,b]of q.mk){const k=b/11;g.fillStyle=k<.35?l.c0:k<.7?(b%2?l.c0:l.c1):l.c1;if(Math.abs((x+a)-sw-b*.6)<1.5)g.fillStyle='#ffffff';g.fillRect(x+a,y0+b,1,1);}
   x+=q.w+sp;i++;}x+=6;}
 outline1(g,W,Hh,'#1d1424');}
function titleFx(dt){const fv=!$('forge').hidden;if(fv){if(G.state==='forge')T+=dt;fDotDraw();}const tv=!$('title').hidden,cv=!$('csel').hidden;if(!tv&&!cv)return;if(G.state==='title'||G.state==='csel')T+=dt;if(cv)cDotDraw();if(tv)logoDraw(dt);if(cv){const b=document.querySelector('.cic>button.face[aria-pressed="true"] canvas');if(b)wIcon(b,b.dataset.w,-.6+T*1.1);}}
if(document.fonts&&document.fonts.load)document.fonts.load('700 11px Galmuri11').then(logoBuild,logoBuild);else logoBuild();
// 기술 아이콘(캐릭터 선택): 둥근 돌 테 + 도트 아이콘
function skIcon(c,k){const g=c.getContext('2d'),S=c.width,r=S/2-1;g.clearRect(0,0,S,S);const disc=(rr,col)=>{g.fillStyle=col;for(let dy=-rr;dy<=rr;dy++){const dx=Math.floor(Math.sqrt(rr*rr-dy*dy+rr*.8));g.fillRect(S/2-dx-.5|0,S/2+dy-.5|0,dx*2+1,1);}};
 disc(r,'#1d1424');disc(r-1,'#8e84a8');disc(r-2,'#1d1424');disc(r-3,'#2a1e33');picon(k,S/2,S/2,2,g);}
// 기술 미리보기(14차): 작은 방에서 실제 게임 동작을 그대로 돌려 보여 줌(캐릭터 선택 화면 뒤 캔버스) → 가운데를 잘라 창에 복사. 적은 움직이지 않는 연습 상대(안 죽음)
const PRV={on:false,k:'',i:0,t:0,hold:0,inp:null};
function genPrev(){const w=16,h=11,g=new Uint8Array(w*h).fill(4);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)g[y*w+x]=(x===1||y===1||x===w-2||y===h-2)?1:0;
 const m={w,h,g,boss:false,theme:'prison',lay:'single',reg:null,sec:null,secM:new Uint8Array(w*h),door:{x:-9,y:-9},start:null,props:[],deco:[],torches:[{x:4.5,y:2.02,f:1},{x:8.5,y:2.02,f:3},{x:12.5,y:2.02,f:2}],trees:[],prev:1};wallTypes(m);return m;}
function prvReset(){ultReset();const p=PRV;p.t=0;p.f1=p.f2=p.f3=0;p.hold=0;p.inp=null;E=[];B=[];TG=[];DEAD=[];GH=[];LOOT=[];
 Object.assign(P,{x:3.4,y:5,vx:0,vy:0,z:0,st:'idle',t:0,face:0,cdk:[0,0,0,0],cdD:0,qk:[0,0,0,0],qD:0,cdU:0,qU:0,buf:0,inv:0,hide:0,bf:{},hp:S.maxhp,combo:0,chainT:0,holdT:0,flash:0});resetScarf();
 for(const[x,y]of[[5.6,4.4],[6.1,5.6],[7.3,4.9]]){const e=mkEnemy('grunt',x,y);e.z=0;e.st='chase';e.prv=1;e.face=PI_;E.push(e);}}
function openSkP(k,i){au();if(G.state!=='title'&&G.state!=='csel')return;PRV.back=G.state;PRV.px=P.x;PRV.py=P.y;sfx('uiOpen');PRV.on=true;PRV.n=0;PRV.k=k;PRV.i=i;G.state='prev';newRun();
 G.map=genPrev();G.floorDirty=true;FX=[];TXT=[];G.cleared=false;G.waves=[];G.act=null;G.boss=null;G.bi=null;G.doorK=0;G.exit=false;G.photo=0;G.banner=null;G.shake=0;G.flash=0;G.red=0;G.flowK='';prvReset();
 const[cx,cy]=iso(5.3,4.9,0);G.camX=cx;G.camY=cy-30;
 let tk,nm,d;if(k==='hold'){const h=WEP[CH.w].hold;tk='꾹 누르기';nm=h.n;d=HOLDD[CH.w];}else if(k==='dash'){const D=DASH[CH.w];tk='대시 · 쿨타임 '+D.cd+'초';nm=D.n;d=D.d;}else if(k==='ult'){const u=ULT[CH.w];tk='필살기 · 쿨타임 3분 30초';nm=u.n;d=u.d;}else{const s=SKL[i];tk='스킬 '+(i+1)+' · 쿨타임 '+s.cd()+'초';nm=s.n;d=SKDD[s.id]||'';}
 $('skT').textContent=tk;$('skN').textContent=nm;$('skD').textContent=d;const c=$('skC');c.width=132;c.height=81;$('skP').hidden=false;}
function closeSkP(){if(!PRV.on)return;sfx('uiClose');PRV.on=false;$('skP').hidden=true;G.state=PRV.back||'title';newRun();if(G.state==='csel'){P.x=PRV.px;P.y=PRV.py;resetScarf();}}
$('skClose').addEventListener('click',()=>closeSkP());$('skP').addEventListener('click',e=>{if(e.target===e.currentTarget||e.target.classList.contains('panel'))closeSkP();});
function prvHit(){const e=E[0];if(!e)return;e.face=Math.atan2(P.y-e.y,P.x-e.x);FX.push({k:'slash',own:e,x:e.x,y:e.y,z:16,face:e.face,over:1,e0:2.3,e1:-.4,R:1.25,t:0,act:.08,dur:.08,col:'255,120,90'});sfx('eswing');G.state='play';try{hurtPlayer(9,e.x,e.y);}finally{G.state='prev';}}
function prvTick(dt){const p=PRV;p.t+=dt;const t=p.t;p.inp=null;let cyc=2.8;
 if(p.k==='skill'){const s=SKL[p.i],hm=!!(s.hc||s.hs||s.gt)&&(p.n||0)%2===1;if(hm){const hd=s.hs?1.9:s.hc?SKC_T+s.hc.n*s.hc.t+.12:1;p.hold=t>=.33&&t<.35+hd?1:0;cyc=Math.max(cyc,.35+hd+1.7);}
  if(t>=.35&&!p.f1){p.f1=1;P.qk[p.i]=.18;if(s.kind==='parry')p.hold=1;}
  if(s.kind==='parry'){if(t>=.6&&!p.f2){p.f2=1;prvHit();}if(t>=1.1)p.hold=0;}
  if(s.kind==='buff'||s.kind==='cry'){cyc=3.3;const n=Math.floor((t-1)/.34);if(t>1&&t<2.9&&n!==p.f3){p.f3=n;P.buf=.3;}}}
 else if(p.k==='hold'){const h=WEP[CH.w].hold,dur=h.kind==='auto'?1.4:(h.ch||.5)+.12;p.hold=t>=.3&&t<.3+HOLD_T+dur?1:0;if(h.kind==='whirl')cyc=4.4;}
 else if(p.k==='ult'){cyc=6.9;if(t>=.35&&!p.f1){p.f1=1;P.cdU=0;P.qU=.18;}}
 else if(p.k==='dash'){const D=DASH[CH.w];if(D.kind==='guard'){if(t>=.3&&!p.f1){p.f1=1;P.qD=.16;}if(t>=.62&&!p.f2){p.f2=1;prvHit();}if(t>=1.02&&!p.f3){p.f3=1;prvHit();}}
  else{if(t>=.35&&t<.7)p.inp=[1,0];if(t>=.4&&!p.f1){p.f1=1;P.qD=.16;}}}
 if(t>=cyc){p.n=(p.n||0)+1;prvReset();}}
function prvCopy(){const c=$('skC');if(!c||$('skP').hidden)return;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.fillStyle='#1a1420';g.fillRect(0,0,c.width,c.height);
 g.drawImage(LC,Math.round(LW/2-c.width/2),Math.round(LH/2-c.height/2),c.width,c.height,0,0,c.width,c.height);}
// 타이틀 키 아트(14차): <img>로 깔고(그림 전체가 보이게, 가리는 막 최소), 못 읽으면 움직이는 도트 배경
// 타이틀 그림: 세로 화면 = title_bg(9:16), 가로 화면 = title_bg_l(16:9)이 있으면 그것, 없으면 세로 그림을 가운데 통째로 + 뒤에 흐린 같은 그림
const KEY={ok:false,lOk:null,cur:''},KMQ=matchMedia('(min-aspect-ratio:4/5)');
function keySrc(){const im=$('keyBg'),land=KMQ.matches,useL=land&&KEY.lOk!==false,src=useL?'rl_img/title_bg_l.webp':'rl_img/title_bg.webp';document.body.classList.toggle('kfit',land&&!useL);if(KEY.cur===src)return;KEY.cur=src;im.src=src;$('keyBlur').src='rl_img/title_bg.webp';}
{const im=$('keyBg');im.onload=()=>{KEY.ok=true;if(KEY.cur.endsWith('_l.webp'))KEY.lOk=true;bgfxOn();};im.onerror=()=>{if(KEY.cur.endsWith('_l.webp')){KEY.lOk=false;keySrc();return;}KEY.ok=false;bgfxOn();};keySrc();(KMQ.addEventListener?KMQ.addEventListener('change',keySrc):KMQ.addListener(keySrc));}
// 움직이는 배경(도트): 밤하늘 별·먼 산·감옥 탑·성(창 불빛)·숲·안개·떠오르는 빛 점
const BG={c:$('bgfx'),on:false,t:0,last:0,m:[]};BG.g=BG.c.getContext('2d');
function bgfxOn(){const sc=!$('title').hidden||(!$('csel').hidden&&G.state==='title');$('keyBg').style.display=sc&&KEY.ok?'block':'none';$('keyBlur').style.display=sc&&KEY.ok&&document.body.classList.contains('kfit')?'block':'none';const v=sc&&!KEY.ok;BG.c.style.display=v?'block':'none';if(v&&!BG.on){BG.on=true;BG.last=performance.now();requestAnimationFrame(bgfx);}if(!v)BG.on=false;}
function bgfx(now){if(!BG.on)return;const dt=Math.min(.05,(now-BG.last)/1000);BG.last=now;BG.t+=dt;
 const S=3,w=Math.ceil(innerWidth/S),h=Math.ceil(innerHeight/S),c=BG.c,g=BG.g,t=BG.t;if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
 const hz=Math.round(h*.62),H=(x,k)=>{const n=Math.sin(x*12.9898+k*78.233)*43758.5453;return n-Math.floor(n);};
 const sky=['#2a1a3a','#3a2650','#523466','#6e4878','#8e6088','#b07c92','#d29e9e'];
 for(let i=0;i<sky.length;i++){const y0=Math.round(hz*i/sky.length),y1=Math.round(hz*(i+1)/sky.length);g.fillStyle=sky[i];g.fillRect(0,y0,w,y1-y0);
  if(i<sky.length-1){g.fillStyle=sky[i+1];for(let x=(i%2);x<w;x+=2)g.fillRect(x,y1-1,1,1);}}
 for(let i=0;i<70;i++){const x=Math.floor(H(i,1)*w),y=Math.floor(H(i,2)*hz*.75),tw=Math.sin(t*(1+H(i,3)*2)+i)>.3;if(tw){g.fillStyle=H(i,4)>.8?'#ffe6a8':'#e8e0f6';g.fillRect(x,y,1,1);}}
 g.fillStyle='#f6e7d8';const mx=Math.round(w*.9),my=Math.round(hz*.1)+4;for(let dy=-5;dy<=5;dy++){const dx=Math.floor(Math.sqrt(30-dy*dy));g.fillRect(mx-dx,my+dy,dx*2+1,1);}g.fillStyle='#e2cfc6';g.fillRect(mx-2,my-1,2,2);g.fillRect(mx+1,my+2,1,1);
 const ridge=(base,amp,f,sp,col)=>{g.fillStyle=col;for(let x=0;x<w;x++){const X=x+t*sp,y=base-Math.round(amp*(Math.sin(X*f)*.6+Math.sin(X*f*2.3+1)*.3+Math.sin(X*f*5.1)*.1));g.fillRect(x,y,1,h-y);}};
 ridge(hz-18,10,.035,1.2,'#5a3e6a');ridge(hz-8,7,.06,2.5,'#463252');
 const tw=Math.round(w*.12),tx=Math.round(w*.16);g.fillStyle='#2e2238';g.fillRect(tx,hz-46,10,46);for(let i=0;i<4;i++)g.fillRect(tx-1+i*3,hz-49,2,3);g.fillStyle=(Math.sin(t*5)>-.6)?'#ffc85a':'#e8963a';g.fillRect(tx+4,hz-36,2,3);
 const cx=Math.round(w*.6),cb=hz-4;g.fillStyle='#2e2238';g.fillRect(cx,cb-24,40,24);g.fillRect(cx-6,cb-40,10,40);g.fillRect(cx+36,cb-36,10,36);g.fillRect(cx+15,cb-50,12,50);
 for(const[px,py,ww]of[[cx-6,cb-43,10],[cx+36,cb-39,10],[cx+15,cb-54,12]]){g.fillRect(px+1,py,ww-2,3);for(let i=0;i<ww;i+=3)g.fillRect(px+i,py-2,2,2);}
 g.fillStyle='#e8bb55';g.fillRect(cx+21,cb-60,1,8);g.fillStyle='#c4475f';g.fillRect(cx+22,cb-60+Math.round(Math.sin(t*3)),4,2);
 for(const[px,py,k]of[[cx-3,cb-30,1],[cx+19,cb-38,2],[cx+39,cb-26,3],[cx+8,cb-14,4],[cx+28,cb-12,5]]){g.fillStyle=Math.sin(t*2+k*1.7)>-.3?'#ffd98a':'#a8642a';g.fillRect(px,py,2,2);}
 g.fillStyle='#2b4a2a';for(let x=0;x<w;x+=1){const y=hz+2-Math.round(3*Math.abs(Math.sin((x+t*6)*.21))+2*H(Math.floor((x+t*6)/4),9));g.fillRect(x,y,1,h-y);}
 g.fillStyle='#1d3420';g.fillRect(0,hz+6,w,h-hz-6);g.fillStyle='#24402a';for(let i=0;i<40;i++){const x=Math.floor(H(i,5)*w),y=hz+8+Math.floor(H(i,6)*(h-hz-8));g.fillRect(x,y,2,1);}
 g.fillStyle='rgba(230,214,240,.10)';for(let k=0;k<3;k++){const y=hz-6+k*5,o=(t*(4+k*2))%w;g.fillRect(-o,y,w*.6,2);g.fillRect(w*.7-o,y+2,w*.5,2);g.fillRect(w*1.3-o,y,w*.6,2);}
 if(BG.m.length<36&&Math.random()<.5)BG.m.push({x:Math.random()*w,y:h+2,v:6+Math.random()*10,a:Math.random()*6,c:Math.random()<.5?'#ffe6c8':(Math.random()<.5?'#d9cfee':'#ffc0c6')});
 for(const p of BG.m){p.y-=p.v*dt;p.a+=dt;p.x+=Math.sin(p.a)*.15;g.fillStyle=p.c;g.globalAlpha=Math.min(1,Math.max(0,(p.y)/(h*.6)));g.fillRect(Math.round(p.x),Math.round(p.y),1,1);}g.globalAlpha=1;BG.m=BG.m.filter(p=>p.y>-2);
 requestAnimationFrame(bgfx);}
// 스튜디오 한칸 인트로(도트, 약 2.6초, 누르면 넘김): 칸 네 개가 하나씩 → 마지막 칸이 금빛으로 채워짐 → STUDIO HANKAN
(()=>{const el=$('splash'),c=$('splC'),g=c.getContext('2d'),LW_=72,LH_=44;c.width=LW_;c.height=LH_;let t0=performance.now(),done=false;
 const fit=()=>{const k=Math.max(2,Math.floor(Math.min(innerWidth*.8/LW_,innerHeight*.45/LH_)));c.style.width=LW_*k+'px';c.style.height=LH_*k+'px';};fit();addEventListener('resize',fit);
 const box=(x,y,fill,pop)=>{const s=9+(pop?1:0),o=pop?-.5:0,X=Math.round(x+o),Y=Math.round(y+o);g.fillStyle='#d9d4ec';g.fillRect(X+1,Y,s-2,1);g.fillRect(X+1,Y+s-1,s-2,1);g.fillRect(X,Y+1,1,s-2);g.fillRect(X+s-1,Y+1,1,s-2);if(fill){g.fillStyle=fill;g.fillRect(X+1,Y+1,s-2,s-2);}};
 const end=()=>{if(done)return;done=true;el.classList.add('out');setTimeout(()=>{el.hidden=true;},460);};
 el.addEventListener('click',end);
 function step(now){if(done)return;const t=(now-t0)/1000;g.fillStyle='#2b2a40';g.fillRect(0,0,LW_,LH_);const x0=26,y0=4,P=[[0,0],[11,0],[0,11],[11,11]];
  P.forEach(([dx,dy],i)=>{const ts=.15+i*.18;if(t<ts)return;const pop=t-ts<.08,gold=i===3&&t>1.0;box(x0+dx,y0+dy,gold?(t<1.08?'#fff0b0':'#e8bb55'):null,pop);});
  if(t>1.0&&t<1.5){const k=(t-1.0)/.5;g.fillStyle='#fff0b0';for(const[a,b]of[[-2,0],[2,0],[0,-2],[0,2]]){const r=3+k*5;g.fillRect(Math.round(x0+16+a*r/2),Math.round(y0+16+b*r/2),1,1);}}
  const txt='STUDIO HANKAN',n=Math.max(0,Math.min(txt.length,Math.floor((t-1.15)/.04)));g.fillStyle='#b9b4d0';let x=Math.round((LW_-(txt.length*4-1))/2);
  for(let i=0;i<n;i++){const gl=FONT[txt[i]];if(gl)for(let q=0;q<15;q++)if(gl[q]==='1')g.fillRect(x+(q%3),31+((q/3)|0),1,1);x+=4;}
  if(t>2.6){end();return;}requestAnimationFrame(step);}
 requestAnimationFrame(step);})();
function applySel(){resolveCH();applyGear();buildSkl();if(CH.w==='bow')eyeImg();setTimeout(()=>{try{c2Prep();}catch(_){}},400);// 컷씬 영상 미리 받아 두기
PK=Object.assign({},PKB,HAIR[SEL.g],CH.pal||{},(OUTF[CH.id]&&OUTF[CH.id].pal)||{},(CH.hair&&CH.hair[SEL.g])||{},{helm:!!CH.helm});
 setPortrait();renderChars();if(G.state==='csel')campSwap();try{localStorage.setItem('qk.sel.v1',JSON.stringify(SEL));}catch(e){}}
// ===== 스테이지 선택 지도 · 해금 · 클리어(14차) =====
// 해금: 그 스테이지 최종 보스를 잡아야 다음 스테이지가 열림(localStorage qk.stage.v1 = 깬 스테이지 중 가장 높은 번호)
let STCLR=0;try{STCLR=Math.max(0,parseInt(localStorage.getItem('qk.stage.v1')||'0',10)||0);}catch(e){}
// 테스트 모드(15차, 설정): 켜면 모든 스테이지가 열리고 아이템도 100개 모두 나옴. 저장된 진행(qk.stage.v1·qk.items.v1)은 건드리지 않음(별도 qk.test.v1)
let TEST=false;try{TEST=localStorage.getItem('qk.test.v1')==='1';}catch(e){}
// 30차: 테스트 모드 무적(설정 '무적' 버튼, 테스트 모드일 때만 보이고 작동, qk.god.v1)
let GODF=false;try{GODF=localStorage.getItem('qk.god.v1')==='1';}catch(e){}
const GOD=()=>TEST&&GODF;
const stOpen=id=>TEST||id===1||STCLR>=id-1;
function aimUI(){$('aimABtn').textContent='공격: '+(AIM.a==='man'?'직접':'자동');$('aimSBtn').textContent='스킬: '+(AIM.s==='man'?'직접':'자동');}
for(const[id,k]of[['aimABtn','a'],['aimSBtn','s']])$(id).addEventListener('click',()=>{AIM[k]=AIM[k]==='man'?'auto':'man';try{localStorage.setItem('qk.aim.v1',JSON.stringify(AIM));}catch(e){}aimUI();sfx('uiToggle');$('setMsg').textContent=AIM[k]==='man'?'버튼을 누른 채 끌면 그 방향으로(안 끌면 이동 방향)':'움직여도 가까운 몬스터를 자동으로 노림';});
aimUI();
function testUI(){const b=$('testBtn');b.textContent='테스트: '+(TEST?'켬':'끔');{const sb=$('storyBtn');if(sb)sb.hidden=!TEST;const wb=$('wipeBtn');if(wb){wb.hidden=!TEST;wb.dataset.k='';wb.textContent='진행도 초기화';}}b.setAttribute('aria-pressed',TEST?'true':'false');b.classList.toggle('gold',TEST);b.classList.toggle('sub',!TEST);
 const g=$('godBtn');g.hidden=!TEST;g.textContent='무적: '+(GODF?'켬':'끔');g.setAttribute('aria-pressed',GODF?'true':'false');g.classList.toggle('gold',GODF);g.classList.toggle('sub',!GODF);}
$('godBtn').addEventListener('click',()=>{GODF=!GODF;try{localStorage.setItem('qk.god.v1',GODF?'1':'0');}catch(e){}testUI();sfx('uiToggle');$('setMsg').textContent=GODF?'피해를 받지 않음':'';});
$('testBtn').addEventListener('click',()=>{TEST=!TEST;try{localStorage.setItem('qk.test.v1',TEST?'1':'0');}catch(e){}testUI();sfx('uiToggle');$('setMsg').textContent=TEST?'모든 스테이지 열림 · 아이템 전부 등장':'저장된 진행으로 되돌림';if(!$('smap').hidden)mapInfo();});testUI();
function stClear(id){if(id>STCLR){STCLR=id;try{localStorage.setItem('qk.stage.v1',String(id));}catch(e){}achCheck();return true;}return false;}
// ===== 34차: 세계 지도 — 아르덴 전체(5막 24스테이지). 열면 전체를 보여 준 뒤 지금 스테이지로 확대, 안 열린 곳은 어둠·안개 =====
const WMW=240,WMH=360,MAPN=[{id:1,x:70,y:318},{id:2,x:168,y:302},{id:3,x:116,y:280},{id:4,x:56,y:254},{id:5,x:182,y:244},{id:6,x:120,y:224},{id:7,x:50,y:206},{id:8,x:188,y:196},
 {id:9,x:118,y:176},{id:10,x:46,y:160},{id:11,x:178,y:152},{id:12,x:106,y:136},{id:13,x:194,y:122},{id:14,x:52,y:112},{id:15,x:142,y:102},{id:16,x:70,y:84},{id:17,x:190,y:80},{id:18,x:118,y:68},
 {id:19,x:44,y:56},{id:20,x:176,y:52},{id:21,x:92,y:42},{id:22,x:198,y:30},{id:23,x:140,y:26},{id:24,x:96,y:14}],
 MCAMP={x:118,y:344},MACT=[[1,3,'#7a9a5a'],[4,8,'#8a8478'],[9,13,'#3e6a70'],[14,18,'#5a2a4a'],[19,24,'#1a1430']],
 MAP={sel:1,t:0,k:3,cx:WMW/2,cy:WMH/2,z:.4,tx:WMW/2,ty:WMH/2,tz:.4,ph:0,pt:0,full:false};
const mOpen=id=>id<=STG.length&&stOpen(id);
let WMC=null;
function openMap(){G.state='map';touchAtk=mouseAtk=false;joy=null;roles.clear();sfx('uiMap');MAP.sel=Math.max(1,Math.min(STG.length,STCLR+1));mapInfo();$('smap').hidden=false;mapFit();
 const z0=mZFull();MAP.cx=WMW/2;MAP.cy=WMH/2;MAP.z=z0;MAP.ph=0;MAP.pt=0;MAP.full=false;mapAim();MAP.tx=WMW/2;MAP.ty=WMH/2;MAP.tz=z0;}
function closeMap(){$('smap').hidden=true;G.state='play';G.exit=false;P.y=Math.max(P.y,G.map.door.y+2.2);P.vx=P.vy=0;}
const mZFull=()=>Math.min(120/WMW,150/WMH);
// 확대 목표: 고른 스테이지가 가운데 조금 아래, 화면 밖으로 나가지 않게
function mapAim(){const n=MAPN[MAP.sel-1];if(MAP.full){MAP.tx=WMW/2;MAP.ty=WMH/2;MAP.tz=mZFull();return;}const z=1,hw=60/z,hh=75/z;MAP.tz=z;MAP.tx=clamp(n.x,hw,WMW-hw);MAP.ty=clamp(n.y-12,hh,WMH-hh);}
function mapInfo(){const st=STG[MAP.sel-1],open=mOpen(MAP.sel);bgmWarm(st&&open?st.bgm:null);
 $('mName').textContent=`STAGE ${MAP.sel} · ${open?st.ko:'???'}`;$('mSub').textContent=open?`${st.en} · BOSS ${st.boss}`+(STCLR>=st.id?' · CLEAR':''):'LOCKED';
 const b=$('mGo');b.setAttribute('aria-disabled',open?'false':'true');b.textContent=open?'출발':'잠김';$('mBoss').hidden=!(TEST&&open);}
function mapFit(){const c=$('mapC');c.width=120;c.height=150;const k=Math.max(1,Math.min(4,Math.floor(Math.min(innerWidth-40,innerWidth>innerHeight&&innerHeight<=600?innerWidth*.55:400)/120),Math.floor((innerWidth>innerHeight&&innerHeight<=600?innerHeight-30:innerHeight-300)/150)));MAP.k=k;c.style.width=120*k+'px';c.style.height=150*k+'px';}
$('mapC').addEventListener('click',e=>{if(MAP.ph<2){MAP.ph=2;MAP.pt=0;}const r=e.currentTarget.getBoundingClientRect(),vx=(e.clientX-r.left)/r.width*120,vy=(e.clientY-r.top)/r.height*150,x=MAP.cx+(vx-60)/MAP.z,y=MAP.cy+(vy-75)/MAP.z;
 let best=null,bd=14/MAP.z;for(const n of MAPN){const d=Math.hypot(n.x-x,n.y-y);if(d<bd){bd=d;best=n;}}
 if(best){MAP.full=false;if(best.id!==MAP.sel){MAP.sel=best.id;sfx(mOpen(best.id)?'uiPeg':'uiLock');mapInfo();}mapAim();}
 else{MAP.full=!MAP.full;sfx('uiTap');mapAim();}});
$('mBack').addEventListener('click',()=>{au();sfx('uiBack');closeMap();});
function mapGo(boss){au();const st=STG[MAP.sel-1];if(!st||!mOpen(st.id)||(boss&&!TEST)){sfx('uiLock');return;}$('smap').hidden=true;sfx('gate');G.room=(st.id-1)*5+(boss?5:1);G.fade=1;newRoom();G.state='play';}
$('mGo').addEventListener('click',()=>mapGo(false));
$('mBoss').addEventListener('click',()=>mapGo(true));
// 세계 그림(매 프레임, 240×360 도트) → 카메라로 잘라 120×150에 그림
function mapDraw(dt){MAP.t+=dt;const t=MAP.t;MAP.pt+=dt;
 if(MAP.ph===0&&MAP.pt>=.7){MAP.ph=1;MAP.pt=0;mapAim();MAP.sx=MAP.cx;MAP.sy=MAP.cy;MAP.sz=MAP.z;sfx('uiOpen');}
 if(MAP.ph===1){const k=Math.min(1,MAP.pt/1.05),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;MAP.z=MAP.sz*Math.pow(MAP.tz/MAP.sz,e);MAP.cx=lerp(MAP.sx,MAP.tx,e);MAP.cy=lerp(MAP.sy,MAP.ty,e);if(k>=1){MAP.ph=2;MAP.pt=0;}}
 else if(MAP.ph===2){const f=1-Math.exp(-dt*7);MAP.z=MAP.z*Math.pow(MAP.tz/MAP.z,f);MAP.cx=lerp(MAP.cx,MAP.tx,f);MAP.cy=lerp(MAP.cy,MAP.ty,f);}
 if(!WMC){WMC=document.createElement('canvas');WMC.width=WMW;WMC.height=WMH;}
 const g=WMC.getContext('2d');wmPaint(g,t);
 const c=$('mapC'),o=c.getContext('2d');o.imageSmoothingEnabled=false;o.fillStyle='#120c1a';o.fillRect(0,0,120,150);
 const z=MAP.z,sw=120/z,sh=150/z;o.drawImage(WMC,MAP.cx-sw/2,MAP.cy-sh/2,sw,sh,0,0,120,150);
 // 표식(확대 배율과 상관없이 같은 크기)
 const S=(x,y)=>[Math.round(60+(x-MAP.cx)*z),Math.round(75+(y-MAP.cy)*z)],mini=z<.75;
 for(const n of MAPN){const open=mOpen(n.id),sel=MAP.sel===n.id,clr=STCLR>=n.id&&n.id<=STG.length,[x,y]=S(n.x,n.y);if(x<-10||x>130||y<-10||y>160)continue;
  if(mini){o.fillStyle=open?(sel?'#ffe08a':'#e0475f'):'#3a3050';o.fillRect(x-1,y-1,3,3);if(sel){o.strokeStyle=`rgba(255,224,138,${.5+.5*Math.sin(t*6)})`;o.strokeRect(x-2.5,y-2.5,6,6);}continue;}
  const r=sel?7:5;o.fillStyle='#2a1a24';o.beginPath();o.arc(x,y,r+1,0,TAU);o.fill();o.fillStyle=open?(sel?'#e8bb55':'#b03a52'):'#3a3050';o.beginPath();o.arc(x,y,r,0,TAU);o.fill();
  o.fillStyle=open?'#fbf0dc':'#6a5e80';o.font=(sel?'700 11px':'700 9px')+' Galmuri11';o.textAlign='center';o.textBaseline='middle';o.fillText(open?String(n.id):'?',x,y+1);
  if(clr){o.fillStyle='#ffe08a';o.fillRect(x-r-3,y-r-2,3,3);o.fillRect(x-r-2,y-r-3,1,5);o.fillRect(x-r-4,y-r-1,5,1);}
  if(sel){const by=Math.round(y-r-9+Math.sin(t*5)*1.5);o.fillStyle='#2a1a24';o.fillRect(x-1,by-1,2,9);o.fillStyle='#e8bb55';o.fillRect(x-1,by,1,8);o.fillStyle=open?'#e0475f':'#6a5e80';o.fillRect(x,by,6,4);o.fillStyle=open?'#ff7a8a':'#8a7ea0';o.fillRect(x,by,6,1);
   o.strokeStyle=`rgba(255,224,138,${.5+.5*Math.sin(t*6)})`;o.lineWidth=1;o.beginPath();o.arc(x,y,r+3,0,TAU);o.stroke();}}
 // 캠프 표식
 {const[x,y]=S(MCAMP.x,MCAMP.y);if(!mini){o.fillStyle=Math.sin(t*12)>0?'#ffc85a':'#e8963a';o.fillRect(x-1,y-3,3,3);o.fillStyle='#fff0b0';o.fillRect(x,y-2,1,1);}}
 // 액자 테두리
 o.fillStyle='#a8774e';o.fillRect(0,0,120,2);o.fillRect(0,148,120,2);o.fillRect(0,0,2,150);o.fillRect(118,0,2,150);o.fillStyle='#d9c49a';o.fillRect(2,2,116,1);o.fillRect(2,2,1,146);}
function wmPaint(g,t){const H=(i,k)=>{const n=Math.sin(i*12.9898+k*78.233)*43758.5453;return n-Math.floor(n);},W_=WMW,H_=WMH;
 // 막마다 땅 색(아래 → 위: 감옥과 숲 → 성 상층 → 지하 고대 도시 → 심연 → 하늘 끝 공허)
 const band=[[268,H_,'#c9b48a','#b8a478'],[188,268,'#a49a8a','#8e8676'],[118,188,'#4c7a7e','#3a6266'],[48,118,'#6a3456','#52263e'],[0,48,'#221a3a','#160f28']];
 for(const[y0,y1,a,b]of band){for(let y=y0;y<y1;y++){g.fillStyle=(y&3)?a:b;g.fillRect(0,y,W_,1);}}
 for(let i=0;i<4;i++){const yb=[268,188,118,48][i];for(let x=0;x<W_;x+=2){const h=Math.round(Math.sin(x*.21+i*3)*3+Math.sin(x*.07+i)*4);g.fillStyle=band[i+1][3];g.fillRect(x,yb+h-2,2,4);}}
 for(let i=0;i<520;i++){const x=Math.floor(H(i,2)*W_),y=Math.floor(H(i,3)*H_);g.fillStyle=y>268?(H(i,1)<.5?'#ddc9a0':'#a89468'):y>188?'#b8ae9e':y>118?'#5e9296':y>48?'#7e4468':'#3a2e5a';g.fillRect(x,y,1,1);}
 // 1막: 강·숲·산
 g.fillStyle='#9ec4d0';for(let y=270;y<H_;y++){const x=Math.round(150+Math.sin(y*.08)*8+(y-270)*.2);g.fillRect(x,y,3,1);}
 for(let i=0;i<60;i++){const x=Math.floor(130+H(i,4)*90),y=Math.floor(280+H(i,5)*44);g.fillStyle='#4a7a3a';g.fillRect(x,y,3,2);g.fillStyle='#6a9a4a';g.fillRect(x+1,y-1,1,1);}
 for(const[x,y,w]of[[8,330,22],[200,340,26],[14,290,16]]){g.fillStyle='#b4a088';for(let i=0;i<w/2;i++)g.fillRect(x+i,y-i*.8|0,w-i*2,1);g.fillStyle='#f2e7d6';g.fillRect(x+w/2-1,y-(w/2)*.8|0,2,1);}
 // 2막: 성 바깥벽 줄
 g.fillStyle='#6e6656';for(let x=0;x<W_;x+=6){g.fillRect(x,266,4,3);}g.fillStyle='#7e7666';g.fillRect(0,269,W_,2);
 // 3막: 지하 도시 — 동굴 기둥·수정
 for(let i=0;i<14;i++){const x=Math.floor(H(i,8)*W_),y=Math.floor(124+H(i,9)*56);g.fillStyle='#2e5054';g.fillRect(x,y-8,3,8);g.fillStyle=Math.sin(t*2+i)>0?'#8fe3ff':'#4fb3d9';g.fillRect(x+4,y-3,2,3);}
 // 4막: 심연 — 갈라진 붉은 금·떠도는 불씨
 for(let i=0;i<10;i++){let x=H(i,11)*W_,y=56+H(i,12)*56;g.fillStyle='#c84a6a';for(let k=0;k<8;k++){g.fillRect(Math.round(x),Math.round(y),1,1);x+=H(i,k)*4-1.5;y+=1;}}
 for(let i=0;i<12;i++){const k=(t*.15+H(i,13))%1,x=H(i,14)*W_,y=112-k*60;g.fillStyle=`rgba(255,120,90,${.7*Math.sin(k*Math.PI)})`;g.fillRect(Math.round(x),Math.round(y),1,1);}
 // 5막: 별
 for(let i=0;i<40;i++){const x=Math.floor(H(i,15)*W_),y=Math.floor(H(i,16)*46);g.fillStyle=Math.sin(t*2+i*1.7)>.3?'#e6ecf7':'#7480a8';g.fillRect(x,y,1,1);}
 // 길(점선): 캠프 → 1 → 2 → … → 24
 const pts=[[MCAMP.x,MCAMP.y-4]].concat(MAPN.map(n=>[n.x,n.y]));
 for(let s=0;s<pts.length-1;s++){const[a,b]=[pts[s],pts[s+1]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),op=s===0||mOpen(s+1);for(let d=0;d<L;d+=3){if(Math.floor(d/3)%2)continue;const k=d/L,x=lerp(a[0],b[0],k)+Math.sin(k*6+s)*3,y=lerp(a[1],b[1],k);g.fillStyle=op?'#9a2a3c':'#5a4e66';g.fillRect(Math.round(x),Math.round(y),2,1);}}
 // 랜드마크(잠긴 곳은 실루엣)
 for(const n of MAPN)wmMark(g,n,t,mOpen(n.id));
 // 캠프
 {const cx=MCAMP.x,cy=MCAMP.y;g.fillStyle='#7a5636';g.fillRect(cx-4,cy,8,2);g.fillStyle='#b03a52';g.fillRect(cx-12,cy-4,6,5);g.fillRect(cx+7,cy-4,6,5);}
 // 안 열린 곳: 첫 잠긴 스테이지부터 위로 어둠(디더 경계) + 떠도는 안개
 const opn=MAPN.filter(n=>mOpen(n.id)),fl=MAPN.find(n=>!mOpen(n.id));
 for(const n of MAPN)if(!mOpen(n.id)&&n.y>Math.min(...opn.map(q=>q.y))-34){for(let y=n.y-36;y<n.y+12;y++)for(let x=n.x-24;x<n.x+24;x++){const d=Math.hypot((x-n.x)/24,(y-n.y+12)/24);if(d>1||((x*3+y)%4)/4<(d-.7)*3)continue;g.fillStyle='rgba(8,4,14,.72)';g.fillRect(x,y,1,1);}}
 if(fl){const yl=Math.min(...opn.map(q=>q.y))-34;
  for(let y=0;y<yl;y++){const d=yl-y;for(let x=0;x<W_;x++){const a=d>14?.78:d/14*.78;if(d<=14&&((x+y*3)%4)/4>a*1.25)continue;g.fillStyle=`rgba(8,4,14,${a})`;g.fillRect(x,y,1,1);}}
  for(let i=0;i<26;i++){const x=((H(i,20)*W_+t*(4+H(i,21)*6))%(W_+30))-15,y=yl-6-H(i,22)*(yl-6);g.fillStyle=`rgba(90,80,110,${.18+.1*Math.sin(t+i)})`;g.fillRect(Math.round(x),Math.round(y),10+Math.round(H(i,23)*8),3);}}}
function wmMark(g,n,t,op){const x=n.x,y=n.y,D='#1c1428',C=(c)=>op?c:D;
 if(n.id===1){g.fillStyle=C('#5e5470');g.fillRect(x-5,y-22,10,18);g.fillStyle=C('#7e7490');g.fillRect(x-5,y-22,4,18);g.fillStyle=C('#4a4462');for(let i=0;i<4;i++)g.fillRect(x-6+i*3,y-25,2,3);if(op){g.fillStyle=Math.sin(t*5)>-.5?'#ffc85a':'#e8963a';g.fillRect(x-1,y-16,2,3);}}
 else if(n.id===2){for(let i=0;i<9;i++){const xx=x-12+i*3,yy=y-6-(i%3)*3;g.fillStyle=C('#3d6a34');g.fillRect(xx,yy,4,5);g.fillStyle=C('#5cc46a');g.fillRect(xx+1,yy,2,1);}if(op){g.fillStyle='#e0475f';g.fillRect(x-4,y-9,1,1);g.fillRect(x+5,y-8,1,1);}}
 else if(n.id===3){g.fillStyle=C('#3a4060');g.fillRect(x-14,y-8,28,10);g.fillStyle=C('#4e5476');g.fillRect(x-10,y-18,20,12);for(const[ox,hh]of[[-14,22],[10,24],[-3,30]]){g.fillStyle=C('#343a58');g.fillRect(x+ox,y-hh,5,hh-6);g.fillStyle=C('#24326e');for(let i=0;i<4;i++)g.fillRect(x+ox+2-i*.5|0,y-hh-4+i,1+i,1);}
  if(op){g.fillStyle=Math.sin(t*4)>-.6?'#c8a8ff':'#8a64e0';for(const ox of[-6,-1,4])g.fillRect(x+ox,y-13,2,3);g.fillStyle='#34489a';g.fillRect(x,y-34+Math.round(Math.sin(t*3)),4,2);g.fillStyle='#e8bb55';g.fillRect(x-1,y-34,1,4);}}
 else if(n.id===4){for(const[ox,hh,br]of[[-12,16,0],[-5,10,1],[2,18,0],[9,8,1]]){g.fillStyle=C('#8a9298');g.fillRect(x+ox,y-hh-4,4,hh);g.fillStyle=C('#b0b8bc');g.fillRect(x+ox,y-hh-4,1,hh);if(!br){g.fillStyle=C('#6e767c');g.fillRect(x+ox-1,y-hh-6,6,2);}}
  if(op){g.fillStyle='#8a2434';g.fillRect(x-4,y-14+Math.round(Math.sin(t*2)),3,5);g.fillStyle='#b06a3a';g.fillRect(x+12,y-6,3,2);}}
 else if(n.id===5){g.fillStyle=C('#4a4044');g.fillRect(x-10,y-14,20,10);g.fillStyle=C('#3a3036');g.fillRect(x+4,y-26,5,12);g.fillStyle=C('#5e5450');g.fillRect(x-10,y-15,20,2);
  if(op){g.fillStyle=Math.sin(t*7)>0?'#ff8a3a':'#ffc85a';g.fillRect(x-4,y-10,6,4);for(let i=0;i<3;i++){const k=(t*.6+i/3)%1;g.fillStyle=`rgba(150,140,140,${.6*(1-k)})`;g.fillRect(x+5+Math.round(Math.sin(t+i)*2),y-28-Math.round(k*12),3,2);}}}
 else{const a=n.id<=8?0:n.id<=13?1:n.id<=18?2:3;g.fillStyle=C(['#6e6656','#2e5054','#4a1e38','#2a2248'][a]);
  if(a===0){g.fillRect(x-4,y-18,8,14);g.fillRect(x-6,y-20,12,2);}else if(a===1){g.fillRect(x-7,y-10,14,6);g.fillRect(x-3,y-16,6,6);}else if(a===2){for(let i=0;i<5;i++)g.fillRect(x-6+i*3,y-6-(i%2?8:4),2,i%2?8:4);}else{g.fillRect(x-1,y-20,2,16);g.fillRect(x-7,y-16,14,2);}
  if(op&&a===1){g.fillStyle='#8fe3ff';g.fillRect(x-1,y-14,2,3);}}}
// 스테이지 클리어 → 캠프로
function openClear(){G.state='clear';touchAtk=mouseAtk=false;joy=null;roles.clear();sfx('uiUpg');const id=G.stDone||stageOf(G.room).id,nx=STG[id];
 const c=stageEnd();$('clStat').textContent=`STAGE ${id} · 처치 ${G.kills} · 번 금화 ${G.goldE||0} · 반출 +${c} G`;$('clNew').textContent=G.stNew&&nx?`STAGE ${nx.id} OPEN`:'';$('clear').hidden=false;if(BGM.raw.clear)playBgm('clear',.6);}
$('clBtn').addEventListener('click',()=>{au();sfx('uiGo');$('clear').hidden=true;G.stNew=false;newRun();G.state='play';G.fade=1;});
// ===== 보스 등장(14차): 보스는 처음부터 서 있음 → 반투명 경고 띠 3번 깜빡 → 보스 일러스트·이름이 미끄러지듯 지나감 → 전투
// 일러스트 rl_img/boss_stone.webp · boss_thorn.webp(바깥 투명)가 있으면 그걸, 없으면 게임 속 보스를 크게 그린 임시 도트 그림
const BIMG={};for(const k of['stone','thorn','king','belian']){const im=new Image();im.onload=()=>{BIMG[k]=im.src;};im.src='rl_img/boss_'+k+'.webp';}
function bossArt(c,bk){c.width=150;c.height=160;const e={type:'boss',bk:bk||'stone',x:0,y:0,z:0,vx:0,vy:0,face:PI_/2,st:'intro',t:0,enr:false,land:0,seed:0,r:.78};
 const w=SC.width,h=SC.height;sctx.setTransform(1,0,0,1,0,0);sctx.clearRect(0,0,w,h);sctx.setTransform(.8,0,0,.8,SAX,SAY+18);
 const prev=ctx;ctx=sctx;SPR=true;try{drawBoss(e);}catch(_){}finally{SPR=false;ctx=prev;CO=null;}
 sctx.setTransform(1,0,0,1,0,0);outline1(sctx,w,h,'#2a1a24');const g=c.getContext('2d');g.clearRect(0,0,150,160);g.drawImage(SC,0,0);}
// 28차: 바스트 컷 — 그림 속 [가로 중심, 세로 중심, 보이는 높이 비율](머리 꼭대기~가슴)
const BBUST={stone:[.55,.33,.44],thorn:[.5,.21,.36],king:[.46,.25,.4],belian:[.48,.25,.4]},BCOL={stone:'255,150,70',thorn:'230,80,100',king:'176,140,255',belian:'240,90,200'};
const BXN={belian:{boss:'KING BELIAN',ko2:'심연의 왕 벨리안'}}; // 스테이지와 따로 쓰는 보스 이름
const BAU={};function bossArtURL(k){if(!BAU[k]){const c=document.createElement('canvas');bossArt(c,k);BAU[k]=c.toDataURL();}return BAU[k];}
function bossBustFit(el,k){const B=BBUST[k]||[.5,.3,.42],cut=$('bCut'),bw=cut.offsetWidth,bh=cut.offsetHeight,nw=el.naturalWidth||el.width||688,nh=el.naturalHeight||el.height||880,h=bh*1.06/B[2],w=h*nw/nh;
 el.style.width=w+'px';el.style.height=h+'px';el.style.left=(bw*.56-B[0]*w)+'px';el.style.top=(bh*.5-B[1]*h)+'px';}
function bossIntroShow(){const k=(G.boss&&G.boss.bk)||BKS[stageOf(G.room).id-1]||'thorn',st=BXN[k]||stageOf(G.room),el=$('bossIn'),im=$('bossImg'),c=$('bossC');$('bNm').textContent=st.boss;$('bKo').textContent=st.ko2||'';
 $('bCut').style.setProperty('--bc',BCOL[k]||'255,170,90');el.hidden=false;
 if(BIMG[k]){im.onload=()=>bossBustFit(im,k);im.src=BIMG[k];im.hidden=false;c.hidden=true;if(im.complete&&im.naturalWidth)bossBustFit(im,k);}else{im.hidden=true;c.hidden=false;bossArt(c,k);bossBustFit(c,k);}
 el.classList.remove('on');void el.offsetWidth;el.classList.add('on');}
function bossIntroTick(dt){const b=G.bi,e=G.boss;b.t+=dt;if(!b.on&&b.t>=.35){b.on=1;bossIntroShow();}
 if(b.on===1&&b.t>=.35+1.3){b.on=2;G.shake=Math.max(G.shake,6);if(e){dustRing(e.x,e.y,14,2.2);FX.push({k:'ring',x:e.x,y:e.y,R:2.6,t:0,dur:.4,c:'255,200,150'});}sfx('land');}
 updFX(dt);updDead(dt);for(const t of G.map.torches)t.f+=dt;P.vx=P.vy=0;P.st='idle';P.pose=knightPose(P);updScarf(dt);if(e)updEnemy(e,dt);
 if(b.t>=.35+3.1){G.bi=null;$('bossIn').hidden=true;if(e&&!e.dead){e.st='chase';e.t=0;e.cd=.5;}storyBossIn();}}
// 설정: 버튼 위치 편집
let prevState='title',hiddenOv=[];
$('gear').addEventListener('click',e=>{au();e.currentTarget.blur();if(G.state==='settings'||G.state==='edit'||G.state==='prev'||G.state==='talk'||G.state==='cut32')return;prevState=G.state;G.state='settings';sfx('uiOpen');touchAtk=mouseAtk=false;joy=null;roles.clear();$('setMsg').textContent='';
 const tt=$('toTitle');tt.hidden=prevState==='title';tt.dataset.k='';tt.textContent=TUT.on?'건너뛰기':'타이틀로';$('closeSet').textContent=prevState==='title'?'닫기':'계속하기';
 const si=$('setItems');si.innerHTML='';if(prevState!=='title'&&S&&S.items)for(const id of S.items){const it=ITEMI[id],r=document.createElement('div');r.className='row';r.appendChild(icEl(it));const t=document.createElement('div');t.innerHTML=`<b>${it.n}</b><br><span>${it.d}</span>`;r.appendChild(t);si.appendChild(r);}
 $('settings').hidden=false;});
// 게임 중 → 타이틀(한 번 더 눌러 확인). 런은 버리고 캠프부터 다시
function goTitle(){try{if(TUT.on)tutRestore(false);TK.on=false;$('talk').hidden=true;bubClear();SQ.length=0;FAI.on=false;$('chap').hidden=true;}catch(e){}if(G.map&&!G.map.camp)stageEnd();for(const id of['choose','dead','settings','csel','skP','smap','clear','bossIn','swap','codex','itT','shop','forge'])$(id).hidden=true;GPV=null;PRV.on=false;G.bi=null;$('editBar').hidden=true;touchAtk=mouseAtk=false;joy=null;roles.clear();
 newRun();G.state='title';G.fade=1;$('title').hidden=false;playBgm('title');renderChars();bgfxOn();}
$('toTitle').addEventListener('click',e=>{const b=e.currentTarget;if(b.dataset.k!=='1'){b.dataset.k='1';b.textContent=TUT.on?'한 번 더 누르면 건너뜀':'한 번 더 누르면 타이틀로';sfx('uiTap');return;}sfx('uiBack');
 if(TUT.on){$('settings').hidden=true;TK.on=false;$('talk').hidden=true;SQ.length=0;tutRestore(true);newRun();G.state='play';G.fade=1;return;}goTitle();});
// 33차: 진행도 초기화(테스트 모드, 두 번 눌러 확인) — 스테이지·스토리·아이템·금화·장비·숙련도·해금·클래스를 지우고 처음부터(설정·버튼 위치·소리·테스트 모드는 그대로)
$('wipeBtn').addEventListener('click',e=>{const b=e.currentTarget;if(b.dataset.k!=='1'){b.dataset.k='1';b.textContent='한 번 더 누르면 초기화';sfx('uiTap');return;}
 sfx('uiBack');ACH={};achDirty=0;try{for(const k of['qk.stage.v1','qk.story.v1','qk.items.v1','qk.gold.v1','qk.gear.v1','qk.mast.v1','qk.unl.v1','qk.sel.v1','qk.cls.v1','qk.ach.v1','qk.unl.v2'])localStorage.removeItem(k);}catch(_){}
 $('setMsg').textContent='진행도를 지웠어요';setTimeout(()=>location.reload(),350);});
$('storyBtn').addEventListener('click',()=>{sfx('uiTap');$('settings').hidden=true;goTitle();STORY={tut:0,camp:0,b:{},s:{},cc:0};storySave();proStart();});
$('deadTitle').addEventListener('click',()=>{au();sfx('uiBack');goTitle();});
$('shClose').addEventListener('click',()=>{au();closeShop();});
$('fgClose').addEventListener('click',()=>{au();closeForge();});
for(const b of document.querySelectorAll('#forge .fgtabs button'))b.addEventListener('click',()=>{au();if(FG.tab===b.dataset.k)return;FG.tab=b.dataset.k;FG.sel=(FG.tab==='w'?GEARS.w[CH.w]:GEARS.g[CH.w])||1;sfx('uiTap');forgeRender();});
$('cxClose').addEventListener('click',()=>{au();closeCodex();});
$('closeSet').addEventListener('click',()=>{$('settings').hidden=true;G.state=prevState;sfx('uiClose');});
$('btnEditBtn').addEventListener('click',()=>{sfx('uiTap');$('settings').hidden=true;hiddenOv=['title','csel','choose','dead','smap','clear'].filter(id=>!$(id).hidden);hiddenOv.forEach(id=>$(id).hidden=true);G.state='edit';$('editBar').hidden=false;});
$('btnResetBtn').addEventListener('click',()=>{sfx('uiTap');resetBtns();$('setMsg').textContent='버튼을 기본 위치로 되돌렸어요';});
$('editReset').addEventListener('click',()=>{sfx('uiTap');resetBtns();});
$('editDone').addEventListener('click',()=>{sfx('uiTap');saveBtns();drag=null;$('editBar').hidden=true;hiddenOv.forEach(id=>$(id).hidden=false);G.state=prevState;});
applySel();

// ================= 루프 =================
let last=performance.now(),hudShown=null;
function frame(now){
 requestAnimationFrame(frame);
 try{frame1(now);}catch(e){if(!frame.err){frame.err=1;console.error(e);}}
}
function frame1(now){{const[a_,b_,c_,d_]=vvSize();if(Math.abs(a_-W)>1||Math.abs(b_-H)>1||Math.abs(c_-VVO.l)>1||Math.abs(d_-VVO.t)>1||scrollY||scrollX)resize();}
 let dt=Math.min(.033,(now-last)/1000);last=now;
 const hv=!(G.photo>.5)&&G.state!=='title'&&G.state!=='prev'&&!(G.state==='edit'&&prevState==='title')&&!(G.state==='settings'&&prevState==='title');if(hudShown!==hv){hudShown=hv;$('hudP').hidden=!hv;}
 bgfxOn();titleFx(dt);q32Frame(dt);proFrame(dt);
 if(G.banner&&G.state==='play')G.banner.t+=dt;
 if(G.map&&(G.state==='play'||G.state==='dead'||G.state==='prev')){
  G.shake=Math.max(0,G.shake-dt*40);G.red=Math.max(0,G.red-dt*1.6);G.flash=Math.max(0,G.flash-dt*2.4);
  if(G.tsT>0){G.tsT-=dt;if(G.tsT<=0)G.ts=1;}
  if(G.state==='prev')prvTick(dt);
  if(G.hs>0&&!hsOk())G.hs=0; // 26차: 묵직한 키트(대검·해머)만 타격 멈춤
  if(G.hs>0)G.hs-=dt;else update(dt*G.ts);
  if(G.state!=='prev'){const bu_=G.bu&&G.bu.ph!=='act'&&G.bu.ph!=='stop',bo=(G.bi&&G.boss)||(bu_&&G.bu.e)||(G.frz&&G.boss),[sx,sy]=bo?iso(bo.x,bo.y,30):iso(P.x,P.y,P.z*.4),[fx,fy]=bo?[0,0]:scrDir(P.face),k=1-Math.exp(-(bu_?6:bo?4:7)*dt);const[cx,cy]=camClamp(sx+fx*18,sy-20+fy*10-(G.photo||0)*170);G.camX=lerp(G.camX,cx,k);G.camY=lerp(G.camY,cy,k);}
  else{const[sx,sy]=iso(P.x,P.y,P.z*.5),k=1-Math.exp(-6*dt);G.camX=lerp(G.camX,sx,k);G.camY=lerp(G.camY,sy-24,k);} // 26차: 기술 미리보기도 캐릭터를 따라감
 }
 if(!$('smap').hidden)mapDraw(dt);
 G.fade=Math.max(0,G.fade-dt*2.8);
 render();
 if(G.state==='prev')prvCopy();
}
addEventListener('resize',resize);resize();
// 회전 직후 iOS는 크기를 늦게 알려 줌 → 몇 번 다시 맞추고, 매 프레임 창 크기가 바뀌었으면 다시 맞춤(frame1)
const reFit=()=>{for(const d of[60,250,600,1200])setTimeout(()=>{resize();fitOpen();try{keySrc&&keySrc();}catch(e){}},d);};addEventListener('orientationchange',reFit);
// 전체 화면: 첫 터치 때 브라우저가 허락하면(안드로이드 크롬 등) 전체 화면으로. 아이폰 사파리·앱 안 보기 창은 막혀 있어 그대로
{let fsT=0;const fsGo=()=>{if(fsT)return;fsT=1;try{const d=document,el=d.documentElement;if(d.fullscreenEnabled&&!d.fullscreenElement&&el.requestFullscreen)el.requestFullscreen({navigationUI:'hide'}).catch(()=>{});}catch(e){}};addEventListener('pointerup',fsGo,{once:true});}if(window.visualViewport)visualViewport.addEventListener('resize',reFit);
// 타이틀 배경용 방
newRun();G.state='title';
bgmPrefetch();playBgm('title');acInit();
for(const ev of['pointerdown','touchend','click'])document.addEventListener(ev,()=>au(),{capture:true,passive:true});
requestAnimationFrame(frame);
// ===== 32차: 대화창 · 말풍선 · 요정 루미 · 스토리 · 튜토리얼(고대 기사) · 상점 =====
// 저장 qk.story.v1 = {tut:1(튜토리얼 끝), camp:1(캠프 첫 대화), b:{b1:1…}(보스 첫 대화)}. 화면 위 설명 문구 대신 모두 대사로.
var STORY={tut:0,camp:0,b:{},s:{},cc:0};try{const v=localStorage.getItem('qk.story.v1');if(v==='1')STORY.tut=STORY.camp=1;else if(v){const o=JSON.parse(v);if(o&&typeof o==='object')STORY=Object.assign(STORY,o,{b:Object.assign({},o.b||{}),s:Object.assign({},o.s||{})});}}catch(e){}
function storySave(){try{localStorage.setItem('qk.story.v1',JSON.stringify(STORY));}catch(e){}}
// --- 도트 초상화(일러스트 파일이 오기 전 임시): 32×32를 손으로 찍은 모양 ---
const NPCF={anc:'rl_img/portrait_ancient_m.webp',mer:'rl_img/npc_merchant.webp',fairy:'rl_img/npc_fairy.webp',merP:'rl_img/npc_merchant_p.webp',fairyP:'rl_img/npc_fairy_p.webp'}; // 일러스트가 생기면 여기 등록: {mer:'rl_img/npc_merchant.webp', fairy:'rl_img/npc_fairy.webp', anc:'rl_img/portrait_ancient_m.webp'}
const PXPC={};
function pxPort(k){if(PXPC[k])return PXPC[k];const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),R=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h);},
 E=(cx,cy,rx,ry,col)=>{g.fillStyle=col;for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){const dx=(x+.5-cx)/rx,dy=(y+.5-cy)/ry;if(dx*dx+dy*dy<=1)g.fillRect(x,y,1,1);}};
 if(k==='mer'){ // 떠돌이 상인 바루: 붉은 챙모자·금 띠·흰 콧수염과 수염·초록 망토·짐 가방 끈·금화 브로치
  E(16,29,15,8,'#2f6a40');E(16,29,13,7,'#4e8a5a');R(4,27,24,1,'#7fae7a');R(20,22,3,10,'#6a3a18');R(21,22,1,10,'#8a5a34');E(11,26,2,2,'#e8bb55');R(11,25,1,1,'#fff0b0');
  E(16,15,7,7.5,'#f2c8a0');E(13,16,2,1.6,'#e8a888');E(19,16,2,1.6,'#e8a888');R(12,13,3,1,'#14121f');R(18,13,3,1,'#14121f');R(13,12,2,1,'#f2e7d6');R(18,12,2,1,'#f2e7d6');
  E(16,21,6.5,4.5,'#f2e7d6');E(12,18.6,3.4,1.6,'#fbf5ea');E(20,18.6,3.4,1.6,'#fbf5ea');R(15,17,2,2,'#d89a7a');R(14,22,4,1,'#c4b8a8');R(15,15,2,2,'#e8a888');
  E(16,8,14,3,'#9a2a3c');E(16,7.4,13,2.4,'#c4475f');E(16,5,7,5,'#c4475f');R(9,7,14,2,'#e8bb55');R(9,7,14,1,'#ffe08a');E(13,3,2,1.5,'#e0607a');R(22,2,2,6,'#fbf5ea');R(23,1,1,3,'#8fe3ff');}
 else if(k==='fairy'){ // 요정 루미: 반투명 빛 날개·연금빛 머리(분홍 끝)·큰 하늘빛 눈·민트 옷·빛 가루
  g.globalAlpha=.55;E(6,14,6,9,'#8fe3ff');E(26,14,6,9,'#8fe3ff');E(7,24,4,5,'#ffc0e8');E(25,24,4,5,'#ffc0e8');g.globalAlpha=.9;E(6,14,3,6,'#e6fbff');E(26,14,3,6,'#e6fbff');g.globalAlpha=1;
  E(16,29,7,5,'#7fd8b0');E(16,29,5,4,'#a6ffd8');R(15,25,2,2,'#f6dcc4');
  E(16,15,8,8,'#ffe9a8');E(16,16,6.5,6.5,'#f8e0cc');E(9,18,2.5,6,'#ffe9a8');E(23,18,2.5,6,'#ffe9a8');E(9,23,2,2,'#ffb0d8');E(23,23,2,2,'#ffb0d8');
  R(10,10,12,3,'#ffe9a8');R(11,9,10,1,'#fff6d0');R(13,13,2,1,'#ffe9a8');R(18,12,3,2,'#ffe9a8');
  E(13,17,1.6,2.2,'#2f7fa8');E(19,17,1.6,2.2,'#2f7fa8');R(12,15,1,1,'#ffffff');R(18,15,1,1,'#ffffff');R(13,18,1,1,'#8fe3ff');R(19,18,1,1,'#8fe3ff');
  R(11,20,2,1,'#ffb0c8');R(19,20,2,1,'#ffb0c8');R(15,21,2,1,'#c4475f');E(16,6,2,2,'#fff0b0');R(16,3,1,2,'#ffffff');
  for(const[x,y]of[[3,4],[28,6],[2,28],[29,27],[24,2]])R(x,y,1,1,'#fff6d0');}
 else if(k==='anc'){ // 고대 기사 아우렐: 은발·금 머리띠와 하늘빛 보석·흰 금 견갑·하늘빛 망토 깃·엄한 눈
  E(16,30,15,7,'#d8c8a0');E(4,25,5,4,'#f2e7d6');E(28,25,5,4,'#f2e7d6');R(1,24,8,1,'#ffe08a');R(23,24,8,1,'#ffe08a');E(16,28,7,5,'#4fb3d9');E(16,28,5,4,'#8fe3ff');R(15,25,2,6,'#ffe08a');
  E(16,15,9,10,'#b9c4de');E(16,16,6.6,7.5,'#f2d4b8');E(7,20,2.6,7,'#b9c4de');E(25,20,2.6,7,'#b9c4de');R(9,8,14,4,'#e6ecf7');R(10,12,3,3,'#b9c4de');R(19,12,4,2,'#b9c4de');
  R(8,10,16,1,'#e8bb55');R(8,9,16,1,'#ffe08a');E(16,9.5,1.6,1.6,'#4fb3d9');R(16,9,1,1,'#e6fbff');
  R(12,16,3,1,'#2a3a7a');R(18,16,3,1,'#2a3a7a');R(13,17,2,1,'#4fb3d9');R(18,17,2,1,'#4fb3d9');R(12,15,3,1,'#7480a8');R(18,15,3,1,'#7480a8');R(16,18,1,3,'#e0b49a');R(14,22,5,1,'#c08878');}
 PXPC[k]=c.toDataURL();return PXPC[k];}
// --- 말하는 사람 ---
function spk(w){if(w==='p'&&CH.id==='ancient')w='anc';
 if(w==='p')return{n:CH.n,src:imgP(CH,'portrait',SEL.g),fb:fbP(CH,SEL.g),c:'#ffe08a'};
 if(w==='anc')return{n:'고대 기사 아우렐',src:NPCF.anc||pxPort('anc'),c:'#c8f4ff',px:!NPCF.anc};
 if(w==='fairy')return{n:'요정 루미',src:NPCF.fairyP||NPCF.fairy||pxPort('fairy'),c:'#ffc0e8',px:!NPCF.fairy};
 if(w==='mer')return{n:'떠돌이 상인 바루',src:NPCF.merP||NPCF.mer||pxPort('mer'),c:'#a6ffb8',px:!NPCF.mer};
 if(w==='belian')return{n:'왕 벨리안',src:BIMG.belian||bossArtURL('belian'),c:'rgb('+BCOL.belian+')',boss:w};
 if(w==='guard'||w==='vulca'){const s=STG[BKS.indexOf(w)];return{n:s.ko2,src:BIMG[w]||bossArtURL(w),c:'rgb('+BCOL[w]+')',boss:w};}
 if(w==='stone'||w==='thorn'||w==='king'){const s=STG[BKS.indexOf(w)]||STG[0];return{n:s.ko2,src:'rl_img/boss_'+w+'.webp',c:'rgb('+BCOL[w]+')',boss:w};}
 return{n:'',src:'',c:'#fff'};}
// --- 대화창(아래쪽, 게임 멈춤): 초상화 · 이름 · 한 글자씩 · 누르면 넘김 ---
const TK={on:false,q:[],i:0,ch:0,full:'',done:null,prev:'play'};
function talk(lines,done){lines=(lines||[]).filter(Boolean);if(!lines.length){if(done)done();return;}
 TK.q=lines;TK.i=0;TK.done=done||null;TK.on=true;if(G.state!=='talk')TK.prev=G.state;G.state='talk';touchAtk=mouseAtk=false;joy=null;roles.clear();if(P){P.buf=0;P.vx=P.vy=0;if(P.st==='run')P.st='idle';}
 bubClear();$('talk').hidden=false;tkShow();}
function tkPort(img,s){img.onerror=null;img.className=s.px?'px':'';
 if(s.boss){const b=BBUST[s.boss]||[.5,.25,.4];img.style.objectPosition=`${b[0]*100}% ${Math.max(0,b[1]*100-10)}%`;img.style.transform='scale(2)';img.style.transformOrigin=`${b[0]*100}% ${Math.max(0,b[1]*100-6)}%`;}
 else{img.style.objectPosition='50% 22%';img.style.transform='';img.style.transformOrigin='';}
 img.onerror=()=>{img.onerror=null;if(s.fb)img.src=s.fb;};img.src=s.src;}
function tkShow(){const[w,t]=TK.q[TK.i],s=spk(w),el=$('talk');tkPort($('tkI'),s);$('tkN').textContent=s.n;el.style.setProperty('--sc',s.c);el.classList.toggle('tr',!(w==='p'||w==='anc'));TK.full=t;TK.ch=0;$('tkT').textContent='';$('tkM').hidden=true;}
function tkTick(dt){if(!TK.on)return;if(TK.ch<TK.full.length){const n0=Math.floor(TK.ch);TK.ch=Math.min(TK.full.length,TK.ch+dt*34);const n1=Math.floor(TK.ch);if(n1!==n0)$('tkT').textContent=TK.full.slice(0,n1);if(TK.ch>=TK.full.length)$('tkM').hidden=false;}}
function tkNext(){if(!TK.on)return;if(TK.ch<TK.full.length){TK.ch=TK.full.length;$('tkT').textContent=TK.full;$('tkM').hidden=false;return;}
 TK.i++;if(TK.i<TK.q.length){sfx('uiCell');tkShow();return;}TK.on=false;$('talk').hidden=true;if(G.state==='talk')G.state=TK.prev||'play';const d=TK.done;TK.done=null;if(d)d();}
// --- 말풍선(게임 안 멈춤): 주인공·요정 머리 위 ---
const BUB={};let bubCd=0;
function bark(w,t,dur,force){if(!G.map||TK.on||G.state!=='play'||(!force&&bubCd>0))return;bubCd=3.2;let el=BUB[w]&&BUB[w].el;if(!el){el=document.createElement('div');el.className='bub'+(w==='fairy'?' fy':'');$('bubs').appendChild(el);}
 el.textContent=t;el.hidden=false;el.style.opacity=0;BUB[w]={el,t:0,dur:dur||Math.max(2.4,t.length*.11)};}
function bubClear(){for(const k in BUB){BUB[k].el.remove();delete BUB[k];}}
function bubTick(dt){if(bubCd>0)bubCd-=dt;for(const k in BUB){const b=BUB[k];b.t+=dt;if(b.t>=b.dur||!G.map||G.state==='title'||TK.on){b.el.remove();delete BUB[k];continue;}
  if(G.state!=='play'){b.el.style.opacity=0;continue;}let x,y,z;if(k==='fairy'){if(!FAI.on){b.el.style.opacity=0;continue;}x=FAI.x;y=FAI.y;z=FAI.z+14;}else{x=P.x;y=P.y;z=(P.z||0)+62;}
  const[lx,ly]=w2l(x,y,z),sx=clamp(lx*PX,70,W-70)+VVO.l,sy=Math.max(ly*PX,40)+VVO.t;b.el.style.transform=`translate(${Math.round(sx)}px,${Math.round(sy)}px) translate(-50%,-100%)`;b.el.style.opacity=b.t<.15?b.t/.15:b.t>b.dur-.3?Math.max(0,(b.dur-b.t)/.3):1;}}
// --- 요정 루미: 주인공 어깨 뒤를 따라다님 · 빛 가루 · 멀리 떨어진 금화를 가끔 주워 옴 · 팁·스토리 말풍선 ---
const FAI={on:false,x:0,y:0,z:40,st:'idle',l:null,v:0,cd:2,t:0};
function faiOk(){return !!(G.map&&!G.map.prev&&P&&(STORY.tut||TUT.on)&&G.state!=='title'&&G.state!=='prev'&&!(G.photo>.5)&&!G.frz);}
function faiTick(dt){const ok=faiOk();if(ok&&!FAI.on){FAI.on=true;FAI.x=P.x-.5;FAI.y=P.y+.2;FAI.z=46;FAI.st='idle';FAI.l=null;FAI.v=0;}if(!ok){FAI.on=false;return;}
 const run=G.state==='play';if(!run)return;FAI.t+=dt;if(FAI.cd>0)FAI.cd-=dt;const fc=P.face||0;
 if(FAI.st==='idle'){const tx=P.x-Math.cos(fc)*.4+Math.sin(fc)*.62,ty=P.y-Math.sin(fc)*.4-Math.cos(fc)*.62,k=1-Math.exp(-dt*4.5);FAI.x+=(tx-FAI.x)*k;FAI.y+=(ty-FAI.y)*k;FAI.z+=((54+Math.sin(FAI.t*3.2)*5)-FAI.z)*k;
  if(Math.hypot(P.x-FAI.x,P.y-FAI.y)>4){FAI.x=P.x;FAI.y=P.y;}
  if(!G.map.camp&&FAI.cd<=0&&P.st!=='dead'){FAI.cd=1.1;const c=LOOT.filter(l=>l.k==='gold'&&!l.got&&!l.fai&&l.z<=0&&l.t>.9&&Math.hypot(l.x-P.x,l.y-P.y)>1.7);if(c.length&&Math.random()<.6){const l=c[ri(0,c.length-1)];l.fai=1;FAI.l=l;FAI.st='go';}}}
 else if(FAI.st==='go'){const l=FAI.l;if(!l||l.got||!LOOT.includes(l)){FAI.st='idle';FAI.l=null;return;}const dx=l.x-FAI.x,dy=l.y-FAI.y,d=Math.hypot(dx,dy)||1e-4,sp=7.5*dt;FAI.x+=dx/d*Math.min(d,sp);FAI.y+=dy/d*Math.min(d,sp);FAI.z+=(18-FAI.z)*Math.min(1,dt*6);
  if(d<.2){l.got=1;FAI.v=l.v||1;FAI.st='back';sfx('pick');for(let i=0;i<5;i++)addP({kind:'tw',x:l.x,y:l.y,z:rnd(6,20),vx:rnd(-1,1),vy:rnd(-1,1),vz:rnd(20,50),g:0,dur:.35,s:2,c:'255,214,110'});}}
 else if(FAI.st==='back'){const dx=P.x-FAI.x,dy=P.y-FAI.y,d=Math.hypot(dx,dy)||1e-4,sp=6.5*dt;FAI.x+=dx/d*Math.min(d,sp);FAI.y+=dy/d*Math.min(d,sp);FAI.z+=(40-FAI.z)*Math.min(1,dt*5);
  if(d<.55){const v=FAI.v;achBump('fai',1);G.gold=(G.gold||0)+v;G.goldE=(G.goldE||0)+v;G.goldT=.3;sfx('coin');addTxt(P.x,P.y,46,'+'+v,'#ffb0e0',.8);FAI.v=0;FAI.st='idle';FAI.l=null;FAI.cd=rnd(.8,2);}}
 if(Math.random()<dt*9)addP({kind:'tw',x:FAI.x+rnd(-.08,.08),y:FAI.y+rnd(-.05,.05),z:FAI.z+rnd(-4,4),vx:rnd(-.2,.2),vy:rnd(-.2,.2),vz:rnd(-14,4),g:0,dur:rnd(.4,.8),s:rnd(1.2,2),c:Math.random()<.5?'255,190,235':'190,240,255'});}
function drawFai(L){if(!FAI.on)return;const x=FAI.x,y=FAI.y;shadow(x,y,.1,FAI.z,.25);L.push({d:y+.05,f:()=>{const[sx,sy]=iso(x,y,FAI.z),X=Math.round(sx),Y=Math.round(sy),fl=Math.floor(T*12)%2,dir=Math.cos((P.face||0)-.8)>0?1:-1,R=(a,b,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(X+a,Y+b,w,h);};
  // 빛 번짐
  ctx.save();ctx.globalCompositeOperation='lighter';const gr=ctx.createRadialGradient(X,Y-2,0,X,Y-2,18);gr.addColorStop(0,'rgba(255,230,250,.6)');gr.addColorStop(.45,'rgba(255,170,230,.24)');gr.addColorStop(1,'rgba(160,220,255,0)');ctx.fillStyle=gr;ctx.fillRect(X-18,Y-20,36,36);
  // 날개(위 하늘빛 큰 날개 · 아래 분홍 작은 날개, 파닥임 2장)
  const u=fl?-2:0,uh=fl?5:7;ctx.globalAlpha=.85;R(-9,-9+u,5,uh,'#8fe3ff');R(5,-9+u,5,uh,'#8fe3ff');R(-8,-8+u,3,uh-2,'#e6fbff');R(6,-8+u,3,uh-2,'#e6fbff');
  R(-7,-1,4,fl?3:4,'#ffb0e0');R(4,-1,4,fl?3:4,'#ffb0e0');ctx.restore();
  // 몸(검은 외곽선 → 옷 → 머리)
  R(-3,-10,7,8,'#2a1a24');R(-3,-3,7,8,'#2a1a24');R(-2,-2,5,6,'#7fd8b0');R(-2,-2,5,1,'#a6ffd8');R(-1,3,3,1,'#4fa88a');R(-1,4,1,2,'#f8e0cc');R(1,4,1,2,'#f8e0cc');
  R(-2,-9,5,6,'#ffe9a8');R(-2,-10,5,1,'#fff6d0');R(-1,-7,3,3,'#f8e0cc');R(dir>0?-3:3,-8,1,5,'#ffe9a8');R(dir>0?-3:3,-4,1,1,'#ffb0d8');
  R(dir>0?0:-1,-6,1,1,'#2f7fa8');R(dir>0?2:1,-6,1,1,'#2f7fa8');R(dir>0?-1:1,-5,1,1,'#ffb0c8');R(0,-12,1,2,'#fff0b0');
  if(FAI.st==='back'){R(-1,5,3,3,'#9a6f22');R(-1,5,2,2,'#e8bb55');R(-1,5,1,1,'#fff0b0');}}});}
// --- 대사 모음 ---
const LN={
 tutIntro:[['fairy','아우렐, 정신 차려요! 저주가 성 전체로 번져요.'],['anc','…알고 있다. 오늘 밤, 벨리안을 막는다.'],['fairy','왕을… 정말 베실 거예요?'],['anc','친구였기에 내가 가야 한다.'],['fairy','그럼 몸부터 풀어요. 화면 왼쪽을 끌면 걸어요.']],
 tutAtk:[['fairy','저기! 저주에 물든 것들이에요!'],['fairy','가장 큰 버튼으로 베어요. 연달아 누르면 이어져요.']],
 tutHold:[['anc','…한때는 아르덴의 백성이었겠지.'],['fairy','이번엔 공격 버튼을 꾹 눌렀다 떼 봐요.'],['fairy','힘을 모은 일격이 나가요. 저 허수아비에!']],
 tutSkill:[['fairy','바로 그거예요!'],['fairy','둘레의 작은 버튼 셋은 기술이에요. 다 써 봐요.']],
 tutDash:[['fairy','기술은 쓰고 나면 잠깐 쉬어야 해요.'],['fairy','공격 버튼 바로 위 회피 버튼을 눌러 봐요!'],['fairy','피하는 동안엔 공격을 안 맞아요.']],
 tutUlt:[['anc','…온다. 성문을 지키던 것들이.'],['fairy','맨 위 빛나는 버튼이 필살기예요! 지금이에요!']],
 tutGo:[['fairy','왕좌의 방이에요. 이 아래가… 심연이에요.'],['anc','가자. 벨리안이 기다린다.']],
 tutBoss:[['belian','왔는가, 아우렐. 나의 오랜 벗이여.'],['anc','벨리안. 그 힘을 내려놓아라.'],['belian','역병에 죽어 가던 백성을 보았나?'],['belian','나는 그들을 지키려 했을 뿐이다.'],['anc','그 대가로 성 전체를 바쳤지.'],['belian','…말로는 안 되겠군. 오너라.']],
 tutExe:[['belian','…이 정도인가, 아우렐.'],['belian','허나 심연은 끝이 없다.'],['belian','심연이여. 일격에 삼켜라.']],
 tutDie:[['anc','큭… 역시 심연까지는… 닿지 못하는군.'],['fairy','아우렐! 안 돼요, 일어나요!'],['anc','벨리안은… 남은 빛으로 봉인한다.'],['anc','뿌리는… 다음 사람이 끊어 줄 거다.'],['anc','내 빛을… 이 땅에 묻어 다오.'],['anc','루미. 그 사람을… 부탁한다.'],['fairy','죽지 마요… 이런 데서 죽으면 안 돼요!'],['fairy','…약속할게요. 몇 년이 걸려도 기다릴게요.']],
 tutEnd:[['anc','심연까지는… 닿지 못하겠군.'],['fairy','뿌리를 못 끊으면… 봉인밖에 없어요.'],['anc','벨리안은 봉인한다. 뿌리는 다음 사람이.'],['fairy','그럼 아우렐은요…?'],['anc','내 빛은 다음 사람에게 남겨 두면 된다.'],['anc','루미. 그 사람을… 부탁한다.']],
 camp:[['fairy','…일어났어요? 다행이다.'],['p','여긴… 어디지.'],['fairy','감옥 밑 야영지예요. 저는 루미.'],['fairy','천 년 동안 잠들어 있었어요.'],['fairy','당신한테서 아우렐의 빛이 느껴져요.'],['p','아우렐? 처음 듣는 이름인데.'],['fairy','아르덴 제일의 기사요. 왕을 봉인한 사람.'],['fairy','그 봉인이 깨지고 있어요. 저주가 다시 번져요.'],['fairy','모닥불 곁에서 싸울 모습을 고를 수 있어요.'],['p','…일단 여기서 나가자.']],
 c1:[['fairy','감옥을 빠져나왔어요!'],['fairy','돌 간수가 아우렐을 기억하고 있었어요.'],['p','천 년이나 지났는데.'],['fairy','저주는 시간을 멈춰 버리거든요.']],
 c2:[['fairy','성문이 열렸어요. 이제 알현실이에요.'],['p','벨리안은 어떤 왕이었지?'],['fairy','백성을 정말 아끼던 분이었어요.'],['fairy','그래서 더… 슬퍼요.']],
 c3:[['fairy','왕은 잠들었는데… 저주가 그대로예요.'],['p','왕은 그릇이었을 뿐이야.'],['fairy','뿌리는 성 더 깊은 곳에 있을 거예요.'],['p','그럼 더 들어가면 되지.']],
 in1:[['p','축축하고 차갑다.'],['fairy','아르덴의 지하 감옥이에요.'],['fairy','갇힌 사람들… 다 돌이 됐어요.']],
 in2:[['fairy','여긴 옛 왕실 정원이었어요.'],['p','정원치곤 가시가 많네.'],['fairy','왕비님이 아끼던 장미였는데…']],
 in3:[['fairy','알현실이에요. 벨리안 왕이 저 안에.'],['p','저주의 주인인가.'],['fairy','아니에요. 그분도 저주에 먹힌 거예요.']],
 b1:[['stone','탈옥수인가.'],['stone','이 감옥은 천 년 동안 아무도 나가지 못했다.'],['p','그럼 내가 처음이겠네.'],['stone','…그 빛. 낯이 익군. 부숴 주마.'],['fairy','저주로 움직이는 돌이에요. 조심해요!']],
 b2:[['thorn','성으로 가는 자. 장미의 거름이 되어라.'],['p','길 비켜. 위에 볼일이 있어.'],['thorn','왕께서 허락하지 않으셨다!'],['fairy','가시에 오래 붙어 있으면 안 돼요!']],
 b3:[['king','그 빛… 아우렐인가.'],['king','아니, 그 녀석이 남긴 찌꺼기로군.'],['p','당신이 벨리안.'],['king','나는 아르덴을 지키려 했을 뿐이다.'],['king','저주가 나를 영원하게 했지.'],['fairy','속지 마요! 저주가 왕을 삼킨 거예요!']],
 b1e:[['stone','…빛이… 그 빛은… 고대의…'],['p','고대의…? 아우렐 말인가.'],['fairy','다들… 아직 기억하고 있어요.']],
 b2e:[['thorn','왕께서… 기다리신다… 천 년을…'],['p','기다리게 둬. 곧 간다.'],['fairy','성문이 열려요…']],
 b3e:[['king','…드디어… 잠들 수 있겠군.'],['king','고맙다… 빛을 이은 자여.'],['fairy','아우렐… 보고 있어요? 끝났어요.'],['p','아니. 끝나지 않았어.'],['p','왕좌 뒤에… 문이 열렸다.'],['fairy','저주가 그대로예요… 왜…?'],['p','저주의 뿌리가 아직 남아 있다.']],
 bR:{stone:[['stone','또 왔나. 돌무덤에 묻어 주마.'],['p','몇 번이든 부숴 줄게.']],thorn:[['thorn','장미가 네 피를 기억한다.'],['p','이번엔 다 잘라 버린다.']],king:[['king','몇 번이고 오는군. 아우렐도 그랬다.'],['p','그럼 결말도 같겠지.']]},
 st:{1:['축축하고 차갑다…','쇠사슬 소리… 누가 있나?','벽 너머에서 뭔가 긁는다.','돌이 된 사람들… 표정이 그대로네.','여기서 얼마나 갇혀 있던 거지.'],2:['꽃향기… 피 냄새도 섞였어.','가시가 살아 움직인다.','새소리가 하나도 안 들려.','정원이었다고? 믿기 어렵네.','성이 저 너머에 보여.'],3:['달빛이 이상하게 차갑다.','갑옷이 혼자 움직인다고?','왕좌가 가까워진다.','이 성… 꿈에서 본 것 같아.','벽에 아르덴 문장이 남아 있네.']},
 clr:['후… 정리됐다.','다음 방으로.','숨 좀 돌리자.','아직 끝이 아니야.','조용해졌군.'],
 low:['위험해…','조금만 더 버티자.','…아직이다.'],
 tip:['체력이 낮으면 하트를 찾아봐요.','금빛 왕관을 쓴 정예는 좋은 걸 줘요!','금 간 벽은 때려 봐요. 숨은 방이 있을지도.','금화 일부는 캠프로 가져갈 수 있어요.','대장간에서 무기랑 날개를 살 수 있어요.','필살기 버튼이 반짝이면 준비된 거예요.','꾹 누르는 기술은 오래 누를수록 세요.','피하는 동안엔 공격을 안 맞아요.','멀리 떨어진 금화는 제가 주워 올게요!','같은 버프 결정을 또 주우면 겹쳐요.','보스가 보호막을 쓰면 졸개부터요!','빛나는 원이 생기면 그 안으로요!'],
 sec:['어? 이 벽에서 바람이 새어 나와요.','이 방… 어딘가 비어 있는 소리가 나요.','저 금 간 벽, 수상해요!'],
 mer:['상인이에요! 금화 있으면 들러 봐요.','저 상인… 어디서 본 것 같은데.'],
 fLow:['조심해요! 체력이 얼마 안 남았어요.','하트를 찾아봐요, 빨리!']};
const pick1=a=>a[ri(0,a.length-1)];
// --- 스토리 진행 ---
const SQ=[];function sq(t,fn){SQ.push({t,fn});}
let lowSaid=0;
function storyRoom(){bubClear();SQ.length=0;lowSaid=0;const m=G.map;if(!m||m.prev||TUT.on||m.trial)return;
 if(m.camp){if(STORY.tut&&!STORY.camp)sq(.9,()=>{if(!G.map.camp)return;talk(LN.camp,()=>{STORY.camp=1;STORY.cc=STCLR;storySave();});});
  else if(STORY.camp&&STCLR>(STORY.cc||0)&&LN['c'+STCLR])sq(.9,()=>{if(!G.map.camp)return;const k=STCLR;talk(LN['c'+k],()=>{STORY.cc=k;storySave();});});return;}
 if(m.boss)return;const st=stageOf(G.room).id;
 if(G.room%5===1&&!STORY.s[st]&&LN['in'+st]){sq(.7,()=>talk(LN['in'+st],()=>{STORY.s[st]=1;storySave();}));return;}
 if(Math.random()<.3)sq(.9,()=>bark('p',pick1(LN.st[st]||LN.st[1])));
 if(m.sec&&!m.sec.open&&Math.random()<.55)sq(3.2,()=>{if(G.map===m&&!m.sec.open)bark('fairy',pick1(LN.sec),3.2,1);});
 else if(Math.random()<.38)sq(4.5,()=>bark('fairy',pick1(LN.tip),3.6));}
function storyBossIn(){const e=G.boss;if(e&&TUT.on&&e.bk==='belian'){talk(LN.tutBoss);return;}if(!e||!G.map||G.map.prev||TUT.on)return;const id=stageOf(G.room).id,k='b'+id,bk=e.bk||BKS[id-1];
 if(!STORY.b[k])talk(LN[k],()=>{STORY.b[k]=1;storySave();});else talk(LN.bR[bk]||[]);}
function storyBossEnd(id){sq(1.6,()=>talk(LN['b'+id+'e']||[]));}
function storyClear(){if(!TUT.on&&Math.random()<.2)sq(.7,()=>bark('p',pick1(LN.clr),2.2));}
function storyTick(dt){for(let i=SQ.length-1;i>=0;i--){const s=SQ[i];if(G.state!=='play')continue;s.t-=dt;if(s.t<=0){SQ.splice(i,1);try{s.fn();}catch(e){}}}
 if(G.state==='play'&&G.map&&!G.map.camp&&!TUT.on&&P.hp>0&&P.hp<S.maxhp*.28&&!lowSaid){lowSaid=1;if(Math.random()<.5)bark('fairy',pick1(LN.fLow),2.6,1);else bark('p',pick1(LN.low),2.4,1);}}

// ===== 33차: 클래스는 처음 하나만 무료 · 바꿀 때마다 100 G(캠프 금화) · 체험하기 방 =====
function clsMsg(t){const el=$('cMsg');if(el)el.textContent=t||'';}
function clsBtns(){const b=$('trialBtn');if(b)b.hidden=!!CLK;}
$('trialBtn').addEventListener('click',()=>{au();sfx('uiGo');startTrial();});
// 체험 방: 평범한 사각 방(벽만) · 체력 1 슬라임 3마리 계속 · 체력 500 킹 슬라임 1마리(천천히 다시) · 위 문으로 나가면 끝
const TRI={sv:null,sT:0,kT:0};
function genTrial(){const w=15,h=15,g=new Uint8Array(w*h).fill(4);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)g[y*w+x]=(x===1||y===1||x===w-2||y===h-2)?1:0;const dx=7;g[1*w+dx]=3;
 const m={w,h,g,boss:false,theme:'castle',lay:'single',reg:null,sec:null,secM:new Uint8Array(w*h),door:{x:dx,y:1},start:{x:7.5,y:10.5},props:[],deco:[],torches:[],trees:[],trial:1};
 wallTypes(m);for(const x of[4,10])if(m.wt[1*w+x]===1)m.torches.push({x:x+.5,y:2.02,f:Math.random()*9});m.dec=[];m.fdec=[];m.fdT=new Map();m.amb={t:0,rat:null,ratT:99,ff:[]};return m;}
function startTrial(){if(G.state!=='csel')return;TRI.sv=clsKey();$('csel').hidden=true;document.body.classList.remove('ovcsel');G.trial=1;newRun();G.state='play';G.fade=1;TRI.sT=.6;TRI.kT=1.5;clsMsg('');}
function endTrial(){G.trial=0;const k=TRI.sv;if(k){const[c,g]=k.split('_');SEL.c=c;SEL.g=g;}TRI.sv=null;applySel();newRun();G.state='play';G.fade=1;sfx('gate');}
function trialSpawn(king){const m=G.map;let x=7.5,y=5;for(let k=0;k<30;k++){const tx=rnd(2.6,m.w-2.6),ty=rnd(2.6,m.h-4);if(Math.hypot(tx-P.x,ty-P.y)>3&&walkable(tx,ty,.5)){x=tx;y=ty;break;}}
 const e=mkEnemy('slime',x,y);e.z=0;e.st='chase';e.elite=false;if(king){e.hp=e.max=500;e.king=1;e.sc=2.1;e.r=.62;e.poise=2;e.spd=(e.spd||2)*.6;}else{e.hp=e.max=1;e.trS=1;}E.push(e);TG.push({type:'spawn',x,y,r:king?1:.5,t:0,dur:.4});}
function trialTick(dt){const m=G.map;if(!m||!m.trial)return;P.cdU=Math.min(P.cdU||0,5);if(P.st!=='dead'&&P.hp<S.maxhp*.3)P.hp=S.maxhp*.3;if(P.st==='dead'&&P.t>.8){P.st='idle';P.hp=S.maxhp;P.inv=1.5;}
 LOOT=LOOT.filter(l=>l.k==='heart');G.gold=0;
 const sm=E.filter(e=>e.trS&&!e.dead).length,kg=E.some(e=>e.king&&!e.dead);
 if(sm<3){TRI.sT-=dt;if(TRI.sT<=0){for(let i=sm;i<3;i++)trialSpawn(false);TRI.sT=1.2;}}else TRI.sT=Math.max(TRI.sT,.8);
 if(!kg){TRI.kT-=dt;if(TRI.kT<=0){trialSpawn(true);TRI.kT=6;}}}
// 문 아래 '↑ 종료'
function trLabel(){let el=$('trLbl');const m=G.map,on=!!(m&&m.trial&&(G.state==='play'||G.state==='talk'));if(!el){if(!on)return;el=document.createElement('div');el.id='trLbl';el.textContent='↑ 종료';el.style.cssText='position:fixed;z-index:5;pointer-events:none;font:11px/1 var(--px);color:#fbf0dc;text-shadow:0 1px 0 #1d1424,1px 0 0 #1d1424,-1px 0 0 #1d1424;transform:translate(-50%,0);white-space:nowrap';document.body.appendChild(el);}
 const p=on?w2l(m.door.x+.5,m.door.y+1.3,0):[0,0];el.hidden=!on||p[1]*PX<70;if(el.hidden)return;el.style.left=Math.round(p[0]*PX+VVO.l)+'px';el.style.top=Math.round(p[1]*PX+VVO.t)+'px';}
// --- 튜토리얼: 고대 기사 아우렐(천 년 전, 달빛 성). 전용 무기·날개 상급 + 아이템 3칸 모두 장착 ---
const ANC={id:'ancient',n:'고대 기사',w:'sword',rt:'근~중거리',hp:220,def:.6,dps:1.6,spd:4.8,helm:0,sk:['gale','skewer','warcry'],st:[5,5,5,5,1],
 pal:{cloth:'#f2e7d6',clothD:'#b8a888',clothL:'#ffffff',steel:'#e8bb55',steelL:'#fff0b0',steelD:'#9a6f22',steelH:'#ffffff',steelK:'#5a3a18',glove:'#e6ecf7',pants:'#3b3e62',scarf:'#8fe3ff'},
 hair:{m:Object.assign({},HC.sv,EYE.cy),f:Object.assign({},HC.sv,EYE.cy)}};
OUTF.ancient=Object.assign({},OUTF.sword,{pal:{cape:'#2f7fa8',capeD:'#1d4a6e',lin:'#f2e7d6',trim:'#ffe08a',gem:'#8fe3ff',acc:'#8fe3ff',accD:'#4fb3d9',accL:'#e6fbff'}});
const TUT={on:false,st:0,t:0,mv:0,sk:0,ch:0,u:0,mine:[],sv:null};
function tutSpawn(type,n){const r=G.room;G.room=1;for(let i=0;i<n;i++){let x=P.x,y=P.y-2;for(let k=0;k<30;k++){const a=rnd(0,TAU),d=rnd(2.2,3.6),tx=P.x+Math.cos(a)*d,ty=P.y+Math.sin(a)*d;if(walkable(tx,ty,.4)){x=tx;y=ty;break;}}const e=mkEnemy(type,x,y);if(type==='dummy'){e.z=0;e.st='idle';e.face=Math.atan2(P.y-y,P.x-x);}E.push(e);TUT.mine.push(e);}G.room=r;}
function tutAlive(){return TUT.mine.filter(e=>!e.dead&&E.includes(e)&&e.type!=='dummy').length;}
function startTut(){au();for(const id of['title','csel','smap','dead','clear','choose','shop','settings'])$(id).hidden=true;document.body.classList.remove('ovcsel');
 TUT.on=true;TUT.st=0;TUT.t=0;TUT.mv=0;TUT.sk=0;TUT.ch=0;TUT.u=0;TUT.mine=[];TUT.sv={c:SEL.c,g:SEL.g};SEL.g='m';
 CH=Object.assign({},ANC);PK=Object.assign({},PKB,HAIR.m,CH.pal,OUTF.ancient.pal,CH.hair.m,{helm:false});[GE,GEW,GWG]=gearMake('sword',3,3);buildSkl();$('pimg').src=NPCF.anc||pxPort('anc');
 newRun();G.room=11;G.forceLay='single';G.forceSec='treasure';newRoom();G.forceLay=null;G.forceSec=null;G.carried=1;const m=G.map;if(m.reg)m.reg.forEach(r=>{r.waves=[];r.st=2;});G.waves=[];G.act=null;G.cleared=false;G.banner=null;G.mer=null;G.merPend=0;
 const pool=ITEM.filter(it=>it.r===3&&!it.ch&&!it.x&&itemOk(it));for(let i=0;i<3&&pool.length;i++)itemAdd(pool.splice(ri(0,pool.length-1),1)[0].id);P.hp=S.maxhp;
 playBgm('keep');G.state='play';G.fade=1;bgfxOn();FAI.on=false;SQ.length=0;sq(.8,()=>talk(LN.tutIntro,()=>{TUT.st=1;}));}
function tutTick(dt){if(!TUT.on||G.state!=='play')return;TUT.t+=dt;if(TUT.st<8&&P.st!=='dead'&&P.hp<S.maxhp*.3)P.hp=S.maxhp*.3;if(TUT.st<6)P.cdU=Math.max(P.cdU||0,30);
 const go=(lines,fn,w)=>{TUT.st+=.5;sq(w==null?.5:w,()=>talk(lines,fn));};
 if(TUT.st===1){TUT.mv+=Math.hypot(P.vx,P.vy)*dt;if(TUT.mv>3.5)go(LN.tutAtk,()=>{tutSpawn('slime',3);TUT.st=2;TUT.t=0;});}
 else if(TUT.st===2){if(TUT.t>1&&!tutAlive())go(LN.tutHold,()=>{tutSpawn('dummy',2);TUT.st=3;TUT.ch=0;},.8);}
 else if(TUT.st===3){if(P.st==='charge')TUT.ch=1;else if(TUT.ch===1){TUT.ch=2;go(LN.tutSkill,()=>{TUT.st=4;TUT.sk=0;},.7);}}
 else if(TUT.st===4){for(let i=0;i<3;i++)if((P.cdk[i]||0)>0)TUT.sk|=1<<i;if(TUT.sk===7)go(LN.tutDash,()=>{TUT.st=5;},1);}
 else if(TUT.st===5){if((P.cdD||0)>0)go(LN.tutUlt,()=>{for(const e of TUT.mine)if(e.type==='dummy')e.dead=true;E=E.filter(e=>e.type!=='dummy');tutSpawn('grunt',3);tutSpawn('slime',3);P.cdU=0;TUT.st=6;TUT.u=0;TUT.t=0;},.9);}
 else if(TUT.st===6){if(U.on)TUT.u=1;if(!U.on&&TUT.t>1.5&&!tutAlive()){if(TUT.u)go(LN.tutGo,tutBoss,1.2);else{TUT.t=0;tutSpawn('grunt',2);P.cdU=0;}}}
 else if(TUT.st===7){const e=G.boss;P.cdU=Math.min(P.cdU||0,6);if(e&&!e.dead){if(e.hp<e.max*.4)e.hp=e.max*.4;if(e.hp<=e.max*.4+1&&!G.bu&&!U.on&&!G.bi&&P.st!=='dead')tutExe(e);}}}
// 튜토리얼 보스: 심연에 잠긴 왕의 방 → 벨리안. 체력 40%에서 왕이 일격 → 아우렐 쓰러짐 → 유언 → 천 년 뒤
function tutBoss(){TUT.st=6.9;G.fade=1;sfx('gate');TUT.mine=[];G.forceTheme='abyss';G.forceBk='belian';G.room=15;newRoom();G.forceTheme=null;G.forceBk=null;
 const e=G.boss;if(e){e.hp=e.max=Math.round(2600*TUT_HP);e.uAt=.72;e.tut=1;}P.hp=S.maxhp;P.cdU=0;TUT.st=7;}
const TUT_HP=1;
function tutExe(e){TUT.st=8;e.exe=1;e.flash=0;e.stun=0;killTG(e);TG=[];B=B.filter(b=>b.type!=='bfn');e.cl=null;e.hide=0;e.z=0;e.st='bExe';e.t=0;e.vx=e.vy=0;P.vx=P.vy=0;if(P.st!=='dead'){P.st='idle';P.t=0;}
 talk(LN.tutExe,()=>{e.st='bExA';e.t=0;const a=Math.atan2(P.y-e.y,P.x-e.x);G.flash=1;G.shake=30;U.ca=Math.max(U.ca||0,.5);sfx('crit');sfx('bSlam');sfx('uShine');sfx('uGlass');
  for(let i=0;i<3;i++)FX.push({k:'u',t:-i*.06,dur:.6,draw:f=>{if(f.t<0)return;const k=f.t/f.dur,A=iso(e.x-Math.cos(a)*3,e.y-Math.sin(a)*3,30+i*14),Bq=iso(P.x+Math.cos(a)*6,P.y+Math.sin(a)*6,10+i*14);ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
   for(const[w,c]of[[22,`rgba(${BLC2},`],[10,`rgba(${BLC},`],[3,'rgba(255,255,255,']]){ctx.strokeStyle=c+(1-k)+')';ctx.lineWidth=w*(1-k*.6);ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(lerp(A[0],Bq[0],Math.min(1,k*5)),lerp(A[1],Bq[1],Math.min(1,k*5)));ctx.stroke();}ctx.restore();}});
  uDRing(P.x,P.y,3.2,BLC,.5,3);uLight(P.x,P.y,BLC,3,.6);blFire(P.x,P.y,24);for(let i=0;i<5;i++)FX.push({k:'ring',x:P.x,y:P.y,R:1+i*1.1,t:-i*.04,dur:.4,c:i%2?BLC:BLC2});
  P.hp=0;P.flash=.4;G.red=1;hudHurt();addTxt(P.x,P.y,60,'-'+Math.round(S.maxhp),'#ff6b9a',1.4);P.st='dead';P.t=0;P.vx=Math.cos(a)*4;P.vy=Math.sin(a)*4;G.ts=.25;G.tsT=1.2;
  sq(1.9,()=>{e.st='bIdle';talk(LN.tutDie,tutEnd);});});}
function tutEnd(){TUT.st=9;G.flash=1;sfx('uGlass');G.state='cut32';const el=$('chap');el.textContent='';el.hidden=false;el.classList.remove('on');
 setTimeout(()=>{el.textContent='그리고 천 년 뒤';el.classList.add('on');},700);
 setTimeout(()=>{tutRestore(true);newRun();G.state='play';G.fade=1;el.hidden=true;el.classList.remove('on');},3600);}
function tutRestore(done){if(!TUT.on)return;TUT.on=false;TUT.mine=[];if(TUT.sv){SEL.c=TUT.sv.c;SEL.g=TUT.sv.g;}applySel();if(done){STORY.tut=1;storySave();}}
// --- 상점(32차): 나무 진열대(선반 칸·매달린 가격표) + 상인 초상화 + 아래 대화창. 강화 선택 창과 다른 모양 ---
let SHS=-1,SHTT=0;
const MERL={hi:['필요한 게 있나?','어서 오게. 오늘 물건은 좋다네.','금화만 있다면야 뭐든 내주지.','또 만났군. 살아 있어서 다행이야.'],
 tip:['도움이 될 거다.','가끔 벽 너머에 숨은 방이 있지.','금 간 벽을 잘 보게. 흐흐.','정예 놈들은 좋은 걸 떨어뜨린다네.','벨리안 왕… 그 이름은 함부로 부르지 말게.','아르덴의 기록은 거의 다 불타 버렸지.','그 요정, 금화 냄새를 잘 맡는군.','아우렐의 빛이라… 오래 살고 볼 일이군.','물약은 아끼지 말게. 죽으면 소용없어.'],
 buy:['좋은 선택이야.','거래 고맙네!','잘 쓰게나.','흐흐, 단골이 되겠군.'],poor:['금화가 모자라군.','외상은 안 된다네.'],full:['지금은 필요 없어 보이는데?'],sold:['그건 이미 팔렸다네.']};
function shSay(t){const el=$('shTalk');el.dataset.f=t;el.textContent='';SHTT=0;}
function shTick(dt){const el=$('shTalk');if(!el||$('shop').hidden)return;const f=el.dataset.f||'';if(el.textContent.length<f.length){SHTT+=dt*36;el.textContent=f.slice(0,Math.floor(SHTT));}}
function shopRender(){const r=G.mer,box=$('shCards');box.innerHTML='';$('shGold').textContent=TEST?'∞':String(G.gold||0);
 r.goods.forEach((q,i)=>{const b=document.createElement('button');b.type='button';b.className='slot'+(q.hid?' hid':'')+(q.sold?' sold':'')+(i===SHS?' on':'');
  const can=!q.sold&&(TEST||(G.gold||0)>=q.price)&&!(q.k==='heal'&&P.hp>=S.maxhp);if(!can)b.classList.add('no');
  const c=document.createElement('canvas');c.width=c.height=10;c.getContext('2d').drawImage(q.ic,0,0);b.appendChild(c);
  const n=document.createElement('span');n.className='sn';n.textContent=q.n;b.appendChild(n);
  const t=document.createElement('span');t.className='tag';t.textContent=q.sold?'SOLD':q.price+' G';b.appendChild(t);
  b.addEventListener('click',()=>{au();sfx('uiTap');SHS=i;const q2=r.goods[i];shSay(q2.sold?pick1(MERL.sold):`${q2.n}. ${q2.d}. ${q2.price} 금화일세.`);shopRender();});box.appendChild(b);});
 const q=r.goods[SHS],bb=$('shBuy');bb.setAttribute('aria-disabled',!q||q.sold||(!TEST&&(G.gold||0)<q.price)||(q.k==='heal'&&P.hp>=S.maxhp)?'true':'false');bb.textContent=q&&!q.sold?`구매 ${q.price} G`:'구매';}
function shopBuy(){au();const r=G.mer;if(!r)return;const q=r.goods[SHS];if(!q){sfx('uiLock');shSay('물건을 먼저 골라 보게.');return;}if(q.sold){sfx('uiLock');shSay(pick1(MERL.sold));return;}
 if(q.k==='heal'&&P.hp>=S.maxhp){sfx('uiLock');shSay(pick1(MERL.full));return;}if(!TEST&&(G.gold||0)<q.price){sfx('uiLock');shSay(pick1(MERL.poor));return;}
 if(!TEST){G.gold-=q.price;achBump('spent',q.price);}q.sold=1;sfx('coin');sfx('uiItem');shSay(pick1(MERL.buy));
 if(q.k==='heal'){const v=Math.round(S.maxhp*q.v);P.hp=Math.min(S.maxhp,P.hp+v);addTxt(P.x,P.y,50,'+'+v,'#7dffa8',1);sfx('heal');}
 else if(q.k==='hb'){const h=HBUF.find(x=>x.id===q.id);hbApply(h);itemToast({ic:h.ic,n:h.n,d:h.d},'ITEM');G.flash=Math.max(G.flash,.25);for(let i=0;i<14;i++)addP({kind:'tw',x:P.x+rnd(-.4,.4),y:P.y,z:rnd(10,50),vx:0,vy:0,vz:rnd(30,70),g:0,dur:.6,s:2.4,c:'255,214,110'});}
 else{if(S.items.length>=3){$('shop').hidden=true;G.state='play';gainItem(q.id);return;}gainItem(q.id);}
 shopRender();if(!$('shop').hidden)$('itT').hidden=true;}
function openShop(){const r=G.mer;if(!r)return;G.state='shop';touchAtk=mouseAtk=false;joy=null;roles.clear();P.vx=P.vy=0;sfx('uiOpen');SHS=-1;
 const im=$('shMer');im.className=NPCF.mer?'':'px';im.src=NPCF.mer||pxPort('mer');shopRender();$('shop').hidden=false;shSay(r.met?pick1(MERL.tip):pick1(MERL.hi)+' '+(Math.random()<.6?pick1(MERL.tip):''));r.met=1;}
$('shBuy').addEventListener('click',shopBuy);
// 대화창 누르기
$('talk').addEventListener('click',e=>{e.preventDefault();au();tkNext();});
addEventListener('keydown',e=>{if(TK.on&&(e.code==='Space'||e.code==='Enter'||e.code==='KeyJ'||e.code==='KeyZ')){e.preventDefault();tkNext();}});
// 매 프레임
function q32Frame(dt){tkTick(dt);bubTick(dt);shTick(dt);if(G.map&&G.state==='play'){storyTick(dt);tutTick(dt);trialTick(dt);}faiTick(dt);trLabel();}

// ===== 32차 이어서: 도트 프롤로그(스프라이트 스태킹) — 첫 시작·튜토리얼 다시 때 튜토리얼 앞에 =====
const PRO={on:false,t:0,i:0,a:0,c:null,g:null,W:0,H:0,st:[],pt:[],bat:[],sky:{},ao:null,sv:null,cap:-1,beat:0,bolt:0};
const PROS=[[3.8,'천 년 전, 북쪽 왕국 아르덴.'],[3.8,'검은 역병과 마물이 왕국을 덮쳤다.'],[4.2,'왕 벨리안은 지하의 심연과 계약했다.'],[4.2,'왕은 불사를 얻었고, 성은 저주에 잠겼다.'],[5,'왕의 친우 아우렐은 요정 루미와 성으로 향했다.']];
function proHx(a,b,c){let n=(a*73856093^b*19349663^c*83492791)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;}
function proModels(){if(SS.M.pkeep)return;
 const keep=cur=>(x,y,z)=>{const dx=x-19.5,dy=y-19.5,r=Math.hypot(dx,dy),n=proHx(x>>1,y>>1,z>>1),an=Math.atan2(dy,dx);
  if(z<24){const R=19-z*.2+Math.sin(an*5+z*.35)*1.3+Math.sin(an*11-z*.6)*.7-n*1.4;if(r>R)return null;
   if(z>=22)return cur?(n>.55?'#4a2e5a':'#5a3a6a'):(n>.55?'#3e5a4e':'#4e6e56');
   if(cur&&(proHx(x,y,z)>.9||Math.abs(Math.sin(an*7+z*.5))<.08))return n>.4?'#c87aff':'#9a4aff';
   return n>.66?'#6e6a86':n>.33?'#5c5874':'#4a4662';}
  const st=()=>{if(z%4===0)return '#6e6a86';return proHx(x,y,z)>.8?'#8a86a2':((x+y+(z>>2))&1?'#a29ebc':'#9894b2');},win=cur?'#ff6ad0':'#ffd27a';
  // 네 모서리 탑
  for(const[tx,ty]of[[9.5,9.5],[29.5,9.5],[9.5,29.5],[29.5,29.5]]){const ex=x-tx,ey=y-ty,rr=Math.hypot(ex,ey);
   if(z<=46&&rr<=3.4){if(z>=45&&rr>2.3)return ((Math.round(Math.atan2(ey,ex)*3)&1)?null:st());if(z>=45)return null;if(rr>2.5&&(z%9===3||z%9===4)&&(Math.round(Math.atan2(ey,ex)/(Math.PI/2)+.5)&1))return win;return st();}
   const R2=3.9-(z-47)*.38;if(z>=47&&z<=56&&rr<=R2)return cur?(rr>R2-.9?'#6a2a7a':'#4a1a5a'):(rr>R2-.9?'#4e4c96':'#3a3878');
   if(z>=57&&z<=59&&rr<.7)return '#ffd27a';}
  // 성벽
  const wx=Math.abs(dy)>=9&&Math.abs(dy)<=11&&Math.abs(dx)<=10,wy=Math.abs(dx)>=9&&Math.abs(dx)<=11&&Math.abs(dy)<=10;
  if((wx||wy)&&z<=38){if(z>=37)return ((x+y)&1)?null:st();if(z===31&&((wx?x:y)%5===0))return win;return st();}
  // 본성
  if(Math.abs(dx)<=5.5&&Math.abs(dy)<=5.5&&z<=49){if(z>=48)return (Math.abs(dx)>4.6||Math.abs(dy)>4.6)?(((x+y)&1)?null:st()):null;
   if((Math.abs(dx)>4.6||Math.abs(dy)>4.6)&&(z%7===2||z%7===3)&&((x+y)%3===0))return win;return st();}
  if(r<=3&&z>49&&z<=54)return (z===52&&(Math.round(an*2)&1))?win:st();
  const R3=3.7-(z-55)*.7;if(z>=55&&r<=R3)return cur?'#7a2a8a':'#5a58a8';
  return null;};
 SS.make('pkeep',40,40,60,keep(false),{vs:1/13,ao:.35});SS.make('pkeepC',40,40,60,keep(true),{vs:1/13,ao:.35});
 SS.make('pheart',17,17,20,(x,y,z)=>{const dx=x-8,dy=y-8,k=Math.abs(dx)/8+Math.abs(dy)/8+Math.abs(z-9.5)/10;if(k>1)return null;if(k<.42)return proHx(x,y,z)>.7?'#ffe8ff':'#ffb8f4';
  return k>.86?(((dx>0)^(dy>0)^(z>9))?'#5a1a9a':'#7a2ac8'):(((dx>0)^(z>9))?'#b25aff':'#d896ff');},{vs:1/8,ao:.2});}
const PKING=['k...y.y.y...k','.k..yyyyy..k.','..k..kkk..k..','...kkkkkkk...','....kkkkk....','....kkkkk....','...kkkkkkk...','...kkkkkkk...','..kkkkkkkkk..','..kkkkkkkkk..','.kkkkkkkkkkk.','.kkk.....kkk.'];
function proSize(){const iw=innerWidth,ih=innerHeight,s=Math.max(1.5,Math.min(iw/200,ih/260)),w=Math.round(iw/s),h=Math.round(ih/s);
 if(w===PRO.W&&h===PRO.H)return;PRO.W=w;PRO.H=h;PRO.c.width=w;PRO.c.height=h;PRO.g=PRO.c.getContext('2d');PRO.g.imageSmoothingEnabled=false;PRO.sky={};
 PRO.st=[];for(let i=0;i<w*h/260;i++)PRO.st.push({x:Math.random()*w|0,y:Math.random()*h*.62|0,b:Math.random(),p:Math.random()*TAU});}
// 하늘: 줄마다 색 + 바이어 디더(캐시)
function proSky(key,cols){const k=key+PRO.W+'x'+PRO.H;let c=PRO.sky[k];if(c)return c;c=document.createElement('canvas');c.width=PRO.W;c.height=PRO.H;const x=c.getContext('2d'),id=x.createImageData(PRO.W,PRO.H),d=id.data,n=cols.length-1;
 const BY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],cc=cols.map(h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
 for(let y=0;y<PRO.H;y++){const f=Math.min(n-.001,y/PRO.H*n*1.15),i=f|0,fr=f-i;for(let xx=0;xx<PRO.W;xx++){const q=cc[(fr*16>BY[(y&3)*4+(xx&3)])?i+1:i],p=(y*PRO.W+xx)*4;d[p]=q[0];d[p+1]=q[1];d[p+2]=q[2];d[p+3]=255;}}
 x.putImageData(id,0,0);return PRO.sky[k]=c;}
function proStars(g,a,col){for(const s of PRO.st){const v=.45+.55*Math.sin(PRO.a*2.2+s.p);if(v<.2)continue;g.globalAlpha=v*a;g.fillStyle=s.b>.85?'#fff3c8':col;g.fillRect(s.x,s.y,1,1);if(s.b>.94&&v>.8){g.fillRect(s.x-1,s.y,3,1);g.fillRect(s.x,s.y-1,1,3);}}g.globalAlpha=1;}
function proMoon(g,x,y,r,c1,c2){for(let j=-r;j<=r;j++){const w=Math.round(Math.sqrt(r*r-j*j));g.fillStyle=c1;g.fillRect(x-w,y+j,w*2+1,1);g.fillStyle=c2;const s=Math.round(w*.55);g.fillRect(x+w-s,y+j,s,1);}
 g.fillStyle=c2;g.fillRect(x-3,y-2,2,2);g.fillRect(x+1,y+3,3,2);g.fillRect(x-4,y+4,1,1);}
function proHills(g,base,amp,fr,col,ph){g.fillStyle=col;for(let x=0;x<PRO.W;x++){const y=base-amp*(.55+.3*Math.sin(x*fr+ph)+.15*Math.sin(x*fr*2.7+ph*1.7));g.fillRect(x,Math.round(y),1,PRO.H-Math.round(y));}}
function proFog(g,y0,col,sp){g.fillStyle=col;for(let i=0;i<5;i++){const y=y0+i*6,o=(PRO.a*sp*(i%2?1:-1)+i*37)%PRO.W;for(let x=-PRO.W;x<PRO.W*2;x+=46){const xx=Math.round(x+o),w=24+(i*7)%13;g.fillRect(xx,y,w,2);g.fillRect(xx+4,y-1,w-8,1);}}}
function proKeep(g,id,yaw,a,cy){const f=SS.frame(SS.M[id],yaw),X=Math.round(PRO.W/2-f.ax),Y=Math.round((cy==null?PRO.H*.15:cy));g.globalAlpha=a;g.drawImage(f.c,X,Y);g.globalAlpha=1;return{x:PRO.W/2,top:Y,base:Y+f.ay,h:f.c.height};}
function proGlow(g,x,y,r,col,a){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col.replace('A',a));gr.addColorStop(1,col.replace('A',0));g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}
function proBits(g,bits,x,y,map,s){for(let j=0;j<bits.length;j++)for(let i=0;i<bits[j].length;i++){const c=map[bits[j][i]];if(c){g.fillStyle=c;g.fillRect(x+i*s,y+j*s,s,s);}}}
function proParts(g,dt){for(const p of PRO.pt){p.x+=p.vx*dt;p.y+=p.vy*dt;p.l-=dt;}PRO.pt=PRO.pt.filter(p=>p.l>0);for(const p of PRO.pt){g.globalAlpha=Math.min(1,p.l*2);g.fillStyle=p.c;g.fillRect(Math.round(p.x),Math.round(p.y),p.s,p.s);}g.globalAlpha=1;}
function proAur(g,x,y,dt,run,face){const P0=PRO.ap||(PRO.ap={x:0,y:0,z:0,vx:0,vy:0,face:0,st:'idle',t:0,runP:0,scarf:[],inv:0});P0.st=run?'run':'idle';P0.vx=run?2.4:0;P0.vy=0;P0.t+=dt;if(run)P0.runP+=dt*11;P0.face=face;
 let o=PRO.ao;if(!o){o=PRO.ao=document.createElement('canvas');o.width=96;o.height=96;}const og=o.getContext('2d');og.setTransform(1,0,0,1,0,0);og.clearRect(0,0,96,96);
 const sg=SEL.g;SEL.g='m';SPAL=CLEAN?chrPal():null;HBX=null;SPT.g=og;SPT.x=48;SPT.y=86;const tt=T;
 try{sprite(0,0,()=>withChr(P0,()=>drawKnight(P0,knightPose(P0),PK)));}catch(e){}finally{SPT.g=null;SPAL=null;SEL.g=sg;}
 g.drawImage(o,Math.round(x-96),Math.round(y-172),192,192);}
function proLumi(g,x,y){const fl=Math.floor(PRO.a*14)%2;proGlow(g,x,y,14,'rgba(170,255,230,A)',.55);g.fillStyle='#e8fff6';g.fillRect(x-1,y-1,3,3);g.fillStyle='#9affe0';g.fillRect(x,y-2,1,1);
 g.fillStyle='rgba(200,255,240,.85)';if(fl){g.fillRect(x-4,y-3,3,2);g.fillRect(x+2,y-3,3,2);}else{g.fillRect(x-4,y-1,3,1);g.fillRect(x+2,y-1,3,1);}
 if(Math.random()<.5)PRO.pt.push({x:x+Math.random()*4-2,y:y+2,vx:(Math.random()-.5)*6,vy:6+Math.random()*8,l:.6,s:1,c:'#c8fff0'});}
function proBolt(g,x0,y0,x1,y1){const pts=[[x0,y0]];let x=x0;for(let i=1;i<9;i++){const t=i/9;x=x0+(x1-x0)*t+(Math.random()-.5)*16;pts.push([x,y0+(y1-y0)*t]);}pts.push([x1,y1]);
 for(const[w,c]of[[3,'rgba(200,120,255,.7)'],[1,'#ffffff']]){g.fillStyle=c;for(let i=0;i<pts.length-1;i++){const[a,b]=pts[i],[c2,d]=pts[i+1],n=Math.ceil(Math.abs(d-b));for(let k=0;k<=n;k++){const t=k/n;g.fillRect(Math.round(a+(c2-a)*t)-(w>>1),Math.round(b+(d-b)*t),w,1);}}}}
function proDraw(dt){const g=PRO.g,W2=PRO.W,H2=PRO.H,i=PRO.i,t=PRO.t,yaw=-.5+PRO.a*.07;g.setTransform(1,0,0,1,0,0);
 if(i===0||i===1){const k=i===1?Math.min(1,t/1.5):0;g.drawImage(proSky('n',['#0b0a26','#1c1a4a','#38306a','#6a4a7a','#b0707a']),0,0);if(k>0){g.globalAlpha=k;g.drawImage(proSky('p',['#0c0608','#2a0e14','#4a1a1a','#6a2a1e','#8a3a1e']),0,0);g.globalAlpha=1;}
  proStars(g,1-k*.8,'#cfd6ff');proMoon(g,Math.round(W2*.78),Math.round(H2*.12),Math.max(6,W2*.045|0),k>.5?'#e8b090':'#f6efd8',k>.5?'#b87a6a':'#cfc6e0');
  proHills(g,H2*.62,H2*.08,.03,'#241e44',PRO.a*.05);proGlow(g,W2/2,H2*.4,W2*.45,k>.4?'rgba(255,120,60,A)':'rgba(255,210,140,A)',.16+.06*Math.sin(PRO.a*3));
  const kp=proKeep(g,'pkeep',yaw,1);proHills(g,H2*.86,H2*.06,.05,'#171230',2+PRO.a*.08);proFog(g,H2*.7,'rgba(190,180,230,.10)',6);proHills(g,H2*.98,H2*.05,.08,'#0e0a1e',5);
  if(i===1){if(PRO.bat.length<26&&Math.random()<dt*12)PRO.bat.push({x:Math.random()<.5?-6:W2+6,y:H2*(.1+Math.random()*.35),s:.6+Math.random()*.6});
   for(const b of PRO.bat){const tx=W2/2,ty=kp.top+kp.h*.3;b.x+=(tx-b.x)*dt*.35*b.s+Math.sin(PRO.a*4+b.y)*dt*12;b.y+=(ty-b.y)*dt*.25*b.s+Math.cos(PRO.a*5+b.x)*dt*8;const f=Math.floor(PRO.a*12+b.y)%2;g.fillStyle='#0a0408';const X=Math.round(b.x),Y=Math.round(b.y);
    if(f){g.fillRect(X-2,Y-1,1,1);g.fillRect(X+2,Y-1,1,1);g.fillRect(X-1,Y,3,1);}else{g.fillRect(X-2,Y,5,1);g.fillRect(X,Y+1,1,1);}g.fillStyle='#ff4040';g.fillRect(X,Y,1,1);}
   // 검은 구름
   g.fillStyle='rgba(10,4,8,.85)';for(let c=0;c<5;c++){const cx=((c*67+PRO.a*(8+c*3))%(W2+80))-40,cy=H2*(.08+c*.05),rw=26+c*5,rh=6+c%3*2;for(let y=-rh;y<=rh;y++){const w=Math.round(rw*Math.sqrt(1-(y*y)/(rh*rh)));for(let x=-w;x<=w;x+=1)if(Math.abs(y)<rh*.5||((x+y)&1))g.fillRect(Math.round(cx+x),Math.round(cy+y),1,1);}}}
 }else if(i===2){g.drawImage(proSky('c',['#05030c','#120824','#22103a','#160a28','#05030c']),0,0);
  // 동굴 벽
  g.fillStyle='#0a0614';for(let x=0;x<W2;x++){const top=H2*.12+Math.sin(x*.09)*6+Math.sin(x*.27)*3,bt=H2*.8+Math.sin(x*.07+1)*5;g.fillRect(x,0,1,Math.round(top));g.fillRect(x,Math.round(bt),1,H2);}
  for(let x=0;x<W2;x+=7){const l=4+((x*13)%9);g.fillRect(x,H2*.12,2,l);}
  const pul=1+.06*Math.max(0,Math.sin(PRO.a*7))*(Math.sin(PRO.a*3.5)>0?1:.4),hx0=W2/2,hy0=H2*.42;
  g.globalCompositeOperation='lighter';for(let r=0;r<10;r++){const a=PRO.a*.6+r*TAU/10;g.strokeStyle='rgba(170,80,255,.10)';g.lineWidth=3;g.beginPath();g.moveTo(hx0,hy0);g.lineTo(hx0+Math.cos(a)*W2,hy0+Math.sin(a)*W2);g.stroke();}
  proGlow(g,hx0,hy0,W2*.4*pul,'rgba(190,90,255,A)',.5);g.globalCompositeOperation='source-over';
  const f=SS.frame(SS.M.pheart,PRO.a*1.2),sw=Math.round(f.c.width*pul),sh=Math.round(f.c.height*pul);g.drawImage(f.c,Math.round(hx0-f.ax*pul),Math.round(hy0-f.ay*pul+Math.sin(PRO.a*2)*2),sw,sh);
  // 핏줄처럼 번지는 보라 금
  g.fillStyle='#9a3aff';for(let v=0;v<7;v++){let x=hx0,y=H2*.8;const ln=Math.min(1,t/2.4)*H2*.3;for(let s=0;s<ln;s+=2){x+=Math.sin(v*2.1+s*.13)*1.2+(v-3)*.25;y=H2*.8-s*.2;g.fillRect(Math.round(x+(v-3)*10),Math.round(H2*.8+s*.05),1,1);}}
  if(Math.random()<dt*30)PRO.pt.push({x:hx0+(Math.random()-.5)*W2*.6,y:H2*.8,vx:0,vy:-(10+Math.random()*20),l:2,s:1,c:Math.random()<.5?'#c87aff':'#ff9aee'});
  const ks=W2>H2?2:3,kx=Math.round(hx0-PKING[0].length*ks/2),ky=Math.round(H2*.8-PKING.length*ks-1);for(const[ox,oy]of[[-1,0],[1,0],[0,-1]])proBits(g,PKING,kx+ox,ky+oy,{k:'#a050ff',y:'#a050ff'},ks);proBits(g,PKING,kx,ky,{k:'#120818',y:'#ffd27a'},ks);
  PRO.beat-=dt;if(PRO.beat<=0){PRO.beat=.95;sfx('uBeat');}
 }else if(i===3){const k=Math.min(1,t/1.2);g.drawImage(proSky('p',['#0c0608','#2a0e14','#4a1a1a','#6a2a1e','#8a3a1e']),0,0);g.globalAlpha=k;g.drawImage(proSky('u',['#0a0418','#2a0c3e','#4a1660','#7a2a80','#b04a8a']),0,0);g.globalAlpha=1;
  proStars(g,.35,'#e0b0ff');proMoon(g,Math.round(W2*.78),Math.round(H2*.12),Math.max(6,W2*.045|0),'#e8a0e0','#a05ab0');proHills(g,H2*.62,H2*.08,.03,'#1e0e2e',PRO.a*.05);
  g.globalCompositeOperation='lighter';proGlow(g,W2/2,H2*.42,W2*.55,'rgba(200,70,255,A)',.22+.1*Math.sin(PRO.a*4));g.globalCompositeOperation='source-over';
  proKeep(g,'pkeep',yaw,1-k);const kp=proKeep(g,'pkeepC',yaw,k);
  if(Math.random()<dt*40)PRO.pt.push({x:W2/2+(Math.random()-.5)*W2*.7,y:kp.base+Math.random()*10,vx:(Math.random()-.5)*6,vy:-(12+Math.random()*26),l:2.4,s:Math.random()<.2?2:1,c:Math.random()<.5?'#c87aff':'#ff7ad8'});
  proHills(g,H2*.86,H2*.06,.05,'#150a22',2+PRO.a*.08);proFog(g,H2*.7,'rgba(200,120,255,.12)',9);proHills(g,H2*.98,H2*.05,.08,'#0a0614',5);
  PRO.bolt-=dt;if(PRO.bolt<=0&&t>.4){PRO.bolt=1.3+Math.random()*.6;PRO.fl=.5;PRO.bx=W2*(.2+Math.random()*.6);sfx('bQuake');}
  if(PRO.fl>.3)proBolt(g,PRO.bx,0,W2/2+(Math.random()-.5)*20,kp.top+kp.h*.25);
 }else if(i===4){g.drawImage(proSky('u',['#0a0418','#2a0c3e','#4a1660','#7a2a80','#b04a8a']),0,0);proStars(g,.5,'#e0b0ff');
  g.globalCompositeOperation='lighter';proGlow(g,W2/2,H2*.3,W2*.4,'rgba(200,70,255,A)',.2);g.globalCompositeOperation='source-over';
  const kp=proKeep(g,'pkeepC',yaw,1,-H2*.03);proHills(g,H2*.5,H2*.06,.04,'#1a0c28',1);proFog(g,H2*.46,'rgba(200,130,255,.12)',7);
  // 앞 언덕 + 돌길
  g.fillStyle='#120a1c';for(let x=0;x<W2;x++){const y=H2*.74-Math.sin(x/W2*Math.PI)*H2*.06;g.fillRect(x,Math.round(y),1,H2);}
  g.fillStyle='#2a2040';for(let x=-((PRO.a*10)|0)%14;x<W2;x+=14){const y=Math.round(H2*.765+((x*7)&3));g.fillRect(x,y,8,2);g.fillRect(x+1,y-1,6,1);}
  g.fillStyle='#24183a';for(let x=3;x<W2;x+=9){const y=Math.round(H2*.74-Math.sin(x/W2*Math.PI)*H2*.06);g.fillRect(x,y-2,1,2);g.fillRect(x+2,y-3,1,3);}
  const run=t<2.6,ax=run?W2*(-.1+.6*t/2.6):W2*.5,ay=H2*.76;proAur(g,ax,ay,dt,run,run?-.55:(t<3.1?-.9:-Math.PI/2));
  const lx=ax+14+Math.sin(PRO.a*3)*6,ly=ay-58+Math.sin(PRO.a*4.3)*4;proLumi(g,Math.round(lx),Math.round(ly));
 }
 proParts(g,dt);
 if(PRO.fl>0){g.fillStyle='rgba(255,240,255,'+(PRO.fl*.55)+')';g.fillRect(0,0,W2,H2);PRO.fl=Math.max(0,PRO.fl-dt*2.6);}
 const L=PROS[i][0],fi=Math.min(1,t/.45),fo=i===PROS.length-1?Math.min(1,Math.max(0,(L-t)/.7)):Math.min(1,Math.max(0,(L-t)/.35));if(fi*fo<1){g.fillStyle='rgba(5,3,10,'+(1-fi*fo)+')';g.fillRect(0,0,W2,H2);}
 // 위아래 영화 띠
 const bh=Math.round(H2*.07);g.fillStyle='#05030a';g.fillRect(0,0,W2,bh);g.fillRect(0,H2-bh,W2,bh);}
function proFrame(dt){if(!PRO.on)return;proSize();PRO.t+=dt;PRO.a+=dt;if(PRO.t>=PROS[PRO.i][0]){if(PRO.i>=PROS.length-1){proEnd();return;}PRO.i++;PRO.t=0;PRO.pt.length=0;PRO.bat.length=0;}
 if(PRO.cap!==PRO.i){PRO.cap=PRO.i;const c=$('proCap');c.classList.remove('on');c.textContent=PROS[PRO.i][1];void c.offsetWidth;c.classList.add('on');}
 if(PRO.t>PROS[PRO.i][0]-.4)$('proCap').classList.remove('on');proDraw(dt);}
function proStart(){au();for(const id of['title','csel','smap','dead','clear','choose','shop','settings'])$(id).hidden=true;proModels();
 PRO.sv={g:SEL.g};CH=Object.assign({},ANC);PK=Object.assign({},PKB,HAIR.m,CH.pal,OUTF.ancient.pal,CH.hair.m,{helm:false});[GE,GEW,GWG]=gearMake('sword',3,3);
 PRO.c=$('proC');PRO.W=0;proSize();PRO.on=true;PRO.t=0;PRO.a=0;PRO.i=0;PRO.cap=-1;PRO.pt=[];PRO.bat=[];PRO.beat=0;PRO.bolt=0;PRO.fl=0;$('pro').hidden=false;G.state='pro';playBgm('over');}
function proEnd(){if(!PRO.on)return;PRO.on=false;$('pro').hidden=true;$('proCap').classList.remove('on');SEL.g=PRO.sv?PRO.sv.g:SEL.g;startTut();}
function proNext(){if(!PRO.on)return;if(PRO.i>=PROS.length-1){proEnd();return;}PRO.i++;PRO.t=0;PRO.pt.length=0;PRO.bat.length=0;sfx('uiTap');}
$('proC').addEventListener('pointerdown',e=>{e.preventDefault();proNext();});$('proCap').addEventListener('pointerdown',e=>{e.preventDefault();proNext();});
$('proSkip').addEventListener('click',e=>{e.stopPropagation();sfx('uiTap');proEnd();});
addEventListener('keydown',e=>{if(PRO.on&&(e.code==='Space'||e.code==='Enter'||e.code==='KeyJ')){e.preventDefault();proNext();}if(PRO.on&&e.code==='Escape')proEnd();});
// ===== 34차: 스테이지 4·5(무너진 회랑·왕실 무기고) =====
// ===== 34차: 스테이지 4 무너진 회랑(hall) · 스테이지 5 왕실 무기고(armory) =====
// 회랑: 금 간 청회 대리석·녹 얼룩·찢어진 근위 융단·쓰러진 기둥·녹슨 갑옷 더미·무너진 천장 틈 빛줄기·떨어지는 먼지
// 무기고: 리벳 박힌 쇠 바닥·그을음·쇳물 도랑(밟으면 화상)·용광로·모루·무기 선반·불티
const S4C={rust:'214,120,70',teal:'150,200,210',ember:'255,140,60'};
function floor34(TH,m,wx,wy,tx,ty,fx,fy,i,j,hash,DX){const n1=hash(i+7,j*3);
 if(TH==='hall'){const s=1.5,sx_=Math.floor(wx/s),oy=(sx_&1)*.75,sy_=Math.floor((wy+oy)/s),gx=wx/s-sx_,gy=(wy+oy)/s-sy_,hv=hash(sx_+40,sy_+91);
  let c=hv<.33?[96,108,116]:hv<.66?[86,98,108]:[104,114,120];if(n1>.993)c=[150,160,166];else if(n1<.008)c=[60,68,78];
  if(gx<.025||gy<.025)c=[54,60,70];else if(gx>.98||gy>.98)c=[120,130,136];
  if(hv>.45){const a=hv*9,ux=Math.cos(a),uy=Math.sin(a),u=(gx-.5)*ux+(gy-.5)*uy,v=-(gx-.5)*uy+(gy-.5)*ux,w=Math.sin(u*14+hv*20)*.035;if(Math.abs(v-w)<.018&&Math.abs(u)<.42)c=[40,44,54];}
  const rn=Math.sin(wx*.9+Math.sin(wy*.7)*2)+Math.sin(wy*1.13-wx*.4)*.8+hash(Math.floor(wx/3),Math.floor(wy/3))*.6;if(rn>1.75){const k=Math.min(1,(rn-1.75)*3)*.45;c=[c[0]*(1-k)+150*k,c[1]*(1-k)+80*k,c[2]*(1-k)+50*k];if(n1>.86)c=[176,96,56];}
  if(m.carpet&&(!m.reg||inReg(m.reg[m.reg.length-1],wx,wy))){const cd=Math.abs(wx-DX),tear=hash(Math.floor(wy*2),77)<.24;if(cd<.95&&!tear){c=cd>.84?[176,140,70]:cd>.76?[40,30,36]:(n1<.5?[110,34,44]:[98,30,40]);if(cd<.5&&Math.abs(((wy+.3)%2)-1)<.12)c=[176,140,70];}}
  return c;}
 let c=((tx+ty)&1)?[62,54,58]:[56,48,52];const hv=hash(tx+5,ty+3);if(hv<.2)c=[50,42,46];
 if(n1>.99)c=[96,86,88];else if(n1<.04)c=[36,30,34];
 if(fx<.03||fy<.03)c=[82,72,74];else if(fx>.97||fy>.97)c=[30,24,28];
 const rv=(a,b)=>Math.hypot(fx-a,fy-b)<.05;if(rv(.12,.12)||rv(.88,.12)||rv(.12,.88)||rv(.88,.88))c=[150,136,130];
 const sn=Math.sin(wx*1.7+Math.sin(wy*1.3)*1.8)+Math.sin(wy*2.1+wx*.6)*.7;if(sn>1.3)c=c.map(z=>z*.72);
 if(hv>.86&&Math.abs(fy-.5)<.03&&fx>.15&&fx<.85)c=[200,96,40];
 for(const L of m.lava||[]){if(wy>L.y-L.w&&wy<L.y+L.w&&wx>L.x0&&wx<L.x1){const k=Math.abs(wy-L.y)/L.w;c=k>.8?[60,40,36]:k>.6?[150,60,30]:n1<.5?[255,150,50]:[240,110,40];if(k<.3&&n1>.9)c=[255,230,140];}}
 return c;}
function decor34(m,fdAdd,fl){const{w,h}=m,area=m.reg?m.reg.reduce((a,r)=>a+(r.x1-r.x0+1)*(r.y1-r.y0+1),0):w*h;
 const put=(k,n,d)=>{for(let i=0,c=0;i<n*8&&c<n;i++){const x=rnd(1,w-1),y=rnd(1,h-1);if(!fl(x,y)||m.props.some(q=>Math.hypot(q.x-x,q.y-y)<d+q.r)||m.dec.some(q=>Math.hypot(q.x-x,q.y-y)<d)||(m.start&&Math.hypot(m.start.x-x,m.start.y-y)<1.2))continue;m.dec.push({k,x,y,yaw:rnd(0,TAU)});c++;}};
 if(m.theme==='hall'){m.carpet=1;put('rubble',Math.round(area/14)+2,.5);
  const R0=m.reg?m.reg[0]:{x0:1,x1:w-2,y0:1,y1:h-2};m.amb.shafts=[0,1].map(i=>({x:lerp(R0.x0,R0.x1+1,(i+.5+rnd(-.25,.25))/2),y:rnd(R0.y0+1.5,R0.y1),w:rnd(.7,1.2),ph:rnd(0,9)}));}
 else{put('scrap',Math.round(area/16)+2,.5);m.lava=[];if(!m.boss&&m.reg){for(const r of m.reg){const n=Math.max(1,Math.round((r.x1-r.x0+1)*(r.y1-r.y0+1)/45));for(let k=0,tr=0;k<n&&tr<40;tr++){const len=rnd(2.5,4.5),x0=rnd(r.x0+.6,r.x1+1-.6-len),y=Math.floor(rnd(r.y0+1.5,r.y1-.5))+.5;
   let ok=x0>r.x0;for(let x=x0;ok&&x<=x0+len;x+=.25){if(!fl(x,y)||m.props.some(q=>Math.hypot(q.x-x,q.y-y)<q.r+.45))ok=false;}if(!ok||(m.start&&Math.abs(m.start.y-y)<1.5)||Math.abs(y-(m.door.y+1.5))<1.2)continue;if(m.lava.some(L=>Math.abs(L.y-y)<1.5&&L.x1>x0-1&&L.x0<x0+len+1))continue;m.lava.push({x0,x1:x0+len,y,w:.24});k++;}}}}}
function lavaTick(dt){const m=G.map;if(!m||!m.lava||!m.lava.length||P.st==='dead'||P.z>3)return;P.lvT=(P.lvT||0)-dt;
 for(const L of m.lava)if(P.y>L.y-L.w-.06&&P.y<L.y+L.w+.06&&P.x>L.x0&&P.x<L.x1){if(P.lvT<=0){P.lvT=.7;hurtPlayer(5*(1+.09*(G.room-1)),P.x,P.y-1,2);for(let i=0;i<6;i++)addP({kind:'tw',x:P.x+rnd(-.2,.2),y:P.y,z:rnd(2,12),vx:rnd(-.5,.5),vy:rnd(-.5,.5),vz:rnd(40,90),g:60,dur:.5,s:2,c:S4C.ember});}break;}}
function decorGround34(){const m=G.map;if(m.theme==='armory'&&m.lava&&m.lava.length){gpBegin(0);ctx.globalCompositeOperation='lighter';for(const L of m.lava){const pu=.5+.5*Math.sin(T*2.2+L.x0);ctx.fillStyle=`rgba(255,120,40,${.14+.1*pu})`;ctx.fillRect(L.x0,L.y-L.w*1.8,L.x1-L.x0,L.w*3.6);
   for(let k=0;k<3;k++){const x=L.x0+((T*.5+k*.37+L.x0)%1)*(L.x1-L.x0-.18);ctx.fillStyle='rgba(255,230,150,.5)';ctx.fillRect(x,L.y-.03,.18,.06);}}ctx.restore();}}
function decorLight34(){const m=G.map;
 if(m.theme==='hall'){for(const s of m.amb.shafts||[]){const[bx,by]=iso(s.x,s.y,0),a=.09+.03*Math.sin(T*.7+s.ph),w=s.w*TX,g=ctx.createLinearGradient(bx-40,by-280,bx,by);g.addColorStop(0,'rgba(220,235,240,0)');g.addColorStop(.6,`rgba(210,228,236,${a})`);g.addColorStop(1,`rgba(220,236,240,${a*1.5})`);
   ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(bx-40-w*.35,by-280);ctx.lineTo(bx-40+w*.35,by-280);ctx.lineTo(bx+w*.55,by);ctx.lineTo(bx-w*.55,by);ctx.closePath();ctx.fill();
   for(let k=0;k<4;k++){const q=(T*.12+k*.25+s.ph)%1,[px,py]=iso(s.x+Math.sin(k*3+T*.3)*.3,s.y,280*(1-q));ctx.fillStyle=`rgba(240,248,255,${.5*Math.sin(q*Math.PI)})`;ctx.fillRect(px-40*(1-q),py,1.4,1.4);}}}
 if(m.theme==='armory'){for(const q of m.props)if(q.k==='furnace'){const[sx,sy]=iso(q.x,q.y,22),r=70+Math.sin(T*7+q.x)*7,g=ctx.createRadialGradient(sx,sy,0,sx,sy,r);g.addColorStop(0,'rgba(255,140,50,.38)');g.addColorStop(1,'rgba(255,90,30,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,r,0,TAU);ctx.fill();}
  for(const L of m.lava||[]){const[sx,sy]=iso((L.x0+L.x1)/2,L.y,0),r=(L.x1-L.x0)*TX*.7,g=ctx.createRadialGradient(sx,sy,0,sx,sy,r);g.addColorStop(0,'rgba(255,120,40,.2)');g.addColorStop(1,'rgba(255,80,20,0)');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(sx,sy,r,r*.45,0,0,TAU);ctx.fill();}}}
function decorTick34(dt,rx,ry){const m=G.map;
 if(m.theme==='hall'){if(Math.random()<dt*3)addP({kind:'mote',x:rx(),y:ry(),z:rnd(20,90),vx:rnd(-.1,.1),vy:rnd(-.05,.05),vz:rnd(-6,-1),g:0,dur:rnd(2,3.2),s:rnd(1,1.5),c:Math.random()<.6?'210,220,226':S4C.rust});
  if(Math.random()<dt*.35){const x=rx(),y=ry();for(let i=0;i<5;i++)addP({kind:'mote',x:x+rnd(-.15,.15),y,z:rnd(150,210),vx:0,vy:0,vz:-rnd(90,130),g:0,dur:1.5,s:1.5,c:'180,186,190'});}}
 else{if(Math.random()<dt*5){const L=m.lava&&m.lava.length&&Math.random()<.5?m.lava[ri(0,m.lava.length-1)]:null;addP({kind:'mote',x:L?rnd(L.x0,L.x1):rx(),y:L?L.y:ry(),z:rnd(0,30),vx:rnd(-.2,.2),vy:rnd(-.1,.1),vz:rnd(20,50),g:0,dur:rnd(1,1.8),s:rnd(1.4,2.2),c:Math.random()<.6?S4C.ember:'255,210,120'});}
  for(const q of m.props)if(q.k==='furnace'&&Math.random()<dt*3)addP({kind:'mote',x:q.x+rnd(-.2,.2),y:q.y+.1,z:rnd(20,40),vx:rnd(-.2,.2),vy:rnd(.1,.4),vz:rnd(30,60),g:0,dur:.9,s:2,c:S4C.ember});}}
function drawWall34(win,tx,ty,L,yb){
 if(win==='h'){const a=L(.3),b=L(.7),top=yb-48,sw=Math.sin(T*1.2+tx)*1.4;ctx.fillStyle='#5a4a3a';ctx.fillRect(a-3,top-1,b-a+6,2);ctx.fillStyle='#8a5a34';ctx.fillRect(a-3,top+1,b-a+6,1);
  ctx.fillStyle='#5c1a2a';ctx.beginPath();ctx.moveTo(a,top+2);ctx.lineTo(b,top+2);ctx.lineTo(b+sw,yb-22);ctx.lineTo(b-3+sw,yb-26);ctx.lineTo((a+b)/2+sw,yb-16);ctx.lineTo(a+4+sw,yb-28);ctx.lineTo(a+sw,yb-20);ctx.closePath();ctx.fill();
  ctx.fillStyle='#7a2434';ctx.fillRect(a+2,top+2,b-a-4,14);ctx.fillStyle='#b08a4a';const cx=(a+b)/2+sw*.3,cy=top+10;ctx.fillRect(cx-1,cy-5,2,10);ctx.fillRect(cx-4,cy-2,8,2);ctx.fillStyle='#2a1a24';ctx.fillRect(a+3,top+18,2,3);ctx.fillRect(b-6,top+22,3,2);}
 else if(win==='x'){const cx=L(.5),top=yb-46;ctx.strokeStyle='#1e2228';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(cx-2,top);ctx.lineTo(cx+3,top+9);ctx.lineTo(cx-1,top+17);ctx.lineTo(cx+4,top+26);ctx.lineTo(cx,yb-12);ctx.stroke();
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgba(190,230,240,${.35+.2*Math.sin(T*1.5+tx)})`;ctx.lineWidth=1;ctx.stroke();ctx.restore();ctx.fillStyle='#6e7a84';for(let k=0;k<3;k++)ctx.fillRect(cx-6+k*5,yb-11+(k%2),2,1);}
 else if(win==='o'){const a=L(.16),b=L(.84),top=yb-44;ctx.fillStyle='#3a2418';ctx.fillRect(a,top,b-a,2.4);ctx.fillRect(a,yb-18,b-a,2.4);
  for(let k=0;k<4;k++){const x=lerp(a+3,b-3,k/3),t=(tx+k)%3;
   if(t===0){ctx.fillStyle='#c4cce6';ctx.fillRect(x-1,top+2,2,24);ctx.fillStyle='#e6ecf7';ctx.fillRect(x-1,top+2,1,22);ctx.fillStyle='#e8bb55';ctx.fillRect(x-3,top+24,6,1.6);ctx.fillStyle='#6a3a18';ctx.fillRect(x-.8,top+25,1.6,4);}
   else if(t===1){ctx.fillStyle='#7a5636';ctx.fillRect(x-.6,top-4,1.2,32);ctx.fillStyle='#b9c4de';ctx.beginPath();ctx.moveTo(x,top-9);ctx.lineTo(x+2.4,top-3);ctx.lineTo(x-2.4,top-3);ctx.fill();}
   else{ctx.fillStyle='#7a5636';ctx.fillRect(x-.6,top+4,1.2,24);ctx.fillStyle='#8a94b8';ctx.fillRect(x-3.5,top+2,7,5);ctx.fillStyle='#5d6590';ctx.fillRect(x-3.5,top+6,7,1);}}}
 else if(win==='u'){const a=L(.22),b=L(.78),top=yb-36,cx=(a+b)/2,rr=(b-a)/2;ctx.fillStyle='#2a1a1a';ctx.beginPath();ctx.moveTo(a-2,yb-8);ctx.lineTo(a-2,top+rr);ctx.arc(cx,top+rr,rr+2,Math.PI,0);ctx.lineTo(b+2,yb-8);ctx.closePath();ctx.fill();
  const pu=.6+.4*Math.sin(T*3+tx*2),g=ctx.createLinearGradient(0,top,0,yb-8);g.addColorStop(0,`rgb(255,${120+60*pu|0},40)`);g.addColorStop(1,'#ffe08a');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(a,yb-9);ctx.lineTo(a,top+rr);ctx.arc(cx,top+rr,rr,Math.PI,0);ctx.lineTo(b,yb-9);ctx.closePath();ctx.fill();
  ctx.fillStyle='#3a2418';for(let k=0;k<4;k++)ctx.fillRect(a+1+k*(b-a-2)/4,yb-13,(b-a)/4-2,3);ctx.fillStyle='#5a4a46';ctx.fillRect(a-4,top-6,b-a+8,4);}}
(function(){const M=SS.make.bind(SS),hh=(x,y,z)=>((x*73+y*151+z*37)%11)/11;
 M('rarmor',12,12,9,(x,y,z)=>{const dx=x-5.5,dy=y-5.5,r=Math.hypot(dx,dy*1.2);if(z<=2&&r<=5.4-z*.4)return (x+y+z)%4?(r>3.6?'#6a4a3a':'#8a6248'):'#b0703c';if(z>=3&&z<=6&&Math.hypot(dx-1,dy)<=3-(z-3)*.35)return z===6?'#9aa2b0':(x+z)%3?'#7a6a62':'#b07040';
  if(z>=3&&z<=4&&dx<-2&&Math.abs(dy)<1.2)return '#c4cce6';if(z>=7&&Math.hypot(dx-1,dy)<=1.8-(z-7)*.6)return '#8a5a3a';return null;},{vs:1/15});
 M('fpillar',15,9,8,(x,y,z)=>{const r=Math.hypot(y-4,z-3.8),R=3.8-(x%4===0?.4:0)-(x>12?hh(x,y,z)*1.6:0);if(r>R)return null;if(r>R-.9)return x%4===0?'#5e6a74':(Math.floor(Math.atan2(z-3.8,y-4)*3)&1)?'#a8b4bc':'#8e9aa4';return '#6e7a84';},{vs:1/14});
 M('rubble',8,8,3,(x,y,z)=>{const r=Math.hypot(x-3.5,y-3.5);if(r>3.6-z*1.1)return null;return (x*7+y*3+z)%5?'#7c8892':'#a8b4bc';},{vs:1/18});
 M('anvil',14,9,11,(x,y,z)=>{const dx=x-6.5,dy=y-4;if(z<=4)return Math.abs(dx)<=3.4-z*.3&&Math.abs(dy)<=3.4-z*.3?(z<2?'#5a3a24':'#7a5636'):null;if(z<=6)return Math.abs(dx)<=1.6&&Math.abs(dy)<=1.6?'#3b3e62':null;
  if(dx>6.5-(9-z)*1.6)return null;return Math.abs(dx)<=6.4&&Math.abs(dy)<=2.4?(z===10?'#93a0c4':'#4a5078'):null;},{vs:1/15});
 M('wrack',16,6,18,(x,y,z)=>{if((x<=1||x>=14)&&y>=2&&y<=3)return z<17?'#6a3a18':'#a8642a';if((z===6||z===14)&&y>=2&&y<=3)return '#8f5424';
  const k=[4,7,10,12].indexOf(x);if(k>=0&&y===2&&z>=2&&z<=16){if(k===1)return z>14?'#b9c4de':'#7a5636';return z<=4?(k===3?'#3a2430':'#e8bb55'):z>=15?'#ffffff':'#c4cce6';}return null;},{vs:1/16});
 M('furnace',14,14,22,(x,y,z)=>{const dx=x-6.5,dy=y-6.5,r=Math.hypot(dx,dy);if(r>6.2-Math.max(0,z-14)*.55)return null;if(z>=20)return r<2.2?'#2a1a1a':'#4e3e3a';
  if(dx>4&&Math.abs(dy)<2.6&&z>=3&&z<=8)return z>=7?'#ffb050':Math.abs(dy)<1.2?'#ffe08a':'#ff8a3a';if(z===9||z===16)return '#3a2a28';return ((Math.floor(z/2)+Math.floor(Math.atan2(dy,dx)*3))&1)?'#7a5a4e':'#6a4a40';},{vs:1/15});
 M('scrap',9,9,3,(x,y,z)=>{const r=Math.hypot(x-4,y-4);if(r>3.8-z)return null;return (x+y*3)%4===0?'#c4cce6':(x*5+y)%3?'#4a4450':'#6e5a52';},{vs:1/18});})();

// ----- 34차 몬스터 -----
// 회랑: rguard 녹슨 근위병(앞 방패로 일반 공격 막음·미늘창 휩쓸기·3연 찌르기) · wraith 떠도는 갑옷 망령(사라졌다 곁에 나타나 베기)
//       rslime 녹 슬라임(착지 자리에 녹 웅덩이 = 느려짐) · sentry 석상 파수꾼(뿌리박은 포탑, 천천히 돌아 돌창·5갈래, 가까우면 받침 충격)
// 무기고: lsword 살아 있는 검(맴돌다 꿰뚫는 돌진 → 바닥에 꽂혀 멈춤) · ember 불티 정령(불똥 3연발, 죽으면 터짐)
//       mgolem 쇳물 골렘(내려찍기 → 쇳물 웅덩이, 멀면 쇳물 덩이 던지기) · fhammer 화염 망치병(내려찍기 + 앞으로 불길, 망치 부메랑)
Object.assign(EB,{rguard:{hp:80,r:.34,spd:1.6,mass:2.2,poise:1,ml:1},wraith:{hp:34,r:.28,spd:2.6,mass:.9,poise:0},rslime:{hp:34,r:.3,spd:1.9,mass:1,poise:0},sentry:{hp:64,r:.32,spd:0,mass:99,poise:1,root:1},
 lsword:{hp:26,r:.24,spd:3.2,mass:.6,poise:0},ember:{hp:24,r:.24,spd:2.4,mass:.5,poise:0},mgolem:{hp:112,r:.4,spd:1.2,mass:3.2,poise:1,ml:1},fhammer:{hp:70,r:.33,spd:1.9,mass:1.8,poise:1,ml:1}});
Object.assign(HBH,{rguard:54,wraith:62,rslime:34,sentry:60,lsword:50,ember:48,mgolem:62,fhammer:52});
Object.assign(ROSTER,{hall:{sw:['wraith','rslime','rslime'],ml:['rguard'],rg:['sentry','sentry','wraith']},armory:{sw:['lsword','ember','lsword'],ml:['mgolem','fhammer'],rg:['ember','ember','fhammer']}});
Object.assign(PROPK,{hall:[['rarmor','rarmor','fpillar','plinth','crate','barrel'],['fpillar','rarmor','plinth','rarmor']],armory:[['wrack','anvil','furnace','crate','barrel','wrack'],['anvil','furnace','wrack','anvil']]});
Object.assign(PROPR,{rarmor:.32,fpillar:.42,anvil:.32,wrack:.3,furnace:.42});Object.assign(PROPHP,{fpillar:1e9,anvil:1e9,furnace:1e9,wrack:2});Object.assign(PROPC,{rarmor:['#8a6248','#9aa2b0'],wrack:['#6a3a18','#c4cce6']});
Object.assign(THEME,{hall:{wall:['#8a96a0','#66727c','#46505a'],low:['#7c8892','#5e6a74','#424c56'],pil:['#9aa6ae','#76828c','#525e68'],style:'brick'},armory:{wall:['#6e5e58','#4e403c','#30282a'],low:['#625450','#463a38','#2c2426'],pil:['#7a6a62','#584a46','#3a302e'],style:'brick'}});
// 적 탄(돌창·불똥) / 바닥 장판(녹 웅덩이 느려짐·쇳물 화상)
function eBolt(x,y,z,a,v,dmg,kind){const b=bfn({x,y,z,a,kind,dmg,r:.15,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1.6,
 u:(b,dt)=>{b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.kind==='fire'&&Math.random()<.8)addP({kind:'mote',x:b.x,y:b.y,z:b.z,vx:0,vy:0,vz:rnd(5,20),g:0,dur:.3,s:2,c:S4C.ember});
  if(solid(b.x,b.y)){b.life=0;sparks(b.x,b.y,b.z,4,b.kind==='fire'?'255,150,60':'200,200,210');return;}
  if(Math.hypot(b.x-P.x,b.y-P.y)<b.r+P.r&&P.z<40&&hurtPlayer(b.dmg,b.x-b.vx*.1,b.y-b.vy*.1,4))b.life=0;}});
 b.L=L=>L.push({d:b.y,f:()=>{const[sx,sy]=iso(b.x,b.y,b.z),[dx,dy]=scrDir(b.a);
  if(b.kind==='spear'){const t=[sx+dx*12,sy+dy*6],h=[sx-dx*12,sy-dy*6];ln(h,t,3.6,'#2a1a24');ln(h,t,2,'#9aa4ae');el(t[0],t[1],2.4,1.7,'#e0e8ee');}
  else{ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(sx,sy,0,sx,sy,7);g.addColorStop(0,'rgba(255,236,160,.95)');g.addColorStop(.45,'rgba(255,120,40,.65)');g.addColorStop(1,'rgba(255,60,20,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,7,0,TAU);ctx.fill();ctx.restore();}}});return b;}
function eZone(x,y,R,dur,kind,dmg){bfn({x,y,life:dur,
 u:(b,dt)=>{if(Math.hypot(P.x-x,P.y-y)<R+P.r*.3&&P.z<8){if(kind==='rust')P.slwT=T+.25;else{b.tk=(b.tk||0)-dt;if(b.tk<=0){b.tk=.6;hurtPlayer(dmg,x,y,1);}}}
  if(kind==='molt'&&Math.random()<dt*6)addP({kind:'mote',x:x+rnd(-R,R)*.7,y:y+rnd(-R,R)*.5,z:2,vx:0,vy:0,vz:rnd(20,40),g:0,dur:.6,s:1.8,c:S4C.ember});},
 g:b=>{const k=Math.min(1,b.t/.2)*Math.min(1,b.life/.5);if(k<=0)return;gpBegin(0);ctx.globalAlpha=k;
  if(kind==='rust'){ctx.fillStyle='rgba(112,56,32,.6)';ctx.beginPath();ctx.ellipse(x,y,R,R*.8,0,0,TAU);ctx.fill();ctx.fillStyle='rgba(176,104,56,.55)';ctx.beginPath();ctx.ellipse(x-R*.2,y-R*.15,R*.42,R*.22,0,0,TAU);ctx.fill();ctx.fillStyle='rgba(220,150,90,.5)';ctx.fillRect(x+R*.2,y+R*.1,.08,.05);}
  else{ctx.globalCompositeOperation='lighter';const pu=.7+.3*Math.sin(T*6+x);ctx.fillStyle=`rgba(255,100,30,${.5*pu})`;ctx.beginPath();ctx.ellipse(x,y,R,R*.8,0,0,TAU);ctx.fill();ctx.fillStyle=`rgba(255,220,120,${.55*pu})`;ctx.beginPath();ctx.ellipse(x,y,R*.5,R*.38,0,0,TAU);ctx.fill();}
  ctx.restore();}});}
// 직선 판정(찌르기·불길 줄)
function hitLine(e,a,len,w){const dx=P.x-e.x,dy=P.y-e.y,u=dx*Math.cos(a)+dy*Math.sin(a),v=Math.abs(-dx*Math.sin(a)+dy*Math.cos(a));return u>-.2&&u<len+P.r&&v<w+P.r&&P.z<30;}
function emberBoom(x,y,dm){addTG({type:'circle',x,y,r:1.25,dur:.5,done:()=>{sfx('slam');G.shake=Math.max(G.shake,3);FX.push({k:'ring',x,y,R:1.25,t:0,dur:.3,c:'255,170,80'});
 for(let i=0;i<16;i++){const a=rnd(0,TAU),v=rnd(1,3.4);addP({kind:'mote',x,y,z:rnd(6,20),vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:rnd(20,80),g:60,dur:rnd(.4,.7),s:rnd(2,3),c:Math.random()<.5?S4C.ember:'255,220,120'});}
 if(Math.hypot(P.x-x,P.y-y)<1.25+P.r&&P.z<24)hurtPlayer(9*dm,x,y,6);}});}
const UPD34={
 rguard(e,dt,d,toP,ux,uy,canA,pAlive){
  if(e.st==='chase'){e.face+=angD(e.face,toP)*Math.min(1,dt*4);if(!pAlive)steer(e,0,0,0,dt);else if(d>1.5||!e.see)steer(e,ux,uy,e.spd,dt);else steer(e,-uy*e.strafe*.4,ux*e.strafe*.4,.6,dt);
   if(e.cd<=0&&canA){if(d<2.1){e.st='wind';e.t=0;e.face=toP;e.tg=addTG({type:'sector',x:e.x,y:e.y,face:toP,r:2.35,arc:1.45,dur:.55,own:e,wk:1});}
    else if(d<3.7){e.st='thW';e.t=0;e.face=toP;e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:3.4,w:.55,dur:.48,own:e});}}}
  else if(e.st==='wind'){enemyFric(e,dt,12);if(e.t>=.55){killTG(e);e.st='swing';e.t=0;e.did=false;sfx('swingC');FX.push({k:'slash',own:e,x:e.x,y:e.y,z:20,face:e.face,h0:1.5,h1:-1.5,e0:.1,e1:.1,R:2.2,t:0,act:.12,dur:.14,col:'214,140,90'});}}
  else if(e.st==='swing'){enemyFric(e,dt,8);if(!e.did&&e.t>=.06){e.did=true;if(inSector(P.x,P.y,e.x,e.y,e.face,2.35,1.45,P.r))hurtPlayer(12*e.dm,e.x,e.y,7);}if(e.t>=.2){e.st='rec';e.t=0;}}
  else if(e.st==='thW'){enemyFric(e,dt,12);if(e.t>=.48){killTG(e);e.st='thr';e.t=0;e.thN=0;}}
  else if(e.st==='thr'){enemyFric(e,dt,10);if(e.thN<3&&e.t>=e.thN*.15){e.thN++;sfx('eswing');e.vx+=Math.cos(e.face)*2;e.vy+=Math.sin(e.face)*2;
    FX.push({k:'ring',x:e.x+Math.cos(e.face)*2.2,y:e.y+Math.sin(e.face)*2.2,R:.35,t:0,dur:.14,c:'214,150,100'});if(hitLine(e,e.face,3.4,.3))hurtPlayer(7*e.dm,e.x,e.y,4);}
   if(e.t>=.55){e.st='rec';e.t=0;}}
  else if(e.st==='rec'){enemyFric(e,dt,9);if(e.t>=.65){e.st='chase';e.cd=rnd(1,1.6);}}},
 wraith(e,dt,d,toP,ux,uy,canA,pAlive){e.z=Math.max(e.z,0);
  const puff=()=>{for(let i=0;i<9;i++)addP({kind:'mote',x:e.x+rnd(-.3,.3),y:e.y+rnd(-.1,.1),z:rnd(14,50),vx:rnd(-.3,.3),vy:0,vz:rnd(10,40),g:0,dur:.55,s:2.2,c:S4C.teal});},
   cut=a=>{e.st='wind';e.t=0;e.face=a;e.tg=addTG({type:'sector',x:e.x,y:e.y,face:a,r:1.7,arc:1.1,dur:.42,own:e});};
  if(e.st==='chase'){e.face+=angD(e.face,toP)*Math.min(1,dt*6);if(!pAlive)steer(e,0,0,0,dt);else if(d>1.8||!e.see)steer(e,ux,uy,e.spd,dt,4);else steer(e,-uy*e.strafe,ux*e.strafe,e.spd*.6,dt,4);
   if(Math.random()<dt*.5)e.strafe*=-1;
   if(e.cd<=0&&canA&&d<6.5){if(d<1.6)cut(toP);else{e.st='fade';e.t=0;sfx('dash');puff();}}}
  else if(e.st==='fade'){e.vx=e.vy=0;e.hide=e.t>.22;if(e.t>=.5){let x=e.x,y=e.y;for(let i=0;i<12;i++){const a=rnd(0,TAU),X=P.x+Math.cos(a)*1.35,Y=P.y+Math.sin(a)*1.35;if(walkable(X,Y,e.r)){x=X;y=Y;break;}}
    e.x=x;e.y=y;e.hide=false;puff();cut(Math.atan2(P.y-e.y,P.x-e.x));}}
  else if(e.st==='wind'){enemyFric(e,dt,12);if(e.t>=.42){killTG(e);e.st='swing';e.t=0;e.did=false;e.vx=Math.cos(e.face)*5;e.vy=Math.sin(e.face)*5;sfx('eswing');FX.push({k:'slash',own:e,x:e.x,y:e.y,z:24,face:e.face,over:1,e0:2.3,e1:-.4,R:1.5,t:0,act:.08,dur:.1,col:'150,225,235'});}}
  else if(e.st==='swing'){enemyFric(e,dt,8);if(!e.did&&e.t>=.04){e.did=true;if(inSector(P.x,P.y,e.x,e.y,e.face,1.7,1.1,P.r))hurtPlayer(10*e.dm,e.x,e.y,5);}if(e.t>=.16){e.st='rec';e.t=0;}}
  else if(e.st==='rec'){enemyFric(e,dt,6);if(e.t>=.6){e.st='chase';e.cd=rnd(1.4,2.2);}}
  if(e.st!=='fade')e.hide=false;},
 sentry(e,dt,d,toP,ux,uy,canA,pAlive){e.vx=e.vy=0;
  if(e.st==='chase'){e.face+=clamp(angD(e.face,toP),-dt*1.5,dt*1.5);
   if(e.cd<=0&&canA){if(d<1.9){e.st='spW';e.t=0;e.tg=addTG({type:'circle',x:e.x,y:e.y,r:1.75,dur:.5,own:e});}
    else if(d<9&&Math.abs(angD(e.face,toP))<.45){e.st='wind';e.t=0;e.shN=(e.shN||0)+1;const o=e.shN%3===0?[-.36,-.18,0,.18,.36]:[0];e.sho=o;e.tgs=o.map(q=>addTG({type:'line',x:e.x,y:e.y,face:e.face+q,len:8.5,w:.24,dur:.55,own:e}));}}}
  else if(e.st==='wind'){if(e.t>=.55){(e.tgs||[]).forEach(g=>g.dead=true);e.tgs=null;e.st='rec';e.t=0;sfx('throw');for(const q of e.sho||[0])eBolt(e.x+Math.cos(e.face+q)*.4,e.y+Math.sin(e.face+q)*.4,36,e.face+q,11,8*e.dm,'spear');}}
  else if(e.st==='spW'){if(e.t>=.5){killTG(e);e.st='rec';e.t=0;sfx('slam');G.shake=Math.max(G.shake,3);FX.push({k:'ring',x:e.x,y:e.y,R:1.75,t:0,dur:.3,c:'200,210,220'});debris(e.x,e.y,10);dust(e.x,e.y,8,1.6);
    if(Math.hypot(P.x-e.x,P.y-e.y)<1.75+P.r&&P.z<20)hurtPlayer(11*e.dm,e.x,e.y,8);}}
  else if(e.st==='rec'){if(e.t>=.75){e.st='chase';e.cd=rnd(1.6,2.4);}}
  if(e.st!=='wind'&&e.tgs){e.tgs.forEach(g=>g.dead=true);e.tgs=null;}},
 lsword(e,dt,d,toP,ux,uy,canA,pAlive){e.spin=(e.spin||0)+dt*(e.st==='stuck'?0:e.st==='rec'?14:5);
  if(e.st==='chase'){e.face=toP;e.oa=(e.oa==null?Math.atan2(-uy,-ux):e.oa)+dt*1.1*e.strafe;
   if(!e.see||!pAlive)steer(e,ux,uy,e.spd,dt,5);else{const tx=P.x+Math.cos(e.oa)*3,ty=P.y+Math.sin(e.oa)*3,ax=tx-e.x,ay=ty-e.y,l=Math.hypot(ax,ay)||1;steer(e,ax/l,ay/l,e.spd*Math.min(1,l/.8+.3),dt,5);}
   if(e.cd<=0&&canA&&d<5.2){e.st='wind';e.t=0;e.face=toP;e.dl=Math.min(6,d+2);e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:e.dl,w:.45,dur:.45,own:e});}}
  else if(e.st==='wind'){enemyFric(e,dt,12);if(e.t>=.45){killTG(e);e.st='dash';e.t=0;e.did=false;sfx('eswing');}}
  else if(e.st==='dash'){e.vx=Math.cos(e.face)*14;e.vy=Math.sin(e.face)*14;addP({kind:'mote',x:e.x,y:e.y,z:24,vx:0,vy:0,vz:0,g:0,dur:.22,s:2.4,c:'220,230,255'});
   if(!e.did&&Math.hypot(P.x-e.x,P.y-e.y)<e.r+P.r+.15){e.did=true;hurtPlayer(9*e.dm,e.x,e.y,5);}
   if(e.t>=e.dl/14||solid(e.x+Math.cos(e.face)*.4,e.y+Math.sin(e.face)*.4)){e.st='stuck';e.t=0;e.vx=e.vy=0;sfx('land');dust(e.x,e.y,5,.9);sparks(e.x,e.y,4,4,'230,230,255');}}
  else if(e.st==='stuck'){e.vx=e.vy=0;if(e.t>=.95){e.st='rec';e.t=0;}}
  else if(e.st==='rec'){enemyFric(e,dt,6);if(e.t>=.35){e.st='chase';e.cd=rnd(1.2,1.9);}}},
 ember(e,dt,d,toP,ux,uy,canA,pAlive){e.z=Math.max(e.z,0);
  if(e.st==='chase'){e.face=toP;if(!pAlive)steer(e,0,0,0,dt);else if(!e.see)steer(e,ux,uy,e.spd,dt);else if(d<3.4)steer(e,-ux,-uy,e.spd,dt);else if(d>6.2)steer(e,ux,uy,e.spd,dt);else steer(e,-uy*e.strafe,ux*e.strafe,e.spd*.55,dt);
   if(Math.random()<dt*.5)e.strafe*=-1;
   if(e.cd<=0&&canA&&d<8){e.st='wind';e.t=0;e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:7,w:.28,dur:.45,own:e});}}
  else if(e.st==='wind'){enemyFric(e,dt,12);if(e.t>=.45){killTG(e);e.st='shoot';e.t=0;e.shN=0;}}
  else if(e.st==='shoot'){enemyFric(e,dt,12);if(e.shN<3&&e.t>=e.shN*.13){e.shN++;sfx('orb');eBolt(e.x,e.y,26,Math.atan2(P.y-e.y,P.x-e.x)+rnd(-.08,.08),8.5,6*e.dm,'fire');}if(e.t>=.5){e.st='rec';e.t=0;}}
  else if(e.st==='rec'){enemyFric(e,dt,8);if(e.t>=.5){e.st='chase';e.cd=rnd(1.6,2.4);}}},
 mgolem(e,dt,d,toP,ux,uy,canA,pAlive){
  if(e.st==='chase'){e.face+=angD(e.face,toP)*Math.min(1,dt*3);if(!pAlive)steer(e,0,0,0,dt);else if(d>1.4||!e.see)steer(e,ux,uy,e.spd,dt);else steer(e,0,0,0,dt);
   if(Math.random()<dt*2)addP({kind:'mote',x:e.x+rnd(-.3,.3),y:e.y,z:rnd(14,30),vx:0,vy:0,vz:-30,g:120,dur:.5,s:2,c:S4C.ember});
   if(e.cd<=0&&canA){if(d<2.3){e.st='wind';e.t=0;e.face=toP;e.sx=e.x+Math.cos(toP)*.9;e.sy=e.y+Math.sin(toP)*.9;e.tg=addTG({type:'circle',x:e.sx,y:e.sy,r:1.5,dur:.66,own:e});}
    else if(d<7&&Math.random()<dt*1.4){e.st='spit';e.t=0;e.face=toP;e.sx=P.x;e.sy=P.y;e.tg=addTG({type:'circle',x:P.x,y:P.y,r:1,dur:.75});}}}
  else if(e.st==='wind'){enemyFric(e,dt,14);if(e.t>=.66){killTG(e);e.st='rec';e.t=0;sfx('slam');G.shake=Math.max(G.shake,5);FX.push({k:'ring',x:e.sx,y:e.sy,R:1.5,t:0,dur:.3,c:'255,160,70'});debris(e.sx,e.sy,8);
    if(Math.hypot(P.x-e.sx,P.y-e.sy)<1.5+P.r&&P.z<20)hurtPlayer(14*e.dm,e.x,e.y,9);eZone(e.sx,e.sy,1.05,3.5,'molt',4*e.dm);}}
  else if(e.st==='spit'){enemyFric(e,dt,14);if(e.t>=.3&&!e.thr){e.thr=1;sfx('throw');const x0=e.x,y0=e.y,x1=e.sx,y1=e.sy,TT=.45;
    const b=bfn({x:x0,y:y0,z:40,life:TT,u:(b)=>{const k=Math.min(1,b.t/TT);b.x=lerp(x0,x1,k);b.y=lerp(y0,y1,k);b.z=40*(1-k)+60*Math.sin(k*Math.PI);if(k>=1&&!b.hit){b.hit=1;b.life=0;sfx('land');FX.push({k:'ring',x:x1,y:y1,R:1,t:0,dur:.25,c:'255,150,60'});
      if(Math.hypot(P.x-x1,P.y-y1)<1+P.r&&P.z<20)hurtPlayer(9*e.dm,x1,y1,5);eZone(x1,y1,.85,3,'molt',3.5*e.dm);}}});
    b.L=L=>L.push({d:b.y,f:()=>{const[sx,sy]=iso(b.x,b.y,b.z);el(sx,sy,5,4.4,'#ff8a3a');el(sx-1,sy-1,2.6,2.2,'#ffe08a');}});}
   if(e.t>=.75){killTG(e);e.thr=0;e.st='rec';e.t=0;}}
  else if(e.st==='rec'){enemyFric(e,dt,9);if(e.t>=.9){e.st='chase';e.cd=rnd(1.6,2.4);}}},
 fhammer(e,dt,d,toP,ux,uy,canA,pAlive){
  if(e.st==='chase'){e.face+=angD(e.face,toP)*Math.min(1,dt*6);if(!pAlive)steer(e,0,0,0,dt);else if(d>1.3||!e.see)steer(e,ux,uy,e.spd,dt);else steer(e,0,0,0,dt);
   if(e.cd<=0&&canA){if(d<1.8){e.st='wind';e.t=0;e.face=toP;e.tg=addTG({type:'sector',x:e.x,y:e.y,face:toP,r:1.7,arc:.9,dur:.5,own:e,wk:1});}
    else if(d<6.5){e.st='thW';e.t=0;e.face=toP;e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:6,w:.5,dur:.5,own:e});}}}
  else if(e.st==='wind'){enemyFric(e,dt,12);if(e.t>=.5){killTG(e);e.st='swing';e.t=0;e.did=false;sfx('swingC');}}
  else if(e.st==='swing'){enemyFric(e,dt,10);if(!e.did&&e.t>=.06){e.did=true;G.shake=Math.max(G.shake,3);if(inSector(P.x,P.y,e.x,e.y,e.face,1.7,.9,P.r))hurtPlayer(12*e.dm,e.x,e.y,7);
     const a=e.face,ox=e.x,oy=e.y;for(let i=1;i<=3;i++){const x=ox+Math.cos(a)*(.9+i*.8),y=oy+Math.sin(a)*(.9+i*.8);bfn({x,y,life:.09*i+.3,u:b=>{if(b.t>=.09*i&&!b.f){b.f=1;if(solid(x,y))return;FX.push({k:'ring',x,y,R:.55,t:0,dur:.22,c:'255,150,60'});
       for(let k=0;k<6;k++)addP({kind:'mote',x:x+rnd(-.2,.2),y,z:rnd(2,10),vx:rnd(-.3,.3),vy:rnd(-.3,.3),vz:rnd(40,90),g:40,dur:.45,s:2.4,c:Math.random()<.5?S4C.ember:'255,220,120'});if(Math.hypot(P.x-x,P.y-y)<.6+P.r&&P.z<20)hurtPlayer(6*e.dm,x,y,3);}}});}}
   if(e.t>=.3){e.st='rec';e.t=0;}}
  else if(e.st==='thW'){enemyFric(e,dt,12);if(e.t>=.5){killTG(e);e.st='throw';e.t=0;e.hm=1;sfx('throw');const a=e.face,TT=1.1;
    const b=bfn({x:e.x,y:e.y,z:24,life:TT,hk:0,u:(b,dt)=>{if(e.dead){b.life=0;return;}const k=Math.min(1,b.t/TT),dd=6*Math.sin(Math.PI*k);b.x=e.x+Math.cos(a)*dd;b.y=e.y+Math.sin(a)*dd;b.hk-=dt;
      if(Math.random()<.8)addP({kind:'mote',x:b.x,y:b.y,z:24,vx:0,vy:0,vz:rnd(10,30),g:0,dur:.3,s:2.2,c:S4C.ember});
      if(b.hk<=0&&Math.hypot(P.x-b.x,P.y-b.y)<.45+P.r&&P.z<40&&hurtPlayer(8*e.dm,b.x,b.y,5))b.hk=.4;if(k>=1){b.life=0;e.hm=0;}}});
    b.L=L=>L.push({d:b.y,f:()=>{const[sx,sy]=iso(b.x,b.y,b.z),r=T*20,c=Math.cos(r),s=Math.sin(r);ln([sx-c*8,sy-s*8],[sx+c*8,sy+s*8],2.6,'#4a3424');ctx.save();ctx.translate(sx+c*7,sy+s*7);ctx.rotate(r);ctx.fillStyle='#4a4450';ctx.fillRect(-4,-6,8,12);ctx.fillStyle='#ff8a3a';ctx.fillRect(2,-5,2,10);ctx.restore();}});}}
  else if(e.st==='throw'){enemyFric(e,dt,10);if(e.t>=1.15){e.hm=0;e.st='rec';e.t=0;}}
  else if(e.st==='rec'){enemyFric(e,dt,9);if(e.t>=.6){e.st='chase';e.cd=rnd(1.2,1.8);}}}};
// --- 그림 ---
function drawRguard(e){const[gx,gy]=iso(e.x,e.y,0),[fsx,fsy]=scrDir(e.face),sp=scrDir(e.face+Math.PI/2),walk=Math.hypot(e.vx,e.vy)>.3?1:0,ph=T*6.5+e.seed,st=e.st;
 let lean=0,arm=0,thr=0;const jx=e.stun>0?Math.sin(T*60)*1.3:0;if(st==='wind'){lean=-3;arm=1;}else if(st==='swing'){lean=6;arm=-1;}else if(st==='thW'){lean=-2;thr=-.4;}else if(st==='thr'){thr=Math.sin(((e.t%.15)/.15)*Math.PI);lean=4*thr;}
 const bx=gx+fsx*lean+jx,by=gy-e.z-16-(walk?Math.abs(Math.sin(ph))*1.3:Math.sin(T*2+e.seed)*.5)+fsy*lean*.5,hx=bx+fsx,hy=by-14;
 for(const s of[1,-1]){const w_=Math.sin(ph+(s>0?0:Math.PI))*2.4*walk;ln([bx+sp[0]*s*4,by+6],[gx+sp[0]*s*4+fsx*w_,gy-e.z-1],4.2,'#3a2a26');el(gx+sp[0]*s*4+fsx*w_,gy-e.z-1,4,2.6,'#5a3e30');}
 const hb=()=>{const a=e.face+(arm>0?1.8:arm<0?-1.1:thr?0:.6),[ax,ay]=scrDir(a),h=[bx+sp[0]*7+fsx*thr*9,by-3+fsy*thr*4-(arm>0?10:0)],b0=[h[0]-ax*10,h[1]-ay*5],t=[h[0]+ax*28,h[1]+ay*14-(arm>0?10:0)];
  ln(b0,t,3.6,'#2a1a24');ln(b0,t,2,'#7a5636');const[px,py]=scrDir(a+Math.PI/2),q=[lerp(h[0],t[0],.8),lerp(h[1],t[1],.8)];
  ctx.fillStyle=CO||'#8a6248';ctx.beginPath();ctx.moveTo(q[0],q[1]);ctx.lineTo(q[0]+px*7,q[1]+py*4-2);ctx.lineTo(q[0]+px*6+ax*5,q[1]+py*3+ay*3);ctx.lineTo(t[0],t[1]);ctx.closePath();ctx.fill();
  if(!CO){ctx.strokeStyle='#c4cce6';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(q[0]+px*7,q[1]+py*4-2);ctx.lineTo(q[0]+px*6+ax*5,q[1]+py*3+ay*3);ctx.stroke();}ln(t,[t[0]+ax*6,t[1]+ay*3],2.2,'#b9c4de');};
 const sh=()=>{const sx=bx+fsx*6-sp[0]*7,sy=by+2+fsy*3-sp[1]*3;ctx.fillStyle=CO||'#2a1a24';ctx.beginPath();ctx.moveTo(sx-6,sy-10);ctx.lineTo(sx+6,sy-10);ctx.lineTo(sx+6,sy+4);ctx.lineTo(sx,sy+10);ctx.lineTo(sx-6,sy+4);ctx.closePath();ctx.fill();
  if(!CO){ctx.fillStyle='#6a3a2a';ctx.beginPath();ctx.moveTo(sx-4.6,sy-8.6);ctx.lineTo(sx+4.6,sy-8.6);ctx.lineTo(sx+4.6,sy+3.4);ctx.lineTo(sx,sy+8.4);ctx.lineTo(sx-4.6,sy+3.4);ctx.closePath();ctx.fill();ctx.fillStyle='#b0703c';ctx.fillRect(sx-.8,sy-8,1.6,15);ctx.fillRect(sx-4,sy-3,8,1.6);ctx.fillStyle='#d89a5a';ctx.fillRect(sx-3.5,sy-7.5,1.5,3);el(sx+2,sy+3,1.6,1.2,'#8a4a2a');}};
 const back=fsy<-.2;if(back){hb();sh();}
 el(bx,by,11,11.5,grad(bx-7,by-8,bx+7,by+9,'#a08672','#3a2a26'));
 if(!CO){ctx.fillStyle='#6a1e2a';ctx.beginPath();ctx.moveTo(bx-5,by-4);ctx.lineTo(bx+5,by-4);ctx.lineTo(bx+4,by+12);ctx.lineTo(bx+1,by+9);ctx.lineTo(bx-1,by+13);ctx.lineTo(bx-4,by+10);ctx.closePath();ctx.fill();ctx.fillStyle='#b08a4a';ctx.fillRect(bx-.8,by-3,1.6,6);ctx.fillRect(bx-2.5,by-1.5,5,1.4);
  for(const[a,b,r]of[[-6,-2,2.2],[5,4,1.8],[-3,7,1.6]])el(bx+a,by+b,r,r*.8,'#b0703c');}
 for(const s of[1,-1])el(bx+sp[0]*s*9,by-7+sp[1]*s*3,5.6,4.4,grad(bx-4,by-12,bx+4,by-2,'#a8886a','#4a3426'));
 el(hx,hy,8,8.6,grad(hx-6,hy-6,hx+6,hy+6,'#b8a08a','#3a2a26'));
 if(!CO){if(fsy>-.4){const vx=hx+fsx*3,vy=hy+1+fsy;ctx.fillStyle='#14121f';ctx.fillRect(vx-5,vy-1.4,10,2.8);ctx.fillStyle=st==='wind'||st==='thW'?'#ff7a5a':'#ffb060';ctx.fillRect(vx-3,vy-.6,2,1.6);ctx.fillRect(vx+1,vy-.6,2,1.6);}
  ctx.fillStyle='#8a2434';ctx.beginPath();ctx.moveTo(hx-fsx*1,hy-8);ctx.quadraticCurveTo(hx-fsx*8,hy-15,hx-fsx*11-1,hy-5+Math.sin(T*4+e.seed));ctx.lineTo(hx-fsx*5,hy-6);ctx.lineTo(hx-fsx*9,hy-2);ctx.lineTo(hx-fsx*3,hy-5);ctx.fill();el(hx-2,hy-4,2,1.6,'#b0703c');}
 if(!back){sh();hb();}}
function drawWraith(e){if(e.hide)return;const fa=e.st==='fade'?Math.max(0,1-e.t/.22):1;if(fa<=0)return;const[gx,gy]=iso(e.x,e.y,0),[fsx,fsy]=scrDir(e.face),sp=scrDir(e.face+Math.PI/2),hov=10+Math.sin(T*2.6+e.seed)*3,bx=gx+(e.stun>0?Math.sin(T*60):0),by=gy-e.z-hov-18,st=e.st,ang=st==='wind'||st==='swing';
 ctx.save();ctx.globalAlpha*=fa*.9;
 ctx.fillStyle=CO||'#3a5c66';ctx.beginPath();ctx.moveTo(bx-9,by-2);ctx.quadraticCurveTo(bx-10,by+12,bx-fsx*6+Math.sin(T*5+e.seed)*3,by+21);ctx.lineTo(bx-2,by+12);ctx.lineTo(bx+2+Math.sin(T*4+e.seed)*2,by+19);ctx.lineTo(bx+5,by+11);ctx.quadraticCurveTo(bx+10,by+10,bx+9,by-2);ctx.closePath();ctx.fill();
 const sw=()=>{const a=e.face+(st==='wind'?1.9:st==='swing'?-1.2:.8),[ax,ay]=scrDir(a),h=[bx+sp[0]*7,by-1-(st==='wind'?8:0)],t=[h[0]+ax*20,h[1]+ay*10-(st==='wind'?10:0)];ln(h,t,3.6,'#1a2a30');ln(h,t,2,'#c4dce6');
  if(!CO){ctx.save();ctx.globalCompositeOperation='lighter';ln(h,t,1,'rgba(150,240,255,.8)');ctx.restore();}ln([h[0]-ax*3,h[1]-ay*1.5],[h[0]+ax*2,h[1]+ay],2.2,'#8a9aa0');};
 if(fsy<-.2)sw();
 el(bx,by,9,9.5,grad(bx-6,by-7,bx+6,by+8,'#a6c4cc','#2e4a54'));for(const s of[1,-1])el(bx+sp[0]*s*8,by-6+sp[1]*s*3,4.6,3.6,grad(bx-4,by-10,bx+4,by-2,'#b8d0d6','#3a5862'));
 const hx=bx+fsx,hy=by-12;el(hx,hy,6.6,7,grad(hx-5,hy-5,hx+5,hy+5,'#c4d8de','#3a5058'));
 if(!CO){ctx.save();ctx.globalCompositeOperation='lighter';el(bx+fsx*2,by-1,3,3.4,'rgba(120,230,255,.55)');if(fsy>-.4){ctx.fillStyle=ang?'#ff9aa0':'#9ff4ff';ctx.fillRect(hx+fsx*2-3.5,hy,2,1.6);ctx.fillRect(hx+fsx*2+1.5,hy,2,1.6);}ctx.restore();ctx.fillStyle='#14121f';if(fsy>-.4)ctx.fillRect(hx+fsx*2-4.5,hy+2.4,9,1);}
 if(fsy>=-.2)sw();ctx.restore();}
function drawSentry(e){const[gx,gy]=iso(e.x,e.y,0),[fsx,fsy]=scrDir(e.face),sp=scrDir(e.face+Math.PI/2),st=e.st,aim=st==='wind',sw=st==='spW',jx=sw?Math.sin(T*50)*.8:0,bx=gx+jx,by=gy-e.z-24;
 el(gx,gy-e.z-2,12,4.2,'#3a424e');ctx.fillStyle=CO||'#56606c';ctx.fillRect(gx-11,gy-e.z-11,22,9);ctx.fillStyle=CO||'#8a96a0';ctx.fillRect(gx-12,gy-e.z-13,24,3);
 if(!CO){ctx.fillStyle='#3e4652';ctx.fillRect(gx-7,gy-e.z-8,2,4);ctx.fillRect(gx+4,gy-e.z-9,2,5);if(sw){ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(150,220,255,.7)';ctx.fillRect(gx-8,gy-e.z-7,16,1);ctx.restore();}}
 const sp_=()=>{const h=[bx+sp[0]*7,by-3];if(aim){const[ax,ay]=scrDir(e.face),k=Math.min(1,e.t/.4),b0=[h[0]-ax*(8+6*k),h[1]-ay*(4+3*k)],t=[b0[0]+ax*30,b0[1]+ay*15];ln(b0,t,3.4,'#2a1a24');ln(b0,t,2,'#9aa4ae');el(t[0],t[1],2.6,1.8,'#e0e8ee');}
  else{ln([h[0],by+10],[h[0],by-28],3.4,'#2a1a24');ln([h[0],by+10],[h[0],by-28],2,'#9aa4ae');ctx.fillStyle=CO||'#e0e8ee';ctx.beginPath();ctx.moveTo(h[0],by-35);ctx.lineTo(h[0]+2.6,by-28);ctx.lineTo(h[0]-2.6,by-28);ctx.fill();}};
 if(fsy<-.2)sp_();
 el(bx,by,9,10.5,grad(bx-6,by-8,bx+6,by+9,'#b8c2ca','#56606c'));if(!CO){ctx.fillStyle='#7c8892';for(const k of[-4,0,4])ctx.fillRect(bx+k-.5,by,1,9);ctx.fillStyle='#3e4652';ctx.fillRect(bx-4,by-3,1,4);}
 for(const s of[1,-1])el(bx+sp[0]*s*8,by-6+sp[1]*s*3,4.4,3.6,grad(bx-4,by-10,bx+4,by-2,'#c4ced6','#6e7a84'));
 const hx=bx+fsx,hy=by-14;el(hx,hy,6,6.4,grad(hx-5,hy-5,hx+5,hy+5,'#c8d2da','#5e6a74'));ctx.fillStyle=CO||'#9aa6ae';ctx.beginPath();ctx.moveTo(hx-fsx*2,hy-6);ctx.lineTo(hx-fsx*6,hy-13);ctx.lineTo(hx+fsx*3,hy-7);ctx.fill();
 if(!CO&&fsy>-.4){ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=aim||sw?'#ffb060':'#8ff0ff';ctx.fillRect(hx+fsx*2-3,hy-1,2,1.5);ctx.fillRect(hx+fsx*2+1,hy-1,2,1.5);ctx.restore();}
 if(fsy>=-.2)sp_();}
function drawLsword(e){const[gx,gy]=iso(e.x,e.y,0),st=e.st;
 const blade=(pm,tip,gd,px,py)=>{ln(pm,tip,4.6,'#2a1a24');ln(gd,tip,2.8,'#c4cce6');if(!CO)ln(gd,[lerp(gd[0],tip[0],.9),lerp(gd[1],tip[1],.9)],1,'#ffffff');ln([gd[0]-px*5,gd[1]-py*5],[gd[0]+px*5,gd[1]+py*5],2.8,'#e8bb55');ln(pm,gd,2.4,'#5a2430');el(pm[0],pm[1],2.2,2.2,'#e0475f');};
 if(st==='stuck'){const b=[gx,gy-e.z-1],t=[gx-5,gy-e.z-30],gd=[lerp(b[0],t[0],.72),lerp(b[1],t[1],.72)],pm=[gx-7,gy-e.z-38];ln(b,gd,4.6,'#2a1a24');ln(b,gd,2.8,'#c4cce6');ln([gd[0]-5,gd[1]+.5],[gd[0]+5,gd[1]-.5],2.8,'#e8bb55');ln(gd,pm,2.4,'#5a2430');el(pm[0],pm[1],2.2,2.2,'#e0475f');return;}
 const hov=16+Math.sin(T*3+e.seed)*3,cx=gx+(e.stun>0?Math.sin(T*60):0),cy=gy-e.z-hov-12,[fx,fy]=scrDir(e.face),a=st==='dash'||st==='wind'?Math.atan2(fy,fx)+(st==='wind'?Math.sin(T*40)*.08:0):e.spin,ca=Math.cos(a),sa=Math.sin(a);
 if(!CO){ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(cx,cy,0,cx,cy,16);g.addColorStop(0,st==='wind'?'rgba(255,120,120,.4)':'rgba(170,190,255,.3)');g.addColorStop(1,'rgba(120,140,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,16,0,TAU);ctx.fill();ctx.restore();}
 const k=st==='wind'?-.3:0;blade([cx-ca*(10+k*10),cy-sa*(10+k*10)],[cx+ca*16,cy+sa*16],[cx-ca*4,cy-sa*4],-sa,ca);}
function drawEmber(e){const[gx,gy]=iso(e.x,e.y,0),hov=16+Math.sin(T*4+e.seed)*3,cx=gx+(e.stun>0?Math.sin(T*60):0),cy=gy-e.z-hov-6,fl=Math.sin(T*14+e.seed),w=e.st==='wind'||e.st==='shoot'?1.25:1;
 if(!CO){ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(cx,cy,0,cx,cy,18*w);g.addColorStop(0,'rgba(255,150,60,.45)');g.addColorStop(1,'rgba(255,80,20,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,18*w,0,TAU);ctx.fill();ctx.restore();}
 const tear=(r,h,c)=>{ctx.fillStyle=CO||c;ctx.beginPath();ctx.moveTo(cx+fl*1.5,cy-h);ctx.quadraticCurveTo(cx+r*1.2,cy-h*.3,cx+r,cy+r*.4);ctx.arc(cx,cy+r*.4,r,0,Math.PI);ctx.quadraticCurveTo(cx-r*1.2,cy-h*.3,cx+fl*1.5,cy-h);ctx.fill();};
 tear(9*w,22+fl*3,'#c8402a');if(!CO){tear(7*w,17+fl*2,'#ff8a3a');tear(4.6*w,11,'#ffd060');tear(2.4,6,'#fff2c0');const[fsx,fsy]=scrDir(e.face);if(fsy>-.4){ctx.fillStyle='#3a1410';ctx.fillRect(cx+fsx*2-3.5,cy-1,2,2.4);ctx.fillRect(cx+fsx*2+1.5,cy-1,2,2.4);}}
 for(let i=0;i<3;i++){const a=T*3+i*2.1+e.seed;el(cx+Math.cos(a)*11,cy+3+Math.sin(a)*5,1.4,1.4,'#ffd060');}}
function drawMgolem(e){const[gx,gy]=iso(e.x,e.y,0),[fsx,fsy]=scrDir(e.face),sp=scrDir(e.face+Math.PI/2),walk=Math.hypot(e.vx,e.vy)>.25?1:0,ph=T*4+e.seed,st=e.st;let up=0;if(st==='wind'||st==='spit')up=eOut(Math.min(1,e.t/.5));else if(st==='rec'&&e.t<.25)up=-.6;
 const bx=gx+(e.stun>0?Math.sin(T*60)*1.2:0),by=gy-e.z-21-(walk?Math.abs(Math.sin(ph))*1.6:Math.sin(T*1.6+e.seed)*.8)+(up<0?4:0),pu=.6+.4*Math.sin(T*3+e.seed);
 for(const s of[1,-1]){const w_=Math.sin(ph+(s>0?0:Math.PI))*2.4*walk;ln([bx+sp[0]*s*6,by+8],[gx+sp[0]*s*6+fsx*w_,gy-e.z-2],7,'#2e2426');el(gx+sp[0]*s*6+fsx*w_,gy-e.z-2,5.4,3,'#3e3234');}
 const arm=s=>{const sh=[bx+sp[0]*s*12,by-6+sp[1]*s*3],f=up>0?[bx+sp[0]*s*7+fsx*2,by-8-26*up]:up<0?[bx+sp[0]*s*8+fsx*14,by+14]:[bx+sp[0]*s*14+fsx*3,by+8+Math.sin(ph+s)*1.5];ln(sh,f,7,'#2e2426');el(f[0],f[1],6.2,5.6,grad(f[0]-5,f[1]-5,f[0]+5,f[1]+5,'#7a6a66','#2e2426'));
  if(!CO){ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(255,140,50,${.6*pu})`;ctx.fillRect(f[0]-3,f[1]-1,6,1.2);ctx.restore();}};
 const back=fsy<-.2;arm(back?1:-1);
 el(bx,by,14,13,grad(bx-9,by-9,bx+9,by+10,'#6e5e5a','#221a1c'));
 if(!CO){ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgba(255,130,40,${.75*pu})`;ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(bx-8,by-5);ctx.lineTo(bx-3,by-1);ctx.lineTo(bx-5,by+6);ctx.moveTo(bx+7,by-7);ctx.lineTo(bx+3,by);ctx.lineTo(bx+8,by+5);ctx.stroke();
  el(bx+fsx*3,by-1,4.4,4.4,`rgba(255,180,80,${.8*pu})`);el(bx+fsx*3,by-1,2,2,'rgba(255,240,180,.9)');ctx.restore();}
 const hx=bx+fsx*2,hy=by-12;el(hx,hy,6.4,5,grad(hx-5,hy-4,hx+5,hy+4,'#7a6a66','#2e2426'));if(!CO&&fsy>-.4){ctx.fillStyle='#ffb050';ctx.fillRect(hx+fsx*2-3,hy-1,2,1.5);ctx.fillRect(hx+fsx*2+1,hy-1,2,1.5);}
 arm(back?-1:1);}
function drawFhammer(e){const[gx,gy]=iso(e.x,e.y,0),[fsx,fsy]=scrDir(e.face),sp=scrDir(e.face+Math.PI/2),walk=Math.hypot(e.vx,e.vy)>.3?1:0,ph=T*7+e.seed,st=e.st;
 let lean=0,arm=0;if(st==='wind'){lean=-3;arm=1;}else if(st==='swing'){lean=7;arm=-1;}else if(st==='thW'){lean=-2;arm=.6;}else if(st==='throw'){lean=4;arm=-.5;}
 const bx=gx+fsx*lean+(e.stun>0?Math.sin(T*60)*1.3:0),by=gy-e.z-16-(walk?Math.abs(Math.sin(ph))*1.4:Math.sin(T*2+e.seed)*.5)+fsy*lean*.5,hx=bx+fsx,hy=by-14;
 for(const s of[1,-1]){const w_=Math.sin(ph+(s>0?0:Math.PI))*2.4*walk;ln([bx+sp[0]*s*4,by+6],[gx+sp[0]*s*4+fsx*w_,gy-e.z-1],4.4,'#3a2a1e');el(gx+sp[0]*s*4+fsx*w_,gy-e.z-1,4.2,2.6,'#4a3424');}
 const hm=()=>{if(e.hm)return;const a=e.face+(arm>0?Math.PI*.85:arm<0?-.4:.9),[ax,ay]=scrDir(a),h=[bx+sp[0]*7,by-2-(arm>0?10:0)],t=[h[0]+ax*20,h[1]+ay*10-(arm>0?16:0)];ln(h,t,3.6,'#2a1a24');ln(h,t,2.2,'#6a4a2a');
  ctx.save();ctx.translate(t[0],t[1]);ctx.rotate(Math.atan2(t[1]-h[1],t[0]-h[0]));ctx.fillStyle=CO||'#2a1a24';ctx.fillRect(-6,-8,12,16);if(!CO){ctx.fillStyle='#4a4450';ctx.fillRect(-5,-7,10,14);ctx.fillStyle='#ff8a3a';ctx.fillRect(3,-6,2,12);ctx.fillStyle='#ffd060';ctx.fillRect(3.5,-3,1,6);}ctx.restore();};
 if(fsy<-.2)hm();
 el(bx,by,10.5,11,grad(bx-7,by-8,bx+7,by+9,'#9a6a46','#3a2418'));if(!CO){ctx.fillStyle='#4a2e1c';ctx.beginPath();ctx.moveTo(bx-6,by-3);ctx.lineTo(bx+6,by-3);ctx.lineTo(bx+5,by+12);ctx.lineTo(bx-5,by+12);ctx.closePath();ctx.fill();ctx.fillStyle='#8a5a3a';ctx.fillRect(bx-6,by-4,12,1.6);ctx.fillStyle='#e8bb55';ctx.fillRect(bx-1,by-4.5,2,2.4);}
 for(const s of[1,-1])el(bx+sp[0]*s*9,by-7+sp[1]*s*3,4.8,4,grad(bx-4,by-12,bx+4,by-2,'#a89a92','#4a4450'));
 el(hx,hy,7.6,8,grad(hx-6,hy-6,hx+6,hy+6,'#8a7e78','#2e2a2a'));
 if(!CO){if(fsy>-.4){const vx=hx+fsx*3,vy=hy+1+fsy;ctx.fillStyle='#14121f';ctx.fillRect(vx-5,vy-1.2,10,2.6);ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle='#ff8a3a';ctx.fillRect(vx-4,vy-.4,8,1.2);ctx.restore();}
  ctx.save();ctx.globalCompositeOperation='lighter';const fl=Math.sin(T*12+e.seed)*1.5;ctx.fillStyle='rgba(255,140,60,.6)';ctx.beginPath();ctx.ellipse(hx,hy-10-fl,2.6,5+fl,0,0,TAU);ctx.fill();ctx.restore();}
 if(fsy>=-.2)hm();}
Object.assign(DRAWE,{rguard:drawRguard,wraith:drawWraith,rslime:drawSlime,sentry:drawSentry,lsword:drawLsword,ember:drawEmber,mgolem:drawMgolem,fhammer:drawFhammer});

// ----- 34차 보스: 녹슨 근위대장(guard) · 강철 대장장이 불카(vulca) -----
// 근위대장: 몰락한 왕과 같은 기사 몸을 녹슨 쇠·청동·진홍으로 다시 칠함(gc*) + 깃 장식 큰 투구·탑 방패·미늘창
// 불카: 새 거인 몸(vk*) — 그을린 청동 피부·쇳물 핏줄·가슴 용광로(쇠창살 안 불꽃)·가죽 앞치마·쇠 고글·땋은 수염·거대 망치
const GCCM={'#7480a8':'#a08672','#5d6590':'#86685a','#4a5078':'#6e5246','#3b3e62':'#5a4038','#2f3050':'#46302a','#262640':'#36241e',
 '#ffc85a':'#d8a860','#e8bb55':'#b08a4a','#a8642a':'#7a5430','#4a62b8':'#8a2434','#34489a':'#6e1e2a','#24326e':'#521622','#18224a':'#3a0f18',
 '#f4ecff':'#fff0d0','#c8a8ff':'#ffb060','#8a64e0':'#d0702a','#a87cff':'#ff9a40','#b08cff':'#e88a40','#e4d6ff':'#ffe0b0','#c8b4ff':'#ffc080',
 '#eef2ff':'#d8d0c8','#c4cce6':'#a89a8e','#8a94b8':'#7a6a5e','#dfe6f3':'#d0c4b8','#a3b1cd':'#9a8a7c','#5f6b8a':'#5a4a40','#ffffff':'#fff4e0',
 '#7fb6ff':'#ffb060','#e4f2ff':'#ffe0b0','#ff7a8a':'#ff9a50','#ffe0e4':'#fff0d0','#ff4a5a':'#ff6a30'};
kgBuild('gc',GCCM);
(()=>{const hx=(a,b,c)=>{let n=(a*73856093^b*19349663^c*83492791)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;};
 const sm=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);},se=(a,b,c,p)=>Math.pow(Math.abs(a),p)+Math.pow(Math.abs(b),p)+Math.pow(Math.abs(c),p);
 const V=(id,w,d,h,shape,paint,o)=>SS.make(id,w,d,h,(x,y,z)=>{const X=x+.5,Y=y+.5,Z=z+.5;if(!shape(X,Y,Z))return null;
  const s={top:!shape(X,Y,Z+1),bot:!shape(X,Y,Z-1),fr:!shape(X+1,Y,Z),bk:!shape(X-1,Y,Z),l:!shape(X,Y-1,Z),r:!shape(X,Y+1,Z)};s.out=s.top||s.fr||s.bk||s.l||s.r||s.bot;
  return paint(X,Y,Z,s,x,y,z);},Object.assign({vs:BVS,lh:BLH,ao:.28},o||{}));
 // --- 근위대장 ---
 const RS=['#b89a84','#a08672','#86685a','#6e5246','#5a4038','#46302a'],rust=(X,Y,Z,s,k)=>{let i=s.top?0:(s.fr||s.r)?1:s.l?2:3;const n=hx(Math.floor(X/2),Math.floor(Y/2),Math.floor(Z/2));if(n>.82)return n>.93?'#c47a40':'#a05a32';return RS[clamp(i+(k||0),0,5)];};
 const hlS=(X,Y,Z)=>{const ny=Y-9;if(Z<=14.5&&se((X-9)/6.8,ny/6.6,(Z-7.2)/7.4,3.2)<=1)return 1;
  const k=(X-3)/11;if(k>=0&&k<=1&&Math.abs(ny)<=1.2&&Z>13&&Z<=13+7.5*Math.sin(k*Math.PI)+(k<.3?1.5:0))return 2;return 0;};
 for(const enr of[0,1])V(enr?'gcHelmR':'gcHelm',18,18,22,(X,Y,Z)=>hlS(X,Y,Z)>0,(X,Y,Z,s)=>{const ny=Y-9,sh=hlS(X,Y,Z);
  if(sh===2){const t=hx(Math.floor(X),Math.floor(Z),3);return Z>19?'#d04a5a':t>.6?'#8a2434':'#6e1e2a';}
  if(s.fr&&X>=14.2){if(Z>=7.2&&Z<=8.8&&Math.abs(ny)<=5){const c=Math.abs(Math.abs(ny)-2.4);return c<.9?(enr?'#ffe0b0':'#ffd090'):'#14121f';}
   if(Math.abs(ny)<=1&&Z>=2.4&&Z<7.2)return '#14121f';if(Z<=6&&Math.abs(Math.abs(ny)-2.5)<.5&&Math.floor(Z)%2===0)return '#2a1a24';}
  if(s.out&&Math.abs(Z-11)<.7)return s.top?'#d8a860':'#b08a4a';if(s.out&&Math.abs(ny)<.6&&Z>10&&X>8)return '#b08a4a';
  return rust(X,Y,Z,s,Z<4?1:0);},{ao:.3});
 const shdS=(X,Y,Z)=>{const ny=Y-10;if(X<1.4||X>4.6)return 0;const w=Z<10?9.4*Math.sqrt(Math.max(0,Z/10)):9.4-Math.max(0,Z-26)*.9;return Z<=30&&Math.abs(ny)<=w;};
 V('gcShield',6,20,31,shdS,(X,Y,Z,s)=>{const ny=Y-10,w=Z<10?9.4*Math.sqrt(Math.max(0,Z/10)):9.4-Math.max(0,Z-26)*.9,rim=Math.abs(ny)>w-1.3||Z>28.6||Z<1.6;
  if(s.fr){if(rim)return Math.floor(Z+ny)%5===0?'#d8a860':'#b08a4a';const r=Math.hypot(ny,(Z-17)*.9);if(r<2.2)return r<1.2?'#ffe0b0':'#d8a860';
   if(Math.abs(ny)<1&&Z>4&&Z<27)return '#b08a4a';if(Math.abs(Z-18)<1&&Math.abs(ny)<w-2)return '#b08a4a';if(hx(Math.floor(Y/2),Math.floor(Z/2),9)>.8)return '#a05a32';return (ny>0)!==(Z>18)?'#6e1e2a':'#8a2434';}
  if(rim)return '#7a5430';return rust(X,Y,Z,s,1);},{ao:.15});
 V('gcGhost',6,20,31,shdS,(X,Y,Z,s)=>{const ny=Y-10;if(s.fr){const r=Math.hypot(ny,(Z-17)*.9);if(r<2)return '#e8fff8';return Math.abs(ny)<1||Math.abs(Z-18)<1?'#bff4ec':'#6ad0c4';}return s.top?'#9ff0e4':'#3a9a90';},{ao:0});
 const halb=(Z,ny,nx)=>{if(Z<=38)return Math.hypot(nx,ny)<=.95?1:0;if(Z<=46&&Math.abs(nx)<=.7&&Math.abs(ny)<=Math.max(.4,1.4-(Z-38)*.17))return 3;
  if(Z>=30&&Z<=40&&Math.abs(nx)<=.7&&ny>=.6&&ny<=5.2-Math.abs(Z-35)*.45)return 2;if(Z>=32&&Z<=36&&Math.abs(nx)<=.7&&ny<=-.6&&ny>=-3.4+Math.abs(Z-34)*.6)return 2;return 0;};
 const hpaint=(k,Z,s,a)=>k===1?(Math.floor(Z)%9===0?'#b08a4a':Z<3?'#7a5430':(s.top||s.fr?'#7a5636':'#5a3e2a')):k===3?(s.top?'#d8d0c8':'#a89a8e'):(a>3.6?'#d8d0c8':hx(Math.floor(Z),Math.floor(a*3),2)>.75?'#a05a32':s.fr||s.r?'#a89a8e':'#7a6a5e');
 V('gcHalbV',9,13,47,(X,Y,Z)=>halb(Z,Y-6.5,X-4.5)>0,(X,Y,Z,s)=>hpaint(halb(Z,Y-6.5,X-4.5),Z,s,Math.abs(Y-6.5)),{ao:.12});
 V('gcHalbH',48,13,9,(X,Y,Z)=>halb(X,Y-6.5,Z-4.5)>0,(X,Y,Z,s)=>hpaint(halb(X,Y-6.5,Z-4.5),X,s,Math.abs(Y-6.5)),{ao:.1});
 // --- 불카 ---
 const SK=['#9a6a50','#82563e','#6e4a3a','#5a3a2e','#46302a','#36241e'],skin=(X,Y,Z,s,k)=>{let i=s.top?0:(s.fr||s.r)?1:s.l?2:3;const v=Math.sin(X*1.3+Y*.7+Z*.9)+Math.sin(Y*1.1-Z*1.4)*.7;if(s.out&&Math.abs(v)<.09)return '#ff8a3a';if(s.out&&Math.abs(v)<.16)return '#c8502a';return SK[clamp(i+(k||0),0,5)];};
 const IR=['#7a6e6a','#5e5450','#4a4044','#3a3036','#2a2228'],iron=(s,k)=>IR[clamp((s.top?0:(s.fr||s.r)?1:s.l?2:3)+(k||0),0,4)];
 const vkS=(X,Y,Z)=>{const ny=Y-18;if(Z<=8&&se((X-12)/8.6,ny/11,(Z-4.4)/4.8,2.4)<=1)return 1;
  const wf=.8+.2*sm(6,24,Z);if(Z>=5&&Z<=31&&se((X-12.4)/11,ny/(13.6*wf),(Z-18)/13.4,2.6)<=1)return 1;
  for(const sd of[-1,1])if(Math.hypot((X-11.5)/1.05,Y-18-sd*13.2,(Z-25)/.95)<=6.4)return 2;if(Z>=29&&Z<=33&&Math.hypot(X-12,ny)<=6.4)return 1;return 0;};
 V('vkTorso',26,36,36,(X,Y,Z)=>vkS(X,Y,Z)>0,(X,Y,Z,s)=>{const sh=vkS(X,Y,Z),ny=Y-18;
  if(sh===2){if(s.out&&Math.abs(Z-25)<.7)return '#b08a4a';if(s.top&&hx(Math.floor(X/2),Math.floor(Y/2),4)>.8)return '#d8a860';return iron(s,s.top?0:1);} // 쇠 견갑
  if(s.fr&&X>17){const r=Math.hypot(ny,(Z-21)*1.05);if(r<5.6){if(r>4.6)return '#2a2228';if(Math.abs(ny)%2.4<.8&&r<4.6)return '#3a3036';return r<2?'#fff2c0':r<3.4?'#ffd060':'#ff8a3a';}} // 가슴 용광로(쇠창살)
  if(Z>=8&&Z<=10&&s.out){if(X>18&&Math.abs(ny)<2)return Z>9.2?'#d8a860':'#b08a4a';return Z>9.4?'#6a4a30':'#4a2a14';} // 가죽 허리띠 + 쇠 버클
  if(s.out&&X>16&&Z<8&&Math.abs(ny)<7.5){if(Math.abs(Math.abs(ny)-6.8)<.6&&Math.floor(Z)%2===0)return '#d8a860';return Math.floor(Z+ny*.3)%4===0?'#4a2a14':'#6a3a18';} // 앞치마(허리 아래)
  if(s.out&&X>14&&Z>10&&Z<24&&Math.abs(ny)<7){if(Math.abs(Math.abs(ny)-6.4)<.5)return '#4a2a14';if(Math.abs(ny)>5.6)return '#5a3418';return null||'#6a3a18';} // 앞치마 가슴판
  if(Z>=29)return iron(s,Z>31?0:1);
  return skin(X,Y,Z,s);},{ao:.3});
 const vhS=(X,Y,Z)=>{const ny=Y-9;if(Z>=3&&Z<=15&&se((X-8.6)/6.6,ny/6.8,(Z-9)/6.4,2.6)<=1)return 1;if(Z<=8&&X>=8&&se((X-11)/4.6,ny/5.6,(Z-4.6)/5,2.2)<=1)return 2;
  for(const sd of[-1,1]){const k=(Z-1)/6;if(k>=0&&k<=1&&Math.hypot(X-12,ny-sd*2.6)<=1.4*(1-k*.4))return 3;}return 0;};
 for(const enr of[0,1])V(enr?'vkHeadR':'vkHead',18,18,16,(X,Y,Z)=>vhS(X,Y,Z)>0,(X,Y,Z,s)=>{const ny=Y-9,sh=vhS(X,Y,Z);
  if(sh===3)return Math.floor(Z)%2?'#4a4450':'#2e2a30';if(sh===2)return hx(Math.floor(X),Math.floor(Y),Math.floor(Z))>.6?'#4a4450':(s.top?'#5e5864':'#3a3438');
  if(s.out&&Z>=9.6&&Z<=11.4){if(s.fr&&X>=13.6&&Math.abs(Math.abs(ny)-2.6)<1.5)return Math.abs(Math.abs(ny)-2.6)<.7?(enr?'#ffe0e4':'#fff2c0'):(enr?'#ff4a5a':'#ff8a3a');return Z>10.6?'#6e5e58':'#3a3036';} // 쇠 고글 띠
  if(s.fr&&X>=13.6&&Z>=7&&Z<9.6&&Math.abs(ny)<1)return SK[3];
  if(s.top&&hx(Math.floor(X/2),Math.floor(Y/2),2)>.7)return '#2e2426'; // 그을음
  return skin(X,Y,Z,s);},{ao:.3});
 V('vkArm',12,12,12,(X,Y,Z)=>se((X-6)/5.2,(Y-6)/5,(Z-6)/5.6,2.5)<=1,(X,Y,Z,s)=>{if(s.out&&Math.abs(Z-3.2)<1)return Z>3.4?'#6e5e58':'#3a3036';return skin(X,Y,Z,s);},{ao:.22});
 V('vkFist',17,17,15,(X,Y,Z)=>se((X-8.6)/7.4,(Y-8.5)/7.2,(Z-7.4)/6.6,3)<=1,(X,Y,Z,s)=>{if(s.fr&&X>13.4&&Z>5&&Z<11&&Math.floor(Y)%3===0)return '#93a0a8';if(X<5.6&&s.out)return Z>11?'#6e5e58':'#3a3036';return s.top?'#6a3a18':(s.fr||s.r)?'#5a3418':'#4a2a14';},{ao:.25});
 V('vkLeg',14,14,14,(X,Y,Z)=>{if(Z<=4)return se((X-7.6)/6.4,(Y-7)/5.6,(Z-2.2)/2.4,2.4)<=1;return se((X-7)/5.2,(Y-7)/5.2,(Z-8.6)/6,2.8)<=1;},(X,Y,Z,s)=>{if(Z<=4)return iron(s,Z<1.4?2:0);if(Z<=6&&s.out)return '#b08a4a';return Math.floor(Z)%3===0&&s.out?'#4a2a14':'#6a3a18';},{ao:.32});
 const hmHead=(a,b,c)=>Math.abs(a)<=6.2&&Math.abs(b)<=7.2&&Math.abs(c)<=6.2&&!(Math.abs(a)>5&&Math.abs(c)>5);
 const hmPaint=(a,b,c,s,face)=>{if(face){const r=Math.hypot(b,c);return r<2?'#fff2c0':r<4?'#ffb050':'#ff7a2a';}if(Math.abs(a)>5.6)return '#d8a860';if(Math.abs(c)<.8&&s.out)return '#ff8a3a';return iron(s);};
 V('vkHamDn',16,16,46,(X,Y,Z)=>{const a=X-8,b=Y-8;if(Z<=13)return hmHead(a,b,Z-6.6);return Z<=46&&Math.hypot(a,b)<=1.2;},(X,Y,Z,s)=>{const a=X-8,b=Y-8;if(Z<=13)return hmPaint(a,b,Z-6.6,s,s.bot||Z<1.6);if(Z>43)return '#b08a4a';return Math.floor(Z)%6===0?'#3a3036':'#5a3e2a';},{ao:.15});
 V('vkHamUp',16,16,46,(X,Y,Z)=>{const a=X-8,b=Y-8;if(Z>=33)return hmHead(a,b,Z-39.4);return Math.hypot(a,b)<=1.2;},(X,Y,Z,s)=>{const a=X-8,b=Y-8;if(Z>=33)return hmPaint(a,b,Z-39.4,s,s.top&&Z>45);if(Z<3)return '#b08a4a';return Math.floor(Z)%6===0?'#3a3036':'#5a3e2a';},{ao:.15});
 V('vkHamH',46,16,16,(X,Y,Z)=>{const b=Y-8,c=Z-8;if(X>=33)return hmHead(c,b,X-39.4);return Math.hypot(b,c)<=1.2;},(X,Y,Z,s)=>{const b=Y-8,c=Z-8;if(X>=33)return hmPaint(c,b,X-39.4,s,s.fr&&X>45);if(X<3)return '#b08a4a';return Math.floor(X)%6===0?'#3a3036':'#5a3e2a';},{ao:.1});
 V('vkBlade',7,7,28,(X,Y,Z)=>{const ny=Y-3.5,nx=X-3.5;if(Z>=23)return Math.hypot(nx,ny)<=.9;if(Z>=21)return Math.abs(nx)<=.8&&Math.abs(ny)<=3.2;const w=1.8*Math.min(1,Z/6)+.2;return Math.abs(ny)<=w&&Math.abs(nx)<=.6;},(X,Y,Z,s)=>Z>=21?'#3a3036':Math.abs(Y-3.5)<.6?'#fff2c0':Z<9?'#ffb050':(s.top||s.fr)?'#ff8a3a':'#c8502a',{vs:1/18,lh:2.6,ao:0});})();
Object.assign(BALI,{gSwW:'swW',gSw:'sw',gThW:'chW',gTh:'sw',gBlk:'chW',gShW:'chW',gSh:'sw',gChW:'chW',gCh:'ch',gDz:'dizzy',gFgW:'rfW',gJvW:'thW',gRlW:'rfW',gBk:'chW',gBrW:'rfW',gR:'swR',
 vSmW:'slamW',vSm:'slamD',vSwW:'swW',vSw:'sw',vPrW:'spW',vPr:'spR',vRnW:'rfW',vDsW:'chW',vDs:'ch',vFgW:'rfW',vBk:'lp',vThW:'thW',vBrW:'rfW',vEr:'qk',vR:'slamR'});
Object.assign(BPC,{guard:'214,140,90',vulca:'255,130,50'});Object.assign(BPD,{guard:['#a08672','#6e5246','#b08a4a','#6e1e2a'],vulca:['#5e5450','#3a3036','#ff8a3a','#6a3a18']});
Object.assign(BU_N,{guard:'근위대의 진군',vulca:'용광로 개방'});Object.assign(BU_C,{guard:'214,140,90',vulca:'255,120,40'});Object.assign(BUF,{guard:[.5,.22],vulca:[.5,.24]});
Object.assign(BBUST,{guard:[.5,.25,.42],vulca:[.5,.27,.44]});Object.assign(BCOL,{guard:'214,140,90',vulca:'255,130,50'});
for(const k of['guard','vulca']){const im=new Image();im.onload=()=>{BIMG[k]=im.src;};im.src='rl_img/boss_'+k+'.webp';}
const GCOL='214,140,90',VCOL='255,130,50';
// 그리기: 근위대장 — 기사 몸(gc*) + 깃 투구 + 왼손 탑 방패(막기·돌진 땐 앞으로) + 오른손 미늘창(서 있을 땐 세워 짚음)
function drawGuard(e){const st=BALI[e.st]||e.st,po=bossPose(e),{lean,sqy,fz,fF,fS,jx,tw,lift,fzR,fFR,roar}=po,F=e.face;
 const dx=Math.cos(F),dy=Math.sin(F),px=-dy,py=dx,mv=Math.hypot(e.vx,e.vy),walk=st==='chase'&&mv>.3?1:0,ph=T*5.6,bob=walk?Math.abs(Math.sin(ph))*2.8:0;
 const calm=(st==='chase'||st==='intro'||st==='dizzy')?1:.35,br=Math.sin(T*1.6)*calm,sway=walk?Math.sin(ph)*.05:0,L0=lean+4*calm,es=e.st,blk=es==='gBlk'||es==='gShW'||es==='gCh'||es==='gChW'||es==='gBk'||es==='gSh';
 const plant=(st==='intro'||(st==='chase'&&!walk))&&!blk;
 const J=jx/44,ex=e.x+px*J,ey=e.y+py*J,z0=e.z+lift,parts=[];const add=(id,x,y,z,yaw,a)=>parts.push({id,x,y,z,yaw,d:y+z*.0003,a}),addF=(d,f)=>parts.push({d,f});
 for(const sd of[1,-1]){const q=ph+(sd>0?0:Math.PI),sw=Math.sin(q)*.22*walk,lz=Math.max(0,Math.cos(q))*7*walk;add('gcLeg',ex+px*.37*sd+dx*sw,ey+py*.37*sd+dy*sw,e.z+lz,F+sd*.12);}
 const tY=F+tw*.55,hY=F+tw*.3,tz=z0+20+(sqy-1)*40+bob*.6+br*1.2,tx=ex+px*sway+dx*L0*.007,ty=ey+py*sway+dy*L0*.007;add('gcTorso',tx,ty,tz,tY);
 const hl=L0*.02+.06,hz=tz+31*BLH*Math.min(1,sqy)+bob*.5-Math.max(0,L0)*.6+roar*3+br*1.6-3,hx_=tx+dx*hl,hy_=ty+dy*hl;add('gcHelm'+(e.enr?'R':''),hx_,hy_,hz,hY);
 const shz=tz+27*BLH+br*2.6+roar*3,SH=s=>({x:tx+px*s*.6-dx*.03,y:ty+py*s*.6-dy*.03,z:shz});
 const hand=s=>{if(plant&&s>0)return{x:ex+dx*.25+px*.7,y:ey+dy*.25+py*.7,z:z0+58+br*.8,s};if(blk&&s<0)return{x:ex+dx*.62-px*.18,y:ey+dy*.62-py*.18,z:z0+40,s};
  const R=s>0&&fzR!=null,ff=R?fFR:fF,zz=R?fzR:fz,a=tw*s;return{x:ex+dx*ff*1.1+px*fS*s*1.25+px*a*1.2,y:ey+dy*ff*1.1+py*fS*s*1.25+py*a*1.2,z:z0+zz-bob+8,s};};
 const H=[hand(1),hand(-1)],lp=(a,b,k)=>({x:lerp(a.x,b.x,k),y:lerp(a.y,b.y,k),z:lerp(a.z,b.z,k)});
 for(const h of H){const S=SH(h.s),E={x:(S.x+h.x)/2+px*h.s*.16-dx*.04,y:(S.y+h.y)/2+py*h.s*.16-dy*.04,z:(S.z+h.z)/2+4};
  for(const q of[lp(S,E,.5),lp(E,h,.5)])add('gcArm',q.x,q.y,q.z-11,tY+h.s);if(!((e.ph||0)>=2||((e.ph||0)>=1&&h.s<0)))add('gcPaul',S.x,S.y,S.z-10,tY+h.s*.25);add('gcHand',h.x,h.y,h.z-12,F);}
 // 방패(왼손): 앞을 막을 땐 몸 앞, 아니면 왼쪽 옆
 const L=H[1],sy0=blk?F:F-.55;add('gcShield',L.x+Math.cos(sy0)*.1,L.y+Math.sin(sy0)*.1,L.z-34,sy0);
 // 미늘창(오른손)
 const r=H[0];let hb=null;
 if(plant){add('gcHalbV',r.x,r.y,1,F+1.2);hb=[r.x,r.y,1+40*BLH];}
 else if(es==='gSw'||es==='gSwW'){const yaw=F+(es==='gSw'?(e.sn?1.4:-1.4)*(1-2*Math.min(1,e.t/.12)):(e.sn?-1.9:1.9)),L_=20*BVS;add('gcHalbH',r.x+Math.cos(yaw)*L_,r.y+Math.sin(yaw)*L_,r.z-12,yaw);hb=[r.x+Math.cos(yaw)*L_*2.1,r.y+Math.sin(yaw)*L_*2.1,r.z-10];}
 else if(es==='gTh'||es==='gThW'||es==='gCh'||es==='gChW'){const back=es==='gThW'?.6:es==='gTh'?-Math.sin(Math.min(1,(e.t%.17)/.17)*Math.PI)*.5:.2,L_=20*BVS-back;add('gcHalbH',r.x+dx*L_,r.y+dy*L_,r.z-12,F);hb=[r.x+dx*(L_+.9),r.y+dy*(L_+.9),r.z-10];}
 else{add('gcHalbV',r.x+dx*.05,r.y+dy*.05,r.z-(es==='gJvW'||es==='gRlW'||es==='gFgW'?8:30),F+1.2);}
 addF(ty-dy*.32-.002,()=>bossCloth(e,{ax:tx-dx*.27,ay:ty-dy*.27,az:shz-2,ux:px,uy:py,w:.5,len:(e.ph||0)>=2?(shz-4)*.4:(e.ph||0)>=1?(shz-4)*.62:(shz-4)*.85,bx:-dx,by:-dy,bk:.3+Math.min(mv,3.5)*.08,sp:.45,out:dy<.15,c:['#8a2434','#6e1e2a','#3a0f18'],ci:['#5a3e2a','#4a2a1e','#2e1a14'],tr:'#b08a4a',fl:1.3+mv*.4}));
 parts.sort((a,b)=>a.d-b.d);for(const q of parts){if(q.f)q.f();else bvDraw(q.id,q.x,q.y,q.z,q.yaw);}
 bossPhaseGlow(e,tx,ty,tz+20*BLH,32);
 e._core=[tx+dx*.48,ty+dy*.48,tz+19.5*BLH];e._eye=[hx_+dx*.3,hy_+dy*.3,hz+8*BLH];
 e._gl=[[hx_,hy_,hz+12*BLH,12,'255,190,110',.3]];if(blk)e._gl.push([L.x+dx*.2,L.y+dy*.2,L.z,26,'255,200,120',.32]);if(hb)e._gl.push([hb[0],hb[1],hb[2],12,'255,170,110',.2]);
 if(st==='dizzy'&&!CO){const[sx,sy]=iso(hx_,hy_,hz+40);for(let i=0;i<3;i++){const a=T*5+i*TAU/3;ctx.fillStyle='#ffe07a';star(sx+Math.cos(a)*16,sy+Math.sin(a)*5,4);}}}
// 그리기: 불카 — 거인 몸(vk*) + 쇠 고글 머리 + 가죽 장갑 주먹 + 거대 망치(서 있을 땐 머리를 땅에, 내려찍기 땐 치켜듦) + 가죽 앞치마
function drawVulca(e){const st=BALI[e.st]||e.st,po=bossPose(e),{lean,sqy,fz,fF,fS,jx,tw,lift,fzR,fFR,roar}=po,F=e.face,es=e.st;
 const dx=Math.cos(F),dy=Math.sin(F),px=-dy,py=dx,mv=Math.hypot(e.vx,e.vy),walk=st==='chase'&&mv>.3?1:0,ph=T*4.6,bob=walk?Math.abs(Math.sin(ph))*3.6:0;
 const calm=(st==='chase'||st==='intro'||st==='dizzy')?1:.35,br=Math.sin(T*1.7)*calm,sway=walk?Math.sin(ph)*.08:Math.sin(T*.9)*.012,L0=lean+6*calm;
 const J=jx/44,ex=e.x+px*J,ey=e.y+py*J,z0=e.z+lift,parts=[];const add=(id,x,y,z,yaw)=>parts.push({id,x,y,z,yaw,d:y+z*.0003}),addF=(d,f)=>parts.push({d,f});
 for(const sd of[1,-1]){const q=ph+(sd>0?0:Math.PI),sw=Math.sin(q)*.22*walk,lz=Math.max(0,Math.cos(q))*8*walk;add('vkLeg',ex+px*.42*sd+dx*sw,ey+py*.42*sd+dy*sw,e.z+lz,F+sd*.15);}
 const tY=F+tw*.55,hY=F+tw*.3,tz=z0+18+(sqy-1)*40+bob*.6+br*1.4,tx=ex+px*sway+dx*L0*.007,ty=ey+py*sway+dy*L0*.007;add('vkTorso',tx,ty,tz,tY);
 const hl=L0*.022+.12,hz=tz+28*BLH*Math.min(1,sqy)+bob*.5-Math.max(0,L0)*.6+roar*4+br*1.8-2,hx_=tx+dx*hl,hy_=ty+dy*hl;add('vkHead'+(e.enr?'R':''),hx_,hy_,hz,hY);
 const shz=tz+24*BLH+br*3+roar*3,SH=s=>({x:tx+px*s*.66-dx*.03,y:ty+py*s*.66-dy*.03,z:shz});
 const up=es==='vSmW'||es==='vRnW'||es==='vBrW'||st==='ultW'||st==='ult',two=up||es==='vSm'||st==='ultF';
 const hand=s=>{if(two){const k=up?1:0;return{x:ex+dx*(up?.15:.85)+px*s*.14,y:ey+dy*(up?.15:.85)+py*s*.14,z:z0+(up?118+br*2:18)-bob,s};}
  const R=s>0&&fzR!=null,ff=(R?fFR:fF)+.12*calm*calm,zz=(R?fzR:fz)+9*calm*calm,a=tw*s;return{x:ex+dx*ff*1.1+px*fS*s*1.16+px*a*1.2+dx*Math.abs(a)*.3,y:ey+dy*ff*1.1+py*fS*s*1.16+py*a*1.2+dy*Math.abs(a)*.3,z:z0+zz-bob+br*1.4,s};};
 const H=[hand(1),hand(-1)],lp=(a,b,k)=>({x:lerp(a.x,b.x,k),y:lerp(a.y,b.y,k),z:lerp(a.z,b.z,k)});
 for(const h of H){const S=SH(h.s),E={x:(S.x+h.x)/2+px*h.s*.18-dx*.05,y:(S.y+h.y)/2+py*h.s*.18-dy*.05,z:(S.z+h.z)/2+5};for(const q of[lp(S,E,.5),lp(E,h,.45)])add('vkArm',q.x,q.y,q.z-12,tY+h.s);add('vkFist',h.x,h.y,h.z-17,F+tw*.5*h.s);}
 // 망치
 const r=H[0];let hm=null;
 if(up){const c={x:(H[0].x+H[1].x)/2,y:(H[0].y+H[1].y)/2,z:(H[0].z+H[1].z)/2};add('vkHamUp',c.x-dx*.12,c.y-dy*.12,c.z-30,F+PI_/2);hm=[c.x-dx*.12,c.y-dy*.12,c.z+40];}
 else if(two){const c={x:(H[0].x+H[1].x)/2,y:(H[0].y+H[1].y)/2};add('vkHamDn',c.x+dx*.55,c.y+dy*.55,0,F+PI_/2);hm=[c.x+dx*.55,c.y+dy*.55,10];}
 else if(es==='vSw'||es==='vSwW'||es==='vDs'||es==='vDsW'||es==='vEr'){const yaw=es==='vSw'?F+1.5-3*Math.min(1,e.t/.14):es==='vEr'?F+T*12:es==='vSwW'?F+1.9:F+2.8,L_=22*BVS;add('vkHamH',r.x+Math.cos(yaw)*L_,r.y+Math.sin(yaw)*L_,r.z-24,yaw);hm=[r.x+Math.cos(yaw)*L_*1.9,r.y+Math.sin(yaw)*L_*1.9,r.z-16];}
 else{add('vkHamDn',r.x+dx*.15+px*.12,r.y+dy*.15+py*.12,0,F+PI_/2);hm=[r.x+dx*.15+px*.12,r.y+dy*.15+py*.12,10];}
 // 가죽 앞치마(앞) + 등 뒤 쇠사슬 망토 대신 짧은 가죽 천
 const bz=tz+8*BLH;addF(ty+dy*.46+.002,()=>bossCloth(e,{ax:tx+dx*.48,ay:ty+dy*.48,az:bz,ux:px,uy:py,w:.32,len:(e.ph||0)>=2?18:28,bx:dx,by:dy,bk:.12,out:dy>-.2,c:['#7a4a24','#6a3a18','#4a2a14'],ci:['#4a2a14','#3a2010','#2a160c'],tr:'#b08a4a',fl:.9}));
 parts.sort((a,b)=>a.d-b.d);for(const q of parts){if(q.f)q.f();else bvDraw(q.id,q.x,q.y,q.z,q.yaw);}
 bossPhaseGlow(e,tx,ty,tz+18*BLH,36);
 e._core=[tx+dx*.52,ty+dy*.52,tz+21*BLH];e._eye=[hx_+dx*.3,hy_+dy*.3,hz+10*BLH];
 const pu=.7+.3*Math.sin(T*4);e._gl=[[tx+dx*.55,ty+dy*.55,tz+21*BLH,26,'255,150,60',.42*pu],[hx_+dx*.3,hy_+dy*.3,hz+10*BLH,10,e.enr?'255,80,80':'255,170,80',.32]];if(hm)e._gl.push([hm[0],hm[1],hm[2],18,'255,140,50',.3]);
 if(st==='dizzy'&&!CO){const[sx,sy]=iso(hx_,hy_,hz+36);for(let i=0;i<3;i++){const a=T*5+i*TAU/3;ctx.fillStyle='#ffe07a';star(sx+Math.cos(a)*16,sy+Math.sin(a)*5,4);}}}

// ----- 34차 보스 패턴 -----
function gFin(e,cd,TF){e.st='gR';e.t=0;e.rT=cd*TF;}
function updGuard(e,dt,d,toP,ux,uy,TF,pAlive){
 const sp=(st,o)=>{e.st=st;e.t=0;if(o)Object.assign(e,o);};e.gdT=(e.gdT||0)-dt;const dm=e.dm,C=GCOL;
 switch(e.st){
 case 'chase':{e.face=e.face+angD(e.face,toP)*Math.min(1,dt*4);if(pAlive)steer(e,ux,uy,e.spd*(d<2?.4:1),dt,4);else steer(e,0,0,0,dt,4);
  e.farT=d>5?(e.farT||0)+dt:0;if(e.cd>0||!pAlive)return true;let p;
  if(e.lastP!=='charge'&&(d>6||e.farT>2))p='charge';
  else if(d<3){const o=['sweep','thrust','block','sweep'].filter(x=>x!==e.lastP);p=o[ri(0,o.length-1)];}
  else{const gd=E.filter(q=>q.sum===e&&!q.dead).length,o=['charge','javelin','thrust','fog'].concat(gd<2&&e.gdT<=0?['rally']:[]).concat(e.enr?['javelin','charge']:[]).filter(x=>x!==e.lastP);p=o[ri(0,o.length-1)];}
  if(e.forceP){p=e.forceP;e.forceP=null;}e.lastP=p;e.farT=0;e.chain=0;
  if(p==='sweep'){e.face=toP;sp('gSwW',{sn:0});e.tg=addTG({type:'sector',x:e.x,y:e.y,face:toP,r:3.4,arc:1.25,dur:.68*TF,own:e});sfx('bHuff');}
  else if(p==='thrust'){e.face=toP;sp('gThW');e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:5.6,w:1,dur:.56*TF,own:e});sfx('bCharge');}
  else if(p==='block'){e.face=toP;sp('gBlk',{gCt:0});sfx('tink');}
  else if(p==='charge'){gChStart(e,toP,.62*TF);}
  else if(p==='javelin'){gJvStart(e,toP,TF);}
  else if(p==='fog'){sp('gFgW');sfx('bRoar');}
  else{sp('gRlW');sfx('bRoar');}
  return true;}
 case 'gSwW':enemyFric(e,dt,10);if(e.t>=.68*TF*(e.sn?.55:1)){killTG(e);sp('gSw',{did:false});sfx('bSwing');FX.push({k:'slash',own:e,x:e.x,y:e.y,z:34,face:e.face,h0:e.sn?-1.3:1.3,h1:e.sn?1.3:-1.3,e0:.1,e1:.1,R:3.3,t:0,act:.12,dur:.18,col:C});}return true;
 case 'gSw':enemyFric(e,dt,10);if(!e.did&&e.t>=.06){e.did=true;G.shake=Math.max(G.shake,8);if(inSector(P.x,P.y,e.x,e.y,e.face,3.4,1.25,P.r)&&P.z<26)hurtPlayer(15*dm,e.x,e.y,10);wallArc(e.x,e.y,e.face-1.25,e.face+1.25,3.2,10,2);
   for(let i=0;i<10;i++){const a=e.face+rnd(-1.2,1.2),r=rnd(1.5,3.2);addP({kind:'spark',x:e.x+Math.cos(a)*r,y:e.y+Math.sin(a)*r,z:rnd(10,30),vx:Math.cos(a)*3,vy:Math.sin(a)*3,vz:rnd(40,120),g:400,dur:.3,c:'255,200,140'});}}
  if(e.t>=.22){if(e.enr&&!e.sn){e.sn=1;e.face=toP;sp('gSwW');e.tg=addTG({type:'sector',x:e.x,y:e.y,face:toP,r:3.4,arc:1.25,dur:.38*TF,own:e});sfx('bHuff');}else gFin(e,.6,TF);}return true;
 case 'gThW':enemyFric(e,dt,10);if(e.t>=.56*TF){killTG(e);sp('gTh',{vN:0});}return true;
 case 'gTh':enemyFric(e,dt,8);if(e.t>=e.vN*.18&&e.vN<3){if(e.vN)e.face+=clamp(angD(e.face,toP),-.22,.22);const a=e.face;e.vx=Math.cos(a)*5;e.vy=Math.sin(a)*5;sfx('bSwing');G.shake=Math.max(G.shake,4);
   gThrFx(e.x,e.y,a,5.4);if(hitLine(e,a,5.6,.5))hurtPlayer(9*dm,e.x,e.y,6);
   for(let i=0;i<4;i++)addP({kind:'spark',x:e.x+Math.cos(a)*5.2,y:e.y+Math.sin(a)*5.2,z:30,vx:Math.cos(a+rnd(-.6,.6))*4,vy:Math.sin(a+rnd(-.6,.6))*4,vz:rnd(20,90),g:400,dur:.25,c:'255,210,150'});e.vN++;}
  if(e.t>=.62)gFin(e,.7,TF);return true;
 // 방패 막기: 앞에서 오는 공격은 튕겨 냄(맞으면 gCt=1) → 방패 치기 반격
 case 'gBlk':enemyFric(e,dt,12);e.face=e.face+angD(e.face,toP)*Math.min(1,dt*2.2);if(Math.random()<dt*6)addP({kind:'mote',x:e.x+Math.cos(e.face)*.7,y:e.y+Math.sin(e.face)*.7,z:rnd(20,50),vz:rnd(10,30),g:0,dur:.5,s:2,c:'255,210,150'});
  if((e.gCt&&e.t>.25)||e.t>=1.5*TF){if(e.gCt||d<2.6){e.face=toP;sp('gShW');e.tg=addTG({type:'sector',x:e.x,y:e.y,face:toP,r:2.3,arc:.8,dur:.32*TF,own:e});sfx('bHuff');}else gFin(e,.4,TF);}return true;
 case 'gShW':enemyFric(e,dt,10);if(e.t>=.32*TF){killTG(e);sp('gSh',{did:false});e.vx=Math.cos(e.face)*8;e.vy=Math.sin(e.face)*8;}return true;
 case 'gSh':enemyFric(e,dt,10);if(!e.did&&e.t>=.05){e.did=true;G.shake=Math.max(G.shake,9);sfx('bSlam');FX.push({k:'ring',x:e.x+Math.cos(e.face)*1.1,y:e.y+Math.sin(e.face)*1.1,R:1.4,t:0,dur:.25,c:C});
   if(inSector(P.x,P.y,e.x,e.y,e.face,2.3,.8,P.r)&&P.z<26)hurtPlayer(13*dm,e.x,e.y,14);}
  if(e.t>=.24)gFin(e,.6,TF);return true;
 // 방패 돌진: 벽에 부딪히면 어지러워 쓰러짐(틈)
 case 'gChW':enemyFric(e,dt,12);if(e.t>=e.chW){killTG(e);sp('gCh',{did:false,stepT:0});sfx('bRush');}return true;
 case 'gCh':{const a=e.face,nx=e.x+Math.cos(a)*.9,ny=e.y+Math.sin(a)*.9;e.vx=Math.cos(a)*12.5;e.vy=Math.sin(a)*12.5;e.stepT-=dt;if(e.stepT<=0){e.stepT=.16;sfx('bStep');dust(e.x,e.y,3,1);}
  if(Math.random()<.6)addP({kind:'spark',x:e.x+Math.cos(a)*.6,y:e.y+Math.sin(a)*.6,z:rnd(14,40),vx:-Math.cos(a)*2,vy:-Math.sin(a)*2,vz:rnd(10,60),g:300,dur:.2,c:'255,200,140'});
  if(!e.did&&Math.hypot(P.x-e.x,P.y-e.y)<e.r+P.r+.35&&P.z<30){e.did=true;hurtPlayer(16*dm,e.x,e.y,14);}
  if(!walkable(nx,ny,e.r*.5)){e.vx=e.vy=0;G.shake=Math.max(G.shake,14);sfx('bSlam');sfx('tink');debris(nx,ny,10);sparks(nx,ny,30,16,'255,210,150');uDRing(nx,ny,1.6,C,.3,2);
   if(e.chain>1){e.chain--;gChStart(e,Math.atan2(P.y-e.y,P.x-e.x),.38*TF);}else{sp('gDz');}return true;}
  if(e.t>=.78){if(e.chain>1){e.chain--;gChStart(e,Math.atan2(P.y-e.y,P.x-e.x),.38*TF);}else gFin(e,.7,TF);}return true;}
 case 'gDz':enemyFric(e,dt,10);if(e.t>=1.6*TF)gFin(e,.3,TF);return true;
 // 녹 안개: 주인공 둘레에 붉은 녹 구름(밟으면 둔화)
 case 'gFgW':enemyFric(e,dt,12);if(e.t>=.55*TF){sfx('bThrow');const n=e.enr?6:4;eZone(P.x,P.y,1.3,5,'rust');for(let i=0;i<n;i++){const q=walkNear(P.x,P.y,1.4,3.6);if(q)eZone(q[0],q[1],1.2,5,'rust');}
   for(let i=0;i<20;i++){const a=rnd(0,TAU),s=rnd(1,4);addP({kind:'dust',x:e.x,y:e.y,z:30,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(10,40),g:20,dur:1,s:4});}gFin(e,.5,TF);}return true;
 case 'gJvW':enemyFric(e,dt,12);e.face=e.face+angD(e.face,e.jA)*Math.min(1,dt*8);if(e.t>=.55*TF){const n=e.enr?5:3;sfx('bThrow');sfx('throw');for(let i=0;i<n;i++)eBolt(e.x,e.y,40,e.jA+(i-(n-1)/2)*.26,11,10*dm,'spear');
   if(e.jN>1){e.jN--;gJvStart(e,Math.atan2(P.y-e.y,P.x-e.x),TF,.4);}else gFin(e,.6,TF);}return true;
 // 근위대 소환: 녹슨 근위병 둘이 깃발 마법진에서
 case 'gRlW':enemyFric(e,dt,12);if(e.t>=.75*TF){e.gdT=15;sfx('bSlam');for(const s of[-1,1]){const a=e.face+s*1.3,x=e.x+Math.cos(a)*2.2,y=e.y+Math.sin(a)*2.2;if(!walkable(x,y,.4))continue;const q=mkEnemy('rguard',x,y);q.sum=e;q.z=0;q.st='chase';q.cd=rnd(.8,1.4);q.hp=q.max=q.max*.6;E.push(q);uDRing(x,y,1.4,C,.4,2);dustRing(x,y,10,1);uRune(x,y,.9,C,.8);}gFin(e,.8,TF);}return true;
 // 뒤로 빠지기: 방패를 들고 미끄러져 물러남 → 창 던지기
 case 'gBk':{const k=Math.min(1,e.t/.45);const tx=e.bx0+Math.cos(e.bkA)*3.2*eOut(k),ty=e.by0+Math.sin(e.bkA)*3.2*eOut(k);if(walkable(tx,ty,e.r*.8)){e.x=tx;e.y=ty;}e.vx=e.vy=0;e.face=toP;dust(e.x,e.y,1,.8);
  if(k>=1)gJvStart(e,toP,TF,0,e.ph>=2?2:1);return true;}
 // 광폭: 방패 돌진 세 번 이어서
 case 'gBrW':enemyFric(e,dt,14);e.face=toP;if(e.t>=.5*TF){e.chain=3;gChStart(e,toP,.4*TF);}return true;
 case 'gR':enemyFric(e,dt,10);if(e.t>=e.rT){e.st='chase';e.t=0;e.cd=rnd(.4,.9)*TF;}return true;}
 return false;}
function gChStart(e,a,w){e.st='gChW';e.t=0;e.face=a;e.chW=w;e.tg=addTG({type:'line',x:e.x,y:e.y,face:a,len:9,w:1.6,dur:w,own:e});sfx('bCharge');}
function gJvStart(e,a,TF,w,n){e.st='gJvW';e.t=w?.55*TF-w:0;e.jA=a;if(n)e.jN=n;else if(!e.jN||e.jN<1)e.jN=1;const k=e.enr?5:3;for(let i=0;i<k;i++)addTG({type:'line',x:e.x,y:e.y,face:a+(i-(k-1)/2)*.26,len:10,w:.5,dur:(w||.55*TF)});sfx('bCharge');}
// ----- 불카 -----
function vFin(e,cd,TF){e.st='vR';e.t=0;e.rT=cd*TF;}
function vGlob(e,x,y,TT,dm){const x0=e.x,y0=e.y;addTG({type:'circle',x,y,r:1.05,dur:TT});const b=bfn({x:x0,y:y0,z:70,life:TT+.05,u:(b,dt)=>{const k=Math.min(1,b.t/TT);b.x=lerp(x0,x,k);b.y=lerp(y0,y,k);b.z=60*(1-k)+90*Math.sin(k*PI_);
  if(Math.random()<.7)addP({kind:'mote',x:b.x,y:b.y,z:b.z,vx:0,vy:0,vz:rnd(0,20),g:0,dur:.3,s:2.2,c:'255,140,50'});
  if(k>=1&&!b.done){b.done=1;b.life=0;sfx('bRock');G.shake=Math.max(G.shake,5);uLight(x,y,VCOL,1.4,.4);eZone(x,y,1,4,'molt',5*dm);sparks(x,y,8,14,'255,170,80');if(Math.hypot(P.x-x,P.y-y)<1.05+P.r&&P.z<20)hurtPlayer(12*dm,x,y,5);}}});
 b.L=L=>L.push({d:b.y,f:()=>{shadow(b.x,b.y,.2,b.z,.3);const[sx,sy]=iso(b.x,b.y,b.z);ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(sx,sy,0,sx,sy,9);g.addColorStop(0,'rgba(255,240,170,1)');g.addColorStop(.4,'rgba(255,130,40,.8)');g.addColorStop(1,'rgba(255,60,20,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(sx,sy,9,0,TAU);ctx.fill();ctx.restore();}});}
function vBlade(x,y,w,dm,big){addTG({type:'circle',x,y,r:big?.9:.62,dur:w,done:()=>{G.shake=Math.max(G.shake,3);uDRing(x,y,big?1.1:.8,VCOL,.25,1);sparks(x,y,6,10,'255,180,90');if(Math.hypot(P.x-x,P.y-y)<(big?.9:.62)+P.r&&P.z<18)hurtPlayer(11*dm,x,y,4);if(big)eZone(x,y,.8,3,'molt',4*dm);}});
 FX.push({k:'uL',t:0,dur:w+.5,dy:()=>y,draw:f=>{const k=f.t/w,z=k<1?300*Math.pow(1-k,2):0,al=k<1?1:clamp((w+.5-f.t)/.3,0,1);SS.draw('vkBlade',x,y,z-4,x*7+y,al);}});}
function updVulca(e,dt,d,toP,ux,uy,TF,pAlive){
 const sp=(st,o)=>{e.st=st;e.t=0;if(o)Object.assign(e,o);};e.fgT=(e.fgT||0)-dt;const dm=e.dm,C=VCOL;
 switch(e.st){
 case 'chase':{e.face=e.face+angD(e.face,toP)*Math.min(1,dt*3.5);if(pAlive)steer(e,ux,uy,e.spd*(d<2?.35:.9),dt,4);else steer(e,0,0,0,dt,4);
  e.farT=d>5?(e.farT||0)+dt:0;if(e.cd>0||!pAlive)return true;let p;
  if(e.lastP!=='dash'&&(d>6.5||e.farT>2.4))p='dash';
  else if(d<3){const o=['slam','swing','slam'].filter(x=>x!==e.lastP);p=o[ri(0,o.length-1)];}
  else{const lw=E.filter(q=>q.sum===e&&!q.dead).length,o=['pour','rain','dash','swing','pour'].concat(lw<2&&e.fgT<=0?['forge']:[]).concat(e.enr?['rain','slam']:[]).filter(x=>x!==e.lastP);p=o[ri(0,o.length-1)];}
  if(e.forceP){p=e.forceP;e.forceP=null;}e.lastP=p;e.farT=0;
  if(p==='slam'){e.face=toP;sp('vSmW');e.tg=addTG({type:'circle',x:e.x+Math.cos(toP)*1.1,y:e.y+Math.sin(toP)*1.1,r:2.6,dur:.78*TF,own:e});sfx('bCharge');}
  else if(p==='swing'){e.face=toP;sp('vSwW',{sn:0});e.tg=addTG({type:'sector',x:e.x,y:e.y,face:toP,r:3.2,arc:1.1,dur:.62*TF,own:e});sfx('bHuff');}
  else if(p==='pour'){e.face=toP;sp('vPrW');e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:8.4,w:1.5,dur:.62*TF,own:e});sfx('bCharge');}
  else if(p==='rain'){sp('vRnW');sfx('bRoar');}
  else if(p==='dash'){e.face=toP;sp('vDsW');e.tg=addTG({type:'line',x:e.x,y:e.y,face:toP,len:8.5,w:1.5,dur:.6*TF,own:e});sfx('bCharge');}
  else{sp('vFgW');sfx('bRoar');}
  return true;}
 // 망치 내려찍기: 쇳물 웅덩이 + 사방 불티
 case 'vSmW':enemyFric(e,dt,12);if(Math.random()<.5)addP({kind:'mote',x:e.x+rnd(-.4,.4),y:e.y+rnd(-.3,.3),z:rnd(90,130),vz:rnd(10,40),g:0,dur:.4,s:2,c:'255,160,60'});if(e.t>=.78*TF){killTG(e);sp('vSm');}return true;
 case 'vSm':if(e.t>=.09){sp('vSmR');const x=e.x+Math.cos(e.face)*1.1,y=e.y+Math.sin(e.face)*1.1;G.shake=Math.max(G.shake,16);sfx('bSlam');sfx('bQuake');FX.push({k:'crack',x,y,R:2,t:0,dur:1.4,seed:Math.random()*99});uLight(x,y,C,2.6,.5);uDRing(x,y,2.6,C,.35,3);debris(x,y,12);sparks(x,y,10,30,'255,190,90');
   if(Math.hypot(P.x-x,P.y-y)<2.6+P.r&&P.z<24)hurtPlayer(18*dm,x,y,10);eZone(x,y,1.4,4,'molt',5*dm);const n=e.enr?14:10;for(let i=0;i<n;i++)eBolt(x,y,14,i/n*TAU+rnd(-.1,.1),6.2,7*dm,'fire');}return true;
 case 'vSmR':enemyFric(e,dt,10);if(e.t>=.9*TF)vFin(e,.3,TF);return true;
 case 'vSwW':enemyFric(e,dt,10);if(e.t>=.62*TF*(e.sn?.6:1)){killTG(e);sp('vSw',{did:false});sfx('bSwing');FX.push({k:'slash',own:e,x:e.x,y:e.y,z:30,face:e.face,h0:1.2,h1:-1.2,e0:.1,e1:.1,R:3.1,t:0,act:.12,dur:.18,col:C});}return true;
 case 'vSw':enemyFric(e,dt,10);if(!e.did&&e.t>=.07){e.did=true;G.shake=Math.max(G.shake,10);if(inSector(P.x,P.y,e.x,e.y,e.face,3.2,1.1,P.r)&&P.z<26)hurtPlayer(15*dm,e.x,e.y,13);wallArc(e.x,e.y,e.face-1.1,e.face+1.1,3,10,2);
   for(let i=0;i<14;i++){const a=e.face+rnd(-1.1,1.1),r=rnd(1.4,3.1);addP({kind:'mote',x:e.x+Math.cos(a)*r,y:e.y+Math.sin(a)*r,z:rnd(10,40),vx:Math.cos(a)*2,vy:Math.sin(a)*2,vz:rnd(20,60),g:0,dur:.5,s:2.4,c:'255,150,60'});}}
  if(e.t>=.24){if(e.enr&&!e.sn){e.sn=1;e.face=toP;sp('vSwW');e.tg=addTG({type:'sector',x:e.x,y:e.y,face:toP,r:3.2,arc:1.1,dur:.4*TF,own:e});sfx('bHuff');}else vFin(e,.6,TF);}return true;
 // 쇳물 붓기: 앞으로 쇳물 줄기가 쏟아지며 웅덩이를 남김
 case 'vPrW':enemyFric(e,dt,10);if(e.t>=.62*TF){killTG(e);sp('vPr',{vN:0});sfx('bSlam');}return true;
 case 'vPr':enemyFric(e,dt,10);if(e.t>=e.vN*.06&&e.vN<11){const r=1+e.vN*.72,x=e.x+Math.cos(e.face)*r,y=e.y+Math.sin(e.face)*r;if(!solid(x,y)){eZone(x,y,.78,3.6,'molt',5*dm);uCol(x,y,C,10,.3);sparks(x,y,6,6,'255,180,90');if(Math.hypot(P.x-x,P.y-y)<.8+P.r&&P.z<20)hurtPlayer(12*dm,x,y,5);}if(e.vN%3===0)sfx('bSpike');e.vN++;}
  if(e.t>=.95)vFin(e,.7,TF);return true;
 // 벼린 무기 비: 달군 칼이 방 곳곳·주인공 둘레에 내리꽂힘
 case 'vRnW':enemyFric(e,dt,12);if(Math.random()<.5)addP({kind:'mote',x:e.x+rnd(-.6,.6),y:e.y+rnd(-.4,.4),z:rnd(60,120),vz:rnd(30,60),g:0,dur:.5,s:2.2,c:'255,160,60'});
  if(e.t>=.6*TF){const W=e.enr?3:2;for(let w=0;w<W;w++)for(let i=0;i<7;i++){let x,y;if(i<2){const a=rnd(0,TAU),r=i?rnd(.7,1.3):0;x=P.x+Math.cos(a)*r;y=P.y+Math.sin(a)*r;}else{const q=walkNear(P.x,P.y,1.5,5.5);if(!q)continue;[x,y]=q;}
    uLater(w*.55,()=>{if(!G.boss)return;vBlade(x,y,.62,dm,i===0);if(i===0)sfx('bThrow');});}vFin(e,1.4,TF);}return true;
 // 용광로 돌진: 지나간 자리에 불길
 case 'vDsW':enemyFric(e,dt,12);if(e.t>=.6*TF){killTG(e);sp('vDs',{did:false,stepT:0,fT:0});sfx('bRush');}return true;
 case 'vDs':{const a=e.face,nx=e.x+Math.cos(a)*.9,ny=e.y+Math.sin(a)*.9;e.vx=Math.cos(a)*11;e.vy=Math.sin(a)*11;e.stepT-=dt;e.fT-=dt;if(e.stepT<=0){e.stepT=.18;sfx('bStep');G.shake=Math.max(G.shake,3);}
  if(e.fT<=0){e.fT=.12;eZone(e.x,e.y,.62,3,'molt',4*dm);}if(Math.random()<.8)addP({kind:'mote',x:e.x,y:e.y,z:rnd(20,70),vx:0,vy:0,vz:rnd(10,40),g:0,dur:.4,s:2.4,c:'255,140,50'});
  if(!e.did&&Math.hypot(P.x-e.x,P.y-e.y)<e.r+P.r+.4&&P.z<30){e.did=true;hurtPlayer(15*dm,e.x,e.y,13);}
  if(!walkable(nx,ny,e.r*.5)||e.t>=.75){e.vx=e.vy=0;G.shake=Math.max(G.shake,8);debris(e.x,e.y,6);vFin(e,.7,TF);}return true;}
 // 살아 있는 검 소환
 case 'vFgW':enemyFric(e,dt,12);e.face=toP;if(Math.random()<.6)sparks(e.x+Math.cos(e.face)*.9,e.y+Math.sin(e.face)*.9,30,2,'255,200,120');
  if(e.t>=.8*TF){e.fgT=15;sfx('bSlam');sfx('tink');for(const s of[-1,1]){const a=e.face+s*1.2,x=e.x+Math.cos(a)*2.1,y=e.y+Math.sin(a)*2.1;if(!walkable(x,y,.3))continue;const q=mkEnemy('lsword',x,y);q.sum=e;q.z=40;q.cd=rnd(.6,1.2);E.push(q);sparks(x,y,30,20,'255,200,120');uDRing(x,y,1.2,C,.35,2);}vFin(e,.7,TF);}return true;
 // 뒤로 빠지기: 망치로 땅을 차고 뛰어 물러남 → 쇳물 덩이 투척
 case 'vBk':{const k=Math.min(1,e.t/.5);const tx=e.bx0+Math.cos(e.bkA)*3.2*eOut(k),ty=e.by0+Math.sin(e.bkA)*3.2*eOut(k);if(walkable(tx,ty,e.r*.8)){e.x=tx;e.y=ty;}e.vx=e.vy=0;e.z=Math.sin(k*PI_)*34;e.face=toP;
  if(k>=1){e.z=0;G.shake=Math.max(G.shake,9);sfx('bLand');dustRing(e.x,e.y,12,1.6);sp('vThW');sfx('bCharge');}return true;}
 case 'vThW':enemyFric(e,dt,12);e.face=toP;if(e.t>=.45*TF){sfx('bThrow');const n=e.ph>=2?5:3,a0=rnd(0,TAU);for(let i=0;i<n;i++){let x=P.x+P.vx*.3,y=P.y+P.vy*.3;if(i>0){const a=a0+i*TAU/(n-1),r=rnd(1.3,2.2);x+=Math.cos(a)*r;y+=Math.sin(a)*r;}
    x=clamp(x,1.3,G.map.w-1.3);y=clamp(y,1.3,G.map.h-1.3);vGlob(e,x,y,.8+i*.12,dm);}vFin(e,.8,TF);}return true;
 // 광폭: 용광로 분출(불덩이 고리 + 발밑 분출)
 case 'vBrW':enemyFric(e,dt,14);e.face=toP;if(e.t>=.55*TF){sp('vEr',{vN:0,spA:rnd(0,TAU)});sfx('bRoar');}return true;
 case 'vEr':enemyFric(e,dt,14);if(Math.random()<.8)addP({kind:'mote',x:e.x+rnd(-.7,.7),y:e.y+rnd(-.5,.5),z:rnd(40,110),vz:rnd(40,90),g:0,dur:.5,s:2.6,c:Math.random()<.5?'255,120,40':'255,220,140'});
  if(e.t>=e.vN*.4&&e.vN<7){for(let i=0;i<10;i++){const a=e.spA+e.vN*.16+i/10*TAU;eBolt(e.x+Math.cos(a)*.8,e.y+Math.sin(a)*.8,28,a,5.4,7*dm,'fire');}sfx('bSpike');G.shake=Math.max(G.shake,4);uDRing(e.x,e.y,1.8,C,.3,2);
   if(e.vN%2===0){const x=P.x,y=P.y;addTG({type:'circle',x,y,r:.95,dur:.5,done:()=>{uCol(x,y,'255,140,50',12,.45);sfx('bQuake');G.shake=Math.max(G.shake,5);sparks(x,y,6,16,'255,190,90');if(Math.hypot(P.x-x,P.y-y)<.95+P.r&&P.z<30)hurtPlayer(12*dm,x,y,6);eZone(x,y,.9,3,'molt',4*dm);}});}e.vN++;}
  if(e.t>=3)vFin(e,1,TF);return true;
 case 'vR':enemyFric(e,dt,10);if(e.t>=e.rT){e.st='chase';e.t=0;e.cd=rnd(.5,1)*TF;}return true;}
 return false;}
// ----- 34차 보스 필살기 -----
// 근위대의 진군: 유령 방패 벽이 틈을 두고 양쪽에서 밀려옴(번갈아) + 창 부채 → 마지막 근위 깃발 셋 밖은 즉사(녹슨 참격)
// 용광로 개방: 가장자리에서 쇳물이 차오름(밟으면 계속 피해) + 발밑 분출 + 망치 충격 고리 → 마지막 모루 셋 위만 안전
const GO34={
 guard(b,e,R,dm){
  for(const[t0,dir,spd,ng]of[[.35,'x+',4.4,1],[.9,'x-',4.4,1],[2.2,'y+',4.2,1],[2.75,'y-',4.2,1],[4.1,'x+',4.8,1],[4.1,'x-',4.8,1],[5.6,'y+',4.6,2]])
   buAt(b,t0,()=>{const vx=dir[0]==='x',sg=dir[1]==='+'?1:-1,a0=vx?R.y0:R.x0,a1=vx?R.y1:R.x1,gaps=[];
    for(let i=0;i<ng;i++){let g,k=0;do{g=rnd(a0+.3,a1-2.5);k++;}while(k<20&&gaps.some(q=>Math.abs(q[0]-g)<3.4));gaps.push([g,g+2.2]);}
    b.hz.push({k:'wall',gs:1,vx,sg,pos:vx?(sg>0?R.x0+.2:R.x1-.2):(sg>0?R.y0+.2:R.y1-.2),end:vx?(sg>0?R.x1+.4:R.x0-.4):(sg>0?R.y1+.4:R.y0-.4),a0,a1,gaps,spd,t:0,grow:.4,hit:false,dmg:14*dm,seed:ri(0,999)});sfx('bStep');sfx('uGhost');});
  for(let i=0;i<5;i++)buAt(b,1.4+i*1.25,()=>{const a0=Math.atan2(P.y-e.y,P.x-e.x),n=5;for(let j=0;j<n;j++){const a=a0+(j-(n-1)/2)*.3;addTG({type:'line',x:e.x,y:e.y,face:a,len:11,w:.5,dur:.45,done:()=>eBolt(e.x,e.y,40,a,12,10*dm,'spear')});}sfx('bCharge');});
  buAt(b,7.8,()=>{for(const h of b.hz)if(h.k==='wall')h.dead=true;e.st='ultW';e.t=.3;sfx('bRoar');G.shake=Math.max(G.shake,10);b.safe=buSafe(b,1.15);for(const s of b.safe){b.hz.push({k:'banner',x:s.x,y:s.y,t:0});uPix(s.x,s.y,10,10,'255,210,150');}
   b.hz.push({k:'fin',t:0,dur:2.05});});
  b.end=7.8+2.05+1.5;},
 vulca(b,e,R,dm){
  b.fl=0;b.hz.push({k:'flood',t:0,lv:0,tk:0,dmg:5*dm});sfx('bQuake');
  for(let i=0;i<9;i++)buAt(b,.6+i*.75,()=>{const x=P.x+P.vx*.25,y=P.y+P.vy*.25;b.hz.push({k:'gey',x,y,t:0,warn:.55,dmg:12*dm});sfx('bCharge');});
  for(let i=0;i<4;i++)buAt(b,1.2+i*1.5,()=>{b.hz.push({k:'kring',R:.8,spd:5,max:14,t:0,w:.55,dmg:11*dm,hit:false,c:['255,130,40','255,230,170']});sfx('bSlam');G.shake=Math.max(G.shake,8);uDRing(e.x,e.y,2,VCOL,.4,2);e.st='ultF';e.t=0;uLater(.35,()=>{if(G.bu===b){e.st='ult';e.t=0;}});});
  buAt(b,7.9,()=>{e.st='ultW';e.t=.3;sfx('bRoar');G.shake=Math.max(G.shake,10);b.safe=buSafe(b,1.15);for(const s of b.safe){b.hz.push({k:'anvilS',x:s.x,y:s.y,t:0});uPix(s.x,s.y,10,10,'255,200,120');}
   b.hz.push({k:'fin',t:0,dur:2.05});});
  b.end=7.9+2.05+1.5;}};
// 시전 중 갱신
const H34={
 flood(h,dt,b,e,R){if(b.hz.some(q=>q.k==='fin'&&q.done))return;h.lv=Math.min(1,h.lv+dt/7);const m=h.lv*Math.min(R.x1-R.x0,R.y1-R.y0)*.34,inF=P.x<R.x0+m||P.x>R.x1-m||P.y<R.y0+m||P.y>R.y1-m;
  h.tk-=dt;if(inF&&P.z<8&&h.tk<=0){h.tk=.45;hurtPlayer(h.dmg,P.x,P.y,1);}if(Math.random()<.6){const s=ri(0,3),u=Math.random(),x=s<2?lerp(R.x0,R.x1,u):s===2?R.x0+m*Math.random():R.x1-m*Math.random(),y=s<2?(s?R.y0+m*Math.random():R.y1-m*Math.random()):lerp(R.y0,R.y1,u);addP({kind:'mote',x,y,z:2,vx:0,vy:0,vz:rnd(20,50),g:0,dur:.6,s:2,c:'255,140,50'});}},
 gey(h,dt,b,e,R){if(!h.hit&&h.t>=h.warn){h.hit=true;uCol(h.x,h.y,'255,140,50',14,.5);sfx('bQuake');G.shake=Math.max(G.shake,5);sparks(h.x,h.y,6,18,'255,190,90');if(Math.hypot(P.x-h.x,P.y-h.y)<.95+P.r&&P.z<34)hurtPlayer(h.dmg,h.x,h.y,6);}if(h.t>=h.warn+.4)h.dead=true;},
 banner(){},anvilS(){}};
// 바닥 그림(시전 중)
const G34={
 flood(h,b,e,R){const m=h.lv*Math.min(R.x1-R.x0,R.y1-R.y0)*.34;if(m<=.02)return;gpBegin(0);ctx.globalCompositeOperation='lighter';const pu=.75+.25*Math.sin(T*5);
  ctx.fillStyle=`rgba(255,90,20,${.55*pu})`;ctx.beginPath();ctx.rect(R.x0,R.y0,R.x1-R.x0,R.y1-R.y0);ctx.rect(R.x0+m,R.y0+m,R.x1-R.x0-2*m,R.y1-R.y0-2*m);ctx.fill('evenodd');
  ctx.strokeStyle=`rgba(255,230,150,${.8*pu})`;ctx.lineWidth=.08;ctx.strokeRect(R.x0+m,R.y0+m,R.x1-R.x0-2*m,R.y1-R.y0-2*m);
  for(let i=0;i<8;i++){const u=((T*.2+i*.13)%1);ctx.fillStyle='rgba(255,240,180,.5)';ctx.fillRect(lerp(R.x0,R.x1,u),R.y0+m*.5+Math.sin(T*2+i)*m*.3,.18,.08);ctx.fillRect(lerp(R.x1,R.x0,u),R.y1-m*.5,.18,.08);}ctx.restore();},
 gey(h){if(h.t>=h.warn)return;const k=h.t/h.warn;gpBegin(0);ctx.fillStyle=`rgba(255,110,40,${.2+.3*k})`;ctx.beginPath();ctx.arc(h.x,h.y,.95,0,TAU);ctx.fill();ctx.fillStyle=`rgba(255,220,140,${.4*k})`;ctx.beginPath();ctx.arc(h.x,h.y,.95*k,0,TAU);ctx.fill();ctx.strokeStyle='rgba(255,150,70,.9)';ctx.lineWidth=.05;ctx.beginPath();ctx.arc(h.x,h.y,.95,0,TAU);ctx.stroke();ctx.restore();}};
// 깊이 정렬(L)
const L34={
 banner(h,b,L,R){const k=eOut(clamp(h.t/.45,0,1)),cr=clamp((b.t-(b.end-.7))/.5,0,1);if(cr>=1)return;L.push({d:h.y,f:()=>{SS.draw('banner',h.x,h.y,-40*(1-k)-cr*40,PI_/2,1-cr);if(!CO){const[sx,sy]=iso(h.x,h.y,0);ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(255,200,130,${.18*k*(1-cr)})`;ctx.beginPath();ctx.ellipse(sx,sy,TX*1.1,TY*1.1,0,0,TAU);ctx.fill();ctx.restore();}}});},
 anvilS(h,b,L,R){const k=eOut(clamp(h.t/.4,0,1)),cr=clamp((b.t-(b.end-.7))/.5,0,1);if(cr>=1)return;L.push({d:h.y,f:()=>{SS.draw('anvil',h.x,h.y,-30*(1-k)-cr*30,PI_/4,1-cr);}});}};
// 마무리 일격
const FIN34={
 guard(b,R){sfx('bSwing');sfx('bSlam');for(let i=0;i<5;i++){const y0=lerp(R.y0,R.y1,(i+.5)/5),sd=i%2?1:-1;FX.push({k:'u',t:-i*.04,dur:.45,draw:f=>{if(f.t<0)return;const k=f.t/f.dur,a=iso(R.x0-1,y0-sd*1.4,14),c=iso(R.x1+1,y0+sd*1.4,14);ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
   for(const[w,col]of[[16,'rgba(180,90,40,'],[7,'rgba(255,190,120,'],[2.5,'rgba(255,255,255,']]){ctx.strokeStyle=col+(1-k)+')';ctx.lineWidth=w*(1-k*.5);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(lerp(a[0],c[0],Math.min(1,k*4)),lerp(a[1],c[1],Math.min(1,k*4)));ctx.stroke();}ctx.restore();}});}
  for(let i=0;i<30;i++){const x=rnd(R.x0,R.x1),y=rnd(R.y0,R.y1);if(!b.safe.some(s=>Math.hypot(x-s.x,y-s.y)<s.r))addP({kind:'spark',x,y,z:rnd(4,30),vx:rnd(-3,3),vy:rnd(-3,3),vz:rnd(40,160),g:400,dur:.4,c:'255,200,140'});}},
 vulca(b,R){sfx('bSlam');sfx('bQuake');sfx('bFall');for(let y=R.y0+.5;y<R.y1;y+=1.4)for(let x=R.x0+.5;x<R.x1;x+=1.4){const jx=x+rnd(-.4,.4),jy=y+rnd(-.4,.4);if(!b.safe.some(s=>Math.hypot(jx-s.x,jy-s.y)<s.r+.25)&&Math.random()<.55)uCol(jx,jy,'255,120,40',10,.5);}
  for(let i=0;i<40;i++){const x=rnd(R.x0,R.x1),y=rnd(R.y0,R.y1);if(!b.safe.some(s=>Math.hypot(x-s.x,y-s.y)<s.r))addP({kind:'mote',x,y,z:rnd(2,20),vx:rnd(-1,1),vy:rnd(-1,1),vz:rnd(60,140),g:30,dur:.7,s:2.6,c:Math.random()<.5?'255,120,40':'255,230,150'});}}};
const FINC={guard:['180,90,40','46,26,18'],vulca:['255,90,20','40,14,6']}; // [예고 빛, 무너진 바닥]
function gThrFx(x,y,a,L){FX.push({k:'uL',t:0,dur:.16,dy:()=>y+Math.sin(a)*L*.5,draw:f=>{const k=f.t/f.dur,A=iso(x+Math.cos(a)*.5,y+Math.sin(a)*.5,34),Bp=iso(x+Math.cos(a)*L,y+Math.sin(a)*L,34),[ux,uy]=[Bp[0]-A[0],Bp[1]-A[1]],l=Math.hypot(ux,uy)||1,nx=-uy/l,ny=ux/l;
 ctx.save();ctx.globalCompositeOperation='lighter';for(const[w,c]of[[7,'214,140,90'],[3,'255,220,170'],[1.2,'255,255,255']]){ctx.fillStyle=`rgba(${c},${.85*(1-k)})`;ctx.beginPath();ctx.moveTo(A[0]+nx*w,A[1]+ny*w);ctx.lineTo(Bp[0],Bp[1]);ctx.lineTo(A[0]-nx*w,A[1]-ny*w);ctx.closePath();ctx.fill();}ctx.restore();}});}

// ----- 34차 대사(스토리보드 2막: 성 상층) -----
Object.assign(LN,{
 in4:[['fairy','왕좌 뒤 문 너머… 성 위층이에요.'],['p','회랑이 반쯤 무너졌네.'],['fairy','근위대가 지키던 곳이에요. 조심해요.']],
 in5:[['fairy','쇠 냄새… 왕실 무기고예요.'],['p','불이 아직 꺼지지 않았어.'],['fairy','누군가 아직 무기를 벼리고 있어요.']],
 b4:[['guard','멈춰라. 이 너머는 폐하의 처소다.'],['p','그 폐하는 이미 잠들었어.'],['guard','거짓말… 나는 명을 받지 못했다.'],['guard','천 년째 이 문을 지키고 있다.'],['fairy','저주가 갑옷째 삼켜 버렸어요…'],['guard','물러나지 않겠다면… 베어 넘긴다.']],
 b4e:[['guard','…폐하… 문을… 지켰습니다…'],['p','이제 쉬어도 돼.'],['fairy','끝까지 충성스러운 분이었어요.']],
 b5:[['vulca','허! 그 무기… 그 빛…'],['vulca','아우렐 녀석이 쥐던 검과 닮았군.'],['p','아우렐을 알아?'],['vulca','그 녀석 검은 내가 벼렸지.'],['vulca','네 무기도 시험해 주마. 망치로!'],['fairy','불카 아저씨… 저주에 먹혔어요!']],
 b5e:[['vulca','큭… 좋은 쇠다… 아우렐…'],['vulca','다음엔… 더 좋은 걸 벼려 주마…'],['fairy','아저씨…'],['p','…무기, 잘 쓸게.']],
 c4:[['fairy','근위대장님도 쉬게 됐어요.'],['p','충성도 저주가 되는구나.'],['fairy','다음은 무기고예요. 불이 꺼지지 않는 곳.']],
 c5:[['fairy','불카 아저씨가 아우렐을 기억했어요.'],['p','그 사람, 대장장이였어?'],['fairy','성 최고의 대장장이였어요.'],['fairy','다음은 별의 시계탑… 시간이 이상해요.'],['p','…가 보면 알겠지.']]});
Object.assign(LN.bR,{guard:[['guard','또 왔는가. 명은 바뀌지 않았다.'],['p','그럼 또 쓰러뜨릴게.']],vulca:[['vulca','왔군! 쇠는 두들길수록 단단해지지!'],['p','이번엔 내가 두들긴다.']]});
Object.assign(LN.st,{4:['천장이 반쯤 내려앉았어.','녹슨 갑옷이 여기저기…','근위대 문장이 찢겨 있다.','먼지 사이로 빛이 새어 든다.','발소리가 울린다.'],5:['쇠 냄새가 진하다.','바닥에 쇳물이 흐른다.','망치 소리가 들린다… 어디서?','무기들이 혼자 떨린다.','덥다. 숨이 막혀.']});
LN.tip.push('쇳물 도랑은 밟지 마요. 뜨거워요!','녹 구름 속에선 발이 무거워져요.');

// ===== 34차: 영혼술사 — 오브(도깨비불) 그림·유도 · 둘레를 도는 오브 3개 · 해골 전사 · 망자의 손 · 필살기 '영혼 해방' =====
// 도깨비불: 흰 속불 → 연보라 → 보라 꼬리(불꽃처럼 위·뒤로 흔들림) + 빛 번짐 + 작은 두 눈
function wispD(x,y,z,vx,vy,s,a,ph){const[sx,sy]=iso(x,y,z+Math.sin(T*5+(ph||0))*1.5);let tx=0,ty=-1;const sp=Math.hypot(vx,vy);
 if(sp>.5){const[ax,ay]=iso(x-vx*.06,y-vy*.06,z);tx=ax-sx;ty=ay-sy;const l=Math.hypot(tx,ty)||1;tx=tx/l*.75;ty=ty/l*.75-.45;const l2=Math.hypot(tx,ty)||1;tx/=l2;ty/=l2;}
 const L=(10+Math.min(6,sp*.5))*s,pts=[];for(let i=0;i<=5;i++){const q=i/5,fl=Math.sin(T*19+(ph||0)+i*1.7)*1.5*q*s;pts.push([sx+tx*q*L-ty*fl,sy+ty*q*L+tx*fl,Math.max(.7,(4.2-3.4*q)*s)]);}
 if(!CO){ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(sx,sy,0,sx,sy,12*s);g.addColorStop(0,`rgba(170,110,255,${.5*a})`);g.addColorStop(1,'rgba(110,50,210,0)');ctx.fillStyle=g;ctx.fillRect(sx-12*s,sy-12*s,24*s,24*s);ctx.restore();}
 ctx.save();ctx.globalAlpha=a;const C=(c,d)=>{ctx.fillStyle=CO||c;for(let i=pts.length-1;i>=0;i--){const[px,py,r]=pts[i];ctx.beginPath();ctx.arc(px,py,r+d,0,TAU);ctx.fill();}};
 C('#2a1848',1);C('#7458c0',0);ctx.fillStyle=CO||'#b08cff';for(let i=2;i>=0;i--){const[px,py,r]=pts[i];ctx.beginPath();ctx.arc(px-.4*s,py-.4*s,r*.75,0,TAU);ctx.fill();}
 ctx.fillStyle=CO||'#f6eeff';ctx.beginPath();ctx.arc(sx-.5*s,sy-.6*s,1.9*s,0,TAU);ctx.fill();
 if(s>=.7&&!CO){ctx.fillStyle='#2a1848';const e=Math.max(1,Math.round(s*1.2));ctx.fillRect(Math.round(sx-2.2*s),Math.round(sy-.2*s),e,e);ctx.fillRect(Math.round(sx+.9*s),Math.round(sy-.2*s),e,e);}ctx.restore();}
// 날아가는 오브: 가까운 적을 따라 휘어 들어감 → 한 번 맞히면 주인공에게 돌아옴
function wispU(b,dt){b.z=lerp(b.z,22,.12);if(Math.random()<.55)addP({kind:'glow',x:b.x,y:b.y,z:b.z,dur:.24,s:4,c:'176,120,255',g:0});if(b.back)return;if(b.hit.size){b.back=1;return;}
 b.ht=(b.ht||0)+dt;let t=null,bd=4.6;for(const e of E){if(e.dead||e.hide||e.st==='drop'||e.z>50)continue;const d=Math.hypot(e.x-b.x,e.y-b.y);if(d<bd){bd=d;t=e;}}
 if(t){const sp=Math.hypot(b.vx,b.vy)||1,a0=Math.atan2(b.vy,b.vx),a1=Math.atan2(t.y-b.y,t.x-b.x),da=((a1-a0+PI_*3)%TAU)-PI_,a=a0+Math.sign(da)*Math.min(Math.abs(da),dt*11);b.vx=Math.cos(a)*sp;b.vy=Math.sin(a)*sp;if(b.ht<1.1&&b.ret&&b.t>b.ret-.06)b.t=b.ret-.06;}}
// 꾹: 모은 만큼 오브를 한꺼번에(3 → 6), 끝까지 모으면 크고 공포
function soulVolley(g){const fu=g>=1,n=fu?6:3+Math.floor(g*2.99);fireShot({look:'wisp',n_:n,spread:.32+.1*n,spd:12,life:1.6,ret:.62,r:fu?.34:.27,kb:3+3*g,pierce:99,tier:fu?'skill':'heavy',db:fu?'fear':null},S.atk*lerp(1.1,2.3,g));
 kAround(8+Math.round(8*g));uDRing(P.x,P.y,.9+.5*g,'176,120,255',.3,2);if(fu)U.ca=Math.max(U.ca||0,.1);G.shake=Math.max(G.shake,2+3*g);sfx('uGhost');}
// 몸 둘레를 도는 오브 3개(날아간 만큼 줄어듦) + 해골 전사
function soulList(L){if(!CH||CH.w!=='soul'||!P||P.st==='dead')return;let out=0;for(const b of B)if(b.type==='shot'&&b.look==='wisp')out++;const n=Math.max(0,3-out);
 for(let i=0;i<n;i++){const a=T*2.1+i*TAU/3,x=P.x+Math.cos(a)*.6,y=P.y+Math.sin(a)*.42,z=P.z+25+Math.sin(T*3+i*2)*3;L.push({d:y,f:()=>wispD(x,y,z,0,0,.92,1,i*3)});}
 skelList(L);}
// ---- 해골 전사: 둘, 상시 유지. 쓰러지면 24초 뒤 주인공 곁에서 다시 일어남. 적 곁에 있으면 체력이 깎임 ----
let SKEL=[],SKP=null;const SKREV=24;
const skelMax=()=>S?Math.round(S.maxhp*.7):70;
function skelReset(){SKEL=[];SKP=P;SKEL.map=G.map;}
function skelSpot(i){const a=P.face+PI_+(i?1:-1)*1.1;let x=P.x+Math.cos(a)*1,y=P.y+Math.sin(a)*1;if(!walkable(x,y,.2)){x=P.x;y=P.y;}return[x,y];}
function skelRaise(k){const[x,y]=skelSpot(k.i);Object.assign(k,{x,y,z:0,hp:skelMax(),st:'rise',t:0,cd:.5,dead:0,rv:0,fl:0,face:P.face,mv:0,buf:0});
 for(let j=0;j<14;j++)addP({kind:'glow',x:x+rnd(-.4,.4),y:y+rnd(-.3,.3),z:rnd(0,8),vx:0,vy:0,vz:rnd(30,80),g:0,dur:rnd(.4,.8),s:rnd(3,6),c:'176,120,255'});dust(x,y,5,1);FX.push({k:'ring',x,y,R:.8,t:0,dur:.35,c:'176,120,255'});sfx('land');}
function skelTgt(k,R){let t=null,bd=R;for(const e of E){if(e.dead||e.hide||e.st==='drop'||e.z>40)continue;if(Math.hypot(e.x-P.x,e.y-P.y)>9.5)continue;const d=Math.hypot(e.x-k.x,e.y-k.y);if(d<bd){bd=d;t=e;}}return t;}
function soulSummon(s){if(!CH||CH.w!=='soul')return;if(SKP!==P)skelReset();
 for(let i=SKEL.length;i<2;i++){const k={i};SKEL.push(k);skelRaise(k);}
 for(const k of SKEL){if(k.dead){k.rv=Math.max(0,k.rv-4);continue;}if(k.st==='rise')continue;k.hp=Math.min(skelMax(),k.hp+skelMax()*.4);k.buf=6;const t=skelTgt(k,8);if(t){k.st='leap';k.t=0;k.lx0=k.x;k.ly0=k.y;k.lx1=t.x;k.ly1=t.y;k.tg=t;}}
 uDRing(P.x,P.y,1.3,'176,120,255',.35,2);uLight(P.x,P.y,'176,120,255',2,.4,1);sfx('uGhost');}
function skelMove(k,ux,uy,v,dt){const nx=k.x+ux*v*dt,ny=k.y+uy*v*dt;if(walkable(nx,k.y,.2))k.x=nx;if(walkable(k.x,ny,.2))k.y=ny;k.mv=v;}
function skelHit(k,e,mul,fear){const h0=HSRC,kd=KDB;HSRC='item';KDB=fear?{k:'fear',v:1}:null;SUMF=true;try{const cr=rollC();hurtEnemy(e,S.atk*mul*(k.buf>0?1.3:1)*(cr?1.8:1),e.x-k.x||.01,e.y-k.y,2,0,.2,cr);hitSpark(e.x,e.y,e.z+14,cr,'light',e);}finally{HSRC=h0;KDB=kd;SUMF=false;}}
function skelSlam(k){const R=1.4*S.areaMul;FX.push({k:'ring',x:k.x,y:k.y,R,t:0,dur:.3,c:'176,120,255'});uDRing(k.x,k.y,R,'176,120,255',.3,2);dust(k.x,k.y,6,1.4);G.shake=Math.max(G.shake,4);sfx('slam');
 for(const e of E){if(e.dead||e.hide||e.st==='drop'||e.z>50)continue;if(Math.hypot(e.x-k.x,e.y-k.y)<R+e.r)skelHit(k,e,1.6,1);}}
function skelDie(k){k.dead=1;k.rv=SKREV;k.st='dead';for(let j=0;j<12;j++)addP({kind:'chunk',x:k.x,y:k.y,z:rnd(6,24),vx:rnd(-2,2),vy:rnd(-1.4,1.4),vz:rnd(60,180),dur:rnd(.6,1),s:rnd(1.5,2.6),c:j%3?'#e8e0cc':'#a89f8c',bounce:1});
 for(let j=0;j<8;j++)addP({kind:'glow',x:k.x,y:k.y,z:rnd(8,24),vx:rnd(-.4,.4),vy:rnd(-.4,.4),vz:rnd(30,70),g:0,dur:.7,s:4,c:'176,120,255'});sfx('break');}
function soulTick(dt){if(!CH||CH.w!=='soul'){if(SKEL.length)SKEL=[];return;}if(SKP!==P)skelReset();if(!SKEL.length||!P||P.st==='dead')return;
 if(G.map!==SKEL.map){SKEL.map=G.map;for(const k of SKEL)if(!k.dead)skelRaise(k);}
 for(const k of SKEL){k.t+=dt;k.fl=Math.max(0,k.fl-dt);
  if(k.dead){k.rv-=dt;if(k.rv<=0)skelRaise(k);continue;}
  if(k.buf>0)k.buf-=dt;
  if(k.st==='rise'){if(k.t>=.55){k.st='idle';k.t=0;}continue;}
  if(k.st==='leap'){const q=Math.min(1,k.t/.42),tg=k.tg;if(tg&&!tg.dead){k.lx1=tg.x;k.ly1=tg.y;}k.x=lerp(k.lx0,k.lx1,q);k.y=lerp(k.ly0,k.ly1,q);k.z=Math.sin(q*PI_)*46;if(q>=1){k.z=0;k.st='atk';k.t=0;skelSlam(k);}continue;}
  let dm=0;for(const e of E){if(e.dead||e.hide||e.st==='drop'||e.type==='dummy'||e.stun>0||e.fear>0||e.z>40)continue;if(Math.hypot(e.x-k.x,e.y-k.y)<e.r+.5)dm+=(e.type==='boss'?16:6)*(e.dm||1);}
  if(dm>0){k.hp-=dm*dt;if(Math.random()<dt*3)k.fl=.07;if(k.hp<=0){skelDie(k);continue;}}
  if(k.st==='atk'){if(k.t>=.32){k.st='idle';k.t=0;}continue;}
  const tg=skelTgt(k,7);
  if(tg){const dx=tg.x-k.x,dy=tg.y-k.y,d=Math.hypot(dx,dy)||1;k.face=Math.atan2(dy,dx);
   if(d>tg.r+.55)skelMove(k,dx/d,dy/d,3.9,dt);else{k.mv=0;k.cd-=dt*(k.buf>0?1.6:1);if(k.cd<=0){k.cd=.9;k.st='atk';k.t=0;skelHit(k,tg,.55,Math.random()<.15);if(Math.random()<.5)sfx('tink');}}}
  else{const[gx,gy]=skelSpot(k.i),dx=gx-k.x,dy=gy-k.y,d=Math.hypot(dx,dy);if(d>9){k.x=gx;k.y=gy;}else if(d>.35){k.face=Math.atan2(dy,dx);skelMove(k,dx/d,dy/d,Math.min(5.6,2+d*2.4),dt);}else k.mv=0;}}}
// 해골 그림(화면 픽셀): 뼈 + 보라 영혼 핵·눈 + 해진 보라 천 + 녹슨 검. 쓰러져 있으면 주인공 곁에 작은 혼불 + 부활까지 남은 고리
function skelList(L){for(const k of SKEL){if(k.dead){const a=T*1.4+k.i*PI_,x=P.x+Math.cos(a)*.75,y=P.y+Math.sin(a)*.5,q=1-k.rv/SKREV;L.push({d:y,f:()=>{wispD(x,y,P.z+14,0,0,.45,.55,k.i*5);const[sx,sy]=iso(x,y,P.z+14);ctx.strokeStyle='rgba(200,170,255,.75)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(sx,sy,5,-PI_/2,-PI_/2+q*TAU);ctx.stroke();}});continue;}
  shadow(k.x,k.y,.24,k.z,.32);L.push({d:k.y,f:()=>drawSkel(k)});}}
function drawSkel(k){const[sx,sy]=iso(k.x,k.y,k.z),X=Math.round(sx),Y=Math.round(sy),dir=Math.cos(k.face)>=0?1:-1,fl=k.fl>0,o='#2a1a24',B=fl?'#ffffff':'#e8e0cc',b=fl?'#ffffff':'#a89f8c',V=fl?'#ffffff':'#d8b8ff',Rg=fl?'#ffffff':'#4a2f86',RgD=fl?'#ffffff':'#2a1848',
  R=(a,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(X+(dir>0?a:-a-w),Y+y,w,h);},st=k.mv>.3?Math.floor(T*9+k.i*3)%2:0,br=Math.round(Math.sin(T*2.4+k.i)*.6),rise=k.st==='rise'?clamp(k.t/.55,0,1):1;
 ctx.save();if(rise<1){ctx.beginPath();ctx.rect(X-30,Y-60,60,61);ctx.clip();ctx.translate(0,Math.round((1-rise)*30));}
 // 다리
 R(-4,-10+st,3,10-st,o);R(1,-10+(1-st),3,10-(1-st),o);R(-3,-9+st,1,8-st,B);R(2,-9+(1-st),1,8-(1-st),B);R(-5,-1,4,1,o);R(1,-1,4,1,o);
 // 해진 보라 천(허리)
 R(-5,-14,11,6,RgD);R(-4,-14,9,4,Rg);R(-5,-8,2,2,RgD);R(-1,-8,2,3,RgD);R(3,-8,2,2,RgD);
 // 갈비뼈·척추 + 영혼 핵
 R(-6,-24+br,13,11,o);R(-5,-23+br,11,9,b);for(let j=0;j<4;j++)R(-5,-22+br+j*2,11,1,B);R(0,-23+br,1,10,B);
 // 뒤 팔
 R(-8,-23+br,3,10,o);R(-7,-22+br,1,8,b);
 // 머리(해골)
 R(-4,-35+br,9,1,o);R(-6,-34+br,13,1,o);R(-7,-33+br,15,7,o);R(-6,-26+br,13,2,o);R(-5,-34+br,11,1,B);R(-6,-33+br,13,7,B);R(-5,-26+br,11,1,b);R(-4,-34+br,7,1,'#f6f2e6');R(-6,-33+br,4,1,'#f6f2e6');
 R(-4,-24+br,9,3,o);R(-3,-24+br,7,2,b);R(-2,-24+br,1,2,o);R(0,-24+br,1,2,o);R(2,-24+br,1,2,o);
 R(-4,-31+br,3,3,o);R(2,-31+br,3,3,o);R(0,-27+br,1,1,o);
 ctx.restore();
 // 앞 팔 + 녹슨 검(공격 때 휘두름)
 const at=k.st==='atk'?clamp(k.t/.22,0,1):-1,ang=at>=0?lerp(-2.2,.6,eOut(at)):.9+Math.sin(T*2+k.i)*.05,hx=X+dir*7,hy=Y-19+br+Math.round((1-rise)*30),ex=hx+dir*Math.cos(ang)*13,ey=hy+Math.sin(ang)*13;
 if(rise>.6){ln([X+dir*5,Y-22+br+Math.round((1-rise)*30)],[hx,hy],3,o);ln([X+dir*5,Y-22+br+Math.round((1-rise)*30)],[hx,hy],1.2,B);ln([hx,hy],[ex,ey],3.4,o);ln([hx,hy],[ex,ey],1.6,fl?'#ffffff':'#8a94b8');ln([hx-dir*1.6,hy-1.6],[hx+dir*1.6,hy+1.6],2,o);}
 // 빛: 눈·영혼 핵(빛 번짐)
 const yo=Math.round((1-rise)*30);if(rise>.3){ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=V;const ex2=dir>0?0:-1;ctx.fillRect(X+(dir>0?-3:1)+ex2,Y-30+br+yo,1,1);ctx.fillRect(X+(dir>0?3:-4)+ex2,Y-30+br+yo,1,1);
  if(!CO){const g=ctx.createRadialGradient(X,Y-19+br+yo,0,X,Y-19+br+yo,7);g.addColorStop(0,'rgba(200,160,255,.75)');g.addColorStop(1,'rgba(120,60,220,0)');ctx.fillStyle=g;ctx.fillRect(X-7,Y-26+br+yo,14,14);}
  ctx.fillStyle='#f0e4ff';ctx.fillRect(X-1,Y-20+br+yo,2,2);if(k.buf>0&&!CO){ctx.fillStyle='rgba(176,120,255,.35)';ctx.fillRect(X-7,Y-35+br+yo,14,36);}ctx.restore();}
 if(k.hp<skelMax()-.5&&rise>=1){const w=14,q=clamp(k.hp/skelMax(),0,1);ctx.fillStyle='#1a1420';ctx.fillRect(X-w/2-1,Y-40+br,w+2,3);ctx.fillStyle='#b08cff';ctx.fillRect(X-w/2,Y-39+br,Math.round(w*q),1);}}
// 망자의 손: 그 자리에서 뼈 손 셋이 솟아 움켜쥠 + 바닥 보라 원
function ghandFx(s,pt){const x=P.bx+Math.cos(P.face)*pt[0],y=P.by+Math.sin(P.face)*pt[0],R=pt[1]*S.areaMul;if(solid(x,y))return;uLight(x,y,'176,120,255',R*1.4,.5,1);
 const H=[0,1,2].map(i=>({a:i/3*TAU+rnd(-.4,.4),r:R*rnd(.25,.6),s:rnd(.85,1.15)}));
 FX.push({k:'u',t:0,dur:.7,draw:f=>{const q=f.t/f.dur,up=eOut(Math.min(1,q*4)),dn=q>.7?(q-.7)/.3:0;
  {const[cx,cy]=iso(x,y,0);ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgba(176,120,255,${.6*(1-q)})`;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(cx,cy,R*TX,R*TY,0,0,TAU);ctx.stroke();ctx.restore();}
  for(const h of H){const hx=x+Math.cos(h.a)*h.r,hy=y+Math.sin(h.a)*h.r,[bx,by]=iso(hx,hy,0),L=16*h.s*up*(1-dn),gr=q>.3?1:0;ctx.lineCap='round';
   ln([bx,by],[bx,by-L],4,'#2a1a24');ln([bx,by],[bx,by-L],2,'#e8e0cc');
   for(let j=-2;j<=2;j++){const fx=bx+j*1.6,fy=by-L,tx=fx+j*(gr?.3:1.2),ty=fy-(gr?2.4:5)*h.s*up;ln([fx,fy],[tx,ty],2.2,'#2a1a24');ln([fx,fy],[tx,ty],1,'#f2ecdc');}
   ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(190,140,255,${.5*(1-q)})`;ctx.fillRect(bx-2,by-L*.5,4,3);ctx.restore();}}});
 for(let j=0;j<8;j++)addP({kind:'glow',x:x+rnd(-R,R)*.6,y:y+rnd(-R,R)*.6,z:2,vx:0,vy:0,vz:rnd(40,90),g:0,dur:.6,s:4,c:'176,120,255'});}
UPOSE.pray=o=>Object.assign(o,{swH:.15,swE:1.3,hF:.1,hS:.08,hZ:22,oh:[.12,.06,22],glow:1,lean:-1,jz:5+Math.sin(T*3)*1.6});
// 필살기 '영혼 해방': 제자리에서 눈을 감고 떠오름 → 손짓할 때마다 영혼이 뿜어져 화면을 빠르게 휘저음(지나간 적마다 한 번씩) → 모두 위로 모였다가 팡! 보이는 모든 적 마무리 일격
ULT.soul={n:'영혼 해방',col:'190,140,255',eyes:3.3,d:'제자리에서 눈을 감고 손짓할 때마다 영혼이 뿜어져 나와 화면을 휘젓고, 마지막에 한데 모여 터지며 보이는 모든 적에게 큰 피해',go(u){
 u.end=4.05;u.pose=UPOSE.pray;const sp=[],o=[P.x,P.y];let conv=0,fT=0;
 const spawn=(n,k)=>{for(let i=0;i<n;i++){const a=i/n*TAU+rnd(-.3,.3)+k,s=rnd(8,12);sp.push({x:o[0]+Math.cos(a)*.3,y:o[1]+Math.sin(a)*.3,z:rnd(16,32),vx:Math.cos(a)*s,vy:Math.sin(a)*s,ph:rnd(0,9),hit:new Set(),tg:null,re:rnd(.2,.4),sz:rnd(.75,1.2),curl:(Math.random()<.5?-1:1)*rnd(3,7)});}};
 [.15,.58,1.01,1.44,1.87,2.3].forEach((t,i)=>{uAt(t,()=>{u.pose=i%2?UPOSE.cry:UPOSE.raise;spawn(7+i,i*.4);uDRing(o[0],o[1],1+.25*i,U.col,.35,2);uLight(o[0],o[1],U.col,2+.3*i,.4,1);uPix(o[0],o[1],10,10,U.col,1);G.shake=Math.max(G.shake,2+i);sfx(i%2?'orb':'uGhost');});
  uAt(t+.2,()=>{u.pose=UPOSE.pray;});});
 uAt(2.85,()=>{conv=1;u.pose=UPOSE.raise;sfx('uGhost');uLines&&(U.lines=Math.max(U.lines,.6));});
 uAt(3.42,()=>{conv=2;u.pose=UPOSE.cry;for(const s of sp){const a=rnd(0,TAU),v=rnd(14,22);s.x=o[0];s.y=o[1];s.vx=Math.cos(a)*v;s.vy=Math.sin(a)*v;s.ft=0;}
  uImpact(o[0],o[1],U.col,2.4,34);const L=uScrEn();for(const e of L)uHit(e,6,'skill',e.x-o[0],e.y-o[1],7,90);if(L.length)feel('skill',true);
  uCircle(o[0],o[1],3.4,1.5,U.col,{sh:16});G.flash=Math.max(G.flash,.2);sfx('uPop');sfx('slam');});
 U.tick=dt=>{fT-=dt;for(const s of sp){if(s.dead)continue;
   if(conv===2){s.ft+=dt;s.vx*=Math.exp(-2*dt);s.vy*=Math.exp(-2*dt);s.z+=dt*30;if(s.ft>.6)s.dead=1;}
   else if(conv===1){const dx=o[0]-s.x,dy=o[1]-s.y,d=Math.hypot(dx,dy)||1,v=Math.min(28,6+d*10),k=1-Math.exp(-9*dt);s.vx=lerp(s.vx,dx/d*v-dy/d*6,k);s.vy=lerp(s.vy,dy/d*v+dx/d*6,k);s.z=lerp(s.z,38,1-Math.exp(-6*dt));}
   else{s.re-=dt;if(s.re<=0||!s.tg||(s.tg.e&&s.tg.e.dead)){s.re=rnd(.28,.5);const L=uScrEn(),e=L.length&&Math.random()<.75?L[Math.floor(Math.random()*L.length)]:null;if(e)s.tg={e};else{const p=uPt();s.tg={x:p[0],y:p[1]};}}
    const tx=s.tg.e?s.tg.e.x:s.tg.x,ty=s.tg.e?s.tg.e.y:s.tg.y,dx=tx-s.x,dy=ty-s.y,d=Math.hypot(dx,dy)||1,k=1-Math.exp(-4.5*dt);s.vx=lerp(s.vx,dx/d*12-dy/d*s.curl,k);s.vy=lerp(s.vy,dy/d*12+dx/d*s.curl,k);
    for(const e of uEn(.6,s.x,s.y)){if(s.hit.has(e))continue;s.hit.add(e);uHit(e,.26,'light',s.vx,s.vy,1.2,0);if(fT<=0){fT=.08;feel('light',false);sfx('hit');}}}
   s.x=clamp(s.x+s.vx*dt,.6,G.map.w-.6);s.y=clamp(s.y+s.vy*dt,.6,G.map.h-.6);if(Math.random()<dt*14)addP({kind:'glow',x:s.x,y:s.y,z:s.z,dur:.3,s:4,c:U.col,g:0});}};
 FX.push({k:'u',t:0,dur:u.end+.2,draw:()=>{for(const s of sp)if(!s.dead)wispD(s.x,s.y,s.z,s.vx,s.vy,s.sz*(conv===2?1-s.ft/.6:1),conv===2?1-s.ft/.6:1,s.ph);}});}};
KFX.soul={a:'236,224,255',b:'176,120,255',c:'84,44,150',s:'214,180,255',m:'star',h:'burst'};
PASV.soul={n:'영혼 수확',db:['fear'],d:'공포에 질린 적에게 주는 피해 +20% · 보스·정예는 공포 대신 둔화 · 적이 쓰러질 때마다 쓰러진 해골의 부활 시간 2초 감소'};
GEARD.soul={w:['뼈 지팡이','망령의 등불','명계왕의 홀'],c:[['#f2e7d6','#c8bfa8','#6a5a90','#a89bc4','#b08cff','#5a3a24'],['#f6f0ff','#d8ccf0','#5a3a8a','#e8bb55','#c8a0ff','#3a2448'],['#ffffff','#f0e4ff','#46307e','#fff0b0','#8fe3ff','#1d1430']],fx:['200,170,255','176,120,255','210,190,255'],
 ws:'energy',wn:['망령의 날개','유령 나비 날개','명계의 영혼익'],wc:[['#3e2a78','#7458c0','#d8ccf0','190,150,255'],['#46307e','#a88ae6','#ffffff','176,120,255'],['#2a1848','#b08cff','#f6f0ff','210,190,255']]};
Object.assign(ICON,{
 atk_soul:["....V....","...VV....","..VWV.V..","..VWWVV..",".VWWWWV..",".VWkWkV..",".VWWWWV..","..VWWV...","...VV...."],
 soulsw:[".V....V..","VWV..VWV.",".V....V..","....V....","...VWV...","....V....",".V.....V.","VWV...VWV",".V.....V."],
 soulsk:["..#####..",".#######.","##V###V##","##V###V##",".###k###.","..#####..","..#.#.#..","..#####..","........."],
 soulgr:[".#.#.#...",".#.#.#.#.",".#.#.#.#.",".#######.",".#######.","..#####..","..V###V..",".VVVVVVV.","V.V.V.V.V"],
 ult_soul:["................","..V.......V.....",".VWV.....VWV....","..V...V...V.....","......VV........",".....VWV........","....VWWVV....V..","....VWWWV...VWV.","...VWWWWWV...V..","...VWkWkWV......","...VWWWWWV......","....VWWWV.......",".V...VVV.....V..","VWV.........VWV.",".V...........V..","................"]});
WMOD.soul=b=>{b(1,9,0,12,10,0,'#5a3a24');b(1,9,1,12,10,1,'#8a5a34');b(4,8,0,4,11,1,'#a89bc4');b(10,8,0,10,11,1,'#a89bc4');
 for(let y=5;y<=14;y++)for(let x=12;x<=19;x++){const d=Math.hypot(x-15.5,(y-9.5)*.95);if(d>4)continue;b(x,y,0,x,y,1,'#c8bfa8');b(x,y,2,x,y,2,'#f2ecdc');}
 b(16,8,2,17,8,2,'#7458c0');b(16,11,2,17,11,2,'#7458c0');b(18,9,2,18,10,2,'#5a3a8a');
 for(const[x,y,z]of[[14,3,3],[18,4,3],[19,15,3]]){b(x,y,z,x,y,z,'#e4d6ff');b(x-1,y,z,x-1,y,z,'#a88ae6');b(x+1,y,z,x+1,y,z,'#a88ae6');b(x,y-1,z,x,y-1,z,'#a88ae6');}};
// 의상: 명계의 영매 — 남보라 긴 로브(앞 트임·연보라 테), 해진 검보라 망토, 가슴 영혼 보석 브로치, 허리 띠. 머리띠 + 이마 보석
OUTF.soul={pal:{cape:'#2a1848',capeD:'#14101f',lin:'#7458c0',trim:'#b08cff',trimD:'#5a3a8a',acc:'#e4d6ff',accD:'#7458c0',accL:'#ffffff',gem:'#c8a0ff'},
 leg:pal=>({th:'#2a1848',sh:'#2a1848',shD:'#14101f',knee:'#4a2f86',boot:'#2a1848',bootD:'#14101f',toe:pal.trim}),
 arm:pal=>({up:pal.cloth,upL:pal.clothL,cuff:pal.trim,cr:3.2,fw:3.8}),
 back(K){oCape(K,{bot:1.5,w:.24,rag:1.3,back:.12,wv:.9});},
 skirt(K,part){oSkirt(K,{top:11,bot:1.4,r0:.15,r1:.28,col:K.pal.cloth,colD:K.pal.clothD,trim:K.pal.trim,tw:1.4,open:.42,gap:.12,fl:.18,fold:1},part);},
 torso(K){const{bx,by,tw,o,pal,fsy,fsx}=K;oBody(K,pal.cloth,pal.clothL,pal.clothD);
  if(fsy>-.3){const x=bx+fsx*tw*.4;poly([[x-4.2,by-7*o.sqy],[x,by+.5],[x+4.2,by-7*o.sqy]],pal.clothD);ln([x-4.2,by-7*o.sqy],[x,by+.5],1.2,pal.trim);ln([x+4.2,by-7*o.sqy],[x,by+.5],1.2,pal.trim);
   el(x,by-3.2*o.sqy,2.2,2.2,pal.trimD);el(x,by-3.2*o.sqy,1.5,1.5,pal.gem);if(!CO)el(x-.4,by-3.6*o.sqy,.6,.6,'#ffffff');}
  oBelt(K,pal.trimD,0,0,2.2);},
 head(K){const pl=K.pal,pre=[],post=[],q=[];for(let i=0;i<=8;i++){const a=-PI_*.55+i/8*PI_*1.1;q.push(hP(K,Math.cos(a)*.12,Math.sin(a)*.215,12));}
  post.push(()=>{polyS(q,1.4,pl.trimD);const g=hP(K,.13,0,12.2);if(hDep(K,.13,0)>=-.02){el(g[0],g[1],1.5,1.5,pl.trimD);el(g[0],g[1],1,1,pl.gem);}});
  if(K.fem)(hDep(K,-.16,0)<0?pre:post).unshift(HAIRF(()=>oRibbon(K,hW(K,-.16,0,6),{n:5,sg:.045,w0:4.2,w1:2,col:pl.hair,colL:pl.hairL,drop:2.8,f:5,amp:.6,tip:pl.hairD})));
  return HQ(pre,post);}};
HSTY.soul={m:{bang:'swept',len:-.5,side:-.2,fl:1},f:{bang:'part',len:-.9,side:-.8,fl:1}};
FACE.soul={m:{e:'lid'},f:{e:'lid',x:'paint'}};FCOL.soul={z:'#8a5ad8',zf:'#8a5ad8'};
CPOSE.soul=(p,o)=>{const b=Math.sin(T*2),s2=Math.sin(T*1.1+.4);if(p.st==='idle')Object.assign(o,{bob:b*1.3,lean:.6+s2*.3,swH:.45,swE:1.2+b*.04,hF:.14,hS:.17,hZ:15+b,stW:.1,oh:[.22,-.18,20+b*1.2]});
 else if(p.st==='run')Object.assign(o,{swH:.7,swE:.5,hF:.08,hS:.2,hZ:14,lean:4,oh:[.06,-.22,17]});};
UNLC.soul_f={t:'스테이지 4 클리어',v:()=>stc()>=4?1:0,n:1};
KCAT[2][1].push(['soul','f']);
window.__qk={ach:()=>ACH,achBump:(k,n)=>achBump(k,n),unl:()=>UNL2,belian:hp=>belianFight(hp),tutBoss:()=>tutBoss(),pro:()=>PRO,proStart:()=>proStart(),story:()=>STORY,tut:()=>TUT,startTut:()=>startTut(),talkOn:()=>TK.on,tkNext:()=>tkNext(),fai:()=>FAI,bark:(w,t)=>bark(w,t,3,1),shopBuy:()=>shopBuy(),shSel:i=>{SHS=i;shopRender();},EE:()=>E,eb:k=>ebGain(k),ebv:k=>ebv(k),mast:()=>MST,mg:x=>mGain(x),hitE:(e,d)=>hurtEnemy(e,d,0,1,0,0,0,false),St:()=>S,GOD:()=>GOD(),TG:()=>TG,c2:()=>{C2.kit='';c2Show();},escr:()=>{const e=G.boss;if(!e)return null;const[sx,sy]=iso(e.x,e.y,0);return[W/2+(sx-G.camX)*ZOOM,H/2+(sy-G.camY)*ZOOM,ZOOM];},openMap:()=>openMap(),wdbg:()=>{try{const c=document.createElement('canvas');c.width=c.height=100;const K={bx:50,by:50,sxp:[1,0],fsx:0,fsy:1,o:{sqy:1,bob:0},spd:0};const old=ctx;ctx=c.getContext('2d');try{drawWings(K);}finally{ctx=old;}const d=c.getContext('2d').getImageData(0,0,100,100).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return 'px '+n+' GWG '+JSON.stringify(GWG)+' GPV '+JSON.stringify(GPV&&GPV[2]);}catch(e){return 'ERR '+e.message;}},forge:()=>{openForge();},gear:(w,g)=>{GEARS.w[CH.w]=w;GEARS.g[CH.w]=g;applyGear();},get GE(){return GE;},shop:()=>{merSpawnRun();},get mer(){return G.mer;},get CG(){return CG;},setCG:v=>{CG=v;cgSave();},stageEnd:()=>stageEnd(),csel:()=>{openCsel();},bossP:p=>{const e=G.boss;if(e){killTG(e);e.hide=0;e.rtS=0;e.z=0;e.forceP=p;e.st='chase';e.cd=0;e.t=0;}},prev:(k,i)=>openSkP(k,i||0),prevClose:()=>closeSkP(),bgm:{area:(k,i)=>bgmArea(k,i),chain:()=>bgmChain(BGM.n),play:n=>playBgm(n)},headPv:(id,g)=>{SEL.c=id;SEL.g=g;applySel();const n=Math.ceil(HR*2.9)|1,c2=document.createElement('canvas');c2.width=n*9;c2.height=n;const x2=c2.getContext('2d'),pv=ctx;ctx=x2;try{for(let i=0;i<9;i++){const a=i*Math.PI/8;ctx.setTransform(1,0,0,1,0,0);drawHead(n/2+i*n,n/2-6.4+HR*.95,Math.sin(a),Math.cos(a),PK,g);}}finally{ctx=pv;}return c2.toDataURL();},clean:v=>{CLEAN=v;},setHR:(r,b,e)=>{HR=r;if(b)BSC=b;if(e)EYA=e;for(const k in HMAP)delete HMAP[k];},stage:n=>{STCLR=n;try{localStorage.setItem('qk.stage.v1',String(n));}catch(e){}},PRV,MAP,get bi(){return G.bi;},bossPat:p=>{const e=G.boss;if(e){e.lastP='';e.st=p;e.t=0;}},ss:SS,SB,BGM,SEL,BTN,applySel,CHAR,SKD,get CH(){return CH;},pick:(id,g)=>{SEL.c=id;if(g)SEL.g=g;applySel();},hurt:(d,x,y)=>hurtPlayer(d,x,y),get map(){return G.map;},get U(){return U;},scr:()=>{const[sx,sy]=iso(P.x,P.y,0);return[W/2+(sx-G.camX)*ZOOM,H/2+(sy-G.camY)*ZOOM];},G,get P(){return P;},get E(){return E;},get FX(){return FX;},get B(){return B;},kdb:(e,k,v)=>dbf(e,k,v),get S(){return S;},start:()=>$('startBtn').click(),room:n=>{G.room=n;newRoom();},lay:(l,sec,cache)=>{G.forceLay=l||null;G.forceSec=sec||null;G.forceCache=!!cache;},crack:()=>{const m=G.map;if(m.sec&&!m.sec.open){m.sec.crack.hp=1;m.sec.crack.cool=0;crackHit();}},get LOOT(){return LOOT;},ITEM,get IA(){return IA;},give:id=>gainItem(id||itemRoll()),scroll:()=>gainScroll(),drop:()=>dropItem(P.x+1,P.y),codex:openCodex,get IU(){return IU;},spawn:(t)=>{const e=mkEnemy(t,P.x+2,P.y-2);e.z=0;e.st='chase';E.push(e);return e;},setItems:ids=>{for(const id of [...S.items])itemDrop(id);ids.forEach(id=>itemAdd(id));},XFX,get TXT(){return TXT;},itemOk:id=>itemOk(ITEMI[id])};
})();
