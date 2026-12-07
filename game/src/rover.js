// Starlight Salvage — the rover: surface driving on a landed planet.
// Hills come from a seeded noise strip, so every planet's ground is fixed.
// Crystals are the planet's salvage: drive over one to collect it.

import { MAP, RULES } from './config.js';
import { makeHills } from './random.js';

const GROUND_Y = MAP.y + MAP.h - 92; // baseline of the terrain strip
const POINTS = 96;

export function createSurface(site) {
  // One seeded hill profile per planet id, so the ground never changes.
  const seed = [...site.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
  const hills = makeHills(seed, POINTS, 46, GROUND_Y);
  const rnd = seed;
  const crystals = [];
  for (let i = 0; i < 3; i++) {
    const fx = 0.22 + i * 0.26 + ((rnd >> (i * 3)) % 7) * 0.008;
    const px = MAP.x + 60 + fx * (MAP.w - 140);
    const idx = Math.max(0, Math.min(POINTS - 1, Math.round(((px - MAP.x - 20) / (MAP.w - 40)) * (POINTS - 1))));
    crystals.push({ x: px, y: hills[idx] - 14, taken: false });
  }
  return { site, hills, crystals, groundY: GROUND_Y };
}

export function surfaceHeight(surface, x) {
  const t = (x - MAP.x - 20) / (MAP.w - 40);
  const idx = Math.max(0, Math.min(POINTS - 1, Math.round(t * (POINTS - 1))));
  return surface.hills[idx];
}

// Drive the rover one step. Returns 'crystal' with the crystal when one is
// collected, 'surveyed' when the last crystal is taken, or null.
export function stepRover(world, surface, dt, input) {
  const rover = world.rover;
  const accel = 420;
  if (input.left) rover.vx -= accel * dt;
  if (input.right) rover.vx += accel * dt;
  rover.vx *= Math.max(0, 1 - 2.4 * dt);
  rover.vx = Math.max(-190, Math.min(190, rover.vx));

  if (input.jump && rover.onGround) {
    rover.vy = -235;
    rover.onGround = false;
  }
  rover.vy += 620 * dt;

  rover.x += rover.vx * dt;
  rover.y += rover.vy * dt;
  if (rover.x < MAP.x + 26) { rover.x = MAP.x + 26; rover.vx = 0; }
  if (rover.x > MAP.x + MAP.w - 26) { rover.x = MAP.x + MAP.w - 26; rover.vx = 0; }

  const ground = surfaceHeight(surface, rover.x);
  if (rover.y >= ground - 10) {
    rover.y = ground - 10;
    rover.vy = 0;
    rover.onGround = true;
  }

  for (const c of surface.crystals) {
    if (!c.taken && Math.hypot(c.x - rover.x, c.y - rover.y) < 34) {
      c.taken = true;
      world.salvage += RULES.crystalSalvage;
      world.flash = 0.35;
      const left = surface.crystals.filter((k) => !k.taken).length;
      if (left === 0) {
        const site = world.sites.find((s) => s.id === surface.site.id);
        if (site && !site.surveyed) {
          site.surveyed = true;
          world.salvage += RULES.surveyBonus;
          return { type: 'surveyed', site };
        }
      }
      return { type: 'crystal', site: surface.site };
    }
  }
  return null;
}

export function crystalsLeft(surface) {
  return surface.crystals.filter((c) => !c.taken).length;
}
