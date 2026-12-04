// Driftchart boot: the canvas, the loop, the screens. With ?shot=start|play|scan|
// report in the URL it stages that scene once and holds the frame (that is how
// the screenshots are taken); without it, it runs the game for a real player.

import { STEP, VIEW } from './config.js';
import { createWorld, launchWorld, scannableSite, stepWorld } from './world.js';
import { drawWorld } from './render.js';
import {
  applyClick, attachClicks, attachKeyTracking, buildStepInput, createFlags,
} from './input.js';
import { playCollision, playDocked, playOver, playScanDone, playWin, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 1) || 1;
const shot = params.get('shot');

function playEvents(events) {
  if (events & 1) playScanDone();
  if (events & 2) playCollision();
  if (events & 4) playDocked();
}

if (shot !== null) {
  // Screenshot mode: one deterministic frame, no loop, no sound, no cursor.
  canvas.style.cursor = 'none';
  const staged = stageShot(shot, seed);
  drawWorld(ctx, staged.world, staged.screen, 12.5);
  document.title = `Driftchart — ${shot}`;
} else {
  attachKeyTracking();
  const flags = createFlags();
  let world = createWorld(seed);
  let paused = false;
  let clickScan = false;
  let lastStatus = world.status;

  attachClicks(canvas, (point) => {
    unlockAudio();
    if (world.status === 'title') {
      launchWorld(world);
      return;
    }
    if (world.status === 'play') clickScan = applyClick(world, point);
  });
  window.addEventListener('keydown', () => unlockAudio(), { once: true });

  function restart() {
    world = createWorld(seed);
    paused = false;
    clickScan = false;
    lastStatus = world.status;
  }

  let last = performance.now();
  let accumulator = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (flags.enter) {
      flags.enter = false;
      unlockAudio();
      if (world.status === 'title') launchWorld(world);
    }
    if (flags.restart) {
      flags.restart = false;
      restart();
    }
    if (flags.pause) {
      flags.pause = false;
      if (world.status === 'play') paused = !paused;
    }
    if (!paused && world.status === 'play') {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        if (world.scan === null && clickScan && scannableSite(world) === null) clickScan = false;
        const events = stepWorld(world, buildStepInput(clickScan), STEP);
        playEvents(events);
      }
      if (world.status === 'won' && lastStatus !== 'won') playWin();
      if (world.status === 'over' && lastStatus !== 'over') playOver();
      lastStatus = world.status;
    }
    const seconds = now / 1000;
    drawWorld(ctx, world, world.status, seconds);
  }
  requestAnimationFrame(frame);
}
