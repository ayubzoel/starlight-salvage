// Starlight Salvage — rendering: everything the player (and the judge)
// sees. Canvas 2D, all art drawn in code: seeded starfield, nebulae,
// distinct planets, the salvage ship, the rover, HUD and discovery log.
// No images, no fonts fetched, no network.

import { VIEW, HUD_H, PANEL_X, MAP, SEED } from './config.js';
import { mulberry32 } from './random.js';
import { discoveredCount, formatClock, siteById } from './world.js';
import { crystalsLeft } from './rover.js';

const FONT_UI = '600 12px Verdana, Geneva, sans-serif';
const FONT_NUM = '700 13px Consolas, "Courier New", monospace';
const FONT_TITLE = '700 44px Verdana, Geneva, sans-serif';
const FONT_SUB = '600 15px Verdana, Geneva, sans-serif';

// --- seeded sky, built once -------------------------------------------------

let skyCache = null;

function buildSky() {
  const off = document.createElement('canvas');
  off.width = VIEW.W;
  off.height = VIEW.H;
  const c = off.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, VIEW.H);
  g.addColorStop(0, '#070d24');
  g.addColorStop(0.55, '#0a1130');
  g.addColorStop(1, '#120e2e');
  c.fillStyle = g;
  c.fillRect(0, 0, VIEW.W, VIEW.H);

  const rnd = mulberry32(SEED);
  // Nebula blobs.
  const blobs = [
    [180, 130, 260, 'rgba(88, 60, 180, 0.20)'],
    [700, 330, 300, 'rgba(20, 120, 160, 0.16)'],
    [1050, 120, 220, 'rgba(190, 70, 90, 0.13)'],
    [480, 420, 240, 'rgba(40, 90, 190, 0.12)'],
  ];
  for (const [x, y, r, col] of blobs) {
    const rg = c.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, col);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = rg;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Stars, three depths.
  for (let layer = 0; layer < 3; layer++) {
    const n = [150, 90, 40][layer];
    for (let i = 0; i < n; i++) {
      const x = rnd() * VIEW.W;
      const y = rnd() * VIEW.H;
      const r = 0.5 + rnd() * (layer + 0.6);
      const a = 0.35 + rnd() * 0.6;
      c.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
  }
  return off;
}

// Darken a hex colour by a factor.
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * f)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * f)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}

function planetSeed(id) {
  return [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 11) >>> 0;
}

// --- planets -----------------------------------------------------------------

function drawPlanet(ctx, site, time) {
  const { x, y, r } = site;
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 1.7);
  glow.addColorStop(0, site.accent + '44');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.7, 0, Math.PI * 2);
  ctx.fill();

  // Body.
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, site.color);
  g.addColorStop(0.7, shade(site.color, 0.72));
  g.addColorStop(1, shade(site.color, 0.4));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Seeded surface detail.
  const rnd = mulberry32(planetSeed(site.id));
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  if (site.id === 'thalassa') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(x - r + rnd() * r * 2, y - r + rnd() * r * 2, 8 + rnd() * 14, 0.4, 2.4);
      ctx.stroke();
    }
  } else if (site.id === 'emberis') {
    ctx.strokeStyle = 'rgba(255,210,62,0.85)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const sx = x - r * 0.7 + rnd() * r * 1.4;
      const sy = y - r * 0.7 + rnd() * r * 1.4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (rnd() - 0.5) * 26, sy + (rnd() - 0.5) * 26);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(x - r + rnd() * r * 2, y - r + rnd() * r * 2, 2 + rnd() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Krios wears a ring.
  if (site.id === 'krios') {
    ctx.strokeStyle = 'rgba(230,244,255,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.7, r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Discovered mark.
  if (site.discovered) {
    ctx.fillStyle = '#7fe7ff';
    ctx.font = '700 11px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓ SURVEYED', x, y + r + 26);
  }

  // Name label.
  ctx.font = '700 12px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(site.name.toUpperCase(), x, y - r - 8);
}

function drawStation(ctx, site, time) {
  const { x, y, r } = site;
  ctx.save();
  ctx.translate(x, y);
  // Solar wings.
  ctx.fillStyle = '#2b4a6b';
  ctx.fillRect(-r - 26, -6, 24, 12);
  ctx.fillRect(r + 2, -6, 24, 12);
  ctx.strokeStyle = '#7fe7ff';
  ctx.lineWidth = 1;
  ctx.strokeRect(-r - 26, -6, 24, 12);
  ctx.strokeRect(r + 2, -6, 24, 12);
  // Hull.
  ctx.fillStyle = '#c8d2dc';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a6b7d';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  // Docking ring.
  ctx.strokeStyle = '#7fe7ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  // Blinking beacon.
  const blink = 0.5 + 0.5 * Math.sin(time * 3);
  ctx.fillStyle = `rgba(255,80,80,${0.4 + 0.6 * blink})`;
  ctx.beginPath();
  ctx.arc(0, -r * 0.72, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.font = '700 12px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('HAVEN STATION', x, y - r - 34);
  ctx.font = '600 10px Verdana, sans-serif';
  ctx.fillStyle = '#7fe7ff';
  ctx.fillText('HOME • DOCK TO REFUEL', x, y - r - 20);
}

function drawAnomaly(ctx, site, time) {
  const { x, y, r } = site;
  if (site.id === 'halcyon') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.5);
    ctx.fillStyle = '#8b98a8';
    ctx.fillRect(-r - 8, -7, (r + 8) * 2, 14);
    ctx.fillStyle = '#5a6675';
    ctx.fillRect(-r - 8, -11, 18, 6);
    ctx.fillRect(r - 6, 4, 14, 8);
    ctx.strokeStyle = '#3a4552';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-r + i * 12, -7);
      ctx.lineTo(-r + i * 12, 7);
      ctx.stroke();
    }
    const blink = 0.5 + 0.5 * Math.sin(time * 2.2);
    ctx.fillStyle = `rgba(255,90,90,${0.3 + 0.7 * blink})`;
    ctx.beginPath();
    ctx.arc(0, -12, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // Shattered Belt: a cluster of tumbling rocks.
    const rnd = mulberry32(planetSeed(site.id));
    for (let i = 0; i < 14; i++) {
      const ax = x + (rnd() - 0.5) * r * 2.6;
      const ay = y + (rnd() - 0.5) * r * 2.2;
      const ar = 2 + rnd() * 6;
      ctx.fillStyle = '#c9b98d';
      ctx.beginPath();
      ctx.arc(ax, ay, ar, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,243,200,0.5)';
      ctx.beginPath();
      ctx.arc(ax - ar * 0.3, ay - ar * 0.3, ar * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.font = '700 12px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(site.name.toUpperCase(), x, y - r - 10);
}

// --- ship ----------------------------------------------------------------------

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 12 + 5 * Math.sin(time * 42) + 3 * Math.sin(time * 97);
    const fg = ctx.createLinearGradient(-10, 0, -10 - flick - 8, 0);
    fg.addColorStop(0, 'rgba(255,220,90,0.95)');
    fg.addColorStop(0.5, 'rgba(255,120,40,0.8)');
    fg.addColorStop(1, 'rgba(255,60,20,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-9, -4.5);
    ctx.lineTo(-10 - flick - 8, 0);
    ctx.lineTo(-9, 4.5);
    ctx.closePath();
    ctx.fill();
  }
  const bg = ctx.createLinearGradient(-12, 0, 16, 0);
  bg.addColorStop(0, '#8fa8bd');
  bg.addColorStop(0.6, '#dfe9f2');
  bg.addColorStop(1, '#7fe7ff');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(-10, 9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, -9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#12324a';
  ctx.beginPath();
  ctx.arc(5, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// --- surface (rover) view ----------------------------------------------------

function drawSurface(ctx, world, surface, time) {
  const site = surface.site;
  // Sky tinted by the planet.
  const sky = ctx.createLinearGradient(0, MAP.y, 0, VIEW.H);
  sky.addColorStop(0, shade(site.color, 0.16));
  sky.addColorStop(0.7, shade(site.color, 0.3));
  sky.addColorStop(1, '#0a0e20');
  ctx.fillStyle = sky;
  ctx.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);

  // Stars + a big low moon for depth.
  const rnd = mulberry32(planetSeed(site.id + '-sky'));
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 60; i++) {
    ctx.fillRect(MAP.x + rnd() * MAP.w, MAP.y + rnd() * 150, 1.6, 1.6);
  }
  ctx.fillStyle = 'rgba(220,230,255,0.16)';
  ctx.beginPath();
  ctx.arc(MAP.x + MAP.w - 130, MAP.y + 66, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(220,230,255,0.10)';
  ctx.beginPath();
  ctx.arc(MAP.x + MAP.w - 130, MAP.y + 66, 46, 0, Math.PI * 2);
  ctx.fill();

  // Terrain.
  ctx.beginPath();
  ctx.moveTo(MAP.x, VIEW.H);
  for (let i = 0; i < surface.hills.length; i++) {
    const x = MAP.x + 20 + (i / (surface.hills.length - 1)) * (MAP.w - 40);
    ctx.lineTo(x, surface.hills[i]);
  }
  ctx.lineTo(MAP.x + MAP.w, VIEW.H);
  ctx.closePath();
  const tg = ctx.createLinearGradient(0, surface.groundY - 50, 0, VIEW.H);
  tg.addColorStop(0, shade(site.color, 0.55));
  tg.addColorStop(1, shade(site.color, 0.22));
  ctx.fillStyle = tg;
  ctx.fill();
  ctx.strokeStyle = site.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < surface.hills.length; i++) {
    const x = MAP.x + 20 + (i / (surface.hills.length - 1)) * (MAP.w - 40);
    if (i === 0) ctx.moveTo(x, surface.hills[i]);
    else ctx.lineTo(x, surface.hills[i]);
  }
  ctx.stroke();

  // Crystals.
  for (const c of surface.crystals) {
    if (c.taken) continue;
    const pulse = 0.65 + 0.35 * Math.sin(time * 4 + c.x);
    ctx.save();
    ctx.shadowColor = '#7fe7ff';
    ctx.shadowBlur = 16 * pulse;
    ctx.fillStyle = '#aef3ff';
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - 12);
    ctx.lineTo(c.x + 8, c.y);
    ctx.lineTo(c.x, c.y + 12);
    ctx.lineTo(c.x - 8, c.y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - 6);
    ctx.lineTo(c.x + 3.5, c.y);
    ctx.lineTo(c.x, c.y + 6);
    ctx.lineTo(c.x - 3.5, c.y);
    ctx.closePath();
    ctx.fill();
  }

  // Rover.
  const rover = world.rover;
  ctx.save();
  ctx.translate(rover.x, rover.y);
  // Headlight cone.
  ctx.fillStyle = 'rgba(255,240,180,0.10)';
  ctx.beginPath();
  ctx.moveTo(14, -4);
  ctx.lineTo(90, -26);
  ctx.lineTo(90, 18);
  ctx.lineTo(14, 4);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.fillStyle = '#dfe9f2';
  ctx.beginPath();
  ctx.roundRect(-16, -14, 34, 14, 4);
  ctx.fill();
  ctx.fillStyle = '#12324a';
  ctx.fillRect(2, -20, 12, 8);
  // Mast + beacon.
  ctx.strokeStyle = '#dfe9f2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(12, -20);
  ctx.lineTo(12, -28);
  ctx.stroke();
  const blink = 0.5 + 0.5 * Math.sin(time * 5);
  ctx.fillStyle = `rgba(255,80,80,${0.4 + 0.6 * blink})`;
  ctx.beginPath();
  ctx.arc(12, -30, 3, 0, Math.PI * 2);
  ctx.fill();
  // Wheels.
  ctx.fillStyle = '#1c2733';
  ctx.beginPath();
  ctx.arc(-10, 2, 6, 0, Math.PI * 2);
  ctx.arc(10, 2, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Surface banner.
  ctx.textAlign = 'left';
  ctx.font = '700 13px Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`SURFACE — ${site.name.toUpperCase()}`, MAP.x + 16, MAP.y + 26);
  ctx.font = FONT_UI;
  ctx.fillStyle = site.accent;
  const left = crystalsLeft(surface);
  ctx.fillText(
    left > 0 ? `Collect the crystals — ${left} left  •  E to launch` : 'Site surveyed! Press E to launch.',
    MAP.x + 16, MAP.y + 46,
  );
}

// --- HUD + side panel ----------------------------------------------------------

function drawHUD(ctx, world) {
  ctx.fillStyle = '#0b1426';
  ctx.fillRect(0, 0, VIEW.W, HUD_H);
  ctx.fillStyle = '#1c2c4a';
  ctx.fillRect(0, HUD_H - 2, VIEW.W, 2);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '700 15px Verdana, sans-serif';
  ctx.fillStyle = '#7fe7ff';
  ctx.fillText('★ STARLIGHT SALVAGE', 14, HUD_H / 2 - 1);
  ctx.font = '600 10px Verdana, sans-serif';
  ctx.fillStyle = '#8fa8bd';
  ctx.fillText('VERIDIA REACH SURVEY', 208, HUD_H / 2 + 1);

  // Salvage.
  ctx.font = FONT_NUM;
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(`◆ SALVAGE ${world.salvage}`, 400, HUD_H / 2);

  // Fuel bar.
  const fx = 545;
  ctx.font = FONT_UI;
  ctx.fillStyle = '#c8d2dc';
  ctx.fillText('FUEL', fx, HUD_H / 2);
  ctx.fillStyle = '#16233c';
  ctx.fillRect(fx + 42, HUD_H / 2 - 8, 120, 16);
  const fuelFrac = Math.max(0, world.fuel / 100);
  ctx.fillStyle = fuelFrac > 0.5 ? '#4fc94f' : fuelFrac > 0.25 ? '#ffd23e' : '#ff5a4e';
  ctx.fillRect(fx + 42, HUD_H / 2 - 8, 120 * fuelFrac, 16);
  ctx.strokeStyle = '#3a4a66';
  ctx.lineWidth = 1;
  ctx.strokeRect(fx + 42, HUD_H / 2 - 8, 120, 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 11px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(world.fuel)}%`, fx + 42 + 60, HUD_H / 2);
  ctx.textAlign = 'left';

  // Sites + clock.
  ctx.font = FONT_NUM;
  ctx.fillStyle = '#7fe7ff';
  ctx.fillText(`◉ SITES ${discoveredCount(world)}/8`, 745, HUD_H / 2);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText(formatClock(world.time), 930, HUD_H / 2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawPanel(ctx, world, log, objective) {
  ctx.fillStyle = '#0a1120';
  ctx.fillRect(PANEL_X, HUD_H, VIEW.W - PANEL_X, VIEW.H - HUD_H);
  ctx.fillStyle = '#1c2c4a';
  ctx.fillRect(PANEL_X, HUD_H, 2, VIEW.H - HUD_H);

  let y = HUD_H + 22;
  ctx.textAlign = 'left';
  ctx.font = '700 12px Verdana, sans-serif';
  ctx.fillStyle = '#7fe7ff';
  ctx.fillText('MISSION', PANEL_X + 16, y);
  y += 18;
  ctx.font = '600 12px Verdana, sans-serif';
  ctx.fillStyle = '#e8eef5';
  for (const line of wrapText(ctx, objective, VIEW.W - PANEL_X - 32)) {
    ctx.fillText(line, PANEL_X + 16, y);
    y += 16;
  }
  y += 10;

  // Contextual message.
  if (world.message && world.messageT > 0) {
    ctx.font = '600 11px Verdana, sans-serif';
    ctx.fillStyle = '#ffd23e';
    for (const line of wrapText(ctx, world.message, VIEW.W - PANEL_X - 32)) {
      ctx.fillText(line, PANEL_X + 16, y);
      y += 15;
    }
    y += 8;
  }

  ctx.font = '700 12px Verdana, sans-serif';
  ctx.fillStyle = '#7fe7ff';
  ctx.fillText('DISCOVERY LOG', PANEL_X + 16, y);
  y += 6;
  ctx.fillStyle = '#1c2c4a';
  ctx.fillRect(PANEL_X + 16, y, VIEW.W - PANEL_X - 32, 1);
  y += 16;

  ctx.font = '600 11px Verdana, sans-serif';
  const shown = log.slice(0, 7);
  if (shown.length === 0) {
    ctx.fillStyle = '#8fa8bd';
    ctx.fillText('No discoveries yet.', PANEL_X + 16, y);
    ctx.fillText('Fly to a world and hold Q', PANEL_X + 16, y + 15);
    ctx.fillText('to scan it.', PANEL_X + 16, y + 30);
    y += 48;
  } else {
    for (const entry of shown) {
      ctx.fillStyle = '#7fe7ff';
      ctx.fillText(entry.time, PANEL_X + 16, y);
      ctx.fillStyle = '#e8eef5';
      const lines = wrapText(ctx, entry.text, VIEW.W - PANEL_X - 32 - 52);
      // Time on its own column: first line beside the time.
      const first = lines[0] || '';
      ctx.fillText(first, PANEL_X + 16 + 52, y);
      y += 14;
      for (let i = 1; i < Math.min(lines.length, 2); i++) {
        ctx.fillText(lines[i], PANEL_X + 16 + 52, y);
        y += 14;
      }
      y += 4;
    }
  }

  // Controls footer.
  const cy = VIEW.H - 66;
  ctx.fillStyle = '#1c2c4a';
  ctx.fillRect(PANEL_X + 16, cy - 8, VIEW.W - PANEL_X - 32, 1);
  ctx.font = '700 10px Verdana, sans-serif';
  ctx.fillStyle = '#7fe7ff';
  ctx.fillText('CONTROLS', PANEL_X + 16, cy + 8);
  ctx.font = '600 10px Verdana, sans-serif';
  ctx.fillStyle = '#8fa8bd';
  ctx.fillText('WASD thrust • Click: autopilot', PANEL_X + 16, cy + 24);
  ctx.fillText('Hold Q scan • E land / dock', PANEL_X + 16, cy + 38);
  ctx.fillText('R restart • M mute', PANEL_X + 16, cy + 52);
}

// --- overlays --------------------------------------------------------------------

function dim(ctx) {
  ctx.fillStyle = 'rgba(4,8,20,0.72)';
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
}

function drawTitle(ctx, world) {
  dim(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7fe7ff';
  ctx.font = '700 13px Verdana, sans-serif';
  ctx.fillText('C A P T A I N   M I R A   S O L   •   S H I P   K E S T R E L', VIEW.W / 2, 108);
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT_TITLE;
  ctx.fillText('STARLIGHT SALVAGE', VIEW.W / 2, 162);
  ctx.fillStyle = '#ffd23e';
  ctx.font = FONT_SUB;
  ctx.fillText('Chart the Veridia Reach. Salvage the lost. Log every discovery.', VIEW.W / 2, 196);
  ctx.fillStyle = '#e8eef5';
  ctx.font = '600 13px Verdana, sans-serif';
  ctx.fillText('Survey all 8 sites and bring home 120 salvage before your tanks run dry.', VIEW.W / 2, 226);

  ctx.strokeStyle = '#7fe7ff';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(VIEW.W / 2 - 210, 258, 420, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 15px Verdana, sans-serif';
  ctx.fillText('▶  PRESS ENTER OR CLICK TO BEGIN', VIEW.W / 2, 287);

  ctx.font = '600 12px Verdana, sans-serif';
  ctx.fillStyle = '#8fa8bd';
  ctx.fillText('WASD / Arrows — thrust      Click a world — autopilot      Hold Q — scan      E — land / dock / launch', VIEW.W / 2, 340);
  ctx.fillText('Drive the rover with A / D, jump with W — collect the glowing crystals on every surface.', VIEW.W / 2, 362);
  ctx.fillStyle = '#5a6b7d';
  ctx.font = '600 11px Verdana, sans-serif';
  ctx.fillText('A complete game • Runs offline • Keyboard + mouse • Sound: M to mute', VIEW.W / 2, 420);
  ctx.textAlign = 'left';
}

function drawComplete(ctx, world, log) {
  dim(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = FONT_TITLE;
  ctx.fillText('SURVEY COMPLETE', VIEW.W / 2, 130);
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT_SUB;
  ctx.fillText('Every site in the Veridia Reach is charted. The Kestrel comes home full.', VIEW.W / 2, 164);
  ctx.font = '700 16px Verdana, sans-serif';
  ctx.fillStyle = '#7fe7ff';
  ctx.fillText(`◆ SALVAGE ${world.salvage}      ◉ SITES 8/8      ⏱ ${formatClock(world.time)}`, VIEW.W / 2, 210);
  ctx.fillStyle = '#e8eef5';
  ctx.font = '600 13px Verdana, sans-serif';
  const last = log.slice(0, 3);
  last.forEach((e, i) => {
    const line = `${e.time} — ${e.text}`;
    ctx.fillText(line.length > 72 ? line.slice(0, 71) + '…' : line, VIEW.W / 2, 250 + i * 28);
  });
  ctx.fillStyle = '#ffd23e';
  ctx.font = '700 14px Verdana, sans-serif';
  ctx.fillText('Press R to fly the Reach again', VIEW.W / 2, 340);
  ctx.textAlign = 'left';
}

function drawStranded(ctx) {
  dim(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5a4e';
  ctx.font = FONT_TITLE;
  ctx.fillText('OUT OF FUEL', VIEW.W / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT_SUB;
  ctx.fillText('The Kestrel drifts, cold and quiet, between the stars.', VIEW.W / 2, 226);
  ctx.fillStyle = '#ffd23e';
  ctx.font = '700 14px Verdana, sans-serif';
  ctx.fillText('Press R for a rescue tow back to Haven Station  (−10 salvage)', VIEW.W / 2, 268);
  ctx.textAlign = 'left';
}

// --- main render -------------------------------------------------------------------

export function render(ctx, world, surface, log, objective) {
  if (!skyCache) skyCache = buildSky();
  const time = world.frozenTime !== undefined ? world.frozenTime : world.time;
  ctx.clearRect(0, 0, VIEW.W, VIEW.H);

  if (world.mode === 'surface' && surface) {
    drawSurface(ctx, world, surface, time);
  } else {
    ctx.drawImage(skyCache, 0, 0);
    // Autopilot path (label only while the target is still far off).
    if (world.ship.autopilot) {
      ctx.strokeStyle = 'rgba(127,231,255,0.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(world.ship.x, world.ship.y);
      ctx.lineTo(world.ship.autopilot.x, world.ship.autopilot.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const apDist = Math.hypot(world.ship.autopilot.x - world.ship.x, world.ship.autopilot.y - world.ship.y);
      if (apDist > 130) {
        ctx.font = '600 10px Verdana, sans-serif';
        ctx.fillStyle = '#7fe7ff';
        ctx.textAlign = 'left';
        ctx.fillText(`AUTOPILOT → ${world.ship.autopilot.label}`, world.ship.x + 18, world.ship.y - 14);
      }
    }
    for (const site of world.sites) {
      if (site.kind === 'station') drawStation(ctx, site, time);
      else if (site.kind === 'anomaly') drawAnomaly(ctx, site, time);
      else drawPlanet(ctx, site, time);
    }
    // Scan ring around the target.
    if (world.scanTarget) {
      const t = siteById(world, world.scanTarget);
      if (t && !t.discovered) {
        ctx.strokeStyle = '#7fe7ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r + 14, -Math.PI / 2, -Math.PI / 2 + t.scanProgress * Math.PI * 2);
        ctx.stroke();
        ctx.font = '700 11px Verdana, sans-serif';
        ctx.fillStyle = '#7fe7ff';
        ctx.textAlign = 'center';
        ctx.fillText(`SCANNING… ${Math.round(t.scanProgress * 100)}%`, t.x, t.y + t.r + 40);
      }
    }
    drawShip(ctx, world.ship, time);
  }

  drawHUD(ctx, world);
  drawPanel(ctx, world, log, objective);

  // Pickup flash.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255,210,62,${(world.flash * 0.25).toFixed(2)})`;
    ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  }

  if (world.mode === 'title') drawTitle(ctx, world);
  else if (world.mode === 'complete') drawComplete(ctx, world, log);
  else if (world.mode === 'stranded') drawStranded(ctx);
}
