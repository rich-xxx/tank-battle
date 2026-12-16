/* ==========================================================================
 * 坦克大战 · Tank Battle
 * 纯原生 JavaScript + HTML5 Canvas，无任何第三方依赖。
 * ========================================================================== */
(() => {
  'use strict';

  /* ======================================================================
   * 1. 常量与配置
   * ==================================================================== */
  const TILE = 48;                 // 逻辑大格尺寸（13 x 13）
  const UNIT = 24;                 // 半格尺寸（地形/砖块的最小单元，26 x 26）
  const GRID = 13;
  const UNITS = GRID * 2;
  const FIELD = GRID * TILE;       // 624
  const TANK_HIT = 40;             // 坦克碰撞盒
  const SNAP = 4;                  // 坦克对齐网格的偏移，使其恰好居中于 48px 通道
  const INTRO_TIME = 1.8;
  const CLEAR_TIME = 2.3;
  const TOTAL_STAGES = 6;
  const MAX_PLAYER_LEVEL = 3;
  const BONUS_INDICES = [3, 10, 17];   // 第 4、11、18 辆敌军为闪烁的"奖励坦克"

  const EMPTY = 0, BRICK = 1, STEEL = 2, WATER = 3, TREE = 4, BASE = 5;

  const DIRS = {
    up: { x: 0, y: -1, angle: 0 },
    right: { x: 1, y: 0, angle: Math.PI / 2 },
    down: { x: 0, y: 1, angle: Math.PI },
    left: { x: -1, y: 0, angle: -Math.PI / 2 },
  };
  const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

  const BASE_TILE = { tx: 6, ty: 12 };
  const BASE_WALLS = [[5, 11], [6, 11], [7, 11], [5, 12], [7, 12]];
  const ENEMY_SPAWNS = [[0, 0], [6, 0], [12, 0]];
  const PLAYER_SPAWN = [4, 12];
  const BASE_CENTER = { x: BASE_TILE.tx * TILE + TILE / 2, y: BASE_TILE.ty * TILE + TILE / 2 };

  /* ---------- 关卡地图（13 x 13） ----------
   * . 空地   B 砖墙   S 钢墙   W 水域   T 树林   E 基地雄鹰
   * 基地周围的围墙由程序自动生成，无需在图中绘制。 */
  const MAPS = [
    [
      '.............',
      '..BBB.B.BBB..',
      '..B.B...B.B..',
      '..B.B...B.B..',
      '..B.B.B.B.B..',
      '.BB..B.B..BB.',
      'BB...B.B...BB',
      '.BB..B.B..BB.',
      '..B.B...B.B..',
      '..B...B...B..',
      '..B...B...B..',
      '.BBB..B..BBB.',
      '......E......',
    ],
    [
      '.......B.....',
      '.SS.BB.BB.SS.',
      '.....B.B.....',
      '.BB.......BB.',
      '.B.WWW.WWW.B.',
      '.B.W.....W.B.',
      '...W.SSS.W...',
      '.B.W.....W.B.',
      '.B.WWW.WWW.B.',
      '.BB..TTT..BB.',
      '.....T.T.....',
      '.SS..B.B..SS.',
      '......E......',
    ],
    [
      '..B.......B..',
      '..B.SSSSS.B..',
      '..B.S...S.B..',
      '....S.T.S....',
      '.BB.S.T.S.BB.',
      '....TTTTT....',
      'TT...S.S...TT',
      '....S.S.S....',
      '.BB..S.S..BB.',
      '..B...S....B.',
      '..B.....B..B.',
      '....B...B....',
      '......E......',
    ],
    [
      '..S.......S..',
      '..S.WWWWW.S..',
      '..S.W...W.S..',
      '....W.B.W....',
      '.BB.W.B.W.BB.',
      '.B..B.B.B..B.',
      '.B..B.B.B..B.',
      '.B..B...B..B.',
      '.BB.W.B.W.BB.',
      '....W.B.W....',
      '..S..W.W..S..',
      '..S..WWW..S..',
      '......E......',
    ],
    [
      '.............',
      '.BBBB.B.BBBB.',
      '.B....B....B.',
      '.B.SS.B.SS.B.',
      '.B.S..T..S.B.',
      '.B.S.TTT.S.B.',
      '...S.T.T.S...',
      '.B.S.TTT.S.B.',
      '.B.S..T..S.B.',
      '.B.SS.B.SS.B.',
      '.B....B....B.',
      '.BBBB.B.BBBB.',
      '......E......',
    ],
    [
      '..B.S...S.B..',
      '..B.S.W.S.B..',
      '..B...W...B..',
      '.BB.BBBBB.BB.',
      '....B...B....',
      'WW..B.S.B..WW',
      '....B.S.B....',
      'WW..B...B..WW',
      '....BBBBB....',
      '.BB.B...B.BB.',
      '..B...T...B..',
      '..B.S...S.B..',
      '......E......',
    ],
  ];

  const STAGE_NAMES = ['初入战场', '湖心迷阵', '钢铁回廊', '暗流涌动', '中心迷宫', '最终防线'];

  /* ---------- 敌军配置 ---------- */
  const ENEMY_TYPES = {
    basic: {
      name: '普通', hp: 1, speed: 64, bulletSpeed: 235, score: 100, fireDelay: [1.1, 2.6],
      pal: { light: '#f1f5f9', main: '#b6c1cf', dark: '#66707d' },
    },
    fast: {
      name: '快速', hp: 1, speed: 128, bulletSpeed: 265, score: 200, fireDelay: [1.0, 2.4],
      pal: { light: '#b5f0ff', main: '#3cc6f2', dark: '#136a94' },
    },
    power: {
      name: '火力', hp: 1, speed: 76, bulletSpeed: 415, score: 300, fireDelay: [0.75, 1.9],
      pal: { light: '#ffd596', main: '#ff9f43', dark: '#95500d' },
    },
    armor: {
      name: '装甲', hp: 4, speed: 72, bulletSpeed: 250, score: 400, fireDelay: [0.9, 2.2],
      pal: { light: '#b9f5c0', main: '#52c46c', dark: '#1f6b32' },
    },
  };

  const ARMOR_PALETTES = {
    4: { light: '#b9f5c0', main: '#52c46c', dark: '#1f6b32' },
    3: { light: '#fff8ab', main: '#e3cf3a', dark: '#837310' },
    2: { light: '#ffd08a', main: '#ff9f43', dark: '#96500d' },
    1: { light: '#ffb3b3', main: '#ff5d5d', dark: '#8a1c1c' },
  };

  const PLAYER_PALETTE = { light: '#fff1b8', main: '#ffc233', dark: '#9c6009' };
  const BONUS_PALETTE = { light: '#ffd6d6', main: '#ff5d5d', dark: '#8a1c1c' };
  const FLASH_PALETTE = { light: '#ffffff', main: '#f1f5f9', dark: '#cbd5e1' };

  // 每关 20 辆敌军（普通 / 快速 / 火力 / 装甲）
  const STAGE_COMPOSITION = [
    { basic: 14, fast: 4, power: 2, armor: 0 },
    { basic: 10, fast: 6, power: 3, armor: 1 },
    { basic: 8, fast: 6, power: 4, armor: 2 },
    { basic: 6, fast: 6, power: 4, armor: 4 },
    { basic: 5, fast: 6, power: 5, armor: 4 },
    { basic: 4, fast: 5, power: 5, armor: 6 },
  ];

  /* ---------- 道具 ---------- */
  const POWERUP_TYPES = ['star', 'grenade', 'helmet', 'shovel', 'tank', 'clock'];
  const POWERUP_INFO = {
    star: { color: '#f59e0b', label: '火力升级' },
    grenade: { color: '#ef4444', label: '全屏轰炸' },
    helmet: { color: '#0ea5e9', label: '护盾' },
    shovel: { color: '#16a34a', label: '钢铁堡垒' },
    tank: { color: '#64748b', label: '额外生命' },
    clock: { color: '#8b5cf6', label: '时间冻结' },
  };

  /* ======================================================================
   * 2. 工具函数
   * ==================================================================== */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rand = (a, b) => a + Math.random() * (b - a);
  const overlapBox = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

  function roundRectPath(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr);
    c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr);
    c.quadraticCurveTo(x, y, x + rr, y);
    c.closePath();
  }

  function starPath(c, x, y, points, outer, inner, rotation) {
    c.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = rotation + (i * Math.PI) / points;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
  }

  /* ======================================================================
   * 3. 音效引擎（Web Audio 实时合成，无需任何音频文件）
   * ==================================================================== */
  const Sound = (() => {
    let ac = null;
    let master = null;
    let muted = false;
    try { muted = localStorage.getItem('tank-muted') === '1'; } catch (e) { /* ignore */ }

    function ensure() {
      if (muted) return null;
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try {
          ac = new AC();
          master = ac.createGain();
          master.gain.value = 0.55;
          master.connect(ac.destination);
        } catch (e) { return null; }
      }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    }

    function tone(freq, freqEnd, dur, type = 'square', vol = 0.1, delay = 0) {
      const c = ensure();
      if (!c) return;
      const t0 = c.currentTime + delay;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + dur + 0.03);
    }

    function noise(dur, vol, f0, f1, type = 'lowpass', delay = 0) {
      const c = ensure();
      if (!c) return;
      const t0 = c.currentTime + delay;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const f = c.createBiquadFilter();
      f.type = type;
      f.frequency.setValueAtTime(f0, t0);
      if (f1) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t0);
    }

    function melody(notes, step, dur, type, vol) {
      notes.forEach((f, i) => tone(f, null, dur, type, vol, i * step));
    }

    return {
      unlock() { ensure(); },
      isMuted() { return muted; },
      setMuted(v) {
        muted = !!v;
        try { localStorage.setItem('tank-muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
        if (muted && ac && ac.state === 'running') ac.suspend();
        if (!muted) ensure();
      },
      shoot(player) {
        if (player) { tone(940, 260, 0.1, 'square', 0.085); noise(0.05, 0.05, 2600, 700, 'highpass'); }
        else tone(330, 120, 0.1, 'sawtooth', 0.032);
      },
      clank() { tone(1500, 900, 0.05, 'triangle', 0.07); },
      brick() { noise(0.08, 0.11, 1400, 300, 'bandpass'); },
      explode(big) {
        noise(big ? 0.62 : 0.32, big ? 0.42 : 0.26, big ? 900 : 1200, 60);
        tone(big ? 130 : 180, 38, big ? 0.5 : 0.25, 'sine', big ? 0.34 : 0.2);
      },
      powerup() { melody([523, 659, 784, 1047, 1319], 0.06, 0.12, 'square', 0.065); },
      freeze() { melody([1250, 900, 1500], 0.07, 0.18, 'sine', 0.085); },
      life() { melody([784, 1047, 1319], 0.08, 0.14, 'square', 0.075); },
      stage() {
        melody([392, 523, 659, 784], 0.12, 0.16, 'square', 0.065);
        tone(1047, null, 0.35, 'triangle', 0.085, 0.48);
      },
      clear() { melody([523, 659, 784, 1047, 1319], 0.1, 0.2, 'square', 0.07); },
      over() { melody([392, 330, 262, 196, 147], 0.2, 0.32, 'sawtooth', 0.075); },
      victory() {
        melody([523, 659, 784, 1047, 784, 1047, 1319], 0.13, 0.22, 'square', 0.075);
        tone(1568, null, 0.6, 'triangle', 0.095, 0.95);
      },
    };
  })();

  /* ======================================================================
   * 4. DOM 引用与画布初始化
   * ==================================================================== */
  const $ = (id) => document.getElementById(id);
  const overlay = $('overlay');
  const el = {
    stage: $('hudStage'), stageMax: $('hudStageMax'), score: $('hudScore'), high: $('hudHigh'),
    lives: $('hudLives'), livesIcons: $('hudLivesIcons'), enemies: $('hudEnemies'), enemyIcons: $('hudEnemyIcons'),
    status: $('hudStatus'), btnSound: $('btnSound'), btnPause: $('btnPause'), fireBtn: $('fireBtn'),
  };

  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = FIELD * DPR;
  canvas.height = FIELD * DPR;

  const TANK_SVG = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="3" y="8" width="4" height="13" rx="1.5" fill="#b97c10"/><rect x="17" y="8" width="4" height="13" rx="1.5" fill="#b97c10"/><rect x="6.5" y="9.5" width="11" height="10" rx="2.5" fill="#ffc233"/><rect x="10.6" y="1.5" width="2.8" height="11" rx="1" fill="#ffe7a3"/><circle cx="12" cy="13.5" r="3.4" fill="#ffe08a"/></svg>`;

  /* ======================================================================
   * 5. 游戏状态
   * ==================================================================== */
  const G = {
    state: 'menu',       // menu | intro | playing | paused | clear | over | gameover | victory
    time: 0, stateTimer: 0,
    stage: 1, score: 0, lives: 3,
    high: 0, newRecord: false, overReason: 'tank',
    player: null, enemies: [], bullets: [], powerups: [],
    particles: [], rings: [], texts: [],
    spawnQueue: [], spawnTimer: 0, spawnCycle: 0,
    maxActive: 4, spawnInterval: 2.2, fireScale: 1,
    freezeTimer: 0, shovelTimer: 0, respawnTimer: 0, clearTimer: 0.9,
    baseAlive: true, shake: 0,
  };
  try { G.high = Number(localStorage.getItem('tank-high')) || 0; } catch (e) { G.high = 0; }

  const terrain = new Uint8Array(UNITS * UNITS);
  let terrainDirty = true;

  /* ======================================================================
   * 6. 地形读写与缓存
   * ==================================================================== */
  function setTileUnits(tx, ty, val) {
    const u0 = tx * 2, v0 = ty * 2;
    for (let dv = 0; dv < 2; dv++) {
      for (let du = 0; du < 2; du++) terrain[(v0 + dv) * UNITS + (u0 + du)] = val;
    }
  }

  function paintBaseWalls(val) {
    for (const [tx, ty] of BASE_WALLS) setTileUnits(tx, ty, val);
    terrainDirty = true;
  }

  function loadStageTerrain(stage) {
    terrain.fill(EMPTY);
    const map = MAPS[(stage - 1) % MAPS.length];
    for (let ty = 0; ty < GRID; ty++) {
      const row = map[ty];
      for (let tx = 0; tx < GRID; tx++) {
        const ch = row[tx];
        let val = EMPTY;
        if (ch === 'B') val = BRICK;
        else if (ch === 'S') val = STEEL;
        else if (ch === 'W') val = WATER;
        else if (ch === 'T') val = TREE;
        else if (ch === 'E') val = BASE;
        if (val) setTileUnits(tx, ty, val);
      }
    }
    // 基地与其围墙始终由程序保证
    setTileUnits(BASE_TILE.tx, BASE_TILE.ty, BASE);
    paintBaseWalls(BRICK);
    terrainDirty = true;
  }

  /* ---------- 预渲染的小图案 ---------- */
  let brickPattern = null;
  let steelPattern = null;
  let terrainCanvas = null;
  let terrainCtx = null;

  function makePatterns() {
    // 砖块单元 24x24：4 块小砖
    const bc = document.createElement('canvas');
    bc.width = 24; bc.height = 24;
    const b = bc.getContext('2d');
    b.fillStyle = '#48200f';
    b.fillRect(0, 0, 24, 24);
    for (let r = 0; r < 2; r++) {
      for (let k = 0; k < 2; k++) {
        const x = k * 12 + 1, y = r * 12 + 1, w = 10, h = 10;
        const g = b.createLinearGradient(x, y, x, y + h);
        g.addColorStop(0, '#e58a5c');
        g.addColorStop(0.45, '#c2643a');
        g.addColorStop(1, '#8f3f1e');
        b.fillStyle = g;
        roundRectPath(b, x, y, w, h, 1.2);
        b.fill();
        b.fillStyle = 'rgba(255,255,255,0.22)';
        b.fillRect(x + 1, y + 1, w - 2, 1.3);
        b.fillStyle = 'rgba(0,0,0,0.2)';
        b.fillRect(x + 1, y + h - 2.2, w - 2, 1.2);
      }
    }
    brickPattern = bc;

    // 钢块单元 24x24：带倒角与铆钉的金属板
    const sc = document.createElement('canvas');
    sc.width = 24; sc.height = 24;
    const s = sc.getContext('2d');
    s.fillStyle = '#333f4f';
    s.fillRect(0, 0, 24, 24);
    const g2 = s.createLinearGradient(0, 0, 24, 24);
    g2.addColorStop(0, '#eef3f9');
    g2.addColorStop(0.38, '#a9b6c6');
    g2.addColorStop(0.72, '#788699');
    g2.addColorStop(1, '#9aa9bb');
    s.fillStyle = g2;
    roundRectPath(s, 1.5, 1.5, 21, 21, 3.5);
    s.fill();
    s.strokeStyle = 'rgba(25, 35, 50, 0.85)';
    s.lineWidth = 1.2;
    s.stroke();
    s.strokeStyle = 'rgba(255,255,255,0.7)';
    s.lineWidth = 1.3;
    s.beginPath();
    s.moveTo(4, 17);
    s.lineTo(4, 6.5);
    s.quadraticCurveTo(4, 4, 6.5, 4);
    s.lineTo(17, 4);
    s.stroke();
    s.fillStyle = 'rgba(38, 52, 72, 0.24)';
    roundRectPath(s, 6.5, 6.5, 11, 11, 2);
    s.fill();
    s.fillStyle = '#39465a';
    [[5.5, 5.5], [18.5, 5.5], [5.5, 18.5], [18.5, 18.5]].forEach(([x, y]) => {
      s.beginPath(); s.arc(x, y, 1.3, 0, Math.PI * 2); s.fill();
    });
    s.strokeStyle = 'rgba(255,255,255,0.4)';
    s.lineWidth = 1.2;
    s.beginPath(); s.moveTo(8.5, 15.5); s.lineTo(15.5, 8.5); s.stroke();
    steelPattern = sc;
  }

  function rebuildTerrainCache() {
    const c = terrainCtx;
    c.clearRect(0, 0, FIELD, FIELD);
    // 地面底色 + 微弱棋盘格
    c.fillStyle = '#0d131b';
    c.fillRect(0, 0, FIELD, FIELD);
    c.fillStyle = 'rgba(255,255,255,0.02)';
    for (let ty = 0; ty < GRID; ty++) {
      for (let tx = 0; tx < GRID; tx++) {
        if ((tx + ty) % 2 === 0) c.fillRect(tx * TILE, ty * TILE, TILE, TILE);
      }
    }
    for (let v = 0; v < UNITS; v++) {
      for (let u = 0; u < UNITS; u++) {
        const t = terrain[v * UNITS + u];
        if (t === BRICK) c.drawImage(brickPattern, u * UNIT, v * UNIT);
        else if (t === STEEL) c.drawImage(steelPattern, u * UNIT, v * UNIT);
      }
    }
    terrainDirty = false;
  }

  /* ======================================================================
   * 7. 输入
   * ==================================================================== */
  const keys = { fire: false };
  const dirStack = [];       // 后按下的方向优先
  const heldDirKeys = new Map(); // 物理键 code -> 方向（处理 W 与 ↑ 同时按住的去重）
  let touchFire = false;
  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'fire', KeyJ: 'fire', KeyK: 'fire',
  };

  function pressDir(dir) {
    const i = dirStack.indexOf(dir);
    if (i >= 0) dirStack.splice(i, 1);
    dirStack.push(dir);
  }
  function releaseDir(dir) {
    const i = dirStack.indexOf(dir);
    if (i >= 0) dirStack.splice(i, 1);
  }
  function clearInput() {
    dirStack.length = 0;
    heldDirKeys.clear();
    keys.fire = false;
    touchFire = false;
    document.querySelectorAll('.pressed').forEach((b) => b.classList.remove('pressed'));
  }

  const overlayVisible = () => !overlay.classList.contains('hidden');

  window.addEventListener('keydown', (e) => {
    // 覆盖层显示时，回车 / 空格触发主按钮
    if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && overlayVisible()) {
      const primary = overlay.querySelector('[data-action]');
      if (primary) { e.preventDefault(); Sound.unlock(); primary.click(); return; }
    }
    const act = KEYMAP[e.code];
    if (act) {
      e.preventDefault();
      if (e.repeat) return;
      Sound.unlock();
      if (act === 'fire') keys.fire = true;
      else {
        heldDirKeys.set(e.code, act);
        pressDir(act);
      }
      return;
    }
    if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); togglePause(); return; }
    if (e.code === 'KeyM') { toggleSound(); }
  });

  window.addEventListener('keyup', (e) => {
    const act = KEYMAP[e.code];
    if (!act) return;
    e.preventDefault();
    if (act === 'fire') { keys.fire = false; return; }
    const d = heldDirKeys.get(e.code);
    if (!d) return;
    heldDirKeys.delete(e.code);
    let stillHeld = false;
    for (const v of heldDirKeys.values()) if (v === d) { stillHeld = true; break; }
    if (!stillHeld) releaseDir(d);
  });

  window.addEventListener('blur', () => {
    clearInput();
    if (G.state === 'playing') togglePause();
  });

  /* ---------- 触屏方向键 ---------- */
  document.querySelectorAll('.dpad-btn').forEach((btn) => {
    const dir = btn.dataset.dir;
    const down = (e) => {
      e.preventDefault();
      Sound.unlock();
      btn.classList.add('pressed');
      pressDir(dir);
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    };
    const up = (e) => {
      if (e) e.preventDefault();
      btn.classList.remove('pressed');
      releaseDir(dir);
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  (() => {
    const btn = el.fireBtn;
    const down = (e) => {
      e.preventDefault();
      Sound.unlock();
      touchFire = true;
      btn.classList.add('pressed');
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    };
    const up = (e) => {
      if (e) e.preventDefault();
      touchFire = false;
      btn.classList.remove('pressed');
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  })();

  /* ---------- 按钮与覆盖层事件 ---------- */
  overlay.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    Sound.unlock();
    const act = btn.dataset.action;
    if (act === 'start' || act === 'restart') startGame();
    else if (act === 'resume') togglePause();
    else if (act === 'menu') gotoMenu();
  });

  el.btnPause.addEventListener('click', () => { Sound.unlock(); togglePause(); el.btnPause.blur(); });
  el.btnSound.addEventListener('click', () => { toggleSound(); el.btnSound.blur(); });

  function toggleSound() {
    Sound.setMuted(!Sound.isMuted());
    document.body.classList.toggle('muted', Sound.isMuted());
    if (!Sound.isMuted()) { Sound.unlock(); Sound.clank(); }
  }

  function togglePause() {
    if (G.state === 'playing') {
      G.state = 'paused';
      clearInput();
      showOverlay('pause');
    } else if (G.state === 'paused') {
      G.state = 'playing';
      hideOverlay();
    }
  }

  /* ======================================================================
   * 8. 覆盖层（开始 / 暂停 / 结算）
   * ==================================================================== */
  function hideOverlay() { overlay.classList.add('hidden'); }

  function statsHTML() {
    const thirdLabel = G.state === 'victory' ? '剩余生命' : '到达关卡';
    const thirdValue = G.state === 'victory' ? String(Math.max(0, G.lives)) : String(G.stage).padStart(2, '0');
    return `
      <div class="stats">
        <div class="stat-box"><span class="k">最终得分</span><span class="v gold">${G.score.toLocaleString('en-US')}</span></div>
        <div class="stat-box"><span class="k">${thirdLabel}</span><span class="v">${thirdValue}</span></div>
        <div class="stat-box"><span class="k">历史最高</span><span class="v">${G.high.toLocaleString('en-US')}</span></div>
      </div>
      ${G.newRecord ? '<div class="new-record">★ 新纪录 NEW RECORD ★</div>' : ''}`;
  }

  function showOverlay(kind) {
    let html = '';
    if (kind === 'start') {
      html = `
        <div class="panel">
          <div class="panel-kicker">Classic Arcade · Tank Battle</div>
          <h2 class="panel-title">坦克大战</h2>
          <p class="panel-sub">守护基地雄鹰，击退一波波来袭的钢铁洪流。<br>6 张精心设计的地图 · 4 种敌军坦克 · 6 种随机道具。</p>
          <div class="feature-row">
            <span class="feature"><i class="f-brick"></i>砖墙可摧毁</span>
            <span class="feature"><i class="f-steel"></i>钢墙需满级火力</span>
            <span class="feature"><i class="f-water"></i>水域阻挡坦克</span>
            <span class="feature"><i class="f-tree"></i>树林隐蔽身形</span>
          </div>
          <div class="panel-actions">
            <button class="btn btn-primary" data-action="start" type="button">开始游戏</button>
          </div>
          <div class="start-keys">
            <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / 方向键 移动</span>
            <span><kbd>空格</kbd> / <kbd>J</kbd> 开火</span>
            <span><kbd>P</kbd> 暂停</span>
          </div>
        </div>`;
    } else if (kind === 'pause') {
      html = `
        <div class="panel">
          <div class="panel-kicker">Paused</div>
          <h2 class="panel-title">已暂停</h2>
          <p class="panel-sub">按 <kbd>P</kbd> 或 <kbd>Esc</kbd> 继续战斗</p>
          <div class="panel-actions">
            <button class="btn btn-primary" data-action="resume" type="button">继续游戏</button>
            <button class="btn btn-ghost" data-action="restart" type="button">重新开始</button>
          </div>
        </div>`;
    } else if (kind === 'gameover') {
      const reason = G.overReason === 'base'
        ? '基地雄鹰被摧毁，防线失守。'
        : '你的坦克全部损毁，战斗结束。';
      html = `
        <div class="panel">
          <div class="panel-kicker">Mission Failed</div>
          <h2 class="panel-title danger">游戏结束</h2>
          <p class="panel-sub">${reason}</p>
          ${statsHTML()}
          <div class="panel-actions">
            <button class="btn btn-primary" data-action="restart" type="button">再来一局</button>
            <button class="btn btn-ghost" data-action="menu" type="button">返回主菜单</button>
          </div>
        </div>`;
    } else if (kind === 'victory') {
      html = `
        <div class="panel">
          <div class="panel-kicker">Mission Complete</div>
          <h2 class="panel-title">凯旋而归</h2>
          <p class="panel-sub">全部 ${TOTAL_STAGES} 个关卡顺利通关！<br>基地雄鹰安然无恙，你就是王牌指挥官。</p>
          ${statsHTML()}
          <div class="panel-actions">
            <button class="btn btn-primary" data-action="restart" type="button">再玩一次</button>
            <button class="btn btn-ghost" data-action="menu" type="button">返回主菜单</button>
          </div>
        </div>`;
    }
    overlay.innerHTML = html;
    overlay.classList.remove('hidden');
  }

  /* ======================================================================
   * 9. HUD 更新
   * ==================================================================== */
  let lastStatusHTML = '';

  function updateHUD() {
    el.stage.textContent = String(G.stage).padStart(2, '0');
    el.stageMax.textContent = `/ ${String(TOTAL_STAGES).padStart(2, '0')}`;
    el.score.textContent = G.score.toLocaleString('en-US');
    el.high.textContent = Math.max(G.high, G.score).toLocaleString('en-US');
    el.lives.textContent = String(Math.max(0, G.lives));

    // 生命图标
    let livesHTML = '';
    if (G.lives <= 0) {
      livesHTML = '<span class="none">最后一辆！</span>';
    } else {
      const show = Math.min(G.lives, 6);
      for (let i = 0; i < show; i++) livesHTML += TANK_SVG;
      if (G.lives > show) livesHTML += `<span class="extra">+${G.lives - show}</span>`;
    }
    el.livesIcons.innerHTML = livesHTML;

    // 剩余敌军图标（未出场的队列 + 场上存活）
    const parts = [];
    for (const q of G.spawnQueue) {
      parts.push(`<i class="eicon ${q.type}${q.bonus ? ' bonus' : ''}"></i>`);
    }
    for (const e of G.enemies) {
      parts.push(`<i class="eicon ${e.type}${e.type === 'armor' ? ' hp' + e.hp : ''}${e.bonus ? ' bonus' : ''}"></i>`);
    }
    el.enemyIcons.innerHTML = parts.join('');
    el.enemies.textContent = String(parts.length);

    updateHUDTimers();
  }

  function updateHUDTimers() {
    const chips = [];
    if (G.state !== 'menu') {
      const lvl = G.player ? G.player.level : 0;
      chips.push(`<span class="chip level">火力 Lv.${lvl + 1}</span>`);
      if (G.player && G.player.shield > 0) chips.push(`<span class="chip shield">护盾 ${Math.ceil(G.player.shield)}s</span>`);
      if (G.freezeTimer > 0) chips.push(`<span class="chip freeze">冻结 ${Math.ceil(G.freezeTimer)}s</span>`);
      if (G.shovelTimer > 0) chips.push(`<span class="chip shovel">钢铁堡垒 ${Math.ceil(G.shovelTimer)}s</span>`);
    }
    const html = chips.length ? chips.join('') : '<span class="status-none">一切正常</span>';
    if (html !== lastStatusHTML) {
      lastStatusHTML = html;
      el.status.innerHTML = html;
    }
  }

  /* ======================================================================
   * 10. 关卡与实体生命周期
   * ==================================================================== */
  function saveHighIfNeeded() {
    if (G.score > G.high) {
      G.high = G.score;
      try { localStorage.setItem('tank-high', String(G.high)); } catch (e) { /* ignore */ }
    }
  }

  function resetEntityState() {
    G.player = null;
    G.enemies = [];
    G.bullets = [];
    G.powerups = [];
    G.particles = [];
    G.rings = [];
    G.texts = [];
    G.spawnQueue = [];
    G.freezeTimer = 0;
    G.shovelTimer = 0;
    G.respawnTimer = 0;
    G.clearTimer = 0.9;
    G.shake = 0;
    G.spawnTimer = 0.4;
    G.spawnCycle = 0;
    G.baseAlive = true;
  }

  function buildQueue() {
    const comp = STAGE_COMPOSITION[Math.min(G.stage - 1, STAGE_COMPOSITION.length - 1)];
    const list = [];
    for (const type of ['basic', 'fast', 'power', 'armor']) {
      for (let i = 0; i < (comp[type] || 0); i++) list.push(type);
    }
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    G.spawnQueue = list.map((type, i) => ({ type, bonus: BONUS_INDICES.includes(i) }));
  }

  function playerSpawnFree() {
    const x = PLAYER_SPAWN[0] * TILE + SNAP, y = PLAYER_SPAWN[1] * TILE + SNAP;
    for (const e of G.enemies) {
      if (overlapBox(x, y, TANK_HIT, TANK_HIT, e.x, e.y, TANK_HIT, TANK_HIT)) return false;
    }
    return !tankCollides(null, x, y);
  }

  function spawnPlayer() {
    const [tx, ty] = PLAYER_SPAWN;
    G.player = {
      isPlayer: true,
      x: tx * TILE + SNAP, y: ty * TILE + SNAP,
      dir: 'up', speed: 108, level: 0, cooldown: 0,
      shield: 3.2, spawn: 0.9, spawnMax: 0.9, track: 0,
    };
    G.respawnTimer = 0;
    updateHUD();
  }

  function startStage(n) {
    G.stage = n;
    resetEntityState();
    loadStageTerrain(n);
    buildQueue();
    G.maxActive = n >= 4 ? 5 : 4;
    G.spawnInterval = Math.max(1.3, 2.2 - (n - 1) * 0.12);
    G.fireScale = Math.max(0.6, 1 - (n - 1) * 0.06);
    spawnPlayer();
    G.state = 'intro';
    G.stateTimer = INTRO_TIME;
    hideOverlay();
    Sound.stage();
    updateHUD();
  }

  function startGame() {
    Sound.unlock();
    saveHighIfNeeded();
    clearInput();
    G.score = 0;
    G.lives = 3;
    G.newRecord = false;
    startStage(1);
  }

  function gotoMenu() {
    saveHighIfNeeded();
    clearInput();
    G.state = 'menu';
    G.stage = 1;
    G.score = 0;
    G.lives = 3;
    G.newRecord = false;
    resetEntityState();
    loadStageTerrain(1);
    buildQueue();
    showOverlay('start');
    updateHUD();
  }

  function stageClear() {
    if (G.state !== 'playing') return;
    G.state = 'clear';
    G.stateTimer = CLEAR_TIME;
    G.bullets.length = 0;
    G.powerups.length = 0;
    Sound.clear();
  }

  function showVictory() {
    const prevHigh = G.high;
    saveHighIfNeeded();
    G.newRecord = G.score > prevHigh && G.score > 0;
    G.state = 'victory';
    Sound.victory();
    showOverlay('victory');
    updateHUD();
  }

  function gameOver(reason) {
    if (G.state !== 'playing') return;
    G.overReason = reason;
    const prevHigh = G.high;
    saveHighIfNeeded();
    G.newRecord = G.score > prevHigh && G.score > 0;
    G.state = 'over';
    G.stateTimer = 1.3;
    if (reason === 'tank') Sound.over();
    updateHUD();
  }

  function destroyBase() {
    if (!G.baseAlive) return;
    G.baseAlive = false;
    const cx = BASE_CENTER.x, cy = BASE_CENTER.y;
    addExplosion(cx, cy, 2.0, true);
    for (let i = 0; i < 4; i++) {
      addExplosion(cx + rand(-48, 48), cy + rand(-34, 18), rand(0.8, 1.2), false);
    }
    addText(cx, cy - 46, '基地被摧毁！', '#ff6b6b', 1.6, 18);
    G.shake = 18;
    Sound.explode(true);
    Sound.over();
    gameOver('base');
  }

  /* ======================================================================
   * 11. 坦克移动与碰撞
   * ==================================================================== */
  const snapVal = (v) => clamp(Math.round((v - SNAP) / UNIT) * UNIT + SNAP, SNAP, FIELD - SNAP - TANK_HIT);

  function tankCollides(t, x, y) {
    if (x < 0 || y < 0 || x + TANK_HIT > FIELD || y + TANK_HIT > FIELD) return true;
    const u0 = Math.floor(x / UNIT), u1 = Math.floor((x + TANK_HIT - 0.01) / UNIT);
    const v0 = Math.floor(y / UNIT), v1 = Math.floor((y + TANK_HIT - 0.01) / UNIT);
    for (let v = v0; v <= v1; v++) {
      for (let u = u0; u <= u1; u++) {
        const tt = terrain[v * UNITS + u];
        if (tt === BRICK || tt === STEEL || tt === WATER || tt === BASE) return true;
      }
    }
    const p = G.player;
    if (p && p !== t && overlapBox(x, y, TANK_HIT, TANK_HIT, p.x, p.y, TANK_HIT, TANK_HIT)) return true;
    for (const e of G.enemies) {
      if (e === t) continue;
      if (overlapBox(x, y, TANK_HIT, TANK_HIT, e.x, e.y, TANK_HIT, TANK_HIT)) return true;
    }
    return false;
  }

  function setTankDir(t, dir) {
    if (t.dir === dir) return;
    t.dir = dir;
    const d = DIRS[dir];
    // 转向时把垂直方向坐标吸附到半格网格，便于穿过 48px 宽的通道
    if (d.x !== 0) {
      const ny = snapVal(t.y);
      if (ny !== t.y && !tankCollides(t, t.x, ny)) t.y = ny;
    } else {
      const nx = snapVal(t.x);
      if (nx !== t.x && !tankCollides(t, nx, t.y)) t.x = nx;
    }
  }

  function moveTank(t, dist) {
    const d = DIRS[t.dir];
    const nx = clamp(t.x + d.x * dist, 0, FIELD - TANK_HIT);
    const ny = clamp(t.y + d.y * dist, 0, FIELD - TANK_HIT);
    if (nx === t.x && ny === t.y) return false;
    if (tankCollides(t, nx, ny)) return false;
    t.x = nx; t.y = ny;
    return true;
  }

  function blockedAhead(t, dir) {
    const d = DIRS[dir];
    return tankCollides(t, t.x + d.x * 3, t.y + d.y * 3);
  }

  /* ======================================================================
   * 12. 子弹
   * ==================================================================== */
  function spawnBullet(tank, owner, speed, power, color) {
    const d = DIRS[tank.dir];
    const cx = tank.x + TANK_HIT / 2 + d.x * 22;
    const cy = tank.y + TANK_HIT / 2 + d.y * 22;
    G.bullets.push({
      x: cx, y: cy, dx: d.x, dy: d.y, speed, owner, tank,
      power: !!power, color, dead: false,
    });
  }

  function updateBullets(dt) {
    const list = G.bullets;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.dead) continue;
      const dist = b.speed * dt;
      const steps = Math.max(1, Math.ceil(dist / 6));
      const step = dist / steps;
      for (let s = 0; s < steps && !b.dead; s++) {
        b.x += b.dx * step;
        b.y += b.dy * step;
        resolveBullet(b);
      }
    }
    // 双方子弹对撞，同归于尽
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.dead || a.owner !== 'player') continue;
      for (let j = 0; j < list.length; j++) {
        const e = list[j];
        if (e.dead || e.owner !== 'enemy') continue;
        if (Math.abs(a.x - e.x) < 10 && Math.abs(a.y - e.y) < 10) {
          a.dead = true; e.dead = true;
          addSparks((a.x + e.x) / 2, (a.y + e.y) / 2, '#ffffff', 6);
          Sound.clank();
          break;
        }
      }
    }
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].dead) list.splice(i, 1);
    }
  }

  function resolveBullet(b) {
    const half = 4;
    if (b.x - half < 0 || b.x + half > FIELD || b.y - half < 0 || b.y + half > FIELD) {
      b.dead = true;
      addSparks(clamp(b.x, 3, FIELD - 3), clamp(b.y, 3, FIELD - 3), '#cfd8e3', 4);
      return;
    }

    // 地形
    const u0 = Math.floor((b.x - half) / UNIT), u1 = Math.floor((b.x + half - 0.001) / UNIT);
    const v0 = Math.floor((b.y - half) / UNIT), v1 = Math.floor((b.y + half - 0.001) / UNIT);
    let bricks = 0, steelHit = false, baseHit = false, hit = false;
    for (let v = v0; v <= v1; v++) {
      for (let u = u0; u <= u1; u++) {
        if (u < 0 || v < 0 || u >= UNITS || v >= UNITS) continue;
        const i = v * UNITS + u;
        const t = terrain[i];
        if (t === BRICK) { terrain[i] = EMPTY; bricks++; hit = true; }
        else if (t === STEEL) {
          hit = true;
          if (b.power) { terrain[i] = EMPTY; bricks++; } else { steelHit = true; }
        } else if (t === BASE) { hit = true; baseHit = true; }
      }
    }
    if (hit) {
      b.dead = true;
      if (bricks > 0) {
        terrainDirty = true;
        addBrickDust(b.x, b.y, b.dx, b.dy);
        Sound.brick();
      }
      if (steelHit) {
        addSparks(b.x - b.dx * 5, b.y - b.dy * 5, '#e3edf8', 7);
        if (bricks === 0) Sound.clank();
      }
      if (baseHit) destroyBase();
      return;
    }

    // 坦克
    if (b.owner === 'player') {
      for (let i = 0; i < G.enemies.length; i++) {
        const e = G.enemies[i];
        if (e.spawn > 0) continue;
        if (overlapBox(b.x - half, b.y - half, half * 2, half * 2, e.x, e.y, TANK_HIT, TANK_HIT)) {
          b.dead = true;
          hitEnemy(e, b);
          return;
        }
      }
    } else {
      const p = G.player;
      if (p && p.spawn <= 0 && overlapBox(b.x - half, b.y - half, half * 2, half * 2, p.x, p.y, TANK_HIT, TANK_HIT)) {
        b.dead = true;
        if (p.shield > 0) {
          addSparks(b.x, b.y, '#7fe3ff', 8);
          Sound.clank();
        } else {
          killPlayer();
        }
      }
    }
  }

  /* ======================================================================
   * 13. 玩家
   * ==================================================================== */
  function updatePlayer(dt) {
    const p = G.player;
    if (!p) {
      if (G.respawnTimer > 0) {
        G.respawnTimer -= dt;
        if (G.respawnTimer <= 0) {
          // 出生点被敌军占用时稍作等待，避免两辆坦克重叠卡死
          if (playerSpawnFree()) {
            G.respawnTimer = 0;
            spawnPlayer();
          } else {
            G.respawnTimer = 0.08;
          }
        }
      }
      return;
    }
    if (p.spawn > 0) { p.spawn -= dt; return; }

    p.cooldown = Math.max(0, p.cooldown - dt);
    p.shield = Math.max(0, p.shield - dt);

    const dir = dirStack.length ? dirStack[dirStack.length - 1] : null;
    if (dir) {
      if (p.dir !== dir) setTankDir(p, dir);
      if (moveTank(p, p.speed * dt)) p.track += p.speed * dt;
    }

    if ((keys.fire || touchFire) && p.cooldown <= 0) {
      let active = 0;
      for (const b of G.bullets) if (!b.dead && b.owner === 'player') active++;
      const maxB = p.level >= 2 ? 2 : 1;
      if (active < maxB) {
        const speed = p.level >= 1 ? 490 : 350;
        spawnBullet(p, 'player', speed, p.level >= 3, p.level >= 3 ? '#ffb347' : '#ffd166');
        p.cooldown = 0.2;
        Sound.shoot(true);
      }
    }
  }

  function killPlayer() {
    const p = G.player;
    if (!p) return;
    const cx = p.x + TANK_HIT / 2, cy = p.y + TANK_HIT / 2;
    G.player = null;
    addExplosion(cx, cy, 1.5, true);
    Sound.explode(true);
    G.shake = 13;
    G.lives -= 1;
    updateHUD();
    if (G.lives < 0) gameOver('tank');
    else G.respawnTimer = 1.5;
  }

  /* ======================================================================
   * 14. 敌军
   * ==================================================================== */
  function createEnemy(data, tx, ty) {
    const def = ENEMY_TYPES[data.type];
    return {
      isPlayer: false, type: data.type, bonus: !!data.bonus,
      x: tx * TILE + SNAP, y: ty * TILE + SNAP, dir: 'down',
      speed: def.speed, bulletSpeed: def.bulletSpeed, score: def.score,
      hp: def.hp, maxHp: def.hp,
      spawn: 1.1, spawnMax: 1.1,
      fireTimer: rand(0.6, 1.5) * G.fireScale,
      moveTimer: rand(0.2, 0.5), stuck: 0,
      track: 0, flash: 0, alive: true,
    };
  }

  function spawnPointFree(tx, ty) {
    const x = tx * TILE + SNAP, y = ty * TILE + SNAP;
    const p = G.player;
    if (p && overlapBox(x, y, TANK_HIT, TANK_HIT, p.x, p.y, TANK_HIT, TANK_HIT)) return false;
    for (const e of G.enemies) {
      if (overlapBox(x, y, TANK_HIT, TANK_HIT, e.x, e.y, TANK_HIT, TANK_HIT)) return false;
    }
    return true;
  }

  function updateSpawner(dt) {
    if (G.spawnQueue.length === 0 || G.freezeTimer > 0) return;
    if (G.enemies.length >= G.maxActive) return;
    G.spawnTimer -= dt;
    if (G.spawnTimer > 0) return;
    for (let k = 0; k < ENEMY_SPAWNS.length; k++) {
      const idx = (G.spawnCycle + k) % ENEMY_SPAWNS.length;
      const [tx, ty] = ENEMY_SPAWNS[idx];
      if (!spawnPointFree(tx, ty)) continue;
      G.spawnCycle = (idx + 1) % ENEMY_SPAWNS.length;
      const data = G.spawnQueue.shift();
      G.enemies.push(createEnemy(data, tx, ty));
      G.spawnTimer = G.spawnInterval;
      updateHUD();
      return;
    }
    G.spawnTimer = 0.35;
  }

  function alignedShot(e, dir) {
    const cx = e.x + TANK_HIT / 2, cy = e.y + TANK_HIT / 2;
    const targets = [{ x: BASE_CENTER.x, y: BASE_CENTER.y }];
    if (G.player && G.player.spawn <= 0) targets.push({ x: G.player.x + TANK_HIT / 2, y: G.player.y + TANK_HIT / 2 });
    for (const tg of targets) {
      const dx = tg.x - cx, dy = tg.y - cy;
      if (dir === 'up' && dy < 0 && Math.abs(dx) < 20) return true;
      if (dir === 'down' && dy > 0 && Math.abs(dx) < 20) return true;
      if (dir === 'left' && dx < 0 && Math.abs(dy) < 20) return true;
      if (dir === 'right' && dx > 0 && Math.abs(dy) < 20) return true;
    }
    return false;
  }

  function fireEnemyBullet(e) {
    for (const b of G.bullets) {
      if (!b.dead && b.owner === 'enemy' && b.tank === e) return false;
    }
    spawnBullet(e, 'enemy', e.bulletSpeed, false, e.type === 'power' ? '#ffb454' : '#ff7a6b');
    return true;
  }

  function chooseEnemyDir(e) {
    const cx = e.x + TANK_HIT / 2, cy = e.y + TANK_HIT / 2;
    const all = ['up', 'down', 'left', 'right'];
    const rev = OPPOSITE[e.dir];
    const nonRev = all.filter((d) => d !== rev);
    const pick = () => nonRev[(Math.random() * nonRev.length) | 0];

    const list = [];
    const roll = Math.random();
    if (roll < 0.68) {
      // 有明确目标：约 28% 追击玩家，其余直取基地；否则随机游走
      const p = G.player;
      let tx = BASE_CENTER.x, ty = BASE_CENTER.y;
      if (roll < 0.28 && p && p.spawn <= 0) { tx = p.x + TANK_HIT / 2; ty = p.y + TANK_HIT / 2; }
      const dx = tx - cx, dy = ty - cy;
      const horiz = dx > 0 ? 'right' : 'left';
      const vert = dy > 0 ? 'down' : 'up';
      const primary = Math.abs(dx) > Math.abs(dy) ? horiz : vert;
      const secondary = primary === horiz ? vert : horiz;
      if (Math.random() < 0.6) list.push(primary, secondary);
      else list.push(secondary, primary);
    }
    for (let i = 0; i < 8; i++) list.push(pick());
    list.push(rev);

    const sx = e.x, sy = e.y, sd = e.dir;
    for (const dir of list) {
      if (dir === e.dir) {
        if (!blockedAhead(e, dir)) return;
        continue;
      }
      setTankDir(e, dir);
      if (!blockedAhead(e, dir)) return;
      e.x = sx; e.y = sy; e.dir = sd;
    }
  }

  function updateEnemy(e, dt) {
    if (e.flash > 0) e.flash -= dt;
    if (e.spawn > 0) {
      e.spawn -= dt;
      if (e.spawn <= 0) e.spawn = 0;
      return;
    }
    if (G.freezeTimer > 0) return;

    e.moveTimer -= dt;
    const moved = moveTank(e, e.speed * dt);
    if (moved) {
      e.track += e.speed * dt;
      e.stuck = 0;
    } else {
      e.stuck += dt;
    }
    if (e.moveTimer <= 0 || e.stuck > 0.15) {
      chooseEnemyDir(e);
      e.stuck = 0;
      e.moveTimer = rand(0.45, 1.95);
    }

    e.fireTimer -= dt;
    if (e.fireTimer <= 0) {
      const aligned = alignedShot(e, e.dir);
      if ((aligned || Math.random() < 0.42) && fireEnemyBullet(e)) {
        Sound.shoot(false);
        const f = ENEMY_TYPES[e.type].fireDelay;
        e.fireTimer = rand(f[0], f[1]) * G.fireScale;
      } else {
        e.fireTimer = rand(0.25, 0.55);
      }
    }
  }

  function hitEnemy(e, b) {
    e.hp -= 1;
    if (e.hp > 0) {
      e.flash = 0.14;
      addSparks(b.x, b.y, '#ffe08a', 6);
      Sound.clank();
      updateHUD();
      return;
    }
    destroyEnemy(e, true);
    Sound.explode(false);
  }

  function destroyEnemy(e, allowDrop) {
    if (!e.alive) return;
    e.alive = false;
    const i = G.enemies.indexOf(e);
    if (i >= 0) G.enemies.splice(i, 1);
    const cx = e.x + TANK_HIT / 2, cy = e.y + TANK_HIT / 2;
    addExplosion(cx, cy, 1.15, false);
    addScore(e.score, cx, cy);
    if (allowDrop && e.bonus) spawnPowerup();
    updateHUD();
  }

  /* ======================================================================
   * 15. 道具
   * ==================================================================== */
  function spawnPowerup() {
    const type = POWERUP_TYPES[(Math.random() * POWERUP_TYPES.length) | 0];
    const candidates = [];
    for (let ty = 1; ty <= 11; ty++) {
      for (let tx = 1; tx <= 11; tx++) {
        if (tx >= 5 && tx <= 7 && ty >= 10) continue; // 不覆盖基地周边
        let ok = true;
        for (let dv = 0; dv < 2 && ok; dv++) {
          for (let du = 0; du < 2; du++) {
            const t = terrain[(ty * 2 + dv) * UNITS + (tx * 2 + du)];
            if (t !== EMPTY && t !== TREE) { ok = false; break; }
          }
        }
        if (ok) candidates.push([tx, ty]);
      }
    }
    const cell = candidates.length ? candidates[(Math.random() * candidates.length) | 0] : [6, 6];
    G.powerups.push({ type, x: cell[0] * TILE + 4, y: cell[1] * TILE + 4, timer: 22, phase: Math.random() * 6.28 });
  }

  function updatePowerups(dt) {
    for (let i = G.powerups.length - 1; i >= 0; i--) {
      const pu = G.powerups[i];
      pu.timer -= dt;
      if (pu.timer <= 0) { G.powerups.splice(i, 1); continue; }
      const p = G.player;
      if (p && p.spawn <= 0 && overlapBox(p.x, p.y, TANK_HIT, TANK_HIT, pu.x, pu.y, 40, 40)) {
        G.powerups.splice(i, 1);
        applyPowerup(pu);
      }
    }
  }

  function applyPowerup(pu) {
    const p = G.player;
    const cx = pu.x + 20, cy = pu.y + 20;
    let label = '';
    switch (pu.type) {
      case 'star':
        if (p.level < MAX_PLAYER_LEVEL) {
          p.level++;
          label = `火力升级 Lv.${p.level + 1}`;
        } else {
          label = '火力已满级';
        }
        break;
      case 'grenade': {
        const list = [...G.enemies];
        for (const e of list) destroyEnemy(e, false);
        if (list.length) {
          G.shake = Math.max(G.shake, 9);
          Sound.explode(true);
        }
        label = '全屏轰炸';
        break;
      }
      case 'helmet':
        p.shield = Math.max(p.shield, 10);
        label = '护盾 10 秒';
        break;
      case 'shovel':
        G.shovelTimer = 18;
        paintBaseWalls(STEEL);
        label = '钢铁堡垒 18 秒';
        break;
      case 'tank':
        G.lives += 1;
        label = '额外生命 +1';
        Sound.life();
        break;
      case 'clock':
        G.freezeTimer = 8;
        label = '时间冻结 8 秒';
        Sound.freeze();
        break;
      default:
        label = POWERUP_INFO[pu.type] ? POWERUP_INFO[pu.type].label : '道具';
    }
    G.score += 500;
    addText(cx, cy - 12, '+500', '#ffd166', 0.95, 15);
    addText(cx, Math.max(26, cy - 34), label, '#ffffff', 1.3, 13);
    addRing(cx, cy, 10, 66, 'rgba(255,255,255,0.85)', 0.42, 3);
    addSparks(cx, cy, '#fff3c4', 12);
    Sound.powerup();
    updateHUD();
  }

  /* ======================================================================
   * 16. 粒子与特效
   * ==================================================================== */
  function addScore(points, x, y) {
    G.score += points;
    addText(x, y, `+${points}`, '#ffd166', 0.85, 14);
  }

  function addText(x, y, text, color = '#ffd166', life = 0.9, size = 15) {
    G.texts.push({ x: clamp(x, 36, FIELD - 36), y, text, color, life, maxLife: life, size });
  }

  function addRing(x, y, r0, r1, color, life = 0.38, width = 3) {
    G.rings.push({ x, y, r0, r1, life, maxLife: life, color, width });
  }

  function addSparks(x, y, color, count = 6) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, sp = rand(40, 180);
      G.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: rand(0.18, 0.4), maxLife: 0.4, size: rand(1.6, 3.6),
        color, gravity: 0, drag: 2.4, shape: 'circle',
      });
    }
  }

  function addBrickDust(x, y, dx, dy) {
    const colors = ['#e58a5c', '#c2643a', '#8f3f1e', '#f0b08c'];
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * Math.PI * 2, sp = rand(30, 130);
      G.particles.push({
        x, y,
        vx: Math.cos(a) * sp - dx * 60,
        vy: Math.sin(a) * sp - dy * 60 - 34,
        life: rand(0.3, 0.6), maxLife: 0.6, size: rand(2, 4.6),
        color: colors[(Math.random() * colors.length) | 0],
        gravity: 260, drag: 1.5, shape: 'square',
      });
    }
  }

  function addExplosion(x, y, scale = 1, big = false) {
    const colors = ['#fff6d5', '#ffd166', '#ff9f43', '#ff6b3d', '#d63a2a'];
    const count = Math.round((big ? 34 : 22) * scale);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, sp = rand(30, 235) * scale;
      G.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: rand(0.3, 0.75), maxLife: 0.75, size: rand(2, 6) * scale,
        color: colors[(Math.random() * colors.length) | 0],
        gravity: 40, drag: 2.2, shape: Math.random() < 0.35 ? 'square' : 'circle',
      });
    }
    G.rings.push({ x, y, r0: 6 * scale, r1: 58 * scale, life: 0.38, maxLife: 0.38, color: 'rgba(255, 214, 120, 0.9)', width: 3 * scale });
    G.rings.push({ x, y, r0: 2 * scale, r1: 30 * scale, life: 0.28, maxLife: 0.28, color: 'rgba(255, 255, 255, 0.9)', width: 2 * scale });
    G.particles.push({ x, y, vx: 0, vy: 0, life: 0.12, maxLife: 0.12, size: 20 * scale, color: '#fff7dd', gravity: 0, drag: 0, shape: 'flash' });
  }

  function updateEffects(dt) {
    for (let i = G.particles.length - 1; i >= 0; i--) {
      const p = G.particles[i];
      p.life -= dt;
      if (p.life <= 0) { G.particles.splice(i, 1); continue; }
      const f = Math.max(0, 1 - p.drag * dt);
      p.vx *= f;
      p.vy = p.vy * f + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = G.rings.length - 1; i >= 0; i--) {
      const r = G.rings[i];
      r.life -= dt;
      if (r.life <= 0) G.rings.splice(i, 1);
    }
    for (let i = G.texts.length - 1; i >= 0; i--) {
      const t = G.texts[i];
      t.life -= dt;
      t.y -= 26 * dt;
      if (t.life <= 0) G.texts.splice(i, 1);
    }
  }

  /* ======================================================================
   * 17. 主更新循环
   * ==================================================================== */
  function updatePlaying(dt) {
    updateSpawner(dt);
    updatePlayer(dt);
    for (const e of [...G.enemies]) {
      if (e.alive) updateEnemy(e, dt);
    }
    updateBullets(dt);
    updatePowerups(dt);

    if (G.freezeTimer > 0) G.freezeTimer = Math.max(0, G.freezeTimer - dt);
    if (G.shovelTimer > 0) {
      G.shovelTimer -= dt;
      if (G.shovelTimer <= 0) {
        G.shovelTimer = 0;
        paintBaseWalls(BRICK);
        addText(BASE_CENTER.x, BASE_CENTER.y - 44, '钢铁堡垒失效', '#ffb020', 1.1, 12);
      }
    }

    updateEffects(dt);

    // 过关判定：队列为空且场上无存活敌军
    if (G.spawnQueue.length === 0 && G.enemies.length === 0) {
      G.clearTimer -= dt;
      if (G.clearTimer <= 0) { stageClear(); return; }
    } else {
      G.clearTimer = 0.9;
    }
    updateHUDTimers();
  }

  function update(dt) {
    if (G.state === 'paused') return;
    G.time += dt;

    switch (G.state) {
      case 'playing':
        updatePlaying(dt);
        break;
      case 'intro':
        G.stateTimer -= dt;
        updateEffects(dt);
        if (G.stateTimer <= 0) G.state = 'playing';
        break;
      case 'clear':
        G.stateTimer -= dt;
        updateEffects(dt);
        if (G.stateTimer <= 0) {
          if (G.stage >= TOTAL_STAGES) showVictory();
          else startStage(G.stage + 1);
        }
        break;
      case 'over':
        G.stateTimer -= dt;
        updateEffects(dt);
        if (G.stateTimer <= 0) {
          G.state = 'gameover';
          showOverlay('gameover');
        }
        break;
      default:
        updateEffects(dt);
        break;
    }
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 34);
  }

  /* ======================================================================
   * 18. 渲染
   * ==================================================================== */
  function drawWaterUnit(c, u, v) {
    const x = u * UNIT, y = v * UNIT;
    const g = c.createLinearGradient(x, y, x, y + UNIT);
    g.addColorStop(0, '#143f6b');
    g.addColorStop(1, '#0d2f54');
    c.fillStyle = g;
    c.fillRect(x, y, UNIT, UNIT);
    c.save();
    c.beginPath();
    c.rect(x, y, UNIT, UNIT);
    c.clip();
    const t = G.time;
    c.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      const phase = u * 0.9 + v * 1.3 + k * 2.1 + t * 2.2;
      const yy = y + 4.5 + k * 8 + Math.sin(t * 1.6 + u * 0.7 + v * 0.5 + k) * 1.6;
      c.beginPath();
      for (let px = 0; px <= UNIT; px += 4) {
        const py = yy + Math.sin(px * 0.42 + phase) * 2.2;
        if (px === 0) c.moveTo(x + px, py); else c.lineTo(x + px, py);
      }
      c.strokeStyle = k === 1 ? 'rgba(160, 225, 255, 0.72)' : 'rgba(64, 150, 230, 0.65)';
      c.lineWidth = k === 1 ? 1.8 : 1.4;
      c.stroke();
    }
    c.restore();
  }

  function drawWater(c) {
    for (let v = 0; v < UNITS; v++) {
      for (let u = 0; u < UNITS; u++) {
        if (terrain[v * UNITS + u] === WATER) drawWaterUnit(c, u, v);
      }
    }
  }

  function drawTreeUnit(c, u, v) {
    const x = u * UNIT, y = v * UNIT;
    const hash = ((u * 73856093) ^ (v * 19349663)) >>> 0;
    c.fillStyle = '#0f3a23';
    c.fillRect(x, y, UNIT, UNIT);
    const blobs = [
      [6, 7, 8, '#1c6b3a'], [17, 9, 9, '#22803f'], [9, 18, 9, '#2a9449'], [18, 19, 7, '#1a6034'],
    ];
    for (let i = 0; i < blobs.length; i++) {
      const [bx, by, br, col] = blobs[i];
      const jx = ((hash >> (i * 4)) & 3) - 1.5;
      const jy = ((hash >> (i * 4 + 2)) & 3) - 1.5;
      c.fillStyle = col;
      c.beginPath();
      c.arc(x + bx + jx, y + by + jy, br, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = 'rgba(120, 220, 140, 0.55)';
    for (let i = 0; i < 3; i++) {
      const dx = x + 4 + ((hash >> (i * 5 + 3)) & 15);
      const dy = y + 4 + ((hash >> (i * 5 + 6)) & 15);
      const sway = Math.sin(G.time * 2 + i + u) * 0.7;
      c.beginPath();
      c.arc(dx + sway, dy, 1.7, 0, Math.PI * 2);
      c.fill();
    }
  }

  function drawTrees(c) {
    for (let v = 0; v < UNITS; v++) {
      for (let u = 0; u < UNITS; u++) {
        if (terrain[v * UNITS + u] === TREE) drawTreeUnit(c, u, v);
      }
    }
  }

  function drawBase(c) {
    const x = BASE_TILE.tx * TILE, y = BASE_TILE.ty * TILE;
    c.save();
    c.translate(x, y);
    const bg = c.createLinearGradient(0, 0, 0, 48);
    bg.addColorStop(0, '#1c2839');
    bg.addColorStop(1, '#0c131d');
    roundRectPath(c, 2, 2, 44, 44, 7);
    c.fillStyle = bg;
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = G.baseAlive ? 'rgba(255, 204, 77, 0.55)' : 'rgba(90, 100, 115, 0.5)';
    c.stroke();

    if (G.baseAlive) {
      const pulse = 0.55 + 0.25 * Math.sin(G.time * 3);
      c.save();
      c.shadowColor = `rgba(255, 190, 60, ${pulse})`;
      c.shadowBlur = 14;

      const drawWing = (side) => {
        c.save();
        if (side < 0) { c.translate(48, 0); c.scale(-1, 1); }
        c.beginPath();
        c.moveTo(21, 25);
        c.quadraticCurveTo(14, 11, 4, 12);
        c.quadraticCurveTo(7, 17, 10, 18);
        c.quadraticCurveTo(6, 21, 12, 23);
        c.quadraticCurveTo(9, 27, 17, 28);
        c.closePath();
        const wg = c.createLinearGradient(4, 12, 22, 30);
        wg.addColorStop(0, '#fff0b8');
        wg.addColorStop(0.5, '#ffc233');
        wg.addColorStop(1, '#d98a0c');
        c.fillStyle = wg;
        c.fill();
        c.shadowBlur = 0;
        c.strokeStyle = '#7a4a05';
        c.lineWidth = 1.1;
        c.stroke();
        c.strokeStyle = 'rgba(122, 74, 5, 0.5)';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(9, 16); c.lineTo(16, 20);
        c.moveTo(10, 20); c.lineTo(16, 23.5);
        c.moveTo(12, 24.5); c.lineTo(17, 26);
        c.stroke();
        c.restore();
      };
      drawWing(1);
      drawWing(-1);

      // 尾巴
      c.beginPath();
      c.moveTo(21, 34); c.lineTo(24, 42.5); c.lineTo(27, 34);
      c.closePath();
      c.fillStyle = '#e09a12';
      c.fill();
      c.shadowBlur = 0;
      c.strokeStyle = '#7a4a05';
      c.lineWidth = 1.1;
      c.stroke();
      // 身体
      c.beginPath();
      c.ellipse(24, 27, 5.2, 9.5, 0, 0, Math.PI * 2);
      const bg2 = c.createLinearGradient(19, 17, 29, 37);
      bg2.addColorStop(0, '#fff3c4');
      bg2.addColorStop(0.55, '#ffc233');
      bg2.addColorStop(1, '#c47a08');
      c.fillStyle = bg2;
      c.fill();
      c.stroke();
      // 头
      c.beginPath();
      c.arc(24, 15.5, 4.3, 0, Math.PI * 2);
      c.fillStyle = '#ffe28a';
      c.fill();
      c.stroke();
      // 喙
      c.beginPath();
      c.moveTo(27, 14.3); c.lineTo(32, 16.6); c.lineTo(27.5, 18.6);
      c.closePath();
      c.fillStyle = '#ff9f1c';
      c.fill();
      c.stroke();
      // 眼睛
      c.beginPath();
      c.arc(25.4, 14.7, 0.95, 0, Math.PI * 2);
      c.fillStyle = '#3b2404';
      c.fill();
      c.restore();
    } else {
      // 被摧毁后的残骸
      c.fillStyle = '#2a313b';
      roundRectPath(c, 6, 20, 36, 20, 4);
      c.fill();
      c.fillStyle = '#3d4653';
      c.beginPath();
      c.moveTo(10, 23); c.lineTo(20, 16); c.lineTo(24, 24); c.lineTo(30, 14); c.lineTo(38, 24); c.lineTo(36, 35); c.lineTo(12, 35);
      c.closePath();
      c.fill();
      c.strokeStyle = '#151a21';
      c.lineWidth = 1.4;
      c.stroke();
      c.strokeStyle = '#ff7b5a';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(17, 26); c.lineTo(21, 30); c.moveTo(21, 26); c.lineTo(17, 30);
      c.moveTo(27, 25); c.lineTo(31, 29); c.moveTo(31, 25); c.lineTo(27, 29);
      c.stroke();
      for (let i = 0; i < 2; i++) {
        const ph = (G.time * 0.6 + i * 0.5) % 1;
        c.fillStyle = `rgba(130, 140, 155, ${0.3 * (1 - ph)})`;
        c.beginPath();
        c.arc(18 + i * 12 + Math.sin(G.time * 2 + i) * 3, 24 - ph * 20, 4 + ph * 5, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  }

  function drawTankShape(c, pal, track) {
    // 履带
    for (const tx of [-21, 11]) {
      roundRectPath(c, tx, -21, 10, 42, 3.5);
      c.fillStyle = '#1b212a';
      c.fill();
      c.strokeStyle = '#0a0e13';
      c.lineWidth = 1;
      c.stroke();
      c.save();
      roundRectPath(c, tx + 1.5, -19.5, 7, 39, 2);
      c.clip();
      const off = ((track % 8) + 8) % 8;
      for (let y = -24 + off; y < 22; y += 8) {
        c.fillStyle = '#566377';
        c.fillRect(tx + 1.5, y, 7, 2.8);
        c.fillStyle = 'rgba(255,255,255,0.14)';
        c.fillRect(tx + 1.5, y, 7, 1);
      }
      c.restore();
    }
    // 车身
    const hg = c.createLinearGradient(0, -18, 0, 19);
    hg.addColorStop(0, pal.light);
    hg.addColorStop(0.42, pal.main);
    hg.addColorStop(1, pal.dark);
    roundRectPath(c, -13, -17, 26, 36, 5);
    c.fillStyle = hg;
    c.fill();
    c.strokeStyle = 'rgba(8, 12, 18, 0.6)';
    c.lineWidth = 1.2;
    c.stroke();
    // 车身高光
    c.fillStyle = 'rgba(255,255,255,0.24)';
    roundRectPath(c, -10, -15, 20, 3.5, 1.8);
    c.fill();
    // 尾部散热口
    c.fillStyle = 'rgba(0,0,0,0.22)';
    c.fillRect(-8, 11, 16, 2);
    c.fillRect(-8, 14.5, 16, 2);
    // 炮管
    c.fillStyle = '#202835';
    roundRectPath(c, -3.2, -27, 6.4, 22, 1.6);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.28)';
    c.fillRect(-2.4, -26, 1.6, 19);
    c.fillStyle = '#121822';
    roundRectPath(c, -4.3, -29, 8.6, 5.5, 1.6);
    c.fill();
    // 炮塔
    const tg = c.createRadialGradient(-3, -3.5, 1, 0, 0, 10);
    tg.addColorStop(0, '#ffffff');
    tg.addColorStop(0.28, pal.light);
    tg.addColorStop(0.75, pal.main);
    tg.addColorStop(1, pal.dark);
    c.beginPath();
    c.arc(0, 0, 9.2, 0, Math.PI * 2);
    c.fillStyle = tg;
    c.fill();
    c.strokeStyle = 'rgba(8, 12, 18, 0.62)';
    c.lineWidth = 1.2;
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 4.6, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(0,0,0,0.28)';
    c.lineWidth = 1.4;
    c.stroke();
    // 车头灯
    c.fillStyle = 'rgba(255,255,255,0.6)';
    c.fillRect(-1.2, -16.4, 2.4, 1.8);
  }

  function drawShield(c, cx, cy) {
    c.save();
    c.translate(cx, cy);
    const pulse = 0.72 + 0.22 * Math.sin(G.time * 10);
    c.fillStyle = 'rgba(77, 216, 255, 0.08)';
    c.beginPath();
    c.arc(0, 0, 27.5, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = `rgba(77, 216, 255, ${pulse})`;
    c.lineWidth = 2.6;
    c.setLineDash([9, 6]);
    c.lineDashOffset = -G.time * 42;
    c.shadowColor = '#4dd8ff';
    c.shadowBlur = 10;
    c.beginPath();
    c.arc(0, 0, 28, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.shadowBlur = 0;
    c.strokeStyle = 'rgba(205, 245, 255, 0.65)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(0, 0, 23.5, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  function drawTankAt(c, tank, pal, opts = {}) {
    const cx = tank.x + TANK_HIT / 2, cy = tank.y + TANK_HIT / 2;
    // 阴影
    c.fillStyle = 'rgba(0,0,0,0.34)';
    c.beginPath();
    c.ellipse(cx + 2, cy + 4, 19.5, 19.5, 0, 0, Math.PI * 2);
    c.fill();

    c.save();
    c.translate(cx, cy);
    c.rotate(DIRS[tank.dir].angle);
    drawTankShape(c, pal, tank.track);
    c.restore();

    if (opts.frozen) {
      c.save();
      c.fillStyle = 'rgba(120, 205, 255, 0.3)';
      c.strokeStyle = 'rgba(190, 235, 255, 0.85)';
      c.lineWidth = 1.5;
      roundRectPath(c, cx - 22, cy - 22, 44, 44, 8);
      c.fill();
      c.stroke();
      c.restore();
    }
    if (opts.shield > 0) drawShield(c, cx, cy);
  }

  function drawSpawnStar(c, cx, cy, progress, color) {
    const p = clamp(progress, 0, 1);
    c.save();
    c.translate(cx, cy);
    c.rotate(p * Math.PI * 5);
    const pulse = 0.6 + 0.4 * Math.abs(Math.sin(p * Math.PI * 6));
    const outer = (9 + 15 * Math.min(1, p * 1.6)) * (0.72 + 0.28 * pulse);
    c.shadowColor = color;
    c.shadowBlur = 12;
    const g = c.createRadialGradient(0, 0, 1, 0, 0, outer);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, color);
    g.addColorStop(1, 'rgba(255,255,255,0.12)');
    c.fillStyle = g;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outer : outer * 0.34;
      const a = (i / 8) * Math.PI * 2;
      if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
    c.restore();
  }

  function paletteForEnemy(e) {
    if (e.type === 'armor') return ARMOR_PALETTES[Math.max(1, Math.min(4, e.hp))] || ARMOR_PALETTES[4];
    return ENEMY_TYPES[e.type].pal;
  }

  function drawEnemy(c, e) {
    const cx = e.x + TANK_HIT / 2, cy = e.y + TANK_HIT / 2;
    if (e.spawn > 0) {
      drawSpawnStar(c, cx, cy, 1 - e.spawn / e.spawnMax, '#8fe4ff');
      return;
    }
    let pal;
    if (e.flash > 0) pal = FLASH_PALETTE;
    else if (e.bonus && Math.floor(G.time * 12) % 2 === 0) pal = BONUS_PALETTE;
    else pal = paletteForEnemy(e);
    drawTankAt(c, e, pal, { frozen: G.freezeTimer > 0 });
  }

  function drawPlayer(c, p) {
    const cx = p.x + TANK_HIT / 2, cy = p.y + TANK_HIT / 2;
    if (p.spawn > 0) {
      drawSpawnStar(c, cx, cy, 1 - p.spawn / p.spawnMax, '#ffd166');
      return;
    }
    drawTankAt(c, p, PLAYER_PALETTE, { shield: p.shield });
  }

  function drawBullets(c) {
    for (const b of G.bullets) {
      if (b.dead) continue;
      c.save();
      c.translate(b.x, b.y);
      c.rotate(Math.atan2(b.dy, b.dx));
      // 拖尾
      const tg = c.createLinearGradient(-8, 0, -28, 0);
      tg.addColorStop(0, b.color);
      tg.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.5;
      c.fillStyle = tg;
      c.fillRect(-28, -2.4, 20, 4.8);
      c.globalAlpha = 1;
      // 弹体
      c.shadowColor = b.color;
      c.shadowBlur = 12;
      c.fillStyle = b.color;
      roundRectPath(c, -8, -3, 16, 6, 3);
      c.fill();
      c.shadowBlur = 0;
      c.fillStyle = '#ffffff';
      roundRectPath(c, -5, -1.5, 9, 3, 1.5);
      c.fill();
      c.restore();
    }
  }

  function drawPowerupIcon(c, type) {
    if (type === 'star') {
      const g = c.createLinearGradient(0, -12, 0, 12);
      g.addColorStop(0, '#ffe680');
      g.addColorStop(1, '#f59e0b');
      c.fillStyle = g;
      c.strokeStyle = '#92400e';
      c.lineWidth = 1.5;
      starPath(c, 0, 1, 5, 12, 5.2, -Math.PI / 2);
      c.fill();
      c.stroke();
    } else if (type === 'grenade') {
      c.fillStyle = '#1f2937';
      c.beginPath();
      c.arc(0, 3, 9, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.28)';
      c.beginPath();
      c.arc(-3.2, -0.2, 2.6, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#78350f';
      c.lineWidth = 2.4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(2, -5);
      c.quadraticCurveTo(5, -11, 9, -10);
      c.stroke();
      c.fillStyle = '#fbbf24';
      c.beginPath();
      c.arc(10, -10.5, 2.4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ef4444';
      c.beginPath();
      c.arc(10, -10.5, 1.2, 0, Math.PI * 2);
      c.fill();
    } else if (type === 'helmet') {
      const g = c.createLinearGradient(0, -10, 0, 8);
      g.addColorStop(0, '#7dd3fc');
      g.addColorStop(1, '#0284c7');
      c.fillStyle = g;
      c.strokeStyle = '#0c4a6e';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(0, 2, 10, Math.PI, 0);
      c.closePath();
      c.fill();
      c.stroke();
      roundRectPath(c, -12.5, 3.5, 25, 4.5, 2);
      c.fill();
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.55)';
      roundRectPath(c, -6, -4.5, 3, 7, 1.5);
      c.fill();
    } else if (type === 'shovel') {
      c.strokeStyle = '#92400e';
      c.lineWidth = 3;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, -11); c.lineTo(0, 0);
      c.stroke();
      c.beginPath();
      c.arc(0, -11, 3.6, Math.PI, 0);
      c.stroke();
      const g = c.createLinearGradient(0, -1, 0, 12);
      g.addColorStop(0, '#86efac');
      g.addColorStop(1, '#15803d');
      c.fillStyle = g;
      c.strokeStyle = '#14532d';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(0, 12);
      c.quadraticCurveTo(-10, 6, -8.5, -1);
      c.lineTo(8.5, -1);
      c.quadraticCurveTo(10, 6, 0, 12);
      c.closePath();
      c.fill();
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.5)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(0, 1.5); c.lineTo(0, 9);
      c.stroke();
    } else if (type === 'tank') {
      c.fillStyle = '#334155';
      roundRectPath(c, -11, -5, 5, 16, 1.5); c.fill();
      roundRectPath(c, 6, -5, 5, 16, 1.5); c.fill();
      c.fillStyle = '#f59e0b';
      roundRectPath(c, -6.5, -3, 13, 12, 2.5); c.fill();
      c.fillStyle = '#475569';
      roundRectPath(c, -1.6, -12, 3.2, 11, 1); c.fill();
      c.fillStyle = '#fcd34d';
      c.beginPath();
      c.arc(0, 3, 3.6, 0, Math.PI * 2);
      c.fill();
    } else if (type === 'clock') {
      c.fillStyle = '#ede9fe';
      c.strokeStyle = '#6d28d9';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, 1.5, 10, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#6d28d9';
      roundRectPath(c, -2.5, -12.5, 5, 4, 1.2);
      c.fill();
      c.strokeStyle = '#4c1d95';
      c.lineWidth = 2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, 1.5); c.lineTo(0, -4.2);
      c.moveTo(0, 1.5); c.lineTo(5, 3.6);
      c.stroke();
    }
  }

  function drawPowerups(c) {
    for (const pu of G.powerups) {
      if (pu.timer < 5 && Math.floor(G.time * 9) % 2 === 0) continue; // 即将消失时闪烁
      const info = POWERUP_INFO[pu.type];
      const cx = pu.x + 20, cy = pu.y + 20 + Math.sin(G.time * 3.2 + pu.phase) * 2.2;
      c.save();
      c.translate(cx, cy);
      const pulse = 0.6 + 0.4 * Math.sin(G.time * 4 + pu.phase);
      c.shadowColor = info.color;
      c.shadowBlur = 10 + pulse * 8;
      const bg = c.createLinearGradient(0, -18, 0, 18);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(1, '#c6d3e3');
      roundRectPath(c, -18, -18, 36, 36, 9);
      c.fillStyle = bg;
      c.fill();
      c.shadowBlur = 0;
      c.strokeStyle = info.color;
      c.lineWidth = 2.5;
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.85)';
      roundRectPath(c, -14.5, -15, 29, 5.5, 2.75);
      c.fill();
      drawPowerupIcon(c, pu.type);
      c.restore();
    }
  }

  function drawEffects(c) {
    // 冲击波
    for (const r of G.rings) {
      const p = 1 - r.life / r.maxLife;
      const ease = 1 - (1 - p) * (1 - p);
      const rad = r.r0 + (r.r1 - r.r0) * ease;
      if (rad <= 0) continue;
      c.globalAlpha = Math.max(0, 1 - p);
      c.strokeStyle = r.color;
      c.lineWidth = Math.max(0.5, r.width * (1 - p));
      c.beginPath();
      c.arc(r.x, r.y, rad, 0, Math.PI * 2);
      c.stroke();
    }
    c.globalAlpha = 1;

    // 粒子
    for (const p of G.particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      if (p.shape === 'flash') {
        const rad = p.size * (1.5 - a * 0.5);
        const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
        g.addColorStop(0, `rgba(255,255,255,${a})`);
        g.addColorStop(0.45, `rgba(255,220,130,${a * 0.85})`);
        g.addColorStop(1, 'rgba(255,140,50,0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(p.x, p.y, rad, 0, Math.PI * 2);
        c.fill();
        continue;
      }
      c.globalAlpha = a;
      c.fillStyle = p.color;
      if (p.shape === 'square') {
        c.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      } else {
        c.beginPath();
        c.arc(p.x, p.y, p.size * (0.45 + 0.55 * a), 0, Math.PI * 2);
        c.fill();
      }
    }
    c.globalAlpha = 1;

    // 飘字
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const t of G.texts) {
      const a = Math.min(1, (t.life / t.maxLife) * 2.2);
      c.globalAlpha = a;
      c.font = `800 ${t.size}px "Bahnschrift", "Segoe UI", "Microsoft YaHei", sans-serif`;
      c.lineWidth = 4;
      c.strokeStyle = 'rgba(5, 8, 13, 0.85)';
      c.strokeText(t.text, t.x, t.y);
      c.fillStyle = t.color;
      c.fillText(t.text, t.x, t.y);
    }
    c.globalAlpha = 1;
  }

  function drawIntro(c) {
    const p = clamp(1 - G.stateTimer / INTRO_TIME, 0, 1);
    c.save();
    c.fillStyle = 'rgba(5, 8, 13, 0.88)';
    c.fillRect(0, 0, FIELD, FIELD);

    const lineW = 190 * Math.min(1, p * 3);
    c.strokeStyle = 'rgba(255, 204, 77, 0.45)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(312 - lineW, 232); c.lineTo(312 + lineW, 232);
    c.moveTo(312 - lineW, 392); c.lineTo(312 + lineW, 392);
    c.stroke();

    const pop = 1 + 0.1 * Math.max(0, 1 - p * 3.5);
    c.save();
    c.translate(312, 300);
    c.scale(pop, pop);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '800 66px "Bahnschrift", "Segoe UI", "Microsoft YaHei", sans-serif';
    const g = c.createLinearGradient(0, -40, 0, 34);
    g.addColorStop(0, '#fff6dc');
    g.addColorStop(0.55, '#ffcc4d');
    g.addColorStop(1, '#ff9a1f');
    c.shadowColor = 'rgba(255, 170, 30, 0.45)';
    c.shadowBlur = 24;
    c.fillStyle = g;
    c.fillText(`STAGE ${G.stage}`, 0, -4);
    c.restore();

    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 22px "Bahnschrift", "Segoe UI", "Microsoft YaHei", sans-serif';
    c.fillStyle = '#e8eef6';
    c.fillText(`第 ${G.stage} 关 · ${STAGE_NAMES[(G.stage - 1) % STAGE_NAMES.length]}`, 312, 348);

    c.font = '500 15px "Segoe UI", "Microsoft YaHei", sans-serif';
    c.fillStyle = '#8b99ad';
    c.fillText('敌方装甲部队正在逼近 · 守住基地雄鹰', 312, 424);

    const blink = 0.5 + 0.5 * Math.sin(G.time * 9);
    c.fillStyle = `rgba(255, 204, 77, ${0.35 + 0.65 * blink})`;
    c.font = '700 14px "Segoe UI", "Microsoft YaHei", sans-serif';
    c.fillText('准 备 战 斗', 312, 470);
    c.restore();
  }

  function drawClear(c) {
    const p = clamp(1 - G.stateTimer / CLEAR_TIME, 0, 1);
    const alpha = clamp(p * 4, 0, 1);
    c.save();
    c.fillStyle = `rgba(5, 8, 13, ${0.82 * alpha})`;
    c.fillRect(0, 0, FIELD, FIELD);
    const pop = 1 + 0.08 * Math.max(0, 1 - p * 5);
    c.translate(312, 300);
    c.scale(pop, pop);
    c.globalAlpha = alpha;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '800 62px "Bahnschrift", "Segoe UI", "Microsoft YaHei", sans-serif';
    const g = c.createLinearGradient(0, -36, 0, 32);
    g.addColorStop(0, '#e6fbff');
    g.addColorStop(0.5, '#7fe0ff');
    g.addColorStop(1, '#37a3f0');
    c.shadowColor = 'rgba(80, 190, 255, 0.5)';
    c.shadowBlur = 24;
    c.fillStyle = g;
    c.fillText('STAGE CLEAR', 0, -8);
    c.shadowBlur = 0;
    c.font = '700 22px "Segoe UI", "Microsoft YaHei", sans-serif';
    c.fillStyle = '#e8eef6';
    c.fillText(`第 ${G.stage} 关完成`, 0, 52);
    c.restore();
  }

  function render() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, FIELD, FIELD);

    ctx.save();
    if (G.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    }

    if (terrainDirty) rebuildTerrainCache();
    ctx.drawImage(terrainCanvas, 0, 0);

    drawWater(ctx);
    drawBase(ctx);

    for (const e of G.enemies) drawEnemy(ctx, e);
    if (G.player) drawPlayer(ctx, G.player);

    drawTrees(ctx);
    drawPowerups(ctx);
    drawBullets(ctx);
    drawEffects(ctx);

    // 冻结时的冷色调边框提示
    if (G.freezeTimer > 0 && G.state === 'playing') {
      ctx.save();
      ctx.strokeStyle = `rgba(130, 190, 255, ${0.35 + 0.2 * Math.sin(G.time * 6)})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, FIELD - 4, FIELD - 4);
      ctx.restore();
    }

    ctx.restore();

    if (G.state === 'intro') drawIntro(ctx);
    else if (G.state === 'clear') drawClear(ctx);
  }

  /* ======================================================================
   * 19. 主循环与启动
   * ==================================================================== */
  let lastTs = 0;
  function frame(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  function init() {
    document.body.classList.toggle('muted', Sound.isMuted());
    makePatterns();
    terrainCanvas = document.createElement('canvas');
    terrainCanvas.width = FIELD;
    terrainCanvas.height = FIELD;
    terrainCtx = terrainCanvas.getContext('2d');

    loadStageTerrain(1);
    buildQueue();
    showOverlay('start');
    updateHUD();
    requestAnimationFrame(frame);
  }

  /* ---------- 调试钩子：仅在 URL 带 #debug 时暴露，供自动化测试使用 ---------- */
  if (location.hash === '#debug') {
    window.__TANK__ = {
      G, terrain,
      startStage, startGame, gotoMenu, spawnPowerup, applyPowerup, destroyEnemy,
      killPlayer, destroyBase, stageClear, updateHUD, paintBaseWalls,
      spawnEnemy(type, tx, ty, bonus = false) {
        const e = createEnemy({ type, bonus }, tx, ty);
        e.spawn = 0; e.spawnMax = 1.1;
        G.enemies.push(e);
        updateHUD();
        return e;
      },
      dropPowerup(type, tx, ty) {
        G.powerups.push({ type, x: tx * TILE + 4, y: ty * TILE + 4, timer: 22, phase: 0 });
      },
      clearAllEnemies() {
        G.spawnQueue.length = 0;
        G.enemies.length = 0;
        updateHUD();
      },
      setTile(tx, ty, val) { setTileUnits(tx, ty, val); terrainDirty = true; },
      tileAt(tx, ty) { return terrain[(ty * 2) * UNITS + tx * 2]; },
    };
  }

  init();
})();
