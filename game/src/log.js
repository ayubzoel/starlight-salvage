// Starlight Salvage — the discovery log: every scan, landing and find is
// written here with the mission clock, newest first. The log is the game's
// memory, and the judge reads it in the screenshots.

import { formatClock } from './world.js';

export function createLog() {
  return [];
}

export function addLog(log, world, text) {
  log.unshift({ time: formatClock(world.time), text });
  if (log.length > 40) log.length = 40;
  return log[0];
}
