// Seeded maze generation and grid pathfinding for Coral Circuit.
// Directions are indexed 0=up, 1=right, 2=down, 3=left everywhere.
const DIRS = [
  { x: 0, y: -1, name: "up" },
  { x: 1, y: 0, name: "right" },
  { x: 0, y: 1, name: "down" },
  { x: -1, y: 0, name: "left" }
];

function seededRng(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cellKey(x, y) {
  return x + "," + y;
}

function hashCell(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + (salt || 0) * 974634211) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function generateMaze(cols, rows, seed) {
  const rand = seededRng(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x: x, y: y, walls: [true, true, true, true], seen: false });
    }
  }
  const at = (x, y) => cells[y * cols + x];
  const stack = [at(0, rows - 1)];
  stack[0].seen = true;
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = [];
    for (let d = 0; d < 4; d++) {
      const nx = cur.x + DIRS[d].x;
      const ny = cur.y + DIRS[d].y;
      if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !at(nx, ny).seen) {
        options.push(d);
      }
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const d = options[Math.floor(rand() * options.length)];
    const nxt = at(cur.x + DIRS[d].x, cur.y + DIRS[d].y);
    cur.walls[d] = false;
    nxt.walls[(d + 2) % 4] = false;
    nxt.seen = true;
    stack.push(nxt);
  }
  // Knock out a few extra walls so the maze has loops to dodge sentries in.
  const loops = Math.floor(cols * rows / 14);
  for (let i = 0; i < loops; i++) {
    const x = 1 + Math.floor(rand() * (cols - 2));
    const y = 1 + Math.floor(rand() * (rows - 2));
    const d = Math.floor(rand() * 4);
    const nx = x + DIRS[d].x;
    const ny = y + DIRS[d].y;
    at(x, y).walls[d] = false;
    at(nx, ny).walls[(d + 2) % 4] = false;
  }
  return { cols: cols, rows: rows, cells: cells, seed: seed };
}

function mazeCell(maze, x, y) {
  if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) return null;
  return maze.cells[y * maze.cols + x];
}

function doorBlocksEdge(door, x, y, nx, ny) {
  if (!door || door.open) return false;
  const forward = door.ax === x && door.ay === y && door.bx === nx && door.by === ny;
  const backward = door.ax === nx && door.ay === ny && door.bx === x && door.by === y;
  return forward || backward;
}

function canStep(maze, door, x, y, dir) {
  const cell = mazeCell(maze, x, y);
  if (!cell || cell.walls[dir]) return false;
  const nx = x + DIRS[dir].x;
  const ny = y + DIRS[dir].y;
  if (!mazeCell(maze, nx, ny)) return false;
  return !doorBlocksEdge(door, x, y, nx, ny);
}

function bfsDistances(maze, door, sx, sy) {
  const dist = new Map();
  const queue = [{ x: sx, y: sy }];
  dist.set(cellKey(sx, sy), 0);
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const d0 = dist.get(cellKey(cur.x, cur.y));
    for (let d = 0; d < 4; d++) {
      if (!canStep(maze, door, cur.x, cur.y, d)) continue;
      const nx = cur.x + DIRS[d].x;
      const ny = cur.y + DIRS[d].y;
      const k = cellKey(nx, ny);
      if (!dist.has(k)) {
        dist.set(k, d0 + 1);
        queue.push({ x: nx, y: ny });
      }
    }
  }
  return dist;
}

function bfsPath(maze, door, sx, sy, tx, ty, avoid) {
  if (sx === tx && sy === ty) return [];
  const prev = new Map();
  const queue = [{ x: sx, y: sy }];
  prev.set(cellKey(sx, sy), null);
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur.x === tx && cur.y === ty) break;
    for (let d = 0; d < 4; d++) {
      if (!canStep(maze, door, cur.x, cur.y, d)) continue;
      const nx = cur.x + DIRS[d].x;
      const ny = cur.y + DIRS[d].y;
      const k = cellKey(nx, ny);
      if (avoid && avoid.has(k) && !(nx === tx && ny === ty)) continue;
      if (!prev.has(k)) {
        prev.set(k, cur);
        queue.push({ x: nx, y: ny });
      }
    }
  }
  if (!prev.has(cellKey(tx, ty))) return null;
  const path = [];
  let cur = { x: tx, y: ty };
  while (cur && !(cur.x === sx && cur.y === sy)) {
    path.unshift({ x: cur.x, y: cur.y });
    cur = prev.get(cellKey(cur.x, cur.y));
  }
  return path;
}

function farthestCell(dist, exclude) {
  let best = null;
  let bestD = -1;
  dist.forEach((d, k) => {
    if (exclude && exclude.has(k)) return;
    if (d > bestD) {
      bestD = d;
      const parts = k.split(",");
      best = { x: Number(parts[0]), y: Number(parts[1]), dist: d };
    }
  });
  return best;
}
