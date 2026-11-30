// Bertahan di Nusantara — boot dan loop permainan.
// Layar: title, play, choice (kartu), report (laporan malam), map,
// paused, over, win. ?shot=<nama>&seed=1 menggelar adegan screenshot
// deterministik dan menandai window.__shotReady.
import { CONFIG, DAILY_GOALS, RECIPES, THREATS } from './config.js';
import { makeRandom } from './random.js';
import { createWorld, countStructures, isOnLand, nearestNode, nearestStructure, placeStructure, NODE_YIELDS } from './world.js';
import { createPlayer, spawnBoar, spawnMakhluk, spawnFloatText, spawnParticles, updateParticles, updateThreat } from './entities.js';
import { addResource, applyUpgrade, canAfford, drawChoiceCards, payCost, recipeByKey } from './craft.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_CHOICE, SCREEN_MAP, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_REPORT, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { applyShot } from './shots.js';
import { sfx } from './audio.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');

function createGame(seedValue) {
  const rng = makeRandom(seedValue);
  const world = createWorld(seedValue);
  const player = createPlayer(CONFIG.islandX, CONFIG.islandY + 120);
  const game = {
    seed: seedValue,
    rng,
    world,
    player,
    screen: SCREEN_TITLE,
    day: 1,
    dayTime: 0.12,
    time: 0,
    isNight: false,
    weather: 'cerah',
    weatherTimer: 30,
    suhu: 31,
    shipKm: CONFIG.shipStartKm,
    score: 0,
    inv: { kayu: 0, batu: 0, makanan: 2, serat: 0 },
    inventoryCap: CONFIG.inventoryCap,
    threats: [],
    particles: [],
    upgrades: {},
    ownedUpgrades: [],
    choiceCards: null,
    choiceShownToday: false,
    nightReport: null,
    nightEvents: { attacks: 0, damage: 0, pondokDamage: 0, trapYield: 0, jaringYield: 0, starved: 0, storm: false },
    log: ['Terdampar di Pulau Utama. Kumpulkan kayu & makanan!', 'Kapal penyelamat datang fajar Hari ke-7.'],
    camera: { x: 0, y: 0 },
    goal: DAILY_GOALS[0],
    goalProgress: 0,
    goalProgressText: '0/8',
    goalDone: false,
    goalBonusGiven: false,
    threatSummary: 'Belum ada ancaman',
    hintNode: null,
    hasTombak: false,
    hasObor: false,
    stats: { gathered: 0, built: 0, babi: 0, makhluk: 0, kayuGathered: 0, makananGathered: 0, nights: 0 },
    boarTimer: 8,
    makhlukTimer: 4,
    ui: { buildButtons: [], choiceCards: [] },
    get clockText() {
      const hours = 6 + this.dayTime * 24;
      const hh = Math.floor(hours) % 24;
      const mm = Math.floor((hours % 1) * 60);
      return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    },
    canAffordRecipe(recipe) { return canAfford(this.inv, recipe.cost); },
  };
  return game;
}

let game = createGame(seed);
const renderer = createRenderer(canvas);

function announce(message) {
  statusEl.textContent = message;
}

function addLog(game, message) {
  game.log.push(message);
  if (game.log.length > 6) game.log.shift();
}

// ---- tujuan hari ----
function updateGoal(game) {
  const goal = DAILY_GOALS[Math.min(game.day, 7) - 1];
  game.goal = goal;
  let progress = 0;
  let target = 1;
  let text = '0/1';
  if (goal.target.kayu) { progress = game.stats.kayuGathered; target = goal.target.kayu; text = `${Math.min(progress, target)}/${target} kayu`; }
  else if (goal.target.api) { progress = countStructures(game.world, 'api'); target = 1; text = `${progress}/1 api`; }
  else if (goal.target.pondok) { progress = countStructures(game.world, 'pondok'); target = 1; text = `${progress}/1 pondok`; }
  else if (goal.target.babi) { progress = game.stats.babi; target = 2; text = `${progress}/2 babi`; }
  else if (goal.target.makanan) { progress = game.stats.makananGathered; target = 12; text = `${Math.min(progress, target)}/12 makanan`; }
  else if (goal.target.perangkap) { progress = countStructures(game.world, 'perangkap'); target = 2; text = `${progress}/2 perangkap`; }
  else { progress = game.dayTime; target = 1; text = 'bertahan…'; }
  game.goalProgress = target === 0 ? 0 : progress / target;
  game.goalProgressText = text;
  game.goalDone = progress >= target;
  if (game.goalDone && !game.goalBonusGiven) {
    game.goalBonusGiven = true;
    game.score += 100;
    addLog(game, `Tujuan Hari ${game.day} selesai! +100 skor.`);
    sfx.build();
  }
}

// ---- cuaca ----
function rollWeather(game) {
  const r = game.rng();
  if (r < 0.55) game.weather = 'cerah';
  else if (r < 0.75) game.weather = 'mendung';
  else if (r < 0.9) game.weather = 'hujan';
  else { game.weather = 'badai'; game.nightEvents.storm = true; }
  game.weatherTimer = 25 + game.rng() * 20;
}

// ---- laporan malam (why-it-broke versi survival) ----
function buildNightReport(game) {
  const ev = game.nightEvents;
  const rows = [];
  const why = [];
  if (ev.trapYield > 0) rows.push({ text: `Perangkap menangkap makanan`, value: `+${ev.trapYield}`, good: true });
  if (ev.jaringYield > 0) rows.push({ text: `Jaring ikan dari laut`, value: `+${ev.jaringYield}`, good: true });
  const fires = countStructures(game.world, 'api');
  if (fires > 0) rows.push({ text: `${fires} api unggun tetap menyala semalaman`, value: 'HANGAT ✓', good: true });
  else rows.push({ text: 'Tidak ada api unggun — malam gelap gulita', value: 'DINGIN', good: false });
  if (ev.attacks > 0) rows.push({ text: `Diserang ${ev.attacks}x oleh makhluk malam`, value: `HP -${ev.damage}`, good: false });
  if (ev.pondokDamage > 0) rows.push({ text: `Pondok rusak diterpa badai`, value: `-${ev.pondokDamage}%`, good: false });
  if (ev.starved > 0) rows.push({ text: `Lapar menggerogoti semalaman`, value: `HP -${ev.starved}`, good: false });
  if (rows.length === 0) rows.push({ text: 'Malam tenang. Tidak ada yang rusak.', value: 'AMAN ✓', good: true });
  if (ev.attacks > 0) why.push('Makhluk kabut datang karena tidak ada api di dekatmu — bangun api unggun.');
  if (ev.pondokDamage > 0) why.push('Badai tropis pukul 02:00 merusak pondok — perbaiki dengan 5 kayu.');
  if (ev.starved > 0) why.push('Kamu tidur dengan perut kosong — makan sebelum malam.');
  if (ev.trapYield > 0) why.push('Perangkap bekerja: pasang lebih banyak sebelum senja.');
  if (why.length === 0) why.push('Semua sistem bekerja. Pertahankan ritme ini sampai kapal datang.');
  return { fromDay: game.day - 1, toDay: game.day, rows, why };
}

// ---- fajar: hari baru ----
function dawn(game) {
  game.stats.nights += 1;
  // Hasil perangkap + jaring.
  const traps = countStructures(game.world, 'perangkap');
  const trapYield = traps * 2;
  if (trapYield > 0) addResource(game, 'makanan', trapYield);
  game.nightEvents.trapYield = trapYield;
  const jaringYield = game.upgrades.jaring ? 3 : 0;
  if (jaringYield > 0) addResource(game, 'makanan', jaringYield);
  game.nightEvents.jaringYield = jaringYield;
  // Node tumbuh lagi.
  for (const node of game.world.nodes) {
    if (node.amount <= 0) { node.amount = node.maxAmount; node.respawn = 0; }
  }
  game.nightReport = buildNightReport(game);
  game.nightEvents = { attacks: 0, damage: 0, pondokDamage: 0, trapYield: 0, jaringYield: 0, starved: 0, storm: false };
  game.choiceShownToday = false;
  game.goalBonusGiven = false;
  game.threats = game.threats.filter((t) => t.kind === 'babi');
  if (game.day >= CONFIG.rescueDay) {
    game.shipKm = 0;
    game.screen = SCREEN_WIN;
    sfx.win();
    announce('Terselamatkan! Kapal datang.');
    return;
  }
  game.screen = SCREEN_REPORT;
  sfx.dawn();
  announce(`Fajar Hari ke-${game.day}.`);
}

// Posisi mouse dalam koordinat logis 1280x720 (HUD digambar di sana).
function logicalMouse(game) {
  const v = renderer.view();
  return {
    x: (game.input.mouseX - v.x) / v.scale,
    y: (game.input.mouseY - v.y) / v.scale,
  };
}

// ---- membangun ----
function tryBuild(game, key) {
  const recipe = recipeByKey(key);
  if (!recipe) return;
  if (!canAfford(game.inv, recipe.cost)) {
    addLog(game, `Bahan kurang untuk ${recipe.name}!`);
    return;
  }
  const p = game.player;
  // Tempatkan di posisi mouse (bila dekat pemain) atau di depan pemain.
  let bx = p.x + p.facing * 60;
  let by = p.y + 30;
  const lm = logicalMouse(game);
  const wx = game.camera.x + lm.x;
  const wy = game.camera.y + lm.y;
  if (Math.hypot(wx - p.x, wy - p.y) < 240 && isOnLand(wx, wy)) { bx = wx; by = wy; }
  if (key === 'tombak') {
    payCost(game.inv, recipe.cost);
    game.hasTombak = true;
    game.stats.built += 1;
    game.score += 50;
    addLog(game, 'Tombak dibuat! Serangan +8 kerusakan.');
    spawnParticles(game.particles, p.x, p.y - 20, 'daun', 8);
    sfx.build();
    return;
  }
  if (key === 'obor') {
    payCost(game.inv, recipe.cost);
    game.hasObor = true;
    game.stats.built += 1;
    game.score += 50;
    addLog(game, 'Obor dibuat! Radius cahaya +90.');
    sfx.build();
    return;
  }
  const s = placeStructure(game.world, key, bx, by);
  if (!s) { addLog(game, 'Tidak bisa membangun di laut!'); return; }
  payCost(game.inv, recipe.cost);
  game.stats.built += 1;
  game.score += 50;
  addLog(game, `${recipe.name} dibangun! +50 skor.`);
  spawnParticles(game.particles, bx, by - 10, 'daun', 10);
  sfx.build();
}

// ---- menyerang ----
function tryAttack(game) {
  const p = game.player;
  if (p.attackCooldown > 0) return;
  p.attackCooldown = 0.45;
  p.swing = 0.25;
  const dmg = 8 + (game.hasTombak ? 8 : 0);
  let hitAny = false;
  for (let i = game.threats.length - 1; i >= 0; i--) {
    const t = game.threats[i];
    if (Math.hypot(t.x - p.x, t.y - p.y) < 78) {
      t.hp -= dmg;
      t.flash = 0.2;
      const dx = t.x - p.x, dy = t.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      t.x += (dx / d) * 26; t.y += (dy / d) * 26;
      spawnParticles(game.particles, t.x, t.y - 10, 'api', 8);
      spawnFloatText(game.particles, t.x, t.y - 40, `-${dmg}`, '#ffd166');
      sfx.hit();
      hitAny = true;
      if (t.hp <= 0) {
        game.threats.splice(i, 1);
        if (t.kind === 'babi') {
          game.stats.babi += 1;
          addResource(game, 'makanan', 3);
          game.score += 100;
          addLog(game, 'Babi hutan dikalahkan! +3 makanan, +100 skor.');
        } else {
          game.stats.makhluk += 1;
          addResource(game, 'serat', 2);
          game.score += 120;
          addLog(game, 'Makhluk kabut diusir! +2 serat, +120 skor.');
        }
        spawnParticles(game.particles, t.x, t.y, 'daun', 16);
      }
    }
  }
  if (!hitAny) sfx.hit();
}

// ---- mengumpulkan ----
function tryGather(game, dt) {
  const p = game.player;
  const node = nearestNode(game.world, p.x, p.y, 95);
  if (!node) { p.gatherTarget = null; p.gatherProgress = 0; return; }
  p.gatherTarget = node;
  const speed = game.upgrades.kapak ? 2 : 1;
  p.gatherProgress += (dt / CONFIG.gatherSeconds) * speed;
  if (Math.random() < dt * 6) spawnParticles(game.particles, node.x, node.y - 30, 'daun', 1);
  if (p.gatherProgress >= 1) {
    p.gatherProgress = 0;
    node.amount -= 1;
    const yields = NODE_YIELDS[node.kind];
    for (const [key, amount] of Object.entries(yields)) {
      const bonus = key === 'kayu' && game.upgrades.kapak ? 1 : 0;
      const got = addResource(game, key, amount + bonus);
      if (got > 0) {
        spawnFloatText(game.particles, node.x, node.y - 60, `+${got} ${key.toUpperCase()}`, '#ffd166');
        if (key === 'kayu') game.stats.kayuGathered += got;
        if (key === 'makanan') game.stats.makananGathered += got;
        game.stats.gathered += got;
        game.score += got * 10;
      }
    }
    sfx.chop();
    if (node.amount <= 0) addLog(game, `${node.kind} habis — tumbuh lagi besok.`);
  }
}

// ---- makan ----
function tryEat(game) {
  if ((game.inv.makanan || 0) <= 0) { addLog(game, 'Tidak ada makanan! Cari buah di semak.'); return; }
  game.inv.makanan -= 1;
  game.player.hunger = Math.min(CONFIG.maxHunger, game.player.hunger + 25);
  game.player.hp = Math.min(CONFIG.maxHp, game.player.hp + 5);
  addLog(game, 'Makan buah kelapa. Lapar +25, HP +5.');
  sfx.eat();
}

// ---- satu langkah simulasi ----
function stepGame(game, dt) {
  const p = game.player;
  game.time += dt;
  const prevDayTime = game.dayTime;
  game.dayTime += dt / CONFIG.dayLengthSeconds;

  // Senja: kartu pilihan muncul sekali sehari.
  if (!game.choiceShownToday && prevDayTime < 0.45 && game.dayTime >= 0.45) {
    game.choiceShownToday = true;
    game.choiceCards = drawChoiceCards(game.rng, game.ownedUpgrades);
    game.screen = SCREEN_CHOICE;
    sfx.card();
    announce('Senja tiba. Pilih 1 dari 3 kartu.');
  }
  // Malam tiba: makhluk kabut muncul.
  if (prevDayTime < 0.5 && game.dayTime >= 0.5) {
    game.isNight = true;
    sfx.night();
    addLog(game, 'Malam tiba. Makhluk kabut berkeliaran…');
  }
  if (game.dayTime >= 1) {
    game.dayTime -= 1;
    game.day += 1;
    game.shipKm = Math.max(0, CONFIG.shipStartKm - (game.day - 1) * CONFIG.shipKmPerDay);
    game.isNight = false;
    dawn(game);
    return;
  }
  game.isNight = game.dayTime >= 0.5;

  // Suhu: 31°C siang, 24°C malam, -3°C saat badai.
  game.suhu = Math.round((game.isNight ? 24 : 31) - (game.weather === 'badai' ? 3 : 0) - (game.dayTime >= 0.42 && game.dayTime < 0.55 ? 3 : 0));

  // Cuaca berganti.
  game.weatherTimer -= dt;
  if (game.weatherTimer <= 0) rollWeather(game);

  // Gerak pemain.
  const input = game.input;
  const mx = input.moveX();
  const my = input.moveY();
  const moving = mx !== 0 || my !== 0;
  p.moving = moving;
  const speed = CONFIG.walkSpeed * (game.upgrades.sepatu ? 1.25 : 1) * (p.energy < 20 ? 0.6 : 1);
  if (moving) {
    const len = Math.hypot(mx, my);
    const nx = p.x + (mx / len) * speed * dt;
    const ny = p.y + (my / len) * speed * dt;
    if (isOnLand(nx, p.y)) p.x = nx;
    if (isOnLand(p.x, ny)) p.y = ny;
    p.facing = mx !== 0 ? Math.sign(mx) : p.facing;
    p.energy = Math.max(0, p.energy - 0.8 * dt);
  } else {
    p.energy = Math.min(CONFIG.maxEnergy, p.energy + 1.5 * dt);
  }
  p.x = Math.max(60, Math.min(CONFIG.worldWidth - 60, p.x));
  p.y = Math.max(60, Math.min(CONFIG.worldHeight - 60, p.y));
  p.invulnerable = Math.max(0, p.invulnerable - dt);
  p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  p.swing = Math.max(0, p.swing - dt);

  // Lapar & HP.
  p.hunger = Math.max(0, p.hunger - CONFIG.hungerDrainPerSecond * dt);
  if (p.hunger <= 0) {
    p.hp -= CONFIG.starveDamagePerSecond * dt;
    game.nightEvents.starved += Math.round(CONFIG.starveDamagePerSecond * dt * 10) / 10;
  }
  // Sembuh di dekat api saat malam; sembuh pelan bila kenyang.
  const fire = nearestStructure(game.world, 'api', p.x, p.y, 170);
  if (fire && game.isNight) p.hp = Math.min(CONFIG.maxHp, p.hp + CONFIG.fireHealPerSecond * dt);
  else if (p.hunger > 70) p.hp = Math.min(CONFIG.maxHp, p.hp + 0.4 * dt);
  // Badai melukai bila tak berlindung.
  const shelter = nearestStructure(game.world, 'pondok', p.x, p.y, 190);
  if (game.weather === 'badai' && !shelter) {
    p.hp -= THREATS.badai.damagePerSecond * dt;
  }
  if (shelter && game.weather === 'badai') {
    shelter.hp = Math.max(0, shelter.hp - 0.35 * dt);
    game.nightEvents.pondokDamage = Math.round(100 - shelter.hp);
  }
  if (p.hp <= 0) {
    p.hp = 0;
    game.screen = SCREEN_OVER;
    sfx.lose();
    announce(`Tidak bertahan. Hari ke-${game.day}.`);
    return;
  }

  // Kumpul (tahan E).
  if (input.isDown('KeyE')) tryGather(game, dt);
  else { p.gatherTarget = null; p.gatherProgress = 0; }

  // Babi hutan siang hari.
  game.boarTimer -= dt;
  const boars = game.threats.filter((t) => t.kind === 'babi').length;
  if (!game.isNight && boars < 2 && game.boarTimer <= 0) {
    const angle = game.rng() * Math.PI * 2;
    const bx = p.x + Math.cos(angle) * 420;
    const by = p.y + Math.sin(angle) * 300;
    if (isOnLand(bx, by)) {
      game.threats.push(spawnBoar(game.world, bx, by, game.rng));
      addLog(game, 'Babi hutan muncul di semak!');
      sfx.boar();
    }
    game.boarTimer = 18 + game.rng() * 10;
  }
  // Makhluk kabut malam hari.
  game.makhlukTimer -= dt;
  const ghosts = game.threats.filter((t) => t.kind === 'makhluk').length;
  if (game.isNight && ghosts < 2 && game.makhlukTimer <= 0) {
    const angle = game.rng() * Math.PI * 2;
    const gx = p.x + Math.cos(angle) * 380;
    const gy = p.y + Math.sin(angle) * 280;
    if (isOnLand(gx, gy)) {
      game.threats.push(spawnMakhluk(game.world, gx, gy, game.rng));
      addLog(game, 'Makhluk kabut muncul dari gelap!');
    }
    game.makhlukTimer = 16 + game.rng() * 8;
  }

  // Ancaman bergerak & menyerang.
  for (const t of game.threats) {
    const hit = updateThreat(t, game, dt);
    if (hit) {
      const dmg = Math.round(hit.damage * (game.upgrades.zirah ? 0.7 : 1));
      p.hp = Math.max(0, p.hp - dmg);
      p.invulnerable = 1;
      game.nightEvents.attacks += 1;
      game.nightEvents.damage += dmg;
      addLog(game, `${t.name} menyerang! HP -${dmg}.`);
      spawnParticles(game.particles, p.x, p.y - 10, 'api', 8);
      sfx.hurt();
    }
  }

  // Api unggun: percikan api terus menyala.
  for (const s of game.world.structures) {
    if (s.type === 'api' && Math.random() < dt * 8) {
      spawnParticles(game.particles, s.x + (Math.random() - 0.5) * 10, s.y - 16, 'api', 1);
    }
  }

  updateParticles(game.particles, dt);
  updateGoal(game);

  // Ringkasan ancaman untuk HUD.
  const babiCount = game.threats.filter((t) => t.kind === 'babi').length;
  const makhlukCount = game.threats.filter((t) => t.kind === 'makhluk').length;
  const parts = [];
  if (babiCount > 0) parts.push(`${babiCount} BABI`);
  if (makhlukCount > 0) parts.push(`${makhlukCount} MAKHLUK`);
  if (game.weather === 'badai') parts.push('BADAI');
  if (p.hunger < 25) parts.push('LAPAR!');
  game.threatSummary = parts.length > 0 ? parts.join(' • ') : 'Aman untuk saat ini';

  // Titik kumpul terdekat untuk panah petunjuk.
  game.hintNode = nearestNode(game.world, p.x, p.y, 420);

  // Kamera mengikuti pemain.
  game.camera.x = Math.max(0, Math.min(CONFIG.worldWidth - W_VIEW, p.x - W_VIEW / 2));
  game.camera.y = Math.max(0, Math.min(CONFIG.worldHeight - H_VIEW, p.y - H_VIEW / 2));
}

const W_VIEW = CONFIG.viewWidth;
const H_VIEW = CONFIG.viewHeight;

// ---- klik mouse ----
function handleClick(game) {
  const input = game.input;
  const lm = logicalMouse(game);
  const mx = lm.x;
  const my = lm.y;
  if (game.screen === SCREEN_TITLE) {
    game.screen = SCREEN_PLAY;
    announce('Bermain. Kumpulkan kayu dan makanan.');
    return;
  }
  if (game.screen === SCREEN_CHOICE) {
    for (const card of game.ui.choiceCards) {
      if (mx >= card.x && mx <= card.x + card.w && my >= card.y && my <= card.y + card.h) {
        pickCard(game, card.index);
        return;
      }
    }
    return;
  }
  if (game.screen === SCREEN_REPORT) {
    game.screen = SCREEN_PLAY;
    return;
  }
  if (game.screen === SCREEN_MAP) {
    game.screen = SCREEN_PLAY;
    return;
  }
  if (game.screen !== SCREEN_PLAY) return;
  // Tombol bangun?
  for (const btn of game.ui.buildButtons) {
    if (mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h) {
      tryBuild(game, btn.key);
      return;
    }
  }
  // Klik ancaman: serang.
  const wx = game.camera.x + mx;
  const wy = game.camera.y + my;
  for (const t of game.threats) {
    if (Math.hypot(t.x - wx, t.y - wy) < 60) {
      game.player.facing = t.x >= game.player.x ? 1 : -1;
      tryAttack(game);
      return;
    }
  }
  // Klik titik kumpul: mulai mengumpulkan.
  const node = nearestNode(game.world, wx, wy, 70);
  if (node) {
    game.player.gatherTarget = node;
    game.player.gatherProgress = 0.01;
    // Berjalan mendekat otomatis tidak ada; pemain harus mendekat sendiri.
    addLog(game, `Dekati ${node.kind} lalu tahan E untuk mengumpulkan.`);
  }
}

function pickCard(game, index) {
  const card = game.choiceCards[index];
  if (!card) return;
  applyUpgrade(game, card);
  game.choiceCards = null;
  game.screen = SCREEN_PLAY;
  sfx.card();
}

// ---- tombol sekali tekan ----
function handleKeys(game) {
  const input = game.input;
  if (input.wasPressed('Space') || input.wasPressed('Enter')) {
    if (game.screen === SCREEN_TITLE) { game.screen = SCREEN_PLAY; announce('Bermain.'); }
    else if (game.screen === SCREEN_REPORT) game.screen = SCREEN_PLAY;
    else if (game.screen === SCREEN_PLAY) tryAttack(game);
  }
  if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
    if (game.screen === SCREEN_PLAY) { game.screen = SCREEN_PAUSED; announce('Jeda.'); }
    else if (game.screen === SCREEN_PAUSED) game.screen = SCREEN_PLAY;
  }
  if (input.wasPressed('KeyR') && (game.screen === SCREEN_OVER || game.screen === SCREEN_WIN)) {
    const keepSeed = Math.floor(Math.random() * 4294967296);
    game = createGame(keepSeed);
    game.input = input;
    game.screen = SCREEN_PLAY;
    announce('Bermain lagi.');
  }
  // Di layar kartu pilihan, tombol 1-3 memilih kartu.
  if (game.screen === SCREEN_CHOICE) {
    for (let i = 0; i < 3; i++) {
      if (input.wasPressed(`Digit${i + 1}`)) pickCard(game, i);
    }
    return;
  }
  if (game.screen !== SCREEN_PLAY) return;
  if (input.wasPressed('KeyF')) tryEat(game);
  if (input.wasPressed('KeyC') && !game.choiceCards) {
    game.choiceCards = drawChoiceCards(game.rng, game.ownedUpgrades);
    game.screen = SCREEN_CHOICE;
    sfx.card();
  }
  if (input.wasPressed('KeyM')) game.screen = SCREEN_MAP;
  for (let i = 0; i < RECIPES.length; i++) {
    if (input.wasPressed(`Digit${i + 1}`)) tryBuild(game, RECIPES[i].key);
  }
  if (input.wasPressed('KeyH')) {
    // Perbaiki pondok: 5 kayu.
    const pondok = nearestStructure(game.world, 'pondok', game.player.x, game.player.y, 220);
    if (pondok && pondok.hp < 100 && (game.inv.kayu || 0) >= 5) {
      game.inv.kayu -= 5;
      pondok.hp = 100;
      addLog(game, 'Pondok diperbaiki! HP pondok 100%.');
      sfx.build();
    }
  }
}

// ---- info uji (dibaca Playwright) ----
function exposeTestInfo(game) {
  window.__nusantara = {
    screen: game.screen,
    day: game.day,
    dayTime: game.dayTime,
    clock: game.clockText,
    isNight: game.isNight,
    weather: game.weather,
    suhu: game.suhu,
    shipKm: game.shipKm,
    score: game.score,
    hp: game.player.hp,
    hunger: game.player.hunger,
    energy: game.player.energy,
    playerPos: { x: Math.round(game.player.x), y: Math.round(game.player.y) },
    hintNode: game.hintNode ? { kind: game.hintNode.kind, x: Math.round(game.hintNode.x), y: Math.round(game.hintNode.y) } : null,
    inv: { ...game.inv },
    threats: game.threats.map((t) => ({ kind: t.kind, hp: t.hp, x: Math.round(t.x), y: Math.round(t.y) })),
    structures: game.world.structures.map((s) => ({ type: s.type, x: Math.round(s.x), y: Math.round(s.y) })),
    nodesLeft: game.world.nodes.filter((n) => n.amount > 0).length,
    goal: game.goal.text,
    goalDone: game.goalDone,
    hasTombak: game.hasTombak,
    upgrades: game.ownedUpgrades.slice(),
  };
}

function runShotMode(name) {
  applyShot(game, name, seed);
  game.input = createInput(canvas);
  let painted = 0;
  function paint() {
    renderer.draw(game);
    exposeTestInfo(game);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  game.input = input;
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (input.mouseClicked) handleClick(game);
    handleKeys(game);
    if (game.screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        stepGame(game, STEP);
        accumulator -= STEP;
        if (game.screen !== SCREEN_PLAY) { accumulator = 0; break; }
      }
    } else {
      // Di layar judul dunia tetap berdenyut pelan (awan, api).
      if (game.screen === SCREEN_TITLE) game.time += 1 / 60;
      accumulator = 0;
    }
    renderer.draw(game);
    exposeTestInfo(game);
    input.endFrame();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === SCREEN_PLAY) game.screen = SCREEN_PAUSED;
  });

  announce('Bertahan di Nusantara. Klik atau Spasi untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShotMode(shot);
else runGame();
