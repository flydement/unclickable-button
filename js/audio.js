(function (root) {
  "use strict";

  const NS = (root.Unclickable = root.Unclickable || {});
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function playTone(freq, dur, type, vol, endFreq, delay) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    }
    const v = vol || 0.06;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(v, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  NS.Audio = {
    setMuted(val) { muted = !!val; },
    isMuted() { return muted; },
    tone: playTone,

    dodge() {
      playTone(320, 0.09, "sine", 0.045, 520, 0);
    },
    miss() {
      playTone(210, 0.11, "sawtooth", 0.055, 135, 0);
    },
    pop() {
      playTone(520, 0.07, "sine", 0.055, 760, 0);
    },
    click() {
      playTone(680, 0.04, "triangle", 0.04, 480, 0);
    },
    pump(step) {
      const base = 240 + (step || 1) * 70;
      playTone(base, 0.11, "triangle", 0.06, base + 140, 0);
    },
    tick() {
      playTone(860, 0.035, "square", 0.025, 860, 0);
    },
    sizzle() {
      playTone(1100, 0.05, "sawtooth", 0.02, 720, 0);
    },
    magnet(attract) {
      if (attract) {
        playTone(280, 0.14, "sine", 0.055, 620, 0);
      } else {
        playTone(560, 0.14, "sine", 0.055, 220, 0);
      }
    },
    alarm() {
      playTone(760, 0.1, "sawtooth", 0.055, 760, 0);
      playTone(520, 0.14, "sawtooth", 0.055, 420, 0.11);
    },
    glassCrack() {
      playTone(1250, 0.05, "square", 0.045, 420, 0);
      playTone(880, 0.07, "triangle", 0.04, 240, 0.04);
    },
    combo(n) {
      const base = Math.min(1200, 440 + (n || 1) * 55);
      playTone(base, 0.09, "triangle", 0.06, base * 1.18, 0);
    },
    bossHit(combo) {
      const f = 360 + (combo || 0) * 55;
      playTone(f, 0.09, "square", 0.06, f * 1.25, 0);
      playTone(150, 0.08, "sawtooth", 0.05, 80, 0);
    },
    bossRoar() {
      playTone(220, 0.28, "sawtooth", 0.065, 95, 0);
      playTone(180, 0.25, "square", 0.045, 75, 0.06);
    },
    rooster() {
      playTone(520, 0.12, "triangle", 0.055, 780, 0);
      playTone(780, 0.14, "triangle", 0.055, 1040, 0.12);
      playTone(960, 0.22, "triangle", 0.06, 660, 0.26);
    },
    win() {
      playTone(523.25, 0.11, "triangle", 0.065, 523.25, 0);
      playTone(659.25, 0.11, "triangle", 0.065, 659.25, 0.08);
      playTone(783.99, 0.18, "triangle", 0.07, 783.99, 0.16);
    },
    grandWin() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
      notes.forEach((n, i) => {
        playTone(n, i === notes.length - 1 ? 0.35 : 0.12, "triangle", 0.07, n, i * 0.1);
      });
    },
    achieve() {
      playTone(660, 0.09, "sine", 0.055, 660, 0);
      playTone(990, 0.18, "sine", 0.06, 990, 0.08);
    }
  };
})(window);
