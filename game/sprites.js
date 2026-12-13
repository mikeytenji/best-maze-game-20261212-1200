// Hand-drawn canvas sprites for Coral Circuit. Every character and item is
// vector shapes drawn in code; size parameter r is the sprite radius in px.

function drawShadowEllipse(cx, cy, rx, ry) {
  ctx.fillStyle = "rgba(8, 47, 73, 0.30)";
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawStarShape(cx, cy, r, color, rot) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.46;
    const a = (rot || -Math.PI / 2) + i * Math.PI / 5;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawHeartShape(cx, cy, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.95);
  ctx.bezierCurveTo(cx - r * 1.5, cy + r * 0.1, cx - r * 0.95, cy - r * 1.05, cx, cy - r * 0.35);
  ctx.bezierCurveTo(cx + r * 0.95, cy - r * 1.05, cx + r * 1.5, cy + r * 0.1, cx, cy + r * 0.95);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.42, cy - r * 0.38, r * 0.26, r * 0.16, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawTurtleHero(cx, cy, r, faceDir, bobPhase, hasKey) {
  const bob = Math.sin(bobPhase * 6) * r * 0.05;
  cy += bob;
  drawShadowEllipse(cx, cy + r * 0.92, r * 0.95, r * 0.28);
  // Flippers
  ctx.fillStyle = "#16a34a";
  const flap = Math.sin(bobPhase * 10) * r * 0.16;
  [[-0.95, 0.45], [0.95, 0.45], [-0.85, -0.35], [0.85, -0.35]].forEach((p, i) => {
    ctx.beginPath();
    ctx.ellipse(cx + p[0] * r, cy + p[1] * r + (i % 2 === 0 ? flap : -flap),
      r * 0.42, r * 0.22, p[0] > 0 ? 0.7 : -0.7, 0, Math.PI * 2);
    ctx.fill();
  });
  // Shell dome with patterned plates
  ctx.fillStyle = "#15803d";
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.12, r * 0.92, r * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.strokeStyle = "#14532d";
  ctx.stroke();
  ctx.fillStyle = "#22c55e";
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.05, r * 0.70, r * 0.60, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#facc15";
  drawStarShape(cx, cy + r * 0.02, r * 0.34, "#facc15", -Math.PI / 2);
  ctx.fillStyle = "#4ade80";
  [[-0.48, -0.28], [0.48, -0.28], [-0.52, 0.34], [0.52, 0.34], [0, 0.48]].forEach((p) => {
    ctx.beginPath();
    ctx.ellipse(cx + p[0] * r, cy + p[1] * r, r * 0.17, r * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.strokeStyle = "#166534";
  ctx.lineWidth = Math.max(1.5, r * 0.05);
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.05, r * 0.70, r * 0.60, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Head, offset toward facing direction
  const hx = cx + DIRS[faceDir].x * r * 0.52;
  const hy = cy - r * 0.62 + DIRS[faceDir].y * r * 0.30;
  ctx.fillStyle = "#4ade80";
  ctx.beginPath();
  ctx.arc(hx, hy, r * 0.46, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.07);
  ctx.strokeStyle = "#166534";
  ctx.stroke();
  // Explorer bandana
  ctx.fillStyle = "#e11d48";
  ctx.beginPath();
  ctx.arc(hx, hy, r * 0.47, Math.PI * 1.02, Math.PI * 1.98);
  ctx.lineTo(hx, hy - r * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fda4af";
  ctx.beginPath();
  ctx.arc(hx - r * 0.20, hy - r * 0.34, r * 0.07, 0, Math.PI * 2);
  ctx.arc(hx + r * 0.14, hy - r * 0.40, r * 0.06, 0, Math.PI * 2);
  ctx.fill();
  // Eyes, cheeks, smile
  const lookX = DIRS[faceDir].x * r * 0.08;
  [-0.17, 0.17].forEach((off) => {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(hx + off * r + lookX, hy + r * 0.02, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#082f49";
    ctx.beginPath();
    ctx.arc(hx + off * r + lookX * 1.6, hy + r * 0.04, r * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(hx + off * r + lookX * 1.6 + r * 0.025, hy + r * 0.01, r * 0.025, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = "rgba(244, 114, 182, 0.75)";
  ctx.beginPath();
  ctx.ellipse(hx - r * 0.30, hy + r * 0.20, r * 0.10, r * 0.06, 0, 0, Math.PI * 2);
  ctx.ellipse(hx + r * 0.30, hy + r * 0.20, r * 0.10, r * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#14532d";
  ctx.lineWidth = Math.max(1.8, r * 0.06);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(hx + lookX, hy + r * 0.14, r * 0.16, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  if (hasKey) drawGoldenConch(cx + r * 0.95, cy - r * 0.55, r * 0.42, bobPhase);
}

function drawCrabSentry(cx, cy, r, faceDir, phase, alert) {
  const scuttle = Math.sin(phase * 9) * r * 0.06;
  cy += Math.abs(Math.sin(phase * 9)) * r * 0.05;
  drawShadowEllipse(cx, cy + r * 0.85, r * 1.05, r * 0.26);
  // Legs
  ctx.strokeStyle = "#9f1239";
  ctx.lineWidth = Math.max(2.5, r * 0.13);
  ctx.lineCap = "round";
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 3; i++) {
      const ly = cy + (i - 1) * r * 0.34;
      const lift = ((i + (side > 0 ? 1 : 0)) % 2 === 0) ? scuttle : -scuttle;
      ctx.beginPath();
      ctx.moveTo(cx + side * r * 0.62, ly);
      ctx.lineTo(cx + side * r * 1.05, ly - r * 0.28 + lift);
      ctx.lineTo(cx + side * r * 1.22, ly + r * 0.30 + lift);
      ctx.stroke();
    }
  }
  // Big claws
  [-1, 1].forEach((side) => {
    const clawX = cx + side * r * 0.98;
    const clawY = cy - r * 0.52 + (side > 0 ? scuttle : -scuttle);
    ctx.fillStyle = "#e11d48";
    ctx.beginPath();
    ctx.ellipse(clawX, clawY, r * 0.42, r * 0.34, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.07);
    ctx.strokeStyle = "#881337";
    ctx.stroke();
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.ellipse(clawX + side * r * 0.16, clawY - r * 0.22, r * 0.24, r * 0.15, side * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  // Body shell
  ctx.fillStyle = "#f43f5e";
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.88, r * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.08);
  ctx.strokeStyle = "#881337";
  ctx.stroke();
  ctx.fillStyle = "#fb7185";
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.14, r * 0.62, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fda4af";
  [[-0.4, 0.18], [0, 0.30], [0.4, 0.18], [-0.2, -0.05], [0.2, -0.05]].forEach((p) => {
    ctx.beginPath();
    ctx.arc(cx + p[0] * r, cy + p[1] * r, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  });
  // Eye stalks looking toward facing direction
  const lookX = DIRS[faceDir].x * r * 0.10;
  const lookY = DIRS[faceDir].y * r * 0.06;
  [-0.30, 0.30].forEach((off) => {
    ctx.strokeStyle = "#9f1239";
    ctx.lineWidth = Math.max(2, r * 0.09);
    ctx.beginPath();
    ctx.moveTo(cx + off * r * 0.7, cy - r * 0.45);
    ctx.lineTo(cx + off * r + lookX, cy - r * 0.92 + lookY);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx + off * r + lookX, cy - r * 0.98 + lookY, r * 0.19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#881337";
    ctx.lineWidth = Math.max(1.5, r * 0.05);
    ctx.stroke();
    ctx.fillStyle = "#082f49";
    ctx.beginPath();
    ctx.arc(cx + off * r + lookX * 1.7, cy - r * 0.96 + lookY * 1.6, r * 0.095, 0, Math.PI * 2);
    ctx.fill();
  });
  // Grumpy mouth and angry brows
  ctx.strokeStyle = "#881337";
  ctx.lineWidth = Math.max(2, r * 0.08);
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.42, r * 0.22, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.48, cy - r * 0.52);
  ctx.lineTo(cx - r * 0.12, cy - r * 0.38);
  ctx.moveTo(cx + r * 0.48, cy - r * 0.52);
  ctx.lineTo(cx + r * 0.12, cy - r * 0.38);
  ctx.stroke();
  if (alert) {
    ctx.fillStyle = "#facc15";
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + r * 0.85, cy - r * 1.25, r * 0.30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#92400e";
    ctx.font = "900 " + Math.round(r * 0.52) + "px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", cx + r * 0.85, cy - r * 1.23);
  }
}

function drawGemStar(cx, cy, r, color, phase) {
  const pulse = 1 + Math.sin(phase * 5 + cx * 0.05) * 0.10;
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.25 * pulse, 0, Math.PI * 2);
  ctx.fill();
  drawStarShape(cx, cy, r * pulse, color, -Math.PI / 2 + Math.sin(phase * 2) * 0.15);
  ctx.lineWidth = Math.max(1.5, r * 0.10);
  ctx.strokeStyle = "rgba(8, 47, 73, 0.55)";
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(cx - r * 0.18, cy - r * 0.22, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoldenConch(cx, cy, r, phase) {
  const bob = Math.sin((phase || 0) * 4) * r * 0.08;
  cy += bob;
  ctx.fillStyle = "rgba(250, 204, 21, 0.40)";
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.45, 0, Math.PI * 2);
  ctx.fill();
  // Spiral shell body
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.95, r * 0.78, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.10);
  ctx.strokeStyle = "#92400e";
  ctx.stroke();
  ctx.fillStyle = "#fbbf24";
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.12, cy - r * 0.10, r * 0.66, r * 0.52, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#b45309";
  ctx.lineWidth = Math.max(1.8, r * 0.09);
  [0.48, 0.32, 0.17].forEach((k) => {
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.12, cy - r * 0.10, r * k, r * k * 0.78, -0.5, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.fillStyle = "#fff7ed";
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.48, cy + r * 0.38, r * 0.34, r * 0.20, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#92400e";
  ctx.stroke();
  drawStarShape(cx + r * 0.75, cy - r * 0.72, r * 0.28, "#fef08a", 0.4);
}

function drawExitGate(cx, cy, tile, open, phase, biome, labelAbove) {
  const w = tile * 0.92;
  const h = tile * 0.98;
  const glow = 0.55 + Math.sin(phase * 4) * 0.20;
  ctx.fillStyle = open ? "rgba(45, 212, 191, " + glow + ")" : "rgba(100, 116, 139, 0.45)";
  ctx.beginPath();
  ctx.arc(cx, cy, tile * 0.72, 0, Math.PI * 2);
  ctx.fill();
  // Sun rays behind the arch
  ctx.strokeStyle = open ? "rgba(250, 204, 21, 0.85)" : "rgba(148, 163, 184, 0.6)";
  ctx.lineWidth = Math.max(3, tile * 0.07);
  ctx.lineCap = "round";
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + phase * 0.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * tile * 0.52, cy + Math.sin(a) * tile * 0.52);
    ctx.lineTo(cx + Math.cos(a) * tile * 0.68, cy + Math.sin(a) * tile * 0.68);
    ctx.stroke();
  }
  // Arch frame
  ctx.fillStyle = open ? "#0d9488" : "#475569";
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy - h * 0.12);
  ctx.arc(cx, cy - h * 0.12, w / 2, Math.PI, 0);
  ctx.lineTo(cx + w / 2, cy + h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = Math.max(2.5, tile * 0.06);
  ctx.strokeStyle = open ? "#134e4a" : "#1e293b";
  ctx.stroke();
  // Doorway light / bars
  ctx.fillStyle = open ? "#99f6e4" : "#334155";
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.34, cy + h / 2);
  ctx.lineTo(cx - w * 0.34, cy - h * 0.10);
  ctx.arc(cx, cy - h * 0.10, w * 0.34, Math.PI, 0);
  ctx.lineTo(cx + w * 0.34, cy + h / 2);
  ctx.closePath();
  ctx.fill();
  if (open) {
    drawStarShape(cx, cy - h * 0.02, tile * 0.20, "#facc15", phase * 1.5);
  } else {
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = Math.max(3, tile * 0.08);
    [-0.20, 0, 0.20].forEach((off) => {
      ctx.beginPath();
      ctx.moveTo(cx + off * tile, cy - h * 0.34);
      ctx.lineTo(cx + off * tile, cy + h / 2);
      ctx.stroke();
    });
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(cx, cy + h * 0.12, tile * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#92400e";
    ctx.beginPath();
    ctx.arc(cx, cy + h * 0.10, tile * 0.055, 0, Math.PI * 2);
    ctx.fill();
  }
  // EXIT label plate
  const labelW = tile * 0.86;
  const labelH = Math.max(16, tile * 0.30);
  const labelCy = labelAbove ? cy - h / 2 - labelH * 0.35 : cy + h / 2 - labelH * 0.05;
  ctx.fillStyle = open ? "#facc15" : "#e2e8f0";
  roundRectPath(cx - labelW / 2, labelCy - labelH / 2, labelW, labelH, labelH / 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#082f49";
  ctx.stroke();
  ctx.fillStyle = "#082f49";
  ctx.font = "900 " + Math.round(labelH * 0.68) + "px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("EXIT", cx, labelCy + 1);
}

function drawStarSwitch(cx, cy, tile, pressed, phase, labelAbove) {
  ctx.fillStyle = pressed ? "#16a34a" : "#f59e0b";
  ctx.beginPath();
  ctx.ellipse(cx, cy + tile * 0.10, tile * 0.40, tile * 0.30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = Math.max(2, tile * 0.05);
  ctx.strokeStyle = "#082f49";
  ctx.stroke();
  ctx.fillStyle = pressed ? "#4ade80" : "#fbbf24";
  ctx.beginPath();
  ctx.ellipse(cx, cy + tile * (pressed ? 0.08 : 0.0), tile * 0.34, tile * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawStarShape(cx, cy - tile * 0.02, tile * 0.20, pressed ? "#ecfccb" : "#fff7ed", phase * 0.8);
  drawLabelPlate(cx, cy + (labelAbove ? -tile * 0.48 : tile * 0.44),
    pressed ? "OPEN" : "SWITCH", tile);
}

function drawTeleportPad(cx, cy, tile, phase, color, labelAbove) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx, cy + tile * 0.08, tile * 0.42, tile * 0.30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = Math.max(2, tile * 0.05);
  ctx.strokeStyle = "#082f49";
  ctx.stroke();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(2, tile * 0.06);
  [0.30, 0.20, 0.11].forEach((k, i) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy + tile * 0.08, tile * k, tile * k * 0.72,
      0, phase * (2 + i) + i, phase * (2 + i) + i + Math.PI * 1.4);
    ctx.stroke();
  });
  drawStarShape(cx, cy - tile * 0.22 + Math.sin(phase * 4) * 3, tile * 0.13, "#ffffff", phase * 2);
  drawLabelPlate(cx, cy + (labelAbove ? -tile * 0.50 : tile * 0.46), "PORTAL", tile);
}

function drawLabelPlate(cx, cy, text, tile, fill, textColor) {
  const fontPx = Math.max(11, Math.round(tile * 0.20));
  ctx.font = "900 " + fontPx + "px Arial";
  const w = ctx.measureText(text).width + 14;
  const h = fontPx + 8;
  ctx.fillStyle = fill || "rgba(8, 47, 73, 0.88)";
  roundRectPath(cx - w / 2, cy - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.stroke();
  ctx.fillStyle = textColor || "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, cx, cy + 1);
}

function roundRectPath(x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}
