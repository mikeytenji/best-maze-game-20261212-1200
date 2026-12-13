// Top HUD bar, side panels, fog-of-war minimap and quest tracker.
// Text is sized to stay readable when the sheet is scaled to about 640 px.
const BUTTONS = [];

function registerButton(id, x, y, w, h) {
  BUTTONS.push({ id: id, x: x, y: y, w: w, h: h });
}

function drawButton(id, x, y, w, h, label, fill, textColor, fontPx) {
  ctx.fillStyle = "rgba(8, 47, 73, 0.45)";
  roundRectPath(x, y + 6, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fill;
  roundRectPath(x, y, w, h, h / 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  roundRectPath(x + 10, y + 6, w - 20, h * 0.38, h * 0.19);
  ctx.fill();
  ctx.fillStyle = textColor;
  ctx.font = "900 " + fontPx + "px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2 + 2);
  registerButton(id, x, y, w, h);
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return m + ":" + (rest < 10 ? "0" : "") + rest;
}

function drawHudPill(x, label, value, fill) {
  const w = 138;
  const y = 16;
  const h = 64;
  ctx.fillStyle = fill;
  roundRectPath(x, y, w, h, 18);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.font = "800 13px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + 16);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 27px Arial";
  ctx.fillText(value, x + w / 2, y + 43);
  return x + w + 10;
}

function drawTopHud(biome) {
  ctx.fillStyle = "#082f49";
  roundRectPath(16, 10, 1248, 76, 22);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = biome.accent;
  ctx.stroke();
  drawTurtleHero(58, 48, 30, 1, G.animTime, false);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fde047";
  ctx.font = "900 30px Arial";
  ctx.fillText("CORAL CIRCUIT", 96, 36);
  ctx.fillStyle = "#7dd3fc";
  ctx.font = "800 16px Arial";
  ctx.fillText(biome.name.toUpperCase() + "  ·  " + DIFFICULTIES[G.difficulty].name, 98, 64);
  let x = 372;
  x = drawHudPill(x, "LEVEL", (G.levelIdx + 1) + " / " + LEVELS.length, "#7c3aed");
  const timeFill = G.timeLeft <= 20 ? "#dc2626" : "#0d9488";
  x = drawHudPill(x, "TIME", formatTime(G.timeLeft), timeFill);
  x = drawHudPill(x, "SCORE", String(G.score), "#d97706");
  x = drawHudPill(x, "STEPS", String(G.steps), "#2563eb");
  x = drawHudPill(x, "GEMS", G.gemsGot + " / " + totalGemCount(), "#db2777");
  // Lives pill with drawn hearts.
  ctx.fillStyle = "#e11d48";
  roundRectPath(x, 16, 138, 64, 18);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "800 13px Arial";
  ctx.textAlign = "center";
  ctx.fillText("LIVES", x + 69, 32);
  for (let i = 0; i < Math.max(G.lives, 0); i++) {
    drawHeartShape(x + 69 + (i - (G.lives - 1) / 2) * 34, 58, 13, "#ffffff");
  }
  drawTimerBar(biome);
}

function drawTimerBar(biome) {
  const x = 24;
  const y = 92;
  const w = 1232;
  const frac = Math.max(0, Math.min(1, G.timeLeft / G.levelTimeTotal));
  ctx.fillStyle = "rgba(8, 47, 73, 0.85)";
  roundRectPath(x, y, w, 10, 5);
  ctx.fill();
  ctx.fillStyle = frac > 0.45 ? "#22c55e" : (frac > 0.22 ? "#facc15" : "#ef4444");
  if (frac > 0.01) {
    roundRectPath(x + 2, y + 2, (w - 4) * frac, 6, 3);
    ctx.fill();
  }
}

function drawPanelShell(x, y, w, h, title, biome) {
  ctx.fillStyle = biome.floorA;
  roundRectPath(x, y, w, h, 20);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#082f49";
  ctx.stroke();
  ctx.fillStyle = biome.wall;
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 44);
  ctx.lineTo(x + 4, y + 20);
  ctx.arcTo(x + 4, y + 4, x + 20, y + 4, 16);
  ctx.lineTo(x + w - 20, y + 4);
  ctx.arcTo(x + w - 4, y + 4, x + w - 4, y + 20, 16);
  ctx.lineTo(x + w - 4, y + 44);
  ctx.closePath();
  ctx.fill();
  drawStarShape(x + 28, y + 24, 11, "#fde047", 0.4);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 21px Arial";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(title, x + 48, y + 25);
}

function drawMinimap(biome) {
  const px = 932;
  const py = 106;
  const pw = 324;
  drawPanelShell(px, py, pw, 316, "MAP · FOG OF WAR", biome);
  const mapX = px + 16;
  const mapY = py + 56;
  const mapW = pw - 32;
  const mapH = 196;
  const cw = mapW / L.maze.cols;
  const ch = mapH / L.maze.rows;
  ctx.fillStyle = biome.bgDeep;
  roundRectPath(mapX - 4, mapY - 4, mapW + 8, mapH + 8, 12);
  ctx.fill();
  for (let cy = 0; cy < L.maze.rows; cy++) {
    for (let cx = 0; cx < L.maze.cols; cx++) {
      const seen = L.visited.has(cellKey(cx, cy));
      ctx.fillStyle = seen
        ? ((cx + cy) % 2 === 0 ? biome.floorA : biome.floorB)
        : "rgba(15, 23, 42, 0.92)";
      ctx.fillRect(mapX + cx * cw, mapY + cy * ch, cw, ch);
      if (!seen) {
        ctx.fillStyle = "rgba(125, 211, 252, 0.5)";
        ctx.beginPath();
        ctx.arc(mapX + (cx + 0.5) * cw, mapY + (cy + 0.5) * ch, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Revealed walls.
  ctx.strokeStyle = biome.wall;
  ctx.lineWidth = 3.4;
  ctx.lineCap = "round";
  for (let cy = 0; cy < L.maze.rows; cy++) {
    for (let cx = 0; cx < L.maze.cols; cx++) {
      if (!L.visited.has(cellKey(cx, cy))) continue;
      const cell = mazeCell(L.maze, cx, cy);
      const x = mapX + cx * cw;
      const y = mapY + cy * ch;
      ctx.beginPath();
      if (cell.walls[0]) { ctx.moveTo(x, y); ctx.lineTo(x + cw, y); }
      if (cell.walls[3]) { ctx.moveTo(x, y); ctx.lineTo(x, y + ch); }
      if (cx === L.maze.cols - 1 && cell.walls[1]) { ctx.moveTo(x + cw, y); ctx.lineTo(x + cw, y + ch); }
      if (cy === L.maze.rows - 1 && cell.walls[2]) { ctx.moveTo(x, y + ch); ctx.lineTo(x + cw, y + ch); }
      ctx.stroke();
    }
  }
  const dot = (cell, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(mapX + (cell.x + 0.5) * cw, mapY + (cell.y + 0.5) * ch, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = "#082f49";
    ctx.stroke();
  };
  L.gems.forEach((g) => { if (L.visited.has(cellKey(g.x, g.y))) dot(g, "#f472b6", 4); });
  if (L.keyPos && !L.hasKey) dot(L.keyPos, "#facc15", 7);
  dot(L.exit, "#2dd4bf", 8);
  L.sentries.forEach((s) => dot({ x: Math.round(s.x), y: Math.round(s.y) }, "#ef4444", 6.5));
  dot({ x: Math.round(G.hero.x), y: Math.round(G.hero.y) }, "#22c55e", 8);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(mapX + (Math.round(G.hero.x) + 0.5) * cw - 2.5,
    mapY + (Math.round(G.hero.y) + 0.5) * ch - 2.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Legend.
  const legend = [
    ["#22c55e", "You"], ["#facc15", "Key"], ["#2dd4bf", "Exit"], ["#ef4444", "Crab"]
  ];
  ctx.font = "800 16px Arial";
  ctx.textBaseline = "middle";
  legend.forEach((item, i) => {
    const lx = px + 22 + i * 78;
    ctx.fillStyle = item[0];
    ctx.beginPath();
    ctx.arc(lx + 8, py + 282, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#082f49";
    ctx.stroke();
    ctx.fillStyle = "#082f49";
    ctx.textAlign = "left";
    ctx.fillText(item[1], lx + 21, py + 283);
  });
  const explored = Math.round(L.visited.size / (L.maze.cols * L.maze.rows) * 100);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 16px Arial";
  ctx.textAlign = "right";
  ctx.fillText(explored + "%", px + pw - 18, py + 25);
}

function currentQuestText() {
  if (L.door && !L.door.open) {
    return "Step on the STAR SWITCH to open the barred door.";
  }
  if (!L.hasKey) {
    return "Door open! Grab the GOLDEN CONCH, then race to EXIT.";
  }
  return "Key in hand! Reach the EXIT gate before time runs out.";
}

function drawQuestPanel(biome) {
  const px = 932;
  const py = 434;
  const pw = 324;
  drawPanelShell(px, py, pw, 168, "QUEST", biome);
  ctx.fillStyle = "#082f49";
  ctx.font = "800 19px Arial";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  wrapText(currentQuestText(), px + 18, py + 56, pw - 36, 25);
  const chips = [
    { label: L.hasKey ? "KEY YES" : "KEY NO", fill: L.hasKey ? "#16a34a" : "#94a3b8" },
    { label: "COMBO x" + G.combo, fill: G.combo > 1 ? "#db2777" : "#64748b" },
    { label: G.dashCd <= 0 ? "DASH OK" : "DASH...", fill: G.dashCd <= 0 ? "#2563eb" : "#94a3b8" }
  ];
  let cx = px + 16;
  chips.forEach((chip) => {
    ctx.font = "900 14px Arial";
    const w = ctx.measureText(chip.label).width + 22;
    ctx.fillStyle = chip.fill;
    roundRectPath(cx, py + 122, w, 32, 16);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(chip.label, cx + w / 2, py + 139);
    cx += w + 8;
  });
}

function drawControlsPanel(biome) {
  const px = 932;
  const py = 614;
  const pw = 324;
  drawPanelShell(px, py, pw, 162, "CONTROLS", biome);
  const rows = [
    ["WASD / Arrows", "swim"],
    ["Click a tile", "pathfind"],
    ["SPACE", "dash x2"],
    ["R restart · P pause", "M mute"]
  ];
  rows.forEach((row, i) => {
    const ry = py + 62 + i * 27;
    ctx.fillStyle = "#082f49";
    roundRectPath(px + 16, ry - 12, 168, 24, 7);
    ctx.fill();
    ctx.fillStyle = "#fde047";
    ctx.font = "900 15px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(row[0], px + 100, ry + 1);
    ctx.fillStyle = "#082f49";
    ctx.font = "800 16px Arial";
    ctx.textAlign = "left";
    ctx.fillText(row[1], px + 196, ry + 1);
  });
}

function wrapText(text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let cy = y;
  words.forEach((word) => {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  });
  if (line) ctx.fillText(line, x, cy);
  return cy + lineHeight;
}

function drawSidePanels(biome) {
  drawMinimap(biome);
  drawQuestPanel(biome);
  drawControlsPanel(biome);
}
