// Screenshot scenes behind ?shot=start|play|scan|report. Each one plays the real
// rules forward from a fresh world for a fixed time, steered by a simple autopilot
// (turn toward the next uncharted site, thrust when lined up, brake when close,
// scan in range, refuel at the Waystation when the tanks run low), so every frame
// is what a short game really looks like — and the same seed always gives the
// same frame.

import { STEP, WAYSTATION } from './config.js';
import { createWorld, launchWorld, scannableSite, stepWorld } from './world.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 55;
const REPORT_LIMIT_SECONDS = 300;
const SAMPLE = STEP;

/** Steer toward a point: turn to face it, thrust when lined up, brake when close. */
function steerToward(world, gx, gy, stopDistance) {
  const ship = world.ship;
  const dx = gx - ship.x;
  const dy = gy - ship.y;
  const dist = Math.hypot(dx, dy);
  let diff = Math.atan2(dy, dx) - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const speed = Math.hypot(ship.vx, ship.vy);
  const turn = diff > 0.15 ? 1 : diff < -0.15 ? -1 : 0;
  let thrust = Math.abs(diff) < 0.7 && dist > stopDistance;
  let brake = false;
  if (dist < stopDistance + 40 && speed > 70) {
    brake = true;
    thrust = false;
  }
  return { thrust, turn, brake, scan: false };
}

/** One autopilot decision for this frame. */
function autopilot(world) {
  const ship = world.ship;
  if (ship.fuel < 30 || (world.docked && ship.fuel < 85)) {
    if (world.docked) return { thrust: false, turn: 0, brake: true, scan: false };
    return steerToward(world, WAYSTATION.x, WAYSTATION.y, 46);
  }
  let nearest = null;
  let nearestDistance = Infinity;
  for (const site of world.sites) {
    if (site.charted) continue;
    const d = Math.hypot(site.x - ship.x, site.y - ship.y);
    if (d < nearestDistance) {
      nearestDistance = d;
      nearest = site;
    }
  }
  if (nearest === null) return { thrust: false, turn: 0, brake: true, scan: scannableSite(world) !== null };
  const input = steerToward(world, nearest.x, nearest.y, nearest.radius + 40);
  input.scan = scannableSite(world) !== null;
  return input;
}

function runSteps(world, seconds, stopWhen) {
  const steps = Math.round(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, autopilot(world), SAMPLE);
    if (stopWhen !== undefined && stopWhen(world)) return true;
    if (world.status !== 'play') return true;
  }
  return false;
}

/**
 * Stage the named scene from a fresh world and return the world plus the screen
 * to draw over it. Names: start (title), play (mid-survey), scan (a scan
 * half-done), report (the mission's end, won or over — whatever the pilot earns).
 */
export function stageShot(name, seed) {
  const world = createWorld(seed);
  if (name !== 'play' && name !== 'scan' && name !== 'report') {
    for (let i = 0; i < START_SECONDS / SAMPLE; i += 1) stepWorld(world, { thrust: false, turn: 0, brake: false, scan: false }, SAMPLE);
    return { world, screen: 'title' };
  }
  launchWorld(world);
  if (name === 'play') {
    runSteps(world, PLAY_SECONDS, (w) => w.charted >= 3);
    return { world, screen: 'play' };
  }
  if (name === 'scan') {
    runSteps(world, REPORT_LIMIT_SECONDS, (w) => w.scan !== null && w.scan.progress >= 0.45);
    return { world, screen: 'play' };
  }
  runSteps(world, REPORT_LIMIT_SECONDS);
  return { world, screen: world.status === 'won' ? 'won' : world.status === 'over' ? 'over' : 'play' };
}
