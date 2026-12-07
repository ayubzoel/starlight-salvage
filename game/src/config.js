// Starlight Salvage — configuration: the Veridia Reach, its worlds and its rules.
// All numbers are tuned for a 1280x480 desktop canvas. No clock, no network, no env:
// the starfield and terrain come from a fixed seed, so every load looks the same.

export const VIEW = { W: 1280, H: 480 };
export const HUD_H = 46;                 // top bar height
export const PANEL_X = 940;               // discovery-log panel starts here
export const MAP = { x: 0, y: HUD_H, w: PANEL_X, h: VIEW.H - HUD_H };

export const SEED = 20261207;

export const RULES = {
  startFuel: 100,
  thrustDrain: 2.4,        // fuel per second while thrusting
  scanDrain: 1.2,          // fuel per second while scanning
  scanTime: 2.6,           // seconds to finish one scan
  maxSpeed: 185,           // px per second
  thrustAccel: 165,        // px per second squared
  drag: 0.55,              // velocity damping per second
  dockRange: 46,           // distance to dock at Haven Station
  scanRange: 105,          // distance to scan a site
  landRange: 96,           // distance to land on a planet
  winSalvage: 120,         // salvage needed (with all sites) to complete the survey
  rescuePenalty: 10,       // salvage lost on a rescue tow
  crystalSalvage: 8,       // salvage per crystal
  surveyBonus: 15,         // bonus for clearing a planet's crystals
};

// Every place worth reaching. kind: 'station' | 'planet' | 'anomaly'.
// scanSalvage is paid once, the first time the site is scanned.
// landable planets hide three salvage crystals on their surface.
export const SITES = [
  {
    id: 'haven', name: 'Haven Station', kind: 'station',
    x: 118, y: 212, r: 26,
    color: '#c8d2dc', accent: '#7fe7ff',
    blurb: 'Home port. Dock here to refuel.',
    scanText: 'Haven Station: fuel reserves topped up. The Reach waits.',
    scanSalvage: 0,
  },
  {
    id: 'emberis', name: 'Emberis', kind: 'planet',
    x: 302, y: 118, r: 34,
    color: '#ff7a2f', accent: '#ffd23e',
    blurb: 'A lava world, still cooling from its birth.',
    scanText: 'Emberis: ancient reactor core, still warm. +14 salvage.',
    scanSalvage: 14,
  },
  {
    id: 'halcyon', name: 'MSV Halcyon', kind: 'anomaly',
    x: 392, y: 268, r: 22,
    color: '#9aa7b8', accent: '#ffe9a8',
    blurb: 'A derelict freighter, dark for forty years.',
    scanText: 'MSV Halcyon: crew log recovered. They found something first. +18 salvage.',
    scanSalvage: 18,
  },
  {
    id: 'thalassa', name: 'Thalassa', kind: 'planet',
    x: 478, y: 318, r: 38,
    color: '#2f9dff', accent: '#a8e6ff',
    blurb: 'An ocean world under a thin white sky.',
    scanText: 'Thalassa: ruins under the shallows, older than the Reach. +16 salvage.',
    scanSalvage: 16,
  },
  {
    id: 'ferrum', name: 'Ferrum', kind: 'planet',
    x: 566, y: 196, r: 30,
    color: '#b08968', accent: '#e8c39a',
    blurb: 'A rusted metal world, pitted by impacts.',
    scanText: 'Ferrum: impact crater full of refined alloys. +15 salvage.',
    scanSalvage: 15,
  },
  {
    id: 'verdant', name: 'Verdant', kind: 'planet',
    x: 648, y: 116, r: 36,
    color: '#4fc94f', accent: '#c8ffb0',
    blurb: 'A jungle world that hums at night.',
    scanText: 'Verdant: a beacon under the canopy, still broadcasting. +15 salvage.',
    scanSalvage: 15,
  },
  {
    id: 'belt', name: 'Shattered Belt', kind: 'anomaly',
    x: 872, y: 128, r: 24,
    color: '#d8c9a3', accent: '#fff3c8',
    blurb: 'The remains of a moon, rich in ore.',
    scanText: 'Shattered Belt: rich ore veins in the rubble. +15 salvage.',
    scanSalvage: 15,
  },
  {
    id: 'zephyra', name: 'Zephyra', kind: 'planet',
    x: 204, y: 332, r: 40,
    color: '#b678e8', accent: '#e8c8ff',
    blurb: 'A storm giant that never stops turning.',
    scanText: 'Zephyra: a probe lost in the storm, data core intact. +13 salvage.',
    scanSalvage: 13,
  },
  {
    id: 'krios', name: 'Krios', kind: 'planet',
    x: 826, y: 316, r: 36,
    color: '#cfe8ff', accent: '#ffffff',
    blurb: 'An ice world with a ring of frozen light.',
    scanText: 'Krios: a vault frozen in the ice, cargo intact. +17 salvage.',
    scanSalvage: 17,
  },
];

export const SITE_COUNT = SITES.filter((s) => s.kind !== 'station').length; // 8 discoverable sites

export const OBJECTIVE =
  'Survey all 8 sites and bring home 120 salvage.';

export const CONTROLS = [
  ['WASD / Arrows', 'thrust'],
  ['Click a world', 'autopilot'],
  ['Hold Q', 'scan a site'],
  ['E', 'land / launch / dock'],
  ['A / D on surface', 'drive rover'],
  ['W / Space', 'rover jump'],
  ['R', 'restart / rescue'],
  ['M', 'mute'],
];
