// Bertahan di Nusantara — semua gambar: langit, laut, pulau, makhluk,
// cahaya obor malam, hujan, HUD padat, kartu pilihan, laporan malam, peta.
// Kanvas logis 1280x720, diskalakan ke jendela; HUD digambar di kanvas
// supaya tangkapan layar menangkap semuanya.
import { CONFIG, ISLANDS, RECIPES, RESOURCE_COLORS, RESOURCE_NAMES } from './config.js';
import { makeRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_CHOICE = 'choice';
export const SCREEN_REPORT = 'report';
export const SCREEN_MAP = 'map';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const W = CONFIG.viewWidth;
const H = CONFIG.viewHeight;

// Bintang malam (posisi tetap dari bibit).
const STARS = (() => {
  const rng = makeRandom(99);
  const list = [];
  for (let i = 0; i < 90; i++) list.push({ x: rng() * W, y: rng() * 300, r: 0.6 + rng() * 1.6, p: rng() * Math.PI * 2 });
  return list;
})();

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function mixColor(c1, c2, t) {
  return [Math.round(lerp(c1[0], c2[0], t)), Math.round(lerp(c1[1], c2[1], t)), Math.round(lerp(c1[2], c2[2], t))];
}
function css(c, a) { return a === undefined ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

// Langit menurut jam: fajar oranye, siang biru, senja ungu, malam gelap.
function skyColors(g) {
  const t = g.dayTime;
  if (t < 0.04) return { top: mixColor([255, 150, 80], [126, 200, 247], t / 0.04), bot: mixColor([255, 200, 140], [207, 238, 251], t / 0.04), dark: 0.25 };
  if (t < 0.42) return { top: [126, 200, 247], bot: [207, 238, 251], dark: 0 };
  if (t < 0.5) { const k = (t - 0.42) / 0.08; return { top: mixColor([126, 200, 247], [123, 75, 138], k), bot: mixColor([207, 238, 251], [255, 154, 92], k), dark: k * 0.45 }; }
  if (t < 0.55) return { top: [60, 50, 100], bot: [150, 80, 110], dark: 0.6 };
  if (t < 0.95) return { top: [10, 18, 48], bot: [27, 42, 82], dark: 1 };
  const k = (t - 0.95) / 0.05; return { top: mixColor([10, 18, 48], [255, 150, 80], k), bot: mixColor([27, 42, 82], [255, 200, 140], k), dark: 1 - k * 0.75 };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / W, canvas.height / H);
    view.x = (canvas.width - W * view.scale) / 2;
    view.y = (canvas.height - H * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, bold) {
    const key = size + (bold ? 'b' : '');
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    ctx.font = fonts.get(key);
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function bar(x, y, w, h, frac, color, bg) {
    ctx.fillStyle = bg || 'rgba(0,0,0,0.55)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  function panel(x, y, w, h, fill) {
    ctx.fillStyle = fill || 'rgba(8,20,32,0.82)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(255,214,130,0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }

  // ---- dunia ----
  function drawSky(g) {
    const sky = skyColors(g);
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, css(sky.top));
    grad.addColorStop(1, css(sky.bot));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Matahari / bulan mengikuti jam.
    const sunX = 120 + g.dayTime * (W - 240);
    const sunY = g.isNight ? 90 : 150 - Math.sin(g.dayTime * Math.PI * 2) * 60;
    if (g.isNight) {
      for (const s of STARS) {
        ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(g.time * 2 + s.p));
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#f4f1de';
      ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(180,190,210,0.6)';
      ctx.beginPath(); ctx.arc(sunX - 10, sunY - 6, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sunX + 8, sunY + 10, 5, 0, Math.PI * 2); ctx.fill();
    } else {
      const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 120);
      glow.addColorStop(0, 'rgba(255,240,180,0.9)');
      glow.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(sunX - 120, sunY - 120, 240, 240);
      ctx.fillStyle = '#ffdf6b';
      ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
    }
    // Awan melayang.
    ctx.fillStyle = g.isNight ? 'rgba(40,50,80,0.8)' : 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 317 + g.time * (12 + i * 4)) % (W + 260)) - 130;
      const cy = 60 + i * 42;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 40, cy + 6, 50, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSeaAndIsland(g) {
    const cam = g.camera;
    const sea = g.isNight ? [13, 32, 56] : [30, 136, 199];
    ctx.fillStyle = css(sea);
    ctx.fillRect(-cam.x - 40, -cam.y - 40, CONFIG.worldWidth + 80, CONFIG.worldHeight + 80);
    // Ombak: garis-garis sinus di laut.
    ctx.strokeStyle = g.isNight ? 'rgba(120,160,220,0.25)' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const wy = 120 + i * 130 + Math.sin(g.time * 0.7 + i) * 8;
      ctx.beginPath();
      for (let x = 0; x <= CONFIG.worldWidth; x += 60) {
        const y = wy + Math.sin(x * 0.01 + g.time * 1.4 + i * 2) * 6;
        if (x === 0) ctx.moveTo(x - cam.x, y - cam.y); else ctx.lineTo(x - cam.x, y - cam.y);
      }
      ctx.stroke();
    }
    // Pasir pantai.
    ctx.fillStyle = g.isNight ? '#8a7a58' : '#e8d29a';
    ctx.beginPath();
    ctx.ellipse(CONFIG.islandX - cam.x, CONFIG.islandY - cam.y, CONFIG.islandRadius * 1.06, CONFIG.islandRadius * 0.87, 0, 0, Math.PI * 2);
    ctx.fill();
    // Rumput pulau.
    ctx.fillStyle = g.isNight ? '#2c5a30' : '#57a84f';
    ctx.beginPath();
    ctx.ellipse(CONFIG.islandX - cam.x, CONFIG.islandY - cam.y, CONFIG.islandRadius, CONFIG.islandRadius * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    // Rumpun hutan gelap.
    ctx.fillStyle = g.isNight ? '#1f4a26' : '#2f7a3a';
    for (let i = 0; i < 7; i++) {
      const hx = CONFIG.islandX + Math.cos(i * 1.9) * 420;
      const hy = CONFIG.islandY + Math.sin(i * 2.3) * 300;
      ctx.beginPath();
      ctx.ellipse(hx - cam.x, hy - cam.y, 170 + (i % 3) * 40, 110 + (i % 2) * 30, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Dekorasi: rumput, bunga, kerang.
    for (const d of g.world.decorations) {
      const x = d.x - cam.x, y = d.y - cam.y;
      if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
      if (d.kind === 'rumput') {
        ctx.strokeStyle = g.isNight ? '#3a7a40' : '#3f8f3a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y); ctx.lineTo(x - 4, y - 10 * d.s);
        ctx.moveTo(x + 4, y); ctx.lineTo(x + 6, y - 12 * d.s);
        ctx.stroke();
      } else if (d.kind === 'bunga') {
        ctx.fillStyle = '#ff6b9d';
        ctx.beginPath(); ctx.arc(x, y, 3.5 * d.s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#f2e6c9';
        ctx.beginPath(); ctx.arc(x, y, 4 * d.s, 0, Math.PI); ctx.fill();
      }
    }
  }

  function drawNode(g, node) {
    const cam = g.camera;
    const x = node.x - cam.x, y = node.y - cam.y;
    if (x < -60 || x > W + 60 || y < -60 || y > H + 60) return;
    const sway = Math.sin(g.time * 1.5 + node.sway) * 3;
    const dim = node.amount <= 0;
    ctx.globalAlpha = dim ? 0.35 : 1;
    if (node.kind === 'kelapa' || node.kind === 'pohon') {
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sway, y - 52); ctx.stroke();
      ctx.fillStyle = node.kind === 'kelapa' ? '#2e8b57' : '#3a7d2c';
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.55;
        ctx.beginPath();
        ctx.ellipse(x + sway + Math.cos(a) * 26, y - 52 + Math.sin(a) * 16, 26, 8, a, 0, Math.PI * 2);
        ctx.fill();
      }
      if (node.kind === 'kelapa') {
        ctx.fillStyle = '#8b5a2b';
        ctx.beginPath(); ctx.arc(x + sway - 6, y - 44, 5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x + sway + 7, y - 42, 5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (node.kind === 'bambu') {
      ctx.strokeStyle = '#5da24a';
      ctx.lineWidth = 7;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath(); ctx.moveTo(x + k * 9, y); ctx.lineTo(x + k * 9 + sway, y - 58); ctx.stroke();
      }
    } else if (node.kind === 'batu') {
      ctx.fillStyle = '#9aa3ad';
      ctx.beginPath();
      ctx.moveTo(x - 20, y); ctx.lineTo(x - 12, y - 22); ctx.lineTo(x + 8, y - 26); ctx.lineTo(x + 20, y - 6); ctx.lineTo(x + 14, y); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7d868f';
      ctx.beginPath(); ctx.moveTo(x - 12, y - 22); ctx.lineTo(x + 8, y - 26); ctx.lineTo(x + 2, y - 10); ctx.closePath(); ctx.fill();
    } else if (node.kind === 'semak') {
      ctx.fillStyle = '#2f7a3a';
      ctx.beginPath(); ctx.arc(x - 10, y - 8, 14, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 10, y - 10, 15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y - 18, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e2574c';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.arc(x - 14 + i * 7, y - 12 - (i % 2) * 8, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    if (node.amount > 0 && node.amount < node.maxAmount) {
      text(`${node.amount}/${node.maxAmount}`, x, y - 62, 12, '#fff', 'center', true);
    }
    // Penanda titik kumpul yang sedang dikerjakan pemain.
    if (g.player.gatherTarget === node) {
      const p = g.player.gatherProgress;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(x - 22, y - 78, 44, 7);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(x - 22, y - 78, 44 * p, 7);
    }
  }

  function drawStructure(g, s) {
    const cam = g.camera;
    const x = s.x - cam.x, y = s.y - cam.y;
    if (s.type === 'api') {
      // Lingkaran batu + kayu + api beranimasi.
      ctx.fillStyle = '#8d9299';
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * 20, y + Math.sin(a) * 9, 6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x - 12, y - 2); ctx.lineTo(x + 12, y - 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 12, y - 6); ctx.lineTo(x + 12, y - 2); ctx.stroke();
      const f = 1 + Math.sin(g.time * 9) * 0.15;
      const glow = ctx.createRadialGradient(x, y - 14, 4, x, y - 14, 70);
      glow.addColorStop(0, 'rgba(255,180,60,0.55)');
      glow.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 70, y - 84, 140, 140);
      ctx.fillStyle = '#ff7b24';
      ctx.beginPath();
      ctx.moveTo(x, y - 34 * f); ctx.lineTo(x - 11, y - 6); ctx.lineTo(x + 11, y - 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(x, y - 22 * f); ctx.lineTo(x - 6, y - 6); ctx.lineTo(x + 6, y - 6); ctx.closePath(); ctx.fill();
      text('API UNGGUN', x, y + 26, 11, '#ffd166', 'center', true);
    } else if (s.type === 'pondok') {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.ellipse(x, y + 4, 46, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(x - 34, y - 30, 68, 34);
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.moveTo(x - 44, y - 28); ctx.lineTo(x, y - 66); ctx.lineTo(x + 44, y - 28); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#b07a3a';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(x - 30 + i * 16, y - 40); ctx.lineTo(x - 22 + i * 12, y - 56); ctx.stroke();
      }
      ctx.fillStyle = '#3a2410';
      ctx.fillRect(x - 10, y - 18, 20, 22);
      text('PONDOK', x, y + 26, 11, '#ffe1a1', 'center', true);
      if (s.hp < 100) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x - 24, y + 34, 48, 6);
        ctx.fillStyle = '#e2574c'; ctx.fillRect(x - 24, y + 34, 48 * (s.hp / 100), 6);
      }
    } else if (s.type === 'perangkap') {
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 4;
      ctx.strokeRect(x - 16, y - 14, 32, 16);
      ctx.beginPath(); ctx.moveTo(x - 16, y - 14); ctx.lineTo(x + 16, y + 2); ctx.moveTo(x + 16, y - 14); ctx.lineTo(x - 16, y + 2); ctx.stroke();
      text('PERANGKAP', x, y + 22, 10, '#ffe1a1', 'center', true);
    } else if (s.type === 'tombak') {
      ctx.strokeStyle = '#b07a3a';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x - 14, y + 10); ctx.lineTo(x + 14, y - 12); ctx.stroke();
      ctx.fillStyle = '#c8ccd2';
      ctx.beginPath(); ctx.moveTo(x + 14, y - 12); ctx.lineTo(x + 22, y - 20); ctx.lineTo(x + 8, y - 16); ctx.closePath(); ctx.fill();
    } else if (s.type === 'obor') {
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x, y - 16); ctx.stroke();
      ctx.fillStyle = '#ff9a2a';
      ctx.beginPath(); ctx.arc(x, y - 20, 6 + Math.sin(g.time * 10) * 1.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawThreat(g, t) {
    const cam = g.camera;
    const x = t.x - cam.x, y = t.y - cam.y;
    if (x < -80 || x > W + 80 || y < -80 || y > H + 80) return;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(x, y + 14, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
    if (t.kind === 'babi') {
      const dir = t.vx >= 0 ? 1 : -1;
      ctx.fillStyle = t.flash > 0 ? '#ff8a7a' : '#6b4a2f';
      ctx.beginPath(); ctx.ellipse(x, y, 30, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + dir * 26, y - 4, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8b48a';
      ctx.beginPath(); ctx.ellipse(x + dir * 38, y - 2, 6, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(x + dir * 34, y + 4); ctx.lineTo(x + dir * 40, y + 10); ctx.lineTo(x + dir * 30, y + 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3a2a18';
      ctx.beginPath(); ctx.arc(x + dir * 30, y - 8, 3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4a3220';
      ctx.lineWidth = 4;
      const leg = Math.sin(g.time * 10) * 5;
      ctx.beginPath(); ctx.moveTo(x - 16, y + 12); ctx.lineTo(x - 16 + leg, y + 22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 16, y + 12); ctx.lineTo(x + 16 - leg, y + 22); ctx.stroke();
    } else {
      // Makhluk kabut: wujud gelap berasap, mata ungu menyala.
      const wob = Math.sin(t.phase) * 6;
      ctx.fillStyle = 'rgba(40,20,70,0.75)';
      ctx.beginPath();
      ctx.ellipse(x, y - 6 + wob * 0.3, 22, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - 18, y + 10); ctx.quadraticCurveTo(x - 8 + wob, y + 34, x, y + 14);
      ctx.quadraticCurveTo(x + 8 - wob, y + 34, x + 18, y + 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c77dff';
      ctx.beginPath(); ctx.arc(x - 8, y - 12, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 8, y - 12, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(x - 8, y - 12, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 8, y - 12, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    // Bilah HP ancaman.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 24, y - 44, 48, 6);
    ctx.fillStyle = t.kind === 'babi' ? '#e2574c' : '#c77dff';
    ctx.fillRect(x - 24, y - 44, 48 * (t.hp / t.maxHp), 6);
    text(t.name, x, y - 50, 11, '#fff', 'center', true);
    if (t.state === 'menyeruduk') text('!! MENYERUDUK !!', x, y - 64, 12, '#ff5d5d', 'center', true);
  }

  function drawPlayer(g) {
    const cam = g.camera;
    const p = g.player;
    const x = p.x - cam.x, y = p.y - cam.y;
    const bob = p.moving ? Math.sin(g.time * 12) * 3 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(x, y + 16, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
    const blink = p.invulnerable > 0 && Math.floor(p.invulnerable * 10) % 2 === 0;
    if (!blink) {
      // Kaki.
      ctx.strokeStyle = '#5a3a22';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x - 5, y + 6); ctx.lineTo(x - 6, y + 16 - Math.abs(bob)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 5, y + 6); ctx.lineTo(x + 6, y + 16 - Math.abs(bob)); ctx.stroke();
      // Badan (baju merah).
      ctx.fillStyle = '#d64541';
      ctx.beginPath(); ctx.arc(x, y - 2 + bob * 0.3, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(x - 13, y - 4 + bob * 0.3, 26, 12);
      // Kepala + topi jerami.
      ctx.fillStyle = '#e8b48a';
      ctx.beginPath(); ctx.arc(x, y - 20 + bob * 0.3, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8c96a';
      ctx.beginPath(); ctx.ellipse(x, y - 26 + bob * 0.3, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y - 28 + bob * 0.3, 8, Math.PI, 0); ctx.fill();
      // Mata menghadap arah jalan.
      ctx.fillStyle = '#222';
      ctx.beginPath(); ctx.arc(x + p.facing * 4, y - 21 + bob * 0.3, 1.8, 0, Math.PI * 2); ctx.fill();
      // Tombak di tangan bila punya.
      if (g.hasTombak) {
        ctx.strokeStyle = '#b07a3a';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x + p.facing * 12, y + 4); ctx.lineTo(x + p.facing * 22, y - 26); ctx.stroke();
        ctx.fillStyle = '#c8ccd2';
        ctx.beginPath(); ctx.moveTo(x + p.facing * 22, y - 26); ctx.lineTo(x + p.facing * 28, y - 34); ctx.lineTo(x + p.facing * 16, y - 30); ctx.closePath(); ctx.fill();
      }
      // Ayunan serangan.
      if (p.swing > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x + p.facing * 20, y - 8, 26, -1.2, 1.2); ctx.stroke();
      }
    }
    text('ADRIAN', x, y - 44, 12, '#fff', 'center', true);
  }

  function drawParticles(g) {
    const cam = g.camera;
    for (const p of g.particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      if (p.kind === 'teks') {
        ctx.globalAlpha = a;
        text(p.text, p.x - cam.x, p.y - cam.y, p.size, p.color, 'center', true);
        ctx.globalAlpha = 1;
      } else if (p.kind === 'api') {
        ctx.fillStyle = `rgba(255,${140 + Math.floor(a * 80)},40,${a})`;
        ctx.beginPath(); ctx.arc(p.x - cam.x, p.y - cam.y, p.size * a + 1, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'daun') {
        ctx.fillStyle = `rgba(90,160,70,${a})`;
        ctx.beginPath(); ctx.ellipse(p.x - cam.x, p.y - cam.y, p.size, p.size * 0.5, p.life * 3, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = `rgba(255,220,120,${a})`;
        ctx.beginPath(); ctx.arc(p.x - cam.x, p.y - cam.y, p.size * a, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawWeather(g) {
    if (g.weather === 'hujan' || g.weather === 'badai') {
      const n = g.weather === 'badai' ? 90 : 45;
      ctx.strokeStyle = g.weather === 'badai' ? 'rgba(180,200,255,0.5)' : 'rgba(200,220,255,0.4)';
      ctx.lineWidth = 1.5;
      const wind = g.weather === 'badai' ? 8 : 2;
      for (let i = 0; i < n; i++) {
        const rx = ((i * 137 + g.time * 700) % (W + 40)) - 20;
        const ry = ((i * 211 + g.time * 900) % (H + 40)) - 20;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - wind, ry + 16); ctx.stroke();
      }
      if (g.weather === 'badai') {
        ctx.fillStyle = 'rgba(20,30,60,0.25)';
        ctx.fillRect(0, 0, W, H);
      }
    }
  }

  function drawNightDarkness(g) {
    const sky = skyColors(g);
    if (sky.dark <= 0) return;
    ctx.fillStyle = `rgba(6,10,30,${sky.dark * 0.55})`;
    ctx.fillRect(0, 0, W, H);
    // Lubang cahaya: api unggun, obor, dan pemain (lentera/obor).
    ctx.globalCompositeOperation = 'lighter';
    const lights = [];
    for (const s of g.world.structures) {
      if (s.type === 'api') lights.push({ x: s.x - g.camera.x, y: s.y - g.camera.y - 10, r: 190 });
      if (s.type === 'obor') lights.push({ x: s.x - g.camera.x, y: s.y - g.camera.y - 16, r: 120 });
    }
    const pr = 120 + (g.upgrades.lentera ? 70 : 0) + (g.hasObor ? 50 : 0);
    lights.push({ x: g.player.x - g.camera.x, y: g.player.y - g.camera.y - 10, r: pr });
    for (const L of lights) {
      const grad = ctx.createRadialGradient(L.x, L.y, 8, L.x, L.y, L.r);
      grad.addColorStop(0, 'rgba(255,190,90,0.5)');
      grad.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(L.x - L.r, L.y - L.r, L.r * 2, L.r * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // ---- HUD ----
  function drawHud(g) {
    // Bilah atas.
    ctx.fillStyle = 'rgba(6,18,30,0.78)';
    ctx.fillRect(0, 0, W, 56);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(0, 56, W, 3);
    const clock = g.clockText;
    text(`HARI ${g.day}/7`, 18, 36, 26, '#ffd166', 'left', true);
    text(clock, 150, 36, 22, '#fff', 'left', true);
    text(g.isNight ? '☾ MALAM' : '☀ SIANG', 250, 36, 18, g.isNight ? '#c77dff' : '#ffd166', 'left', true);
    text(`SUHU ${g.suhu}°C`, 380, 36, 18, '#fff', 'left');
    text(`CUACA: ${g.weather.toUpperCase()}`, 500, 36, 18, '#fff', 'left');
    text(`KAPAL ${g.shipKm.toFixed(1)} KM — TIBA HARI 7`, 700, 36, 16, '#7ec8f7', 'left', true);
    text(`SKOR ${g.score.toLocaleString('id-ID')}`, W - 18, 36, 20, '#fff', 'right', true);

    // Panel kiri: HP / lapar / energi.
    panel(16, 72, 236, 148, 'rgba(6,18,30,0.72)');
    text('ADRIAN — PENYINTAS', 28, 96, 13, '#ffd166', 'left', true);
    text('HP', 28, 122, 13, '#fff', 'left', true);
    bar(70, 110, 168, 14, g.player.hp / CONFIG.maxHp, '#e2574c');
    text(`${Math.ceil(g.player.hp)}/100`, 242, 122, 12, '#fff', 'right', true);
    text('LAPAR', 28, 148, 13, '#fff', 'left', true);
    bar(70, 136, 168, 14, g.player.hunger / CONFIG.maxHunger, '#ff9a2a');
    text(`${Math.ceil(g.player.hunger)}/100`, 242, 148, 12, '#fff', 'right', true);
    text('ENERGI', 28, 174, 13, '#fff', 'left', true);
    bar(70, 162, 168, 14, g.player.energy / CONFIG.maxEnergy, '#7fb069');
    text(`${Math.ceil(g.player.energy)}/100`, 242, 174, 12, '#fff', 'right', true);
    text(g.hasTombak ? 'SENJATA: TOMBAK ✓' : 'SENJATA: TANGAN KOSONG', 28, 202, 12, g.hasTombak ? '#7fb069' : '#ff9a9a', 'left', true);

    // Panel kanan: tujuan hari + ancaman + progres kapal.
    panel(W - 268, 72, 252, 190, 'rgba(6,18,30,0.72)');
    text(`TUJUAN HARI ${g.day}`, W - 256, 96, 13, '#ffd166', 'left', true);
    text(g.goal.text, W - 256, 118, 14, '#fff', 'left', true);
    bar(W - 256, 126, 228, 12, g.goalProgress, g.goalDone ? '#7fb069' : '#7ec8f7');
    text(g.goalDone ? 'SELESAI ✓' : `${g.goalProgressText}`, W - 28, 158, 12, '#fff', 'right', true);
    text('ANCAMAN DI PULAU', W - 256, 182, 12, '#ff9a9a', 'left', true);
    text(g.threatSummary, W - 256, 202, 13, '#fff', 'left');
    // Progres kapal.
    text('KAPAL → PULAU', W - 256, 230, 12, '#7ec8f7', 'left', true);
    ctx.strokeStyle = '#7ec8f7';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(W - 256, 244); ctx.lineTo(W - 40, 244); ctx.stroke();
    const shipX = W - 40 - (g.shipKm / CONFIG.shipStartKm) * 216;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.moveTo(shipX, 238); ctx.lineTo(shipX + 10, 244); ctx.lineTo(shipX, 250); ctx.lineTo(shipX - 10, 244); ctx.closePath(); ctx.fill();
    text('⛵', shipX, 258, 12, '#ffd166', 'center');
    text('🏝', W - 40, 258, 12, '#fff', 'center');

    // Log peristiwa (kiri bawah) dengan latar gelap supaya terbaca.
    const logLines = g.log.slice(Math.max(0, g.log.length - 3));
    ctx.fillStyle = 'rgba(6,18,30,0.55)';
    ctx.fillRect(10, 588, 400, logLines.length * 18 + 10);
    let ly = 604;
    for (const line of logLines) {
      text(line, 18, ly, 13, 'rgba(255,255,255,0.9)', 'left');
      ly += 18;
    }

    // Inventaris (tengah bawah).
    const invKeys = ['kayu', 'batu', 'makanan', 'serat'];
    const slotW = 104;
    const invX = (W - invKeys.length * (slotW + 8)) / 2;
    invKeys.forEach((k, i) => {
      const x = invX + i * (slotW + 8);
      panel(x, 648, slotW, 56, 'rgba(6,18,30,0.78)');
      ctx.fillStyle = RESOURCE_COLORS[k];
      ctx.fillRect(x + 10, 664, 16, 16);
      text(RESOURCE_NAMES[k], x + 32, 677, 12, '#fff', 'left', true);
      text(`${g.inv[k] || 0} / ${g.inventoryCap}`, x + 10, 696, 14, '#ffd166', 'left', true);
    });

    // Tombol bangun (kanan bawah) — 1..5.
    g.ui.buildButtons = [];
    RECIPES.forEach((r, i) => {
      const x = W - 268 + i * 52;
      const afford = g.canAffordRecipe(r);
      const y = 648;
      ctx.fillStyle = afford ? 'rgba(20,60,40,0.85)' : 'rgba(40,20,20,0.85)';
      ctx.fillRect(x, y, 48, 56);
      ctx.strokeStyle = afford ? '#7fb069' : '#666';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, 46, 54);
      text(`${i + 1}`, x + 24, y + 18, 12, '#ffd166', 'center', true);
      text(r.name.split(' ')[0], x + 24, y + 36, 9, '#fff', 'center', true);
      text(Object.values(r.cost).join('+'), x + 24, y + 50, 10, '#ccc', 'center');
      g.ui.buildButtons.push({ x, y, w: 48, h: 56, key: r.key });
    });
    text('1-5 BANGUN • E KUMPUL • F MAKAN • C KARTU • M PETA', W - 18, 640, 11, 'rgba(255,255,255,0.75)', 'right');
  }

  // ---- layar overlay ----
  function drawTitle(g) {
    ctx.fillStyle = 'rgba(4,12,24,0.55)';
    ctx.fillRect(0, 0, W, H);
    text('BERTAHAN DI', W / 2, 190, 44, '#fff', 'center', true);
    text('NUSANTARA', W / 2, 250, 64, '#ffd166', 'center', true);
    text('7 HARI • 12 RESEP • 5 ANCAMAN • 3 PULAU', W / 2, 300, 22, '#7ec8f7', 'center', true);
    text('Terjebak di pulau tropis. Kumpulkan, bangun, bertahan —', W / 2, 360, 18, '#fff', 'center');
    text('sampai kapal penyelamat datang di fajar Hari ke-7.', W / 2, 386, 18, '#fff', 'center');
    text('WASD bergerak • E mengumpulkan • 1-5 membangun • Spasi menyerang', W / 2, 440, 16, '#ddd', 'center');
    text('F makan • C kartu pilihan • M peta pulau • P jeda', W / 2, 466, 16, '#ddd', 'center');
    text('KLIK / SPASI UNTUK MULAI', W / 2, 540, 22, '#ffd166', 'center', true);
  }

  function drawChoice(g) {
    ctx.fillStyle = 'rgba(4,10,22,0.72)';
    ctx.fillRect(0, 0, W, H);
    text('SENJA TIBA — PILIH 1 DARI 3', W / 2, 120, 34, '#ffd166', 'center', true);
    text(`Hari ${g.day} berakhir. Pilih bekal untuk malam dan hari esok.`, W / 2, 152, 16, '#fff', 'center');
    g.ui.choiceCards = [];
    const cw = 300, ch = 330, gap = 30;
    const startX = (W - (cw * 3 + gap * 2)) / 2;
    g.choiceCards.forEach((card, i) => {
      const x = startX + i * (cw + gap);
      const y = 200;
      panel(x, y, cw, ch, 'rgba(14,32,52,0.95)');
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(x + cw / 2, y + 70, 34, 0, Math.PI * 2); ctx.fill();
      text(`${i + 1}`, x + cw / 2, y + 80, 30, '#1a2a3a', 'center', true);
      text(card.name, x + cw / 2, y + 150, 22, '#fff', 'center', true);
      // Bungkus deskripsi dua baris.
      const words = card.desc.split(' ');
      let line = '';
      const lines = [];
      for (const w of words) {
        if ((line + ' ' + w).trim().length > 26) { lines.push(line.trim()); line = w; } else line += ' ' + w;
      }
      lines.push(line.trim());
      lines.forEach((ln, li) => text(ln, x + cw / 2, y + 190 + li * 24, 15, '#ddd', 'center'));
      text(`TEKAN ${i + 1} / KLIK`, x + cw / 2, y + ch - 30, 15, '#ffd166', 'center', true);
      g.ui.choiceCards.push({ x, y, w: cw, h: ch, index: i });
    });
    text('Kartu yang tidak dipilih hilang sampai senja berikutnya.', W / 2, 580, 14, 'rgba(255,255,255,0.7)', 'center');
  }

  function drawReport(g) {
    const rep = g.nightReport;
    const pw = 560, ph = 470;
    const px = 60, py = 120;
    panel(px, py, pw, ph, 'rgba(10,16,34,0.94)');
    text(`LAPORAN MALAM — HARI ${rep.fromDay} → ${rep.toDay}`, px + 28, py + 44, 22, '#ffd166', 'left', true);
    text('Apa yang terjadi semalam, dan kenapa.', px + 28, py + 72, 14, '#ccc', 'left');
    let y = py + 112;
    for (const row of rep.rows) {
      ctx.fillStyle = row.good ? '#7fb069' : '#e2574c';
      ctx.beginPath(); ctx.arc(px + 40, y - 5, 7, 0, Math.PI * 2); ctx.fill();
      text(row.text, px + 58, y, 16, '#fff', 'left');
      text(row.value, px + pw - 28, y, 16, row.good ? '#7fb069' : '#ff9a9a', 'right', true);
      y += 34;
    }
    ctx.fillStyle = 'rgba(255,214,130,0.35)';
    ctx.fillRect(px + 28, y + 4, pw - 56, 2);
    y += 34;
    text('KENAPA INI TERJADI', px + 28, y, 13, '#ffd166', 'left', true);
    y += 26;
    for (const why of rep.why) {
      text('• ' + why, px + 28, y, 14, '#ddd', 'left');
      y += 24;
    }
    text('KLIK / SPASI UNTUK LANJUT KE HARI BERIKUTNYA', px + pw / 2, py + ph - 22, 14, '#ffd166', 'center', true);
  }

  function drawMap(g) {
    ctx.fillStyle = 'rgba(4,10,22,0.8)';
    ctx.fillRect(0, 0, W, H);
    const mx = 90, my = 70, mw = W - 180, mh = 480;
    panel(mx, my, mw, mh, 'rgba(10,28,48,0.95)');
    text('PETA NUSANTARA — 3 PULAU', mx + 28, my + 40, 24, '#ffd166', 'left', true);
    text(`Kapal penyelamat ${g.shipKm.toFixed(1)} km lagi — tiba fajar Hari 7`, mx + 28, my + 68, 15, '#7ec8f7', 'left');
    // Laut peta.
    ctx.fillStyle = '#14486e';
    ctx.fillRect(mx + 20, my + 90, mw - 40, mh - 190);
    const seaH = mh - 190;
    for (const isl of ISLANDS) {
      const ix = mx + 20 + isl.x * (mw - 40);
      const iy = my + 90 + isl.y * seaH;
      const ir = isl.r * seaH;
      ctx.fillStyle = '#e8d29a';
      ctx.beginPath(); ctx.arc(ix, iy, ir, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#57a84f';
      ctx.beginPath(); ctx.arc(ix, iy, ir * 0.86, 0, Math.PI * 2); ctx.fill();
      text(isl.name, ix, iy - ir - 8, 14, '#fff', 'center', true);
      text(isl.note, ix, iy + ir + 18, 11, '#cfe8ff', 'center');
      if (isl.name === 'PULAU UTAMA') {
        ctx.fillStyle = '#d64541';
        ctx.beginPath(); ctx.arc(ix, iy, 7, 0, Math.PI * 2); ctx.fill();
        text('KAMU', ix, iy - 14, 12, '#fff', 'center', true);
      }
    }
    // Rute kapal: dari tepi kanan atas menuju Pulau Utama.
    const shipFx = 1 - g.shipKm / CONFIG.shipStartKm;
    const sx = mx + mw - 60 - shipFx * (mw * 0.42);
    const sy = my + 110 + shipFx * 130;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.moveTo(sx, sy - 12); ctx.lineTo(sx + 16, sy + 6); ctx.lineTo(sx - 16, sy + 6); ctx.closePath(); ctx.fill();
    text('⛵ KAPAL', sx, sy - 18, 13, '#ffd166', 'center', true);
    // Progres 7 hari.
    text('PROGRES 7 HARI', mx + 28, my + mh - 56, 15, '#ffd166', 'left', true);
    for (let d = 1; d <= 7; d++) {
      const dx = mx + 200 + (d - 1) * 62;
      const dy = my + mh - 62;
      ctx.fillStyle = d < g.day ? '#7fb069' : d === g.day ? '#ffd166' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(dx, dy, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#10203a';
      text(`${d}`, dx, dy + 5, 14, '#10203a', 'center', true);
      if (d === g.day) text('KAMU', dx, dy + 32, 10, '#ffd166', 'center', true);
    }
    text('M / KLIK UNTUK TUTUP', W / 2, my + mh + 40, 16, '#ffd166', 'center', true);
  }

  function drawEnd(g, win) {
    ctx.fillStyle = 'rgba(4,12,24,0.7)';
    ctx.fillRect(0, 0, W, H);
    if (win) {
      text('TERSELAMATKAN!', W / 2, 170, 54, '#7fb069', 'center', true);
      text('Kapal penyelamat datang di fajar Hari ke-7. Kamu pulang.', W / 2, 220, 20, '#fff', 'center');
    } else {
      text('KAMU TIDAK BERTAHAN', W / 2, 170, 50, '#e2574c', 'center', true);
      text(`Pulau mengalahkanmu di Hari ke-${g.day}.`, W / 2, 220, 20, '#fff', 'center');
    }
    const lines = [
      `SKOR AKHIR: ${g.score.toLocaleString('id-ID')}`,
      `Hari bertahan: ${g.day} / 7 • Babi dikalahkan: ${g.stats.babi} • Makhluk diusir: ${g.stats.makhluk}`,
      `Bahan dikumpulkan: ${g.stats.gathered} • Bangunan dibuat: ${g.stats.built} • Kartu dipilih: ${g.ownedUpgrades.length}`,
      `Jarak kapal saat akhir: ${g.shipKm.toFixed(1)} km`,
    ];
    lines.forEach((ln, i) => text(ln, W / 2, 290 + i * 34, 18, '#ddd', 'center'));
    text('TEKAN R UNTUK MAIN LAGI', W / 2, 470, 20, '#ffd166', 'center', true);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(4,10,22,0.6)';
    ctx.fillRect(0, 0, W, H);
    text('JEDA', W / 2, H / 2 - 10, 54, '#fff', 'center', true);
    text('Tekan P untuk lanjut', W / 2, H / 2 + 40, 18, '#ddd', 'center');
  }

  function draw(g) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b1e2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(g);
    drawSeaAndIsland(g);
    for (const node of g.world.nodes) drawNode(g, node);
    for (const s of g.world.structures) drawStructure(g, s);
    for (const t of g.threats) drawThreat(g, t);
    drawPlayer(g);
    drawParticles(g);
    drawWeather(g);
    drawNightDarkness(g);
    // Penanda tujuan: panah ke titik kumpul terdekat saat pemain diam.
    if (g.screen === SCREEN_PLAY && g.hintNode) {
      const hx = g.hintNode.x - g.camera.x, hy = g.hintNode.y - g.camera.y;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.moveTo(hx, hy - 78); ctx.lineTo(hx - 8, hy - 64); ctx.lineTo(hx + 8, hy - 64); ctx.closePath(); ctx.fill();
    }
    if (g.screen !== SCREEN_TITLE) drawHud(g);
    if (g.screen === SCREEN_TITLE) drawTitle(g);
    else if (g.screen === SCREEN_CHOICE) drawChoice(g);
    else if (g.screen === SCREEN_REPORT) drawReport(g);
    else if (g.screen === SCREEN_MAP) drawMap(g);
    else if (g.screen === SCREEN_PAUSED) drawPaused();
    else if (g.screen === SCREEN_OVER) drawEnd(g, false);
    else if (g.screen === SCREEN_WIN) drawEnd(g, true);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize, view: () => ({ scale: view.scale, x: view.x, y: view.y }) };
}
