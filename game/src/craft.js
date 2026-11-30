// Bertahan di Nusantara — kerajinan dan kartu pilihan.
// Bangun memakai bahan, kartu "PILIH 1 DARI 3" muncul tiap senja.
import { CONFIG, RECIPES, UPGRADES } from './config.js';
import { shuffleCopy } from './random.js';

export function canAfford(inv, cost) {
  for (const key of Object.keys(cost)) {
    if ((inv[key] || 0) < cost[key]) return false;
  }
  return true;
}

export function payCost(inv, cost) {
  for (const key of Object.keys(cost)) inv[key] -= cost[key];
}

export function recipeByKey(key) {
  return RECIPES.find((r) => r.key === key);
}

export function costText(cost) {
  return Object.entries(cost).map(([k, v]) => `${v} ${k.toUpperCase()}`).join(' + ');
}

// Tiga kartu acak (tidak berulang) untuk senja hari ini.
export function drawChoiceCards(rng, owned) {
  const pool = UPGRADES.filter((u) => !owned.includes(u.key) || u.key === 'perban');
  return shuffleCopy(rng, pool).slice(0, 3);
}

// Menerapkan kartu yang dipilih ke permainan.
export function applyUpgrade(game, upgrade) {
  const g = game;
  switch (upgrade.key) {
    case 'kapak': g.upgrades.kapak = (g.upgrades.kapak || 0) + 1; break;
    case 'tas': g.upgrades.tas = true; g.inventoryCap = 60; break;
    case 'sepatu': g.upgrades.sepatu = true; break;
    case 'perban': g.player.hp = Math.min(CONFIG.maxHp, g.player.hp + 30); break;
    case 'jaring': g.upgrades.jaring = true; break;
    case 'lentera': g.upgrades.lentera = true; break;
    case 'zirah': g.upgrades.zirah = true; break;
    case 'kompas': g.shipKm = Math.max(0, g.shipKm - 6); break;
  }
  g.ownedUpgrades.push(upgrade.key);
  g.log.push(`Kartu dipilih: ${upgrade.name} — ${upgrade.desc}`);
}

export function inventoryCap(game) {
  return game.upgrades.tas ? 60 : CONFIG.inventoryCap;
}

export function addResource(game, key, amount) {
  const cap = inventoryCap(game);
  const before = game.inv[key] || 0;
  game.inv[key] = Math.min(cap, before + amount);
  return game.inv[key] - before;
}
