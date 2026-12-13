// Board rendering for Coral Circuit: saturated checker floors with dense
// reef decor, thick textured coral walls, vision cones, particles, popups.
const BOARD = { x: 24, y: 106, w: 892, h: 670 };

function tileSize() {
  return Math.floor(Math.min(BOARD.w / L.maze.cols, BOARD.h / L.maze.rows));
}

function boardOrigin() {
  const t = tileSize();
  return {
    x: BOARD.x + (BOARD.w - t * L.maze.cols) / 2,
    y: BOARD.y + (BOARD.h - t * L.maze.rows) / 2,
    t: t
  };
}

function cellCenter(cx, cy) {
  const o = boardOrigin();
  return { x: o.x + (cx + 0.5) * o.t, y: o.y + (cy + 0.5) * o.t, t: o.t };
}

function drawBackground(biome, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, biome.bg);
  grad.addColorStop(1, biome.bgDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 800);
  // Deterministic bubble field and plankton dots over the whole scene.
  for (let i = 0; i < 90; i++) {
    const bx = hashCell(i, 7, 31) * 1280;
    const rise = (hashCell(i, 13, 17) * 800 + t * (6 + hashCell(i, 3, 5) * 14)) % 840;
    const by = 820 - rise;
    const br = 2 + hashCell(i, 21, 9) * 7;
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.arc(bx - br * 0.3, by - br * 0.3, Math.max(1, br * 0.22), 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = i % 3 === 0 ? "rgba(250,204,21,0.5)" : "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.arc(hashCell(i, 41, 3) * 1280, hashCell(i, 43, 4) * 800, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFloorTile(cx, cy, biome, t) {
  const o = boardOrigin();
  const x = o.x + cx * t;
  const y = o.y + cy * t;
  ctx.fillStyle = (cx + cy) % 2 === 0 ? biome.floorA : biome.floorB;
  ctx.fillRect(x, y, t, t);
  ctx.strokeStyle = "rgba(8, 47, 73, 0.16)";
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 3, y + 3, t - 6, t - 6);
  // Speckle dots so no tile reads as empty flat colour.
  for (let i = 0; i < 5; i++) {
    const dx = x + (0.14 + hashCell(cx * 9 + i, cy * 7, 51) * 0.72) * t;
    const dy = y + (0.14 + hashCell(cx * 5, cy * 11 + i, 53) * 0.72) * t;
    ctx.fillStyle = biome.decor[(cx + cy + i) % biome.decor.length];
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(dx, dy, Math.max(2, t * 0.035), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  drawCellDecor(cx, cy, biome, t, x, y);
}

function drawCellDecor(cx, cy, biome, t, x, y) {
  const kind = Math.floor(hashCell(cx, cy, 77) * 5);
  const cornerX = x + (hashCell(cx, cy, 78) > 0.5 ? t * 0.80 : t * 0.20);
  const cornerY = y + (hashCell(cx, cy, 79) > 0.5 ? t * 0.80 : t * 0.20);
  const color = biome.decor[(cx * 3 + cy) % biome.decor.length];
  ctx.lineCap = "round";
  if (kind === 0) {
    // Coral sprig: branching strokes with bulb tips.
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(3, t * 0.07);
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath();
      ctx.moveTo(cornerX, cornerY + t * 0.12);
      ctx.quadraticCurveTo(cornerX + b * t * 0.10, cornerY - t * 0.05,
        cornerX + b * t * 0.17, cornerY - t * 0.20);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cornerX + b * t * 0.17, cornerY - t * 0.20, t * 0.055, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 1) {
    // Shell fan.
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cornerX, cornerY + t * 0.12);
    ctx.arc(cornerX, cornerY + t * 0.12, t * 0.20, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(8,47,73,0.45)";
    ctx.lineWidth = 2;
    for (let b = -2; b <= 2; b++) {
      ctx.beginPath();
      ctx.moveTo(cornerX, cornerY + t * 0.12);
      ctx.lineTo(cornerX + b * t * 0.085, cornerY - t * 0.07);
      ctx.stroke();
    }
  } else if (kind === 2) {
    drawStarShape(cornerX, cornerY, t * 0.16, color, hashCell(cx, cy, 80) * 3);
    ctx.strokeStyle = "rgba(8,47,73,0.4)";
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else if (kind === 3) {
    // Pebble cluster.
    [[0, 0, 0.11], [0.14, 0.06, 0.08], [-0.13, 0.07, 0.07]].forEach((p, i) => {
      ctx.fillStyle = biome.decor[(cx + cy + i + 1) % biome.decor.length];
      ctx.beginPath();
      ctx.ellipse(cornerX + p[0] * t, cornerY + p[1] * t, t * p[2], t * p[2] * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.beginPath();
      ctx.ellipse(cornerX + p[0] * t - t * 0.03, cornerY + p[1] * t - t * 0.03,
        t * p[2] * 0.4, t * p[2] * 0.25, -0.5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    // Bubble rings.
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 2.2;
    [[0, 0, 0.10], [0.13, -0.10, 0.07], [-0.11, -0.13, 0.055]].forEach((p) => {
      ctx.beginPath();
      ctx.arc(cornerX + p[0] * t, cornerY + p[1] * t, t * p[2], 0, Math.PI * 2);
      ctx.stroke();
    });
  }
}

function drawWallSegment(x1, y1, x2, y2, biome, t) {
  ctx.lineCap = "round";
  ctx.strokeStyle = biome.wallDark;
  ctx.lineWidth = t * 0.34;
  ctx.beginPath();
  ctx.moveTo(x1, y1 + t * 0.05);
  ctx.lineTo(x2, y2 + t * 0.05);
  ctx.stroke();
  ctx.strokeStyle = biome.wall;
  ctx.lineWidth = t * 0.30;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = biome.wallHi;
  ctx.lineWidth = t * 0.13;
  ctx.beginPath();
  ctx.moveTo(x1, y1 - t * 0.07);
  ctx.lineTo(x2, y2 - t * 0.07);
  ctx.stroke();
  // Texture bulbs along the coral wall.
  const len = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(2, Math.round(len / (t * 0.34)));
  for (let i = 0; i <= steps; i++) {
    const px = x1 + (x2 - x1) * i / steps;
    const py = y1 + (y2 - y1) * i / steps;
    ctx.fillStyle = i % 2 === 0 ? biome.wallHi : biome.accent2;
    ctx.beginPath();
    ctx.arc(px, py - t * 0.08, t * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.beginPath();
    ctx.arc(px - t * 0.02, py - t * 0.10, t * 0.022, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawThickWalls(biome, t) {
  const o = boardOrigin();
  const maze = L.maze;
  for (let cy = 0; cy < maze.rows; cy++) {
    for (let cx = 0; cx < maze.cols; cx++) {
      const cell = mazeCell(maze, cx, cy);
      const x = o.x + cx * t;
      const y = o.y + cy * t;
      if (cell.walls[0]) drawWallSegment(x, y, x + t, y, biome, t);
      if (cell.walls[3]) drawWallSegment(x, y, x, y + t, biome, t);
      if (cx === maze.cols - 1 && cell.walls[1]) drawWallSegment(x + t, y, x + t, y + t, biome, t);
      if (cy === maze.rows - 1 && cell.walls[2]) drawWallSegment(x, y + t, x + t, y + t, biome, t);
    }
  }
  // Corner posts where walls meet.
  for (let gy = 0; gy <= maze.rows; gy++) {
    for (let gx = 0; gx <= maze.cols; gx++) {
      let touches = false;
      [[gx - 1, gy - 1], [gx, gy - 1], [gx - 1, gy], [gx, gy]].forEach((p) => {
        const c = mazeCell(maze, p[0], p[1]);
        if (c && c.walls.some((w) => w)) touches = true;
      });
      if (!touches) continue;
      const px = o.x + gx * t;
      const py = o.y + gy * t;
      ctx.fillStyle = biome.wall;
      ctx.beginPath();
      ctx.arc(px, py, t * 0.19, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = Math.max(2, t * 0.045);
      ctx.strokeStyle = biome.wallDark;
      ctx.stroke();
      ctx.fillStyle = biome.wallHi;
      ctx.beginPath();
      ctx.arc(px - t * 0.05, py - t * 0.06, t * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBarredDoor(biome, t) {
  if (!L.door) return;
  const a = cellCenter(L.door.ax, L.door.ay);
  const b = cellCenter(L.door.bx, L.door.by);
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const vertical = L.door.ax === L.door.bx;
  if (L.door.open) {
    ctx.strokeStyle = "rgba(22, 163, 74, 0.85)";
    ctx.lineWidth = Math.max(4, t * 0.09);
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    if (vertical) { ctx.moveTo(mx - t / 2, my); ctx.lineTo(mx + t / 2, my); }
    else { ctx.moveTo(mx, my - t / 2); ctx.lineTo(mx, my + t / 2); }
    ctx.stroke();
    ctx.setLineDash([]);
    return;
  }
  ctx.fillStyle = "#78350f";
  if (vertical) roundRectPath(mx - t / 2, my - t * 0.14, t, t * 0.28, 8);
  else roundRectPath(mx - t * 0.14, my - t / 2, t * 0.28, t, 8);
  ctx.fill();
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = Math.max(4, t * 0.09);
  ctx.lineCap = "round";
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    if (vertical) {
      ctx.moveTo(mx + i * t * 0.20, my - t * 0.30);
      ctx.lineTo(mx + i * t * 0.20, my + t * 0.30);
    } else {
      ctx.moveTo(mx - t * 0.30, my + i * t * 0.20);
      ctx.lineTo(mx + t * 0.30, my + i * t * 0.20);
    }
    ctx.stroke();
  }
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.arc(mx, my, t * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#92400e";
  ctx.stroke();
  drawStarShape(mx, my, t * 0.10, "#fff7ed", 0.3);
}

function drawVisionCone(sentry, t) {
  const c = cellCenter(sentry.x, sentry.y);
  const d = DIRS[sentry.face];
  let reach = 0;
  let cx = Math.round(sentry.x);
  let cy = Math.round(sentry.y);
  for (let i = 0; i < 3; i++) {
    if (!canStep(L.maze, L.door, cx, cy, sentry.face)) break;
    cx += d.x;
    cy += d.y;
    reach++;
  }
  if (reach === 0) reach = 0.45;
  const len = reach * t + t * 0.35;
  const spread = t * (0.42 + reach * 0.30);
  const px = -d.y;
  const py = d.x;
  const tipX = c.x + d.x * t * 0.25;
  const tipY = c.y + d.y * t * 0.25;
  const endX = c.x + d.x * len;
  const endY = c.y + d.y * len;
  ctx.fillStyle = sentry.alert ? "rgba(239, 68, 68, 0.48)" : "rgba(250, 204, 21, 0.52)";
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(endX + px * spread, endY + py * spread);
  ctx.lineTo(endX - px * spread, endY - py * spread);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = sentry.alert ? "rgba(220, 38, 38, 0.9)" : "rgba(217, 119, 6, 0.85)";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 2;
  for (let i = 1; i <= reach; i++) {
    const fx = c.x + d.x * t * i;
    const fy = c.y + d.y * t * i;
    const s = t * (0.30 + i * 0.22);
    ctx.beginPath();
    ctx.moveTo(fx + px * s, fy + py * s);
    ctx.lineTo(fx - px * s, fy - py * s);
    ctx.stroke();
  }
}

function drawBoard(biome, tNow) {
  const o = boardOrigin();
  const t = o.t;
  const bw = t * L.maze.cols;
  const bh = t * L.maze.rows;
  // Board frame with studded border.
  ctx.fillStyle = biome.wallDark;
  roundRectPath(o.x - 14, o.y - 14, bw + 28, bh + 28, 22);
  ctx.fill();
  ctx.fillStyle = biome.accent;
  roundRectPath(o.x - 8, o.y - 8, bw + 16, bh + 16, 18);
  ctx.fill();
  for (let cy = 0; cy < L.maze.rows; cy++) {
    for (let cx = 0; cx < L.maze.cols; cx++) {
      drawFloorTile(cx, cy, biome, t);
    }
  }
  // Start pad.
  const startC = cellCenter(L.start.x, L.start.y);
  ctx.fillStyle = "rgba(22, 163, 74, 0.85)";
  ctx.beginPath();
  ctx.ellipse(startC.x, startC.y + t * 0.08, t * 0.40, t * 0.29, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#14532d";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const bottomRow = L.maze.rows - 1;
  drawLabelPlate(startC.x,
    startC.y + (L.start.y >= bottomRow ? -t * 0.48 : t * 0.46), "START", t);
  // Teleport pads, switch, gems, key, exit.
  L.teleports.forEach((pad, i) => {
    const c = cellCenter(pad.x, pad.y);
    drawTeleportPad(c.x, c.y, t, tNow + i * 1.7,
      i === 0 ? "#c026d3" : "#0891b2", pad.y >= bottomRow);
  });
  if (L.switchPos) {
    const c = cellCenter(L.switchPos.x, L.switchPos.y);
    drawStarSwitch(c.x, c.y, t, L.door && L.door.open, tNow,
      L.switchPos.y >= bottomRow);
  }
  L.gems.forEach((gem) => {
    const c = cellCenter(gem.x, gem.y);
    drawGemStar(c.x, c.y - t * 0.04, t * 0.24, gem.color, tNow + gem.phase);
  });
  if (!L.hasKey && L.keyPos) {
    const c = cellCenter(L.keyPos.x, L.keyPos.y);
    const keyY = Math.max(o.y + t * 0.44, c.y - t * 0.06);
    drawGoldenConch(c.x, keyY, t * 0.36, tNow);
    drawLabelPlate(c.x,
      c.y + (L.keyPos.y >= bottomRow ? -t * 0.50 : t * 0.44), "KEY", t);
  }
  const exitC = cellCenter(L.exit.x, L.exit.y);
  const exitY = Math.max(o.y + t * 0.52, exitC.y);
  drawExitGate(exitC.x, exitY, t, L.hasKey, tNow, biome, L.exit.y >= bottomRow);
  // Bubble trail behind the hero.
  G.trail.forEach((p, i) => {
    ctx.strokeStyle = "rgba(255,255,255," + (0.25 + i / G.trail.length * 0.5) + ")";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3 + i * 0.7, 0, Math.PI * 2);
    ctx.stroke();
  });
  L.sentries.forEach((s) => drawVisionCone(s, t));
  drawThickWalls(biome, t);
  drawBarredDoor(biome, t);
  drawItemLabels(t, o, bw);
  drawParticles();
  // Sentries and hero on top of walls and particles.
  L.sentries.forEach((s) => {
    const c = cellCenter(s.x, s.y);
    drawCrabSentry(c.x, c.y, t * 0.40, s.face, tNow + s.phase, s.alert);
  });
  const heroC = cellCenter(G.hero.x, G.hero.y);
  const blink = G.invuln > 0 && Math.floor(tNow * 10) % 2 === 0;
  if (!blink) {
    drawTurtleHero(heroC.x, heroC.y, t * 0.42, G.hero.face, tNow, L.hasKey);
  }
  drawPopups();
  if (G.banner && G.bannerT > 0) drawEventBanner(biome);
}

function drawItemLabels(t, o, bw) {
  // Labels are redrawn above the thick walls so EXIT / KEY / PORTAL /
  // SWITCH / START stay readable even on edge cells.
  const bottomRow = L.maze.rows - 1;
  const clampX = (cx) => Math.max(o.x + t * 0.58, Math.min(o.x + bw - t * 0.58, cx));
  const labelFor = (cell, text, fill, textColor) => {
    const c = cellCenter(cell.x, cell.y);
    const ly = c.y + (cell.y >= bottomRow ? -t * 0.50 : t * 0.46);
    drawLabelPlate(clampX(c.x), ly, text, t, fill, textColor);
  };
  labelFor(L.start, "START");
  L.teleports.forEach((pad) => labelFor(pad, "PORTAL"));
  if (L.switchPos) labelFor(L.switchPos, L.door && L.door.open ? "OPEN" : "SWITCH");
  if (!L.hasKey && L.keyPos) labelFor(L.keyPos, "KEY", "#f59e0b", "#451a03");
  labelFor(L.exit, "EXIT", L.hasKey ? "#facc15" : "#e2e8f0", "#082f49");
}

function drawParticles() {
  G.particles.forEach((p) => {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.fillStyle = p.color;
    if (p.star) drawStarShape(p.x, p.y, p.size, p.color, p.rot);
    else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
}

function drawPopups() {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  G.popups.forEach((p) => {
    ctx.font = "900 " + p.size + "px Arial";
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#082f49";
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  });
}

function drawEventBanner(biome) {
  const scale = G.bannerT > 2.2 ? 1 + (G.bannerT - 2.2) * 0.35 : 1;
  const w = 470 * scale;
  const h = 78 * scale;
  const x = BOARD.x + BOARD.w / 2 - w / 2;
  const y = BOARD.y + 26;
  ctx.fillStyle = "rgba(8, 47, 73, 0.92)";
  roundRectPath(x, y, w, h, 20);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#facc15";
  ctx.stroke();
  drawStarShape(x + 42 * scale, y + h / 2, 20 * scale, "#facc15", 0.4);
  drawStarShape(x + w - 42 * scale, y + h / 2, 20 * scale, "#facc15", 0.9);
  ctx.fillStyle = "#fde047";
  ctx.font = "900 " + Math.round(42 * scale) + "px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(G.banner, BOARD.x + BOARD.w / 2, y + h / 2 + 2);
}
