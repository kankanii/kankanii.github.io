/* ============================================================
   VELVET TRAP — player
   ============================================================ */
(() => {
  'use strict';

  const IMG = {
    cover:   'assets/cover.jpg',
    cecilia: 'assets/cast-cecilia.jpg',
    leon:    'assets/cast-leon.jpg',
    eve:     'assets/cast-eve.jpg',
    cassian: 'assets/cast-cassian.jpg',
    s1: 'assets/s01-toast.jpg',
    s2: 'assets/s02-entrance.jpg',
    s3: 'assets/s03-whisper.jpg',
    s4: 'assets/s04-shawl.jpg',
    s5: 'assets/s05-kiss.jpg',
    s6: 'assets/s06-shadow.jpg',
    s7: 'assets/s07-mirror.jpg'
  };

  /* ---------- camera presets: [scale, translateX%, translateY%] ---------- */
  const K = {
    inSlow:  [[1.02,  0.0,  0.0], [1.14, -1.6, -1.3]],
    inClose: [[1.06,  0.0,  0.0], [1.24, -2.2, -2.0]],
    outSlow: [[1.15,  0.0,  1.1], [1.03,  0.0,  0.0]],
    panL:    [[1.10,  2.2, -0.4], [1.15, -2.2, -1.0]],
    panR:    [[1.10, -2.2, -0.6], [1.15,  2.2,  0.4]],
    up:      [[1.09,  0.0,  2.6], [1.18,  0.0, -2.4]],
    down:    [[1.18,  0.0, -2.2], [1.07,  0.0,  2.6]],
    hold:    [[1.06,  0.0,  0.0], [1.10, -0.7, -0.7]]
  };

  const SCENE1 = 'S#1 · 로젠 공작저 대연회장 · 밤';
  const SCENE2 = 'S#2 · 연회장 테라스 · 밤';

  /* ============================================================
     EPISODE 1 — 붉은 와인과 검은 레이스
     ============================================================ */
  const BEATS = [
    { type:'card', img:IMG.s1, scene:SCENE1, dur:5200, ken:K.inSlow,
      no:'제 1 화', title:'붉은 와인과 검은 레이스', sceneLine:'로젠 공작저 대연회장 · 밤', fx:'rustle' },

    { type:'narration', img:IMG.s1, scene:SCENE1, dur:6600, ken:K.inSlow,
      text:'화려한 샹들리에 아래, 샴페인 잔이 부딪히는 소리. 귀족들의 은밀한 수군거림.', fx:'clink' },

    { type:'narration', img:IMG.s1, scene:SCENE1, dur:7200, ken:K.inClose,
      text:'연회장 중앙, 세실리아가 우아하게 미소 지으며 잔을 든다. 손가락에 낀 거대한 루비 반지가 번뜩인다.', fx:'clink' },

    { type:'direction', img:IMG.s2, scene:SCENE1, dur:8000, ken:K.panR,
      text:'그때, 연회장 입구가 소란스러워진다. 레온 공작이 자신의 아내가 아닌, 적갈색 숏컷의 이브의 허리를 감싼 채 당당히 들어선다.' },

    { type:'dialogue', img:IMG.s2, scene:SCENE1, dur:6600, ken:K.inClose, speaker:'귀족 1', tone:'속삭임',
      text:'“저거 봐. 공작 전하께서 또 발렌타인 백작부인을 데리고 오셨어.”' },

    { type:'dialogue', img:IMG.s2, scene:SCENE1, dur:7600, ken:K.panL, speaker:'귀족 2', tone:'속삭임',
      text:'“로젠 공작부인 체면이 말이 아니겠군. 역시 몰락한 남작가 출신이라 쫓겨나도 할 말이 없지.”' },

    { type:'narration', img:IMG.cecilia, scene:SCENE1, dur:5200, ken:K.inClose,
      text:'세실리아의 미소가, 미세하게 굳는다.', fx:'pulse' },

    { type:'narration', img:IMG.s3, scene:SCENE1, dur:6400, ken:K.panR,
      text:'이브가 보란 듯이 레온의 귓가에 입술을 대고, 웃는다.' },

    { type:'narration', img:IMG.s3, scene:SCENE1, dur:6800, ken:K.inClose,
      text:'그리고 세실리아를 향해, 천천히 잔을 들어 올린다. 도발적인 눈빛.' },

    { type:'card', img:IMG.s4, scene:SCENE2, dur:4200, ken:K.down,
      no:'제 2 장', title:'연회장 테라스', sceneLine:'달빛 · 붉은 와인 · 검은 레이스', fx:'rustle' },

    { type:'narration', img:IMG.s4, scene:SCENE2, dur:6200, ken:K.inSlow,
      text:'세실리아가 붉은 와인을 들이켠다. 등 뒤로 다가오는 인기척.' },

    { type:'narration', img:IMG.s4, scene:SCENE2, dur:6400, ken:K.panL,
      text:'은발의 수석 시종장 카시안이, 숄을 그녀의 어깨에 둘러준다.' },

    { type:'narration', img:IMG.s4, scene:SCENE2, dur:6800, ken:K.inClose,
      text:'카시안의 손길이 어깨를 타고, 쇄골 아래로 은밀하게 미끄러진다.' },

    { type:'dialogue', img:IMG.s4, scene:SCENE2, dur:7400, ken:K.hold, speaker:'카시안',
      text:'“모욕당하셨군요, 마님. 허락만 하시면 지금 당장 저 계집의 목을…”' },

    { type:'dialogue', img:IMG.s5, scene:SCENE2, dur:8200, ken:K.inClose, speaker:'세실리아',
      text:'“시끄러워, 카시안. 개가 짖는다고 같이 짖으면 나만 우스워져. 대신…”' },

    { type:'narration', img:IMG.s5, scene:SCENE2, dur:6400, ken:K.inSlow,
      text:'세실리아가 카시안의 붉은 입술에, 거칠게 입을 맞춘다.' },

    { type:'direction', img:IMG.s6, scene:SCENE2, dur:6600, ken:K.panR, fx:'shadow',
      text:'테라스 커튼 뒤, 어둠 속에서 두 사람의 그림자가 얽힌다.' },

    { type:'narration', img:IMG.s7, scene:SCENE2, dur:5800, ken:K.inSlow, fx:'flash',
      text:'그 순간, 커튼 틈새로 누군가의 시선이 스친다.' },

    { type:'narration', img:IMG.s7, scene:SCENE2, dur:8600, ken:K.inClose, fx:'flash',
      text:'이브. 그녀는 두 사람의 정사를 목격하고, 손안의 ‘마도 거울 조각’을 들어 셔터를 누르듯 빛을 반사시킨다.' },

    { type:'direction', img:IMG.s7, scene:SCENE2, dur:6200, ken:K.up, fx:'flashSting',
      text:'이브의 입꼬리가, 기괴하게 올라간다.' }
  ];

  /* ============================================================
     CAST
     ============================================================ */
  const CAST = [
    {
      img:IMG.cecilia, role:'로젠 공작부인', name:'세실리아 로젠', en:'CECILIA ROSEN', age:'28세',
      desc:'가문의 몰락을 막으려 로젠 공작과 정략결혼한 여자. 화려한 웃음 뒤에 독사를 품은, 이 집의 실질적 안주인.',
      tags:['백금발 · 푸른 눈','루비 반지','화려한 가면']
    },
    {
      img:IMG.leon, role:'로젠 공작', name:'레온 로젠', en:'LEON ROSEN', age:'34세',
      desc:'냉혈한처럼 보이지만, 아내를 방치한 채 정부의 귓가에만 살아 있는 위선자. 이브에게는 한없이 약하다.',
      tags:['흑발 올백','190cm의 체격','위선']
    },
    {
      img:IMG.eve, role:'발렌타인 백작부인', name:'이브 발렌타인', en:'EVE VALENTINE', age:'25세',
      desc:'귀족 사회의 룰을 비웃는 팜므파탈. 레온의 정부이자, 세실리아의 은밀한 비밀까지 쥐고 있는 유일한 사람.',
      tags:['적갈색 숏컷','고양이상 녹안','증거 수집가']
    },
    {
      img:IMG.cassian, role:'수석 시종장 겸 기사', name:'카시안', en:'CASSIAN', age:'29세',
      desc:'세실리아가 친정에서 데려온 유일한 심복. 충성과 욕망 사이에서, 매번 그녀를 택한다.',
      tags:['은발 반묶음','눈가의 흉터','금기의 밀회']
    }
  ];

  /* ============================================================
     20부작 기획 개요
     ============================================================ */
  const EPISODES = [
    ['붉은 와인과 검은 레이스','연회장의 수군거림, 테라스의 밀회, 그리고 커튼 뒤의 거울.'],
    ['거울 속의 증인','마도 거울에 남은 빛 한 조각이, 로젠가의 가장 오래된 적에게로 간다.'],
    ['초대받지 않은 손님','황실 사절이 도착한다. 연회장의 모든 웃음이 계산으로 바뀐다.'],
    ['공작의 서재, 잠긴 서랍','세실리아가 남편의 서재에서 발견한 것은 편지가 아니라, 명단이었다.'],
    ['첫 번째 거래','이브가 처음으로 값을 부른다. 세실리아는 값을 깎지 않는다.'],
    ['황실의 사생아','이브의 출생이 흔들리자, 레온이 처음으로 아내의 이름을 부른다.'],
    ['폭로의 밤','거울이 연회장에 걸린다. 비춰진 것은 한 사람이 아니었다.'],
    ['반격의 와인','세실리아가 건배를 제안한다. 잔이 부서지는 소리는 그다음이다.'],
    ['카시안의 충성','카시안이 명령을 거부한다. 세실리아는 처음으로 그를 의심한다.'],
    ['덫의 설계자','누가 누구를 위해 덫을 놓았는지, 이제는 설계자도 헷갈린다.'],
    ['두 개의 계약서','같은 날짜, 같은 서명, 다른 조건. 공작가는 둘 중 하나만 살 수 있다.'],
    ['붉은 장미의 의미','장미는 사랑이 아니라, 죽은 사람의 이름이었다.'],
    ['이브의 초상화','누군가 이브의 초상화를 그린다. 값은 목숨 하나.'],
    ['심판대 위의 공작부인','몰락한 남작가의 딸이, 황실의 심판대에 선다.'],
    ['마도 거울의 진실','거울은 거짓을 비추지 않는다. 다만, 비춘 것을 기억할 뿐.'],
    ['배신의 값','카시안이 마지막으로 무릎을 꿇는다. 누구에게인지는 말하지 않는다.'],
    ['로젠의 마지막 연회','초대장은 네 장. 돌아온 사람은 세 명이었다.'],
    ['불타는 레이스','검은 레이스가 타면, 그 재에서 이름 하나가 나온다.'],
    ['왕관 없는 여자','공작부인도, 백작부인도 아닌 여자가 성문 앞에 선다.'],
    ['벨벳의 덫','덫을 놓은 자와 걸린 자가, 마지막 잔을 나눠 든다.']
  ];

  /* ============================================================
     AUDIO — dark ambient + sfx (Web Audio API)
     ============================================================ */
  const Sound = {
    ctx:null, master:null, musicBus:null, sfxBus:null, reverb:null,
    enabled:true, started:false, schedTimer:null, nextNote:0, nextPulse:0,

    init(){
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = 0;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 22;
      comp.ratio.value = 3;
      comp.attack.value = 0.008;
      comp.release.value = 0.3;
      master.connect(comp).connect(ctx.destination);
      this.master = master;

      // plate-ish reverb
      const len = Math.floor(ctx.sampleRate * 2.8);
      const imp = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++){
        const d = imp.getChannelData(c);
        for (let i = 0; i < len; i++){
          const t = i / len;
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.1) * (1 - t * 0.2);
        }
      }
      const conv = ctx.createConvolver();
      conv.buffer = imp;
      const wet = ctx.createGain();
      wet.gain.value = 0.85;
      conv.connect(wet).connect(master);
      this.reverb = conv;

      const musicBus = ctx.createGain();
      musicBus.gain.value = 1;
      musicBus.connect(master);
      this.musicBus = musicBus;

      const sfxBus = ctx.createGain();
      sfxBus.gain.value = 1;
      sfxBus.connect(master);
      this.sfxBus = sfxBus;

      this.buildDrone();
      this.buildNoiseBed();
      this.started = true;
    },

    buildDrone(){
      const ctx = this.ctx;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      filter.Q.value = 0.8;

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.9;
      filter.connect(droneGain);
      droneGain.connect(this.musicBus);

      const send = ctx.createGain();
      send.gain.value = 0.4;
      droneGain.connect(send).connect(this.reverb);

      const write = (type, freq, detune, gainVal) => {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = freq;
        o.detune.value = detune;
        const g = ctx.createGain();
        g.gain.value = gainVal;
        o.connect(g).connect(filter);
        o.start();
        return o;
      };
      write('sawtooth', 73.42, -4, 0.055);
      write('sawtooth', 110.00, 6, 0.030);
      write('triangle', 146.83, 0, 0.016);
      write('sine', 36.71, 0, 0.070);

      // slow breathing of the filter
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.045;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 150;
      lfo.connect(lfoGain).connect(filter.frequency);
      lfo.start();
    },

    buildNoiseBed(){
      const ctx = this.ctx;
      const len = Math.floor(ctx.sampleRate * 4);
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++){
        const d = buf.getChannelData(c);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++){
          const w = Math.random() * 2 - 1;
          b0 = 0.99765 * b0 + w * 0.0990460;
          b1 = 0.96300 * b1 + w * 0.2965164;
          b2 = 0.57000 * b2 + w * 1.0526913;
          d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.10;
        }
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 900;
      const g = ctx.createGain();
      g.gain.value = 0.035;
      src.connect(lp).connect(g).connect(this.musicBus);
      src.start();
    },

    pluck(freq, when, vel){
      const ctx = this.ctx;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(0.11 * vel, when + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 2.4);

      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      if (pan) pan.pan.value = Math.random() * 1.4 - 0.7;

      const o1 = ctx.createOscillator();
      o1.type = 'triangle';
      o1.frequency.value = freq;
      const o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.value = freq * 2.005;
      const g2 = ctx.createGain();
      g2.gain.value = 0.28;

      o1.connect(g);
      o2.connect(g2).connect(g);
      if (pan){ g.connect(pan); pan.connect(this.musicBus); pan.connect(this.reverb); }
      else { g.connect(this.musicBus); g.connect(this.reverb); }

      o1.start(when); o1.stop(when + 2.6);
      o2.start(when); o2.stop(when + 2.6);
    },

    pulse(when){
      const ctx = this.ctx;
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(58, when);
      o.frequency.exponentialRampToValueAtTime(41, when + 0.5);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(0.075, when + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 1.5);
      o.connect(g).connect(this.musicBus);
      o.start(when); o.stop(when + 1.6);
    },

    schedule(){
      if (!this.ctx) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      if (this.nextNote < now) this.nextNote = now + 1.6;
      const notes = [293.66, 349.23, 392.00, 440.00, 523.25, 587.33, 698.46];
      while (this.nextNote < now + 5){
        const f = notes[Math.floor(Math.random() * notes.length)];
        this.pluck(f, this.nextNote, 0.55 + Math.random() * 0.45);
        if (Math.random() < 0.28) this.pluck(f * 1.5, this.nextNote + 0.09, 0.3);
        this.nextNote += 2.6 + Math.random() * 2.6;
      }
      if (this.nextPulse < now) this.nextPulse = now + 3.4;
      while (this.nextPulse < now + 5){
        this.pulse(this.nextPulse);
        this.nextPulse += 5.2 + Math.random() * 1.6;
      }
    },

    enable(){
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      this.enabled = true;
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(0.85, this.ctx.currentTime, 0.8);
      this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
      this.musicBus.gain.setTargetAtTime(1, this.ctx.currentTime, 0.6);
      if (!this.schedTimer){
        this.nextNote = this.ctx.currentTime + 1.8;
        this.nextPulse = this.ctx.currentTime + 4.2;
        this.schedTimer = setInterval(() => this.schedule(), 900);
        this.schedule();
      }
    },

    disable(){
      if (!this.ctx) return;
      this.enabled = false;
      this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
      if (this.schedTimer){ clearInterval(this.schedTimer); this.schedTimer = null; }
    },

    duck(on){
      if (!this.ctx || !this.enabled) return;
      this.musicBus.gain.setTargetAtTime(on ? 0.45 : 1, this.ctx.currentTime, 0.5);
    },

    noiseBuffer(sec){
      const ctx = this.ctx;
      const len = Math.max(1, Math.floor(ctx.sampleRate * sec));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return buf;
    },

    clink(){
      if (!this.ctx || !this.enabled) return;
      const ctx = this.ctx, t = ctx.currentTime;
      [[2489, 0.07, 1.0], [3311, 0.05, 0.8], [4320, 0.035, 0.6]].forEach(([f, gv, dec]) => {
        const o = ctx.createOscillator();
        o.type = 'sine'; o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.setValueAtTime(gv, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7 * dec);
        o.connect(g); g.connect(this.sfxBus); g.connect(this.reverb);
        o.start(t); o.stop(t + 0.9);
      });
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer(0.08);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 3600;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.10, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      n.connect(hp).connect(ng).connect(this.sfxBus);
      n.start(t);
    },

    rustle(){
      if (!this.ctx || !this.enabled) return;
      const ctx = this.ctx, t = ctx.currentTime;
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer(1.6);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.9;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.075, t + 0.28);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      n.connect(bp).connect(g);
      if (pan){ pan.pan.value = -0.35; g.connect(pan); pan.connect(this.sfxBus); }
      else g.connect(this.sfxBus);
      n.start(t);
    },

    flash(){
      if (!this.ctx || !this.enabled) return;
      const ctx = this.ctx, t = ctx.currentTime;
      // rising shimmer
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer(0.9);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.Q.value = 2.2;
      bp.frequency.setValueAtTime(900, t);
      bp.frequency.exponentialRampToValueAtTime(9200, t + 0.55);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.linearRampToValueAtTime(0.10, t + 0.12);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
      n.connect(bp).connect(ng).connect(this.sfxBus);
      n.start(t);
      // glass bells
      [[1568, 0.5], [2093, 0.35], [2637, 0.24], [3136, 0.14]].forEach(([f, gv], i) => {
        const o = ctx.createOscillator();
        o.type = 'sine'; o.frequency.value = f;
        const g = ctx.createGain();
        const st = t + i * 0.02;
        g.gain.setValueAtTime(0, st);
        g.gain.linearRampToValueAtTime(gv * 0.16, st + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 2.2);
        o.connect(g); g.connect(this.sfxBus); g.connect(this.reverb);
        o.start(st); o.stop(st + 2.4);
      });
      this.duck(true);
      setTimeout(() => this.duck(false), 1800);
    },

    sting(){
      if (!this.ctx || !this.enabled) return;
      const ctx = this.ctx, t = ctx.currentTime;
      [73.42, 87.31, 110.0, 146.83].forEach((f, i) => {
        const o = ctx.createOscillator();
        o.type = 'sawtooth'; o.frequency.value = f;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 1.2;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.055 - i * 0.008, t + 0.5);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 3.8);
        o.connect(lp).connect(g); g.connect(this.sfxBus); g.connect(this.reverb);
        o.start(t); o.stop(t + 4);
      });
    },

    play(name){
      if (name === 'clink') this.clink();
      else if (name === 'rustle') this.rustle();
      else if (name === 'flash') this.flash();
      else if (name === 'pulse') this.pulse(this.ctx ? this.ctx.currentTime : 0);
      else if (name === 'sting') this.sting();
    }
  };

  /* ============================================================
     DOM
     ============================================================ */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const titleScreen = $('#titleScreen');
  const playerEl = $('#player');
  const endScreen = $('#endScreen');
  const forecastEl = $('#forecast');
  const layers = $$('#layers .layer');
  const progressEl = $('#progress');
  const captionEl = $('#caption');
  const captionInner = $('.caption-inner', captionEl);
  const speakerEl = $('#speaker');
  const speakerName = $('.sp-name', speakerEl);
  const lineEl = $('#line');
  const chapterCard = $('#chapterCard');
  const sceneChip = $('#sceneChip');
  const pauseBadge = $('#pauseBadge');
  const soundBtn = $('#soundBtn');
  const soundHint = $('#soundHint');
  const fxFlash = $('#fxFlash');
  const fxShadow = $('#fxShadow');
  const fxPulse = $('#fxPulse');

  /* ============================================================
     STATE
     ============================================================ */
  const state = {
    i: -1,
    playing: false,
    elapsed: 0,
    lastTs: 0,
    raf: 0,
    active: 0,
    src: '',
    from: null,
    to: null,
    cur: null,
    muted: false,
    soundAsked: false
  };

  const segs = [];
  const totalMs = BEATS.reduce((a, b) => a + b.dur, 0);

  /* runtime label */
  (() => {
    const mins = Math.max(1, Math.round(totalMs / 60000));
    const el = $('#runtimeMeta');
    if (el) el.textContent = `약 ${mins}분`;
  })();

  /* progress segments */
  BEATS.forEach(() => {
    const s = document.createElement('div');
    s.className = 'seg';
    const i = document.createElement('i');
    s.appendChild(i);
    progressEl.appendChild(s);
    segs.push(s);
  });

  /* ============================================================
     SCREENS
     ============================================================ */
  function showScreen(el){
    $$('.screen').forEach(s => s.classList.toggle('is-active', s === el));
  }

  /* ============================================================
     IMAGE LAYERS
     ============================================================ */
  function preload(){
    Object.values(IMG).forEach(src => { const im = new Image(); im.src = src; });
  }
  preload();

  const layerImgs = layers.map(l => $('img', l));

  function setTransform(img, s, x, y){
    img.style.transform = `translate3d(${x.toFixed(3)}%, ${y.toFixed(3)}%, 0) scale(${s.toFixed(4)})`;
  }

  function applyKen(p){
    const a = state.from, b = state.to;
    if (!a || !b) return;
    const t = p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p);
    const s = a.s + (b.s - a.s) * t;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    state.cur = { s, x, y };
    setTransform(layerImgs[state.active], s, x, y);
  }

  function setCamera(ken, sameImage){
    const from = (sameImage && state.cur)
      ? { s: state.cur.s, x: state.cur.x, y: state.cur.y }
      : { s: ken[0][0], x: ken[0][1], y: ken[0][2] };
    state.from = from;
    state.to = { s: ken[1][0], x: ken[1][1], y: ken[1][2] };
    state.cur = { s: from.s, x: from.x, y: from.y };
  }

  function setImage(src, ken){
    if (src === state.src){
      setCamera(ken, true);
      return;
    }
    const nextIdx = 1 - state.active;
    const nextLayer = layers[nextIdx];
    const nextImg = layerImgs[nextIdx];
    nextImg.src = src;
    setCamera(ken, false);
    setTransform(nextImg, state.from.s, state.from.x, state.from.y);
    nextLayer.classList.add('show');
    layers[state.active].classList.remove('show');
    state.active = nextIdx;
    state.src = src;
  }

  /* ============================================================
     FX
     ============================================================ */
  function fireFx(name){
    if (!name) return;
    const run = (el) => {
      el.classList.remove('go');
      void el.offsetWidth;
      el.classList.add('go');
    };
    if (name === 'flash'){ run(fxFlash); Sound.play('flash'); hintVibrate(12); }
    else if (name === 'flashSting'){ run(fxFlash); Sound.play('flash'); setTimeout(() => Sound.play('sting'), 260); hintVibrate(18); }
    else if (name === 'shadow'){ run(fxShadow); }
    else if (name === 'pulse'){ run(fxPulse); }
    Sound.play(name === 'flash' || name === 'flashSting' ? null : name);
  }

  function hintVibrate(ms){
    if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} }
  }

  /* ============================================================
     CAPTION RENDER
     ============================================================ */
  function renderBeat(i){
    const b = BEATS[i];
    captionInner.classList.remove('reveal', 'fadeout');
    void captionInner.offsetWidth;

    if (b.type === 'card'){
      chapterCard.hidden = false;
      $('.cc-no', chapterCard).textContent = b.no;
      $('.cc-title', chapterCard).textContent = b.title;
      $('.cc-scene', chapterCard).textContent = b.sceneLine;
      speakerEl.hidden = true;
      lineEl.textContent = '';
      lineEl.className = 'line';
      lineEl.style.display = 'none';
    } else {
      chapterCard.hidden = true;
      lineEl.style.display = '';
      const isNarr = b.type === 'narration';
      const isDir = b.type === 'direction';
      lineEl.className = 'line' + (isNarr ? ' is-narration' : isDir ? ' is-direction' : '');
      lineEl.textContent = b.text;
      if (b.speaker){
        speakerEl.hidden = false;
        speakerName.textContent = b.tone ? `${b.speaker} · ${b.tone}` : b.speaker;
      } else {
        speakerEl.hidden = true;
      }
    }

    // scene chip
    if (b.scene){
      sceneChip.textContent = b.scene;
      sceneChip.classList.add('show');
    }

    captionInner.classList.add('reveal');
  }

  /* ============================================================
     PLAYBACK
     ============================================================ */
  const ease = p => (p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p));

  function goTo(i, opts){
    const o = opts || {};
    if (i >= BEATS.length){ finish(); return; }
    if (i < 0) i = 0;
    state.i = i;
    state.elapsed = 0;

    const b = BEATS[i];
    setImage(b.img, b.ken);
    renderBeat(i);

    segs.forEach((s, k) => {
      s.classList.toggle('done', k < i);
      $('i', s).style.width = k < i ? '100%' : '0%';
    });

    if (b.fx) setTimeout(() => { if (state.i === i) fireFx(b.fx); }, o.instantFx ? 60 : 420);

    if (state.playing){
      state.lastTs = 0;
      if (!state.raf) state.raf = requestAnimationFrame(tick);
    } else {
      applyKen(0);
      $('i', segs[i]).style.width = '0%';
    }
  }

  function tick(ts){
    state.raf = 0;
    if (!state.playing) return;
    if (!state.lastTs) state.lastTs = ts;
    const dt = Math.min(ts - state.lastTs, 120);
    state.lastTs = ts;
    state.elapsed += dt;

    const b = BEATS[state.i];
    if (!b) return;
    const p = Math.min(state.elapsed / b.dur, 1);
    applyKen(p);
    $('i', segs[state.i]).style.width = (p * 100).toFixed(2) + '%';

    if (p >= 1){
      goTo(state.i + 1);
      return;
    }
    state.raf = requestAnimationFrame(tick);
  }

  function play(){
    if (state.i < 0 || state.i >= BEATS.length) state.i = 0;
    state.playing = true;
    pauseBadge.classList.remove('show');
    state.lastTs = 0;
    if (!state.raf) state.raf = requestAnimationFrame(tick);
    Sound.duck(false);
  }

  function pause(){
    state.playing = false;
    if (state.raf){ cancelAnimationFrame(state.raf); state.raf = 0; }
    state.lastTs = 0;
    pauseBadge.classList.add('show');
    Sound.duck(true);
  }

  function togglePlay(){
    if (state.playing) pause();
    else play();
  }

  function next(){
    if (state.i + 1 >= BEATS.length){ finish(); return; }
    goTo(state.i + 1);
  }

  function prev(){
    // restart current beat first if we are a second in, like a rewind
    if (state.elapsed > 1200){ goTo(state.i); return; }
    if (state.i <= 0){ goTo(0); return; }
    goTo(state.i - 1);
  }

  function startEpisode(){
    showScreen(playerEl);
    state.src = '';      // force first frame
    state.i = -1;
    // reset both layers
    layers.forEach(l => l.classList.remove('show'));
    state.active = 0;
    if (soundEnabledPref()) setSound(true, true);
    goTo(0, { instantFx: false });
    setTimeout(play, 60);
    soundHint.classList.toggle('hide', soundEnabledPref());
  }

  function finish(){
    state.playing = false;
    state.lastTs = 0;
    if (state.raf){ cancelAnimationFrame(state.raf); state.raf = 0; }
    segs.forEach(s => { s.classList.add('done'); $('i', s).style.width = '100%'; });
    Sound.duck(true);
    Sound.play('sting');
    soundHint.classList.add('hide');
    showScreen(endScreen);
    endScreen.scrollTop = 0;
  }

  /* ============================================================
     SOUND UI
     ============================================================ */
  function soundEnabledPref(){
    try { return localStorage.getItem('vt_sound') !== 'off'; } catch (e) { return true; }
  }
  function setSound(on, silent){
    state.soundAsked = true;
    soundBtn.classList.toggle('is-off', !on);
    soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    soundBtn.setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기');
    soundHint.classList.toggle('hide', on);
    if (on) Sound.enable();
    else Sound.disable();
    try { localStorage.setItem('vt_sound', on ? 'on' : 'off'); } catch (e) {}
    if (!silent) hintVibrate(8);
  }

  soundBtn.addEventListener('click', () => {
    const on = soundBtn.classList.contains('is-off');
    setSound(on);
    if (on && state.playing === false && state.i >= 0 && state.i < BEATS.length && !pauseBadge.classList.contains('show')){
      // nothing — keeps state
    }
  });

  soundHint.addEventListener('click', () => { setSound(true); });

  /* ============================================================
     WIRING
     ============================================================ */
  function playFromTitle(){
    startEpisode();
  }

  $('#playBtn').addEventListener('click', playFromTitle);
  $('#replayBtn').addEventListener('click', () => {
    showScreen(playerEl);
    state.src = '';
    state.i = -1;
    layers.forEach(l => l.classList.remove('show'));
    state.active = 0;
    goTo(0);
    setTimeout(play, 60);
  });
  $('#homeBtn').addEventListener('click', () => {
    state.playing = false;
    if (state.raf){ cancelAnimationFrame(state.raf); state.raf = 0; }
    Sound.duck(true);
    showScreen(titleScreen);
  });
  $('#backBtn').addEventListener('click', () => {
    state.playing = false;
    if (state.raf){ cancelAnimationFrame(state.raf); state.raf = 0; }
    state.lastTs = 0;
    Sound.duck(true);
    showScreen(titleScreen);
  });

  /* tap zones */
  const tapzones = $('#tapzones');
  tapzones.addEventListener('click', (e) => {
    const z = e.target.closest('.tz');
    const zone = z ? z.dataset.zone : 'toggle';
    if (zone === 'prev') prev();
    else if (zone === 'next') next();
    else togglePlay();
  });
  tapzones.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); togglePlay(); }
    else if (e.key === 'ArrowRight'){ e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft'){ e.preventDefault(); prev(); }
  });

  /* swipe */
  let touchX = 0, touchY = 0, touchT = 0, moved = false;
  playerEl.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
    touchT = Date.now();
    moved = false;
  }, { passive: true });
  playerEl.addEventListener('touchmove', (e) => {
    if (e.touches.length !== 1) return;
    if (Math.abs(e.touches[0].clientX - touchX) > 24) moved = true;
  }, { passive: true });
  playerEl.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0];
    const dx = t.clientX - touchX;
    const dy = t.clientY - touchY;
    const dt = Date.now() - touchT;
    if (moved && dt < 700 && Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.5){
      if (dx < 0) next(); else prev();
    }
  }, { passive: true });

  /* keyboard */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape'){
      if (castDrawer.classList.contains('open')) closeCast();
      else if (forecastEl.classList.contains('is-active')) forecastClose();
      return;
    }
    if (forecastEl.classList.contains('is-active') || castDrawer.classList.contains('open')) return;
    if (!playerEl.classList.contains('is-active')) return;
    if (e.key === ' '){ e.preventDefault(); togglePlay(); }
    else if (e.key === 'ArrowRight'){ e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft'){ e.preventDefault(); prev(); }
  });

  /* auto pause when hidden */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.playing) pause();
  });

  /* ============================================================
     CAST DRAWER
     ============================================================ */
  const castDrawer = $('#castDrawer');
  const castList = $('#castList');

  CAST.forEach(c => {
    const card = document.createElement('article');
    card.className = 'cast-card';
    card.innerHTML = `
      <div class="cast-photo"><img src="${c.img}" alt="${c.name} 일러스트" loading="lazy"></div>
      <div class="cast-info">
        <p class="cast-role">${c.role} · ${c.age}</p>
        <h3 class="cast-name">${c.name}</h3>
        <p class="cast-en">${c.en}</p>
        <p class="cast-desc">${c.desc}</p>
        <div class="cast-tags">${c.tags.map(t => `<span>${t}</span>`).join('')}</div>
      </div>`;
    castList.appendChild(card);
  });

  let castWasPlaying = false;

  function openCast(){
    castWasPlaying = state.playing;
    if (state.playing) pause();
    castDrawer.hidden = false;
    void castDrawer.offsetWidth;
    castDrawer.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeCast(){
    castDrawer.classList.remove('open');
    setTimeout(() => { castDrawer.hidden = true; }, 460);
  }

  ['#castBtn', '#castBtnPlayer', '#castBtnEnd'].forEach(sel => {
    const el = $(sel);
    if (el) el.addEventListener('click', openCast);
  });
  $('#castClose').addEventListener('click', closeCast);
  $('.drawer-bg', castDrawer).addEventListener('click', closeCast);

  /* ============================================================
     FORECAST
     ============================================================ */
  const epList = $('#epList');
  EPISODES.forEach((e, idx) => {
    const li = document.createElement('li');
    if (idx === 0) li.className = 'is-pilot';
    li.innerHTML = `<div><span class="ep-t">${e[0]}</span><span class="ep-d">${e[1]}</span></div>`;
    epList.appendChild(li);
  });

  function openForecast(){
    if (state.playing) pause();
    forecastEl.classList.add('is-active');
    forecastEl.scrollTop = 0;
  }
  function forecastClose(){
    forecastEl.classList.remove('is-active');
  }
  $('#teaserBtn').addEventListener('click', openForecast);
  $('#forecastBtn').addEventListener('click', openForecast);
  $('#forecastClose').addEventListener('click', forecastClose);

  /* ============================================================
     INIT
     ============================================================ */
  // opening frame of the player (so it is never blank on first paint)
  state.from = { s: K.inSlow[0][0], x: K.inSlow[0][1], y: K.inSlow[0][2] };
  state.to = { s: K.inSlow[1][0], x: K.inSlow[1][1], y: K.inSlow[1][2] };
  state.cur = { ...state.from };
  setTransform(layerImgs[0], state.from.s, state.from.x, state.from.y);
  layerImgs[0].src = IMG.s1;


  window.VELVET = { BEATS, CAST, EPISODES, state };
})();
