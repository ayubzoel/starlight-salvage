// Starlight Salvage — the world: the star map, its sites, the ship's state
// and the rules that move a run forward (scan, dock, land, win, rescue).

import { MAP, RULES, SITES, SITE_COUNT } from './config.js';

export function createWorld() {
  return {
    mode: 'title', // 'title' | 'map' | 'surface' | 'complete' | 'stranded'
    time: 0, // mission clock, seconds of play
    salvage: 0,
    fuel: RULES.startFuel,
    sites: SITES.map((s) => ({
      ...s,
      discovered: false,
      scanProgress: 0,
      crystals: s.kind === 'planet' ? [false, false, false] : null,
      surveyed: false,
    })),
    ship: {
      x: 150, y: 212, vx: 0, vy: 0, angle: -0.4,
      thrusting: false, autopilot: null, // {x, y, label} or null
    },
    rover: { x: 120, y: 0, vx: 0, vy: 0, onGround: true },
    surfaceSite: null, // site id the rover is on, or null
    scanTarget: null, // site id being scanned, or null
    docked: false,
    message: '', // one-line contextual hint shown above the log
    messageT: 0,
    flash: 0, // screen flash timer for pickups / discoveries
  };
}

export function discoveredCount(world) {
  return world.sites.filter((s) => s.kind !== 'station' && s.discovered).length;
}

export function nearestSite(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const s of world.sites) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

export function siteById(world, id) {
  return world.sites.find((s) => s.id === id) || null;
}

export function formatClock(seconds) {
  const total = Math.floor(seconds);
  const m = String(Math.floor(total / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `T+${m}:${s}`;
}

export function setMessage(world, text) {
  world.message = text;
  world.messageT = 4;
}

// --- ship physics: thrust, drag, autopilot steering, fuel burn ----------

export function stepShip(world, dt, input) {
  const ship = world.ship;
  ship.thrusting = false;

  if (world.docked) {
    ship.vx = 0;
    ship.vy = 0;
    return;
  }

  let ax = 0;
  let ay = 0;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;

  if (ax !== 0 || ay !== 0) {
    ship.autopilot = null;
    const len = Math.hypot(ax, ay);
    ax /= len;
    ay /= len;
    ship.vx += ax * RULES.thrustAccel * dt;
    ship.vy += ay * RULES.thrustAccel * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.thrusting = true;
    world.fuel = Math.max(0, world.fuel - RULES.thrustDrain * dt);
  } else if (ship.autopilot) {
    const t = ship.autopilot;
    const dx = t.x - ship.x;
    const dy = t.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const stopAt = t.stopAt || 0;
    if (dist <= stopAt + 6) {
      ship.autopilot = null;
      ship.vx *= 0.9;
      ship.vy *= 0.9;
    } else {
      const want = Math.min(RULES.maxSpeed * 0.8, dist * 1.4);
      const tx = (dx / dist) * want;
      const ty = (dy / dist) * want;
      ship.vx += (tx - ship.vx) * Math.min(1, 2.2 * dt);
      ship.vy += (ty - ship.vy) * Math.min(1, 2.2 * dt);
      ship.angle = Math.atan2(ship.vy, ship.vx);
      ship.thrusting = true;
      world.fuel = Math.max(0, world.fuel - RULES.thrustDrain * 0.6 * dt);
    }
  }

  // Drag and speed cap.
  const damp = Math.max(0, 1 - RULES.drag * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > RULES.maxSpeed) {
    ship.vx = (ship.vx / speed) * RULES.maxSpeed;
    ship.vy = (ship.vy / speed) * RULES.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Keep the ship inside the map; bounce softly off the edges.
  if (ship.x < MAP.x + 14) { ship.x = MAP.x + 14; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > MAP.x + MAP.w - 14) { ship.x = MAP.x + MAP.w - 14; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < MAP.y + 14) { ship.y = MAP.y + 14; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > MAP.y + MAP.h - 14) { ship.y = MAP.y + MAP.h - 14; ship.vy = -Math.abs(ship.vy) * 0.4; }

  if (world.fuel <= 0 && world.mode === 'map') {
    world.mode = 'stranded';
    setMessage(world, 'Out of fuel. Press R for a rescue tow (-10 salvage).');
  }
}

// --- scanning -------------------------------------------------------------

export function stepScan(world, dt, scanning) {
  const target = world.scanTarget ? siteById(world, world.scanTarget) : null;
  if (!target || target.kind === 'station') {
    world.scanTarget = null;
    return null;
  }
  if (target.discovered) {
    world.scanTarget = null;
    return null;
  }
  if (!scanning) {
    target.scanProgress = Math.max(0, target.scanProgress - dt * 0.35);
    if (target.scanProgress <= 0) world.scanTarget = null;
    return null;
  }
  world.fuel = Math.max(0, world.fuel - RULES.scanDrain * dt);
  target.scanProgress = Math.min(1, target.scanProgress + dt / RULES.scanTime);
  if (target.scanProgress >= 1) {
    target.discovered = true;
    target.scanProgress = 0;
    world.scanTarget = null;
    world.salvage += target.scanSalvage;
    world.flash = 0.5;
    return target;
  }
  return null;
}

// --- docking ---------------------------------------------------------------

export function tryDock(world) {
  const station = siteById(world, 'haven');
  const d = Math.hypot(station.x - world.ship.x, station.y - world.ship.y);
  if (d <= RULES.dockRange + station.r) {
    world.docked = true;
    world.ship.autopilot = null;
    world.ship.vx = 0;
    world.ship.vy = 0;
    setMessage(world, 'Docked at Haven Station — refuelling…');
    return true;
  }
  return false;
}

export function stepDock(world, dt) {
  if (!world.docked) return;
  world.fuel = Math.min(RULES.startFuel, world.fuel + 34 * dt);
  if (world.fuel >= RULES.startFuel) {
    world.docked = false;
    setMessage(world, 'Tanks full. The Reach is waiting, Captain.');
  }
}

// --- win / rescue ----------------------------------------------------------

export function checkWin(world) {
  return (
    discoveredCount(world) >= SITE_COUNT &&
    world.salvage >= RULES.winSalvage &&
    world.mode === 'map'
  );
}

export function rescue(world) {
  const station = siteById(world, 'haven');
  world.ship.x = station.x + 52;
  world.ship.y = station.y + 8;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.fuel = RULES.startFuel;
  world.salvage = Math.max(0, world.salvage - RULES.rescuePenalty);
  world.time += 60;
  world.mode = 'map';
  setMessage(world, 'Rescue tow complete. -10 salvage. Watch the gauge next time.');
}
