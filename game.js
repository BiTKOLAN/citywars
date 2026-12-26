import * as THREE from 'three';

/* ======================= Telegram ======================= */
const TG = window.Telegram && window.Telegram.WebApp;
try { if (TG) { TG.ready(); TG.expand(); if (TG.disableVerticalSwipes) TG.disableVerticalSwipes(); } } catch (e) {}
try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) {}

/* ======================= утилиты ======================= */
const $ = (id) => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const hsl = (h, s, l) => new THREE.Color().setHSL((((h % 360) + 360) % 360) / 360, s, l);
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const setText = (el, s) => { if (el._s !== s) { el.textContent = s; el._s = s; } };
const setHTML = (el, s) => { if (el._s !== s) { el.innerHTML = s; el._s = s; } };

const HALF_X = 40, HALF_Z = 125, TOWER_Z = 112, TOWER_HP = 2500, TOWER_RANGE = 22, TOWER_R = 3;
const CROSS = [-60, 0, 60], HEAD_MULT = 2.5, MAX_LVL = 5;
const GRENADE_MAX = 5, GRENADE_PRICE = 60, GRENADE_DMG = 80, GRENADE_RADIUS = 5;
const INCOME_RATES = [0, 1, 3, 6, 10, 15];
const KILLER_CHANCE = 0.15, KILLER_AGGRO = 24;
const ENEMY = { blue: 'red', red: 'blue' };
const DIFFS = [   // уровни сложности: hp/dmg врагов, прочность красной башни, скорость спавна, лимит врагов, урон по игроку, убийцы, полиция, награды
  { name: 'Лёгкий',        desc: 'слабые враги',            hp: .8,  dmg: .7,  tower: .6,  spawn: 1.3, cap: 10, taken: .7,  killer: .08, police: .7, reward: .8 },
  { name: 'Средний',       desc: 'обычная игра',            hp: 1,   dmg: 1,   tower: 1,   spawn: 1,   cap: 14, taken: 1,   killer: .15, police: 1,  reward: 1 },
  { name: 'Сложный',       desc: 'враги сильнее и чаще',    hp: 1.3, dmg: 1.3, tower: 1.4, spawn: .8,  cap: 18, taken: 1.25, killer: .2, police: 1.2, reward: 1.3 },
  { name: 'Очень сложный', desc: 'толпы и злая полиция',    hp: 1.7, dmg: 1.7, tower: 1.9, spawn: .65, cap: 22, taken: 1.5, killer: .28, police: 1.5, reward: 1.7 },
  { name: 'Кошмар',        desc: 'выживает сильнейший',     hp: 2.2, dmg: 2.2, tower: 2.5, spawn: .5,  cap: 28, taken: 1.9, killer: .4, police: 1.8, reward: 2.2 },
];
let D = DIFFS[0];
const DUPS = {   // алмазная прокачка (постоянная): цены по уровням в алмазах
  hp:    { name: 'Живучесть',        desc: '+20 макс. HP',            costs: [3, 5, 8, 12, 20] },
  dmg:   { name: 'Мощь',             desc: '+10% урона',              costs: [3, 5, 8, 12, 20] },
  spd:   { name: 'Ловкость',         desc: '+0.4 скорость',           costs: [2, 4, 6, 9, 14] },
  cash:  { name: 'Жадность',         desc: '+10% сантов за награды',  costs: [4, 6, 10, 15, 25] },
  start: { name: 'Стартовый капитал', desc: '+100 сантов в начале игры', costs: [2, 3, 5, 8, 12] },
};
const DIA_FIRST = [3, 5, 8, 12, 20], EXCHANGE = 1500;

/* ======================= данные ======================= */
const UNIT_TYPES = {
  tank:   { name: 'Танк',      cost: 60, hp: 520, speed: 3.2, dmg: 30, range: 2.2, cd: 1.4, scale: 1.7, reward: 25, weapon: 'sword' },
  rogue:  { name: 'Разбойник', cost: 30, hp: 100, speed: 7.5, dmg: 15, range: 1.8, cd: 0.6, scale: 0.9, reward: 10, weapon: 'sword' },
  archer: { name: 'Стрелок',   cost: 40, hp: 80,  speed: 4.2, dmg: 12, range: 10,  cd: 0.9, scale: 1.0, reward: 15, weapon: 'bow' },
};
const WEAPONS = {
  pistol:  { name: 'Пистолет', dmg: 22, cd: 0.35, mag: 12, pellets: 1, spread: 0.004, auto: false, range: 120, cost: 0 },
  smg:     { name: 'Пистолет-пулемёт', dmg: 11, cd: 0.08, mag: 30, pellets: 1, spread: 0.025, auto: true, range: 100, cost: 300 },
  shotgun: { name: 'Дробовик', dmg: 11, cd: 0.9, mag: 6, pellets: 8, spread: 0.07, auto: false, range: 45, cost: 500 },
  rifle:   { name: 'Штурмовая винтовка', dmg: 19, cd: 0.12, mag: 30, pellets: 1, spread: 0.012, auto: true, range: 150, cost: 800 },
  sniper:  { name: 'Снайперка', dmg: 130, cd: 1.4, mag: 5, pellets: 1, spread: 0, auto: false, range: 300, cost: 1200 },
  rpg:     { name: 'Гранатомёт', dmg: 140, cd: 2.5, mag: 1, pellets: 1, spread: 0, auto: false, range: 200, cost: 1500, radius: 7 },
};
const SLOTS = ['fists', 'pistol', 'smg', 'shotgun', 'rifle', 'sniper', 'rpg', 'grenade'];
const UPGRADES = {
  hp:    { name: 'Здоровье',       base: 150, desc: '+25 макс. HP' },
  dmg:   { name: 'Урон оружия',    base: 200, desc: '+15% урона' },
  speed: { name: 'Скорость бега',  base: 120, desc: '+0.6 скорость' },
  armor: { name: 'Броня',          base: 180, desc: '-8% урона по вам' },
  tower: { name: 'Крепость башни', base: 250, desc: '+500 HP, +20% урон башни' },
  army:  { name: 'Армия',          base: 250, desc: '+15% сила юнитов, чаще спавн' },
};
const SKINS = [
  { name: 'Бродяга',   price: 0,    kw: { skin: hsl(25, .45, .75), shirt: hsl(10, .75, .5), pants: hsl(215, .6, .3), hair: hsl(25, .7, .2), shoes: hsl(0, 0, .12), hat: null, glasses: false } },
  { name: 'Гангстер',  price: 200,  kw: { skin: hsl(22, .5, .6), shirt: hsl(0, 0, .1), pants: hsl(0, 0, .08), hair: hsl(0, 0, .04), shoes: hsl(0, 0, .04), hat: null, glasses: true } },
  { name: 'Байкер',    price: 300,  kw: { skin: hsl(20, .5, .7), shirt: hsl(0, 0, .15), pants: hsl(220, .5, .22), hair: hsl(30, .7, .3), shoes: hsl(0, 0, .08), hat: hsl(0, .9, .45), glasses: true } },
  { name: 'Бизнесмен', price: 400,  kw: { skin: hsl(25, .35, .8), shirt: hsl(215, .6, .25), pants: hsl(215, .6, .2), hair: hsl(40, .3, .4), shoes: hsl(0, 0, .06), hat: null, glasses: false } },
  { name: 'Хиппи',     price: 250,  kw: { skin: hsl(25, .4, .75), shirt: hsl(300, .6, .7), pants: hsl(60, .7, .6), hair: hsl(35, .8, .4), shoes: hsl(30, .6, .35), hat: hsl(120, .7, .5), glasses: true } },
  { name: 'Космонавт', price: 700,  kw: { skin: hsl(25, .3, .8), shirt: hsl(0, 0, .95), pants: hsl(0, 0, .9), hair: null, shoes: hsl(0, 0, .5), hat: hsl(0, 0, 1), glasses: false } },
  { name: 'Золотой король', price: 1500, kw: { skin: hsl(25, .4, .78), shirt: hsl(48, .9, .55), pants: hsl(48, .9, .45), hair: hsl(0, 0, .04), shoes: hsl(48, .9, .35), hat: hsl(48, .9, .55), glasses: true } },
];
SKINS.push(
  { name: 'Ниндзя', price: 800, kw: { skin: hsl(25, .4, .7), shirt: hsl(0, 0, .08), pants: hsl(0, 0, .08), hair: null, shoes: hsl(0, 0, .05), hat: hsl(0, 0, .1), glasses: true } },
  { name: 'Пират', price: 600, kw: { skin: hsl(22, .5, .65), shirt: hsl(0, .8, .35), pants: hsl(25, .6, .2), hair: hsl(30, .8, .3), shoes: hsl(25, .5, .2), hat: hsl(0, 0, .12), glasses: false } },
  { name: 'Робот', price: 1200, kw: { skin: hsl(210, .1, .7), shirt: hsl(210, .15, .55), pants: hsl(210, .1, .4), hair: null, shoes: hsl(210, .2, .25), hat: hsl(190, 1, .5), glasses: true } });
const DEFAULT_PAL = { m: hsl(0, 0, .12), d: hsl(0, 0, .3), a: hsl(25, .6, .3), x: hsl(100, .4, .3), f: hsl(25, .4, .75), g: hsl(100, .5, .3), b: hsl(0, 0, .85) };
const WSKINS = [
  { name: 'Стандарт', price: 0, pal: {} },
  { name: 'Золото',   price: 400, pal: { m: hsl(48, .9, .55), d: hsl(40, .9, .4), a: hsl(48, .7, .4), x: hsl(48, .9, .5) } },
  { name: 'Камуфляж', price: 250, pal: { m: hsl(100, .4, .3), d: hsl(30, .5, .2), a: hsl(80, .5, .3), x: hsl(110, .5, .25) } },
  { name: 'Неон',     price: 300, pal: { m: hsl(180, 1, .5), d: hsl(300, .8, .45), a: hsl(160, 1, .5), x: hsl(190, 1, .45) } },
  { name: 'Красный',  price: 200, pal: { m: hsl(0, .9, .4), d: hsl(0, 0, .1), a: hsl(0, .8, .25), x: hsl(0, .8, .3) } },
  { name: 'Лёд',      price: 350, pal: { m: hsl(200, .6, .8), d: hsl(210, .6, .45), a: hsl(190, .4, .75), x: hsl(200, .5, .6) } },
];
WSKINS.push(
  { name: 'Лава', price: 450, pal: { m: hsl(15, 1, .45), d: hsl(0, 0, .1), a: hsl(30, 1, .5), x: hsl(20, 1, .4) } },
  { name: 'Галактика', price: 550, pal: { m: hsl(270, .7, .35), d: hsl(300, .8, .5), a: hsl(200, .9, .5), x: hsl(250, .7, .45) } });
const GUN_PARTS = {
  pistol:  [['m', [.06, .09, .26], [0, 0, .13]], ['m', [.055, .15, .07], [0, -.1, .04]]],
  smg:     [['m', [.07, .1, .4], [0, 0, .2]], ['m', [.05, .18, .06], [0, -.13, .1]], ['d', [.05, .15, .05], [0, -.12, .26]]],
  shotgun: [['m', [.07, .08, .75], [0, 0, .38]], ['a', [.08, .1, .3], [0, -.02, .1]], ['d', [.09, .07, .22], [0, -.06, .5]]],
  rifle:   [['m', [.07, .1, .65], [0, 0, .33]], ['a', [.06, .12, .25], [0, -.02, -.05]], ['d', [.05, .17, .07], [0, -.12, .3]], ['m', [.04, .05, .2], [0, .08, .35]]],
  sniper:  [['m', [.05, .06, 1.0], [0, 0, .5]], ['d', [.06, .08, .28], [0, .08, .35]], ['a', [.07, .13, .3], [0, -.02, -.05]]],
  rpg:     [['x', [.14, .14, .95], [0, 0, .45]], ['m', [.2, .2, .14], [0, 0, .98]], ['m', [.05, .14, .06], [0, -.13, .2]]],
  sword:   [['d', [.05, .05, .7], [0, 0, .42]], ['m', [.14, .04, .05], [0, 0, .08]]],
  knife:   [['b', [.03, .04, .4], [0, 0, .25]], ['m', [.05, .05, .12], [0, 0, .04]]],
  bow:     [['a', [.04, .8, .05], [0, 0, .15]], ['b', [.01, .8, .01], [0, 0, .08]]],
  fists:   [['f', [.16, .16, .2], [0, 0, .1]]],
  grenade: [['g', [.14, .14, .14], [0, 0, .1]], ['d', [.04, .05, .04], [0, .08, .1]]],
};
const CAR_TYPES = {
  sedan: { name: 'Седан',       vmax: 22, acc: 16, turn: 1.5, hp: 300, mass: 1.0, body: [2.0, .7, 4.2], cab: [1.7, .6, 2.0, -.3], by: .75, wheel: [.35, .7], cam: [4.5, 10] },
  sport: { name: 'Спорткар',    vmax: 34, acc: 24, turn: 1.75, hp: 180, mass: .8, body: [2.0, .5, 4.4], cab: [1.6, .45, 1.8, -.2], by: .55, wheel: [.38, .6], cam: [4, 10], spoiler: true },
  suv:   { name: 'Внедорожник', vmax: 20, acc: 14, turn: 1.4, hp: 450, mass: 1.3, body: [2.2, .9, 4.4], cab: [1.9, .7, 2.4, -.2], by: 1.0, wheel: [.5, .95], cam: [5, 11] },
  truck: { name: 'Грузовик',    vmax: 15, acc: 9,  turn: 1.05, hp: 700, mass: 2.0, body: [2.4, .9, 6.0], cab: [2.2, 1.0, 1.6, 2.0], by: 1.0, wheel: [.5, 1.0], cam: [6, 14], cargo: true },
  van:   { name: 'Фургон',      vmax: 18, acc: 12, turn: 1.2, hp: 420, mass: 1.4, body: [2.1, 1.5, 4.6], cab: [1.9, .7, 1.2, 1.6], by: 1.25, wheel: [.4, .8], cam: [5.5, 12] },
  taxi:  { name: 'Такси',       vmax: 24, acc: 17, turn: 1.55, hp: 280, mass: 1.0, body: [2.0, .7, 4.2], cab: [1.7, .6, 2.0, -.3], by: .75, wheel: [.35, .7], cam: [4.5, 10], taxi: true },
};
CAR_TYPES.bike = { name: 'Мотоцикл', vmax: 40, acc: 30, turn: 2.2, hp: 110, mass: .4, body: [.7, .5, 2.1], cab: [.1, .1, .1, 0], by: .7, wheel: [.25, .9], cam: [3.6, 8], bike: true };
const TRAFFIC_KINDS = ['sedan', 'sedan', 'taxi', 'truck', 'van', 'suv', 'sport'];
const KILLER_WEAPONS = [null, 'knife', 'knife', 'pistol', 'pistol', 'smg'];
const KILLER_STATS = {
  none:   { dmg: 5, cd: .9, range: 1.6, speed: 5.5 }, knife: { dmg: 12, cd: .8, range: 1.8, speed: 5.5 },
  pistol: { dmg: 6, cd: 1.3, range: 14, speed: 4.5 }, smg:   { dmg: 3, cd: .25, range: 13, speed: 4.5 },
};

/* ======================= состояние и сохранение ======================= */
const S = {
  santy: 50, hp: 100, maxHp: 100, wanted: 0,
  up: { hp: 0, dmg: 0, speed: 0, armor: 0, tower: 0, army: 0 },
  owned: ['fists', 'pistol'], ammo: { pistol: { mag: 12, reserve: 60 } },
  skin: 0, skins: [0], wskin: 0, wskins: [0], income: 0, grenades: GRENADE_MAX, unlocked: 1, diamonds: 5, dup: { hp: 0, dmg: 0, spd: 0, cash: 0, start: 0 }, cleared: [false, false, false, false, false],
  stats: { kills: 0, heads: 0, drives: 0, wins: 0, bosses: 0, drops: 0, earned: 0 }, ach: {}, set: { sfx: 1, music: 1, vib: 1, quality: 2, sens: 1 },
  daily: { last: '', streak: 0 }, turrets: [0, 0, 0, 0, 0, 0], records: {}, tutDone: false, refClaimed: false,
};
const R = { t: 0, hour: 9, slot: 1, prevSlot: 1, third: false, level: 0, levelChosen: false, menu: false, paused: true, dead: false, over: false, actor: 0,
  gunCd: 0, nadeCd: 0, reloadT: 0, reloadName: null, lastShot: -99, msgT: 0, saveT: 30, policeT: 2, alertT: -99, flash: 0, driving: null };
const SAVE_KEY = 'citywars3d_save_v1';
function saveGame() {
  try {
    const raw = JSON.stringify({ santy: S.santy, up: S.up, owned: S.owned, ammo: S.ammo, skin: S.skin, skins: S.skins,
      wskin: S.wskin, wskins: S.wskins, income: S.income, grenades: S.grenades, unlocked: S.unlocked, diamonds: S.diamonds, dup: S.dup, cleared: S.cleared, stats: S.stats, ach: S.ach, set: S.set, daily: S.daily, turrets: S.turrets, records: S.records, tutDone: S.tutDone, refClaimed: S.refClaimed });
    localStorage.setItem(SAVE_KEY, raw);
    if (TG && TG.CloudStorage && TG.CloudStorage.setItem) TG.CloudStorage.setItem(SAVE_KEY, raw.length < 4000 ? raw : '');
    return true;
  } catch (e) { return false; }
}
function loadGame() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!d) return;
    const n = (v, a, b, def) => (typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : def);
    S.santy = n(d.santy, 0, 1e9, S.santy);
    for (const k in S.up) S.up[k] = Math.round(n(d.up && d.up[k], 0, MAX_LVL, 0));
    S.owned = Array.from(new Set(['fists', 'pistol', ...(d.owned || []).filter((w) => WEAPONS[w])]));
    for (const w of S.owned) if (WEAPONS[w]) {
      const a = (d.ammo && d.ammo[w]) || {};
      S.ammo[w] = { mag: Math.round(n(a.mag, 0, WEAPONS[w].mag, WEAPONS[w].mag)), reserve: Math.round(n(a.reserve, 0, 9999, 0)) };
    }
    S.skins = Array.from(new Set([0, ...(d.skins || []).filter((i) => SKINS[i])]));
    S.skin = S.skins.includes(d.skin) ? d.skin : 0;
    S.wskins = Array.from(new Set([0, ...(d.wskins || []).filter((i) => WSKINS[i])]));
    S.wskin = S.wskins.includes(d.wskin) ? d.wskin : 0;
    S.income = Math.round(n(d.income, 0, MAX_LVL, 0));
    S.grenades = Math.round(n(d.grenades, 0, GRENADE_MAX, GRENADE_MAX));
    S.unlocked = Math.round(n(d.unlocked, 1, DIFFS.length, 1));
    S.diamonds = Math.round(n(d.diamonds, 0, 1e6, S.diamonds));
    for (const k in S.dup) S.dup[k] = Math.round(n(d.dup && d.dup[k], 0, MAX_LVL, 0));
    S.cleared = DIFFS.map((x, i) => !!(d.cleared && d.cleared[i]));
    for (const k in S.stats) S.stats[k] = n(d.stats && d.stats[k], 0, 1e9, 0);
    if (d.ach && typeof d.ach === 'object') S.ach = Object.assign({}, d.ach);
    const st = d.set || {};
    S.set = { sfx: n(st.sfx, 0, 1, 1), music: n(st.music, 0, 1, 1), vib: n(st.vib, 0, 1, 1), quality: Math.round(n(st.quality, 0, 2, 2)), sens: n(st.sens, .5, 2, 1) };
    if (d.daily && typeof d.daily.last === 'string') S.daily = { last: d.daily.last, streak: Math.round(n(d.daily.streak, 0, 1e4, 0)) };
    S.turrets = [0, 1, 2, 3, 4, 5].map((i) => Math.round(n(d.turrets && d.turrets[i], 0, 3, 0)));
    if (d.records && typeof d.records === 'object') S.records = Object.assign({}, d.records);
    S.tutDone = !!d.tutDone; S.refClaimed = !!d.refClaimed;
  } catch (e) { /* битый файл - начинаем с нуля */ }
}
loadGame();

const NET = { role: 'solo', seq: 0, peer: null, code: '', myId: 0, conns: {}, hostConn: null, pl: {}, av: {}, names: {}, lobbyPlayers: [], lobbyRole: null, lobbyMsg: '',
  level: 0, snapT: 0, stT: 0, hitBuf: {}, dead: new Set(), beams: [], ms: [], started: false, boomSkip: undefined, pendingCode: '', joinTimer: null, diaNote: '' };

/* ======================= three: сцена ======================= */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 700);
camera.rotation.order = 'YXZ';
scene.add(camera);
const sunLight = new THREE.DirectionalLight(0xffffff, 1);
scene.add(sunLight); scene.add(sunLight.target);
const ambLight = new THREE.AmbientLight(0xffffff, 0.55);
scene.add(ambLight);
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  $('rotate').style.display = h > w ? 'flex' : 'none';
}
window.addEventListener('resize', resize); resize();

const BOX = new THREE.BoxGeometry(1, 1, 1), SPH = new THREE.SphereGeometry(0.5, 10, 8);
const matCache = new Map();
function mat(c) {
  const k = c.getHexString();
  let m = matCache.get(k);
  if (!m) { m = new THREE.MeshLambertMaterial({ color: c }); matCache.set(k, m); }
  return m;
}
const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });
function box(parent, w, h, d, col, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(BOX, mat(col)); m.scale.set(w, h, d); m.position.set(x, y, z); parent.add(m); return m;
}
function sph(parent, s, col, x, y, z) {
  const m = new THREE.Mesh(SPH, mat(col)); m.scale.set(s, s, s); m.position.set(x, y, z); parent.add(m); return m;
}

/* ======================= модели: оружие, человечек, машина ======================= */
function buildGun(parent, name, k, pal) {
  const p = Object.assign({}, DEFAULT_PAL, pal || {});
  const root = new THREE.Group(); root.scale.set(k, k, k);
  for (const [tag, sc, pos] of GUN_PARTS[name] || []) box(root, sc[0], sc[1], sc[2], p[tag], pos[0], pos[1], pos[2]);
  parent.add(root); return root;
}
function makeHumanoid(o) {
  const s = o.s || 1, g = new THREE.Group();
  const skin = o.skin || hsl(25, .4, .75), shirt = o.shirt || hsl(0, .7, .5), pants = o.pants || hsl(215, .6, .3), shoes = o.shoes || hsl(0, 0, .12);
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(-.13 * s, .85 * s, 0); legR.position.set(.13 * s, .85 * s, 0);
  for (const leg of [legL, legR]) {
    box(leg, .23 * s, .78 * s, .25 * s, pants, 0, -.39 * s, 0); box(leg, .25 * s, .12 * s, .38 * s, shoes, 0, -.8 * s, .05 * s); g.add(leg);
  }
  box(g, .56 * s, .62 * s, .3 * s, shirt, 0, 1.18 * s, 0); box(g, .57 * s, .08 * s, .31 * s, hsl(0, 0, .1), 0, .88 * s, 0);
  const armL = new THREE.Group(), armR = new THREE.Group();
  armL.position.set(-.38 * s, 1.46 * s, 0); armR.position.set(.38 * s, 1.46 * s, 0);
  for (const a of [armL, armR]) { box(a, .18 * s, .5 * s, .2 * s, shirt, 0, -.25 * s, 0); box(a, .15 * s, .14 * s, .16 * s, skin, 0, -.57 * s, 0); g.add(a); }
  box(g, .12 * s, .1 * s, .12 * s, skin, 0, 1.55 * s, 0); sph(g, .38 * s, skin, 0, 1.78 * s, 0);
  if (o.hair) { box(g, .34 * s, .13 * s, .37 * s, o.hair, 0, 1.93 * s, 0); box(g, .34 * s, .3 * s, .1 * s, o.hair, 0, 1.82 * s, -.17 * s); }
  if (o.glasses) box(g, .3 * s, .06 * s, .05 * s, hsl(0, 0, .02), 0, 1.8 * s, .17 * s);
  if (o.hat) { box(g, .4 * s, .14 * s, .42 * s, o.hat, 0, 1.97 * s, 0); box(g, .4 * s, .03 * s, .2 * s, o.hat, 0, 1.92 * s, .27 * s); }
  const mount = new THREE.Group(); mount.position.set(0, -.6 * s, .05 * s); mount.rotation.x = Math.PI / 2; armR.add(mount);
  const h = { g, legL, legR, armL, armR, mount, phase: 0, aim: false, s };
  h.animate = (spd, dt) => {
    if (spd > 0.3) {
      h.phase += spd * dt * 2.2; const k = clamp(spd / 4, .35, 1.5), a = Math.sin(h.phase) * 0.65 * k;
      legL.rotation.x = a; legR.rotation.x = -a; armL.rotation.x = -a; armR.rotation.x = h.aim ? -1.48 : a;
    } else {
      legL.rotation.x *= .8; legR.rotation.x *= .8; armL.rotation.x *= .8; armR.rotation.x = h.aim ? -1.48 : armR.rotation.x * .8;
    }
  };
  return h;
}
function civOutfit() {
  return { skin: hsl(pick([18, 22, 26, 30]), rnd(.25, .6), rnd(.45, .85)), shirt: hsl(rint(0, 359), rnd(.3, .9), rnd(.35, .65)),
    pants: hsl(pick([215, 30, 0, 100]), rnd(.1, .7), rnd(.15, .45)), hair: pick([null, hsl(25, .7, .2), hsl(0, 0, .08), hsl(45, .6, .6), hsl(10, .8, .3)]),
    shoes: hsl(0, 0, rnd(.05, .4)), hat: pick([null, null, null, hsl(rint(0, 359), .7, .5)]), glasses: Math.random() < .3 };
}
function buildCar(kind, col) {
  const cfg = CAR_TYPES[kind], g = new THREE.Group();
  if (cfg.bike) return buildBike(cfg, g, col);
  const [bw, bh, bl] = cfg.body, [cw, ch, cl, cz] = cfg.cab, by = cfg.by;
  const body = box(g, bw, bh, bl, col, 0, by, 0);
  const cabY = by + bh / 2 + ch / 2 - .05;
  box(g, cw, ch, cl, hsl(200, .3, .8), 0, cabY, cz);
  const [ww, wh] = cfg.wheel;
  for (const sx of [-1, 1]) {
    for (const sz of [-(bl / 2 - .8), bl / 2 - .8]) box(g, ww, wh, wh, hsl(0, 0, .08), sx * (bw / 2 + .1), wh / 2, sz);
    box(g, .4, .25, .1, hsl(55, 1, .6), sx * bw * .3, by + .1, bl / 2 + .02); box(g, .4, .2, .1, hsl(0, 1, .45), sx * bw * .3, by + .1, -bl / 2 - .02);
  }
  if (cfg.spoiler) { box(g, bw * .9, .08, .35, hsl(0, 0, .1), 0, by + bh / 2 + .35, -bl / 2 + .2); }
  if (cfg.cargo) { const L = bl - cl - .6; box(g, bw - .1, 1.9, L, hsl(0, 0, .85), 0, by + bh / 2 + .95, -bl / 2 + L / 2 + .1); }
  if (cfg.taxi) box(g, .6, .2, .3, hsl(50, .2, .95), 0, cabY + ch / 2 + .1, cz);
  return { g, body, cfg };
}
function makeBar(w) {
  const g = new THREE.Group();
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(w, .16), new THREE.MeshBasicMaterial({ color: 0x111111 }));
  const fgm = new THREE.MeshBasicMaterial({ color: 0x33ff33 });
  const fg = new THREE.Mesh(new THREE.PlaneGeometry(w, .12), fgm); fg.position.z = .01;
  g.add(bg); g.add(fg); g.userData = { fg, w, fgm }; return g;
}
function setBar(m) {
  const r = clamp(m.hp / m.maxHp, 0, 1), u = m.bar.userData;
  u.fg.scale.x = Math.max(r, .001); u.fg.position.x = -u.w * (1 - r) / 2; u.fgm.color.setHex(r > .35 ? 0x33ff33 : 0xff3333);
}

/* ======================= мир ======================= */
const solids = [], occluders = [];
function addSolid(x0, x1, z0, z1, mesh) { solids.push({ x0, x1, z0, z1 }); if (mesh) occluders.push(mesh); }
function nearCross(z, m) { return CROSS.some((c) => Math.abs(z - c) < m); }
function inSolid(x, z) { for (const s of solids) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) return true; return false; }
function pushOut(p, r) {
  let hit = false;
  for (const s of solids) {
    if (p.x > s.x0 - r && p.x < s.x1 + r && p.z > s.z0 - r && p.z < s.z1 + r) {
      const l = p.x - (s.x0 - r), rr = (s.x1 + r) - p.x, t = p.z - (s.z0 - r), b = (s.z1 + r) - p.z, m = Math.min(l, rr, t, b);
      if (m === l) p.x = s.x0 - r; else if (m === rr) p.x = s.x1 + r; else if (m === t) p.z = s.z0 - r; else p.z = s.z1 + r;
      hit = true;
    }
  }
  return hit;
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(520, 440), mat(hsl(105, .5, .3)));
ground.rotation.x = -Math.PI / 2; scene.add(ground); occluders.push(ground);
const LEN = 2 * HALF_Z + 40;
box(scene, 10, .05, LEN, hsl(0, 0, .17), 0, .025, 0);
for (const cz of CROSS) box(scene, 2 * HALF_X + 10, .05, 10, hsl(0, 0, .17), 0, .026, cz);
for (const sx of [-1, 1]) box(scene, 3, .08, LEN, hsl(0, 0, .6), sx * 6.5, .04, 0);
for (let z = -HALF_Z; z <= HALF_Z; z += 6) if (!nearCross(z, 6)) box(scene, .3, .02, 2.5, hsl(0, 0, 1), 0, .06, z);
for (const cz of CROSS) for (const off of [-7, 7]) for (let k = -4; k <= 4; k++) box(scene, .6, .02, 2.2, hsl(0, 0, .95), k * 1.1, .06, cz + off);
for (const sx of [-1, 1]) for (let z = -HALF_Z + 10; z < HALF_Z; z += 20) {
  if (nearCross(z, 8)) continue;
  box(scene, .15, 5, .15, hsl(0, 0, .25), sx * 5.2, 2.5, z); box(scene, 1.2, .12, .12, hsl(0, 0, .25), sx * 4.6, 5, z); box(scene, .4, .2, .4, hsl(50, .9, .7), sx * 4.1, 4.85, z);
}
for (let i = 0; i < 14; i++) for (const sx of [-1, 1]) {
  const hl = sph(scene, 1, hsl(110 + rint(-15, 15), .5, rnd(.2, .32)), sx * rnd(75, 110), 0, -150 + i * 22 + rnd(-6, 6)); hl.scale.set(rnd(40, 70), rnd(25, 50), rnd(40, 70));
}
for (const zb of [-TOWER_Z, TOWER_Z]) { box(scene, 26, .1, 26, hsl(zb < 0 ? 210 : 0, .35, .4), 0, .07, zb); }
function windowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#ffe9a0';
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) x.fillRect(6 + i * 30, 8 + j * 30, 20, 18);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const WIN_TEX = windowTexture();
function makeBuilding(cx, cz, w, d, h) {
  const t = WIN_TEX.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(w / 3)), Math.max(1, Math.round(h / 3)));
  const m = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: hsl(pick([0, 20, 35, 200, 30, 150]), .25, rnd(.55, .8)), map: t }));
  m.scale.set(w, h, d); m.position.set(cx, h / 2, cz); scene.add(m);
  box(scene, w + .6, .5, d + .6, hsl(20, .3, .3), cx, h + .25, cz);
  addSolid(cx - w / 2 - .4, cx + w / 2 + .4, cz - d / 2 - .4, cz + d / 2 + .4, m);
}
for (const side of [-1, 1]) {
  for (let z = -98; z <= 98;) {
    if (nearCross(z, 11)) { z += 8; continue; }
    const d = rint(6, 9); makeBuilding(side * rint(15, 17), z, rint(7, 9), d, rint(7, 15)); z += d + rint(5, 10);
  }
  for (let z = -100; z <= 100;) {
    if (nearCross(z, 12)) { z += 8; continue; }
    const d = rint(9, 12); makeBuilding(side * 35, z, 10, d, rint(18, 42)); z += d + rint(5, 9);
  }
}
for (let i = 0; i < 70; i++) {
  const z = rnd(-100, 100); if (nearCross(z, 9)) continue;
  const x = pick([-1, 1]) * rnd(24, 28), h = rnd(2.5, 4), gc = hsl(rint(100, 130), .7, rnd(.25, .38));
  box(scene, .7, h, .7, hsl(28, .65, .25), x, h / 2, z); sph(scene, 3.2, gc, x, h + 1.3, z); sph(scene, 2.2, gc, x + .5, h + .4, z - .3);
  addSolid(x - .6, x + .6, z - .6, z + .6, null);
}
const clouds = new THREE.Group(); scene.add(clouds);
for (let i = 0; i < 24; i++) box(clouds, rnd(20, 45), rnd(4, 7), rnd(12, 24), hsl(0, 0, 1), rnd(-220, 220), rnd(80, 115), rnd(-200, 200));
const stars = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false }));
{ const arr = []; for (let i = 0; i < 300; i++) { const a = rnd(0, Math.PI * 2), e = rnd(.1, 1.4); arr.push(Math.cos(a) * Math.cos(e) * 500, Math.sin(e) * 500, Math.sin(a) * Math.cos(e) * 500); }
  stars.geometry.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); stars.visible = false; scene.add(stars); }
const sunMesh = sph(scene, 55, hsl(48, .9, .7), 0, 0, 0), moonMesh = sph(scene, 40, hsl(220, .1, .85), 0, 0, 0);
sunMesh.material = new THREE.MeshBasicMaterial({ color: hsl(48, .9, .7) }); moonMesh.material = new THREE.MeshBasicMaterial({ color: hsl(220, .1, .85) });

/* ======================= мобы, эффекты, таймеры ======================= */
const mobs = [], units = [], corpses = [], effects = [], grenadeList = [], playerCars = [], timers = [];
const towers = {};
const later = (fn, sec) => timers.push({ fn, t: R.t + sec });
const removeFrom = (a, x) => { const i = a.indexOf(x); if (i >= 0) a.splice(i, 1); };
const earn = (v) => {
  const a = v * D.reward;
  if (NET.role === 'host' && R.actor) netCredit(R.actor, a); else { S.santy += a * (1 + .1 * S.dup.cash); bump('earned', a); sfx('coin'); }
};
const msg = (t, sec = 2.5) => { setText($('msg'), t); R.msgT = sec; };
function addWanted(v) {
  const old = Math.floor(S.wanted); S.wanted = Math.min(5, S.wanted + v);
  if (Math.floor(S.wanted) > old) msg('РОЗЫСК: уровень ' + Math.floor(S.wanted) + '!');
}
const TRACER_MAT = new THREE.MeshBasicMaterial({ color: 0xffee55 }), TRACER_RED = new THREE.MeshBasicMaterial({ color: 0xff7733 });
function tracer(a, b, red, dur = 0.08, noNet) {
  const m = new THREE.Mesh(SPH, red ? TRACER_RED : TRACER_MAT); m.scale.set(.13, .13, .13); m.position.copy(a); scene.add(m);
  effects.push({ m, a: a.clone(), b: b.clone(), t: 0, dur, boom: false });
  if (!noNet && NET.role !== 'solo') {
    const pk = { t: 'fx', k: 't', a: [r1(a.x), r1(a.y), r1(a.z)], b: [r1(b.x), r1(b.y), r1(b.z)], r: red ? 1 : 0, d: dur };
    if (NET.role === 'host') netBroadcast(pk); else netSendHost(pk);
  }
}
function boom(p, r) {
  sfx('boom'); haptic('heavy');
  const m = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xffa030, transparent: true, opacity: .85 })); m.position.copy(p); scene.add(m);
  effects.push({ m, t: 0, dur: .3, boom: true, r });
}
function addHit(m, mesh, head) { mesh.userData.mob = m; mesh.userData.head = !!head; m.hit.push(mesh); }
function addHitboxes(m, s) {
  const b = new THREE.Mesh(BOX, HIDDEN); b.scale.set(.7 * s, 1.55 * s, .6 * s); b.position.y = .775 * s; m.g.add(b); addHit(m, b, false);
  const h = new THREE.Mesh(BOX, HIDDEN); h.scale.set(.42 * s, .42 * s, .42 * s); h.position.y = 1.76 * s; m.g.add(h); addHit(m, h, true);
}
function createMob(o) {
  const m = Object.assign({ alive: true, hit: [], tower: false }, o); m.id = ++NET.seq;
  m.maxHp = m.hp; m.bar = makeBar(o.barW || 1); setBar(m); scene.add(m.bar); scene.add(m.g);
  m.px = m.g.position.x; m.pz = m.g.position.z; mobs.push(m); return m;
}
function trackSpeed(m, dt) {
  const p = m.g.position, d = Math.hypot(p.x - m.px, p.z - m.pz); m.px = p.x; m.pz = p.z; return dt > 0 ? d / dt : 0;
}
function hurtMob(m, d, src) {
  if (!m.alive) return;
  if (NET.role === 'guest') { NET.hitBuf[m.id] = (NET.hitBuf[m.id] || 0) + d; return; }   // гость только сообщает хосту об уроне
  if (m.onHit) m.onHit(d, src);
  m.hp -= d; setBar(m);
  if (m.hp <= 0) killMob(m, src);
}
function killMob(m, src) {
  if (!m.alive) return;
  m.alive = false; removeFrom(mobs, m); removeFrom(units, m); scene.remove(m.bar);
  if (NET.role === 'host') netBroadcast({ t: 'dead', id: m.id });
  if (m.onDeath && !m.remote) m.onDeath(src);
  if (src === 'player' && !m.remote && !m.tower && m.team !== 'blue') bump('kills');
  if (m.tower) { scene.remove(m.g); return; }
  m.hit.length = 0;                       // труп не мешает пулям
  corpses.push({ m, t: 0 });
}
function removeMob(m) {
  if (!m.alive) return;
  m.alive = false; removeFrom(mobs, m); removeFrom(units, m); scene.remove(m.bar); scene.remove(m.g);
}
function walk(m, tx, tz, speed, dt) {
  const p = m.g.position; let dx = tx - p.x, dz = tz - p.z; const L = Math.hypot(dx, dz);
  if (L < 0.05) return false;
  let mx = dx / L, mz = dz / L;
  for (const u of units) {
    if (u === m || !u.alive) continue;
    const vx = p.x - u.g.position.x, vz = p.z - u.g.position.z, l = Math.hypot(vx, vz);
    if (l > 0 && l < 1.1) { const k = (1.1 - l) / l * .8; mx += vx * k; mz += vz * k; }
  }
  const l = Math.hypot(mx, mz); if (l < 0.001) return false;
  mx /= l; mz /= l;
  p.x = clamp(p.x + mx * speed * dt, -HALF_X, HALF_X); p.z = clamp(p.z + mz * speed * dt, -HALF_Z, HALF_Z);
  pushOut(p, .5);
  m.g.rotation.y = Math.atan2(mx, mz); return true;
}
const faceTo = (m, tx, tz) => { m.g.rotation.y = Math.atan2(tx - m.g.position.x, tz - m.g.position.z); };
const PLAYER_T = { player: true };
let playerPos = () => P.pos;                // переопределяется ниже

/* ---------- башни ---------- */
function makeTower(team) {
  const hue = team === 'blue' ? 210 : 0, g = new THREE.Group();
  g.position.set(0, 0, team === 'blue' ? -TOWER_Z : TOWER_Z);
  const body = box(g, 6, 12, 6, hsl(hue, .55, .55), 0, 6, 0);
  box(g, 8, 1.2, 8, hsl(hue, .4, .3), 0, .6, 0); box(g, 7.6, 1.5, 7.6, hsl(hue, .7, .4), 0, 12.8, 0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) box(g, 1.3, 1.3, 1.3, hsl(hue, .6, .5), sx * 3.2, 14.2, sz * 3.2);
    box(g, 1, 2.2, .1, hsl(50, .5, .7), sx * 1.4, 8, -3.05); box(g, 1, 2.2, .1, hsl(50, .5, .7), sx * 1.4, 8, 3.05);
  }
  sph(g, 2.4, hsl(hue, .8, .6), 0, 16, 0); box(g, .15, 5, .15, hsl(0, 0, .8), 0, 17.5, 0); box(g, 2.2, 1.2, .1, hsl(hue, .9, .6), 1.1, 19.2, 0);
  const m = createMob({ team, kind: 'tower', tower: true, hp: TOWER_HP, g, barH: 20, barW: 7, cd: 1, spawnT: team === 'blue' ? 4 : 8 });
  m.bar.position.set(g.position.x, 20, g.position.z); addHit(m, body, false);
  addSolid(g.position.x - 3.2, g.position.x + 3.2, g.position.z - 3.2, g.position.z + 3.2, null);
  m.onHit = (d, src) => {
    if (team === 'red') { if (src === 'player') { earn(d * .1); missionEvent('towerdmg', d); } else if (src === 'blue') earn(d * .03); }
    else if (R.t - R.alertT > 10) { R.alertT = R.t; msg('Вашу башню атакуют!'); }
  };
  m.onDeath = () => { if (team === 'red') earnAll(500); };
  m.update = (dt) => {
    m.cd -= dt; m.spawnT -= dt; if (team === 'red') bossAndRaid(m, dt);
    if (m.spawnT <= 0) {
      if (team === 'blue') { m.spawnT = Math.max(5, 12 - 1.2 * S.up.army); if (units.filter((u) => u.team === 'blue').length < 12) spawnUnit('blue', pick(['tank', 'rogue', 'archer', 'archer'])); }
      else { m.spawnT = Math.max(4.5 * D.spawn, (9 - R.t / 120) * D.spawn); if (units.filter((u) => u.team === 'red').length < D.cap) { spawnUnit('red', pick(['tank', 'rogue', 'archer', 'archer'])); if (Math.random() < .25) spawnUnit('red', pick(['rogue', 'archer'])); } }
    }
    if (m.cd > 0) return;
    let tgt = null, best = TOWER_RANGE;
    for (const u of units) if (u.team !== team && u.alive) { const d = dist2(g.position, u.g.position); if (d < best) { best = d; tgt = u; } }
    if (team === 'red') { const np = nearestP(g.position); if (np && np.d < best) { best = np.d; tgt = np; } }
    if (tgt) {
      m.cd = 1.3; const tp = tgt.player ? tgt.pos : tgt.g.position;
      tracer(new THREE.Vector3(g.position.x, 16, g.position.z), new THREE.Vector3(tp.x, 1, tp.z), team === 'red', .15);
      if (tgt.player) hurtPlayerId(tgt.id, 6); else hurtMob(tgt, 20 * (team === 'blue' ? 1 + .2 * S.up.tower : 1), team);
    }
  };
  towers[team] = m; return m;
}

/* ---------- юниты ---------- */
function unitPalette(team, kind) {
  const h = team === 'blue' ? 210 : 0;
  if (kind === 'boss') return { skin: hsl(0, .6, .35), shirt: hsl(0, .9, .25), pants: hsl(0, 0, .08), hair: null, shoes: hsl(0, 0, .05), hat: hsl(48, .9, .5), glasses: true };
  if (kind === 'tank') return { skin: hsl(25, .4, .65), shirt: hsl(h, .8, .4), pants: hsl(h, .5, .25), hair: null, shoes: hsl(0, 0, .1), hat: hsl(0, 0, .35), glasses: false };
  if (kind === 'rogue') return { skin: hsl(25, .4, .65), shirt: hsl(h, .6, .22), pants: hsl(0, 0, .1), hair: null, shoes: hsl(0, 0, .08), hat: hsl(h, .7, .2), glasses: true };
  return { skin: hsl(25, .4, .75), shirt: hsl(h, .85, .6), pants: hsl(120, .6, .25), hair: hsl(30, .6, .35), shoes: hsl(25, .6, .25), hat: hsl(120, .7, .35), glasses: false };
}
function spawnUnit(team, kind) {
  const cfg = UNIT_TYPES[kind], s = cfg.scale, grow = 1 + Math.min(1, R.t / 900);
  const mult = team === 'blue' ? 1 + .15 * S.up.army : grow * D.dmg, hpMult = team === 'blue' ? mult : grow * D.hp;
  const fig = makeHumanoid(Object.assign({ s }, unitPalette(team, kind))); fig.aim = true; buildGun(fig.mount, cfg.weapon, s);
  const g = new THREE.Group(); g.add(fig.g); g.position.set(rnd(-5, 5), 0, team === 'blue' ? -(TOWER_Z - 8) : TOWER_Z - 8);
  const m = createMob({ team, kind: 'unit', hp: cfg.hp * hpMult, g, fig, cfg, mult, cd: rnd(0, .5), barH: 2.2 * s + .4, barW: .9 * s + .3 });
  addHitboxes(m, s); units.push(m); m.ukind = kind;
  m.onDeath = (src) => {
    if (team !== 'red') return;
    if (kind === 'boss') { bossDefeated(src); return; }
    if (src === 'player') { earn(cfg.reward); missionEvent('killunits'); } else if (src === 'blue') { earn(cfg.reward * .4); missionEvent('killunits'); }
  };
  m.update = (dt) => {
    m.cd -= dt; const enemy = ENEMY[team], p = g.position; let tgt = null, td = 14;
    for (const u of units) if (u.team === enemy && u.alive) { const d = dist2(p, u.g.position); if (d < td) { td = d; tgt = u; } }
    if (team === 'red') { const np = nearestP(p); if (np && np.d < td && np.d < 11) { td = np.d; tgt = np; } }
    if (!tgt) { const t = towers[enemy]; if (!t || !t.alive) return; tgt = t; td = dist2(p, t.g.position) - TOWER_R; }
    const tp = tgt.player ? tgt.pos : tgt.g.position;
    if (td <= cfg.range) {
      faceTo(m, tp.x, tp.z);
      if (m.cd <= 0) {
        m.cd = cfg.cd; let dmg = cfg.dmg * mult;
        if (cfg.range > 3) { tracer(new THREE.Vector3(p.x, 1.3, p.z), new THREE.Vector3(tp.x, 1, tp.z), false, .12); if (Math.random() < .15) dmg *= HEAD_MULT; }
        if (tgt.player) hurtPlayerId(tgt.id, dmg); else hurtMob(tgt, dmg, team);
      }
    } else walk(m, tp.x, tp.z, cfg.speed, dt);
    fig.animate(trackSpeed(m, dt), dt);
  };
  return m;
}

/* ---------- прохожие и убийцы ---------- */
function streetPos() { for (let i = 0; i < 30; i++) { const x = rnd(-9, 9), z = rnd(-100, 100); if (!inSolid(x, z)) return { x, z }; } return { x: 0, z: 0 }; }
function makeCivilian(x, z, o = {}) {
  const fig = makeHumanoid(o.outfit || civOutfit()), g = new THREE.Group(); g.add(fig.g); g.position.set(x, 0, z);
  const killer = !!o.killer, weapon = killer ? pick(KILLER_WEAPONS) : null;
  const m = createMob({ team: 'neutral', kind: 'civ', hp: o.hp || 40, g, fig, barH: 2.3, barW: .7, killer, weapon, hostile: false, cd: 0, wp: null, wt: 0, fleeT: 0, isTarget: !!o.target });
  addHitboxes(m, 1);
  m.onHit = (d, src) => { if (src === 'player' && !m.killer) { addWanted(.4); m.fleeT = 6; } };
  m.onDeath = (src) => {
    if (m.isTarget) { if (m.marker) g.remove(m.marker); addWanted(src === 'player' ? 1 : 0); const ms = missions.find((q) => q.target === m); if (ms) completeMission(ms); return; }
    if (src === 'player') { if (killer) { earn(40); msg('Убийца нейтрализован! +40', 1.5); } else addWanted(.6); }
    later(spawnCivilian, 8);
  };
  m.update = (dt) => {
    const np = nearestP(g.position), pp = np ? np.pos : playerPos(), d = np ? np.d : 9999;
    if (killer && np && (m.hostile || d < KILLER_AGGRO)) {
      if (!m.hostile) { m.hostile = true; if (weapon) { buildGun(fig.mount, weapon, 1); fig.aim = true; } msg('Убийца нападает!', 1.5); }
      const st = KILLER_STATS[weapon || 'none'], ranged = st.range > 5; m.cd -= dt;
      if (d > st.range * (ranged ? .85 : 1)) walk(m, pp.x, pp.z, st.speed, dt); else faceTo(m, pp.x, pp.z);
      if (d <= st.range && m.cd <= 0) {
        m.cd = st.cd;
        if (ranged) { tracer(new THREE.Vector3(g.position.x, 1.3, g.position.z), new THREE.Vector3(pp.x, 1, pp.z), true, .06); if (Math.random() < .6) hurtPlayerId(np.id, st.dmg); } else hurtPlayerId(np.id, st.dmg);
      }
      fig.animate(trackSpeed(m, dt), dt); return;
    }
    m.fleeT -= dt;
    if (m.fleeT > 0 || (R.t - R.lastShot < 3 && d < 35)) {
      let ax = g.position.x - pp.x, az = g.position.z - pp.z; const l = Math.hypot(ax, az) || 1;
      walk(m, g.position.x + ax / l * 15, g.position.z + az / l * 15, 5.5, dt);
    } else {
      m.wt -= dt;
      if (!m.wp || m.wt <= 0 || Math.hypot(g.position.x - m.wp.x, g.position.z - m.wp.z) < .6) { m.wp = { x: rnd(-9, 9), z: clamp(g.position.z + rnd(-25, 25), -105, 105) }; m.wt = rnd(4, 8); }
      walk(m, m.wp.x, m.wp.z, 1.6, dt);
    }
    fig.animate(trackSpeed(m, dt), dt);
  };
  return m;
}
function spawnCivilian() { const p = streetPos(); makeCivilian(p.x, p.z, { killer: Math.random() < D.killer }); }

/* ---------- полиция и охрана ---------- */
const DARK_L = mat(hsl(0, 0, .15)), RED_L = mat(hsl(0, 1, .5)), BLUE_L = mat(hsl(215, 1, .55));
function makeCop(x, z, gang) {
  const kw = gang ? { skin: hsl(22, .5, .6), shirt: hsl(0, 0, .08), pants: hsl(0, 0, .06), hair: hsl(0, 0, .04), shoes: hsl(0, 0, .04), hat: null, glasses: true }
    : { skin: hsl(25, .4, .75), shirt: hsl(225, .8, .35), pants: hsl(225, .7, .2), hair: null, shoes: hsl(0, 0, .08), hat: hsl(225, .8, .25), glasses: true };
  const fig = makeHumanoid(kw); fig.aim = true; buildGun(fig.mount, 'pistol', 1);
  const g = new THREE.Group(); g.add(fig.g); g.position.set(x, 0, z);
  const m = createMob({ team: gang ? 'gang' : 'police', kind: 'cop', hp: gang ? 90 : 70, g, fig, gang, cd: rnd(.3, 1.2), barH: 2.4, barW: .8 });
  addHitboxes(m, 1);
  let l1 = null, l2 = null;
  if (!gang) { l1 = box(g, .18, .15, .18, hsl(0, 1, .5), -.15, 2.15, 0); l2 = box(g, .18, .15, .18, hsl(215, 1, .55), .15, 2.15, 0); }
  m.onDeath = (src) => { if (src === 'player' && !gang) { addWanted(.3); missionEvent('killcops'); } };
  m.update = (dt) => {
    if (l1) { const f = Math.floor(R.t * 6) % 2; l1.material = f ? RED_L : DARK_L; l2.material = f ? DARK_L : BLUE_L; }
    const np = nearestP(g.position), pp = np ? np.pos : playerPos(), d = np ? np.d : 9999;
    const active = !!np && ((!gang && S.wanted >= 1) || (gang && d < 26));
    if (active) {
      if (d > 8) walk(m, pp.x, pp.z, 4.6, dt); else faceTo(m, pp.x, pp.z);
      m.cd -= dt;
      if (d < 14 && m.cd <= 0) {
        m.cd = rnd(.9, 1.4); tracer(new THREE.Vector3(g.position.x, 1.3, g.position.z), new THREE.Vector3(pp.x, 1, pp.z), true, .06);
        if (Math.random() < .7) hurtPlayerId(np.id, pick([3, 4, 5]));
      }
    }
    fig.animate(trackSpeed(m, dt), dt);
  };
  return m;
}
function makePoliceCar(x, z) {
  const { g, body, cfg } = buildCar('sedan', hsl(220, .1, .25)); g.position.set(x, 0, z);
  const l1 = box(g, .5, .25, .45, hsl(0, 1, .5), -.45, 1.85, -.3), l2 = box(g, .5, .25, .45, hsl(215, 1, .55), .45, 1.85, -.3);
  const m = createMob({ team: 'police', kind: 'pcar', hp: 180, g, cfg, sp: 0, cd: 0, barH: 3.2, barW: 2.2 }); addHit(m, body, false);
  m.onDeath = (src) => { if (src === 'player') addWanted(.5); };
  m.update = (dt) => {
    const f = Math.floor(R.t * 6) % 2; l1.material = f ? RED_L : DARK_L; l2.material = f ? DARK_L : BLUE_L;
    m.cd -= dt;
    const np = nearestP(g.position);
    if (S.wanted < 1 || !np) { m.sp *= (1 - Math.min(1, 3 * dt)); return; }
    const pp = np.pos, dx = pp.x - g.position.x, dz = pp.z - g.position.z, dist = Math.hypot(dx, dz) || 1;
    const ang = Math.atan2(dx, dz); let diff = ((ang - g.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    g.rotation.y += clamp(diff, -2.4 * dt, 2.4 * dt);
    m.sp += (12 - m.sp) * Math.min(1, 1.5 * dt);
    if (dist < 3.6 && m.cd <= 0) { m.cd = .9; hurtPlayerId(np.id, 9); m.sp = -5; }
    const nx = g.position.x + Math.sin(g.rotation.y) * m.sp * dt, nz = g.position.z + Math.cos(g.rotation.y) * m.sp * dt;
    if (!inSolid(nx + Math.sin(g.rotation.y) * 2.4, nz + Math.cos(g.rotation.y) * 2.4)) { g.position.x = nx; g.position.z = nz; }
    g.position.x = clamp(g.position.x, -HALF_X, HALF_X); g.position.z = clamp(g.position.z, -HALF_Z, HALF_Z);
  };
  return m;
}
function spawnPolice(kind) {
  const pp = randomPlayerPos();
  for (let i = 0; i < 12; i++) {
    const a = rnd(0, Math.PI * 2), r = rnd(28, 38), x = clamp(pp.x + Math.sin(a) * r, -HALF_X + 2, HALF_X - 2), z = clamp(pp.z + Math.cos(a) * r, -HALF_Z + 2, HALF_Z - 2);
    if (!inSolid(x, z)) { const m = kind === 'cop' ? makeCop(x, z, false) : makePoliceCar(x, z); faceTo(m, pp.x, pp.z); return; }
  }
}
function managePolice() {
  const stars = Math.floor(S.wanted), cops = mobs.filter((m) => m.kind === 'cop' && !m.gang), cars = mobs.filter((m) => m.kind === 'pcar');
  if (stars <= 0) { for (const m of cops.concat(cars)) if (minPlayerDist(m.g.position) > 22) removeMob(m); return; }
  if (cops.length < Math.min(Math.round(stars * 2 * D.police), 10)) spawnPolice('cop');
  if (cars.length < (stars < 2 ? 0 : Math.min(stars - 1, 3))) spawnPolice('car');
}

/* ---------- машины ---------- */
function makePlayerCar(x, z, kind, col, rot) {
  const { g, body, cfg } = buildCar(kind, col); g.position.set(x, 0, z); g.rotation.y = rot || 0; scene.add(g);
  const c = { g, body, cfg, kind, col, speed: 0, hp: cfg.hp, maxHp: cfg.hp, wrecked: false, owner: -1, remote: false }; playerCars.push(c); return c;
}
function damageCar(c, d) { if (c.wrecked) return; c.hp -= d; R.flash = .25; if (c.hp <= 0) wreckCar(c); }
function wreckCar(c) {
  c.wrecked = true; c.speed = 0; c.body.material = mat(hsl(0, 0, .08));
  explode(new THREE.Vector3(c.g.position.x, 1, c.g.position.z), 4, 40);
  if (R.driving === c) { exitCar(); hurtPlayer(20); }
  msg('Машина разбита! Ремонт ~25 сек.');
  later(() => { c.hp = c.maxHp; c.wrecked = false; c.body.material = mat(c.col); }, 25);
}
function makeTraffic(x, z, dir, kind, colHex) {
  kind = kind || pick(TRAFFIC_KINDS);
  const col = colHex ? new THREE.Color().setHex(colHex) : kind === 'taxi' ? hsl(50, .9, .55) : hsl(rint(0, 359), rnd(.4, .9), rnd(.35, .6));
  const { g, body, cfg } = buildCar(kind, col); g.position.set(x, 0, z); g.rotation.y = dir > 0 ? 0 : Math.PI;
  const m = createMob({ team: 'neutral', kind: 'traffic', ckind: kind, hp: cfg.hp * .4, g, cfg, col, dir, sp: 0, barH: cfg.body[1] + 2.2, barW: 2 });
  addHit(m, body, false);
  m.onHit = (d, src) => { if (src === 'player') addWanted(.2); };
  m.onDeath = (src) => { if (src === 'player') addWanted(.3); later(spawnTraffic, 15); };
  m.update = (dt) => {
    let stop = false;
    for (const o of mobs) { if (o === m || o.tower) continue; if (Math.abs(o.g.position.x - g.position.x) < 2.3 && (o.g.position.z - g.position.z) * dir > 0 && (o.g.position.z - g.position.z) * dir < 6) { stop = true; break; } }
    if (!stop) for (const c of playerCars) if (Math.abs(c.g.position.x - g.position.x) < 2.5 && (c.g.position.z - g.position.z) * dir > 0 && (c.g.position.z - g.position.z) * dir < 7) { stop = true; break; }
    const pp = playerPos(); if (Math.abs(pp.x - g.position.x) < 2.3 && (pp.z - g.position.z) * dir > 0 && (pp.z - g.position.z) * dir < 6) stop = true;
    m.sp += ((stop ? 0 : 9 * cfg.vmax / 22) - m.sp) * Math.min(1, 3 * dt); g.position.z += dir * m.sp * dt;
    if (Math.abs(g.position.z) > HALF_Z - 15) { m.dir = -m.dir; dir = m.dir; g.position.x = 3 * dir; g.rotation.y = dir > 0 ? 0 : Math.PI; g.position.z = clamp(g.position.z, -(HALF_Z - 16), HALF_Z - 16); }
  };
  return m;
}
function spawnTraffic() {
  for (let i = 0; i < 20; i++) {
    const d = pick([1, -1]), x = 3 * d, z = rnd(-100, 100);
    if (Math.hypot(x - playerPos().x, z - playerPos().z) < 25) continue;
    if (mobs.some((m) => m.kind === 'traffic' && Math.abs(m.g.position.x - x) < 3 && Math.abs(m.g.position.z - z) < 10)) continue;
    makeTraffic(x, z, d); return;
  }
}
function hijack(m) {
  const x = m.g.position.x, z = m.g.position.z, rot = m.g.rotation.y, col = m.col, kind = m.ckind;
  removeMob(m); later(spawnTraffic, 15); addWanted(.3); msg('Угон!', 1.5); return makePlayerCar(x, z, kind, col, rot);
}
function carUpdate(c, dt) {
  if (c.remote) {   // машину ведёт другой игрок: просто плавно следуем за его данными
    const k = Math.min(1, dt * 10); c.g.position.x += (c.tx - c.g.position.x) * k; c.g.position.z += (c.tz - c.g.position.z) * k;
    let dy = c.tyaw - c.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); c.g.rotation.y += dy * k; return;
  }
  const driving = R.driving === c && !R.dead && !R.over && !R.menu;
  const thr = driving ? input.fwd : 0, st = driving ? input.turnX : 0, cfg = c.cfg, g = c.g;
  if (Math.abs(thr) > .05) c.speed += thr * (thr * c.speed >= 0 ? cfg.acc : cfg.acc * 1.6) * dt;
  else { const drag = 7 * dt; c.speed = Math.abs(c.speed) <= drag ? 0 : c.speed - Math.sign(c.speed) * drag; }
  c.speed = clamp(c.speed, -8, cfg.vmax);
  if (Math.abs(c.speed) > .3) g.rotation.y -= st * cfg.turn * dt * clamp(c.speed / 8, -1, 1);
  if (Math.abs(c.speed) > .01) {
    const sgn = Math.sign(c.speed), yaw = g.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw);
    const nx = g.position.x + fx * c.speed * dt, nz = g.position.z + fz * c.speed * dt, ahead = cfg.body[2] / 2 + .3;
    const fxp = nx + fx * ahead * sgn, fzp = nz + fz * ahead * sgn;
    if ([-.9, 0, .9].some((o) => inSolid(fxp + rx * o, fzp + rz * o))) c.speed = -c.speed * .3; else { g.position.x = nx; g.position.z = nz; }
  }
  g.position.x = clamp(g.position.x, -HALF_X + 1, HALF_X - 1); g.position.z = clamp(g.position.z, -HALF_Z + 1, HALF_Z - 1);
  if (Math.abs(c.speed) > 4) for (const m of mobs.slice()) {
    if (!m.alive || m.tower || m.team === 'blue') continue;
    if (dist2(g.position, m.g.position) < cfg.body[2] / 2 + .3) { hurtMob(m, Math.abs(c.speed) * 6 * cfg.mass, driving ? 'player' : null); c.speed *= .85; }
  }
}

/* ======================= игрок и оружие ======================= */
const P = { pos: new THREE.Vector3(0, 0, -100), vy: 0, yaw: 0, pitch: 0, onGround: true, group: new THREE.Group(), fig: null };
scene.add(P.group);
playerPos = () => (R.driving ? R.driving.g.position : P.pos);
const vm = new THREE.Group(); vm.position.set(.32, -.28, -.65); vm.rotation.y = Math.PI; camera.add(vm);
const input = { mx: 0, my: 0, fwd: 0, turnX: 0, fire: false, click: false, jumpReq: false };
const stick = { x: 0, y: 0 }, keys = {};

function refreshVM() {
  while (vm.children.length) vm.remove(vm.children[0]);
  const name = SLOTS[R.slot], pal = WSKINS[S.wskin].pal;
  buildGun(vm, name, 1.6, pal);
  if (P.fig) {
    while (P.fig.mount.children.length) P.fig.mount.remove(P.fig.mount.children[0]);
    buildGun(P.fig.mount, name, 1, pal); P.fig.aim = name !== 'fists';
  }
}
function makePlayerFig() {
  if (P.fig) P.group.remove(P.fig.g);
  P.fig = makeHumanoid(Object.assign({ s: 1 }, SKINS[S.skin].kw)); P.group.add(P.fig.g); P.fig.g.visible = R.third; refreshVM();
}
function setView(third) { R.third = third; if (P.fig) P.fig.g.visible = third; vm.visible = !third && !R.driving; }
const isOwned = (n) => n === 'fists' || n === 'grenade' || S.owned.includes(n);
function selectSlot(i) {
  i = ((i % SLOTS.length) + SLOTS.length) % SLOTS.length; const n = SLOTS[i];
  if (!isOwned(n)) { msg('Купите: ' + WEAPONS[n].name + ' (магазин)', 1.5); return; }
  R.slot = i; R.gunCd = Math.max(R.gunCd, .2); R.reloadT = 0; R.reloadName = null; refreshVM();
}
function cycleSlot(d) { let i = R.slot; for (let k = 0; k < SLOTS.length; k++) { i = (i + d + SLOTS.length) % SLOTS.length; if (isOwned(SLOTS[i])) { selectSlot(i); return; } } }
function equipGrenade() {
  const gi = SLOTS.indexOf('grenade');
  if (R.slot === gi) { selectSlot(R.prevSlot); return; }
  if (S.grenades <= 0) { msg('Гранат нет! Магазин', 1.5); return; }
  R.prevSlot = R.slot; selectSlot(gi); msg('Граната в руке: огонь - бросок', 1.5);
}
function startReload() {
  const n = SLOTS[R.slot]; if (!WEAPONS[n] || R.reloadT > 0) return;
  const a = S.ammo[n]; if (!a || a.mag >= WEAPONS[n].mag || a.reserve <= 0) return;
  R.reloadT = n === 'rpg' ? 2 : 1.3; R.reloadName = n; msg('Перезарядка...', 1.2); sfx('reload');
}
function finishReload() {
  if (R.reloadName !== SLOTS[R.slot]) { R.reloadName = null; return; }
  const a = S.ammo[R.reloadName]; if (a) { const take = Math.min(WEAPONS[R.reloadName].mag - a.mag, a.reserve); a.mag += take; a.reserve -= take; }
  R.reloadName = null;
}
const _d = new THREE.Vector3(), _o = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _e = new THREE.Vector3();
function aimDir(out) { const cp = Math.cos(P.pitch); return out.set(Math.sin(P.yaw) * cp, Math.sin(P.pitch), Math.cos(P.yaw) * cp); }
const ray = new THREE.Raycaster();
function buildTargets() { const t = occluders.slice(); for (const m of mobs) if (m.alive) for (const h of m.hit) t.push(h); return t; }
function castRay(o, d, far, targets) { ray.set(o, d); ray.far = far; const h = ray.intersectObjects(targets, false); return h.length ? h[0] : null; }
function applyHit(h, base) {
  const m = h.object.userData.mob; if (!m || !m.alive || m.team === 'blue') return;
  const head = h.object.userData.head; hurtMob(m, base * (head ? HEAD_MULT : 1), 'player'); if (head) { msg('ХЕДШОТ!', .8); sfx('head'); haptic('medium'); bump('heads'); } else sfx('hit');
}
const dmgMult = () => 1 + .15 * S.up.dmg + .1 * S.dup.dmg;
function explode(p, radius, dmg) {
  boom(p, radius);
  if (NET.role === 'guest') { netSendHost({ t: 'boom', x: r1(p.x), y: r1(p.y), z: r1(p.z), r: radius, d: Math.round(dmg) }); return; }
  if (NET.role === 'host') netBroadcast({ t: 'fx', k: 'boom', x: r1(p.x), y: r1(p.y), z: r1(p.z), r: radius }, NET.boomSkip);
  for (const m of mobs.slice()) {
    if (!m.alive || m.team === 'blue') continue;
    const d = dist2(m.g.position, p); if (d < radius) hurtMob(m, dmg * (1 - .6 * d / radius), 'player');
  }
}
function fire(name) {
  const w = WEAPONS[name], a = S.ammo[name];
  if (R.reloadT > 0) return;
  if (a.mag <= 0) { if (a.reserve > 0) startReload(); else msg('Нет патронов! Магазин', 1.5); return; }
  a.mag--; R.gunCd = w.cd; R.lastShot = R.t; sfx(name === 'rpg' || name === 'shotgun' || name === 'sniper' ? name : 'shot'); haptic('light');
  vm.position.z = -.5; later(() => { vm.position.z = -.65; }, .06);
  aimDir(_d); _o.copy(camera.position); if (R.third) _o.addScaledVector(_d, 4);
  _r.set(-Math.cos(P.yaw), 0, Math.sin(P.yaw)); const sp = Math.sin(P.pitch), cp = Math.cos(P.pitch);
  _u.set(-Math.sin(P.yaw) * sp, cp, -Math.cos(P.yaw) * sp);
  const mp = R.third ? new THREE.Vector3(P.pos.x + _d.x * .8, P.pos.y + 1.3, P.pos.z + _d.z * .8) : camera.position.clone().addScaledVector(_d, 1).addScaledVector(_r, .3).addScaledVector(_u, -.25);
  const targets = buildTargets();
  for (let i = 0; i < w.pellets; i++) {
    const dir = _d.clone().addScaledVector(_r, rnd(-w.spread, w.spread)).addScaledVector(_u, rnd(-w.spread, w.spread)).normalize();
    const h = castRay(_o, dir, w.range, targets);
    const end = h ? h.point.clone() : _o.clone().addScaledVector(dir, Math.min(w.range, 90));
    if (name === 'rpg') { tracer(mp, end, true, .25); later(() => explode(end, w.radius, w.dmg * dmgMult()), .25); }
    else { if (h) applyHit(h, w.dmg * dmgMult()); tracer(mp, end, false, .07); }
  }
}
function punch() {
  R.gunCd = .4; vm.position.z = -.3; later(() => { vm.position.z = -.65; }, .1);
  aimDir(_d); _o.copy(camera.position); if (R.third) _o.addScaledVector(_d, 4);
  const h = castRay(_o, _d, 3, buildTargets()); if (h) applyHit(h, 14 * dmgMult());
}
function throwGrenade() {
  if (R.nadeCd > 0) { msg('Граната ещё не готова', 1); return; }
  if (S.grenades <= 0) { msg('Гранаты кончились! Магазин', 1.5); return; }
  S.grenades--; R.nadeCd = 3; R.gunCd = .5; R.lastShot = R.t;
  aimDir(_d); const o = camera.position.clone().addScaledVector(_d, R.third ? 5 : 1.2);
  const m = new THREE.Mesh(SPH, mat(hsl(100, .5, .25))); m.scale.set(.3, .3, .3); m.position.copy(o); scene.add(m);
  grenadeList.push({ m, v: _d.clone().multiplyScalar(16).add(new THREE.Vector3(0, 5, 0)), age: 0 });
  if (S.grenades <= 0 && SLOTS[R.slot] === 'grenade') selectSlot(R.prevSlot);
}
function hurtPlayer(d) {
  if (R.dead || R.over) return;
  if (R.driving && R.driving.hp > 0) { damageCar(R.driving, d * D.taken); return; }
  S.hp -= d * (1 - .08 * S.up.armor) * D.taken; R.flash = .35; haptic('medium'); sfx('hurt');
  if (S.hp <= 0) { S.hp = 0; R.dead = true; msg('ВЫ ПОГИБЛИ... возрождение через 3 сек.', 3); later(respawn, 3); }
}
function respawn() {
  if (R.over) return;
  R.dead = false; S.hp = S.maxHp; S.wanted = 0; S.santy *= .9;
  if (R.driving) exitCar();
  P.pos.set(0, 0, -100); P.vy = 0;
  for (const m of mobs.slice()) if (m.team === 'police') removeMob(m);
  msg('Вы возродились у своей башни (-10% сантов)');
}
function enterCar() {
  let best = null, bd = 5.5;
  for (const c of playerCars) { const d = dist2(P.pos, c.g.position); if (d < bd) { bd = d; best = c; } }
  if (NET.role === 'solo') for (const m of mobs) if (m.kind === 'traffic') { const d = dist2(P.pos, m.g.position); if (d < bd) { bd = d; best = m; } }
  if (!best) return;
  if (best.kind === 'traffic') best = hijack(best);
  if (best.wrecked) { msg('Машина разбита, подождите ремонта'); return; }
  if (NET.role !== 'solo') {
    if (best.remote || (best.owner !== -1 && best.owner !== NET.myId)) { msg('Машину занял другой игрок'); return; }
    best.owner = NET.myId; if (NET.role === 'guest') netSendHost({ t: 'car', ci: carIndex(best), on: 1 });
  }
  R.driving = best; P.group.visible = false; vm.visible = false; msg('За рулём: ' + best.cfg.name); bump('drives'); sfx('door');
}
function exitCar() {
  const c = R.driving; R.driving = null; P.group.visible = true;
  if (c && NET.role !== 'solo') { c.owner = -1; if (NET.role === 'guest') netSendHost({ t: 'car', ci: carIndex(c), on: 0 }); }
  if (c) {
    const yaw = c.g.rotation.y, rx = -Math.cos(yaw), rz = Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw);
    let spot = null;
    for (const [a, b] of [[3, 0], [-3, 0], [0, -4.5], [0, 4.5], [5, 0], [-5, 0]]) {
      const x = c.g.position.x + rx * a + fx * b, z = c.g.position.z + rz * a + fz * b;
      if (!inSolid(x, z) && Math.abs(x) < HALF_X - 1 && Math.abs(z) < HALF_Z - 1) { spot = { x, z }; break; }
    }
    if (!spot) spot = { x: 0, z: c.g.position.z };
    P.pos.set(spot.x, 0, spot.z); P.yaw = yaw; c.speed *= .3;
  }
  P.pitch = 0; setView(R.third);
}

/* ======================= задания ======================= */
const missions = [], MISSION_POOL = ['killunits', 'towerdmg', 'drive', 'hit', 'killcops', 'chase', 'defend', 'drops'];
function beam(x, z, col) {
  const m = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .55 })); m.scale.set(1.2, 90, 1.2); m.position.set(x, 45, z); return m;
}
function createMission(kind) {
  const q = { kind, prog: 0, goal: 1, reward: 100, title: '', marker: null, target: null, guards: [], pos: null };
  if (kind === 'killunits') { q.goal = 5; q.reward = 120; q.title = 'Убей вражеских солдат'; }
  else if (kind === 'towerdmg') { q.goal = 500; q.reward = 160; q.title = 'Нанеси урон красной башне'; }
  else if (kind === 'killcops') { q.goal = 3; q.reward = 140; q.title = 'Убей полицейских'; }
  else if (kind === 'drive') {
    const z = rnd(-90, 90); q.pos = { x: rnd(-3, 3), z }; q.reward = Math.round(60 + Math.abs(z - playerPos().z) * .5); q.title = 'Доедь на машине до метки';
    q.marker = beam(q.pos.x, z, 0xffee33); scene.add(q.marker);
  } else if (extMission(q)) {
    /* погоня, оборона, посылки */
  } else {
    q.reward = 300; q.title = 'ЗАКАЗ: убей цель'; const p = streetPos();
    const t = makeCivilian(p.x, p.z, { hp: 150, target: true, outfit: { skin: hsl(25, .35, .8), shirt: hsl(0, 0, 1), pants: hsl(0, 0, .95), hair: hsl(0, 0, .05), shoes: hsl(48, .9, .4), hat: hsl(0, 0, 1), glasses: true } });
    t.marker = beam(0, 0, 0x33eeff); t.marker.position.set(0, 45, 0); t.g.add(t.marker); q.target = t;
    for (const o of [[3, 2], [-3, 2]]) q.guards.push(makeCop(p.x + o[0], p.z + o[1], true));
  }
  return q;
}
function newMission() {
  if (R.over || missions.length >= 3) return;
  const used = new Set(missions.map((m) => m.kind)), pool = MISSION_POOL.filter((k) => !used.has(k));
  if (pool.length) missions.push(createMission(pick(pool)));
}
function completeMission(q) {
  const i = missions.indexOf(q); if (i < 0) return;
  missions.splice(i, 1); earnAll(q.reward); msg('Задание выполнено! +' + q.reward + ' сантов', 3);
  if (q.marker && q.marker.parent) q.marker.parent.remove(q.marker);
  for (const g of q.guards) if (g.alive) removeMob(g);
  later(newMission, 3);
}
function missionEvent(kind, n = 1) {
  for (const q of missions.slice()) if (q.kind === kind) { q.prog += n; if (q.prog >= q.goal) completeMission(q); }
}
function missionLine(q) {
  const extra = extMissionLine(q); if (extra) return extra;
  if (q.kind === 'drive') return q.title + ' (' + Math.round(dist2(playerPos(), q.pos)) + ' м) +' + q.reward;
  if (q.kind === 'hit') return q.title + ' (' + (q.target && q.target.alive ? Math.round(dist2(playerPos(), q.target.g.position)) : 0) + ' м) +' + q.reward;
  return q.title + ' ' + Math.floor(q.prog) + '/' + q.goal + ' +' + q.reward;
}

/* ======================= магазин ======================= */
const pay = (c) => { if (S.santy >= c) { S.santy -= c; return true; } msg('Не хватает сантов', 1.5); return false; };
const upCost = (k) => Math.round(UPGRADES[k].base * (1 + .7 * S.up[k]));
const incomeCost = (l) => Math.round(300 * (1 + .8 * l));
function applyUpgrades(heal) {
  S.maxHp = 100 + 25 * S.up.hp + 20 * S.dup.hp; if (heal) S.hp = S.maxHp; S.hp = Math.min(S.hp, S.maxHp);
  const t = towers.blue, nm = TOWER_HP + 500 * S.up.tower;
  if (t && t.alive && t.maxHp !== nm) { t.hp += nm - t.maxHp; t.maxHp = nm; setBar(t); }
}
const runSpeed = () => 5 + .6 * S.up.speed + .4 * S.dup.spd;
function buyWeapon(n) { const w = WEAPONS[n]; if (!S.owned.includes(n) && pay(w.cost)) { S.owned.push(n); S.ammo[n] = { mag: w.mag, reserve: w.mag * (n === 'rpg' ? 4 : 3) }; msg('Куплено: ' + w.name, 1.5); } }
function buyAmmo() { if (pay(40)) for (const n of S.owned) if (WEAPONS[n]) S.ammo[n].reserve = WEAPONS[n].mag * 4; }
function buyGrenades() { if (S.grenades < GRENADE_MAX && pay(GRENADE_PRICE)) S.grenades = GRENADE_MAX; }
function buyUpgrade(k) { if (S.up[k] < MAX_LVL && pay(upCost(k))) { S.up[k]++; applyUpgrades(k === 'hp'); } }
function buySkin(i) { if (S.skins.includes(i) || pay(SKINS[i].price)) { if (!S.skins.includes(i)) S.skins.push(i); S.skin = i; makePlayerFig(); } }
function buyWskin(i) { if (S.wskins.includes(i) || pay(WSKINS[i].price)) { if (!S.wskins.includes(i)) S.wskins.push(i); S.wskin = i; refreshVM(); } }
function buyIncome() { if (S.income < MAX_LVL && pay(incomeCost(S.income))) { S.income++; msg('Пассивный доход: +' + INCOME_RATES[S.income] + ' сант/сек', 2); } }
function repairTower() { const t = towers.blue; if (t.alive && pay(100)) { t.hp = Math.min(t.maxHp, t.hp + 600); setBar(t); } }
function hire(kind) { if (pay(UNIT_TYPES[kind].cost)) { spawnUnit('blue', kind); msg(UNIT_TYPES[kind].name + ' нанят!', 1); } }
let shopTab = 'weapons';
const TABS = [['weapons', 'Оружие'], ['upgrades', 'Прокачка'], ['skins', 'Скины'], ['wskins', 'Окраска'], ['income', 'Доход'], ['tower', 'Башня'], ['defense', 'Оборона']];
function shopRows(tab) {
  const rows = [];
  if (tab === 'weapons') {
    for (const n of Object.keys(WEAPONS)) rows.push(S.owned.includes(n) ? [WEAPONS[n].name + ' (есть)', null] : ['Купить: ' + WEAPONS[n].name + ' - ' + WEAPONS[n].cost, () => buyWeapon(n)]);
    rows.push(['Пополнить патроны - 40', buyAmmo]);
    rows.push(S.grenades < GRENADE_MAX ? ['Гранаты до ' + GRENADE_MAX + ' - ' + GRENADE_PRICE, buyGrenades] : ['Гранаты: ' + GRENADE_MAX + ' / ' + GRENADE_MAX, null]);
  } else if (tab === 'upgrades') {
    for (const k of Object.keys(UPGRADES)) rows.push(S.up[k] >= MAX_LVL ? [UPGRADES[k].name + ' МАКС.', null] : [UPGRADES[k].name + ' ' + S.up[k] + '/' + MAX_LVL + ' (' + UPGRADES[k].desc + ') - ' + upCost(k), () => buyUpgrade(k)]);
  } else if (tab === 'skins') {
    SKINS.forEach((s, i) => rows.push(i === S.skin ? [s.name + ' (надет)', null] : S.skins.includes(i) ? ['Надеть: ' + s.name, () => buySkin(i)] : ['Купить скин: ' + s.name + ' - ' + s.price, () => buySkin(i)]));
  } else if (tab === 'wskins') {
    WSKINS.forEach((s, i) => rows.push(i === S.wskin ? ['Окраска: ' + s.name + ' (надета)', null] : S.wskins.includes(i) ? ['Надеть окраску: ' + s.name, () => buyWskin(i)] : ['Купить окраску: ' + s.name + ' - ' + s.price, () => buyWskin(i)]));
  } else if (tab === 'income') {
    rows.push(['Сейчас: +' + INCOME_RATES[S.income] + ' сант/сек (ур. ' + S.income + '/' + MAX_LVL + ')', null]);
    rows.push(S.income >= MAX_LVL ? ['Доход на максимуме', null] : ['Улучшить до ур.' + (S.income + 1) + ' (+' + INCOME_RATES[S.income + 1] + '/сек) - ' + incomeCost(S.income), buyIncome]);
  } else if (tab === 'defense') {
    defenseRows(rows);
  } else {
    rows.push(['Починить башню (+600 HP) - 100', repairTower]);
    for (const k of Object.keys(UNIT_TYPES).filter((x) => x !== 'boss')) rows.push(['Нанять: ' + UNIT_TYPES[k].name + ' - ' + UNIT_TYPES[k].cost, () => hire(k)]);
  }
  return rows;
}
function renderShop() {
  const tabs = $('tabs'); tabs.innerHTML = '';
  for (const [k, n] of TABS) { const b = document.createElement('button'); b.textContent = n; if (k === shopTab) b.className = 'on'; b.addEventListener('click', () => { shopTab = k; renderShop(); }); tabs.appendChild(b); }
  setHTML($('shopHead'), '<h3 style="margin:2px 0 8px">Магазин &nbsp; <span style="color:#ffd54a">Санты: ' + Math.floor(S.santy) + '</span></h3>');
  const body = $('shopBody'); body.innerHTML = '';
  for (const [label, fn] of shopRows(shopTab)) {
    const row = document.createElement('div'); row.className = 'row'; const b = document.createElement('button'); b.textContent = label;
    if (fn) b.addEventListener('click', () => { fn(); renderShop(); }); else b.className = 'dis';
    row.appendChild(b); body.appendChild(row);
  }
}
function setMenu(open) {
  if (open && (R.driving || R.dead)) { msg(R.dead ? '' : 'Выйдите из машины, чтобы открыть магазин', 2); return; }
  R.menu = open; $('shop').style.display = open ? 'flex' : 'none';
  if (open) { renderShop(); if (document.exitPointerLock) document.exitPointerLock(); }
}
function setPause(open) {
  if (!R.levelChosen) return;
  R.paused = open && NET.role === 'solo'; $('pause').style.display = open ? 'flex' : 'none'; if (open) silenceLoops();   // в мультиплеере игра не ставится на паузу
  if (open) { saveGame(); if (document.exitPointerLock) document.exitPointerLock(); }
}

/* ======================= интерфейс ======================= */
const slotEls = [];
function drawIcon(cv, name, pal, owned) {
  const x = cv.getContext('2d'); x.clearRect(0, 0, 46, 46); const k = name === 'fists' || name === 'grenade' ? 30 : 26;
  for (const [tag, sc, pos] of GUN_PARTS[name] || []) {
    x.fillStyle = owned ? '#' + (pal[tag] || DEFAULT_PAL[tag]).getHexString() : '#334';
    const w = Math.max(sc[2] * k, 2), h = Math.max(sc[1] * k, 2); x.fillRect(23 + (pos[2] - .45) * k - w / 2, 23 - pos[1] * k - h / 2, w, h);
  }
}
SLOTS.forEach((name, i) => {
  const d = document.createElement('div'); d.className = 'slot';
  d.innerHTML = '<canvas width="46" height="46"></canvas><span class="n">' + (i + 1) + '</span><span class="a"></span>';
  d.addEventListener('pointerdown', (e) => { e.stopPropagation(); selectSlot(i); });
  $('hotbar').appendChild(d); slotEls.push({ d, cv: d.querySelector('canvas'), a: d.querySelector('.a'), key: null });
});
const miniCtx = $('mini').getContext('2d');
function drawMini() {
  const W = 116, c = miniCtx; c.clearRect(0, 0, W, W); c.fillStyle = '#2a4a2a'; c.fillRect(0, 0, W, W); c.fillStyle = '#555'; c.fillRect(W / 2 - 4, 0, 8, W);
  const pt = (x, z, col, r) => { c.fillStyle = col; c.beginPath(); c.arc(W / 2 + clamp(x / (2 * HALF_X), -.5, .5) * W, W / 2 - clamp(z / (2 * HALF_Z), -.5, .5) * W, r, 0, 6.3); c.fill(); };
  if (towers.blue.alive) pt(0, -TOWER_Z, '#3af', 5); if (towers.red.alive) pt(0, TOWER_Z, '#f33', 5);
  for (const q of missions) { if (q.kind === 'drive') pt(q.pos.x, q.pos.z, '#fe3', 3.5); else if ((q.kind === 'hit' || q.kind === 'chase') && q.target && q.target.alive) pt(q.target.g.position.x, q.target.g.position.z, '#fe3', 3.5); }
  for (const car of playerCars) pt(car.g.position.x, car.g.position.z, '#aaa', 2.5);
  for (const d of drops) pt(d.x, d.z, '#ffe94a', 3);
  for (const m of mobs) if (m.kind === 'traffic') pt(m.g.position.x, m.g.position.z, '#aaa', 2.5);
  const pp = playerPos(); pt(pp.x, pp.z, '#fff', 3.5);
}
function updateUI(dt) {
  R.msgT -= dt; if (R.msgT <= 0) setText($('msg'), '');
  const st = Math.floor(S.wanted), hh = Math.floor(R.hour), mm = Math.floor((R.hour % 1) * 60);
  let hp = 'Здоровье: ' + Math.round(S.hp) + '/' + S.maxHp;
  if (R.driving) hp = R.driving.cfg.name + ': ' + Math.max(0, Math.round(R.driving.hp)) + '/' + R.driving.maxHp + '  ' + hp;
  setHTML($('stats'), '<b>Санты: ' + Math.floor(S.santy) + '</b> (+' + INCOME_RATES[S.income] + '/с)<br>' + hp + '<br><span id="wanted">Розыск: [' + '*'.repeat(st) + '-'.repeat(5 - st) + ']</span><br>' +
    ((R.hour >= 20 || R.hour < 5) ? 'Ночь ' : 'День ') + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + '<br>Уровень: ' + D.name);
  setHTML($('missions'), '<b>ЗАДАНИЯ</b><br>' + ((NET.role === 'guest' ? NET.ms : missions.map(missionLine)).map((l, i) => (i + 1) + '. ' + l).join('<br>') || '-'));
  $('bBlue').style.width = (towers.blue.alive ? clamp(towers.blue.hp / towers.blue.maxHp, 0, 1) * 100 : 0) + '%';
  $('bRed').style.width = (towers.red.alive ? clamp(towers.red.hp / towers.red.maxHp, 0, 1) * 100 : 0) + '%';
  const pal = WSKINS[S.wskin].pal;
  SLOTS.forEach((name, i) => {
    const e = slotEls[i], owned = isOwned(name), sig = owned + ':' + S.wskin;
    if (e.key !== sig) { e.key = sig; drawIcon(e.cv, name, pal, owned); }
    e.d.className = 'slot' + (i === R.slot ? ' sel' : '');
    setText(e.a, WEAPONS[name] && owned ? S.ammo[name].mag + '/' + S.ammo[name].reserve : name === 'grenade' ? String(S.grenades) : '');
  });
  const cur = SLOTS[R.slot];
  setText($('wname'), WEAPONS[cur] ? WEAPONS[cur].name + '  ' + S.ammo[cur].mag + ' / ' + S.ammo[cur].reserve + (R.reloadT > 0 ? '  (перезарядка)' : '') : cur === 'grenade' ? 'Граната: ' + S.grenades : 'Кулаки');
  const near = !R.driving && (playerCars.some((c) => dist2(P.pos, c.g.position) < 5.5) || mobs.some((m) => m.kind === 'traffic' && dist2(P.pos, m.g.position) < 5.5));
  $('bCar').style.opacity = R.driving || near ? 1 : .45;
  drawMini();
}

/* ======================= день и ночь ======================= */
const SKY_DAY = hsl(205, .7, .7), SKY_NIGHT = hsl(230, .5, .06), _c = new THREE.Color();
function updateDayNight(dt) {
  R.hour = (R.hour + dt * .1) % 24;
  const day = clamp(Math.sin((R.hour - 6) / 24 * Math.PI * 2) * 1.6 + .5, 0, 1), a = (R.hour - 6) / 24 * Math.PI * 2;
  _c.copy(SKY_NIGHT).lerp(SKY_DAY, day); scene.background = _c; if (!scene.fog) scene.fog = new THREE.Fog(_c, 120, 420); scene.fog.color.copy(_c);
  sunLight.intensity = .15 + .95 * day; ambLight.intensity = .22 + .4 * day;
  const cp = camera.position; sunLight.position.set(cp.x + 80, Math.sin(a) * 300 + 20, cp.z + Math.cos(a) * 300); sunLight.target.position.copy(cp);
  sunMesh.position.set(cp.x + 80, Math.sin(a) * 400, cp.z + Math.cos(a) * 400); moonMesh.position.set(cp.x - 80, -Math.sin(a) * 400, cp.z - Math.cos(a) * 400);
  stars.position.copy(cp); stars.visible = day < .35; clouds.position.x += 2 * dt; if (clouds.position.x > 200) clouds.position.x = -200;
}

/* ======================= главный цикл ======================= */
function finishGame(win) {   // выдаёт награды этому игроку и возвращает текст итога
  let t;
  if (win) {
    const bonus = 300 * (R.level + 1), next = R.level + 1; S.santy += bonus;
    if (next < DIFFS.length) { if (S.unlocked < next + 1) S.unlocked = next + 1; t = 'ПОБЕДА! Открыт уровень: ' + DIFFS[next].name; }
    else t = 'ПОБЕДА! Вы прошли все уровни!';
    const dia = (S.cleared[R.level] ? 1 : DIA_FIRST[R.level]) + (NET.role !== 'solo' ? 1 : 0);
    S.cleared[R.level] = true; S.diamonds += dia; bump('wins'); recordWin();
    t += '\nБонус: +' + bonus + ' сантов, +' + dia + ' алмазов';
  } else t = 'ПОРАЖЕНИЕ... Ваша башня разрушена';
  saveGame(); return t;
}
function showEnd(t) { setText($('endText'), t); $('end').style.display = 'flex'; if (document.exitPointerLock) document.exitPointerLock(); }
function endGame(win) {
  R.over = true;
  if (NET.role === 'host') netBroadcast({ t: 'end', win });
  showEnd(finishGame(win));
}
function renderLevels() {
  const box = $('levelList'); box.innerHTML = '';
  DIFFS.forEach((d, i) => {
    const open = i < S.unlocked, row = document.createElement('div'), b = document.createElement('button'); row.className = 'row';
    b.textContent = (open ? '' : '🔒 ') + (i + 1) + '. ' + d.name + (open ? ' - ' + d.desc : ' (пройдите предыдущий)');
    if (open) b.addEventListener('click', () => chooseLevel(i)); else b.className = 'dis';
    row.appendChild(b); box.appendChild(row);
  });
  addRow(box, 'Назад', () => { renderMenu(); showOverlay('menu'); });
}
function chooseLevel(i) {
  if (i < 0 || i >= S.unlocked || i >= DIFFS.length) return;
  R.level = i; D = DIFFS[i];
  const t = towers.red; t.maxHp = Math.round(TOWER_HP * D.tower); t.hp = t.maxHp; setBar(t);
  S.santy += 100 * S.dup.start; applyUpgrades(true);
  R.levelChosen = true; R.paused = false; hideAllMenus();
  msg('Уровень: ' + D.name + '. Подойдите к машине (🚗) и уничтожьте красную башню!', 5);
}
function updateWorld(dt) {
  const guest = NET.role === 'guest';
  R.t += dt; S.santy += INCOME_RATES[S.income] * dt; if (!guest) S.wanted = Math.max(0, S.wanted - .02 * dt);
  R.saveT -= dt; if (R.saveT <= 0) { R.saveT = 30; saveGame(); }
  if (!guest) { R.policeT -= dt; if (R.policeT <= 0 && !R.over) { R.policeT = 2.5; managePolice(); } }
  for (let i = timers.length - 1; i >= 0; i--) if (R.t >= timers[i].t) { const f = timers[i].fn; timers.splice(i, 1); f(); }
  if (!guest) {
    for (const q of missions.slice()) if (q.kind === 'drive' && anyDriverNear(q.pos, 7)) completeMission(q);
    if (!R.over) {
      if (!towers.red.alive) endGame(true);
      else if (!towers.blue.alive) endGame(false);
    }
  }
  updateDayNight(dt); R.flash = Math.max(0, R.flash - dt * 1.2);
}
function updatePlayer(dt) {
  R.gunCd -= dt; R.nadeCd -= dt;
  if (R.reloadT > 0) { R.reloadT -= dt; if (R.reloadT <= 0) finishReload(); }
  input.my = clamp(stick.y + (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), -1, 1); input.mx = clamp(stick.x + (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), -1, 1);
  input.fwd = input.my; input.turnX = input.mx;
  const onFoot = !R.driving && !R.dead && !R.over && !R.menu;
  if (onFoot) {
    const sp = runSpeed(), fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), rx = -Math.cos(P.yaw), rz = Math.sin(P.yaw);
    let vx = fx * input.my + rx * input.mx, vz = fz * input.my + rz * input.mx; const l = Math.hypot(vx, vz); if (l > 1) { vx /= l; vz /= l; }
    const ox = P.pos.x, oz = P.pos.z;
    P.pos.x = clamp(P.pos.x + vx * sp * dt, -HALF_X, HALF_X); P.pos.z = clamp(P.pos.z + vz * sp * dt, -HALF_Z, HALF_Z); pushOut(P.pos, .45);
    if (input.jumpReq && P.onGround) { P.vy = 7; P.onGround = false; }
    P.vy -= 20 * dt; P.pos.y += P.vy * dt; if (P.pos.y <= 0) { P.pos.y = 0; P.vy = 0; P.onGround = true; }
    const name = SLOTS[R.slot], auto = name === 'fists' || (WEAPONS[name] && WEAPONS[name].auto);
    if ((auto ? input.fire : input.click) && R.gunCd <= 0) { if (name === 'fists') punch(); else if (name === 'grenade') throwGrenade(); else fire(name); }
    if (P.fig) P.fig.animate(Math.hypot(P.pos.x - ox, P.pos.z - oz) / Math.max(dt, 1e-3), dt);
  }
  input.jumpReq = false; input.click = false;
  for (const c of playerCars) carUpdate(c, dt);
  P.group.position.copy(P.pos); P.group.rotation.y = P.yaw;
  if (P.fig) { P.fig.g.rotation.x = R.dead ? -Math.PI / 2 : 0; P.fig.g.position.y = R.dead ? .25 : 0; }
}
function updateMobs(dt) {
  if (NET.role === 'guest') remoteMobsLerp(dt);
  for (const m of mobs.slice()) { if (m.alive) { if (m.update) m.update(dt); m.bar.position.set(m.g.position.x, m.g.position.y + m.barH, m.g.position.z); m.bar.quaternion.copy(camera.quaternion); } }
  for (let i = corpses.length - 1; i >= 0; i--) {
    const c = corpses[i]; c.t += dt; const k = Math.min(1, c.t / .4);
    c.m.g.rotation.z = k * Math.PI / 2; c.m.g.position.y = -.5 * k; if (c.t > 2) { scene.remove(c.m.g); corpses.splice(i, 1); }
  }
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i]; e.t += dt; const k = Math.min(1, e.t / e.dur);
    if (e.boom) { const s = e.r * 1.5 * k + .1; e.m.scale.set(s, s, s); e.m.material.opacity = .85 * (1 - k); } else e.m.position.lerpVectors(e.a, e.b, k);
    if (k >= 1) { scene.remove(e.m); effects.splice(i, 1); }
  }
  for (let i = grenadeList.length - 1; i >= 0; i--) {
    const g = grenadeList[i]; g.age += dt; g.v.y -= 18 * dt; g.m.position.addScaledVector(g.v, dt); const p = g.m.position;
    if (p.y <= .15 || g.age >= 1.5 || (p.y < 8 && inSolid(p.x, p.z))) { scene.remove(g.m); grenadeList.splice(i, 1); explode(p.clone(), GRENADE_RADIUS, GRENADE_DMG * dmgMult()); }
  }
}
function updateCamera() {
  if (R.driving) {
    const c = R.driving, yaw = c.g.rotation.y, cam = c.cfg.cam;
    camera.position.set(c.g.position.x - Math.sin(yaw) * cam[1], cam[0], c.g.position.z - Math.cos(yaw) * cam[1]); camera.rotation.set(-.22, yaw + Math.PI, 0); return;
  }
  const hy = R.dead ? .4 : 1.65; aimDir(_e);
  if (R.third) { _r.set(-Math.cos(P.yaw), 0, Math.sin(P.yaw)); camera.position.set(P.pos.x - _e.x * 4.2 + _r.x * .7, P.pos.y + hy - _e.y * 4.2 + .4, P.pos.z - _e.z * 4.2 + _r.z * .7); }
  else camera.position.set(P.pos.x, P.pos.y + hy, P.pos.z);
  camera.rotation.set(P.pitch, P.yaw + Math.PI, R.dead ? 1.2 : 0);
}
function step(dt) {
  if (!R.paused) { updateWorld(dt); updatePlayer(dt); updateMobs(dt); netTick(dt); updateAvatars(dt); extUpdate(dt); }
  updateCamera(); updateUI(dt);
}
let lastT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - lastT) / 1000 || .016); lastT = now;
  step(dt); renderer.render(scene, camera);
}

/* ======================= управление ======================= */
const bind = (id, down, up) => {
  const el = $(id);
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); down(); });
  if (up) { el.addEventListener('pointerup', (e) => { e.stopPropagation(); up(); }); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up); }
};
const act = {
  car: () => { if (R.dead || R.over || R.paused || R.menu) return; if (R.driving) exitCar(); else enterCar(); },
  jump: () => { input.jumpReq = true; }, reload: () => startReload(), grenade: () => { if (!R.dead && !R.driving) equipGrenade(); },
  view: () => { if (!R.driving) setView(!R.third); }, shop: () => setMenu(!R.menu), pause: () => setPause(!R.paused),
};
bind('bFire', () => { input.fire = true; input.click = true; }, () => { input.fire = false; });
bind('bJump', act.jump); bind('bCar', act.car); bind('bRel', act.reload); bind('bNade', act.grenade);
bind('bShop', act.shop); bind('bView', act.view); bind('bPause', act.pause);
$('shopClose').addEventListener('click', () => setMenu(false));
$('pResume').addEventListener('click', () => setPause(false));
$('pSave').addEventListener('click', () => { msg(saveGame() ? 'Прогресс сохранён' : 'Не удалось сохранить', 2); setPause(false); });
$('pQuit').addEventListener('click', () => { saveGame(); if (TG && TG.close) TG.close(); else setPause(false); });
function pointerZone(id, onMove, onStart, onEnd) {
  const z = $(id); let pid = null, lx = 0, ly = 0;
  z.addEventListener('pointerdown', (e) => { if (pid !== null) return; pid = e.pointerId; lx = e.clientX; ly = e.clientY; if (z.setPointerCapture) { try { z.setPointerCapture(pid); } catch (er) {} } onStart && onStart(e); });
  z.addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; onMove(e.clientX - lx, e.clientY - ly, e); lx = e.clientX; ly = e.clientY; });
  const end = (e) => { if (e.pointerId !== pid) return; pid = null; onEnd && onEnd(e); };
  z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
}
{
  const base = $('stick'), knob = $('knob'); let ox = 0, oy = 0;
  pointerZone('stickZone', (dx, dy, e) => {
    const x = clamp((e.clientX - ox) / 50, -1, 1), y = clamp(-(e.clientY - oy) / 50, -1, 1), l = Math.hypot(x, y) || 1, k = Math.min(1, l);
    stick.x = x / l * k; stick.y = y / l * k; knob.style.transform = 'translate(' + stick.x * 30 + 'px,' + -stick.y * 30 + 'px)';
  }, (e) => { ox = e.clientX; oy = e.clientY; base.style.display = 'block'; base.style.left = ox + 'px'; base.style.top = oy + 'px'; },
  () => { stick.x = stick.y = 0; base.style.display = 'none'; knob.style.transform = ''; });
  pointerZone('lookZone', (dx, dy) => { if (R.driving || R.menu || R.paused || R.dead) return; P.yaw -= dx * .006 * S.set.sens; P.pitch = clamp(P.pitch - dy * .006 * S.set.sens, -1.2, 1.2); });
}
window.addEventListener('keydown', (e) => {
  keys[e.code] = true; if (e.repeat) return;
  if (e.code === 'Space') act.jump(); else if (e.code === 'KeyE') act.car(); else if (e.code === 'KeyR') act.reload(); else if (e.code === 'KeyG') act.grenade();
  else if (e.code === 'KeyB') act.shop(); else if (e.code === 'KeyV') act.view(); else if (e.code === 'Escape') { if (R.menu) setMenu(false); else act.pause(); }
  else if (/^Digit[1-8]$/.test(e.code)) selectSlot(+e.code.slice(5) - 1);
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
window.addEventListener('wheel', (e) => { if (!R.menu && !R.paused) cycleSlot(e.deltaY > 0 ? 1 : -1); });
canvas.addEventListener('mousedown', (e) => { if (e.button === 0 && document.pointerLockElement === canvas) { input.fire = true; input.click = true; } });
window.addEventListener('mouseup', (e) => { if (e.button === 0) input.fire = false; });
canvas.addEventListener('click', () => { if (!R.menu && !R.paused && !('ontouchstart' in window) && canvas.requestPointerLock) canvas.requestPointerLock(); });
window.addEventListener('mousemove', (e) => { if (document.pointerLockElement === canvas && !R.driving && !R.dead) { P.yaw -= e.movementX * .0025 * S.set.sens; P.pitch = clamp(P.pitch - e.movementY * .0025 * S.set.sens, -1.2, 1.2); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { saveGame(); if (!R.menu) setPause(true); } });
window.addEventListener('beforeunload', saveGame);

/* ======================= мультиплеер (PeerJS): хост считает мир, до 4 игроков ======================= */
const BOT_LINK = '';   // ссылка Mini App из BotFather (/newapp), например 'https://t.me/ваш_бот/play' - для приглашений по ссылке
const NAME = (() => { try { const u = TG && TG.initDataUnsafe && TG.initDataUnsafe.user; if (u && u.first_name) return String(u.first_name).slice(0, 12); } catch (e) {} return 'Игрок' + (100 + Math.floor(Math.random() * 900)); })();
const START_PARAM = (() => { try { return (TG && TG.initDataUnsafe && TG.initDataUnsafe.start_param) || ''; } catch (e) { return ''; } })();
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const carIndex = (c) => playerCars.indexOf(c);
const mobById = (id) => mobs.find((m) => m.id === id);
const TARGET_OUTFIT = { skin: hsl(25, .35, .8), shirt: hsl(0, 0, 1), pants: hsl(0, 0, .95), hair: hsl(0, 0, .05), shoes: hsl(48, .9, .4), hat: hsl(0, 0, 1), glasses: true };
function netSendHost(m) { if (NET.hostConn && NET.hostConn.open) NET.hostConn.send(m); }
function netSendTo(id, m) { const c = NET.conns[id]; if (c && c.open) c.send(m); }
function netBroadcast(m, except) { for (const id in NET.conns) if (+id !== except) netSendTo(+id, m); }
function netCredit(id, a) { netSendTo(id, { t: 'earn', v: a }); }

/* ---------- кто где: цели для мобов ---------- */
function nearestP(pos) {
  let best = null;
  if (!R.dead) { const pp = playerPos(); best = { id: 0, pos: pp, d: dist2(pos, pp), player: true }; }
  if (NET.role === 'host') for (const id in NET.pl) { const p = NET.pl[id]; if (p.dead) continue; const d = dist2(pos, p); if (!best || d < best.d) best = { id: +id, pos: p, d, player: true }; }
  return best;
}
function randomPlayerPos() {
  const l = []; if (!R.dead) l.push(playerPos());
  if (NET.role === 'host') for (const id in NET.pl) if (!NET.pl[id].dead) l.push(NET.pl[id]);
  return l.length ? pick(l) : playerPos();
}
function minPlayerDist(pos) {
  let d = dist2(pos, playerPos());
  if (NET.role === 'host') for (const id in NET.pl) d = Math.min(d, dist2(pos, NET.pl[id]));
  return d;
}
function anyDriverNear(pos, r) {
  if (R.driving && dist2(playerPos(), pos) < r) return true;
  if (NET.role === 'host') for (const id in NET.pl) { const p = NET.pl[id]; if (p.car >= 0 && dist2(p, pos) < r) return true; }
  return false;
}
function hurtPlayerId(id, d) { if (id === 0 || NET.role !== 'host') hurtPlayer(d); else netSendTo(id, { t: 'hurt', d }); }
function earnAll(v) {
  const a = v * D.reward; S.santy += a * (1 + .1 * S.dup.cash);
  if (NET.role === 'host') for (const id in NET.conns) netCredit(+id, a);
}

/* ---------- состояние игроков и снимки мира ---------- */
function myState() {
  const c = R.driving, pp = playerPos();
  return [NET.myId, r2(pp.x), r2(c ? 0 : P.pos.y), r2(pp.z), r2(c ? c.g.rotation.y : P.yaw), r2(P.pitch), Math.round(S.hp), S.maxHp, R.slot, R.dead ? 1 : 0, c ? carIndex(c) : -1, S.skin, S.wskin];
}
function applyPlayerState(id, a) {
  const p = NET.pl[id] || (NET.pl[id] = { id });
  p.x = a[1]; p.y = a[2]; p.z = a[3]; p.yaw = a[4]; p.pitch = a[5]; p.hp = a[6]; p.maxHp = a[7]; p.slot = a[8]; p.dead = !!a[9]; p.car = a[10]; p.skin = a[11]; p.wskin = a[12];
}
function reconcileCars() {
  const claim = {};
  for (const id in NET.pl) { const p = NET.pl[id]; if (p.car >= 0 && playerCars[p.car]) claim[p.car] = +id; }
  playerCars.forEach((c, i) => {
    if (R.driving === c) return;
    if (claim[i] !== undefined) {
      const p = NET.pl[claim[i]]; if (!c.remote) { c.g.position.x = p.x; c.g.position.z = p.z; c.g.rotation.y = p.yaw; }
      c.remote = true; c.owner = claim[i]; c.tx = p.x; c.tz = p.z; c.tyaw = p.yaw;
    } else if (c.remote) { c.remote = false; c.owner = -1; }
  });
}
function buildSnapshot() {
  const pl = [myState()];
  for (const id in NET.pl) { const p = NET.pl[id]; pl.push([+id, p.x, p.y, p.z, p.yaw, p.pitch, p.hp, p.maxHp, p.slot, p.dead ? 1 : 0, p.car, p.skin, p.wskin]); }
  const mb = [];
  for (const m of mobs) {
    if (!m.alive || m.tower) continue;
    let sub = 0;
    if (m.kind === 'unit') sub = m.ukind; else if (m.kind === 'civ') sub = m.isTarget ? 1 : 0; else if (m.kind === 'cop') sub = m.gang ? 1 : 0;
    else if (m.kind === 'traffic') sub = m.ckind + '|' + m.col.getHex() + '|' + m.dir;
    mb.push([m.id, m.kind, m.team, r2(m.g.position.x), r2(m.g.position.z), r2(m.g.rotation.y), r1(m.hp), r1(m.maxHp), sub]);
  }
  const mk = [];
  for (const q of missions) { if (q.kind === 'drive') mk.push([q.pos.x, q.pos.z, 0xffee33]); else if ((q.kind === 'hit' || q.kind === 'chase') && q.target && q.target.alive) mk.push([r1(q.target.g.position.x), r1(q.target.g.position.z), 0x33eeff]); }
  return { t: 's', tu: turretLv.slice(), h: r2(R.hour), w: r2(S.wanted), tw: [r1(towers.blue.hp), towers.blue.maxHp, r1(towers.red.hp), towers.red.maxHp], ms: missions.map(missionLine), mk, pl, mb };
}
function createRemoteMob(e) {
  const [id, kind, team, x, z, ry, hp, maxHp, sub] = e; let m = null;
  if (NET.dead.has(id)) return null;
  if (kind === 'unit') m = spawnUnit(team, sub);
  else if (kind === 'civ') m = makeCivilian(x, z, sub ? { hp: maxHp, target: true, outfit: TARGET_OUTFIT } : {});
  else if (kind === 'cop') m = makeCop(x, z, !!sub);
  else if (kind === 'pcar') m = makePoliceCar(x, z);
  else if (kind === 'traffic') { const p = String(sub).split('|'); m = makeTraffic(x, z, +p[2], p[0], +p[1]); }
  if (!m) return null;
  m.id = id; m.remote = true; m.update = null; m.g.position.set(x, 0, z); m.g.rotation.y = ry; m.px = x; m.pz = z; m.tx = x; m.tz = z; m.try = ry;
  return m;
}
function syncBeams(mk) {
  const same = NET.beams.length === mk.length && NET.beams.every((b, i) => b.userData.c === mk[i][2]);
  if (!same) { for (const b of NET.beams) scene.remove(b); NET.beams = mk.map((e) => { const b = beam(e[0], e[1], e[2]); b.userData.c = e[2]; scene.add(b); return b; }); }
  NET.beams.forEach((b, i) => { b.position.x = mk[i][0]; b.position.z = mk[i][1]; });
}
function applySnapshot(m) {
  R.hour = m.h; S.wanted = m.w; NET.ms = m.ms; syncTurrets(m.tu);
  towers.blue.hp = m.tw[0]; towers.blue.maxHp = m.tw[1]; towers.red.hp = m.tw[2]; towers.red.maxHp = m.tw[3]; setBar(towers.blue); setBar(towers.red);
  syncBeams(m.mk);
  const seen = {};
  for (const a of m.pl) { seen[a[0]] = true; if (a[0] !== NET.myId) applyPlayerState(a[0], a); }
  for (const id of Object.keys(NET.pl)) if (!seen[id]) delete NET.pl[id];
  reconcileCars();
  const ids = new Set();
  for (const e of m.mb) {
    ids.add(e[0]); let mob = mobById(e[0]); if (!mob) mob = createRemoteMob(e); if (!mob) continue;
    mob.tx = e[3]; mob.tz = e[4]; mob.try = e[5]; mob.hp = e[6]; mob.maxHp = e[7]; setBar(mob);
  }
  for (const mob of mobs.slice()) if (mob.remote && mob.alive && !ids.has(mob.id)) removeMob(mob);
}
function remoteMobsLerp(dt) {
  const k = Math.min(1, dt * 12);
  for (const m of mobs) if (m.remote && m.alive) {
    const p = m.g.position; p.x += (m.tx - p.x) * k; p.z += (m.tz - p.z) * k;
    let d = m.try - m.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); m.g.rotation.y += d * Math.min(1, k * 1.5);
    if (m.fig) m.fig.animate(trackSpeed(m, dt), dt);
  }
}

/* ---------- аватары других игроков ---------- */
function makeLabel(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, 8, 256, 48); x.fillStyle = '#fff'; x.font = 'bold 30px sans-serif'; x.textAlign = 'center'; x.fillText(text, 128, 44);
  return new THREE.Mesh(new THREE.PlaneGeometry(1.8, .45), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true }));
}
function updateAvatars(dt) {
  for (const id of Object.keys(NET.av)) if (!NET.pl[id]) { const a = NET.av[id]; scene.remove(a.g); scene.remove(a.bar); scene.remove(a.label); delete NET.av[id]; }
  for (const id of Object.keys(NET.pl)) {
    const p = NET.pl[id]; if (+id === NET.myId || p.x === undefined) continue;
    let a = NET.av[id];
    if (!a) {
      const fig = makeHumanoid(Object.assign({ s: 1 }, SKINS[p.skin || 0].kw)), g = new THREE.Group(); g.add(fig.g); g.position.set(p.x, p.y, p.z); scene.add(g);
      const bar = makeBar(1.2), label = makeLabel(NET.names[id] || ('Игрок ' + id)); scene.add(bar); scene.add(label);
      a = NET.av[id] = { fig, g, bar, label, slot: -1, px: p.x, pz: p.z };
    }
    if (a.slot !== p.slot) { a.slot = p.slot; while (a.fig.mount.children.length) a.fig.mount.remove(a.fig.mount.children[0]); const nm = SLOTS[p.slot] || 'fists'; buildGun(a.fig.mount, nm, 1, WSKINS[p.wskin || 0].pal); a.fig.aim = nm !== 'fists'; }
    const k = Math.min(1, dt * 12), pos = a.g.position; pos.x += (p.x - pos.x) * k; pos.y += (p.y - pos.y) * k; pos.z += (p.z - pos.z) * k; a.g.rotation.y = p.yaw;
    a.fig.animate(Math.hypot(pos.x - a.px, pos.z - a.pz) / Math.max(dt, 1e-3), dt); a.px = pos.x; a.pz = pos.z;
    a.fig.g.rotation.x = p.dead ? -Math.PI / 2 : 0; a.fig.g.position.y = p.dead ? .25 : 0;
    const on = p.car < 0; a.g.visible = on; a.bar.visible = on; a.label.visible = on;
    setBar({ hp: p.hp, maxHp: p.maxHp, bar: a.bar });
    a.bar.position.set(pos.x, pos.y + 2.25, pos.z); a.label.position.set(pos.x, pos.y + 2.75, pos.z); a.bar.quaternion.copy(camera.quaternion); a.label.quaternion.copy(camera.quaternion);
  }
}

/* ---------- сетевой цикл ---------- */
function netTick(dt) {
  if (NET.role === 'host') {
    NET.snapT -= dt;
    if (NET.snapT <= 0) { NET.snapT = .08; reconcileCars(); netBroadcast(buildSnapshot()); }
  } else if (NET.role === 'guest') {
    NET.stT -= dt;
    if (NET.stT <= 0) {
      NET.stT = .066; netSendHost({ t: 'p', a: myState() });
      const ids = Object.keys(NET.hitBuf);
      if (ids.length) { netSendHost({ t: 'hit', h: ids.map((i) => [+i, Math.round(NET.hitBuf[i])]) }); NET.hitBuf = {}; }
    }
  }
}
function hostOnData(conn, m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'hello') {
    if (NET.started) { conn.send({ t: 'full', why: 'Игра уже началась' }); return; }
    if (NET.lobbyPlayers.length >= 4) { conn.send({ t: 'full', why: 'Комната заполнена (4/4)' }); return; }
    let id = 1; while (NET.lobbyPlayers.some((p) => p.id === id)) id++;
    conn.pid = id; NET.conns[id] = conn;
    NET.lobbyPlayers.push({ id, name: String(m.name || 'Игрок').slice(0, 12), ready: false, skin: m.skin | 0 });
    conn.send({ t: 'welcome', id }); syncNames(); broadcastLobby(); renderLobby(); return;
  }
  const pid = conn.pid; if (!pid) return;
  if (m.t === 'ready') { const p = NET.lobbyPlayers.find((q) => q.id === pid); if (p) { p.ready = !!m.v; broadcastLobby(); renderLobby(); } }
  else if (m.t === 'p' && NET.role === 'host' && Array.isArray(m.a)) applyPlayerState(pid, m.a);
  else if (m.t === 'hit' && NET.role === 'host') {
    for (const [id, d] of m.h || []) { const mob = mobById(id); if (mob && mob.alive && mob.team !== 'blue' && d > 0 && d < 2000) { R.actor = pid; hurtMob(mob, d, 'player'); R.actor = 0; } }
  } else if (m.t === 'boom' && NET.role === 'host') {
    R.actor = pid; NET.boomSkip = pid; R.lastShot = R.t; explode(new THREE.Vector3(m.x, m.y, m.z), Math.min(10, m.r), Math.min(400, m.d)); NET.boomSkip = undefined; R.actor = 0;
  } else if (m.t === 'fx') {
    if (m.k === 't') { tracer(new THREE.Vector3(...m.a), new THREE.Vector3(...m.b), !!m.r, m.d, true); R.lastShot = R.t; netBroadcast(m, pid); }
  } else if (m.t === 'car') {
    const c = playerCars[m.ci]; if (!c) return;
    if (m.on) { if ((c.owner === -1 || c.owner === pid) && R.driving !== c) c.owner = pid; else netSendTo(pid, { t: 'carno', ci: m.ci }); }
    else if (c.owner === pid) c.owner = -1;
  }
}
function hostOnClose(conn) {
  const id = conn.pid; if (!id) return;
  const p = NET.lobbyPlayers.find((q) => q.id === id);
  delete NET.conns[id]; delete NET.pl[id]; NET.lobbyPlayers = NET.lobbyPlayers.filter((q) => q.id !== id);
  for (const c of playerCars) if (c.owner === id) { c.owner = -1; c.remote = false; }
  if (NET.role === 'host' && p) msg('Игрок ' + p.name + ' вышел', 2.5);
  broadcastLobby(); renderLobby();
}
function guestOnData(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'welcome') { clearTimeout(NET.joinTimer); NET.myId = m.id; NET.lobbyRole = 'guest'; NET.lobbyMsg = 'Вы в комнате. Нажмите «Я готов».'; renderLobby(); }
  else if (m.t === 'full') { leaveLobby(); NET.lobbyMsg = m.why; renderLobby(); }
  else if (m.t === 'lobby') { NET.lobbyPlayers = m.players; NET.level = m.level; syncNames(); renderLobby(); }
  else if (m.t === 'start') guestStart(m);
  else if (m.t === 's' && NET.role === 'guest') applySnapshot(m);
  else if (m.t === 'dead') { NET.dead.add(m.id); const mob = mobById(m.id); if (mob) killMob(mob, null); }
  else if (m.t === 'hurt') hurtPlayer(m.d);
  else if (m.t === 'earn') S.santy += m.v * (1 + .1 * S.dup.cash);
  else if (m.t === 'carno') { if (R.driving && carIndex(R.driving) === m.ci) exitCar(); msg('Машину занял другой игрок', 2); }
  else if (m.t === 'fx') {
    if (m.k === 't') tracer(new THREE.Vector3(...m.a), new THREE.Vector3(...m.b), !!m.r, m.d, true);
    else if (m.k === 'boom') boom(new THREE.Vector3(m.x, m.y, m.z), m.r);
  } else if (m.t === 'boss') { bossReward(); } else if (m.t === 'end') { R.over = true; showEnd(finishGame(!!m.win)); }
}
function hostLost() { R.over = true; showEnd('Связь с хостом потеряна.\nВернитесь в меню и создайте комнату заново.'); }

/* ---------- лобби ---------- */
function genCode() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 5; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
function syncNames() { NET.names = {}; for (const p of NET.lobbyPlayers) NET.names[p.id] = p.name; }
function broadcastLobby() { netBroadcast({ t: 'lobby', players: NET.lobbyPlayers, level: NET.level }); }
function leaveLobby() {
  clearTimeout(NET.joinTimer);
  if (NET.peer) { try { NET.peer.destroy(); } catch (e) {} }
  NET.peer = null; NET.hostConn = null; NET.conns = {}; NET.lobbyRole = null; NET.lobbyPlayers = []; NET.code = ''; NET.myId = 0; NET.lobbyMsg = '';
}
function hostCreateRoom() {
  if (typeof Peer === 'undefined') { NET.lobbyMsg = 'Мультиплеер недоступен: не загрузилась библиотека PeerJS'; renderLobby(); return; }
  leaveLobby(); NET.code = genCode(); NET.lobbyMsg = 'Создаём комнату...'; renderLobby();
  const peer = new Peer('cw3d-' + NET.code, { debug: 0 }); NET.peer = peer;
  peer.on('open', () => { NET.lobbyRole = 'host'; NET.myId = 0; NET.level = Math.min(R.level, S.unlocked - 1); NET.lobbyPlayers = [{ id: 0, name: NAME, ready: true, skin: S.skin }]; NET.lobbyMsg = 'Комната создана. Отправьте код друзьям.'; syncNames(); renderLobby(); });
  peer.on('connection', (conn) => { conn.on('data', (m) => hostOnData(conn, m)); conn.on('close', () => hostOnClose(conn)); });
  peer.on('error', (e) => { if (e.type === 'unavailable-id') hostCreateRoom(); else { leaveLobby(); NET.lobbyMsg = 'Ошибка сети: ' + e.type; renderLobby(); } });
}
function joinRoom(code) {
  code = String(code || '').trim().toUpperCase();
  if (code.length < 4) { NET.lobbyMsg = 'Введите код комнаты'; renderLobby(); return; }
  if (typeof Peer === 'undefined') { NET.lobbyMsg = 'Мультиплеер недоступен: не загрузилась библиотека PeerJS'; renderLobby(); return; }
  leaveLobby(); NET.code = code; NET.lobbyMsg = 'Подключаемся...'; renderLobby();
  const peer = new Peer({ debug: 0 }); NET.peer = peer;
  const fail = (t) => { leaveLobby(); NET.lobbyMsg = t; renderLobby(); };
  peer.on('open', () => {
    const conn = peer.connect('cw3d-' + code, { reliable: true, serialization: 'json' }); NET.hostConn = conn;
    conn.on('open', () => conn.send({ t: 'hello', name: NAME, skin: S.skin }));
    conn.on('data', guestOnData);
    conn.on('close', () => { if (NET.role === 'guest') hostLost(); else if (NET.lobbyRole) fail('Хост закрыл комнату'); });
  });
  peer.on('error', (e) => fail(e.type === 'peer-unavailable' ? 'Комната не найдена' : 'Ошибка сети: ' + e.type));
  NET.joinTimer = setTimeout(() => { if (!NET.lobbyRole) fail('Не удалось подключиться (нет ответа)'); }, 15000);
}
function lobbyReady(v) { const p = NET.lobbyPlayers.find((q) => q.id === NET.myId); if (p) p.ready = v; netSendHost({ t: 'ready', v }); renderLobby(); }
function shareRoom() {
  const link = BOT_LINK ? BOT_LINK + (BOT_LINK.includes('?') ? '&' : '?') + 'startapp=' + NET.code : '';
  const text = 'Го играть в City Wars 3D! Код комнаты: ' + NET.code;
  const url = 'https://t.me/share/url?url=' + encodeURIComponent(link || (location.origin + location.pathname)) + '&text=' + encodeURIComponent(text);
  if (TG && TG.openTelegramLink) TG.openTelegramLink(url); else window.open(url, '_blank');
}
function hostStart() {
  if (NET.lobbyRole !== 'host' || NET.role === 'host') return;
  if (!NET.lobbyPlayers.every((p) => p.ready)) { NET.lobbyMsg = 'Не все игроки готовы'; renderLobby(); return; }
  NET.role = 'host'; NET.started = true; syncNames();
  P.pos.set(-4, 0, -100);
  chooseLevel(NET.level);
  netBroadcast({ t: 'start', level: NET.level, players: NET.lobbyPlayers });
}
function guestStart(m) {
  NET.role = 'guest'; NET.started = true; NET.lobbyPlayers = m.players; syncNames();
  R.level = m.level; D = DIFFS[m.level];
  for (const mob of mobs.slice()) if (!mob.tower) removeMob(mob);
  for (const q of missions.splice(0)) if (q.marker && q.marker.parent) q.marker.parent.remove(q.marker);
  timers.length = 0; towers.blue.update = null; towers.red.update = null;
  S.santy += 100 * S.dup.start; applyUpgrades(true);
  P.pos.set(-4 + NET.myId * 2.7, 0, -100);
  R.levelChosen = true; R.paused = false; hideAllMenus();
  msg('Кооператив! Защищайте башню вместе: ' + DIFFS[m.level].name, 5);
}

/* ---------- меню, лобби и алмазная прокачка ---------- */
function addRow(parent, label, fn) {
  const row = document.createElement('div'), b = document.createElement('button'); row.className = 'row'; b.textContent = label;
  if (fn) b.addEventListener('click', () => { sfx('click'); fn(); }); else b.className = 'dis';
  row.appendChild(b); parent.appendChild(row); return b;
}
function showOverlay(id) { for (const k of ['menu', 'levels', 'lobby', 'dia', 'ext']) $(k).style.display = k === id ? 'flex' : 'none'; }
function hideAllMenus() { showOverlay(''); }
function renderMenu() {
  const b = $('menuBody'); b.innerHTML = '';
  setHTML($('menuHead'), '<span style="color:#8fd7ff">Алмазы: <b>' + S.diamonds + '</b></span> &nbsp; <span style="color:#ffd54a">Санты: ' + Math.floor(S.santy) + '</span>');
  addRow(b, 'Одиночная игра', () => { renderLevels(); showOverlay('levels'); });
  addRow(b, 'Мультиплеер (до 4 игроков)', () => { renderLobby(); showOverlay('lobby'); });
  addRow(b, 'Алмазная прокачка', () => { renderDia(); showOverlay('dia'); });
  extMenuRows(b);
}
function renderLobby() {
  const b = $('lobbyBody'); b.innerHTML = '';
  const note = (t) => { if (t) { const d = document.createElement('div'); d.className = 'note'; d.textContent = t; b.appendChild(d); } };
  if (!NET.lobbyRole) {
    setHTML($('lobbyHead'), 'Мультиплеер: кооператив до 4 игроков');
    addRow(b, 'Создать комнату', hostCreateRoom);
    const inp = document.createElement('input'); inp.className = 'txt'; inp.maxLength = 8; inp.placeholder = 'Код комнаты'; inp.value = NET.pendingCode || ''; b.appendChild(inp);
    addRow(b, 'Войти по коду', () => joinRoom(inp.value)); note(NET.lobbyMsg);
    addRow(b, 'Назад', () => { leaveLobby(); renderMenu(); showOverlay('menu'); });
    return;
  }
  setHTML($('lobbyHead'), 'Комната: <b style="font-size:22px;color:#ffd54a">' + NET.code + '</b> &nbsp; Игроков: ' + NET.lobbyPlayers.length + '/4');
  NET.lobbyPlayers.forEach((p, i) => addRow(b, (i + 1) + '. ' + p.name + (p.id === 0 ? ' (хост)' : '') + (p.id === NET.myId ? ' (вы)' : '') + (p.ready ? '   ✓ готов' : '   ожидание'), null));
  addRow(b, 'Отправить код друзьям', shareRoom);
  if (NET.lobbyRole === 'host') {
    addRow(b, 'Уровень: ' + DIFFS[NET.level].name + ' (нажмите, чтобы сменить)', () => { NET.level = (NET.level + 1) % S.unlocked; broadcastLobby(); renderLobby(); });
    addRow(b, 'Начать игру', hostStart);
  } else {
    const me = NET.lobbyPlayers.find((p) => p.id === NET.myId);
    addRow(b, 'Уровень: ' + DIFFS[NET.level].name, null);
    addRow(b, me && me.ready ? 'Снять готовность' : 'Я готов', () => lobbyReady(!(me && me.ready)));
  }
  note(NET.lobbyMsg);
  addRow(b, 'Покинуть комнату', () => { leaveLobby(); renderLobby(); });
}
function buyDup(k) {
  const l = S.dup[k]; if (l >= MAX_LVL) return;
  const c = DUPS[k].costs[l];
  if (S.diamonds < c) { NET.diaNote = 'Не хватает алмазов'; renderDia(); return; }
  S.diamonds -= c; S.dup[k]++; NET.diaNote = 'Куплено: ' + DUPS[k].name; applyUpgrades(false); saveGame(); renderDia();
}
function exchangeDia() {
  if (S.santy < EXCHANGE) { NET.diaNote = 'Нужно ' + EXCHANGE + ' сантов'; renderDia(); return; }
  S.santy -= EXCHANGE; S.diamonds++; NET.diaNote = 'Обмен выполнен: +1 алмаз'; saveGame(); renderDia();
}
function renderDia() {
  const b = $('diaBody'); b.innerHTML = '';
  setHTML($('diaHead'), '<span style="color:#8fd7ff">Алмазы: <b>' + S.diamonds + '</b></span> &nbsp; <span style="color:#ffd54a">Санты: ' + Math.floor(S.santy) + '</span>' + (NET.diaNote ? '<div class="note">' + NET.diaNote + '</div>' : ''));
  for (const k of Object.keys(DUPS)) {
    const u = DUPS[k], l = S.dup[k];
    if (l >= MAX_LVL) addRow(b, u.name + ' МАКС. (' + u.desc + ')', null);
    else addRow(b, u.name + ' ' + l + '/' + MAX_LVL + ' (' + u.desc + ') - ' + u.costs[l] + ' алм.', () => buyDup(k));
  }
  addRow(b, 'Обмен: ' + EXCHANGE + ' сантов -> 1 алмаз', exchangeDia);
  addRow(b, 'Назад', () => { NET.diaNote = ''; renderMenu(); showOverlay('menu'); });
}

/* ======================= дополнения: звук, награды, боссы, оборона, посылки, погода ======================= */
const LEADERBOARD_URL = '';   // адрес воркера таблицы лидеров (cloudflare/leaderboard_worker.js); пусто = только личные рекорды
const UID = (() => {
  try { const u = TG && TG.initDataUnsafe && TG.initDataUnsafe.user; if (u && u.id) return String(u.id); } catch (e) {}
  let v = localStorage.getItem('cw3d_uid'); if (!v) { v = 'u' + Math.floor(Math.random() * 1e9); try { localStorage.setItem('cw3d_uid', v); } catch (e) {} } return v;
})();
const ext = { startT: null, tutShown: false, tutPage: 0, tutMenu: false, note: '', lastResult: '', title: '', fn: null, hapticT: 0, lbLevel: 0 };
UNIT_TYPES.boss = { name: 'Босс', cost: 0, hp: 3200, speed: 2.4, dmg: 55, range: 3.6, cd: 1.6, scale: 3.0, reward: 400, weapon: 'sword' };

/* ---------- звук (всё синтезируется на лету, без файлов) ---------- */
let AC = null, master = null, sfxGain = null, musicGain = null, noiseBuf = null, eng = null, rainSnd = null, musNext = 0, musStep = 0;
const sfxLast = {};
function audioInit() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
    AC = new Ctx(); master = AC.createGain(); master.gain.value = .8; master.connect(AC.destination);
    sfxGain = AC.createGain(); sfxGain.connect(master); musicGain = AC.createGain(); musicGain.connect(master);
    noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    applyAudioSettings();
  } catch (e) { AC = null; }
}
function applyAudioSettings() { if (!AC) return; sfxGain.gain.value = S.set.sfx; musicGain.gain.value = .35 * S.set.music; }
function tone(freq, dur, type, vol, slide, delay, out, at) {
  const t = (at === undefined ? AC.currentTime : at) + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(out || sfxGain); o.start(t); o.stop(t + dur + .02);
}
function noise(dur, vol, cut, delay) {
  const t = AC.currentTime + (delay || 0), s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = cut; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f); f.connect(g); g.connect(sfxGain); s.start(t); s.stop(t + dur + .02);
}
function sfx(name) {
  if (!AC || !S.set.sfx) return;
  const now = AC.currentTime, gap = { coin: .08, hit: .05, shot: .04, boom: .08 }[name] || .02;
  if (sfxLast[name] !== undefined && now - sfxLast[name] < gap) return; sfxLast[name] = now;
  if (name === 'shot') { noise(.09, .35, 3500); tone(220, .09, 'square', .12, -150); }
  else if (name === 'shotgun') { noise(.25, .5, 2500); tone(120, .2, 'sawtooth', .15, -80); }
  else if (name === 'sniper') { noise(.35, .5, 4500); tone(90, .35, 'sine', .35, -50); }
  else if (name === 'rpg') { noise(.5, .45, 1500); tone(200, .4, 'sawtooth', .12, -150); }
  else if (name === 'boom') { noise(.7, .7, 900); tone(110, .6, 'sine', .6, -85); }
  else if (name === 'coin') { tone(1318, .09, 'square', .06); tone(1760, .12, 'square', .06, 0, .07); }
  else if (name === 'hit') noise(.04, .22, 1800);
  else if (name === 'head') { tone(1500, .1, 'triangle', .25, -400); noise(.05, .3, 3000); }
  else if (name === 'hurt') tone(140, .18, 'sawtooth', .22, -60);
  else if (name === 'reload') { noise(.03, .3, 6000); noise(.04, .3, 5000, .25); }
  else if (name === 'door') tone(90, .12, 'square', .2, -30);
  else if (name === 'click') tone(900, .04, 'square', .08);
  else if (name === 'ach') [523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'triangle', .22, 0, i * .09));
  else if (name === 'siren') { tone(400, .5, 'sawtooth', .2, 400); tone(800, .5, 'sawtooth', .2, -400, .5); }
  else if (name === 'pickup') [660, 880, 1320].forEach((f, i) => tone(f, .12, 'sine', .25, 0, i * .07));
}
function haptic(kind) {
  if (!S.set.vib) return; const now = Date.now(); if (now - ext.hapticT < 70) return; ext.hapticT = now;
  try {
    if (TG && TG.HapticFeedback && TG.HapticFeedback.impactOccurred) TG.HapticFeedback.impactOccurred(kind);
    else if (navigator.vibrate) navigator.vibrate(kind === 'heavy' ? 40 : kind === 'medium' ? 20 : 8);
  } catch (e) {}
}
function engineUpdate() {
  if (!AC) return; const c = R.driving, on = !!c && !R.dead && !R.over && S.set.sfx > 0;
  if (on && !eng) { eng = { o: AC.createOscillator(), g: AC.createGain() }; eng.o.type = 'sawtooth'; eng.g.gain.value = 0; eng.o.connect(eng.g); eng.g.connect(sfxGain); eng.o.start(); }
  if (eng) { const v = on ? Math.abs(c.speed) : 0; eng.o.frequency.value = 45 + v * 6 + (c && c.kind === 'bike' ? 45 : 0); eng.g.gain.value = on ? .035 + Math.min(.07, v * .003) : 0; }
}
function rainSound(on) {
  if (!AC) return;
  if (on && !rainSnd) { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 2500; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(sfxGain); s.start(); rainSnd = { g }; }
  if (rainSnd) rainSnd.g.gain.value = on && S.set.sfx ? .09 : 0;
}
function silenceLoops() { if (eng) eng.g.gain.value = 0; if (rainSnd) rainSnd.g.gain.value = 0; }
function musicUpdate() {
  if (!AC || !S.set.music || !R.levelChosen) return;
  const now = AC.currentTime; if (musNext < now - .5) musNext = now;
  const ARP = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], f = (m) => 440 * Math.pow(2, (m - 69) / 12);
  while (musNext < now + .25) {
    const st = musStep % 32, chord = ARP[Math.floor(st / 8)];
    tone(f(chord[st % 3] + 12 * (st % 2)), .11, 'square', .07, 0, 0, musicGain, musNext);
    if (st % 4 === 0) tone(f(chord[0] - 24), .3, 'sine', .35, 0, 0, musicGain, musNext);
    if (st % 4 === 2) tone(150, .09, 'sine', .25, -100, 0, musicGain, musNext);
    musNext += .125; musStep++;
  }
}

/* ---------- достижения, ежедневная награда, рекорды ---------- */
const ACH = [
  { id: 'drive', name: 'Первая поездка', desc: 'Сядь за руль', stat: 'drives', goal: 1, dia: 1 },
  { id: 'kills100', name: 'Охотник', desc: 'Убей 100 врагов', stat: 'kills', goal: 100, dia: 3 },
  { id: 'kills500', name: 'Легенда', desc: 'Убей 500 врагов', stat: 'kills', goal: 500, dia: 8 },
  { id: 'heads25', name: 'Меткий глаз', desc: '25 хедшотов', stat: 'heads', goal: 25, dia: 3 },
  { id: 'win', name: 'Победитель', desc: 'Выиграй уровень', stat: 'wins', goal: 1, dia: 3 },
  { id: 'boss', name: 'Гроза боссов', desc: 'Победи босса', stat: 'bosses', goal: 1, dia: 5 },
  { id: 'drops5', name: 'Везунчик', desc: 'Подбери 5 посылок', stat: 'drops', goal: 5, dia: 2 },
  { id: 'rich', name: 'Богач', desc: 'Заработай 10000 сантов', stat: 'earned', goal: 10000, dia: 4 },
];
function bump(k, n = 1) {
  S.stats[k] = (S.stats[k] || 0) + n;
  for (const a of ACH) if (!S.ach[a.id] && S.stats[a.stat] >= a.goal) { S.ach[a.id] = true; S.diamonds += a.dia; msg('Достижение «' + a.name + '»  +' + a.dia + ' алмазов', 3.5); sfx('ach'); saveGame(); }
}
const dayStr = (d) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
function dailyInfo() {
  const today = dayStr(new Date()); if (S.daily.last === today) return null;
  const yesterday = dayStr(new Date(Date.now() - 864e5)), streak = S.daily.last === yesterday ? S.daily.streak + 1 : 1;
  return { streak, dia: Math.min(1 + Math.floor(streak / 2), 4), santy: 100 * Math.min(streak, 7) };
}
function claimDaily() {
  const i = dailyInfo(); if (!i) return;
  S.daily = { last: dayStr(new Date()), streak: i.streak }; S.diamonds += i.dia; S.santy += i.santy; sfx('ach'); saveGame();
}
const fmtTime = (s) => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
function recordWin() {
  const time = Math.max(1, Math.round(R.t - (ext.startT || 0))), r = S.records[R.level] || { best: 0, wins: 0 };
  r.wins++; if (!r.best || time < r.best) r.best = time; S.records[R.level] = r;
  ext.lastResult = 'Я прошёл уровень «' + DIFFS[R.level].name + '» в City Wars 3D за ' + fmtTime(time) + '! Сможешь быстрее?';
  if (LEADERBOARD_URL) fetch(LEADERBOARD_URL + '/score', { method: 'POST', body: JSON.stringify({ uid: UID, name: NAME, level: R.level, time }) }).catch(() => {});
}

/* ---------- Telegram: поделиться и пригласить ---------- */
function shareText(text, link) {
  const url = link || (location.origin + location.pathname);
  try {
    if (TG && TG.openTelegramLink) TG.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text));
    else if (navigator.share) navigator.share({ text, url });
    else if (navigator.clipboard) { navigator.clipboard.writeText(text + ' ' + url); msg('Скопировано', 2); }
  } catch (e) {}
}
function shareInvite() {
  if (BOT_LINK) shareText('Го в City Wars 3D! По моей ссылке тебе +5 алмазов', BOT_LINK + (BOT_LINK.includes('?') ? '&' : '?') + 'startapp=r_' + UID);
  else shareText('Го в City Wars 3D!');
}

/* ---------- окна: настройки, достижения, рекорды, обучение ---------- */
function note(b, t) { const d = document.createElement('div'); d.className = 'note'; d.textContent = t; b.appendChild(d); }
function openExt(title, fn) {
  ext.title = title; ext.fn = fn; const b = $('extBody'); b.innerHTML = ''; setHTML($('extHead'), title); fn(b);
  if (R.levelChosen) $('ext').style.display = 'flex'; else showOverlay('ext');
}
function closeExt() { if (R.levelChosen) $('ext').style.display = 'none'; else { renderMenu(); showOverlay('menu'); } }
function applySettings() {
  applyAudioSettings();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, [.75, 1, 1.5][S.set.quality])); resize();
}
function renderSettings(b) {
  const change = (fn) => () => { fn(); applySettings(); saveGame(); openExt('Настройки', renderSettings); };
  const onOff = (v) => (v ? 'вкл' : 'выкл'), SENS = [.5, .75, 1, 1.25, 1.5, 2];
  addRow(b, 'Звуки: ' + onOff(S.set.sfx), change(() => { S.set.sfx = S.set.sfx ? 0 : 1; if (!S.set.sfx) silenceLoops(); }));
  addRow(b, 'Музыка: ' + onOff(S.set.music), change(() => { S.set.music = S.set.music ? 0 : 1; }));
  addRow(b, 'Вибрация: ' + onOff(S.set.vib), change(() => { S.set.vib = S.set.vib ? 0 : 1; }));
  addRow(b, 'Графика: ' + ['низкая (быстрее)', 'средняя', 'высокая'][S.set.quality], change(() => { S.set.quality = (S.set.quality + 1) % 3; }));
  addRow(b, 'Чувствительность обзора: ' + Math.round(S.set.sens * 100) + '%', change(() => { S.set.sens = SENS[(SENS.indexOf(S.set.sens) + 1) % SENS.length]; }));
  addRow(b, 'Назад', closeExt);
}
function renderAch(b) {
  for (const a of ACH) addRow(b, (S.ach[a.id] ? '✓ ' : '') + a.name + ': ' + a.desc + ' (' + Math.min(Math.floor(S.stats[a.stat] || 0), a.goal) + '/' + a.goal + ')  +' + a.dia + ' алм.', null);
  addRow(b, 'Назад', closeExt);
}
function renderRecords(b) {
  DIFFS.forEach((d, i) => { const r = S.records[i]; addRow(b, d.name + ': ' + (r ? 'лучшее ' + fmtTime(r.best) + ', побед ' + r.wins : 'ещё не пройден'), null); });
  note(b, 'Убийств: ' + Math.floor(S.stats.kills) + ',  хедшотов: ' + Math.floor(S.stats.heads) + ',  боссов: ' + Math.floor(S.stats.bosses));
  if (LEADERBOARD_URL) addRow(b, 'Таблица лидеров: ' + DIFFS[ext.lbLevel].name, () => openExt('Лучшие игроки', renderTop));
  else note(b, 'Онлайн-таблица лидеров пока не подключена.');
  addRow(b, 'Назад', closeExt);
}
function renderTop(b) {
  note(b, 'Уровень: ' + DIFFS[ext.lbLevel].name + '. Загружаю...');
  fetch(LEADERBOARD_URL + '/top?level=' + ext.lbLevel).then((r) => r.json()).then((list) => {
    b.innerHTML = ''; note(b, 'Уровень: ' + DIFFS[ext.lbLevel].name);
    list.forEach((e, i) => addRow(b, (i + 1) + '. ' + e.name + ' - ' + fmtTime(e.time), null));
    addRow(b, 'Следующий уровень', () => { ext.lbLevel = (ext.lbLevel + 1) % DIFFS.length; openExt('Лучшие игроки', renderTop); }); addRow(b, 'Назад', closeExt);
  }).catch(() => { note(b, 'Не удалось загрузить'); addRow(b, 'Назад', closeExt); });
}
const TUT = [
  ['Цель', 'Защити синюю башню и уничтожь красную. Твои бойцы идут вперёд сами, помогай им.'],
  ['Управление', 'Левая половина экрана - джойстик, правая - обзор. Кнопки: огонь, прыжок, машина, граната, магазин. На компьютере: WASD, мышь, E, R, G, B.'],
  ['Оружие и транспорт', 'Оружие меняется в хотбаре внизу. Подойди к машине или мотоциклу и нажми кнопку машины.'],
  ['Награды', 'Санты тратятся в магазине (оружие, прокачка, турели). Алмазы дают за победы, достижения и ежедневные входы.'],
];
function renderTutorial(b) {
  const p = TUT[ext.tutPage]; setHTML($('extHead'), p[0] + ' (' + (ext.tutPage + 1) + '/' + TUT.length + ')'); note(b, p[1]);
  const last = ext.tutPage === TUT.length - 1;
  addRow(b, last ? 'Понятно, играем!' : 'Далее', () => {
    if (!last) { ext.tutPage++; b.innerHTML = ''; renderTutorial(b); return; }
    ext.tutPage = 0;
    if (ext.tutMenu) { ext.tutMenu = false; closeExt(); return; }
    S.tutDone = true; saveGame(); $('ext').style.display = 'none'; if (NET.role === 'solo') R.paused = false;
  });
}
function startTutorial() {
  ext.tutPage = 0; ext.tutMenu = false; if (NET.role === 'solo') R.paused = true;
  const b = $('extBody'); b.innerHTML = ''; renderTutorial(b); $('ext').style.display = 'flex';
}
function extMenuRows(b) {
  const di = dailyInfo();
  if (ext.note) note(b, ext.note);
  if (di) addRow(b, 'Ежедневная награда, день ' + di.streak + ' (+' + di.dia + ' алм. и +' + di.santy + ' сантов) - ЗАБРАТЬ', () => { claimDaily(); renderMenu(); });
  addRow(b, 'Достижения', () => openExt('Достижения', renderAch));
  addRow(b, 'Рекорды', () => openExt('Рекорды', renderRecords));
  addRow(b, 'Пригласить друга', shareInvite);
  addRow(b, 'Настройки', () => openExt('Настройки', renderSettings));
  addRow(b, 'Как играть', () => { ext.tutPage = 0; ext.tutMenu = true; openExt('Как играть', renderTutorial); });
}

/* ---------- босс и ночной рейд (считает хост) ---------- */
function bossAndRaid(m, dt) {
  if (!R.levelChosen) return;
  if (m.bossT === undefined) m.bossT = 150 * D.spawn;
  m.bossT -= dt;
  if (m.bossT <= 0 && !R.over && !units.some((u) => u.cfg === UNIT_TYPES.boss)) { m.bossT = 200 * D.spawn; spawnUnit('red', 'boss'); msg('БОСС ИДЁТ НА ТВОЮ БАШНЮ!', 3.5); sfx('siren'); haptic('heavy'); }
  const night = R.hour >= 22 || R.hour < 4;
  if (night && !m.raided) { m.raided = true; msg('НОЧНОЙ РЕЙД!', 3); sfx('siren'); for (let i = 0; i < 6; i++) spawnUnit('red', pick(['tank', 'rogue', 'rogue', 'archer'])); }
  if (!night) m.raided = false;
}
function bossReward() { S.diamonds += 3; bump('bosses'); msg('БОСС УНИЧТОЖЕН! +3 алмаза', 3); sfx('ach'); saveGame(); }
function bossDefeated(src) {
  if (src !== 'player' && src !== 'blue') return;
  earn(400); bossReward(); if (NET.role === 'host') netBroadcast({ t: 'boss' });
}

/* ---------- турели у своей башни ---------- */
const TURRET_SLOTS = [[-9, -98], [9, -98], [-14, -104], [14, -104], [-7, -90], [7, -90]];
let turretLv = S.turrets;
const turretObj = [];
function buildTurret(i) {
  if (turretObj[i]) { scene.remove(turretObj[i].g); turretObj[i] = null; }
  const lvl = turretLv[i]; if (!lvl) return;
  const g = new THREE.Group(), head = new THREE.Group(); box(g, 1.6, .8, 1.6, hsl(210, .3, .3), 0, .4, 0);
  head.position.y = 1.2; box(head, 1, .7, 1, hsl(210, .6, .5)); box(head, .25, .25, 1.5, hsl(0, 0, .15), 0, .05, .9);
  for (let k = 0; k < lvl; k++) box(g, .25, .25, .12, hsl(50, 1, .6), -.4 + k * .4, .85, .82);
  g.add(head); g.position.set(TURRET_SLOTS[i][0], 0, TURRET_SLOTS[i][1]); scene.add(g); turretObj[i] = { g, head, cd: rnd(0, .5) };
}
function syncTurrets(levels) {
  if (!levels) return; if (turretLv === S.turrets) { turretLv = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < 6; i++) buildTurret(i); }
  for (let i = 0; i < 6; i++) if (turretLv[i] !== levels[i]) { turretLv[i] = levels[i]; buildTurret(i); }
}
function turretsUpdate(dt) {
  turretObj.forEach((t, i) => {
    if (!t) return; t.cd -= dt;
    let tgt = null, best = 28;
    for (const u of units) if (u.team === 'red' && u.alive) { const d = dist2(t.g.position, u.g.position); if (d < best) { best = d; tgt = u; } }
    if (!tgt) return;
    t.head.rotation.y = Math.atan2(tgt.g.position.x - t.g.position.x, tgt.g.position.z - t.g.position.z);
    if (t.cd <= 0) {
      t.cd = .6; tracer(new THREE.Vector3(t.g.position.x, 1.3, t.g.position.z), new THREE.Vector3(tgt.g.position.x, 1, tgt.g.position.z), false, .08);
      hurtMob(tgt, 8 + 7 * turretLv[i], 'blue');
    }
  });
}
function buyTurret(i) {
  const l = S.turrets[i]; if (l >= 3 || !pay(l ? 200 * l : 150)) return;
  S.turrets[i] = l + 1; buildTurret(i); sfx('door'); saveGame();
}
function defenseRows(rows) {
  if (NET.role === 'guest') { rows.push(['Турели строит хост комнаты', null]); return; }
  TURRET_SLOTS.forEach((p, i) => {
    const l = S.turrets[i];
    if (!l) rows.push(['Построить турель №' + (i + 1) + ' - 150', () => buyTurret(i)]);
    else if (l >= 3) rows.push(['Турель №' + (i + 1) + ' (ур. 3, макс.)', null]);
    else rows.push(['Улучшить турель №' + (i + 1) + ' до ур. ' + (l + 1) + ' - ' + 200 * l, () => buyTurret(i)]);
  });
}

/* ---------- мотоцикл ---------- */
function buildBike(cfg, g, col) {
  for (const z of [-.8, .8]) { box(g, .18, .8, .8, hsl(0, 0, .07), 0, .4, z); box(g, .22, .35, .35, hsl(0, 0, .6), 0, .4, z); }
  const body = box(g, .45, .35, 1.5, col, 0, .78, 0); box(g, .4, .2, .5, hsl(0, 0, .1), 0, 1.02, -.35);
  box(g, .9, .08, .08, hsl(0, 0, .2), 0, 1.3, .6); box(g, .1, .6, .1, hsl(0, 0, .5), 0, 1.0, .65); box(g, .22, .16, .1, hsl(55, 1, .6), 0, 1.05, .82);
  return { g, body, cfg };
}

/* ---------- новые задания: погоня, оборона, посылки ---------- */
function extMission(q) {
  if (q.kind === 'chase') { q.reward = 220; q.title = 'Догони угонщика'; q.timeLeft = 60; spawnThief(q); return true; }
  if (q.kind === 'defend') { q.reward = 260; q.title = 'Удержи башню (потери < 300)'; q.timeLeft = 90; q.hp0 = towers.blue.hp; return true; }
  if (q.kind === 'drops') { q.goal = 2; q.reward = 150; q.title = 'Подбери посылки'; return true; }
  return false;
}
function extMissionLine(q) {
  if (q.kind === 'chase') { const t = q.target; return q.title + ' (' + (t && t.alive ? Math.round(dist2(playerPos(), t.g.position)) : 0) + ' м, ' + Math.max(0, Math.ceil(q.timeLeft)) + ' с) +' + q.reward; }
  if (q.kind === 'defend') return q.title + ': ' + Math.max(0, Math.ceil(q.timeLeft)) + ' с +' + q.reward;
  return '';
}
function spawnThief(q) {
  const m = makeTraffic(3, clamp(playerPos().z + 35, -90, 70), 1, 'sport', 0xff2222);
  m.thief = true; m.hp = m.maxHp = 170; setBar(m); m.onHit = null; q.target = m;
  m.marker = beam(0, 0, 0xff5533); m.marker.position.set(0, 45, 0); m.g.add(m.marker);
  m.update = (dt) => { m.sp += (14 - m.sp) * Math.min(1, dt); m.g.position.z += m.sp * dt; m.g.position.x = 3 + Math.sin(R.t * 2) * 1.2; };
  m.onDeath = (src) => { if (m.marker) m.g.remove(m.marker); if (src === 'player' || src === 'blue') completeMission(q); else failMission(q, 'Угонщик ушёл'); };
}
function failMission(q, why) {
  const i = missions.indexOf(q); if (i < 0) return; missions.splice(i, 1);
  if (q.target && q.target.alive) removeMob(q.target); msg(why + ' - задание провалено', 2.5); later(newMission, 3);
}
function missionsExt(dt) {
  for (const q of missions.slice()) {
    if (q.kind === 'chase') { q.timeLeft -= dt; const t = q.target; if (t && t.alive && (q.timeLeft <= 0 || t.g.position.z > HALF_Z - 6)) failMission(q, 'Угонщик скрылся'); }
    else if (q.kind === 'defend') { q.timeLeft -= dt; if (q.hp0 - towers.blue.hp >= 300) failMission(q, 'Башне досталось слишком сильно'); else if (q.timeLeft <= 0) completeMission(q); }
  }
}

/* ---------- воздушные посылки (свои у каждого игрока) ---------- */
const drops = []; let dropT = 45;
function spawnDrop() {
  const pp = playerPos(); let x = 0, z = 0, ok = false;
  for (let k = 0; k < 20 && !ok; k++) { const a = rnd(0, 6.28), r = rnd(18, 50); x = clamp(pp.x + Math.cos(a) * r, -HALF_X + 3, HALF_X - 3); z = clamp(pp.z + Math.sin(a) * r, -HALF_Z + 6, HALF_Z - 6); ok = !inSolid(x, z); }
  if (!ok) return null;
  const g = new THREE.Group(); box(g, 1.4, 1.1, 1.4, hsl(28, .6, .35), 0, .55, 0); box(g, 1.5, .16, 1.5, hsl(50, .9, .6), 0, 1.12, 0);
  const chute = sph(g, 4, hsl(0, .8, .55), 0, 4.5, 0);
  const lamp = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0xffee33, transparent: true, opacity: .4 })); lamp.scale.set(.5, 60, .5); lamp.position.y = 31; g.add(lamp);
  g.position.set(x, 60, z); scene.add(g); const d = { g, chute, x, z, y: 60, landed: false, life: 90 }; drops.push(d);
  msg('Воздушная посылка! Ищи жёлтый луч', 3); sfx('pickup'); return d;
}
function pickupDrop() {
  const r = Math.random(); sfx('pickup'); haptic('medium'); bump('drops'); missionEvent('drops');
  if (r < .35) { for (const n of S.owned) if (WEAPONS[n]) S.ammo[n].reserve = WEAPONS[n].mag * 5; S.grenades = GRENADE_MAX; msg('Посылка: патроны и гранаты!', 2.5); }
  else if (r < .68) { const v = rint(200, 500); S.santy += v; msg('Посылка: +' + v + ' сантов', 2.5); }
  else if (r < .9) { S.hp = S.maxHp; msg('Посылка: здоровье восстановлено!', 2.5); }
  else { S.diamonds += 1; msg('Посылка: +1 алмаз!', 2.5); }
}
function dropsUpdate(dt) {
  dropT -= dt; if (dropT <= 0 && !R.over) { dropT = rnd(60, 100); if (drops.length < 2) spawnDrop(); }
  const pp = playerPos();
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    if (!d.landed) { d.y = Math.max(0, d.y - 9 * dt); d.g.position.y = d.y; if (d.y === 0) { d.landed = true; d.g.remove(d.chute); } }
    else d.life -= dt;
    if (d.landed && !R.dead && dist2(pp, d) < 3.4) { pickupDrop(); scene.remove(d.g); drops.splice(i, 1); }
    else if (d.life <= 0) { scene.remove(d.g); drops.splice(i, 1); }
  }
}

/* ---------- погода: ясно, дождь, туман ---------- */
const RAIN_N = 700, rainArr = new Float32Array(RAIN_N * 3), rainGeo = new THREE.BufferGeometry();
for (let i = 0; i < RAIN_N; i++) { rainArr[i * 3] = rnd(-30, 30); rainArr[i * 3 + 1] = rnd(0, 25); rainArr[i * 3 + 2] = rnd(-30, 30); }
rainGeo.setAttribute('position', new THREE.Float32BufferAttribute(rainArr, 3));
const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xaabbdd, size: 2.2, sizeAttenuation: false, transparent: true, opacity: .55 }));
rain.visible = false; rain.frustumCulled = false; scene.add(rain);
const WEATHER = { state: 'clear', t: 70 };
function weatherUpdate(dt) {
  WEATHER.t -= dt;
  if (WEATHER.t <= 0) { WEATHER.state = pick(['clear', 'clear', 'rain', 'fog']); WEATHER.t = rnd(50, 100); if (WEATHER.state === 'rain') msg('Начался дождь', 2); if (WEATHER.state === 'fog') msg('Опустился туман', 2); }
  let near = 110, far = [200, 300, 420][S.set.quality];
  if (WEATHER.state === 'rain') { near = 50; far = Math.min(far, 210); }
  if (WEATHER.state === 'fog') { near = 15; far = Math.min(far, 120); }
  const f = scene.fog; if (f && f.far !== undefined) { const k = Math.min(1, dt * .8); f.near += (near - f.near) * k; f.far += (far - f.far) * k; }
  const wet = WEATHER.state === 'rain'; rain.visible = wet; rainSound(wet && !R.over);
  if (!wet) return;
  rain.position.set(camera.position.x, 0, camera.position.z);
  const attr = rainGeo.attributes && rainGeo.attributes.position, a = attr ? attr.array : rainArr;
  for (let i = 0; i < RAIN_N; i++) { a[i * 3 + 1] -= 32 * dt; if (a[i * 3 + 1] < 0) a[i * 3 + 1] += 25; }
  if (attr) attr.needsUpdate = true;
}

/* ---------- общий цикл дополнений ---------- */
function extUpdate(dt) {
  if (!R.levelChosen) return;
  if (ext.startT === null) ext.startT = R.t;
  if (!ext.tutShown && !S.tutDone) { ext.tutShown = true; startTutorial(); }
  weatherUpdate(dt); dropsUpdate(dt); engineUpdate(); musicUpdate();
  if (NET.role !== 'guest') { missionsExt(dt); turretsUpdate(dt); }
}
function extInit() {
  applySettings();
  for (let i = 0; i < 6; i++) buildTurret(i);
  ['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, audioInit));
  $('pSettings').addEventListener('click', () => openExt('Настройки', renderSettings));
  $('endShare').addEventListener('click', () => shareText(ext.lastResult || 'Играю в City Wars 3D - присоединяйся!'));
  if (START_PARAM.indexOf('r_') === 0 && !S.refClaimed && START_PARAM !== 'r_' + UID) { S.refClaimed = true; S.diamonds += 5; ext.note = 'Бонус за приглашение: +5 алмазов!'; saveGame(); }
}

/* ======================= старт ======================= */
makeTower('blue'); makeTower('red');
makePlayerCar(4, -96, 'sedan', hsl(8, .9, .5), 0); makePlayerCar(-4, -88, 'suv', hsl(130, .7, .35), 0);
makePlayerCar(5, -30, 'sport', hsl(50, .9, .55), 0); makePlayerCar(-5, 40, 'truck', hsl(210, .8, .45), Math.PI);
makePlayerCar(-7, -94, 'bike', hsl(0, .9, .5), 0);
makePlayerFig(); applyUpgrades(true);
for (let i = 0; i < 16; i++) spawnCivilian();
for (let i = 0; i < 6; i++) spawnTraffic();
for (let i = 0; i < 3; i++) newMission();
extInit(); renderMenu(); showOverlay('menu');
if (START_PARAM && /^[A-Za-z0-9]{4,8}$/.test(START_PARAM)) { NET.pendingCode = START_PARAM.toUpperCase(); renderLobby(); showOverlay('lobby'); joinRoom(NET.pendingCode); }
$('endBtn').addEventListener('click', () => location.reload());
window.__cw = { sfx, audioInit, bump, claimDaily, dailyInfo, buyTurret, turretsUpdate, turretObj, spawnDrop, drops, spawnUnit, ext, openExt, closeExt, renderSettings, renderAch, renderRecords, WEATHER, weatherUpdate, bossDefeated, UNIT_TYPES, NET, hostCreateRoom, joinRoom, lobbyReady, hostStart, renderLobby, renderDia, renderMenu, buyDup, exchangeDia, finishGame, nearestP, applySnapshot, buildSnapshot, chooseLevel, DIFFS, endGame, stick, keys, S, R, P, mobs, units, missions, step, towers, playerCars, input, selectSlot, equipGrenade, fire, enterCar, exitCar, hurtPlayer, buyWeapon, buyUpgrade, buyIncome, buySkin, buyWskin, renderShop, setMenu, setPause, saveGame, loadGame, killMob, hurtMob, makeCivilian, spawnUnit, completeMission, createMission, missionEvent };
requestAnimationFrame(frame);
