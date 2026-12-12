"use strict";
window.Hud = (function () {
  function fmtTime(sec) {
    sec = Math.max(0, Math.ceil(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }
  function chip(label, value, warn) {
    return '<div class="hud-chip' + (warn ? " warn" : "") + '"><small>' + label + "</small>" + value + "</div>";
  }
  function render(state) {
    var el = document.getElementById("hud");
    var hearts = "";
    for (var i = 0; i < 3; i++) hearts += i < state.lives ? "♥" : "♡";
    el.innerHTML =
      chip("LEVEL", state.level + " / 5") +
      chip("TIME", fmtTime(state.timeLeft), state.timeLeft < 20) +
      chip("SCORE", state.score) +
      chip("STEPS", state.steps) +
      chip("LIVES", hearts, state.lives <= 1);
    var quest = document.getElementById("quest-text");
    quest.textContent = state.hasKey
      ? "Key in hand! Reach the glowing gate before time runs out."
      : "Find the Golden Key, then reach the glowing gate.";
    var inv = document.getElementById("inventory");
    inv.innerHTML =
      '<span class="inv' + (state.hasKey ? "" : " off") + '">🔑 Golden Key</span>' +
      '<span class="inv' + (state.compass ? "" : " off") + '">🧭 Compass</span>' +
      '<span class="inv' + (state.breaker ? "" : " off") + '">⛏ Breaker x' + state.breaker + "</span>";
  }
  function showTitle(onPlay) {
    var ov = document.getElementById("overlay");
    ov.className = "show";
    ov.innerHTML =
      '<div class="poster">' +
      '<div class="kicker">A FIVE-LEVEL MAZE ADVENTURE</div>' +
      "<h1>LUMEN<br>LABYRINTH</h1>" +
      '<div class="sub">Find the Golden Key. Dodge the guards. Escape through the gate of light.</div>' +
      '<div class="how"><b>WASD / Arrow keys</b> or <b>click a tile</b> to move &nbsp;·&nbsp; <b>Space</b> breaks one wall<br>' +
      "Wrong turns and guard touches cost time and score. Every level grows larger.</div>" +
      '<button class="play-btn" id="play-btn">▶ PLAY</button>' +
      "</div>";
    document.getElementById("play-btn").addEventListener("click", function () {
      hideOverlay(); onPlay();
    });
  }
  function gradeFor(score) {
    if (score >= 4200) return "S — LABYRINTH LEGEND";
    if (score >= 3200) return "A — MASTER EXPLORER";
    if (score >= 2200) return "B — SWIFT NAVIGATOR";
    if (score >= 1200) return "C — BRAVE WANDERER";
    return "D — LUCKY ESCAPEE";
  }
  function showWin(state, onAgain) {
    var ov = document.getElementById("overlay");
    ov.className = "show";
    ov.innerHTML =
      '<div class="poster">' +
      '<div class="kicker">YOU ESCAPED THE LABYRINTH</div>' +
      '<div class="win-score">' + state.score + "</div>" +
      '<div class="grade">' + gradeFor(state.score) + "</div>" +
      '<div class="stats">' +
      "<div><small>LEVELS</small>5 / 5</div>" +
      "<div><small>TOTAL STEPS</small>" + state.totalSteps + "</div>" +
      "<div><small>TIME LEFT</small>" + fmtTime(state.timeLeft) + "</div>" +
      "<div><small>LIVES</small>" + state.lives + " ♥</div>" +
      "</div>" +
      '<button class="play-btn" id="again-btn">↻ PLAY AGAIN</button>' +
      "</div>";
    document.getElementById("again-btn").addEventListener("click", function () {
      hideOverlay(); onAgain();
    });
  }
  function hideOverlay() {
    var ov = document.getElementById("overlay");
    ov.className = "";
    ov.innerHTML = "";
  }
  return { render: render, showTitle: showTitle, showWin: showWin, hideOverlay: hideOverlay, fmtTime: fmtTime };
})();
