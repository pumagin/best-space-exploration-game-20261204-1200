// Keyboard and mouse, read fresh every frame. W/Up thrusts, A/D turn, S brakes,
// E scans, P pauses, R restarts, Enter launches. Clicking a planet sets it as the
// nav target; clicking it while close starts a scan.

const heldKeys = new Set();

export function attachKeyTracking() {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    heldKeys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    heldKeys.delete(event.key.toLowerCase());
  });
}

export function keyHeld(key) {
  return heldKeys.has(key);
}

/** Build the step input from held keys plus a latched click-scan. */
export function buildStepInput(clickScan) {
  return {
    thrust: heldKeys.has('w') || heldKeys.has('arrowup'),
    turn: (heldKeys.has('a') || heldKeys.has('arrowleft') ? -1 : 0)
      + (heldKeys.has('d') || heldKeys.has('arrowright') ? 1 : 0),
    brake: heldKeys.has('s') || heldKeys.has('arrowdown'),
    scan: heldKeys.has('e') || clickScan,
  };
}

/** One-shot flags the main loop reads and clears each frame. */
export function createFlags() {
  const flags = { enter: false, restart: false, pause: false, click: null };
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.key === 'Enter') flags.enter = true;
    if (event.key.toLowerCase() === 'r') flags.restart = true;
    if (event.key.toLowerCase() === 'p') flags.pause = true;
  });
  return flags;
}

/** Watch the canvas for clicks and hand the point (in canvas pixels) to `onClick`. */
export function attachClicks(canvas, onClick) {
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    onClick({
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    });
  });
}

/**
 * Apply a click: if the pointer is on a planet, make it the nav target; if the
 * ship is already close enough to scan it, the click starts the scan instead.
 * Returns true when the click should latch a scan.
 */
export function applyClick(world, point) {
  for (const site of world.sites) {
    const d = Math.hypot(point.x - site.x, point.y - site.y);
    if (d <= site.radius + 26) {
      world.targetId = site.id;
      const shipDistance = Math.hypot(world.ship.x - site.x, world.ship.y - site.y);
      return !site.charted && shipDistance <= site.radius + 78;
    }
  }
  world.targetId = null;
  return false;
}
