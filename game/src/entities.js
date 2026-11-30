// Bertahan di Nusantara — makhluk dan partikel: pemain, babi hutan,
// makhluk kabut malam, serta percikan, daun, dan teks melayang.
import { CONFIG, THREATS } from './config.js';
import { isOnLand, nearestStructure } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, facing: 1, moving: false,
    hp: CONFIG.maxHp, hunger: CONFIG.maxHunger, energy: CONFIG.maxEnergy,
    invulnerable: 0, attackCooldown: 0, swing: 0, gatherTarget: null, gatherProgress: 0,
  };
}

export function spawnBoar(world, x, y, rng) {
  const t = { kind: 'babi', name: THREATS.babi.name, x, y, vx: 0, vy: 0, hp: THREATS.babi.hp, maxHp: THREATS.babi.hp, state: 'jalan', stateTimer: 1 + rng() * 2, attackCooldown: 0, flash: 0, wanderAngle: rng() * Math.PI * 2 };
  return t;
}

export function spawnMakhluk(world, x, y, rng) {
  return { kind: 'makhluk', name: THREATS.makhluk.name, x, y, vx: 0, vy: 0, hp: THREATS.makhluk.hp, maxHp: THREATS.makhluk.hp, state: 'mengintai', stateTimer: 2, attackCooldown: 0, flash: 0, wanderAngle: rng() * Math.PI * 2, phase: rng() * Math.PI * 2 };
}

// Gerakkan satu ancaman: babi menyeruduk, makhluk kabut merayap ke pemain.
export function updateThreat(threat, game, dt) {
  const player = game.player;
  const dx = player.x - threat.x;
  const dy = player.y - threat.y;
  const dist = Math.hypot(dx, dy) || 1;
  const spec = THREATS[threat.kind];
  threat.stateTimer -= dt;
  threat.attackCooldown = Math.max(0, threat.attackCooldown - dt);
  threat.flash = Math.max(0, threat.flash - dt);

  if (threat.kind === 'babi') {
    if (dist < spec.range && threat.state !== 'menyeruduk') {
      threat.state = 'menyeruduk';
      threat.stateTimer = 1.6;
    }
    if (threat.state === 'menyeruduk') {
      const speed = spec.speed * (threat.stateTimer > 0 ? 1 : 0.6);
      threat.vx = (dx / dist) * speed;
      threat.vy = (dy / dist) * speed;
      if (threat.stateTimer <= 0) { threat.state = 'jalan'; threat.stateTimer = 1 + Math.random() * 2; }
    } else {
      if (threat.stateTimer <= 0) { threat.wanderAngle = Math.random() * Math.PI * 2; threat.stateTimer = 1 + Math.random() * 2; }
      threat.vx = Math.cos(threat.wanderAngle) * 45;
      threat.vy = Math.sin(threat.wanderAngle) * 45;
    }
  } else {
    // Makhluk kabut takut api: menjauh dari api unggun yang menyala.
    const fire = nearestStructure(game.world, 'api', threat.x, threat.y, 170);
    if (fire) {
      const fx = threat.x - fire.x, fy = threat.y - fire.y;
      const fd = Math.hypot(fx, fy) || 1;
      threat.vx = (fx / fd) * 90;
      threat.vy = (fy / fd) * 90;
    } else if (dist < spec.range) {
      threat.vx = (dx / dist) * spec.speed;
      threat.vy = (dy / dist) * spec.speed;
    } else {
      threat.vx = Math.cos(threat.wanderAngle) * 30;
      threat.vy = Math.sin(threat.wanderAngle) * 30;
    }
    threat.phase += dt * 3;
  }

  threat.x += threat.vx * dt;
  threat.y += threat.vy * dt;
  if (!isOnLand(threat.x, threat.y)) {
    threat.x -= threat.vx * dt;
    threat.y -= threat.vy * dt;
    threat.wanderAngle += Math.PI / 2;
  }

  // Serangan: menyentuh pemain memberi kerusakan (sekali per 0,9 detik).
  if (dist < 46 && threat.attackCooldown <= 0 && player.invulnerable <= 0) {
    threat.attackCooldown = 0.9;
    return { hit: true, damage: spec.damage, kind: threat.kind };
  }
  return null;
}

// Partikel: daun jatuh, serpihan tebang, percikan api, teks "+2 KAYU".
export function createParticles() {
  return [];
}

export function spawnParticles(particles, x, y, kind, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 120;
    particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
      life: 0.5 + Math.random() * 0.6, maxLife: 1.1, kind,
      size: 2 + Math.random() * 4,
    });
  }
}

export function spawnFloatText(particles, x, y, text, color) {
  particles.push({ x, y, vx: 0, vy: -46, life: 1.1, maxLife: 1.1, kind: 'teks', text, color: color || '#fff', size: 15 });
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind !== 'teks') p.vy += 160 * dt;
  }
}
