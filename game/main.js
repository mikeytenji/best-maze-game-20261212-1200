"use strict";
(function () {
  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var mini = document.getElementById("minimap").getContext("2d");
  var LEVELS = [
    { cols: 11, rows: 8, time: 90, guards: 0, doors: 0 },
    { cols: 13, rows: 9, time: 105, guards: 1, doors: 1 },
    { cols: 15, rows: 10, time: 120, guards: 1, doors: 1 },
    { cols: 17, rows: 11, time: 135, guards: 2, doors: 2 },
    { cols: 19, rows: 12, time: 150, guards: 3, doors: 2 }
  ];
  var state = null;
  var keysDown = {};
  var lastTs = 0;
  var flash = null;

  function newGame() {
    return {
      level: 1, score: 0, lives: 3, steps: 0, totalSteps: 0,
      timeLeft: 0, hasKey: false, compass: false, breaker: 0,
      playing: false, won: false, bestDist: 9999, hurtCooldown: 0
    };
  }

  function setupLevel(levelIdx, seedBase) {
    var cfg = LEVELS[levelIdx];
    var maze = MazeGen.generate(cfg.cols, cfg.rows, (seedBase || 20261212) + levelIdx * 7919);
    var start = { x: 0, y: cfg.rows - 1 };
    var exitSpot = MazeGen.farthest(maze, start.x, start.y, null);
    var exit = { x: exitSpot.x, y: exitSpot.y };
    var keySpot = MazeGen.farthest(maze, exit.x, exit.y, start);
    // Keep the key away from both start and exit when possible.
    if (MazeGen.distance(maze, start.x, start.y, keySpot.x, keySpot.y) < 4) {
      keySpot = MazeGen.farthest(maze, start.x, start.y, exit);
    }
    var key = { x: keySpot.x, y: keySpot.y };
    var rand = MazeGen.mulberry(999 + levelIdx * 131);
    function randomCell(avoid) {
      for (var tries = 0; tries < 200; tries++) {
        var x = Math.floor(rand() * cfg.cols), y = Math.floor(rand() * cfg.rows);
        var ok = true;
        for (var i = 0; i < avoid.length; i++) {
          if (avoid[i].x === x && avoid[i].y === y) ok = false;
        }
        if (ok && MazeGen.distance(maze, start.x, start.y, x, y) > 3) return { x: x, y: y };
      }
      return { x: cfg.cols - 1, y: 0 };
    }
    var compassItem = randomCell([start, exit, key]);
    var breakerItem = randomCell([start, exit, key, compassItem]);
    var doors = {};
    var doorList = [];
    for (var d = 0; d < cfg.doors; d++) {
      var dc = randomCell([start, exit, key, compassItem, breakerItem].concat(doorList));
      doors[dc.x + "," + dc.y] = true;
      doorList.push(dc);
    }
    var guards = [];
    for (var g = 0; g < cfg.guards; g++) {
      var gc = randomCell([start, exit, key].concat(guards.map(function (o) { return { x: o.cx, y: o.cy }; })));
      guards.push({
        cx: gc.x, cy: gc.y, px: gc.x, py: gc.y, tx: gc.x, ty: gc.y,
        moving: false, wait: rand() * 0.8, facing: 1
      });
    }
    state.maze = maze;
    state.cfg = cfg;
    state.start = start;
    state.exit = exit;
    state.key = key;
    state.keyTaken = false;
    state.hasKey = false;
    state.compassItem = compassItem; state.compassTaken = false;
    state.breakerItem = breakerItem; state.breakerTaken = false;
    state.doors = doors; state.doorList = doorList;
    state.guards = guards;
    state.player = PlayerCtl.create(start.x, start.y);
    state.map = MiniMap.create(cfg.cols, cfg.rows);
    MiniMap.reveal(state.map, start.x, start.y, 2);
    state.timeLeft = cfg.time;
    state.steps = 0;
    state.bestDist = MazeGen.distance(maze, start.x, start.y, key.x, key.y);
    state.hurtCooldown = 0;
    flash = { text: "LEVEL " + state.level, until: performance.now() + 1400 };
  }

  function startGame() {
    state = newGame();
    state.playing = true;
    setupLevel(0);
    GameAudio.unlock();
    Hud.render(state);
  }

  function cellSize() {
    return Math.min(canvas.width / state.cfg.cols, canvas.height / state.cfg.rows);
  }
  function origin() {
    var cs = cellSize();
    return {
      x: (canvas.width - cs * state.cfg.cols) / 2,
      y: (canvas.height - cs * state.cfg.rows) / 2,
      cs: cs
    };
  }

  function drawMaze(now) {
    var o = origin(), cs = o.cs;
    ctx.fillStyle = "#fdf6dd";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    var x, y;
    for (y = 0; y < state.cfg.rows; y++) {
      for (x = 0; x < state.cfg.cols; x++) {
        ctx.fillStyle = (x + y) % 2 ? "#fdf6dd" : "#f9edcb";
        ctx.fillRect(o.x + x * cs, o.y + y * cs, cs + 1, cs + 1);
      }
    }
    // Exit gate of light.
    var ex = o.x + (state.exit.x + 0.5) * cs, ey = o.y + (state.exit.y + 0.5) * cs;
    var pulse = 0.75 + 0.25 * Math.sin(now / 220);
    var grad = ctx.createRadialGradient(ex, ey, 2, ex, ey, cs * 1.5 * pulse);
    grad.addColorStop(0, state.hasKey ? "rgba(34,211,238,0.95)" : "rgba(34,211,238,0.35)");
    grad.addColorStop(1, "rgba(34,211,238,0)");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(ex, ey, cs * 1.5 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = state.hasKey ? "#0891b2" : "#7dd3e8";
    ctx.strokeStyle = "#17324a"; ctx.lineWidth = 3;
    var gw = cs * 0.62, gh = cs * 0.8;
    ctx.beginPath();
    ctx.moveTo(ex - gw / 2, ey + gh / 2);
    ctx.lineTo(ex - gw / 2, ey - gh / 6);
    ctx.arc(ex, ey - gh / 6, gw / 2, Math.PI, 0);
    ctx.lineTo(ex + gw / 2, ey + gh / 2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 " + Math.round(cs * 0.3) + "px Verdana";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(state.hasKey ? "EXIT" : "🔒", ex, ey + cs * 0.12);
    // Locked doors.
    for (var i = 0; i < state.doorList.length; i++) {
      var dc = state.doorList[i];
      if (!state.doors[dc.x + "," + dc.y]) continue;
      var dx = o.x + dc.x * cs, dy = o.y + dc.y * cs;
      ctx.fillStyle = "#b45309";
      ctx.fillRect(dx + 3, dy + 3, cs - 6, cs - 6);
      ctx.strokeStyle = "#7c2d12"; ctx.lineWidth = 3;
      ctx.strokeRect(dx + 3, dy + 3, cs - 6, cs - 6);
      ctx.font = Math.round(cs * 0.5) + "px Verdana";
      ctx.fillText("🔒", dx + cs / 2, dy + cs / 2 + 1);
    }
    // Items.
    function item(cell, emoji, ring) {
      var ix = o.x + (cell.x + 0.5) * cs, iy = o.y + (cell.y + 0.5) * cs;
      var bobY = Math.sin(now / 300 + cell.x) * cs * 0.05;
      ctx.beginPath();
      ctx.fillStyle = ring;
      ctx.arc(ix, iy + bobY, cs * 0.36, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#17324a"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.font = Math.round(cs * 0.46) + "px Verdana";
      ctx.fillText(emoji, ix, iy + bobY + 1);
    }
    if (!state.keyTaken) item(state.key, "🔑", "#ffd94d");
    if (!state.compassTaken) item(state.compassItem, "🧭", "#bfdbfe");
    if (!state.breakerTaken) item(state.breakerItem, "⛏", "#fed7aa");
    // Walls.
    ctx.strokeStyle = "#2b4a63";
    ctx.lineWidth = Math.max(4, cs * 0.13);
    ctx.lineCap = "round";
    ctx.beginPath();
    for (y = 0; y < state.cfg.rows; y++) {
      for (x = 0; x < state.cfg.cols; x++) {
        var cell = state.maze.at(x, y);
        var px = o.x + x * cs, py = o.y + y * cs;
        if (cell.walls.N) { ctx.moveTo(px, py); ctx.lineTo(px + cs, py); }
        if (cell.walls.W) { ctx.moveTo(px, py); ctx.lineTo(px, py + cs); }
        if (y === state.cfg.rows - 1 && cell.walls.S) { ctx.moveTo(px, py + cs); ctx.lineTo(px + cs, py + cs); }
        if (x === state.cfg.cols - 1 && cell.walls.E) { ctx.moveTo(px + cs, py); ctx.lineTo(px + cs, py + cs); }
      }
    }
    ctx.stroke();
    // Compass arrow toward the current goal.
    if (state.compass) {
      var goal = state.hasKey ? state.exit : state.key;
      var gx = o.x + (goal.x + 0.5) * cs, gy = o.y + (goal.y + 0.5) * cs;
      var hx = o.x + (state.player.px + 0.5) * cs, hy = o.y + (state.player.py + 0.5) * cs;
      var ang = Math.atan2(gy - hy, gx - hx);
      ctx.save();
      ctx.translate(hx, hy - cs * 0.62);
      ctx.rotate(ang);
      ctx.fillStyle = "#e05a33";
      ctx.beginPath();
      ctx.moveTo(cs * 0.3, 0); ctx.lineTo(-cs * 0.18, -cs * 0.14); ctx.lineTo(-cs * 0.18, cs * 0.14);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  function drawGuard(g, o) {
    var cs = o.cs;
    var x = o.x + (g.px + 0.5) * cs, y = o.y + (g.py + 0.5) * cs;
    ctx.beginPath();
    ctx.fillStyle = "#ef4444";
    ctx.strokeStyle = "#7f1d1d"; ctx.lineWidth = 3;
    ctx.arc(x, y, cs * 0.34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(x - cs * 0.12, y - cs * 0.08, cs * 0.09, 0, Math.PI * 2);
    ctx.arc(x + cs * 0.12, y - cs * 0.08, cs * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#17324a";
    ctx.beginPath();
    ctx.arc(x - cs * 0.12 + g.facing * 2, y - cs * 0.08, cs * 0.045, 0, Math.PI * 2);
    ctx.arc(x + cs * 0.12 + g.facing * 2, y - cs * 0.08, cs * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7f1d1d"; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - cs * 0.16, y + cs * 0.18);
    ctx.lineTo(x - cs * 0.05, y + cs * 0.1);
    ctx.lineTo(x + cs * 0.05, y + cs * 0.18);
    ctx.lineTo(x + cs * 0.16, y + cs * 0.1);
    ctx.stroke();
    // Little horn spikes.
    ctx.fillStyle = "#7f1d1d";
    ctx.beginPath();
    ctx.moveTo(x - cs * 0.26, y - cs * 0.24); ctx.lineTo(x - cs * 0.34, y - cs * 0.48); ctx.lineTo(x - cs * 0.1, y - cs * 0.32);
    ctx.moveTo(x + cs * 0.26, y - cs * 0.24); ctx.lineTo(x + cs * 0.34, y - cs * 0.48); ctx.lineTo(x + cs * 0.1, y - cs * 0.32);
    ctx.fill();
  }

  function drawHero(o, now) {
    var cs = o.cs, p = state.player;
    var x = o.x + (p.px + 0.5) * cs;
    var y = o.y + (p.py + 0.5) * cs + Math.sin(p.bob) * cs * 0.03;
    // Shadow.
    ctx.beginPath();
    ctx.fillStyle = "rgba(23,50,74,0.25)";
    ctx.ellipse(x, y + cs * 0.36, cs * 0.3, cs * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cloak body.
    ctx.beginPath();
    ctx.fillStyle = "#2f9e44";
    ctx.strokeStyle = "#14532d"; ctx.lineWidth = 3;
    ctx.moveTo(x, y - cs * 0.42);
    ctx.quadraticCurveTo(x + cs * 0.36, y - cs * 0.1, x + cs * 0.3, y + cs * 0.36);
    ctx.lineTo(x - cs * 0.3, y + cs * 0.36);
    ctx.quadraticCurveTo(x - cs * 0.36, y - cs * 0.1, x, y - cs * 0.42);
    ctx.fill(); ctx.stroke();
    // Face.
    ctx.beginPath();
    ctx.fillStyle = "#ffe0b5";
    ctx.arc(x, y - cs * 0.14, cs * 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#17324a";
    ctx.beginPath();
    ctx.arc(x - cs * 0.07 + p.facing * 2, y - cs * 0.16, cs * 0.032, 0, Math.PI * 2);
    ctx.arc(x + cs * 0.07 + p.facing * 2, y - cs * 0.16, cs * 0.032, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#17324a"; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x + p.facing * 2, y - cs * 0.08, cs * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // Lantern.
    var lx = x + p.facing * cs * 0.36, ly = y + cs * 0.14 + Math.sin(now / 240) * 2;
    var glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, cs * 0.55);
    glow.addColorStop(0, "rgba(255,217,77,0.85)");
    glow.addColorStop(1, "rgba(255,217,77,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, cs * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffd94d";
    ctx.strokeStyle = "#b45309"; ctx.lineWidth = 2.5;
    ctx.fillRect(lx - cs * 0.09, ly - cs * 0.12, cs * 0.18, cs * 0.24);
    ctx.strokeRect(lx - cs * 0.09, ly - cs * 0.12, cs * 0.18, cs * 0.24);
    if (state.hasKey) {
      ctx.font = Math.round(cs * 0.34) + "px Verdana";
      ctx.textAlign = "center";
      ctx.fillText("🔑", x - p.facing * cs * 0.34, y - cs * 0.3);
    }
  }

  function render(now) {
    if (!state || !state.maze) return;
    drawMaze(now);
    var o = origin();
    for (var i = 0; i < state.guards.length; i++) drawGuard(state.guards[i], o);
    drawHero(o, now);
    if (flash && now < flash.until) {
      ctx.fillStyle = "rgba(23,50,74,0.72)";
      var w = 340, h = 74;
      ctx.beginPath();
      ctx.roundRect((canvas.width - w) / 2, 26, w, h, 18);
      ctx.fill();
      ctx.fillStyle = "#ffd94d";
      ctx.font = "900 38px Verdana";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(flash.text, canvas.width / 2, 26 + h / 2 + 2);
    }
    MiniMap.draw(mini, state.map, state.maze, {
      player: state.player, key: state.key, keyTaken: state.keyTaken,
      exit: state.exit, guards: state.guards
    });
  }

  function onEnterCell() {
    var p = state.player;
    state.steps++; state.totalSteps++;
    MiniMap.reveal(state.map, p.cx, p.cy, 2);
    GameAudio.step();
    // Wrong-turn cost: moving away from the goal burns score and time.
    var goal = state.hasKey ? state.exit : state.key;
    var dist = MazeGen.distance(state.maze, p.cx, p.cy, goal.x, goal.y);
    if (dist > state.bestDist) {
      state.score = Math.max(0, state.score - 5);
      state.timeLeft = Math.max(0, state.timeLeft - 0.6);
    } else if (dist < state.bestDist) {
      state.bestDist = dist;
      state.score += 2;
    }
    if (!state.keyTaken && p.cx === state.key.x && p.cy === state.key.y) {
      state.keyTaken = true; state.hasKey = true;
      state.score += 250;
      state.bestDist = MazeGen.distance(state.maze, p.cx, p.cy, state.exit.x, state.exit.y);
      // The Golden Key also unlocks every barred door on this level.
      state.doors = {};
      flash = { text: "KEY FOUND! 🔑", until: performance.now() + 1500 };
      GameAudio.key();
    }
    if (!state.compassTaken && p.cx === state.compassItem.x && p.cy === state.compassItem.y) {
      state.compassTaken = true; state.compass = true; state.score += 100;
      flash = { text: "COMPASS! 🧭", until: performance.now() + 1300 };
      GameAudio.item();
    }
    if (!state.breakerTaken && p.cx === state.breakerItem.x && p.cy === state.breakerItem.y) {
      state.breakerTaken = true; state.breaker += 1; state.score += 100;
      flash = { text: "WALL-BREAKER! ⛏", until: performance.now() + 1300 };
      GameAudio.item();
    }
    if (p.cx === state.exit.x && p.cy === state.exit.y) {
      if (state.hasKey) {
        state.score += 500 + Math.round(state.timeLeft) * 5;
        if (state.level >= 5) {
          state.playing = false; state.won = true;
          GameAudio.win();
          Hud.render(state);
          Hud.showWin(state, startGame);
        } else {
          state.level++;
          GameAudio.level();
          setupLevel(state.level - 1);
        }
      } else {
        flash = { text: "LOCKED — FIND THE KEY 🔑", until: performance.now() + 1400 };
        GameAudio.bump();
      }
    }
    Hud.render(state);
  }

  function useBreaker() {
    if (!state.playing || state.breaker <= 0 || state.player.moving) return;
    var p = state.player;
    var cell = state.maze.at(p.cx, p.cy);
    var order = p.facing > 0 ? ["E", "N", "S", "W"] : ["W", "N", "S", "E"];
    var opp = { N: "S", S: "N", E: "W", W: "E" };
    var delta = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
    for (var i = 0; i < order.length; i++) {
      var dir = order[i];
      var nx = p.cx + delta[dir][0], ny = p.cy + delta[dir][1];
      var nb = state.maze.at(nx, ny);
      if (nb && cell.walls[dir]) {
        cell.walls[dir] = false;
        nb.walls[opp[dir]] = false;
        state.breaker--;
        state.score += 40;
        flash = { text: "WALL BROKEN! ⛏", until: performance.now() + 1200 };
        GameAudio.breakWall();
        Hud.render(state);
        return;
      }
    }
  }

  function updateGuards(dt) {
    var dirs = ["N", "E", "S", "W"];
    var delta = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
    for (var i = 0; i < state.guards.length; i++) {
      var g = state.guards[i];
      if (g.moving) {
        var dx = g.tx - g.px, dy = g.ty - g.py;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var step = 2.1 * dt;
        if (dist <= step) {
          g.px = g.tx; g.py = g.ty; g.cx = g.tx; g.cy = g.ty;
          g.moving = false; g.wait = 0.25 + Math.random() * 0.5;
        } else {
          g.px += (dx / dist) * step;
          g.py += (dy / dist) * step;
        }
      } else {
        g.wait -= dt;
        if (g.wait <= 0) {
          var cell = state.maze.at(g.cx, g.cy);
          var open = dirs.filter(function (d) { return !cell.walls[d]; });
          // Guards drift toward the hero when close, wander otherwise.
          var heroDist = Math.abs(state.player.cx - g.cx) + Math.abs(state.player.cy - g.cy);
          var choice = null;
          if (heroDist <= 5) {
            var best = 999;
            for (var j = 0; j < open.length; j++) {
              var nx = g.cx + delta[open[j]][0], ny = g.cy + delta[open[j]][1];
              var dd = MazeGen.distance(state.maze, nx, ny, state.player.cx, state.player.cy);
              if (dd < best) { best = dd; choice = open[j]; }
            }
          }
          if (!choice && open.length) choice = open[Math.floor(Math.random() * open.length)];
          if (choice) {
            g.tx = g.cx + delta[choice][0];
            g.ty = g.cy + delta[choice][1];
            if (delta[choice][0] !== 0) g.facing = delta[choice][0];
            g.moving = true;
          } else {
            g.wait = 0.4;
          }
        }
      }
      // Touch penalty.
      var pdx = state.player.px - g.px, pdy = state.player.py - g.py;
      if (state.hurtCooldown <= 0 && pdx * pdx + pdy * pdy < 0.3) {
        state.hurtCooldown = 2;
        state.lives--;
        state.timeLeft = Math.max(0, state.timeLeft - 8);
        state.score = Math.max(0, state.score - 150);
        flash = { text: "GUARD HIT! -8s ♥", until: performance.now() + 1400 };
        GameAudio.hurt();
        if (state.lives <= 0) {
          state.lives = 3;
          state.score = Math.max(0, state.score - 300);
          setupLevel(state.level - 1);
          flash = { text: "LEVEL RESTARTED", until: performance.now() + 1500 };
        }
        Hud.render(state);
      }
    }
  }

  function heldDir() {
    if (keysDown.ArrowUp || keysDown.KeyW) return "N";
    if (keysDown.ArrowDown || keysDown.KeyS) return "S";
    if (keysDown.ArrowLeft || keysDown.KeyA) return "W";
    if (keysDown.ArrowRight || keysDown.KeyD) return "E";
    return null;
  }

  function update(dt) {
    if (!state.playing) return;
    state.timeLeft -= dt;
    state.hurtCooldown = Math.max(0, state.hurtCooldown - dt);
    if (state.timeLeft <= 0) {
      state.lives--;
      if (state.lives <= 0) state.lives = 3;
      state.score = Math.max(0, state.score - 200);
      setupLevel(state.level - 1);
      flash = { text: "TIME UP — RETRY!", until: performance.now() + 1500 };
      GameAudio.hurt();
      Hud.render(state);
      return;
    }
    var dir = heldDir();
    if (!dir && state.player.clickTarget) {
      if (state.player.cx === state.player.clickTarget.x && state.player.cy === state.player.clickTarget.y) {
        state.player.clickTarget = null;
      } else if (!state.player.moving) {
        dir = PlayerCtl.dirToward(state.player, state.maze, state.player.clickTarget);
      }
    }
    if (dir && !state.player.moving) {
      var res = PlayerCtl.tryStep(state.player, state.maze, dir, state.doors);
      if (res === "wall" || res === "locked") {
        if (!state.bumpAt || performance.now() - state.bumpAt > 350) {
          state.bumpAt = performance.now();
          GameAudio.bump();
          if (res === "locked") {
            flash = { text: "BARRED DOOR — NEED KEY 🔑", until: performance.now() + 1100 };
          }
        }
        state.player.clickTarget = null;
      }
    }
    if (PlayerCtl.update(state.player, dt, 5.2)) onEnterCell();
    updateGuards(dt);
    Hud.render(state);
  }

  function loop(ts) {
    var dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    if (state) {
      update(dt);
      render(ts);
    }
    requestAnimationFrame(loop);
  }

  document.addEventListener("keydown", function (e) {
    keysDown[e.code] = true;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].indexOf(e.code) >= 0) e.preventDefault();
    GameAudio.unlock();
    if (e.code === "Space") useBreaker();
    if (e.code === "KeyR" && state && state.playing) {
      setupLevel(state.level - 1);
      Hud.render(state);
    }
  });
  document.addEventListener("keyup", function (e) { keysDown[e.code] = false; });
  canvas.addEventListener("click", function (e) {
    if (!state || !state.playing) return;
    GameAudio.unlock();
    var rect = canvas.getBoundingClientRect();
    var o = origin();
    var mx = (e.clientX - rect.left) * (canvas.width / rect.width);
    var my = (e.clientY - rect.top) * (canvas.height / rect.height);
    var cx = Math.floor((mx - o.x) / o.cs);
    var cy = Math.floor((my - o.y) / o.cs);
    if (cx >= 0 && cy >= 0 && cx < state.cfg.cols && cy < state.cfg.rows) {
      state.player.clickTarget = { x: cx, y: cy };
    }
  });

  // Demo / screenshot states: real game states rendered by the real code.
  function shotMode() {
    var params = new URLSearchParams(window.location.search);
    return params.get("shot");
  }
  function poseForShot(levelIdx, opts) {
    state = newGame();
    state.level = levelIdx + 1;
    state.score = opts.score;
    state.lives = opts.lives;
    state.totalSteps = opts.totalSteps;
    state.playing = true;
    setupLevel(levelIdx);
    state.timeLeft = opts.timeLeft;
    state.steps = opts.steps;
    if (opts.hasKey) {
      state.keyTaken = true; state.hasKey = true; state.doors = {};
    }
    if (opts.compass) { state.compass = true; state.compassTaken = true; }
    if (opts.breaker) { state.breaker = opts.breaker; state.breakerTaken = true; }
    // Walk the hero partway through the maze so the fog map is filled.
    var p = state.player;
    var midX = Math.floor(state.cfg.cols * opts.fracX);
    var midY = Math.floor(state.cfg.rows * opts.fracY);
    p.cx = midX; p.cy = midY; p.px = midX; p.py = midY; p.tx = midX; p.ty = midY;
    p.facing = 1;
    for (var y = 0; y < state.cfg.rows; y++) {
      for (var x = 0; x < state.cfg.cols; x++) {
        if (x <= midX + 2 || (x + y) % 3 === 0) MiniMap.reveal(state.map, x, y, 1);
      }
    }
    MiniMap.reveal(state.map, p.cx, p.cy, 3);
    flash = opts.flash ? { text: opts.flash, until: performance.now() + 60000 } : null;
    Hud.render(state);
    render(performance.now());
  }

  var shot = shotMode();
  if (shot === "title") {
    poseForShot(0, { score: 0, lives: 3, totalSteps: 0, timeLeft: 90, steps: 0, fracX: 0.1, fracY: 0.8 });
    state.playing = false;
    Hud.showTitle(startGame);
  } else if (shot === "cover") {
    poseForShot(2, { score: 1840, lives: 3, totalSteps: 96, timeLeft: 74, steps: 41, hasKey: true, compass: true, breaker: 1, fracX: 0.45, fracY: 0.45, flash: "KEY FOUND! 🔑" });
    state.playing = false;
  } else if (shot === "play") {
    poseForShot(4, { score: 3120, lives: 2, totalSteps: 210, timeLeft: 58, steps: 63, compass: true, breaker: 1, fracX: 0.35, fracY: 0.55, flash: "LEVEL 5" });
    state.playing = false;
  } else if (shot === "win") {
    poseForShot(4, { score: 4685, lives: 3, totalSteps: 268, timeLeft: 47, steps: 71, hasKey: true, compass: true, breaker: 1, fracX: 0.8, fracY: 0.2 });
    state.playing = false; state.won = true;
    Hud.showWin(state, startGame);
  } else {
    state = newGame();
    setupLevel(0);
    Hud.render(state);
    Hud.showTitle(startGame);
  }
  requestAnimationFrame(loop);
})();
