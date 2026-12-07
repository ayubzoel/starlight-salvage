// Starlight Salvage — the game: one update step per frame. Owns the mode
// machine (title → map → surface → complete / stranded), the scan, the
// landing, the win check and the contextual hints.

import { MAP, RULES, OBJECTIVE } from './config.js';
import {
  createWorld, stepShip, stepScan, stepDock, tryDock, checkWin, rescue,
  nearestSite, siteById, setMessage, discoveredCount,
} from './world.js';
import { createSurface, stepRover } from './rover.js';
import { createLog, addLog } from './log.js';
import * as audio from './audio.js';
import { render } from './render.js';

export function createGame(canvas) {
  const world = createWorld();
  const log = createLog();
  let surface = null;
  let scanTickT = 0;
  let wasThrusting = false;

  function start() {
    world.mode = 'map';
    setMessage(world, 'Fly to a world and hold Q to scan it. Haven Station refuels you.');
    addLog(log, world, 'Kestrel departed Haven Station. The Reach is open.');
  }

  function land(site) {
    surface = createSurface(site);
    world.surfaceSite = site.id;
    const rover = world.rover;
    rover.x = 150;
    rover.y = surface.groundY - 10;
    rover.vx = 0;
    rover.vy = 0;
    rover.onGround = true;
    world.mode = 'surface';
    world.ship.autopilot = null;
    audio.playLaunch();
    addLog(log, world, `Rover down on ${site.name}. Three crystals on the scope.`);
    setMessage(world, 'Drive with A / D, jump with W. Collect the glowing crystals.');
  }

  function launch() {
    const site = siteById(world, world.surfaceSite);
    world.ship.x = site.x + site.r + 26;
    world.ship.y = site.y - 10;
    world.ship.vx = 40;
    world.ship.vy = -20;
    world.mode = 'map';
    world.surfaceSite = null;
    surface = null;
    audio.playLaunch();
    setMessage(world, 'Back in orbit. Keep surveying.');
  }

  function restart() {
    const fresh = createWorld();
    Object.assign(world, fresh);
    log.length = 0;
    surface = null;
    start();
  }

  function update(dt, input) {
    if (world.messageT > 0) world.messageT -= dt;
    if (world.flash > 0) world.flash -= dt;

    if (world.mode === 'title') {
      if (input.wasPressed('Enter') || input.click) start();
      return;
    }

    if (world.mode === 'complete') {
      if (input.wasPressed('KeyR')) restart();
      return;
    }

    if (world.mode === 'stranded') {
      if (input.wasPressed('KeyR')) {
        rescue(world);
        audio.playDock();
        addLog(log, world, 'Rescue tow to Haven Station. -10 salvage.');
      }
      return;
    }

    if (input.wasPressed('KeyM')) {
      const muted = audio.toggleMute();
      setMessage(world, muted ? 'Sound muted.' : 'Sound on.');
    }
    if (input.wasPressed('KeyR')) {
      restart();
      return;
    }

    if (world.mode === 'surface') {
      world.time += dt;
      const result = stepRover(world, surface, dt, input);
      if (result) {
        if (result.type === 'crystal') {
          audio.playPickup();
          addLog(log, world, `Crystal secured on ${result.site.name}. +${RULES.crystalSalvage} salvage.`);
        } else if (result.type === 'surveyed') {
          audio.playDiscovery();
          addLog(log, world, `${result.site.name} surveyed: all crystals recovered. +${RULES.surveyBonus} salvage.`);
          setMessage(world, `${result.site.name} surveyed! Press E to launch.`);
        }
      }
      if (input.wasPressed('KeyE')) launch();
      return;
    }

    // Map mode.
    world.time += dt;

    // Mouse: click a site to autopilot to it, or any map point to fly there.
    if (input.click && input.click.x < 940 && input.click.y > 46) {
      const site = nearestSite(world, input.click.x, input.click.y, 60);
      if (site) {
        const stopAt = site.kind === 'station' ? 52 : site.r + 34;
        world.ship.autopilot = { x: site.x, y: site.y, label: site.name, stopAt };
        setMessage(world, `Autopilot set: ${site.name}.`);
      } else {
        world.ship.autopilot = { x: input.click.x, y: input.click.y, label: 'waypoint', stopAt: 0 };
      }
    }

    stepShip(world, dt, input);
    if (world.mode !== 'map') {
      // Fuel ran out mid-step: the ship is stranded, stop here.
      audio.stopThrust();
      if (world.mode === 'stranded') audio.playAlarm();
      return;
    }
    stepDock(world, dt);

    // Thrust sound follows the ship.
    if (world.ship.thrusting && !wasThrusting) audio.startThrust();
    if (!world.ship.thrusting && wasThrusting) audio.stopThrust();
    wasThrusting = world.ship.thrusting;

    // Scanning: hold Q near an undiscovered site.
    const near = nearestSite(world, world.ship.x, world.ship.y, RULES.scanRange);
    if (input.scan && near && near.kind !== 'station' && !near.discovered) {
      if (world.scanTarget !== near.id) {
        world.scanTarget = near.id;
        scanTickT = 0;
      }
      scanTickT += dt;
      if (scanTickT > 0.5) {
        scanTickT = 0;
        audio.playScanTick(near.scanProgress);
      }
    } else if (!input.scan) {
      world.scanTarget = null;
    }
    const found = stepScan(world, dt, input.scan && !!world.scanTarget);
    if (found) {
      audio.playDiscovery();
      addLog(log, world, found.scanText);
      if (checkWin(world)) {
        world.mode = 'complete';
        audio.playWin();
        addLog(log, world, `SURVEY COMPLETE — ${world.salvage} salvage in ${Math.floor(world.time / 60)}:${String(Math.floor(world.time % 60)).padStart(2, '0')}.`);
      } else {
        setMessage(world, `${found.name} surveyed! ${discoveredCount(world)}/8 sites.`);
      }
    }

    // Contextual hint for the nearest site.
    if (!world.scanTarget && near) {
      if (near.kind === 'station') {
        setMessage(world, world.docked ? 'Docked — refuelling…' : 'Haven Station: press E to dock and refuel.');
      } else if (near.discovered) {
        setMessage(world, `${near.name} already surveyed.${near.kind === 'planet' ? ' Press E to land and drive the rover.' : ''}`);
      } else {
        setMessage(world, `${near.name} in range — hold Q to scan.`);
      }
    }

    // E: dock or land.
    if (input.wasPressed('KeyE')) {
      const station = siteById(world, 'haven');
      const dStation = Math.hypot(station.x - world.ship.x, station.y - world.ship.y);
      if (dStation <= RULES.dockRange + station.r) {
        if (tryDock(world)) audio.playDock();
      } else {
        const planet = nearestSite(world, world.ship.x, world.ship.y, RULES.landRange);
        if (planet && planet.kind === 'planet') land(planet);
      }
    }

  }

  function draw(ctx) {
    render(ctx, world, surface, log, OBJECTIVE);
  }

  return {
    world, log,
    get surface() { return surface; },
    setSurface(s) { surface = s; },
    update, draw, start, restart,
  };
}
