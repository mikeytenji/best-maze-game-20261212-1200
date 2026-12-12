"use strict";
window.MiniMap = (function () {
  // Fog-of-war minimap: cells are revealed as the hero walks near them.
  function create(cols, rows) {
    return { cols: cols, rows: rows, seen: {} };
  }
  function reveal(map, cx, cy, radius) {
    for (var y = cy - radius; y <= cy + radius; y++) {
      for (var x = cx - radius; x <= cx + radius; x++) {
        if (x >= 0 && y >= 0 && x < map.cols && y < map.rows) {
          map.seen[x + "," + y] = true;
        }
      }
    }
  }
  function revealAll(map) {
    for (var y = 0; y < map.rows; y++) {
      for (var x = 0; x < map.cols; x++) map.seen[x + "," + y] = true;
    }
  }
  function draw(ctx, map, maze, marks) {
    var W = ctx.canvas.width, H = ctx.canvas.height;
    ctx.fillStyle = "#17324a";
    ctx.fillRect(0, 0, W, H);
    var cw = W / map.cols, ch = H / map.rows;
    var x, y;
    for (y = 0; y < map.rows; y++) {
      for (x = 0; x < map.cols; x++) {
        if (!map.seen[x + "," + y]) continue;
        ctx.fillStyle = (x + y) % 2 ? "#fdf6dd" : "#f7ead0";
        ctx.fillRect(x * cw, y * ch, cw + 0.5, ch + 0.5);
      }
    }
    ctx.strokeStyle = "#2b4a63";
    ctx.lineWidth = Math.max(1.5, cw * 0.16);
    ctx.beginPath();
    for (y = 0; y < map.rows; y++) {
      for (x = 0; x < map.cols; x++) {
        if (!map.seen[x + "," + y]) continue;
        var cell = maze.at(x, y);
        var px = x * cw, py = y * ch;
        if (cell.walls.N) { ctx.moveTo(px, py); ctx.lineTo(px + cw, py); }
        if (cell.walls.W) { ctx.moveTo(px, py); ctx.lineTo(px, py + ch); }
        if (cell.walls.S) { ctx.moveTo(px, py + ch); ctx.lineTo(px + cw, py + ch); }
        if (cell.walls.E) { ctx.moveTo(px + cw, py); ctx.lineTo(px + cw, py + ch); }
      }
    }
    ctx.stroke();
    function dot(mx, my, color, r) {
      ctx.beginPath();
      ctx.fillStyle = color;
      ctx.strokeStyle = "#17324a";
      ctx.lineWidth = 2;
      ctx.arc((mx + 0.5) * cw, (my + 0.5) * ch, r, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    if (marks.exit) dot(marks.exit.x, marks.exit.y, "#22d3ee", Math.max(4, cw * 0.34));
    if (marks.key && !marks.keyTaken) dot(marks.key.x, marks.key.y, "#ffd94d", Math.max(4, cw * 0.3));
    if (marks.guards) {
      for (var i = 0; i < marks.guards.length; i++) {
        dot(marks.guards[i].cx, marks.guards[i].cy, "#ef4444", Math.max(3.5, cw * 0.27));
      }
    }
    if (marks.player) dot(marks.player.cx, marks.player.cy, "#2f9e44", Math.max(4.5, cw * 0.36));
  }
  return { create: create, reveal: reveal, revealAll: revealAll, draw: draw };
})();
