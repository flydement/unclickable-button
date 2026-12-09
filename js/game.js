(function () {
  "use strict";

  const stage = document.getElementById("stage");
  const narrator = document.getElementById("narrator");
  const levelBadge = document.getElementById("levelBadge");
  const timeEl = document.getElementById("timeEl");
  const missEl = document.getElementById("missEl");
  const levelSelect = document.getElementById("levelSelect");
  const btnReset = document.getElementById("btnReset");
  const btnMute = document.getElementById("btnMute");

  const STORE_KEY = "unclickable_btn_save_v1";
  let save = { cleared: {}, bestSec: null, muted: false };
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        save = { cleared: parsed.cleared || {}, bestSec: parsed.bestSec || null, muted: !!parsed.muted };
      }
    }
  } catch (e) {}

  function persistSave() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(save)); } catch (e) {}
  }

  let audioCtx = null;
  let muted = save.muted;
  btnMute.textContent = muted ? "🔇" : "🔊";

  function tone(freq, dur, type) {
    if (muted) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = type || "triangle";
      o.frequency.setValueAtTime(freq, audioCtx.currentTime);
      g.gain.setValueAtTime(0.06, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start();
      o.stop(audioCtx.currentTime + dur);
    } catch (e) {}
  }

  let levelIdx = 0;
  let misses = 0;
  let startTime = performance.now();
  let finishedAll = false;
  let cleanups = [];
  let nextLevelTimer = null;

  function addCleanup(fn) { cleanups.push(fn); }
  function runCleanups() {
    if (nextLevelTimer) { clearTimeout(nextLevelTimer); nextLevelTimer = null; }
    cleanups.forEach((fn) => { try { fn(); } catch (e) {} });
    cleanups = [];
  }

  function sw() { return Math.max(300, stage.clientWidth || 800); }
  function sh() { return Math.max(360, stage.clientHeight || 500); }

  function addMiss(msg) {
    misses++;
    missEl.textContent = misses;
    if (msg) narrator.textContent = msg;
    tone(190, 0.1, "sawtooth");
  }

  function winLevel(msg) {
    tone(587, 0.1, "triangle");
    setTimeout(() => tone(880, 0.18, "triangle"), 100);
    narrator.textContent = msg || "居然真的被你点到了！准备下一关…";
    save.cleared[levelIdx] = true;
    persistSave();
    populateSelect();
    runCleanups();
    if (levelIdx < LEVELS.length - 1) {
      nextLevelTimer = setTimeout(() => {
        nextLevelTimer = null;
        loadLevel(levelIdx + 1);
      }, 650);
    } else {
      finishedAll = true;
      const totalSec = Number(((performance.now() - startTime) / 1000).toFixed(1));
      const isBest = !save.bestSec || totalSec < save.bestSec;
      if (isBest) { save.bestSec = totalSec; persistSave(); }
      const bestText = isBest ? "🏆 刷新最快通关纪录！" : `（历史最快 ${save.bestSec.toFixed(1)} 秒）`;
      stage.innerHTML = `<div class="victory-card">
        <h2>🎉 10 关全部通关！</h2>
        <p>你一共用时 <strong>${totalSec.toFixed(1)} 秒</strong>，被按钮戏耍了 <strong>${misses} 次</strong>，${bestText}</p>
        <button class="target-btn green" style="position:static" id="replayAll">再来一轮</button>
      </div>`;
      document.getElementById("replayAll").addEventListener("click", () => {
        misses = 0;
        missEl.textContent = "0";
        startTime = performance.now();
        finishedAll = false;
        loadLevel(0);
      });
    }
  }

  const LEVELS = [
    {
      name: "第 1 关 · 害羞的按钮",
      setup() {
        narrator.textContent = "第 1 关：这个按钮有点怕生，指针一靠近就想溜（试着把它逼到角落）。";
        const btn = document.createElement("button");
        btn.className = "target-btn";
        btn.textContent = "确认";
        let x = Math.round(sw() * 0.42), y = Math.round(sh() * 0.44);
        btn.style.left = x + "px";
        btn.style.top = y + "px";
        stage.appendChild(btn);

        const onMove = (e) => {
          const r = stage.getBoundingClientRect();
          const mx = e.clientX - r.left;
          const my = e.clientY - r.top;
          const bx = x + btn.offsetWidth / 2;
          const by = y + btn.offsetHeight / 2;
          const dx = bx - mx, dy = by - my;
          const d = Math.hypot(dx, dy);
          if (d < 105 && d > 1) {
            x = Math.max(12, Math.min(sw() - btn.offsetWidth - 12, x + (dx / d) * 38));
            y = Math.max(12, Math.min(sh() - btn.offsetHeight - 12, y + (dy / d) * 38));
            btn.style.left = x + "px";
            btn.style.top = y + "px";
          }
        };
        stage.addEventListener("pointermove", onMove);
        addCleanup(() => stage.removeEventListener("pointermove", onMove));
        btn.addEventListener("click", () => winLevel("逼到墙角一击命中！"));
      }
    },
    {
      name: "第 2 关 · 广告大军",
      setup() {
        narrator.textContent = "第 2 关：糟糕，弹窗广告把按钮埋在底下了！关掉它们吧。";
        const cx = Math.round(sw() * 0.5);
        const cy = Math.round(sh() * 0.45);
        const real = document.createElement("button");
        real.className = "target-btn green";
        real.textContent = "确认";
        real.style.left = Math.max(16, cx - 44) + "px";
        real.style.top = cy + "px";
        real.addEventListener("click", () => winLevel("清完广告终于点到了！"));
        stage.appendChild(real);

        const ads = [
          "恭喜你成为第 9999 位点击空气的用户！",
          "震惊！99% 的人都点不到下面那个按钮",
          "系统提示：这个 × 真的是关闭键",
          "限时福利：再多看一眼广告（并不）",
          "友情提醒：按钮就在这堆弹窗下面"
        ];
        ads.forEach((txt, i) => {
          const ad = document.createElement("div");
          ad.className = "popup-ad";
          const left = Math.max(8, Math.min(sw() - 228, cx - 110 + (i - 2) * 26));
          const top = Math.max(12, Math.min(sh() - 120, cy - 55 + (i % 3) * 24));
          ad.style.left = left + "px";
          ad.style.top = top + "px";
          ad.innerHTML = `<div class="popup-head"><span>推广弹窗 #${i + 1}</span><button class="popup-x" aria-label="关闭弹窗">×</button></div><div class="popup-body">${txt}</div>`;
          ad.querySelector(".popup-x").addEventListener("click", (e) => {
            e.stopPropagation();
            ad.remove();
            tone(480, 0.06, "sine");
          });
          stage.appendChild(ad);
        });
      }
    },
    {
      name: "第 3 关 · 真假美猴王",
      setup() {
        narrator.textContent = "第 3 关：满屏都是高仿按钮，只有 1 个字写对了「确认」！";
        const fakes = ["确队", "确让", "确以", "确人", "砖认", "确议", "确训", "确讥", "确记"];
        const cols = sw() < 560 ? 4 : 5;
        const total = cols * 4;
        const realIdx = Math.floor(Math.random() * total);
        const cellW = (sw() - 32) / cols;
        const cellH = (sh() - 40) / 4;
        for (let i = 0; i < total; i++) {
          const btn = document.createElement("button");
          btn.className = "target-btn" + (i % 2 === 0 ? " blue" : "");
          const col = i % cols;
          const row = Math.floor(i / cols);
          btn.style.left = Math.round(20 + col * cellW) + "px";
          btn.style.top = Math.round(28 + row * cellH) + "px";
          if (i === realIdx) {
            btn.textContent = "确认";
            btn.addEventListener("click", () => winLevel("火眼金睛！一眼识破真身！"));
          } else {
            btn.textContent = fakes[i % fakes.length];
            btn.addEventListener("click", () => {
              addMiss(`那是「${btn.textContent}」，不是「确认」哦！`);
              btn.style.opacity = "0.25";
            });
          }
          stage.appendChild(btn);
        }
      }
    },
    {
      name: "第 4 关 · 重力弹弹球",
      setup() {
        narrator.textContent = "第 4 关：按钮突然有了物理重力，还会被指针弹开！";
        const btn = document.createElement("button");
        btn.className = "target-btn";
        btn.textContent = "确认";
        stage.appendChild(btn);
        let x = Math.round(sw() * 0.42), y = 80, vx = 140, vy = 0;
        let alive = true;
        const onMove = (e) => {
          const r = stage.getBoundingClientRect();
          const mx = e.clientX - r.left, my = e.clientY - r.top;
          const dx = x + 45 - mx, dy = y + 22 - my;
          if (Math.hypot(dx, dy) < 75) {
            vx += dx * 2.5;
            vy -= 180;
          }
        };
        stage.addEventListener("pointermove", onMove);
        addCleanup(() => { alive = false; stage.removeEventListener("pointermove", onMove); });

        let last = performance.now();
        function step(ts) {
          if (!alive) return;
          const dt = Math.min(0.04, (ts - last) / 1000);
          last = ts;
          vy += 650 * dt;
          x += vx * dt;
          y += vy * dt;
          vx *= 0.99;
          const maxX = sw() - btn.offsetWidth - 8;
          const maxY = sh() - btn.offsetHeight - 8;
          if (x < 8) { x = 8; vx = Math.abs(vx) * 0.75; }
          if (x > maxX) { x = maxX; vx = -Math.abs(vx) * 0.75; }
          if (y > maxY) { y = maxY; vy = -Math.abs(vy) * 0.65; }
          if (y < 8) { y = 8; vy = Math.abs(vy) * 0.6; }
          btn.style.left = x + "px";
          btn.style.top = y + "px";
          requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
        btn.addEventListener("click", () => winLevel("空中接球成功！"));
      }
    },
    {
      name: "第 5 关 · 关灯捉迷藏",
      setup() {
        narrator.textContent = "第 5 关：谁把灯关了？移动指针/手指当手电筒找「确认」按钮！";
        const btn = document.createElement("button");
        btn.className = "target-btn green";
        btn.textContent = "确认";
        btn.style.left = Math.round(40 + Math.random() * Math.max(80, sw() - 160)) + "px";
        btn.style.top = Math.round(40 + Math.random() * Math.max(80, sh() - 140)) + "px";
        stage.appendChild(btn);

        const mask = document.createElement("div");
        mask.className = "dark-mask";
        mask.style.background = "radial-gradient(circle 95px at 50% 50%, transparent 0%, rgba(10,12,18,0.97) 100%)";
        stage.appendChild(mask);

        const onMove = (e) => {
          const r = stage.getBoundingClientRect();
          const mx = e.clientX - r.left, my = e.clientY - r.top;
          mask.style.background = `radial-gradient(circle 95px at ${mx}px ${my}px, transparent 0%, rgba(10,12,18,0.97) 100%)`;
        };
        stage.addEventListener("pointermove", onMove);
        stage.addEventListener("pointerdown", onMove);
        addCleanup(() => {
          stage.removeEventListener("pointermove", onMove);
          stage.removeEventListener("pointerdown", onMove);
        });
        btn.addEventListener("click", () => winLevel("摸黑也能一把抓住！"));
      }
    },
    {
      name: "第 6 关 · 必须读完协议",
      setup() {
        narrator.textContent = "第 6 关：请认真阅读完以下用户协议再点击最底部的确认（滚动条有点调皮）。";
        const box = document.createElement("div");
        box.className = "tos-box";
        let html = "<h3>《史上最正经用户协议 v9.9》</h3>";
        for (let i = 1; i <= 28; i++) {
          html += `<p>第 ${i} 条：本按钮保留随时逃跑、装死、变色以及吐槽玩家的最终解释权。继续往下滑，别放弃！</p>`;
        }
        html += `<p style="margin-top:16px;"><button class="target-btn green" style="position:static" id="tosConfirm">确认</button></p>`;
        box.innerHTML = html;
        stage.appendChild(box);

        const timer = setInterval(() => {
          if (box.scrollTop > 0 && box.scrollTop < box.scrollHeight - box.clientHeight - 60) {
            box.scrollTop -= 14;
          }
        }, 180);
        addCleanup(() => clearInterval(timer));
        box.querySelector("#tosConfirm").addEventListener("click", () => winLevel("手速跑赢了回弹滚动条！"));
      }
    },
    {
      name: "第 7 关 · 反话正说",
      setup() {
        narrator.textContent = "第 7 关：下面有两个按钮，记住——这关所有的提示都在说反话！";
        const b1 = document.createElement("button");
        b1.className = "target-btn";
        b1.textContent = "点我立刻过关！";
        b1.style.left = Math.round(sw() * 0.16) + "px";
        b1.style.top = Math.round(sh() * 0.44) + "px";

        const b2 = document.createElement("button");
        b2.className = "target-btn blue";
        b2.textContent = "千万别点我（确认）";
        b2.style.left = Math.round(sw() * 0.54) + "px";
        b2.style.top = Math.round(sh() * 0.44) + "px";

        b1.addEventListener("click", () => addMiss("都说了在说反话啦，这是陷阱！"));
        b2.addEventListener("click", () => winLevel("逆向思维满分！"));
        stage.appendChild(b1);
        stage.appendChild(b2);
      }
    },
    {
      name: "第 8 关 · 藏在牌子后面",
      setup() {
        narrator.textContent = "第 8 关：咦，按钮去哪了？试试拖动画面里那些可疑的东西！";
        const cx = Math.round(sw() * 0.5);
        const cy = Math.round(sh() * 0.44);
        const real = document.createElement("button");
        real.className = "target-btn green";
        real.textContent = "确认";
        real.style.left = Math.max(16, cx - 44) + "px";
        real.style.top = cy + "px";
        real.addEventListener("click", () => winLevel("掀开伪装，抓个现行！"));
        stage.appendChild(real);

        const cover = document.createElement("div");
        cover.className = "drag-cover";
        cover.style.touchAction = "none";
        cover.textContent = "🚧 此处并无按钮（真的）";
        cover.style.left = Math.max(12, cx - 125) + "px";
        cover.style.top = Math.max(12, cy - 12) + "px";
        stage.appendChild(cover);

        let dragging = false, ox = 0, oy = 0;
        cover.addEventListener("pointerdown", (e) => {
          dragging = true;
          ox = e.clientX - cover.offsetLeft;
          oy = e.clientY - cover.offsetTop;
        });
        const onMove = (e) => {
          if (!dragging) return;
          cover.style.left = e.clientX - ox + "px";
          cover.style.top = e.clientY - oy + "px";
        };
        const onUp = () => { dragging = false; };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);
        addCleanup(() => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onUp);
        });
      }
    },
    {
      name: "第 9 关 · 红绿灯拆弹",
      setup() {
        narrator.textContent = "第 9 关：只有在按钮闪烁成「绿色·确认」的瞬间才能点，红灯点会重置！";
        const btn = document.createElement("button");
        btn.className = "target-btn";
        btn.textContent = "别点（红灯）";
        btn.style.left = Math.max(16, Math.round(sw() * 0.5) - 72) + "px";
        btn.style.top = Math.round(sh() * 0.44) + "px";
        stage.appendChild(btn);

        let isGreen = false;
        const timer = setInterval(() => {
          isGreen = Math.random() < 0.35;
          if (isGreen) {
            btn.className = "target-btn green";
            btn.textContent = "确认！（快点）";
          } else {
            btn.className = "target-btn";
            btn.textContent = "红灯别点！";
          }
        }, 620);
        addCleanup(() => clearInterval(timer));

        btn.addEventListener("click", () => {
          if (isGreen) {
            winLevel("卡点精准，成功拆弹！");
          } else {
            addMiss("红灯闯关失败！等它变绿再点！");
          }
        });
      }
    },
    {
      name: "第 10 关 · 终极 Boss 战",
      setup() {
        narrator.textContent = "第 10 关：按钮急了！它长出了 5 点血条，连续点中它 5 次让它认输！";
        let hp = 5;
        const hpWrap = document.createElement("div");
        hpWrap.className = "hp-bar";
        const hpFill = document.createElement("div");
        hpFill.className = "hp-fill";
        hpFill.style.width = "100%";
        hpWrap.appendChild(hpFill);
        stage.appendChild(hpWrap);

        const taunts = ["别点我！", "哎哟疼！", "你手速怎么这么快！", "再点我就报警了！", "好吧我认输…"];
        const btn = document.createElement("button");
        btn.className = "target-btn";
        btn.textContent = "确认 (HP: 5)";
        btn.style.left = Math.max(16, Math.round(sw() * 0.5) - 68) + "px";
        btn.style.top = Math.round(sh() * 0.44) + "px";
        stage.appendChild(btn);

        btn.addEventListener("click", () => {
          hp--;
          hpFill.style.width = (hp / 5) * 100 + "%";
          tone(420 + (5 - hp) * 90, 0.1, "square");
          if (hp <= 0) {
            winLevel("终极按钮举白旗投降！");
          } else {
            narrator.textContent = `按钮吐槽：「${taunts[5 - hp - 1]}」`;
            btn.textContent = `确认 (HP: ${hp})`;
            btn.style.left = Math.round(24 + Math.random() * Math.max(60, sw() - 180)) + "px";
            btn.style.top = Math.round(64 + Math.random() * Math.max(60, sh() - 140)) + "px";
          }
        });
      }
    }
  ];

  function populateSelect() {
    levelSelect.innerHTML = "";
    LEVELS.forEach((lv, i) => {
      const opt = document.createElement("option");
      opt.value = i;
      opt.textContent = (save.cleared[i] ? "✓ " : "") + lv.name;
      levelSelect.appendChild(opt);
    });
    levelSelect.value = levelIdx;
  }

  function loadLevel(idx) {
    runCleanups();
    levelIdx = idx;
    levelSelect.value = idx;
    levelBadge.textContent = `第 ${idx + 1} / ${LEVELS.length} 关`;
    stage.innerHTML = "";
    LEVELS[idx].setup();
  }

  stage.addEventListener("click", (e) => {
    if (e.target === stage && !finishedAll) {
      addMiss("点到空气啦，按钮在嘲笑你～");
    }
  });

  setInterval(() => {
    if (!finishedAll) {
      timeEl.textContent = ((performance.now() - startTime) / 1000).toFixed(1) + "s";
    }
  }, 100);

  levelSelect.addEventListener("change", () => loadLevel(Number(levelSelect.value)));
  btnReset.addEventListener("click", () => loadLevel(levelIdx));
  btnMute.addEventListener("click", () => {
    muted = !muted;
    save.muted = muted;
    btnMute.textContent = muted ? "🔇" : "🔊";
    persistSave();
  });

  populateSelect();
  loadLevel(0);
})();
