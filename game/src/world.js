// Bertahan di Nusantara — dunia pulau: titik kumpul, bangunan, cuaca.
// Dunia dibuat dari bibit (seed) supaya adegan screenshot deterministik.
import { CONFIG } from './config.js';
import { makeRandom, randomRange } from './random.js';

// Jenis titik kumpul + hasil tiap kali ditebang/dikumpulkan.
export const NODE_YIELDS = {
  kelapa: { kayu: 2, makanan: 1, serat: 1 },
  pohon: { kayu: 3, serat: 1 },
  bambu: { serat: 2, kayu: 1 },
  batu: { batu: 2 },
  semak: { makanan: 2 },
};

export function createWorld(seed) {
  const rng = makeRandom(seed);
  const nodes = [];
  const structures = [];
  const decorations = [];

  function randomPointOnIsland(minR, maxR) {
    const angle = rng() * Math.PI * 2;
    const radius = randomRange(rng, minR, maxR) * CONFIG.islandRadius;
    return {
      x: CONFIG.islandX + Math.cos(angle) * radius,
      y: CONFIG.islandY + Math.sin(angle) * radius * 0.82,
    };
  }

  function scatterNodes(kind, count, minR, maxR) {
    for (let i = 0; i < count; i++) {
      const p = randomPointOnIsland(minR, maxR);
      nodes.push({ kind, x: p.x, y: p.y, amount: 3, maxAmount: 3, respawn: 0, sway: rng() * Math.PI * 2 });
    }
  }

  scatterNodes('kelapa', 14, 0.15, 0.95);
  scatterNodes('pohon', 22, 0.1, 0.95);
  scatterNodes('bambu', 12, 0.2, 0.9);
  scatterNodes('batu', 14, 0.1, 0.95);
  scatterNodes('semak', 16, 0.15, 0.9);

  for (let i = 0; i < 90; i++) {
    const p = randomPointOnIsland(0.05, 0.98);
    decorations.push({ kind: i % 3 === 0 ? 'bunga' : 'rumput', x: p.x, y: p.y, s: randomRange(rng, 0.7, 1.4) });
  }
  for (let i = 0; i < 26; i++) {
    const p = randomPointOnIsland(0.85, 1.05);
    decorations.push({ kind: 'kerang', x: p.x, y: p.y, s: randomRange(rng, 0.7, 1.2) });
  }

  return { nodes, structures, decorations, rng };
}

// Jarak pemain ke tepi pulau; di luar pasir = laut, tidak bisa jalan.
export function islandDistance(x, y) {
  const dx = (x - CONFIG.islandX) / CONFIG.islandRadius;
  const dy = (y - CONFIG.islandY) / (CONFIG.islandRadius * 0.82);
  return Math.hypot(dx, dy);
}

export function isOnLand(x, y) {
  return islandDistance(x, y) < 1.0;
}

// Titik kumpul terdekat dalam jangkauan tangan pemain.
export function nearestNode(world, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const node of world.nodes) {
    if (node.amount <= 0) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestDist) { best = node; bestDist = d; }
  }
  return best;
}

// Bangunan terdekat dari satu jenis.
export function nearestStructure(world, type, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const s of world.structures) {
    if (s.type !== type) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestDist) { best = s; bestDist = d; }
  }
  return best;
}

export function countStructures(world, type) {
  return world.structures.filter((s) => s.type === type).length;
}

// Menambah bangunan ke dunia; mengembalikan null bila posisi di laut.
export function placeStructure(world, type, x, y) {
  if (!isOnLand(x, y)) return null;
  const s = { type, x, y, hp: 100, born: Date.now() };
  world.structures.push(s);
  return s;
}
