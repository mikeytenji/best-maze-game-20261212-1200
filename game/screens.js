// Poster screens for Coral Circuit: title, pause, level-complete and the
// final score screen with grade badge and per-level score chart.

function drawPosterShell(x, y, w, h) {
  ctx.fillStyle = "rgba(4, 32, 54, 0.55)";
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = "rgba(8, 47, 73, 0.55)";
  roundRectPath(x + 10, y + 14, w, h, 34);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, "#0e7490");
  grad.addColorStop(0.55, "#155e9e");
  grad.addColorStop(1, "#6d28d9");
  ctx.fillStyle = grad;
  roundRectPath(x, y, w, h, 34);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = "#facc15";
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  roundRectPath(x + 12, y + 12, w - 24, h - 24, 26);
  ctx.stroke();
  // Confetti stars and bubbles inside the poster frame.
  for (let i = 0; i < 30; i++) {
    const sx = x + 30 + hashCell(i, 61, 7) * (w - 60);
    const sy = y + 28 + hashCell(i, 67, 8) * (h - 56);
    if (i % 3 === 0) {
      drawStarShape(sx, sy, 7 + hashCell(i, 71, 9) * 7,
        ["#fde047", "#f9a8d4", "#67e8f9"][i % 3], i);
    } else {
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 4 + hashCell(i, 73, 10) * 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawTitlePoster(tNow) {
  const x = 128;
  const y = 84;
  const w = 1024;
  const h = 632;
  drawPosterShell(x, y, w, h);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#67e8f9";
  ctx.font = "900 21px Arial";
  ctx.fillText("A SIX-WORLD REEF MAZE RESCUE", x + w / 2, y + 44);
  ctx.font = "900 92px Arial";
  ctx.lineWidth = 12;
  ctx.strokeStyle = "#082f49";
  ctx.strokeText("CORAL CIRCUIT", x + w / 2, y + 112);
  ctx.fillStyle = "#fde047";
  ctx.fillText("CORAL CIRCUIT", x + w / 2, y + 112);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 25px Arial";
  ctx.fillText("Grab the Golden Conch, dodge the crab sentries, escape every reef!", x + w / 2, y + 168);
  // Hero scene medallion on the right of the steps row.
  const medX = x + w - 168;
  const medY = y + 302;
  ctx.fillStyle = "#fcd34d";
  ctx.beginPath();
  ctx.arc(medX, medY, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  ctx.fillStyle = "#5eead4";
  ctx.beginPath();
  ctx.arc(medX, medY, 104, 0, Math.PI * 2);
  ctx.fill();
  drawTurtleHero(medX - 18, medY + 8, 72, 1, tNow, false);
  drawCrabSentry(medX + 66, medY + 66, 38, 3, tNow, true);
  drawGemStar(medX - 74, medY - 62, 24, "#ec4899", tNow);
  drawGoldenConch(medX + 62, medY - 68, 30, tNow);
  // Three how-to-play step cards.
  const steps = [
    { title: "1 · FIND THE KEY", body: "Hit switches, open doors, grab the Golden Conch.", fill: "#fef3c7" },
    { title: "2 · DODGE CRABS", body: "Avoid vision cones. SPACE dashes, gems build combos.", fill: "#fce7f3" },
    { title: "3 · ESCAPE FAST", body: "Reach EXIT before time ends. Portals shortcut routes.", fill: "#cffafe" }
  ];
  steps.forEach((step, i) => {
    const cardX = x + 44 + i * 232;
    const cardY = y + 204;
    const cardW = 216;
    const cardH = 196;
    ctx.fillStyle = step.fill;
    roundRectPath(cardX, cardY, cardW, cardH, 20);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#082f49";
    ctx.stroke();
    if (i === 0) drawGoldenConch(cardX + cardW / 2, cardY + 52, 38, tNow);
    if (i === 1) drawCrabSentry(cardX + cardW / 2, cardY + 56, 40, 3, tNow, false);
    if (i === 2) drawExitGate(cardX + cardW / 2, cardY + 50, 76, true, tNow, LEVELS[0]);
    ctx.fillStyle = "#9f1239";
    ctx.font = "900 20px Arial";
    ctx.fillText(step.title, cardX + cardW / 2, cardY + 112);
    ctx.fillStyle = "#082f49";
    ctx.font = "700 15px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    wrapText(step.body, cardX + cardW / 2, cardY + 126, cardW - 26, 20);
    ctx.textBaseline = "middle";
  });
  // Content strip.
  ctx.fillStyle = "rgba(8, 47, 73, 0.88)";
  roundRectPath(x + 44, y + 420, w - 88, 46, 23);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#67e8f9";
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 22px Arial";
  ctx.fillText("6 WORLDS  ·  " + totalGemCount() + " GEMS  ·  " + totalSentryCount() +
    " CRAB SENTRIES  ·  PORTALS + SWITCHES + COMBOS", x + w / 2, y + 444);
  // Difficulty selector.
  ctx.fillStyle = "#e0f2fe";
  ctx.font = "900 18px Arial";
  ctx.fillText("DIFFICULTY", x + 150, y + 508);
  DIFFICULTIES.forEach((diff, i) => {
    const bx = x + 238 + i * 168;
    const selected = G.difficulty === i;
    drawButton("difficulty-" + i, bx, y + 484, 152, 50, diff.name,
      selected ? "#facc15" : "#164e63", selected ? "#713f12" : "#e0f2fe", 21);
  });
  drawButton("play", x + w / 2 - 190, y + 548, 380, 66, "▶  PLAY", "#f59e0b", "#451a03", 38);
}

function drawPauseScreen(tNow) {
  const x = 390;
  const y = 210;
  const w = 500;
  const h = 380;
  drawPosterShell(x, y, w, h);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  drawTurtleHero(x + w / 2, y + 92, 52, 1, tNow, L.hasKey);
  ctx.font = "900 56px Arial";
  ctx.lineWidth = 9;
  ctx.strokeStyle = "#082f49";
  ctx.strokeText("PAUSED", x + w / 2, y + 178);
  ctx.fillStyle = "#fde047";
  ctx.fillText("PAUSED", x + w / 2, y + 178);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 20px Arial";
  ctx.fillText(levelLabel(G.levelIdx) + " · " + LEVELS[G.levelIdx].name +
    " · Score " + G.score, x + w / 2, y + 222);
  drawButton("resume", x + w / 2 - 150, y + 248, 300, 56, "RESUME", "#22c55e", "#052e16", 27);
  drawButton("restart", x + w / 2 - 150, y + 316, 300, 50, "RESTART LEVEL", "#f59e0b", "#451a03", 22);
}

function drawLevelCompleteScreen(tNow) {
  const x = 330;
  const y = 170;
  const w = 620;
  const h = 460;
  drawPosterShell(x, y, w, h);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#67e8f9";
  ctx.font = "900 20px Arial";
  ctx.fillText(LEVELS[G.levelIdx].name.toUpperCase() + " CLEARED", x + w / 2, y + 46);
  ctx.font = "900 62px Arial";
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#082f49";
  ctx.strokeText("LEVEL COMPLETE!", x + w / 2, y + 102);
  ctx.fillStyle = "#fde047";
  ctx.fillText("LEVEL COMPLETE!", x + w / 2, y + 102);
  for (let i = 0; i < 3; i++) {
    const earned = i < G.lastStars;
    drawStarShape(x + w / 2 + (i - 1) * 92, y + 172, 40,
      earned ? "#facc15" : "rgba(148, 163, 184, 0.55)", -Math.PI / 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#082f49";
    ctx.stroke();
  }
  const stats = G.levelStats[G.levelStats.length - 1] || { gems: 0, steps: 0, timeUsed: 0, bonus: 0 };
  const rows = [
    ["Gems collected", stats.gems + " / " + LEVELS[G.levelIdx].gems],
    ["Steps taken", String(stats.steps)],
    ["Time used", formatTime(stats.timeUsed)],
    ["Escape bonus", "+" + stats.bonus],
    ["Total score", String(G.score)]
  ];
  rows.forEach((row, i) => {
    const ry = y + 228 + i * 36;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.07)";
    roundRectPath(x + 90, ry - 16, w - 180, 32, 10);
    ctx.fill();
    ctx.fillStyle = "#e0f2fe";
    ctx.font = "800 19px Arial";
    ctx.textAlign = "left";
    ctx.fillText(row[0], x + 116, ry + 1);
    ctx.fillStyle = "#fde047";
    ctx.font = "900 21px Arial";
    ctx.textAlign = "right";
    ctx.fillText(row[1], x + w - 116, ry + 1);
    ctx.textAlign = "center";
  });
  const isLast = G.levelIdx >= LEVELS.length - 1;
  drawButton("next", x + w / 2 - 180, y + h - 78, 360, 60,
    isLast ? "SEE FINAL SCORE" : "NEXT WORLD  ▶", "#f59e0b", "#451a03", 27);
}

function scoreGrade(score) {
  if (score >= 11000) return { letter: "S", label: "REEF LEGEND", fill: "#f59e0b" };
  if (score >= 8500) return { letter: "A", label: "MAZE MASTER", fill: "#22c55e" };
  if (score >= 6000) return { letter: "B", label: "REEF RUNNER", fill: "#06b6d4" };
  if (score >= 3500) return { letter: "C", label: "TIDE WALKER", fill: "#a855f7" };
  return { letter: "D", label: "SHELL SEEKER", fill: "#64748b" };
}

function drawScoreChart(x, y, w, h) {
  const maxScore = Math.max.apply(null, G.levelScores.concat([1000]));
  const barW = (w - 40) / LEVELS.length;
  // Dashed gridlines at 1000-point steps so bar heights read as a chart.
  ctx.font = "800 13px Arial";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  for (let grid = 1000; grid < maxScore; grid += 1000) {
    const gy = y + h - (h - 40) * grid / maxScore;
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(186, 230, 253, 0.9)";
    ctx.fillText(String(grid), x + w - 46, gy - 10);
  }
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.stroke();
  LEVELS.forEach((lv, i) => {
    const value = G.levelScores[i] || 0;
    const barH = Math.max(8, (h - 40) * value / maxScore);
    const bx = x + 20 + i * barW;
    const by = y + h - barH;
    ctx.fillStyle = lv.wall;
    roundRectPath(bx + 6, by, barW - 12, barH, 8);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    roundRectPath(bx + 12, by + 5, barW - 24, Math.min(16, barH * 0.4), 6);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 17px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(value), bx + barW / 2, by - 15);
    ctx.fillStyle = "#bae6fd";
    ctx.font = "900 14px Arial";
    const shortNames = ["REEF", "KELP", "CRYSTAL", "SUNSET", "ICE", "ABYSS"];
    ctx.fillText("W" + (i + 1) + " " + shortNames[i], bx + barW / 2, y + h + 18);
    drawStarShape(bx + barW / 2, by + 22, 10, "#fde047", 0.4);
  });
}

function drawEndScreen(tNow, won) {
  const x = 150;
  const y = 70;
  const w = 980;
  const h = 660;
  drawPosterShell(x, y, w, h);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#67e8f9";
  ctx.font = "900 21px Arial";
  ctx.fillText(won ? "ALL SIX WORLDS ESCAPED" : "THE CRABS GOT YOU THIS TIME", x + w / 2, y + 42);
  const headline = won ? "REEF RESCUED!" : "GAME OVER";
  ctx.font = "900 76px Arial";
  ctx.lineWidth = 11;
  ctx.strokeStyle = "#082f49";
  ctx.strokeText(headline, x + w / 2, y + 102);
  ctx.fillStyle = "#fde047";
  ctx.fillText(headline, x + w / 2, y + 102);
  // Giant score and grade badge.
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 104px Arial";
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#082f49";
  ctx.strokeText(String(G.score), x + w / 2 - 90, y + 208);
  ctx.fillText(String(G.score), x + w / 2 - 90, y + 208);
  ctx.fillStyle = "#bae6fd";
  ctx.font = "900 19px Arial";
  ctx.fillText("FINAL SCORE", x + w / 2 - 90, y + 268);
  const grade = scoreGrade(G.score);
  const gx = x + w - 190;
  const gy = y + 205;
  ctx.fillStyle = grade.fill;
  ctx.beginPath();
  ctx.arc(gx, gy, 76, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 84px Arial";
  ctx.fillText(grade.letter, gx, gy - 8);
  ctx.font = "900 17px Arial";
  ctx.fillText("GRADE", gx, gy + 48);
  ctx.fillStyle = "#fde047";
  ctx.font = "900 22px Arial";
  ctx.fillText(grade.label, gx, gy + 102);
  drawTurtleHero(x + 148, y + 196, 56, 1, tNow, false);
  drawGoldenConch(x + 218, y + 150, 26, tNow);
  drawCrabSentry(x + 104, y + 288, 32, 1, tNow, false);
  drawGemStar(x + 196, y + 292, 20, "#ec4899", tNow);
  // Run statistics strip.
  const totalSteps = G.levelStats.reduce((s, st) => s + st.steps, 0);
  const totalTime = G.levelStats.reduce((s, st) => s + st.timeUsed, 0);
  const statCards = [
    ["GEMS", G.gemsGot + " / " + totalGemCount()],
    ["STEPS", String(totalSteps || G.steps)],
    ["TIME", formatTime(totalTime)],
    ["LIVES LEFT", String(Math.max(0, G.lives))],
    ["BEST COMBO", "x" + G.bestCombo]
  ];
  statCards.forEach((card, i) => {
    const cardX = x + 52 + i * 180;
    const cardY = y + 330;
    ctx.fillStyle = ["#fce7f3", "#dbeafe", "#cffafe", "#fee2e2", "#fef3c7"][i];
    roundRectPath(cardX, cardY, 164, 76, 16);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#082f49";
    ctx.stroke();
    ctx.fillStyle = "#64748b";
    ctx.font = "900 15px Arial";
    ctx.fillText(card[0], cardX + 82, cardY + 20);
    ctx.fillStyle = "#082f49";
    ctx.font = "900 31px Arial";
    ctx.fillText(card[1], cardX + 82, cardY + 52);
  });
  ctx.fillStyle = "#e0f2fe";
  ctx.font = "900 19px Arial";
  ctx.textAlign = "left";
  ctx.fillText("SCORE BY WORLD", x + 64, y + 424);
  ctx.textAlign = "center";
  drawScoreChart(x + 64, y + 434, w - 128, 118);
  drawButton("again", x + w / 2 - 200, y + h - 74, 400, 60, "↻  PLAY AGAIN", "#f59e0b", "#451a03", 31);
}
