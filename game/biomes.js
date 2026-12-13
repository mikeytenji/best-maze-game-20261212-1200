// Coral Circuit level table: six reef biomes, each with its own palette,
// maze size, clock, gem count and crab-sentry count. Palettes are kept
// saturated and mid-dark on the walls so bright floors, gems and labels
// pop at contact-sheet size.
const LEVELS = [
  {
    name: "Coral Reef", cols: 11, rows: 8, time: 105, gems: 6, sentries: 1,
    hasDoor: false, seed: 1101,
    bg: "#0e7490", bgDeep: "#155e75", floorA: "#fcd34d", floorB: "#5eead4",
    wall: "#e11d48", wallHi: "#fb7185", wallDark: "#881337",
    accent: "#f59e0b", accent2: "#06b6d4", decor: ["#fb7185", "#f59e0b", "#22d3ee", "#a3e635"]
  },
  {
    name: "Kelp Forest", cols: 12, rows: 9, time: 115, gems: 7, sentries: 1,
    hasDoor: true, seed: 2202,
    bg: "#166534", bgDeep: "#14532d", floorA: "#bef264", floorB: "#6ee7b7",
    wall: "#15803d", wallHi: "#4ade80", wallDark: "#14532d",
    accent: "#f97316", accent2: "#eab308", decor: ["#4ade80", "#facc15", "#fb923c", "#2dd4bf"]
  },
  {
    name: "Crystal Grotto", cols: 13, rows: 10, time: 125, gems: 8, sentries: 2,
    hasDoor: true, seed: 3303,
    bg: "#3730a3", bgDeep: "#1e1b4b", floorA: "#c4b5fd", floorB: "#67e8f9",
    wall: "#7c3aed", wallHi: "#c084fc", wallDark: "#4c1d95",
    accent: "#22d3ee", accent2: "#f472b6", decor: ["#22d3ee", "#f472b6", "#facc15", "#a78bfa"]
  },
  {
    name: "Sunset Lagoon", cols: 14, rows: 10, time: 135, gems: 9, sentries: 2,
    hasDoor: true, seed: 4404,
    bg: "#9a3412", bgDeep: "#7c2d12", floorA: "#fb923c", floorB: "#fde68a",
    wall: "#db2777", wallHi: "#f9a8d4", wallDark: "#831843",
    accent: "#facc15", accent2: "#2dd4bf", decor: ["#facc15", "#fb7185", "#2dd4bf", "#fdba74"]
  },
  {
    name: "Ice Floe", cols: 15, rows: 10, time: 145, gems: 10, sentries: 3,
    hasDoor: true, seed: 5505,
    bg: "#075985", bgDeep: "#0c4a6e", floorA: "#a5f3fc", floorB: "#7dd3fc",
    wall: "#0369a1", wallHi: "#38bdf8", wallDark: "#082f49",
    accent: "#f472b6", accent2: "#facc15", decor: ["#38bdf8", "#f472b6", "#facc15", "#67e8f9"]
  },
  {
    name: "Rainbow Abyss", cols: 16, rows: 11, time: 160, gems: 12, sentries: 3,
    hasDoor: true, seed: 6606,
    bg: "#1d4ed8", bgDeep: "#172554", floorA: "#fde68a", floorB: "#f9a8d4",
    wall: "#4338ca", wallHi: "#818cf8", wallDark: "#1e1b4b",
    accent: "#34d399", accent2: "#fb7185", decor: ["#34d399", "#fb7185", "#facc15", "#38bdf8"]
  }
];

const DIFFICULTIES = [
  { name: "EASY", timeMul: 1.35, sentryMul: 0.75, lives: 4, scoreMul: 1 },
  { name: "NORMAL", timeMul: 1.0, sentryMul: 1.0, lives: 3, scoreMul: 1.25 },
  { name: "HARD", timeMul: 0.8, sentryMul: 1.4, lives: 2, scoreMul: 1.6 }
];

function totalGemCount() {
  return LEVELS.reduce((sum, lv) => sum + lv.gems, 0);
}

function totalSentryCount() {
  return LEVELS.reduce((sum, lv) => sum + lv.sentries, 0);
}

function levelLabel(index) {
  return "LEVEL " + (index + 1) + " / " + LEVELS.length;
}
