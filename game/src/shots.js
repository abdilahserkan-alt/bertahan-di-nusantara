// Bertahan di Nusantara — adegan tangkapan layar deterministik.
// Dibuka dengan ?shot=<nama>&seed=<angka>. Setiap adegan mengatur
// langsung keadaan permainan (hari, jam, cuaca, bahan, bangunan,
// ancaman) lalu menandai window.__shotReady supaya alat tangkap tahu
// adegan siap. NOL layar judul di semua shot.
import { CONFIG, DAILY_GOALS } from './config.js';
import { placeStructure, nearestNode } from './world.js';
import { spawnBoar, spawnMakhluk } from './entities.js';
import { drawChoiceCards } from './craft.js';
import { SCREEN_CHOICE, SCREEN_MAP, SCREEN_PLAY, SCREEN_REPORT } from './render.js';

function baseStaging(game, day, dayTime, weather) {
  game.screen = SCREEN_PLAY;
  game.day = day;
  game.dayTime = dayTime;
  game.time = 12;
  game.weather = weather;
  game.isNight = dayTime >= 0.5;
  game.suhu = game.isNight ? 24 : 31;
  game.shipKm = Math.max(0, CONFIG.shipStartKm - (day - 1) * CONFIG.shipKmPerDay);
  game.goal = DAILY_GOALS[day - 1];
  game.goalProgress = 0.6;
  game.goalProgressText = '6/8';
  game.goalDone = false;
  game.score = 1250 + day * 340;
  game.player.hp = 82;
  game.player.hunger = 64;
  game.player.energy = 78;
  game.player.x = CONFIG.islandX;
  game.player.y = CONFIG.islandY + 120;
  game.player.facing = 1;
  game.player.moving = false;
  game.camera.x = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, game.player.x - CONFIG.viewWidth / 2));
  game.camera.y = Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.viewHeight, game.player.y - CONFIG.viewHeight / 2));
}

function logForShot(game, lines) {
  game.log = lines;
}

export function shotNameFromUrl(search) {
  const params = new URLSearchParams(search || '');
  return params.get('shot') || '';
}

export function applyShot(game, name, seed) {
  const rng = game.rng;

  if (name === 'siang') {
    // Siang ramai: pemain sedang menebang kelapa, 2 babi hutan dekat,
    // api + pondok sudah berdiri, inventaris penuh, HUD padat.
    baseStaging(game, 3, 0.22, 'cerah');
    game.inv = { kayu: 14, batu: 9, makanan: 7, serat: 6 };
    game.stats = { gathered: 47, built: 3, babi: 1, makhluk: 0, kayuGathered: 18, makananGathered: 9, nights: 2 };
    game.goalProgress = 1;
    game.goalProgressText = '1/1 pondok ✓';
    game.goalDone = true;
    placeStructure(game.world, 'api', game.player.x - 180, game.player.y - 60);
    placeStructure(game.world, 'pondok', game.player.x + 260, game.player.y - 140);
    placeStructure(game.world, 'perangkap', game.player.x + 120, game.player.y + 110);
    game.hasTombak = true;
    const node = nearestNode(game.world, game.player.x, game.player.y, 200);
    if (node) {
      game.player.x = node.x - 40;
      game.player.y = node.y + 10;
      game.player.gatherTarget = node;
      game.player.gatherProgress = 0.6;
    }
    game.threats.push(spawnBoar(game.world, game.player.x + 260, game.player.y - 40, rng));
    const boar2 = spawnBoar(game.world, game.player.x - 320, game.player.y + 90, rng);
    boar2.state = 'menyeruduk';
    game.threats.push(boar2);
    game.threatSummary = '2 BABI';
    logForShot(game, [
      'Menebang kelapa… +2 KAYU, +1 MAKANAN',
      'Babi hutan muncul di semak!',
      'Api unggun menyala — hangat & terang.',
    ]);
    game.camera.x = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, game.player.x - CONFIG.viewWidth / 2));
    game.camera.y = Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.viewHeight, game.player.y - CONFIG.viewHeight / 2));
    return 'siang';
  }

  if (name === 'pilih') {
    // Senja: kartu "PILIH 1 DARI 3" terbuka di atas api + pondok.
    baseStaging(game, 2, 0.46, 'mendung');
    game.inv = { kayu: 11, batu: 7, makanan: 5, serat: 9 };
    game.stats = { gathered: 31, built: 2, babi: 0, makhluk: 0, kayuGathered: 11, makananGathered: 5, nights: 1 };
    game.goalProgress = 1;
    game.goalProgressText = '1/1 api ✓';
    game.goalDone = true;
    placeStructure(game.world, 'api', game.player.x - 140, game.player.y - 40);
    placeStructure(game.world, 'pondok', game.player.x + 240, game.player.y - 120);
    placeStructure(game.world, 'obor', game.player.x + 60, game.player.y + 80);
    game.hasObor = true;
    game.choiceCards = drawChoiceCards(rng, game.ownedUpgrades);
    game.screen = SCREEN_CHOICE;
    game.threatSummary = '1 BABI • MALAM SEBENTAR LAGI';
    logForShot(game, [
      'Api unggun dibangun! +50 skor.',
      'Senja tiba — pilih 1 dari 3 kartu.',
      'Tujuan Hari 2 selesai! +100 skor.',
    ]);
    return 'pilih';
  }

  if (name === 'malam') {
    // Malam hujan: makhluk kabut + babi menyerang, cahaya obor,
    // panel LAPORAN MALAM berangka di kiri, dunia tetap terlihat.
    baseStaging(game, 4, 0.72, 'hujan');
    game.inv = { kayu: 6, batu: 4, makanan: 3, serat: 5 };
    game.stats = { gathered: 63, built: 4, babi: 2, makhluk: 1, kayuGathered: 24, makananGathered: 14, nights: 3 };
    game.player.hp = 68;
    game.player.hunger = 41;
    game.player.energy = 52;
    game.goalProgress = 0.5;
    game.goalProgressText = '1/2 babi';
    placeStructure(game.world, 'api', game.player.x - 160, game.player.y - 30);
    const pondok = placeStructure(game.world, 'pondok', game.player.x + 280, game.player.y - 160);
    if (pondok) pondok.hp = 78;
    placeStructure(game.world, 'obor', game.player.x + 70, game.player.y + 60);
    placeStructure(game.world, 'perangkap', game.player.x - 60, game.player.y + 130);
    game.hasTombak = true;
    game.hasObor = true;
    game.upgrades.lentera = true;
    const ghost = spawnMakhluk(game.world, game.player.x + 190, game.player.y - 60, rng);
    game.threats.push(ghost);
    const boar = spawnBoar(game.world, game.player.x - 240, game.player.y + 70, rng);
    boar.state = 'menyeruduk';
    game.threats.push(boar);
    game.threatSummary = '1 MAKHLUK • 1 BABI • HUJAN';
    game.nightReport = {
      fromDay: 3,
      toDay: 4,
      rows: [
        { text: 'Perangkap menangkap makanan', value: '+4', good: true },
        { text: '1 api unggun tetap menyala semalaman', value: 'HANGAT ✓', good: true },
        { text: 'Diserang 2x oleh makhluk malam', value: 'HP -16', good: false },
        { text: 'Pondok rusak diterpa badai', value: '-22%', good: false },
        { text: 'Lapar menggerogoti semalaman', value: 'HP -6', good: false },
      ],
      why: [
        'Makhluk kabut datang karena tidak ada api di dekatmu — bangun api unggun.',
        'Badai tropis pukul 02:00 merusak pondok — perbaiki dengan 5 kayu.',
        'Kamu tidur dengan perut kosong — makan sebelum malam.',
      ],
    };
    game.screen = SCREEN_REPORT;
    logForShot(game, [
      'Makhluk kabut muncul dari gelap!',
      'Babi hutan menyeruduk! HP -10.',
      'Api unggun menyala — makhluk menjauh.',
    ]);
    return 'malam';
  }

  if (name === 'peta') {
    // Peta pulau: 3 pulau, kapal 12 km lagi, progres 7 hari.
    baseStaging(game, 5, 0.3, 'cerah');
    game.inv = { kayu: 18, batu: 12, makanan: 11, serat: 8 };
    game.stats = { gathered: 88, built: 5, babi: 2, makhluk: 1, kayuGathered: 32, makananGathered: 19, nights: 4 };
    game.player.hp = 88;
    game.player.hunger = 72;
    game.player.energy = 90;
    game.shipKm = 12;
    game.goalProgress = 0.58;
    game.goalProgressText = '7/12 makanan';
    placeStructure(game.world, 'api', game.player.x - 200, game.player.y - 80);
    placeStructure(game.world, 'pondok', game.player.x + 300, game.player.y - 150);
    placeStructure(game.world, 'perangkap', game.player.x + 140, game.player.y + 120);
    placeStructure(game.world, 'perangkap', game.player.x - 90, game.player.y + 160);
    game.hasTombak = true;
    game.hasObor = true;
    game.ownedUpgrades = ['kapak', 'tas'];
    game.upgrades.kapak = 1;
    game.upgrades.tas = true;
    game.threatSummary = 'Aman untuk saat ini';
    game.screen = SCREEN_MAP;
    logForShot(game, [
      'Perangkap ke-2 dibangun! +50 skor.',
      'Kapal 12,0 km lagi — tiba fajar Hari 7.',
      'Makanan 11 — cukup untuk 2 hari.',
    ]);
    return 'peta';
  }

  return '';
}

// Menandai adegan siap ditangkap.
export function markShotReady(game, screen) {
  window.__shotReady = true;
  window.__nusantaraScreen = screen;
}
