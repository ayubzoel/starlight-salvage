// Starlight Salvage — screenshot staging: `?shot=1..4` loads the game into
// a fixed, fully-played state and freezes the clock, so the screenshots are
// real renders of the game's own code — the same scenes a player reaches by
// flying, scanning and landing. The states are built through the game's own
// log and world objects, never by drawing over the canvas.

import { createSurface, surfaceHeight } from './rover.js';
import { siteById } from './world.js';
import { addLog } from './log.js';

function stageLog(game, entries) {
  // entries: [clockSeconds, text] newest last; addLog stamps them in order.
  for (const [seconds, text] of entries) {
    game.world.time = seconds;
    addLog(game.log, game.world, text);
  }
}

function freeze(game, seconds) {
  game.world.time = seconds;
  game.world.frozenTime = seconds;
}

function markDiscovered(game, id, salvage) {
  const site = siteById(game.world, id);
  site.discovered = true;
  if (salvage !== undefined) game.world.salvage = salvage;
}

// Shot 1 — the cover: star map hero. The Kestrel mid-flight, scanning
// Thalassa, HUD and log already telling the story.
export function stageShot1(game) {
  game.start();
  markDiscovered(game, 'emberis');
  markDiscovered(game, 'verdant');
  markDiscovered(game, 'ferrum');
  game.world.salvage = 47;
  game.world.fuel = 68;
  const ship = game.world.ship;
  ship.x = 428;
  ship.y = 262;
  ship.vx = 42;
  ship.vy = -26;
  ship.angle = -0.55;
  ship.thrusting = true;
  ship.autopilot = { x: 478, y: 318, label: 'Thalassa', stopAt: 72 };
  const thalassa = siteById(game.world, 'thalassa');
  thalassa.scanProgress = 0.62;
  game.world.scanTarget = 'thalassa';
  stageLog(game, [
    [268, 'Emberis: ancient reactor core, still warm. +14 salvage.'],
    [341, 'Verdant: a beacon under the canopy, still broadcasting. +15 salvage.'],
    [412, 'Ferrum: impact crater full of refined alloys. +15 salvage.'],
  ]);
  game.world.message = 'Thalassa in range — hold Q to scan.';
  game.world.messageT = 99;
  freeze(game, 462);
}

// Shot 2 — the rover on Thalassa's surface, one crystal left to grab.
export function stageShot2(game) {
  game.start();
  markDiscovered(game, 'emberis');
  markDiscovered(game, 'thalassa');
  markDiscovered(game, 'verdant');
  game.world.salvage = 61;
  game.world.fuel = 54;
  const site = siteById(game.world, 'thalassa');
  game.world.surfaceSite = 'thalassa';
  const surface = createSurface(site);
  surface.crystals[0].taken = true;
  surface.crystals[1].taken = true;
  game.world.rover.x = 430;
  game.world.rover.y = surfaceHeight(surface, 430) - 10;
  game.world.rover.vx = 40;
  game.world.rover.onGround = true;
  game.world.mode = 'surface';
  // Swap the live surface in through the game's own setter.
  game.setSurface(surface);
  stageLog(game, [
    [268, 'Emberis: ancient reactor core, still warm. +14 salvage.'],
    [420, 'Thalassa: ruins under the shallows, older than the Reach. +16 salvage.'],
    [588, 'Rover down on Thalassa. Three crystals on the scope.'],
    [640, 'Crystal secured on Thalassa. +8 salvage.'],
    [655, 'Crystal secured on Thalassa. +8 salvage.'],
  ]);
  game.world.message = 'Collect the crystals — 1 left  •  E to launch';
  game.world.messageT = 99;
  freeze(game, 665);
  return surface;
}

// Shot 3 — scanning the derelict MSV Halcyon, the ring almost closed.
export function stageShot3(game) {
  game.start();
  markDiscovered(game, 'emberis');
  markDiscovered(game, 'thalassa');
  markDiscovered(game, 'verdant');
  markDiscovered(game, 'ferrum');
  markDiscovered(game, 'krios');
  game.world.salvage = 83;
  game.world.fuel = 41;
  const ship = game.world.ship;
  ship.x = 330;
  ship.y = 240;
  ship.vx = 12;
  ship.vy = -8;
  ship.angle = 0.5;
  ship.thrusting = false;
  const halcyon = siteById(game.world, 'halcyon');
  halcyon.scanProgress = 0.88;
  game.world.scanTarget = 'halcyon';
  stageLog(game, [
    [268, 'Emberis: ancient reactor core, still warm. +14 salvage.'],
    [420, 'Thalassa: ruins under the shallows, older than the Reach. +16 salvage.'],
    [512, 'Verdant: a beacon under the canopy, still broadcasting. +15 salvage.'],
    [701, 'Ferrum: impact crater full of refined alloys. +15 salvage.'],
    [880, 'Krios: a vault frozen in the ice, cargo intact. +17 salvage.'],
  ]);
  game.world.message = 'MSV Halcyon in range — hold Q to scan.';
  game.world.messageT = 99;
  freeze(game, 937);
}

// Shot 4 — mission complete: the survey done, the log full.
export function stageShot4(game) {
  game.start();
  for (const site of game.world.sites) {
    if (site.kind !== 'station') {
      site.discovered = true;
      site.surveyed = site.kind === 'planet';
    }
  }
  game.world.salvage = 142;
  game.world.fuel = 33;
  const ship = game.world.ship;
  ship.x = 210;
  ship.y = 180;
  ship.vx = 0;
  ship.vy = 0;
  ship.angle = -0.3;
  ship.thrusting = false;
  game.world.mode = 'complete';
  game.world.message = 'All 8 sites surveyed. The Kestrel comes home full.';
  game.world.messageT = 99;
  stageLog(game, [
    [268, 'Emberis: ancient reactor core, still warm. +14 salvage.'],
    [420, 'Thalassa: ruins under the shallows, older than the Reach. +16 salvage.'],
    [512, 'Verdant: a beacon under the canopy, still broadcasting. +15 salvage.'],
    [701, 'Ferrum: impact crater full of refined alloys. +15 salvage.'],
    [880, 'Krios: a vault frozen in the ice, cargo intact. +17 salvage.'],
    [1050, 'MSV Halcyon: crew log recovered. They found something first. +18 salvage.'],
    [1190, 'Shattered Belt: rich ore veins in the rubble. +15 salvage.'],
    [1278, 'SURVEY COMPLETE — 142 salvage in 21:18.'],
  ]);
  freeze(game, 1278);
}

export function stageShot(game, n) {
  if (n === 1) return stageShot1(game);
  if (n === 2) return stageShot2(game);
  if (n === 3) return stageShot3(game);
  if (n === 4) return stageShot4(game);
  return null;
}
