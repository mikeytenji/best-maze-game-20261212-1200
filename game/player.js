"use strict";
window.PlayerCtl = (function () {
  // Smooth grid movement: the hero glides between cell centres and is
  // blocked by walls; click-to-move queues a direction toward the target.
  function create(startX, startY) {
    return {
      cx: startX, cy: startY,       // current cell
      px: startX, py: startY,       // smooth position in cell units
      tx: startX, ty: startY,       // glide target cell
      moving: false, facing: 1, bob: 0,
      clickTarget: null
    };
  }
  var DIRS = {
    N: { dx: 0, dy: -1 }, E: { dx: 1, dy: 0 },
    S: { dx: 0, dy: 1 }, W: { dx: -1, dy: 0 }
  };
  function tryStep(player, maze, dirName, lockedDoors) {
    if (player.moving) return false;
    var cell = maze.at(player.cx, player.cy);
    if (!cell || cell.walls[dirName]) return "wall";
    var d = DIRS[dirName];
    var nx = player.cx + d.dx, ny = player.cy + d.dy;
    if (lockedDoors && lockedDoors[nx + "," + ny]) return "locked";
    player.tx = nx; player.ty = ny;
    player.moving = true;
    if (d.dx !== 0) player.facing = d.dx;
    return true;
  }
  // Advance the glide; returns true on the frame a new cell is entered.
  function update(player, dt, speed) {
    player.bob += dt * 10;
    if (!player.moving) return false;
    var dx = player.tx - player.px, dy = player.ty - player.py;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var step = speed * dt;
    if (dist <= step) {
      player.px = player.tx; player.py = player.ty;
      player.cx = player.tx; player.cy = player.ty;
      player.moving = false;
      return true;
    }
    player.px += (dx / dist) * step;
    player.py += (dy / dist) * step;
    return false;
  }
  // Direction that best heads toward a clicked cell (greedy, wall-aware).
  function dirToward(player, maze, target) {
    var dx = target.x - player.cx, dy = target.y - player.cy;
    if (dx === 0 && dy === 0) return null;
    var order = [];
    if (Math.abs(dx) >= Math.abs(dy)) {
      order.push(dx > 0 ? "E" : "W", dy > 0 ? "S" : "N", dy > 0 ? "N" : "S", dx > 0 ? "W" : "E");
    } else {
      order.push(dy > 0 ? "S" : "N", dx > 0 ? "E" : "W", dx > 0 ? "W" : "E", dy > 0 ? "N" : "S");
    }
    var cell = maze.at(player.cx, player.cy);
    for (var i = 0; i < order.length; i++) {
      if (!cell.walls[order[i]]) return order[i];
    }
    return null;
  }
  return { create: create, tryStep: tryStep, update: update, dirToward: dirToward, DIRS: DIRS };
})();
