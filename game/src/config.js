// Driftchart — Chart the Ember Reach: every number the game tunes on, in one place.
// The sector is one fixed screen (1280x720): the whole map is always visible, so a
// screenshot reads as a map of space with places worth reaching.

export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const MISSION_SECONDS = 240;
export const GOAL_ORE = 90;
export const GOAL_SITES = 6;

export const SHIP = {
  radius: 12,
  thrust: 120,
  turn: 3.6,
  brake: 260,
  drag: 0.22,
  maxSpeed: 210,
  fuelBurn: 5.0,
  brakeBurn: 1.2,
};

export const SCAN_RANGE = 78;
export const SCAN_SECONDS = 2.5;
export const DOCK_RANGE = 52;
export const REFUEL_RATE = 45;

export const WAYSTATION = {
  name: 'Waystation Kestrel',
  x: 150,
  y: 360,
  radius: 26,
};

// Six sites to chart. Each one pays a different resource, a log entry and ore;
// Sable-9 also tops the tanks up, so the route home is a decision, not a chore.
export const SITES = [
  {
    id: 'veyl', name: 'Veyl', kind: 'Ice world', x: 330, y: 148, radius: 34,
    color: '#9fd8ff', deep: '#3d7ea6', accent: '#e8f6ff',
    resource: 'Water Ice', ore: 14, fuelBonus: 0,
    blurb: 'Glacier fields under a thin blue sky. Ice worth more than gold out here.',
  },
  {
    id: 'karthos', name: 'Karthos', kind: 'Volcanic world', x: 622, y: 136, radius: 42,
    color: '#ff7a3c', deep: '#8a2f0e', accent: '#ffd23c',
    resource: 'Thermite Ore', ore: 18, fuelBonus: 0,
    blurb: 'Lava rivers, ash that never settles. The ore glows before you dig it.',
  },
  {
    id: 'mirell', name: 'Mirell', kind: 'Jungle world', x: 952, y: 168, radius: 38,
    color: '#7ddc6a', deep: '#2c6b34', accent: '#d8ffb0',
    resource: 'Bio Samples', ore: 16, fuelBonus: 0,
    blurb: 'A green so loud it hums. Something down there is growing fast.',
  },
  {
    id: 'crag', name: 'Crag Hollow', kind: 'Asteroid field', x: 1085, y: 425, radius: 30,
    color: '#b8b0a4', deep: '#5d564a', accent: '#f0e6d2',
    resource: 'Rare Metals', ore: 20, fuelBonus: 0,
    blurb: 'A shattered moon, still tumbling. The metals hide in the cracks.',
  },
  {
    id: 'sable', name: 'Sable-9', kind: 'Ringed gas giant', x: 880, y: 560, radius: 48,
    color: '#e8c07a', deep: '#8a6a2e', accent: '#fff3c4',
    resource: 'Helium-3', ore: 16, fuelBonus: 25,
    blurb: 'A gold giant wearing a thin ring. Skim the clouds, fill the tanks.',
  },
  {
    id: 'halcyon', name: 'Halcyon Wreck', kind: 'Derelict', x: 420, y: 562, radius: 26,
    color: '#c9d4e0', deep: '#4a5568', accent: '#ff5d5d',
    resource: 'Salvage Relics', ore: 22, fuelBonus: 0,
    blurb: 'The survey ship Halcyon, silent for eleven years. Her logs are intact.',
  },
];

export const ASTEROID_COUNT = 8;
export const ASTEROID_SPEED = 18;
export const HULL_HIT_DAMAGE = 25;
export const COLLISION_COOLDOWN = 1.0;
