(function (root) {
  "use strict";

  const NS = (root.Unclickable = root.Unclickable || {});

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function centerOf(el, stage) {
    const sr = stage.getBoundingClientRect();
    const br = el.getBoundingClientRect();
    return {
      x: br.left - sr.left + br.width / 2,
      y: br.top - sr.top + br.height / 2
    };
  }

  NS.Endless = {
    start(api) {
      const DURATION = 45;
      let timeLeft = DURATION;
      let score = 0;
      let streak = 0;
      let bestStreak = 0;
      let clearedRounds = 0;
      let active = true;
      let roundCleanups = [];

      function clearRound() {
        roundCleanups.forEach((fn) => { try { fn(); } catch (e) {} });
        roundCleanups = [];
      }
      function addRC(fn) { roundCleanups.push(fn); }

      api.narrate("无尽乱斗模式：45 秒极限挑战！每过一小关 +2.5 秒并叠加连击倍率！", "🔥");

      const hud = document.createElement("div");
      hud.className = "endless-hud";
      hud.innerHTML = `
        <div class="endless-row">
          <span class="endless-pill" id="edScore">得分 <strong>0</strong></span>
          <span class="endless-pill streak" id="edStreak">连击 <strong>x1</strong></span>
          <span class="endless-pill timer" id="edTime">剩余 <strong>${DURATION.toFixed(1)}s</strong></span>
          <button class="mini" id="edExit">退出无尽</button>
        </div>
        <div class="endless-bar"><div class="endless-bar-fill" id="edFill" style="width:100%"></div></div>
      `;
      hud.addEventListener("click", (e) => e.stopPropagation());
      api.content.appendChild(hud);

      const arena = document.createElement("div");
      arena.className = "endless-arena";
      api.content.appendChild(arena);

      const scoreEl = hud.querySelector("#edScore strong");
      const streakEl = hud.querySelector("#edStreak strong");
      const timeEl = hud.querySelector("#edTime strong");
      const fillEl = hud.querySelector("#edFill");

      hud.querySelector("#edExit").addEventListener("click", () => {
        active = false;
        clearRound();
        api.exitEndless();
      });

      function onHitSuccess(x, y, label) {
        if (!active) return;
        clearedRounds++;
        streak++;
        if (streak > bestStreak) bestStreak = streak;
        const mult = Math.min(5, 1 + Math.floor(streak / 3));
        const pts = 100 * mult;
        score += pts;
        timeLeft = Math.min(DURATION + 15, timeLeft + 2.5);
        scoreEl.textContent = String(score);
        streakEl.textContent = `x${mult} (${streak}连)`;
        api.audio.combo(streak);
        api.fx.confetti(x, y, 16);
        api.fx.floatText(x, y - 16, `+${pts} (+2.5s)`, "good");
        if (label) api.narrate(label, "⚡");
        if (clearedRounds >= 10) api.unlock("endless_10");
        nextRound();
      }

      function onMissPenalty(x, y, msg) {
        if (!active) return;
        streak = 0;
        timeLeft = Math.max(0, timeLeft - 1.5);
        streakEl.textContent = "x1";
        api.audio.miss();
        api.fx.shake();
        api.fx.floatText(x, y - 10, msg || "-1.5s!", "miss");
      }

      const MINI_MODES = [
        // 1. 瞬移闪避
        function miniDodge() {
          const btn = document.createElement("button");
          btn.className = "target-btn";
          btn.textContent = "确认";
          api.fx.attachEyes(btn);
          let x = Math.round(api.sw() * (0.25 + Math.random() * 0.5));
          let y = Math.round(84 + Math.random() * (api.sh() - 160));
          btn.style.left = x + "px";
          btn.style.top = y + "px";
          arena.appendChild(btn);

          const onMove = (e) => {
            const r = api.stage.getBoundingClientRect();
            const mx = e.clientX - r.left;
            const my = e.clientY - r.top;
            const dx = x + btn.offsetWidth / 2 - mx;
            const dy = y + btn.offsetHeight / 2 - my;
            const d = Math.hypot(dx, dy);
            if (d < 92 && d > 1) {
              x = clamp(x + (dx / d) * 32, 12, api.sw() - btn.offsetWidth - 12);
              y = clamp(y + (dy / d) * 32, 76, api.sh() - btn.offsetHeight - 12);
              btn.style.left = x + "px";
              btn.style.top = y + "px";
            }
          };
          api.stage.addEventListener("pointermove", onMove);
          addRC(() => api.stage.removeEventListener("pointermove", onMove));
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const c = centerOf(btn, api.stage);
            onHitSuccess(c.x, c.y, "漂亮！逮住一只闪避按钮！");
          });
        },

        // 2. 极速找茬
        function miniClones() {
          const fakes = ["确队", "确人", "砖认", "确以", "确记", "确议"];
          const count = 6;
          const realIdx = Math.floor(Math.random() * count);
          const cols = 3;
          const cellW = (api.sw() - 40) / cols;
          const cellH = (api.sh() - 110) / 2;
          for (let i = 0; i < count; i++) {
            const btn = document.createElement("button");
            btn.className = "target-btn" + (i % 2 ? " blue" : " purple");
            btn.style.left = Math.round(28 + (i % cols) * cellW) + "px";
            btn.style.top = Math.round(92 + Math.floor(i / cols) * cellH) + "px";
            if (i === realIdx) {
              btn.textContent = "确认";
              btn.addEventListener("click", (e) => {
                e.stopPropagation();
                const c = centerOf(btn, api.stage);
                onHitSuccess(c.x, c.y, "火眼金睛连击！");
              });
            } else {
              btn.textContent = fakes[i % fakes.length];
              btn.addEventListener("click", (e) => {
                e.stopPropagation();
                const c = centerOf(btn, api.stage);
                btn.style.opacity = "0.25";
                onMissPenalty(c.x, c.y, "假货 -1.5s");
              });
            }
            arena.appendChild(btn);
          }
        },

        // 3. 弹跳目标
        function miniBounce() {
          const btn = document.createElement("button");
          btn.className = "target-btn green";
          btn.textContent = "确认";
          arena.appendChild(btn);
          let x = Math.round(api.sw() * 0.4);
          let y = 95;
          let vx = (Math.random() < 0.5 ? -1 : 1) * (170 + Math.min(180, clearedRounds * 12));
          let vy = 110;
          let running = true;
          let last = performance.now();
          function step(ts) {
            if (!running) return;
            const dt = Math.min(0.04, (ts - last) / 1000);
            last = ts;
            x += vx * dt;
            y += vy * dt;
            const maxX = api.sw() - btn.offsetWidth - 10;
            const maxY = api.sh() - btn.offsetHeight - 10;
            if (x < 10) { x = 10; vx = Math.abs(vx); }
            if (x > maxX) { x = maxX; vx = -Math.abs(vx); }
            if (y < 76) { y = 76; vy = Math.abs(vy); }
            if (y > maxY) { y = maxY; vy = -Math.abs(vy); }
            btn.style.left = x + "px";
            btn.style.top = y + "px";
            requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
          addRC(() => { running = false; });
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const c = centerOf(btn, api.stage);
            onHitSuccess(c.x, c.y, "精准狙击移动靶！");
          });
        },

        // 4. 弹窗遮挡
        function miniPopup() {
          const cx = Math.round(api.sw() * (0.3 + Math.random() * 0.4));
          const cy = Math.round(130 + Math.random() * Math.max(60, api.sh() - 220));
          const real = document.createElement("button");
          real.className = "target-btn green";
          real.textContent = "确认";
          real.style.left = cx + "px";
          real.style.top = cy + "px";
          real.addEventListener("click", (e) => {
            e.stopPropagation();
            const c = centerOf(real, api.stage);
            onHitSuccess(c.x, c.y, "广告清道夫！");
          });
          arena.appendChild(real);

          for (let i = 0; i < 2; i++) {
            const ad = document.createElement("div");
            ad.className = "popup-ad";
            ad.style.left = clamp(cx - 55 + i * 24, 10, api.sw() - 235) + "px";
            ad.style.top = clamp(cy - 30 + i * 16, 76, api.sh() - 115) + "px";
            ad.innerHTML = `<div class="popup-head"><span>突发广告</span><button class="popup-x">×</button></div><div class="popup-body">关掉我才能点确认！</div>`;
            ad.querySelector(".popup-x").addEventListener("click", (e) => {
              e.stopPropagation();
              api.audio.pop();
              ad.remove();
            });
            ad.addEventListener("click", (e) => e.stopPropagation());
            arena.appendChild(ad);
          }
        },

        // 5. 极速红绿灯
        function miniLight() {
          const btn = document.createElement("button");
          btn.className = "target-btn";
          btn.textContent = "红灯别点！";
          btn.style.left = Math.round(api.sw() * 0.5 - 70) + "px";
          btn.style.top = Math.round(api.sh() * 0.52) + "px";
          arena.appendChild(btn);

          let green = false;
          const iv = setInterval(() => {
            green = !green;
            if (green) {
              btn.className = "target-btn green";
              btn.textContent = "绿灯确认！";
              api.audio.tick();
            } else {
              btn.className = "target-btn";
              btn.textContent = "红灯别点！";
            }
          }, Math.max(360, 620 - clearedRounds * 14));
          addRC(() => clearInterval(iv));
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const c = centerOf(btn, api.stage);
            if (green) {
              onHitSuccess(c.x, c.y, "完美卡点！");
            } else {
              onMissPenalty(c.x, c.y, "闯红灯 -1.5s");
            }
          });
        }
      ];

      let lastModeIdx = -1;
      function nextRound() {
        clearRound();
        arena.innerHTML = "";
        let idx = Math.floor(Math.random() * MINI_MODES.length);
        if (idx === lastModeIdx) idx = (idx + 1) % MINI_MODES.length;
        lastModeIdx = idx;
        MINI_MODES[idx]();
      }

      function showEndlessOver() {
        active = false;
        clearRound();
        const isRecord = api.saveEndlessBest(score);
        api.audio.grandWin();
        arena.innerHTML = `
          <div class="victory-card">
            <div class="victory-rank">🔥</div>
            <h2>无尽乱斗结束！</h2>
            <div class="victory-title-badge">${isRecord ? "🏆 刷新无尽最高分！" : `历史最高：${api.getEndlessBest()} 分`}</div>
            <div class="victory-stats">
              <div class="v-stat"><small>本局得分</small><strong>${score}</strong></div>
              <div class="v-stat"><small>击破小关</small><strong>${clearedRounds} 关</strong></div>
              <div class="v-stat"><small>最高连击</small><strong>${bestStreak} 连</strong></div>
            </div>
            <div class="victory-actions">
              <button class="target-btn green static-btn" id="edRetry">🔥 再来一局</button>
              <button class="target-btn blue static-btn" id="edBack">🗺 返回闯关</button>
            </div>
          </div>
        `;
        arena.querySelector("#edRetry").addEventListener("click", () => api.restartEndless());
        arena.querySelector("#edBack").addEventListener("click", () => api.exitEndless());
      }

      const onAirClick = (e) => {
        if (!active) return;
        if (e.target === arena || e.target === api.stage || e.target === api.content) {
          const r = api.stage.getBoundingClientRect();
          onMissPenalty(e.clientX - r.left, e.clientY - r.top, "点空 -1.5s");
        }
      };
      api.stage.addEventListener("click", onAirClick);

      let lastTick = performance.now();
      const timerIv = setInterval(() => {
        if (!active) return;
        const now = performance.now();
        const dt = (now - lastTick) / 1000;
        lastTick = now;
        timeLeft = Math.max(0, timeLeft - dt);
        timeEl.textContent = timeLeft.toFixed(1) + "s";
        fillEl.style.width = clamp((timeLeft / DURATION) * 100, 0, 100).toFixed(1) + "%";
        if (timeLeft <= 8) fillEl.classList.add("danger");
        else fillEl.classList.remove("danger");
        if (timeLeft <= 0) {
          clearInterval(timerIv);
          showEndlessOver();
        }
      }, 60);

      api.addCleanup(() => {
        active = false;
        clearRound();
        clearInterval(timerIv);
        api.stage.removeEventListener("click", onAirClick);
      });

      nextRound();
    }
  };
})(window);
