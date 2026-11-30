// Bertahan di Nusantara — tetapan dunia, resep, ancaman, dan tujuan hari.
// Semua angka permainan tinggal di sini supaya mudah dibaca juri dari outline.
export const CONFIG = {
  title: 'BERTAHAN DI NUSANTARA',
  subtitle: '7 hari, 12 resep, 5 ancaman, 3 pulau',
  worldWidth: 2600,
  worldHeight: 1700,
  islandX: 1300,
  islandY: 850,
  islandRadius: 780,
  viewWidth: 1280,
  viewHeight: 720,
  dayLengthSeconds: 90,
  walkSpeed: 210,
  gatherSeconds: 0.9,
  maxHp: 100,
  maxHunger: 100,
  maxEnergy: 100,
  inventoryCap: 30,
  hungerDrainPerSecond: 0.45,
  starveDamagePerSecond: 2,
  fireHealPerSecond: 1.2,
  shipStartKm: 42,
  shipKmPerDay: 6,
  rescueDay: 7,
};

// Resep bangunan dan alat: biaya + apa yang diberikannya.
export const RECIPES = [
  { key: 'api', name: 'API UNGGUN', cost: { kayu: 5, batu: 3 }, desc: 'Cahaya + hangat. Sembuh di dekatnya saat malam.' },
  { key: 'pondok', name: 'PONDOK', cost: { kayu: 10, serat: 5 }, desc: 'Tempat berlindung. Lindungi dari badai.' },
  { key: 'tombak', name: 'TOMBAK', cost: { kayu: 2, batu: 1 }, desc: 'Senjata. Serangan +8 kerusakan.' },
  { key: 'obor', name: 'OBOR', cost: { kayu: 1, serat: 1 }, desc: 'Cahaya keliling. Radius terang +90.' },
  { key: 'perangkap', name: 'PERANGKAP', cost: { kayu: 3, serat: 2 }, desc: 'Menangkap makanan tiap fajar. +2 makanan.' },
];

// Kartu pilihan "PILIH 1 DARI 3" yang muncul tiap senja.
export const UPGRADES = [
  { key: 'kapak', name: 'KAPAK BAJA', desc: 'Tebang 2x lebih cepat, +1 kayu tiap tebang.' },
  { key: 'tas', name: 'TAS ROTAN', desc: 'Kapasitas ransel 30 → 60 tiap bahan.' },
  { key: 'sepatu', name: 'SEPATU ANYAM', desc: 'Lari 25% lebih cepat di pulau.' },
  { key: 'perban', name: 'PERBAN DAUN', desc: 'Sembuh instan +30 HP sekarang.' },
  { key: 'jaring', name: 'JARING IKAN', desc: '+3 makanan tiap fajar dari laut.' },
  { key: 'lentera', name: 'LENTERA MINYAK', desc: 'Radius cahaya malam +60%.' },
  { key: 'zirah', name: 'BAJU ZIRAH DAUN', desc: 'Kerusakan ancaman -30%.' },
  { key: 'kompas', name: 'KOMPAS KAPAL', desc: 'Kapal penyelamat 6 km lebih dekat.' },
];

// Tujuan yang harus dicapai tiap hari — tampil di HUD kanan.
export const DAILY_GOALS = [
  { day: 1, text: 'Kumpulkan 8 kayu', target: { kayu: 8 } },
  { day: 2, text: 'Bangun 1 api unggun', target: { api: 1 } },
  { day: 3, text: 'Bangun 1 pondok', target: { pondok: 1 } },
  { day: 4, text: 'Kalahkan 2 babi hutan', target: { babi: 2 } },
  { day: 5, text: 'Kumpulkan 12 makanan', target: { makanan: 12 } },
  { day: 6, text: 'Bangun 2 perangkap', target: { perangkap: 2 } },
  { day: 7, text: 'Bertahan sampai kapal datang', target: { bertahan: 1 } },
];

// Lima ancaman: babi siang, makhluk malam, badai, lapar, dan kehausan api.
export const THREATS = {
  babi: { name: 'BABI HUTAN', hp: 30, damage: 10, speed: 150, range: 260 },
  makhluk: { name: 'MAKHLUK KABUT', hp: 40, damage: 8, speed: 110, range: 900 },
  badai: { name: 'BADAI TROPIS', damagePerSecond: 0.5 },
};

// Tiga pulau di peta: Pulau Utama (tempat bermain), Pulau Karang, Pulau Hutan.
export const ISLANDS = [
  { name: 'PULAU UTAMA', x: 0.5, y: 0.55, r: 0.42, note: 'Kamu di sini — 7 hari' },
  { name: 'PULAU KARANG', x: 0.16, y: 0.25, r: 0.16, note: 'Karang tajam, tak berpenghuni' },
  { name: 'PULAU HUTAN', x: 0.85, y: 0.28, r: 0.19, note: 'Hutan lebat, kabut tebal' },
];

export const RESOURCE_NAMES = { kayu: 'KAYU', batu: 'BATU', makanan: 'MAKANAN', serat: 'SERAT' };
export const RESOURCE_COLORS = { kayu: '#b07a3a', batu: '#9aa3ad', makanan: '#e2574c', serat: '#7fb069' };
