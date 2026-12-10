(function (root) {
  "use strict";

  const NS = (root.Unclickable = root.Unclickable || {});
  const LEVELS = NS.LEVELS || [];
  const AudioFX = NS.Audio;
  const FX = NS.FX;
  const Endless = NS.Endless;

  // DOM refs
  const stage = document.getElementById("stage");
  const stageContent = document.getElementById("stageContent");
  const narrator = document.getElementById("narrator");
  const narratorFace = document.getElementById("narratorFace");
  const levelBadge = document.getElementById("levelBadge");
  const levelTitleFooter = document.getElementById("levelTitleFooter");
  const clearedSummary = document.getElementById("clearedSummary");
  const starSummary = document.getElementById("starSummary");
  const timeEl = document.getElementById("timeEl");
  const missEl = document.getElementById("missEl");
  const missChip = missEl.closest(".stat-chip");
  const progressStrip = document.getElementById("progressStrip");
  const achieveCount = document.getElementById("achieveCount");

  const btnEndless = document.getElementById("btnEndless");
  const btnMap = document.getElementById("btnMap");
  const btnHint = document.getElementById("btnHint");
  const btnAchieve = document.getElementById("btnAchieve");
  const btnTheme = document.getElementById("btnTheme");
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

  const THEMES = [
    { id: "comic", name: "漫画暖纸", icon: "🎨" },
    { id: "cyber", name: "赛博霓虹", icon: "⚡" },
    { id: "retro", name: "复古掌机", icon: "👾" }
  ];

  const ACHIEVEMENTS = [
    { id: "first_win", icon: "🎯", title: "初战告捷", desc: "成功点中任意 1 关的「确认」按钮" },
    { id: "ad_buster", icon: "🧹", title: "广告克星", desc: "在第 2 关清空全部弹窗广告后再过关" },
    { id: "eagle_eye", icon: "👀", title: "火眼金睛", desc: "第 3 关零失误一眼找出真正的「确认」" },
    { id: "ice_melter", icon: "🔥", title: "融冰大师", desc: "第 16 关用小火苗彻底融化冰封按钮" },
    { id: "magnet_master", icon: "🧲", title: "电磁学霸", desc: "第 18 关翻转光标磁极吸住逃跑按钮" },
    { id: "red_light_pro", icon: "🥷", title: "木头人影帝", desc: "第 19 关全程不被警卫抓到一次过关" },
    { id: "fourth_wall", icon: "💥", title: "打破第四面墙", desc: "第 21 关砸碎假 404 牌子揪出隐藏按钮" },
    { id: "stubborn", icon: "🤡", title: "越挫越勇", desc: "单轮累计被按钮戏耍达到 15 次仍不放弃" },
    { id: "boss_slayer", icon: "👑", title: "按钮终结者", desc: "在最终关击败 3 阶段 Boss「按钮之王」" },
    { id: "all_clear", icon: "🗺", title: "二十二关制霸", desc: "全部 22 个脑洞关卡均留有通关记录" },
    { id: "no_hint", icon: "🧠", title: "反套路宗师", desc: "全程零提示从第 1 关打通全部关卡" },
    { id: "speedrunner", icon: "⚡", title: "手速传说", desc: "130 秒内完成 22 关全程速通" },
    { id: "endless_10", icon: "🔥", title: "乱斗达人", desc: "在无尽乱斗模式单局击破 10 个以上小关" },
    { id: "star_collector", icon: "⭐", title: "满星收藏家", desc: "累计获得 45 颗以上关卡评分星星" }
  ];

  // Persistent Save (migrating v1/v2 cleanly)
  const STORE_V2 = "unclickable_btn_save_v2";
  const STORE_V1 = "unclickable_btn_save_v1";
  let save = {
    cleared: {},
    levelBest: {},
    levelStars: {},
    achievements: {},
    bestSec: null,
    endlessBest: 0,
    theme: "comic",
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
            levelStars: p.levelStars || {},
            achievements: p.achievements || {},
            bestSec: typeof p.bestSec === "number" ? p.bestSec : null,
            endlessBest: typeof p.endlessBest === "number" ? p.endlessBest : 0,
            theme: p.theme || "comic",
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

  function applyTheme(themeId) {
    const found = THEMES.find((t) => t.id === themeId) || THEMES[0];
    save.theme = found.id;
    document.body.setAttribute("data-theme", found.id);
    if (btnTheme) {
      btnTheme.textContent = found.icon;
      btnTheme.title = `当前主题：${found.name}（点击切换）`;
    }
    persistSave();
  }

  loadSave();
  applyTheme(save.theme);
  AudioFX.setMuted(save.muted);
  btnMute.textContent = save.muted ? "🔇" : "🔊";

  // Runtime state
  let levelIdx = 0;
  let misses = 0;
  let levelMisses = 0;
  let hintsUsedRun = 0;
  let currentHintTier = 0;
  let runFromStart = true;
  let inEndless = false;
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
    el.innerHTML = `<span>${icon}</span><span>${title}</span>`;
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
    showToast(def.icon, `解锁成就：${def.title}`);
  }

  function updateAchieveCounter() {
    const count = Object.keys(save.achievements).length;
    achieveCount.textContent = `${count}/${ACHIEVEMENTS.length}`;
  }

  function totalStars() {
    return LEVELS.reduce((acc, lv) => acc + (save.levelStars[lv.id] || (save.cleared[lv.id] ? 1 : 0)), 0);
  }

  function updateProgressUI() {
    progressStrip.innerHTML = "";
    let clearedCount = 0;
    LEVELS.forEach((lv, i) => {
      const isCleared = !!save.cleared[lv.id];
      if (isCleared) clearedCount++;
      const dot = document.createElement("button");
      dot.className = "prog-dot" + (isCleared ? " cleared" : "") + (!inEndless && i === levelIdx ? " current" : "");
      dot.title = `第 ${i + 1} 关 · ${lv.name}${isCleared ? " (已通关)" : ""}`;
      dot.setAttribute("aria-label", dot.title);
      dot.addEventListener("click", () => {
        if (inEndless || i !== levelIdx) {
          inEndless = false;
          runFromStart = false;
          loadLevel(i);
        }
      });
      progressStrip.appendChild(dot);
    });
    const stars = totalStars();
    if (starSummary) starSummary.textContent = `⭐ ${stars} / ${LEVELS.length * 3}`;
    clearedSummary.textContent = `已通关 ${clearedCount} / ${LEVELS.length}`;
    if (clearedCount >= LEVELS.length) unlockAchievement("all_clear");
    if (stars >= 45) unlockAchievement("star_collector");
  }

  function addMiss(msg, x, y, floatLabel) {
    if (levelWon || finishedAll || inEndless) return;
    misses++;
    levelMisses++;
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
    if (misses >= 15) unlockAchievement("stubborn");
  }

  function hideHint() {
    hintBanner.classList.add("hidden");
    currentHintTier = 0;
  }

  function showHint(tier) {
    if (inEndless) {
      showToast("🔥", "无尽模式靠临场反应，没有提示哦！");
      return;
    }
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
    if (sec <= 110 && missCount <= 5) return { rank: "S+", title: "反套路天花板" };
    if (sec <= 165 && missCount <= 12) return { rank: "S", title: "按钮驯兽师" };
    if (sec <= 240 && missCount <= 22) return { rank: "A", title: "机智拆弹专家" };
    if (missCount <= 36) return { rank: "B", title: "顽强点击战士" };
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
    if (runFromStart && totalSec <= 130) unlockAchievement("speedrunner");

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
          <div class="v-stat"><small>收集星星</small><strong>⭐ ${totalStars()}/${LEVELS.length * 3}</strong></div>
        </div>
        <p style="font-size:13px;color:var(--muted);font-weight:700;">${bestNote}</p>
        <div class="victory-actions">
          <button class="target-btn green static-btn" id="replayAll">🔄 再来一轮速通</button>
          <button class="target-btn purple static-btn" id="goEndless">🔥 挑战无尽乱斗</button>
          <button class="target-btn blue static-btn" id="copyScore">📋 复制战绩</button>
        </div>
      </div>
    `;

    document.getElementById("replayAll").addEventListener("click", () => startNewRun());
    document.getElementById("goEndless").addEventListener("click", () => startEndlessMode());
    document.getElementById("copyScore").addEventListener("click", (e) => {
      const btn = e.currentTarget;
      const summary = `🎯 我通关了《偏不让你点到》全部 ${LEVELS.length} 关！\n评级：${rank}（${title}）｜用时：${totalSec.toFixed(1)}s｜被耍：${misses} 次｜星星：${totalStars()}/${LEVELS.length * 3}`;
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

  function calcStars(sec, lvMiss) {
    if (lvMiss === 0 && sec <= 12) return 3;
    if (lvMiss <= 2 && sec <= 24) return 2;
    return 1;
  }

  function winLevel(msg, x, y) {
    if (levelWon || inEndless) return;
    levelWon = true;
    const lv = LEVELS[levelIdx];
    const clearSec = Number(((performance.now() - levelStartTime) / 1000).toFixed(1));
    const earnedStars = calcStars(clearSec, levelMisses);
    save.cleared[lv.id] = true;
    if (!save.levelBest[lv.id] || clearSec < save.levelBest[lv.id]) {
      save.levelBest[lv.id] = clearSec;
    }
    if (!save.levelStars[lv.id] || earnedStars > save.levelStars[lv.id]) {
      save.levelStars[lv.id] = earnedStars;
    }
    persistSave();
    unlockAchievement("first_win");
    updateProgressUI();

    AudioFX.win();
    FX.winFlash();
    const cx = typeof x === "number" ? x : sw() * 0.5;
    const cy = typeof y === "number" ? y : sh() * 0.5;
    FX.confetti(cx, cy, 28);
    FX.floatText(cx, cy - 18, `${"⭐".repeat(earnedStars)} ${clearSec}s`, "good");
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
    inEndless = false;
    btnNextQuick.classList.add("hidden");
    levelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    levelWon = false;
    finishedAll = false;
    levelMisses = 0;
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

  function startEndlessMode() {
    if (!Endless) return;
    runCleanups();
    hideHint();
    inEndless = true;
    levelWon = false;
    finishedAll = false;
    btnNextQuick.classList.add("hidden");
    levelBadge.textContent = "🔥 无尽乱斗";
    levelTitleFooter.textContent = `无尽乱斗模式 · 历史最高 ${save.endlessBest} 分`;
    stageContent.innerHTML = "";
    updateProgressUI();

    Endless.start({
      stage,
      content: stageContent,
      sw,
      sh,
      narrate,
      addCleanup,
      audio: AudioFX,
      fx: FX,
      unlock: unlockAchievement,
      getEndlessBest: () => save.endlessBest,
      saveEndlessBest(sc) {
        if (sc > save.endlessBest) {
          save.endlessBest = sc;
          persistSave();
          levelTitleFooter.textContent = `无尽乱斗模式 · 历史最高 ${save.endlessBest} 分`;
          return true;
        }
        return false;
      },
      restartEndless: () => startEndlessMode(),
      exitEndless: () => loadLevel(levelIdx)
    });
  }

  function startNewRun() {
    inEndless = false;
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
      const stars = save.levelStars[lv.id] || (isCleared ? 1 : 0);
      const starStr = isCleared ? ("⭐".repeat(stars) + "☆".repeat(3 - stars)) : "☆☆☆";
      const card = document.createElement("button");
      card.className = "lv-card" + (isCleared ? " cleared" : "") + (!inEndless && i === levelIdx ? " current" : "");
      card.innerHTML = `
        <div class="lv-card-num"><span>第 ${i + 1} 关</span><span>${starStr}</span></div>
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

  // Clamp absolute buttons on window resize
  window.addEventListener("resize", () => {
    const w = sw();
    const h = sh();
    stageContent.querySelectorAll(".target-btn:not(.static-btn)").forEach((btn) => {
      const left = parseFloat(btn.style.left);
      const top = parseFloat(btn.style.top);
      if (!Number.isNaN(left)) {
        btn.style.left = Math.max(8, Math.min(w - btn.offsetWidth - 8, left)) + "px";
      }
      if (!Number.isNaN(top)) {
        btn.style.top = Math.max(8, Math.min(h - btn.offsetHeight - 8, top)) + "px";
      }
    });
  });

  // Global Listeners
  stage.addEventListener("click", (e) => {
    if ((e.target === stage || e.target === stageContent) && !finishedAll && !levelWon && !inEndless) {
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
    if (!finishedAll && !inEndless) {
      timeEl.textContent = ((performance.now() - startTime) / 1000).toFixed(1) + "s";
    }
  }, 100);

  btnEndless.addEventListener("click", startEndlessMode);
  btnMap.addEventListener("click", openMapModal);
  btnAchieve.addEventListener("click", openAchieveModal);
  btnHint.addEventListener("click", () => showHint(currentHintTier === 0 ? 1 : currentHintTier));
  btnMoreHint.addEventListener("click", () => showHint(currentHintTier + 1));
  btnCloseHint.addEventListener("click", hideHint);
  btnReset.addEventListener("click", () => (inEndless ? startEndlessMode() : loadLevel(levelIdx)));
  btnNewRun.addEventListener("click", startNewRun);
  btnNextQuick.addEventListener("click", () => {
    if (levelIdx < LEVELS.length - 1) loadLevel(levelIdx + 1);
  });

  btnTheme.addEventListener("click", () => {
    const idx = THEMES.findIndex((t) => t.id === save.theme);
    const next = THEMES[(idx + 1) % THEMES.length];
    applyTheme(next.id);
    AudioFX.click();
    showToast(next.icon, `已切换主题：${next.name}`);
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
    const tag = (e.target && e.target.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.key === "Escape") {
      closeModal(mapModal);
      closeModal(achieveModal);
    } else if (mapModal.classList.contains("hidden") && achieveModal.classList.contains("hidden")) {
      if ((e.key === "r" || e.key === "R") && !finishedAll) {
        if (inEndless) startEndlessMode();
        else loadLevel(levelIdx);
      } else if (e.key === "h" || e.key === "H") {
        if (hintBanner.classList.contains("hidden")) showHint(1);
        else hideHint();
      } else if (e.key === "m" || e.key === "M") {
        btnMute.click();
      }
    }
  });

  updateAchieveCounter();
  loadLevel(0);
})(window);
