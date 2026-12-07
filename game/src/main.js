// Starlight Salvage — bootstrap: canvas setup, the fixed-timestep loop,
// screenshot staging (`?shot=1..4` freezes the game into a played state),
// and a small read-only handle for automated playtests.

import { VIEW } from './config.js';
import { createInput } from './input.js';
import { createGame } from './game.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.W;
canvas.height = VIEW.H;
const ctx = canvas.getContext('2d');

const input = createInput(canvas);
const game = createGame(canvas);

// Screenshot staging: ?shot=1..4 renders a fixed, fully-played scene and
// freezes the mission clock, so the frame never changes between captures.
const params = new URLSearchParams(window.location.search);
const shot = Number(params.get('shot') || 0);
let shotSurface = null;
if (shot >= 1 && shot <= 4) {
  shotSurface = stageShot(game, shot);
}

// Read-only handle for playtests (nothing here can change the game).
window.SALVAGE = {
  get mode() { return game.world.mode; },
  get salvage() { return game.world.salvage; },
  get fuel() { return game.world.fuel; },
  get time() { return game.world.time; },
  get sites() { return game.world.sites.filter((s) => s.kind !== 'station' && s.discovered).length; },
  get logCount() { return game.log.length; },
  get ship() { return { x: game.world.ship.x, y: game.world.ship.y }; },
  get rover() { return { x: game.world.rover.x, y: game.world.rover.y }; },
  get shot() { return shot; },
};

// Fixed-step update (60 Hz) with render every animation frame.
let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;

function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  if (game.world.frozenTime === undefined) {
    acc += dt;
    while (acc >= STEP) {
      game.update(STEP / 1000, input);
      input.endFrame();
      acc -= STEP;
    }
  }
  game.draw(ctx);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
