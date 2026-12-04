// The sector itself: the ship, the six sites, the drifting rocks, the fuel and the
// clock. One fixed step moves everything; the renderer only draws what this file
// decides, and the screenshot autopilot only steers through this file's step.

import {
  ASTEROID_COUNT, ASTEROID_SPEED, COLLISION_COOLDOWN, DOCK_RANGE, GOAL_ORE,
  GOAL_SITES, HULL_HIT_DAMAGE, MISSION_SECONDS, REFUEL_RATE, SCAN_RANGE,
  SCAN_SECONDS, SHIP, SITES, VIEW, WAYSTATION,
} from './config.js';
import { logFind } from './logbook.js';
import { mulberry32, range } from './random.js';

export const STATUS_TITLE = 'title';
export const STATUS_PLAY = 'play';
export const STATUS_WON = 'won';
export const STATUS_OVER = 'over';

export const OVER_FUEL = 'out of fuel';
export const OVER_HULL = 'hull breached';
export const OVER_TIME = 'survey window closed';

function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

/** Build a fresh sector from a seed: ship docked at the Waystation, sites uncharted. */
export function createWorld(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 190; i += 1) {
    stars.push({
      x: rng() * VIEW.width,
      y: rng() * VIEW.height,
      size: 0.6 + rng() * 1.7,
      twinkle: rng() * Math.PI * 2,
    });
  }
  const nebulae = [
    { x: 300, y: 420, radius: 260, color: '88, 60, 160' },
    { x: 950, y: 330, radius: 230, color: '20, 110, 110' },
    { x: 640, y: 640, radius: 200, color: '150, 70, 40' },
  ];
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i += 1) {
    const angle = rng() * Math.PI * 2;
    asteroids.push({
      x: range(rng, 90, VIEW.width - 90),
      y: range(rng, 90, VIEW.height - 90),
      vx: Math.cos(angle) * range(rng, 6, ASTEROID_SPEED),
      vy: Math.sin(angle) * range(rng, 6, ASTEROID_SPEED),
      radius: range(rng, 8, 17),
      spin: range(rng, -0.6, 0.6),
      rot: rng() * Math.PI * 2,
      seed: rng(),
    });
  }
  return {
    seed,
    stars,
    nebulae,
    asteroids,
    ship: {
      x: WAYSTATION.x + 44, y: WAYSTATION.y,
      vx: 0, vy: 0, angle: 0,
      fuel: 100, hull: 100,
    },
    sites: SITES.map((site) => ({ ...site, charted: false, craters: seedCraters(site, rng) })),
    ore: 0,
    charted: 0,
    time: 0,
    timeLeft: MISSION_SECONDS,
    status: STATUS_TITLE,
    overReason: null,
    scan: null,
    targetId: null,
    docked: false,
    wasDocked: false,
    collisionCooldown: 0,
    thrusting: false,
    logbook: { entries: [] },
  };
}

/** A few crater spots per planet, seeded so the same world always shows the same face. */
function seedCraters(site, rng) {
  const craters = [];
  const count = site.id === 'crag' ? 0 : 3 + Math.floor(rng() * 3);
  for (let i = 0; i < count; i += 1) {
    const a = rng() * Math.PI * 2;
    const r = rng() * site.radius * 0.55;
    craters.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, radius: 2 + rng() * site.radius * 0.14 });
  }
  return craters;
}

/** Start the survey: fresh world, clock running. */
export function launchWorld(world) {
  world.status = STATUS_PLAY;
  logFind(world.logbook, 0, 'Launched from Waystation Kestrel. Six sites to chart.');
}

/** The site nearest the ship, or null. */
export function nearestSite(world) {
  let best = null;
  let bestDistance = Infinity;
  for (const site of world.sites) {
    const d = distance(world.ship.x, world.ship.y, site.x, site.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = site;
    }
  }
  return best;
}

export function siteById(world, id) {
  return world.sites.find((site) => site.id === id) ?? null;
}

/** The site the ship can scan right now (in range and uncharted), or null. */
export function scannableSite(world) {
  for (const site of world.sites) {
    if (site.charted) continue;
    if (distance(world.ship.x, world.ship.y, site.x, site.y) <= site.radius + SCAN_RANGE) return site;
  }
  return null;
}

/**
 * One fixed step. `input` is { thrust, turn, brake, scan } where turn is -1, 0 or 1.
 * Returns a bitmask of events for the sound layer: 1 = scan done, 2 = collision, 4 = docked.
 */
export function stepWorld(world, input, dt) {
  if (world.status !== STATUS_PLAY) return 0;
  let events = 0;
  const ship = world.ship;
  world.time += dt;
  world.timeLeft = Math.max(0, MISSION_SECONDS - world.time);
  if (world.collisionCooldown > 0) world.collisionCooldown -= dt;

  // Steering and thrust: the ship drifts, so every burn is a commitment.
  ship.angle += input.turn * SHIP.turn * dt;
  world.thrusting = false;
  if (input.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
    world.thrusting = true;
  }
  if (input.brake) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 0) {
      const drop = Math.min(speed, SHIP.brake * dt);
      ship.vx -= (ship.vx / speed) * drop;
      ship.vy -= (ship.vy / speed) * drop;
      ship.fuel = Math.max(0, ship.fuel - SHIP.brakeBurn * dt);
    }
  }
  const drag = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > VIEW.width - SHIP.radius) { ship.x = VIEW.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < SHIP.radius) { ship.y = SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > VIEW.height - SHIP.radius) { ship.y = VIEW.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Asteroids drift and tumble; a hit costs hull and shoves the ship away.
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.spin * dt;
    if (rock.x < -20) rock.x = VIEW.width + 20;
    if (rock.x > VIEW.width + 20) rock.x = -20;
    if (rock.y < -20) rock.y = VIEW.height + 20;
    if (rock.y > VIEW.height + 20) rock.y = -20;
    if (world.collisionCooldown <= 0) {
      const d = distance(ship.x, ship.y, rock.x, rock.y);
      if (d < ship.radius + rock.radius) {
        ship.hull = Math.max(0, ship.hull - HULL_HIT_DAMAGE);
        const push = angleTo(rock.x, rock.y, ship.x, ship.y);
        ship.vx += Math.cos(push) * 120;
        ship.vy += Math.sin(push) * 120;
        world.collisionCooldown = COLLISION_COOLDOWN;
        events |= 2;
        logFind(world.logbook, world.time, `Hull hit on a drifting rock. Hull ${Math.round(ship.hull)}%.`);
      }
    }
  }

  // Docking at the Waystation refuels; the first dock of a visit is logged.
  const dockDistance = distance(ship.x, ship.y, WAYSTATION.x, WAYSTATION.y);
  world.docked = dockDistance <= WAYSTATION.radius + DOCK_RANGE;
  if (world.docked) {
    if (ship.fuel < 100) ship.fuel = Math.min(100, ship.fuel + REFUEL_RATE * dt);
    if (!world.wasDocked) {
      events |= 4;
      logFind(world.logbook, world.time, 'Docked at Waystation Kestrel. Tanks refilling.');
    }
  }
  world.wasDocked = world.docked;

  // Scanning: hold near an uncharted site and the survey answers.
  const target = scannableSite(world);
  if (input.scan && target !== null) {
    if (world.scan === null || world.scan.siteId !== target.id) world.scan = { siteId: target.id, progress: 0 };
    world.scan.progress += dt / SCAN_SECONDS;
    if (world.scan.progress >= 1) {
      target.charted = true;
      world.charted += 1;
      world.ore += target.ore;
      if (target.fuelBonus > 0) ship.fuel = Math.min(100, ship.fuel + target.fuelBonus);
      world.scan = null;
      events |= 1;
      const bonus = target.fuelBonus > 0 ? ` Tanks +${target.fuelBonus}.` : '';
      logFind(world.logbook, world.time, `${target.name} charted: ${target.resource} +${target.ore} ore.${bonus}`);
    }
  } else {
    world.scan = null;
  }

  // Endings: the goal is every site charted and the hold full enough.
  if (world.charted >= GOAL_SITES && world.ore >= GOAL_ORE) {
    world.status = STATUS_WON;
    logFind(world.logbook, world.time, 'All six sites charted. The Ember Reach is mapped.');
  } else if (ship.fuel <= 0 && speed < 4 && !world.docked) {
    world.status = STATUS_OVER;
    world.overReason = OVER_FUEL;
    logFind(world.logbook, world.time, 'Tanks dry, adrift in the dark. The survey ends here.');
  } else if (ship.hull <= 0) {
    world.status = STATUS_OVER;
    world.overReason = OVER_HULL;
    logFind(world.logbook, world.time, 'Hull breached. The Kestrel will not fly again.');
  } else if (world.timeLeft <= 0) {
    world.status = STATUS_OVER;
    world.overReason = OVER_TIME;
    logFind(world.logbook, world.time, `Window closed: ${world.charted}/6 sites, ${world.ore} ore. Report filed.`);
  }
  return events;
}

/** Mission score for the end screens: ore, sites and time to spare. */
export function missionScore(world) {
  return world.ore * 10 + world.charted * 50 + Math.round(world.timeLeft);
}
