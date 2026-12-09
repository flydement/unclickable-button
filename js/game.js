(function (root) {
  "use strict";

  const NS = (root.Unclickable = root.Unclickable || {});
  const LEVELS = NS.LEVELS || [];
  const AudioFX = NS.Audio;
  const FX = NS.FX;

  // DOM refs
  const stage = document.getElementById("stage");
  const stageContent = document.getElementById("stageContent");
  const narrator = document.getElementById("narrator");
  const narratorFace = document.getElementById("narratorFace");
  const levelBadge = document.getElementById("levelBadge");
  const levelTitleFooter = document.getElementById("levelTitleFooter");
  const clearedSummary = document.getElementById("clearedSummary");
  const timeEl = document.getElementById("timeEl");
  const missEl = document.getElementById("missEl");
  const missChip = missEl.closest(".stat-chip");
  const progressStrip = document.getElementById("progressStrip");
  const achieveCount = document.getElementById("achieveCount");

  const btnMap = document.getElementById("btnMap");
  const btnHint = document.getElementById("btnHint");
  const btnAchieve = document.getElementById("btnAchieve");
  const btnReset = document.getElementById("btnReset");
  const btnMute = document.getElementById("btnMute");
  const btnNewRun = document.getElementById("btnNewRun");
  const btnNextQuick = document.getElementById("btnNextQuick");

  const hintBanner = document.getElementById("hintBanner");
  const hintTag = document.getElementById("hintTag");
  const hintContent = document.getElementById("hintContent");
  const btnMoreHint = document.getElementById("btnMoreHint");
  const btnCloseHint = document.getElementById("btnCloseHint");

  const mapModal = document.getElementById("mapModal");
  const achieveModal = document.getElementById("achieveModal");
  const levelGrid = document.getElementById("levelGrid");
  const achieveGrid = document.getElementById("achieveGrid");
  const toastStack = document.getElementById("toastStack");

  const ACHIEVEMENTS = [
    { id: "first_win", icon: "🎯", title: "初战告捷", desc: "成功点中任意 1 关的「确认」按钮" },
    { id: "ad_buster", icon: "🧹", title: "广告克星", desc: "在第 2 关清空全部弹窗广告后再过关" },
    { id: "eagle_eye", icon: "👀", title: "火眼金睛", desc: "第 3 关零失误一眼找出真正的「确认」" },
    { id: "stubborn", icon: "🤡", title: "越挫越勇", desc: "单轮累计被按钮戏耍达到 15 次仍不放弃" },
    { id: "boss_slayer", icon: "👑", title: "按钮终结者", desc: "在最终关击败 3 阶段 Boss「按钮之王」" },
    { id: "all_clear", icon: "🗺", title: "十六关制霸", desc: "全部 16 个脑洞关卡均留有通关记录" },
    { id: "no_hint", icon: "🧠", title: "反套路宗师", desc: "全程零提示从第 1 关一路打通全部关卡" },
    { id: "speedrunner", icon: "⚡", title: "手速传说", desc: "90 秒内完成 16 关全程速通" }
  ];

  // Persistent Save (with v1 migration)
  const STORE_V2 = "unclickable_btn_save_v2";
  const STORE_V1 = "unclickable_btn_save_v1";
  let save = {
    cleared: {},
    levelBest: {},
    achievements: {},
    bestSec: null,
    muted: false
  };

  function loadSave() {
    try {
      const rawV2 = localStorage.getItem(STORE_V2);
      if (rawV2) {
        const p = JSON.parse(rawV2);
        if (p && typeof p === "object") {
          save = {
            cleared: p.cleared || {},
            levelBest: p.levelBest || {},
            achievements: p.achievements || {},
            bestSec: typeof p.bestSec === "number" ? p.bestSec : null,
            muted: !!p.muted
          };
          return;
        }
      }
      const rawV1 = localStorage.getItem(STORE_V1);
      if (rawV1) {
        const old = JSON.parse(rawV1);
        if (old && typeof old === "object") {
          save.muted = !!old.muted;
        }
      }
    } catch (e) {}
  }

  function persistSave() {
    try { localStorage.setItem(STORE_V2, JSON.stringify(save)); } catch (e) {}
  }

  loadSave();
  AudioFX.setMuted(save.muted);
  btnMute.textContent = save.muted ? "🔇" : "🔊";

  // Runtime state
  let levelIdx = 0;
  let misses = 0;
  let hintsUsedRun = 0;
  let currentHintTier = 0;
  let runFromStart = true;
  let startTime = performance.now();
  let levelStartTime = performance.now();
  let finishedAll = false;
  let levelWon = false;
  let cleanups = [];
  let nextLevelTimer = null;

  function sw() { return Math.max(280, stage.clientWidth || 800); }
  function sh() { return Math.max(320, stage.clientHeight || 480); }

  function addCleanup(fn) { cleanups.push(fn); }
  function runCleanups() {
    if (nextLevelTimer) {
      clearTimeout(nextLevelTimer);
      nextLevelTimer = null;
    }
    cleanups.forEach((fn) => { try { fn(); } catch (e) {} });
    cleanups = [];
  }

  function narrate(text, face) {
    if (text) narrator.textContent = text;
    if (face) {
      narratorFace.textContent = face;
      narratorFace.classList.remove("react");
      void narratorFace.offsetWidth;
      narratorFace.classList.add("react");
    }
  }

  function showToast(icon, title) {
    const el = document.createElement("div");
    el.className = "toast-item";
    el.innerHTML = `<span>${icon}</span><span>解锁成就：${title}</span>`;
    toastStack.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function unlockAchievement(id) {
    if (save.achievements[id]) return;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    save.achievements[id] = true;
    persistSave();
    updateAchieveCounter();
    AudioFX.achieve();
    showToast(def.icon, def.title);
  }

  function updateAchieveCounter() {
    const count = Object.keys(save.achievements).length;
    achieveCount.textContent = `${count}/${ACHIEVEMENTS.length}`;
  }

  function updateProgressUI() {
    progressStrip.innerHTML = "";
    let clearedCount = 0;
    LEVELS.forEach((lv, i) => {
      const isCleared = !!save.cleared[lv.id];
      if (isCleared) clearedCount++;
      const dot = document.createElement("button");
      dot.className = "prog-dot" + (isCleared ? " cleared" : "") + (i === levelIdx ? " current" : "");
      dot.title = `第 ${i + 1} 关 · ${lv.name}${isCleared ? " (已通关)" : ""}`;
      dot.setAttribute("aria-label", dot.title);
      dot.addEventListener("click", () => {
        if (i !== levelIdx) {
          runFromStart = false;
          loadLevel(i);
        }
      });
      progressStrip.appendChild(dot);
    });
    clearedSummary.textContent = `已通关 ${clearedCount} / ${LEVELS.length}`;
    if (clearedCount >= LEVELS.length) {
      unlockAchievement("all_clear");
    }
  }

  function addMiss(msg, x, y, floatLabel) {
    if (levelWon || finishedAll) return;
    misses++;
    missEl.textContent = String(misses);
    if (missChip) {
      missChip.classList.remove("bump");
      void missChip.offsetWidth;
      missChip.classList.add("bump");
    }
    if (msg) narrate(msg, "🤣");
    AudioFX.miss();
    FX.shake();
    if (typeof x === "number" && typeof y === "number") {
      FX.ripple(x, y);
      FX.floatText(x, y - 10, floatLabel || "被耍 +1", "miss");
    }
    if (misses >= 15) {
      unlockAchievement("stubborn");
    }
  }

  function hideHint() {
    hintBanner.classList.add("hidden");
    currentHintTier = 0;
  }

  function showHint(tier) {
    const lv = LEVELS[levelIdx];
    if (!lv || !lv.hints || !lv.hints.length) return;
    const clampedTier = Math.min(tier, lv.hints.length);
    if (currentHintTier === 0) hintsUsedRun++;
    currentHintTier = clampedTier;
    hintTag.textContent = `提示 ${clampedTier}/${lv.hints.length}`;
    hintContent.textContent = lv.hints[clampedTier - 1];
    btnMoreHint.classList.toggle("hidden", clampedTier >= lv.hints.length);
    hintBanner.classList.remove("hidden");
    AudioFX.click();
  }

  function computeRank(sec, missCount) {
    if (sec <= 75 && missCount <= 3) return { rank: "S+", title: "反套路天花板" };
    if (sec <= 115 && missCount <= 8) return { rank: "S", title: "按钮驯兽师" };
    if (sec <= 180 && missCount <= 18) return { rank: "A", title: "机智拆弹专家" };
    if (missCount <= 30) return { rank: "B", title: "顽强点击战士" };
    return { rank: "C", title: "快乐受气包勇者" };
  }

  function showVictoryScreen() {
    finishedAll = true;
    hideHint();
    btnNextQuick.classList.add("hidden");
    AudioFX.grandWin();
    FX.confetti(sw() * 0.3, sh() * 0.35, 32);
    FX.confetti(sw() * 0.7, sh() * 0.35, 32);

    const totalSec = Number(((performance.now() - startTime) / 1000).toFixed(1));
    const isBest = runFromStart && (!save.bestSec || totalSec < save.bestSec);
    if (isBest) {
      save.bestSec = totalSec;
      persistSave();
    }
    if (runFromStart && hintsUsedRun === 0) unlockAchievement("no_hint");
    if (runFromStart && totalSec <= 90) unlockAchievement("speedrunner");

    const { rank, title } = computeRank(totalSec, misses);
    const bestNote = isBest
      ? "🏆 刷新全程最快纪录！"
      : (save.bestSec ? `历史最快全程 ${save.bestSec.toFixed(1)}s` : "挑战「全新速通」刷新最快纪录！");

    stageContent.innerHTML = `
      <div class="victory-card">
        <div class="victory-rank">${rank}</div>
        <h2>🎉 全部 ${LEVELS.length} 关通关！</h2>
        <div class="victory-title-badge">获得称号：${title}</div>
        <div class="victory-stats">
          <div class="v-stat"><small>累计用时</small><strong>${totalSec.toFixed(1)}s</strong></div>
          <div class="v-stat"><small>被耍次数</small><strong>${misses} 次</strong></div>
          <div class="v-stat"><small>使用提示</small><strong>${hintsUsedRun} 次</strong></div>
          <div class="v-stat"><small>已获成就</small><strong>${Object.keys(save.achievements).length}/${ACHIEVEMENTS.length}</strong></div>
        </div>
        <p style="font-size:13px;color:#475569;font-weight:700;">${bestNote}</p>
        <div class="victory-actions">
          <button class="target-btn green static-btn" id="replayAll">🔄 再来一轮速通</button>
          <button class="target-btn blue static-btn" id="copyScore">📋 复制战绩</button>
        </div>
      </div>
    `;

    document.getElementById("replayAll").addEventListener("click", () => startNewRun());
    document.getElementById("copyScore").addEventListener("click", (e) => {
      const btn = e.currentTarget;
      const summary = `🎯 我通关了《偏不让你点到》全部 ${LEVELS.length} 关！\n评级：${rank}（${title}）｜用时：${totalSec.toFixed(1)}s｜被耍：${misses} 次｜提示：${hintsUsedRun} 次`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(summary).then(() => {
          btn.textContent = "✅ 已复制到剪贴板";
          setTimeout(() => { btn.textContent = "📋 复制战绩"; }, 1800);
        }).catch(() => {
          btn.textContent = "已生成战绩";
        });
      } else {
        btn.textContent = "已生成战绩";
      }
    });
  }

  function winLevel(msg, x, y) {
    if (levelWon) return;
    levelWon = true;
    const lv = LEVELS[levelIdx];
    const clearSec = Number(((performance.now() - levelStartTime) / 1000).toFixed(1));
    save.cleared[lv.id] = true;
    if (!save.levelBest[lv.id] || clearSec < save.levelBest[lv.id]) {
      save.levelBest[lv.id] = clearSec;
    }
    persistSave();
    unlockAchievement("first_win");
    updateProgressUI();

    AudioFX.win();
    FX.winFlash();
    const cx = typeof x === "number" ? x : sw() * 0.5;
    const cy = typeof y === "number" ? y : sh() * 0.5;
    FX.confetti(cx, cy, 28);
    FX.floatText(cx, cy - 18, `过关! ${clearSec}s`, "good");
    narrate(msg || "居然真的被你点到了！准备下一关…", "🎉");
    runCleanups();

    if (levelIdx < LEVELS.length - 1) {
      btnNextQuick.classList.remove("hidden");
      nextLevelTimer = setTimeout(() => {
        nextLevelTimer = null;
        loadLevel(levelIdx + 1);
      }, 900);
    } else {
      nextLevelTimer = setTimeout(() => {
        nextLevelTimer = null;
        showVictoryScreen();
      }, 750);
    }
  }

  function loadLevel(idx) {
    runCleanups();
    hideHint();
    btnNextQuick.classList.add("hidden");
    levelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    levelWon = false;
    finishedAll = false;
    levelStartTime = performance.now();

    const lv = LEVELS[levelIdx];
    levelBadge.textContent = `第 ${levelIdx + 1} / ${LEVELS.length} 关`;
    levelTitleFooter.textContent = `第 ${levelIdx + 1} 关 · ${lv.name}`;
    stageContent.innerHTML = "";
    updateProgressUI();

    lv.setup({
      stage,
      content: stageContent,
      sw,
      sh,
      narrate,
      addMiss,
      win: winLevel,
      addCleanup,
      audio: AudioFX,
      fx: FX,
      unlock: unlockAchievement
    });
  }

  function startNewRun() {
    misses = 0;
    hintsUsedRun = 0;
    runFromStart = true;
    missEl.textContent = "0";
    startTime = performance.now();
    finishedAll = false;
    loadLevel(0);
  }

  // Modals rendering
  function openMapModal() {
    levelGrid.innerHTML = "";
    LEVELS.forEach((lv, i) => {
      const isCleared = !!save.cleared[lv.id];
      const best = save.levelBest[lv.id];
      const card = document.createElement("button");
      card.className = "lv-card" + (isCleared ? " cleared" : "") + (i === levelIdx ? " current" : "");
      card.innerHTML = `
        <div class="lv-card-num"><span>第 ${i + 1} 关</span><span>${isCleared ? "✅" : "○"}</span></div>
        <div class="lv-card-name">${lv.name}</div>
        <div class="lv-card-best">${best ? `最快 ${best.toFixed(1)}s` : "尚未通关"}</div>
      `;
      card.addEventListener("click", () => {
        closeModal(mapModal);
        runFromStart = false;
        loadLevel(i);
      });
      levelGrid.appendChild(card);
    });
    mapModal.classList.remove("hidden");
  }

  function openAchieveModal() {
    achieveGrid.innerHTML = "";
    ACHIEVEMENTS.forEach((a) => {
      const unlocked = !!save.achievements[a.id];
      const card = document.createElement("div");
      card.className = "ach-card" + (unlocked ? " unlocked" : "");
      card.innerHTML = `
        <div class="ach-icon">${unlocked ? a.icon : "🔒"}</div>
        <div>
          <div class="ach-title">${a.title}</div>
          <div class="ach-desc">${a.desc}</div>
        </div>
      `;
      achieveGrid.appendChild(card);
    });
    achieveModal.classList.remove("hidden");
  }

  function closeModal(modal) {
    modal.classList.add("hidden");
  }

  // Global Listeners
  stage.addEventListener("click", (e) => {
    if ((e.target === stage || e.target === stageContent) && !finishedAll && !levelWon) {
      const r = stage.getBoundingClientRect();
      const quips = [
        "点到空气啦，按钮在偷笑～",
        "差一点点！再瞄准一点！",
        "空气表示：你点我干嘛？",
        "空大啦！按钮毫发无损！"
      ];
      const msg = quips[misses % quips.length];
      addMiss(msg, e.clientX - r.left, e.clientY - r.top, "MISS!");
    }
  });

  setInterval(() => {
    if (!finishedAll) {
      timeEl.textContent = ((performance.now() - startTime) / 1000).toFixed(1) + "s";
    }
  }, 100);

  btnMap.addEventListener("click", openMapModal);
  btnAchieve.addEventListener("click", openAchieveModal);
  btnHint.addEventListener("click", () => showHint(currentHintTier === 0 ? 1 : currentHintTier));
  btnMoreHint.addEventListener("click", () => showHint(currentHintTier + 1));
  btnCloseHint.addEventListener("click", hideHint);
  btnReset.addEventListener("click", () => loadLevel(levelIdx));
  btnNewRun.addEventListener("click", startNewRun);
  btnNextQuick.addEventListener("click", () => {
    if (levelIdx < LEVELS.length - 1) loadLevel(levelIdx + 1);
  });

  btnMute.addEventListener("click", () => {
    const next = !AudioFX.isMuted();
    AudioFX.setMuted(next);
    save.muted = next;
    btnMute.textContent = next ? "🔇" : "🔊";
    persistSave();
  });

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.getAttribute("data-close"));
      if (target) closeModal(target);
    });
  });

  [mapModal, achieveModal].forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m) closeModal(m);
    });
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal(mapModal);
      closeModal(achieveModal);
    } else if ((e.key === "r" || e.key === "R") && mapModal.classList.contains("hidden") && achieveModal.classList.contains("hidden") && !finishedAll) {
      loadLevel(levelIdx);
    }
  });

  updateAchieveCounter();
  loadLevel(0);
})(window);
