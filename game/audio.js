"use strict";
window.GameAudio = (function () {
  var ctx = null;
  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, delay) {
    var ac = ensure();
    if (!ac) return;
    var t = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(ac.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  return {
    unlock: function () { ensure(); },
    step: function () { tone(220 + Math.random() * 60, 0.07, "triangle", 0.05); },
    bump: function () { tone(110, 0.12, "square", 0.07); },
    key: function () { tone(880, 0.14, "sine", 0.16); tone(1318, 0.22, "sine", 0.16, 0.1); },
    item: function () { tone(659, 0.12, "sine", 0.14); tone(988, 0.18, "sine", 0.14, 0.08); },
    hurt: function () { tone(196, 0.25, "sawtooth", 0.12); tone(147, 0.3, "sawtooth", 0.1, 0.08); },
    breakWall: function () { tone(90, 0.3, "square", 0.16); tone(64, 0.4, "triangle", 0.18, 0.05); },
    win: function () {
      var notes = [523, 659, 784, 1046, 1318];
      for (var i = 0; i < notes.length; i++) tone(notes[i], 0.32, "sine", 0.16, i * 0.13);
    },
    level: function () { tone(587, 0.16, "sine", 0.14); tone(880, 0.24, "sine", 0.14, 0.1); }
  };
})();
