"use strict";
window.MazeGen = (function () {
  function mulberry(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Recursive-backtracker maze on a cell grid; walls stored per cell.
  function generate(cols, rows, seed) {
    var rand = mulberry(seed || 12345);
    var cells = [];
    var x, y, i;
    for (y = 0; y < rows; y++) {
      for (x = 0; x < cols; x++) {
        cells.push({ x: x, y: y, visited: false, walls: { N: true, E: true, S: true, W: true } });
      }
    }
    function at(cx, cy) {
      if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return null;
      return cells[cy * cols + cx];
    }
    var stack = [at(0, 0)];
    stack[0].visited = true;
    var dirs = [
      { dx: 0, dy: -1, wall: "N", opp: "S" },
      { dx: 1, dy: 0, wall: "E", opp: "W" },
      { dx: 0, dy: 1, wall: "S", opp: "N" },
      { dx: -1, dy: 0, wall: "W", opp: "E" }
    ];
    while (stack.length) {
      var cur = stack[stack.length - 1];
      var options = [];
      for (i = 0; i < dirs.length; i++) {
        var n = at(cur.x + dirs[i].dx, cur.y + dirs[i].dy);
        if (n && !n.visited) options.push({ dir: dirs[i], cell: n });
      }
      if (!options.length) { stack.pop(); continue; }
      var pick = options[Math.floor(rand() * options.length)];
      cur.walls[pick.dir.wall] = false;
      pick.cell.walls[pick.dir.opp] = false;
      pick.cell.visited = true;
      stack.push(pick.cell);
    }
    // Braid: knock out a few extra walls so routes loop and shortcuts exist.
    var extra = Math.floor(cols * rows * 0.07);
    for (i = 0; i < extra; i++) {
      var c = cells[Math.floor(rand() * cells.length)];
      var d = dirs[Math.floor(rand() * dirs.length)];
      var nb = at(c.x + d.dx, c.y + d.dy);
      if (nb) { c.walls[d.wall] = false; nb.walls[d.opp] = false; }
    }
    return { cols: cols, rows: rows, cells: cells, at: at, rand: rand };
  }
  // Breadth-first shortest path length (in cells) between two cells.
  function distance(maze, sx, sy, tx, ty) {
    var seen = {};
    var queue = [{ x: sx, y: sy, d: 0 }];
    seen[sx + "," + sy] = true;
    while (queue.length) {
      var cur = queue.shift();
      if (cur.x === tx && cur.y === ty) return cur.d;
      var cell = maze.at(cur.x, cur.y);
      var steps = [
        { dx: 0, dy: -1, wall: "N" }, { dx: 1, dy: 0, wall: "E" },
        { dx: 0, dy: 1, wall: "S" }, { dx: -1, dy: 0, wall: "W" }
      ];
      for (var i = 0; i < steps.length; i++) {
        if (cell.walls[steps[i].wall]) continue;
        var nx = cur.x + steps[i].dx, ny = cur.y + steps[i].dy;
        var key = nx + "," + ny;
        if (!seen[key] && maze.at(nx, ny)) {
          seen[key] = true;
          queue.push({ x: nx, y: ny, d: cur.d + 1 });
        }
      }
    }
    return 9999;
  }
  // Farthest reachable cell from a start (used for key / exit placement).
  function farthest(maze, sx, sy, avoid) {
    var best = { x: sx, y: sy, d: -1 };
    for (var y = 0; y < maze.rows; y++) {
      for (var x = 0; x < maze.cols; x++) {
        if (avoid && x === avoid.x && y === avoid.y) continue;
        var d = distance(maze, sx, sy, x, y);
        if (d > best.d && d < 9000) best = { x: x, y: y, d: d };
      }
    }
    return best;
  }
  return { generate: generate, distance: distance, farthest: farthest, mulberry: mulberry };
})();
