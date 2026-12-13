// Coral Circuit game state, level setup, input, update loop and the
// deterministic screenshot states (?shot=1..4) used for the entry images.
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const G = {
  mode: "title",
  levelIdx: 0,
  difficulty: 1,
  score: 0,
  lives: 3,
  steps: 0,
  gemsGot: 0,
  combo: 1,
  bestCombo: 1,
  comboTimer: 0,
  timeLeft: 0,
  levelTimeTotal: 1,
  levelElapsed: 0,
  scoreAtLevelStart: 0,
  gemsAtLevelStart: 0,
  stepsAtLevelStart: 0,
  hero: { x: 0, y: 0, cx: 0, cy: 0, face: 1, moving: false, tx: 0, ty: 0, speed: 6.5 },
  moveQueue: [],
  heldDirs: [],
  dashCd: 0,
  invuln: 0,
  banner: "",
  bannerT: 0,
  popups: [],
  particles: [],
  trail: [],
  levelScores: [],
  levelStats: [],
  lastStars: 3,
  animTime: 0,
  shot: 0,
  teleportCd: 0
};

let L = null;

function setupLevel(index) {
  const biome = LEVELS[index];
  const diff = DIFFICULTIES[G.difficulty];
  const maze = generateMaze(biome.cols, biome.rows, biome.seed);
  const start = { x: 0, y: biome.rows - 1 };
  const distAll = bfsDistances(maze, null, start.x, start.y);
  const exit = farthestCell(distAll, new Set([cellKey(start.x, start.y)]));
  let door = null;
  let switchPos = null;
  let keyPos = null;
  if (biome.hasDoor) {
    const solution = bfsPath(maze, null, start.x, start.y, exit.x, exit.y);
    // Pick a door edge on the solution path whose closure really disconnects
    // the exit (loop walls can otherwise let the hero walk around it),
    // preferring an edge a little past halfway along the route.
    const ideal = Math.max(2, Math.floor(solution.length * 0.55));
    const edgeOrder = solution.map((cell, i) => i)
      .sort((a, b) => Math.abs(a - ideal) - Math.abs(b - ideal));
    let chosen = null;
    for (let k = 0; k < edgeOrder.length; k++) {
      const i = edgeOrder[k];
      const before = i === 0 ? start : solution[i - 1];
      const after = solution[i];
      const trial = { ax: before.x, ay: before.y, bx: after.x, by: after.y, open: false };
      const reachable = bfsDistances(maze, trial, start.x, start.y);
      if (!reachable.has(cellKey(exit.x, exit.y))) {
        chosen = { before: before, after: after, door: trial };
        break;
      }
    }
    if (!chosen) {
      const before = ideal === 0 ? start : solution[ideal - 1];
      const after = solution[ideal];
      chosen = {
        before: before, after: after,
        door: { ax: before.x, ay: before.y, bx: after.x, by: after.y, open: false }
      };
    }
    door = chosen.door;
    const startSide = bfsDistances(maze, door, start.x, start.y);
    const switchUsed = new Set([
      cellKey(start.x, start.y), cellKey(exit.x, exit.y),
      cellKey(chosen.before.x, chosen.before.y)
    ]);
    switchPos = farthestCell(startSide, switchUsed);
    const exitSide = bfsDistances(maze, door, chosen.after.x, chosen.after.y);
    const keyUsed = new Set([
      cellKey(exit.x, exit.y), cellKey(chosen.after.x, chosen.after.y),
      cellKey(start.x, start.y)
    ]);
    if (switchPos) keyUsed.add(cellKey(switchPos.x, switchPos.y));
    keyPos = farthestCell(exitSide, keyUsed);
    if (!keyPos || startSide.has(cellKey(keyPos.x, keyPos.y))) {
      keyPos = farthestCell(distAll, keyUsed);
    }
  } else {
    const used = new Set([cellKey(start.x, start.y), cellKey(exit.x, exit.y)]);
    keyPos = farthestCell(distAll, used);
  }
  const special = new Set([
    cellKey(start.x, start.y), cellKey(exit.x, exit.y), cellKey(keyPos.x, keyPos.y)
  ]);
  if (switchPos) special.add(cellKey(switchPos.x, switchPos.y));
  if (door) {
    special.add(cellKey(door.ax, door.ay));
    special.add(cellKey(door.bx, door.by));
  }
  // Teleport pads both sit on the start side so they shortcut, never bypass.
  const startSideDist = bfsDistances(maze, door, start.x, start.y);
  const padCandidates = [];
  startSideDist.forEach((d, k) => {
    if (d >= 4 && !special.has(k)) {
      const parts = k.split(",");
      padCandidates.push({ x: Number(parts[0]), y: Number(parts[1]), d: d });
    }
  });
  padCandidates.sort((a, b) => b.d - a.d);
  const nearSpecial = (p) => {
    let near = false;
    special.forEach((k) => {
      const parts = k.split(",");
      if (Math.abs(p.x - Number(parts[0])) + Math.abs(p.y - Number(parts[1])) <= 1) near = true;
    });
    return near;
  };
  const padPool = padCandidates.filter((p) => !nearSpecial(p));
  // A pad pair is only accepted if every mandatory target stays reachable
  // with both pads treated as blocked, so a portal can never trap the route
  // to the switch, the key or the exit.
  const padsKeepRouteOpen = (pads) => {
    const avoid = new Set(pads.map((p) => cellKey(p.x, p.y)));
    const targets = [keyPos, exit];
    if (switchPos) targets.push(switchPos);
    const openDoor = door ? { ax: door.ax, ay: door.ay, bx: door.bx, by: door.by, open: true } : null;
    return targets.every((t) =>
      bfsPath(maze, openDoor, start.x, start.y, t.x, t.y, avoid) !== null);
  };
  let teleports = [];
  for (let i = 0; i < padPool.length && teleports.length === 0; i++) {
    for (let j = i + 1; j < padPool.length; j++) {
      const a = padPool[i];
      const b = padPool[j];
      if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 6) continue;
      const pair = [{ x: a.x, y: a.y }, { x: b.x, y: b.y }];
      if (padsKeepRouteOpen(pair)) {
        teleports = pair;
        break;
      }
    }
  }
  teleports.forEach((p) => special.add(cellKey(p.x, p.y)));
  // Gems scattered on cells a fair swim from the start.
  const rand = seededRng(biome.seed * 7 + 13);
  const gemSpots = [];
  distAll.forEach((d, k) => {
    if (d >= 3 && !special.has(k)) {
      const parts = k.split(",");
      gemSpots.push({ x: Number(parts[0]), y: Number(parts[1]) });
    }
  });
  for (let i = gemSpots.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = gemSpots[i];
    gemSpots[i] = gemSpots[j];
    gemSpots[j] = tmp;
  }
  const gemColors = ["#ec4899", "#06b6d4", "#f59e0b", "#a855f7", "#22c55e", "#ef4444"];
  const gems = gemSpots.slice(0, biome.gems).map((g, i) => ({
    x: g.x, y: g.y, color: gemColors[i % gemColors.length], phase: i * 1.31
  }));
  // Crab sentries patrol between two cells on their own side of the door.
  const sentries = [];
  const sentrySpots = [];
  distAll.forEach((d, k) => {
    if (d >= 6 && !special.has(k)) {
      const parts = k.split(",");
      sentrySpots.push({ x: Number(parts[0]), y: Number(parts[1]), d: d });
    }
  });
  sentrySpots.sort((a, b) => b.d - a.d);
  for (let i = 0; i < biome.sentries && sentrySpots.length > 0; i++) {
    const spot = sentrySpots.splice(Math.floor(rand() * Math.min(6, sentrySpots.length)), 1)[0];
    const local = bfsDistances(maze, door, spot.x, spot.y);
    let target = spot;
    let bestGap = -1;
    local.forEach((d, k) => {
      if (d >= 3 && d <= 6 && Math.abs(d - 4.5) > bestGap) {
        bestGap = Math.abs(d - 4.5);
        const parts = k.split(",");
        target = { x: Number(parts[0]), y: Number(parts[1]) };
      }
    });
    sentries.push({
      x: spot.x, y: spot.y, cx: spot.x, cy: spot.y,
      home: { x: spot.x, y: spot.y }, target: target,
      path: bfsPath(maze, door, spot.x, spot.y, target.x, target.y) || [],
      face: Math.floor(rand() * 4), phase: i * 2.17, alert: false, spotTimer: 0,
      speed: (1.05 + index * 0.12) * diff.sentryMul
    });
  }
  L = {
    biome: biome, maze: maze, start: start, exit: exit, door: door,
    switchPos: switchPos, keyPos: keyPos, hasKey: false,
    teleports: teleports, gems: gems, sentries: sentries,
    visited: new Set(), gemsThisLevel: 0
  };
  G.hero.x = start.x;
  G.hero.y = start.y;
  G.hero.cx = start.x;
  G.hero.cy = start.y;
  G.hero.face = 1;
  G.hero.moving = false;
  G.moveQueue = [];
  G.timeLeft = Math.round(biome.time * diff.timeMul);
  G.levelTimeTotal = G.timeLeft;
  G.levelElapsed = 0;
  G.scoreAtLevelStart = G.score;
  G.gemsAtLevelStart = G.gemsGot;
  G.stepsAtLevelStart = G.steps;
  G.combo = 1;
  G.comboTimer = 0;
  G.dashCd = 0;
  G.invuln = 0;
  G.teleportCd = 0;
  G.trail = [];
  markVisited(start.x, start.y);
}

function markVisited(cx, cy) {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > 2) continue;
      const cell = mazeCell(L.maze, cx + dx, cy + dy);
      if (cell) L.visited.add(cellKey(cx + dx, cy + dy));
    }
  }
}

function showBanner(text) {
  G.banner = text;
  G.bannerT = 2.4;
}

function addPopup(cellX, cellY, text, color, size, dyCells) {
  const c = cellCenter(cellX, cellY);
  G.popups.push({
    x: c.x, y: c.y - c.t * 0.55 + (dyCells || 0) * c.t,
    text: text, color: color || "#fde047", size: size || 30, life: 1.25
  });
}

function burstParticles(cellX, cellY, colors, count) {
  const c = cellCenter(cellX, cellY);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 130;
    G.particles.push({
      x: c.x, y: c.y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60,
      size: 4 + Math.random() * 7,
      color: colors[i % colors.length],
      life: 0.9, maxLife: 0.9, star: i % 3 === 0, rot: Math.random() * 3
    });
  }
}

function awardPoints(base, cellX, cellY, label) {
  const points = Math.round(base * DIFFICULTIES[G.difficulty].scoreMul);
  G.score += points;
  addPopup(cellX, cellY, (label || "+") + points, "#fde047", 32);
  return points;
}

function startRun() {
  G.score = 0;
  G.steps = 0;
  G.gemsGot = 0;
  G.combo = 1;
  G.bestCombo = 1;
  G.lives = DIFFICULTIES[G.difficulty].lives;
  G.levelIdx = 0;
  G.levelScores = [];
  G.levelStats = [];
  G.popups = [];
  G.particles = [];
  setupLevel(0);
  G.mode = "play";
  showBanner("WORLD 1 · CORAL REEF");
  playClickSound();
}

function restartLevel() {
  G.score = G.scoreAtLevelStart;
  G.gemsGot = G.gemsAtLevelStart;
  G.steps = G.stepsAtLevelStart;
  setupLevel(G.levelIdx);
  G.mode = "play";
  showBanner("TRY AGAIN!");
}

function completeLevel() {
  const bonus = Math.round(G.timeLeft) * 10 + G.lives * 100;
  G.score += bonus;
  const gained = G.score - G.scoreAtLevelStart;
  G.levelScores[G.levelIdx] = gained;
  G.levelStats[G.levelIdx] = {
    gems: L.gemsThisLevel,
    steps: G.steps - G.stepsAtLevelStart,
    timeUsed: G.levelElapsed,
    bonus: bonus
  };
  const gemFrac = L.gemsThisLevel / Math.max(1, LEVELS[G.levelIdx].gems);
  G.lastStars = 1 + (gemFrac >= 0.6 ? 1 : 0) + (G.timeLeft > G.levelTimeTotal * 0.3 ? 1 : 0);
  burstParticles(G.hero.cx, G.hero.cy, ["#facc15", "#2dd4bf", "#f472b6", "#ffffff"], 42);
  playWinSound();
  G.mode = "leveldone";
}

function loseLife(reason) {
  G.lives--;
  G.combo = 1;
  playCaughtSound();
  if (G.lives <= 0) {
    G.levelScores[G.levelIdx] = Math.max(0, G.score - G.scoreAtLevelStart);
    G.levelStats[G.levelIdx] = {
      gems: L.gemsThisLevel,
      steps: G.steps - G.stepsAtLevelStart,
      timeUsed: G.levelElapsed,
      bonus: 0
    };
    G.mode = "gameover";
    return;
  }
  showBanner(reason);
  G.hero.x = L.start.x;
  G.hero.y = L.start.y;
  G.hero.cx = L.start.x;
  G.hero.cy = L.start.y;
  G.hero.moving = false;
  G.moveQueue = [];
  G.invuln = 2.5;
  G.timeLeft = Math.max(15, G.timeLeft - 10);
  markVisited(L.start.x, L.start.y);
}

function onEnterCell(cx, cy) {
  markVisited(cx, cy);
  const gemIndex = L.gems.findIndex((g) => g.x === cx && g.y === cy);
  if (gemIndex >= 0) {
    L.gems.splice(gemIndex, 1);
    L.gemsThisLevel++;
    G.gemsGot++;
    if (G.comboTimer > 0) G.combo = Math.min(5, G.combo + 1);
    else G.combo = 1;
    G.bestCombo = Math.max(G.bestCombo, G.combo);
    G.comboTimer = 4;
    awardPoints(100 * G.combo, cx, cy, G.combo > 1 ? "COMBO +" : "+");
    burstParticles(cx, cy, ["#f472b6", "#facc15", "#67e8f9"], 16);
    playGemSound(G.combo);
  }
  if (L.switchPos && L.door && !L.door.open && cx === L.switchPos.x && cy === L.switchPos.y) {
    L.door.open = true;
    showBanner("GATE OPEN!");
    awardPoints(150, cx, cy, "+");
    burstParticles(cx, cy, ["#4ade80", "#facc15", "#ffffff"], 24);
    playSwitchSound();
  }
  if (!L.hasKey && L.keyPos && cx === L.keyPos.x && cy === L.keyPos.y) {
    L.hasKey = true;
    showBanner("KEY FOUND!");
    awardPoints(250, cx, cy, "+");
    burstParticles(cx, cy, ["#facc15", "#f59e0b", "#ffffff"], 30);
    playKeySound();
  }
  if (G.teleportCd <= 0 && L.teleports.length === 2) {
    const padIndex = L.teleports.findIndex((p) => p.x === cx && p.y === cy);
    if (padIndex >= 0) {
      const other = L.teleports[1 - padIndex];
      burstParticles(cx, cy, ["#e879f9", "#67e8f9", "#ffffff"], 20);
      G.hero.x = other.x;
      G.hero.y = other.y;
      G.hero.cx = other.x;
      G.hero.cy = other.y;
      G.hero.moving = false;
      G.moveQueue = [];
      G.teleportCd = 1.2;
      markVisited(other.x, other.y);
      burstParticles(other.x, other.y, ["#e879f9", "#67e8f9", "#ffffff"], 20);
      showBanner("PORTAL!");
      playTeleportSound();
      return;
    }
  }
  if (cx === L.exit.x && cy === L.exit.y) {
    if (L.hasKey) completeLevel();
    else {
      showBanner("LOCKED! FIND THE KEY");
      playCaughtSound();
    }
  }
}

function tryMoveHero(dir) {
  G.hero.face = dir;
  if (G.hero.moving) return false;
  if (!canStep(L.maze, L.door, G.hero.cx, G.hero.cy, dir)) return false;
  G.hero.tx = G.hero.cx + DIRS[dir].x;
  G.hero.ty = G.hero.cy + DIRS[dir].y;
  G.hero.moving = true;
  G.hero.speed = 6.5;
  G.steps++;
  playStepSound();
  return true;
}

function tryDash() {
  if (G.mode !== "play" || G.dashCd > 0 || G.hero.moving) return;
  const dir = G.hero.face;
  let steps = 0;
  let cx = G.hero.cx;
  let cy = G.hero.cy;
  while (steps < 2 && canStep(L.maze, L.door, cx, cy, dir)) {
    cx += DIRS[dir].x;
    cy += DIRS[dir].y;
    steps++;
  }
  if (steps === 0) return;
  G.hero.tx = cx;
  G.hero.ty = cy;
  G.hero.moving = true;
  G.hero.speed = 13;
  G.steps += steps;
  G.dashCd = 1.2;
  burstParticles(G.hero.cx, G.hero.cy, ["#67e8f9", "#ffffff", "#facc15"], 14);
  playDashSound();
}

function sentrySeesHero(sentry) {
  const hx = Math.round(G.hero.x);
  const hy = Math.round(G.hero.y);
  const sx = Math.round(sentry.x);
  const sy = Math.round(sentry.y);
  if (hx === sx && hy === sy) return true;
  const d = DIRS[sentry.face];
  let cx = sx;
  let cy = sy;
  for (let i = 0; i < 3; i++) {
    if (!canStep(L.maze, L.door, cx, cy, sentry.face)) return false;
    cx += d.x;
    cy += d.y;
    if (cx === hx && cy === hy) return true;
  }
  return false;
}

function updateSentries(dt) {
  L.sentries.forEach((s) => {
    if (s.path.length === 0) {
      const dest = (s.cx === s.home.x && s.cy === s.home.y) ? s.target : s.home;
      s.path = bfsPath(L.maze, L.door, s.cx, s.cy, dest.x, dest.y) || [];
      if (s.path.length === 0) {
        s.face = (s.face + 1) % 4;
        return;
      }
    }
    const next = s.path[0];
    const dx = next.x - s.x;
    const dy = next.y - s.y;
    const dist = Math.hypot(dx, dy);
    const step = s.speed * dt;
    if (Math.abs(dx) > Math.abs(dy)) s.face = dx > 0 ? 1 : 3;
    else if (dy !== 0) s.face = dy > 0 ? 2 : 0;
    if (dist <= step) {
      s.x = next.x;
      s.y = next.y;
      s.cx = next.x;
      s.cy = next.y;
      s.path.shift();
    } else {
      s.x += dx / dist * step;
      s.y += dy / dist * step;
    }
    const touching = Math.hypot(s.x - G.hero.x, s.y - G.hero.y) < 0.55;
    s.alert = touching || sentrySeesHero(s);
    if (G.invuln <= 0 && G.mode === "play") {
      if (touching) {
        loseLife("CAUGHT BY A CRAB!");
      } else if (s.alert) {
        s.spotTimer += dt;
        if (s.spotTimer > 0.55) {
          s.spotTimer = 0;
          loseLife("SPOTTED! -1 LIFE");
        }
      } else {
        s.spotTimer = Math.max(0, s.spotTimer - dt * 2);
      }
    }
  });
}

function updateGame(dt) {
  if (G.bannerT > 0) G.bannerT -= dt;
  G.popups.forEach((p) => { p.y -= dt * 42; p.life -= dt; });
  G.popups = G.popups.filter((p) => p.life > 0);
  G.particles.forEach((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 190 * dt;
    p.rot += dt * 5;
    p.life -= dt;
  });
  G.particles = G.particles.filter((p) => p.life > 0);
  if (G.mode !== "play") return;
  G.levelElapsed += dt;
  G.timeLeft -= dt;
  if (G.timeLeft <= 0) {
    G.timeLeft = 0;
    loseLife("TIME UP! -1 LIFE");
    if (G.mode === "play") G.timeLeft = Math.max(G.timeLeft, 45);
    return;
  }
  if (G.comboTimer > 0) {
    G.comboTimer -= dt;
    if (G.comboTimer <= 0) G.combo = 1;
  }
  if (G.dashCd > 0) G.dashCd -= dt;
  if (G.invuln > 0) G.invuln -= dt;
  if (G.teleportCd > 0) G.teleportCd -= dt;
  // Hero movement toward the target cell.
  if (G.hero.moving) {
    const dx = G.hero.tx - G.hero.x;
    const dy = G.hero.ty - G.hero.y;
    const dist = Math.hypot(dx, dy);
    const step = G.hero.speed * dt;
    if (dist <= step) {
      G.hero.x = G.hero.tx;
      G.hero.y = G.hero.ty;
      G.hero.cx = G.hero.tx;
      G.hero.cy = G.hero.ty;
      G.hero.moving = false;
      onEnterCell(G.hero.cx, G.hero.cy);
    } else {
      G.hero.x += dx / dist * step;
      G.hero.y += dy / dist * step;
    }
    const c = cellCenter(G.hero.x, G.hero.y);
    G.trail.push({ x: c.x - DIRS[G.hero.face].x * c.t * 0.3, y: c.y + c.t * 0.18 });
    if (G.trail.length > 14) G.trail.shift();
  } else if (G.moveQueue.length > 0) {
    const next = G.moveQueue[0];
    const dir = DIRS.findIndex((d) => G.hero.cx + d.x === next.x && G.hero.cy + d.y === next.y);
    if (dir >= 0 && tryMoveHero(dir)) G.moveQueue.shift();
    else G.moveQueue = [];
  } else if (G.heldDirs.length > 0) {
    tryMoveHero(G.heldDirs[G.heldDirs.length - 1]);
  }
  updateSentries(dt);
}

function drawScene() {
  const biome = LEVELS[G.levelIdx];
  BUTTONS.length = 0;
  drawBackground(biome, G.animTime);
  drawBoard(biome, G.animTime);
  drawSidePanels(biome);
  drawTopHud(biome);
  if (G.mode === "title") drawTitlePoster(G.animTime);
  else if (G.mode === "pause") drawPauseScreen(G.animTime);
  else if (G.mode === "leveldone") drawLevelCompleteScreen(G.animTime);
  else if (G.mode === "win") drawEndScreen(G.animTime, true);
  else if (G.mode === "gameover") drawEndScreen(G.animTime, false);
}

function handleButton(id) {
  ensureAudio();
  if (id.indexOf("difficulty-") === 0) {
    G.difficulty = Number(id.split("-")[1]);
    G.lives = DIFFICULTIES[G.difficulty].lives;
    playClickSound();
  } else if (id === "play" || id === "again") {
    startRun();
  } else if (id === "resume") {
    G.mode = "play";
    playClickSound();
  } else if (id === "restart") {
    restartLevel();
  } else if (id === "next") {
    if (G.levelIdx >= LEVELS.length - 1) {
      G.mode = "win";
      playWinSound();
    } else {
      G.levelIdx++;
      setupLevel(G.levelIdx);
      G.mode = "play";
      showBanner("WORLD " + (G.levelIdx + 1) + " · " + LEVELS[G.levelIdx].name.toUpperCase());
      playClickSound();
    }
  }
}

const KEY_DIRS = {
  ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1,
  ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3
};

window.addEventListener("keydown", (event) => {
  ensureAudio();
  if (KEY_DIRS[event.code] !== undefined) {
    event.preventDefault();
    const dir = KEY_DIRS[event.code];
    if (!G.heldDirs.includes(dir)) G.heldDirs.push(dir);
    if (G.mode === "play") {
      G.moveQueue = [];
      tryMoveHero(dir);
    }
  } else if (event.code === "Space") {
    event.preventDefault();
    if (G.mode === "title") startRun();
    else tryDash();
  } else if (event.code === "Enter") {
    if (G.mode === "title" || G.mode === "win" || G.mode === "gameover") startRun();
    else if (G.mode === "leveldone") handleButton("next");
  } else if (event.code === "KeyR") {
    if (G.mode === "play" || G.mode === "pause") restartLevel();
  } else if (event.code === "KeyP" || event.code === "Escape") {
    if (G.mode === "play") G.mode = "pause";
    else if (G.mode === "pause") G.mode = "play";
  } else if (event.code === "KeyM") {
    showBanner(toggleMute() ? "SOUND OFF" : "SOUND ON");
  }
});

window.addEventListener("keyup", (event) => {
  if (KEY_DIRS[event.code] !== undefined) {
    G.heldDirs = G.heldDirs.filter((d) => d !== KEY_DIRS[event.code]);
  }
});

canvas.addEventListener("click", (event) => {
  ensureAudio();
  const rect = canvas.getBoundingClientRect();
  const mx = (event.clientX - rect.left) * 1280 / rect.width;
  const my = (event.clientY - rect.top) * 800 / rect.height;
  for (let i = BUTTONS.length - 1; i >= 0; i--) {
    const b = BUTTONS[i];
    if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
      handleButton(b.id);
      return;
    }
  }
  if (G.mode !== "play") return;
  const o = boardOrigin();
  const cx = Math.floor((mx - o.x) / o.t);
  const cy = Math.floor((my - o.y) / o.t);
  if (!mazeCell(L.maze, cx, cy)) return;
  const avoidPads = new Set(L.teleports.map((p) => cellKey(p.x, p.y)));
  const path = bfsPath(L.maze, L.door, G.hero.cx, G.hero.cy, cx, cy, avoidPads);
  if (path && path.length > 0) {
    G.moveQueue = path;
    playClickSound();
  }
});

// --- Deterministic screenshot states -------------------------------------
function findShowcaseCorridor() {
  let best = null;
  for (let y = 1; y < L.maze.rows - 1; y++) {
    let runStart = 0;
    for (let x = 0; x < L.maze.cols; x++) {
      const openRight = x < L.maze.cols - 1 && canStep(L.maze, null, x, y, 1);
      if (!openRight) {
        const len = x - runStart + 1;
        if (len >= 5 && (!best || len > best.len)) {
          best = { y: y, x0: runStart, x1: x, len: len };
        }
        runStart = x + 1;
      }
    }
  }
  return best;
}

function revealExplored(fraction) {
  const dist = bfsDistances(L.maze, null, L.start.x, L.start.y);
  let maxD = 0;
  dist.forEach((d) => { if (d > maxD) maxD = d; });
  dist.forEach((d, k) => {
    if (d <= maxD * fraction) L.visited.add(k);
  });
}

function placeHeroAt(cx, cy, face) {
  G.hero.x = cx;
  G.hero.y = cy;
  G.hero.cx = cx;
  G.hero.cy = cy;
  G.hero.face = face;
  G.hero.moving = false;
  markVisited(cx, cy);
}

function seedShotFx(cellX, cellY) {
  const c = cellCenter(cellX, cellY);
  const colors = ["#facc15", "#f472b6", "#67e8f9", "#ffffff", "#4ade80"];
  for (let i = 0; i < 20; i++) {
    const angle = i / 20 * Math.PI * 2;
    const radius = c.t * (0.62 + (i % 4) * 0.15);
    G.particles.push({
      x: c.x + Math.cos(angle) * radius,
      y: c.y + Math.sin(angle) * radius * 0.8,
      vx: 0, vy: 0, size: 3.5 + (i % 3) * 2,
      color: colors[i % colors.length],
      life: 1, maxLife: 1, star: i % 3 === 0, rot: i * 0.7
    });
  }
  G.trail = [];
  for (let i = 0; i < 10; i++) {
    G.trail.push({ x: c.x - (i + 1) * c.t * 0.16, y: c.y + c.t * 0.22 + Math.sin(i) * 4 });
  }
}

function findConeCell(avoidX, avoidY) {
  // A mid-board cell with a clear three-cell sight line to the left, used to
  // stage a sentry and its vision cone away from the board edges.
  for (let y = 2; y < L.maze.rows - 2; y++) {
    for (let x = L.maze.cols - 3; x >= 3; x--) {
      if (Math.abs(x - avoidX) + Math.abs(y - avoidY) < 5) continue;
      let clear = true;
      let cx = x;
      for (let i = 0; i < 3; i++) {
        if (!canStep(L.maze, null, cx, y, 3)) { clear = false; break; }
        cx--;
      }
      if (clear) return { x: x, y: y };
    }
  }
  return null;
}

function stageSentry(sentry, cell, face, alert) {
  if (!sentry || !cell) return;
  sentry.x = cell.x;
  sentry.y = cell.y;
  sentry.cx = cell.x;
  sentry.cy = cell.y;
  sentry.face = face;
  sentry.alert = alert;
}

function setupShot(shot) {
  G.shot = shot;
  G.animTime = 1.7;
  if (shot === 1) {
    // Cover: Sunset Lagoon mid-action, key just grabbed, crab cone closing in.
    G.levelIdx = 3;
    G.score = 4850;
    G.steps = 87;
    G.gemsGot = 21;
    G.lives = 3;
    setupLevel(3);
    G.combo = 3;
    G.bestCombo = 3;
    L.hasKey = true;
    if (L.door) L.door.open = true;
    L.gems = L.gems.slice(3);
    revealExplored(0.78);
    const corridor = findShowcaseCorridor();
    if (corridor) {
      const heroX = corridor.x0 + 1;
      placeHeroAt(heroX, corridor.y, 1);
      stageSentry(L.sentries[0],
        { x: Math.min(corridor.x1, heroX + 3), y: corridor.y }, 3, true);
      stageSentry(L.sentries[1], findConeCell(heroX, corridor.y), 3, false);
      seedShotFx(heroX, corridor.y);
      addPopup(heroX, corridor.y, "+250", "#fde047", 36, -0.35);
      addPopup(heroX, corridor.y, "COMBO x3", "#f9a8d4", 27, 0.95);
    }
    G.timeLeft = 74;
    G.levelTimeTotal = 135;
    showBanner("KEY FOUND!");
    G.bannerT = 2.4;
    G.mode = "play";
  } else if (shot === 2) {
    G.levelIdx = 0;
    G.score = 0;
    G.steps = 0;
    G.gemsGot = 0;
    G.lives = 3;
    setupLevel(0);
    revealExplored(0.35);
    G.timeLeft = 105;
    G.levelTimeTotal = 105;
    G.mode = "title";
  } else if (shot === 3) {
    // Crystal Grotto: hero on the star switch, barred door just opened.
    G.levelIdx = 2;
    G.score = 2640;
    G.steps = 54;
    G.gemsGot = 13;
    G.lives = 3;
    setupLevel(2);
    G.combo = 2;
    G.bestCombo = 2;
    if (L.door) L.door.open = true;
    L.gems = L.gems.slice(2);
    revealExplored(0.86);
    if (L.switchPos) {
      const heroCellX = Math.min(L.maze.cols - 1, L.switchPos.x + 1);
      placeHeroAt(heroCellX, L.switchPos.y, 3);
      seedShotFx(L.switchPos.x, L.switchPos.y);
      addPopup(L.switchPos.x, L.switchPos.y, "+150", "#fde047", 34, -0.4);
      stageSentry(L.sentries[0], findConeCell(L.switchPos.x, L.switchPos.y), 3, true);
      stageSentry(L.sentries[1], { x: 2, y: 4 }, 1, false);
    }
    G.timeLeft = 92;
    G.levelTimeTotal = 125;
    showBanner("GATE OPEN!");
    G.bannerT = 2.4;
    G.mode = "play";
  } else if (shot === 4) {
    G.levelIdx = 5;
    G.score = 12840;
    G.steps = 412;
    G.gemsGot = 47;
    G.lives = 3;
    G.bestCombo = 5;
    G.levelScores = [1620, 1980, 2140, 2380, 2260, 2460];
    G.levelStats = LEVELS.map((lv, i) => ({
      gems: lv.gems - (i % 3), steps: 58 + i * 11, timeUsed: 74 + i * 9, bonus: 700 + i * 60
    }));
    setupLevel(5);
    revealExplored(0.9);
    G.timeLeft = 96;
    G.levelTimeTotal = 160;
    G.mode = "win";
  }
}

function bootGame() {
  const params = new URLSearchParams(window.location.search);
  const shot = Number(params.get("shot") || 0);
  if (shot >= 1 && shot <= 4) {
    setupShot(shot);
  } else {
    G.lives = DIFFICULTIES[G.difficulty].lives;
    setupLevel(0);
    G.timeLeft = G.levelTimeTotal;
    G.mode = "title";
  }
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!G.shot) {
      G.animTime += dt;
      updateGame(dt);
    }
    drawScene();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

bootGame();
