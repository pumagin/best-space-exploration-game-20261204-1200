// Everything the player sees: the sector, the ship, the HUD with its resource
// figure, the discovery log, and the title / win / fail screens. Canvas only,
// every planet drawn procedurally — no images anywhere in the game.

import { GOAL_ORE, GOAL_SITES, SCAN_RANGE, VIEW, WAYSTATION } from './config.js';
import { clockText, recentEntries } from './logbook.js';
import { missionScore, scannableSite, siteById } from './world.js';

const INK = '#dfe9ff';
const DIM = '#8fa3c8';
const ACCENT = '#ffd23c';
const PANEL = 'rgba(8, 14, 28, 0.82)';
const PANEL_EDGE = 'rgba(120, 180, 255, 0.35)';

function wrapText(ctx, str, maxWidth) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width <= maxWidth || line === '') line = test;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function panel(ctx, x, y, width, height) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 8);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700' : '400'} ${size}px "SF Mono", Consolas, "Liberation Mono", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function bar(ctx, x, y, width, height, fraction, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, fraction)) * width, height);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
}

function drawBackground(ctx, world, now) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, '#04060f');
  gradient.addColorStop(0.55, '#0a0f26');
  gradient.addColorStop(1, '#120a24');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const nebula of world.nebulae) {
    const glow = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius);
    glow.addColorStop(0, `rgba(${nebula.color}, 0.16)`);
    glow.addColorStop(1, `rgba(${nebula.color}, 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(nebula.x - nebula.radius, nebula.y - nebula.radius, nebula.radius * 2, nebula.radius * 2);
  }
  for (const star of world.stars) {
    const alpha = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(now * 1.4 + star.twinkle));
    ctx.fillStyle = `rgba(230, 238, 255, ${alpha.toFixed(3)})`;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
}

function drawWaystation(ctx, world, now) {
  const { x, y, radius } = WAYSTATION;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#7fb2ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#16233d';
  ctx.beginPath();
  ctx.arc(0, 0, radius - 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d5a8a';
  ctx.fillRect(-radius - 14, -4, 12, 8);
  ctx.fillRect(radius + 2, -4, 12, 8);
  const blink = 0.5 + 0.5 * Math.sin(now * 3);
  ctx.fillStyle = `rgba(255, 210, 60, ${0.4 + 0.6 * blink})`;
  ctx.beginPath();
  ctx.arc(0, -radius - 8, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  text(ctx, WAYSTATION.name, x, y + radius + 16, 12, DIM, 'center');
  if (world.docked) text(ctx, 'DOCKED — REFUELLING', x, y - radius - 20, 12, ACCENT, 'center', true);
}

function drawPlanet(ctx, site, now) {
  ctx.save();
  ctx.translate(site.x, site.y);
  const glow = ctx.createRadialGradient(0, 0, site.radius * 0.6, 0, 0, site.radius * 1.5);
  glow.addColorStop(0, site.color + '22');
  glow.addColorStop(1, site.color + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, site.radius * 1.5, 0, Math.PI * 2);
  ctx.fill();
  if (site.id === 'sable') {
    ctx.strokeStyle = site.accent;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, site.radius * 1.7, site.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  const body = ctx.createRadialGradient(-site.radius * 0.35, -site.radius * 0.4, 2, 0, 0, site.radius);
  body.addColorStop(0, site.accent);
  body.addColorStop(0.45, site.color);
  body.addColorStop(1, site.deep);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, site.radius, 0, Math.PI * 2);
  ctx.fill();
  if (site.id === 'crag') {
    ctx.fillStyle = site.deep;
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * site.radius * 0.45, Math.sin(a) * site.radius * 0.45, 5 + (i % 3) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (const crater of site.craters) {
      ctx.beginPath();
      ctx.arc(crater.x, crater.y, crater.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (site.id === 'halcyon') {
    ctx.strokeStyle = '#ff5d5d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-site.radius * 0.5, -site.radius * 0.4);
    ctx.lineTo(site.radius * 0.2, site.radius * 0.5);
    ctx.stroke();
    const blink = 0.5 + 0.5 * Math.sin(now * 4);
    ctx.fillStyle = `rgba(255, 93, 93, ${0.4 + 0.6 * blink})`;
    ctx.beginPath();
    ctx.arc(site.radius * 0.45, -site.radius * 0.3, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  const labelColor = site.charted ? '#8dff9a' : INK;
  text(ctx, site.name, site.x, site.y - site.radius - 14, 13, labelColor, 'center', true);
  text(ctx, site.charted ? `CHARTED · ${site.resource}` : `${site.kind} · UNCHARTED`, site.x, site.y + site.radius + 14, 11, site.charted ? '#8dff9a' : DIM, 'center');
}

function drawAsteroids(ctx, world) {
  for (const rock of world.asteroids) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = '#6f6a60';
    ctx.strokeStyle = '#9a938a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const points = 7;
    for (let i = 0; i <= points; i += 1) {
      const a = (i / points) * Math.PI * 2;
      const wobble = 1 + 0.22 * Math.sin(rock.seed * 12 + i * 2.4);
      const px = Math.cos(a) * rock.radius * wobble;
      const py = Math.sin(a) * rock.radius * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawShip(ctx, world, now) {
  const ship = world.ship;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (world.thrusting) {
    const flicker = 0.75 + 0.25 * Math.sin(now * 40);
    const flame = ctx.createLinearGradient(-14, 0, -14 - 26 * flicker, 0);
    flame.addColorStop(0, 'rgba(255, 220, 90, 0.95)');
    flame.addColorStop(0.5, 'rgba(255, 120, 40, 0.8)');
    flame.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-13, -4);
    ctx.lineTo(-14 - 26 * flicker, 0);
    ctx.lineTo(-13, 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8f0ff';
  ctx.strokeStyle = '#7fb2ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-7, -4);
  ctx.lineTo(-14, -4);
  ctx.lineTo(-14, 4);
  ctx.lineTo(-7, 4);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#ffd23c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, 0);
  ctx.stroke();
  ctx.fillStyle = '#ffd23c';
  ctx.beginPath();
  ctx.arc(6, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawScan(ctx, world) {
  if (world.scan === null) return;
  const site = siteById(world, world.scan.siteId);
  if (site === null) return;
  const radius = site.radius + 18;
  ctx.save();
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(site.x, site.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#8dff9a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(site.x, site.y, radius + 7, -Math.PI / 2, -Math.PI / 2 + world.scan.progress * Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  text(ctx, `SCANNING ${site.name}… ${Math.round(world.scan.progress * 100)}%`, site.x, site.y - radius - 46, 13, ACCENT, 'center', true);
}

function drawNavLine(ctx, world) {
  if (world.targetId === null) return;
  const site = siteById(world, world.targetId);
  if (site === null || site.charted) return;
  const ship = world.ship;
  const d = Math.hypot(site.x - ship.x, site.y - ship.y);
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 210, 60, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(site.x, site.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  text(ctx, `${site.name} · ${Math.round(d)}u`, (ship.x + site.x) / 2, (ship.y + site.y) / 2 - 10, 12, ACCENT, 'center');
}

function drawHud(ctx, world) {
  const ship = world.ship;
  panel(ctx, 12, 12, 700, 46);
  text(ctx, 'FUEL', 26, 35, 12, DIM, 'left', true);
  bar(ctx, 74, 27, 120, 14, ship.fuel / 100, ship.fuel < 25 ? '#ff5d5d' : '#5dc8ff');
  text(ctx, `${Math.round(ship.fuel)}%`, 202, 35, 12, INK, 'left', true);
  text(ctx, 'ORE', 268, 35, 12, DIM, 'left', true);
  text(ctx, `${world.ore} / ${GOAL_ORE}`, 306, 35, 15, world.ore >= GOAL_ORE ? '#8dff9a' : INK, 'left', true);
  text(ctx, 'SITES', 420, 35, 12, DIM, 'left', true);
  text(ctx, `${world.charted} / ${GOAL_SITES}`, 468, 35, 15, world.charted >= GOAL_SITES ? '#8dff9a' : INK, 'left', true);
  text(ctx, 'TIME', 556, 35, 12, DIM, 'left', true);
  text(ctx, clockText(world.timeLeft), 600, 35, 15, world.timeLeft < 60 ? '#ff5d5d' : INK, 'left', true);
  panel(ctx, 1010, 12, 258, 46);
  text(ctx, 'HULL', 1024, 35, 12, DIM, 'left', true);
  bar(ctx, 1072, 27, 120, 14, ship.hull / 100, ship.hull < 40 ? '#ff5d5d' : '#8dff9a');
  text(ctx, `${Math.round(ship.hull)}%`, 1200, 35, 12, INK, 'left', true);

  const entries = recentEntries(world.logbook, 5);
  ctx.font = '400 11px "SF Mono", Consolas, "Liberation Mono", monospace';
  const wrapped = entries.map((entry) => ({ at: entry.at, lines: wrapText(ctx, entry.text, 196) }));
  const totalLines = wrapped.reduce((count, entry) => count + entry.lines.length, 0);
  panel(ctx, 1010, 66, 258, 24 + totalLines * 16 + 10);
  text(ctx, 'LOGBOOK — WHAT WAS FOUND', 1022, 78, 11, ACCENT, 'left', true);
  let logY = 102;
  for (const entry of wrapped) {
    entry.lines.forEach((line, i) => {
      if (i === 0) text(ctx, entry.at, 1022, logY, 11, DIM, 'left');
      text(ctx, line, 1066, logY, 11, INK, 'left');
      logY += 16;
    });
  }

  text(ctx, 'W/↑ thrust · A/D turn · S brake · E scan · click a planet to target it · P pause · R restart', 12, 706, 12, DIM, 'left');
  const scannable = scannableSite(world);
  if (scannable !== null && world.scan === null) {
    panel(ctx, 440, 660, 400, 34);
    text(ctx, `Press E or click to SCAN ${scannable.name} — ${scannable.resource}`, 640, 677, 13, ACCENT, 'center', true);
  }
}

function overlay(ctx, title, titleColor, lines, footer) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 340, 150, 600, 360);
  text(ctx, title, 640, 205, 40, titleColor, 'center', true);
  lines.forEach((line, i) => {
    text(ctx, line.text, 640, 268 + i * 30, line.size ?? 15, line.color ?? INK, 'center', line.bold ?? false);
  });
  text(ctx, footer, 640, 462, 14, ACCENT, 'center', true);
}

/** Draw one frame. `screen` is title | play | won | over; `now` is seconds, for animation. */
export function drawWorld(ctx, world, screen, now) {
  drawBackground(ctx, world, now);
  drawWaystation(ctx, world, now);
  for (const site of world.sites) drawPlanet(ctx, site, now);
  drawAsteroids(ctx, world);
  drawNavLine(ctx, world);
  drawShip(ctx, world, now);
  drawScan(ctx, world);
  if (screen === 'play') drawHud(ctx, world);
  if (screen === 'title') {
    overlay(ctx, 'DRIFTCHART', ACCENT, [
      { text: 'Chart the Ember Reach', size: 20, color: INK, bold: true },
      { text: 'Six sites. One survey ship. 240 seconds of daylight.', size: 15, color: DIM },
      { text: 'Scan every site and bring home 90 ore — watch your fuel,', size: 15, color: DIM },
      { text: 'dodge the rocks, and refuel at Waystation Kestrel.', size: 15, color: DIM },
      { text: 'W thrust · A/D turn · S brake · E scan · click a planet', size: 13, color: INK },
    ], 'PRESS ENTER OR CLICK TO LAUNCH');
  }
  if (screen === 'won') {
    drawHud(ctx, world);
    overlay(ctx, 'MISSION COMPLETE', '#8dff9a', [
      { text: 'The Ember Reach is charted — all six sites, logged and mapped.', size: 15, color: INK },
      { text: `Ore hauled: ${world.ore}  ·  Sites: ${world.charted}/6  ·  Time to spare: ${clockText(world.timeLeft)}`, size: 15, color: INK },
      { text: `Hull ${Math.round(world.ship.hull)}%  ·  Fuel ${Math.round(world.ship.fuel)}%  ·  Score ${missionScore(world)}`, size: 15, color: INK },
      { text: world.logbook.entries.length > 0 ? `Last find: ${world.logbook.entries[world.logbook.entries.length - 1].text}` : '', size: 13, color: DIM },
    ], 'PRESS R TO FLY AGAIN');
  }
  if (screen === 'over') {
    drawHud(ctx, world);
    overlay(ctx, 'MISSION FAILED', '#ff5d5d', [
      { text: `The survey ends: ${world.overReason ?? 'the Reach keeps its secrets'}.`, size: 16, color: INK, bold: true },
      { text: `Sites charted: ${world.charted}/6  ·  Ore hauled: ${world.ore}/${GOAL_ORE}`, size: 15, color: INK },
      { text: `Hull ${Math.round(world.ship.hull)}%  ·  Fuel ${Math.round(world.ship.fuel)}%  ·  Score ${missionScore(world)}`, size: 15, color: INK },
      { text: 'The logbook keeps what you found. Fly smarter next time.', size: 13, color: DIM },
    ], 'PRESS R TO TRY AGAIN');
  }
}
