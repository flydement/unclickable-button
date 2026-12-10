(function (root) {
  "use strict";

  const NS = (root.Unclickable = root.Unclickable || {});

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function btnCenter(btn, stage) {
    const sr = stage.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    return {
      x: br.left - sr.left + br.width / 2,
      y: br.top - sr.top + br.height / 2
    };
  }

  NS.LEVELS = [
    // 1. 害羞的按钮
    {
      id: "shy",
      name: "害羞的按钮",
      hints: [
        "它只有靠近鼠标/手指才会往反方向躲，但舞台是有边界的。",
        "直接把它逼到舞台的任意一个角落，它退无可退就能点到了！"
      ],
      setup(api) {
        api.narrate("第 1 关：这个按钮非常怕生，指针一靠近它就会冒汗逃跑。", "😏");
        const btn = document.createElement("button");
        btn.className = "target-btn";
        btn.textContent = "确认";
        const eyes = api.fx.attachEyes(btn);
        let x = Math.round(api.sw() * 0.42);
        let y = Math.round(api.sh() * 0.44);
        btn.style.left = x + "px";
        btn.style.top = y + "px";
        api.content.appendChild(btn);

        let lastDodgeAt = 0;
        const evadeFrom = (clientX, clientY) => {
          const r = api.stage.getBoundingClientRect();
          const mx = clientX - r.left;
          const my = clientY - r.top;
          const bx = x + btn.offsetWidth / 2;
          const by = y + btn.offsetHeight / 2;
          const dx = bx - mx;
          const dy = by - my;
          const d = Math.hypot(dx, dy);
          const scared = d < 125;
          eyes.lookAt(clientX, clientY, scared);
          if (d < 108 && d > 1) {
            const nx = clamp(x + (dx / d) * 40, 12, api.sw() - btn.offsetWidth - 12);
            const ny = clamp(y + (dy / d) * 40, 12, api.sh() - btn.offsetHeight - 12);
            if (Math.hypot(nx - x, ny - y) > 4) {
              x = nx;
              y = ny;
              btn.style.left = x + "px";
              btn.style.top = y + "px";
              const now = performance.now();
              if (now - lastDodgeAt > 240) {
                api.audio.dodge();
                lastDodgeAt = now;
              }
            }
          }
        };

        const onMove = (e) => evadeFrom(e.clientX, e.clientY);
        api.stage.addEventListener("pointermove", onMove);
        api.addCleanup(() => api.stage.removeEventListener("pointermove", onMove));

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const c = btnCenter(btn, api.stage);
          api.win("逼到墙角一击命中！它脸都红了！", c.x, c.y);
        });
      }
    },

    // 2. 弹窗广告大军
    {
      id: "ads",
      name: "弹窗广告大军",
      hints: [
        "把盖在上面的广告弹窗一个个关掉，注意有一个「×」是调皮的假关闭。",
        "遇到会跑的假「×」时，点它旁边露出来的真「×」即可关闭。"
      ],
      setup(api) {
        api.narrate("第 2 关：糟糕，流氓弹窗广告把按钮埋在底下了！清理它们吧。", "😤");
        const cx = Math.round(api.sw() * 0.5);
        const cy = Math.round(api.sh() * 0.46);

        const real = document.createElement("button");
        real.className = "target-btn green";
        real.textContent = "确认";
        real.style.left = clamp(cx - 46, 16, api.sw() - 110) + "px";
        real.style.top = clamp(cy, 16, api.sh() - 70) + "px";
        api.content.appendChild(real);

        let remainingAds = 6;
        real.addEventListener("click", (e) => {
          e.stopPropagation();
          if (remainingAds === 0) api.unlock("ad_buster");
          const c = btnCenter(real, api.stage);
          api.win("清完牛皮癣广告，世界清净了！", c.x, c.y);
        });

        const ads = [
          { title: "恭喜中奖", head: "", body: "恭喜成为第 9999 位点击空气的幸运玩家！" },
          { title: "震惊速看", head: "blue-head", body: "震惊！99% 的人都点不到下面那个绿色按钮！" },
          { title: "VIP 特权", head: "purple-head", body: "开通超级会员，立即跳过本关（并不）", vip: true },
          { title: "系统提示", head: "", body: "友情提示：这个弹窗的关闭键有点害羞。", fakeX: true },
          { title: "限时福利", head: "blue-head", body: "再多看一眼广告，按钮也不会自己跑出来。" },
          { title: "温馨提醒", head: "purple-head", body: "确认按钮真的就在这堆弹窗最底下！" }
        ];

        ads.forEach((item, i) => {
          const ad = document.createElement("div");
          ad.className = "popup-ad";
          const left = clamp(cx - 115 + (i - 2.5) * 26, 10, api.sw() - 240);
          const top = clamp(cy - 68 + (i % 3) * 26, 14, api.sh() - 135);
          ad.style.left = left + "px";
          ad.style.top = top + "px";
          ad.style.zIndex = String(6 + i);

          const xHtml = item.fakeX
            ? `<div style="display:flex;gap:4px;"><button class="popup-x real-x hidden" aria-label="真关闭">×</button><button class="popup-x fake-x" aria-label="假关闭">×</button></div>`
            : `<button class="popup-x real-x" aria-label="关闭弹窗">×</button>`;

          ad.innerHTML = `<div class="popup-head ${item.head}"><span>${item.title} #${i + 1}</span>${xHtml}</div><div class="popup-body">${item.body}${item.vip ? `<button class="popup-vip-btn">👑 一键 VIP 免广告</button>` : ""}</div>`;

          if (item.vip) {
            ad.querySelector(".popup-vip-btn").addEventListener("click", (e) => {
              e.stopPropagation();
              const r = api.stage.getBoundingClientRect();
              api.addMiss("余额不足：开通 VIP 需要 99999 灵魂币！", e.clientX - r.left, e.clientY - r.top, "余额不足!");
            });
          }

          if (item.fakeX) {
            const fake = ad.querySelector(".fake-x");
            const realX = ad.querySelector(".real-x");
            fake.addEventListener("click", (e) => {
              e.stopPropagation();
              const r = api.stage.getBoundingClientRect();
              api.audio.dodge();
              api.fx.floatText(e.clientX - r.left, e.clientY - r.top, "假×！真×在左边", "miss");
              fake.textContent = "😜";
              fake.disabled = true;
              realX.classList.remove("hidden");
              api.narrate("哈哈那是假关闭键！真正的「×」刚出现在它左边。", "🤣");
            });
          }

          ad.querySelector(".real-x").addEventListener("click", (e) => {
            e.stopPropagation();
            const r = api.stage.getBoundingClientRect();
            api.fx.floatText(e.clientX - r.left, e.clientY - r.top, "POP!", "good");
            api.audio.pop();
            ad.remove();
            remainingAds--;
          });

          ad.addEventListener("click", (e) => e.stopPropagation());
          api.content.appendChild(ad);
        });
      }
    },

    // 3. 真假美猴王
    {
      id: "clones",
      name: "真假美猴王",
      hints: [
        "仔细看每个按钮上的两个汉字，只有一个完整写着「确认」。",
        "点错 3 次后，真正的「确认」按钮会忍不住微微跳动暴露自己！"
      ],
      setup(api) {
        api.narrate("第 3 关：满屏都是高仿山寨按钮，只有 1 个字完全写对了「确认」！", "🧐");
        const fakes = ["确队", "确让", "确以", "确人", "砖认", "确议", "确训", "确讥", "确记", "礁认", "确义", "确讨"];
        const cols = api.sw() < 540 ? 4 : 5;
        const rows = 4;
        const total = cols * rows;
        const realIdx = Math.floor(Math.random() * total);
        const cellW = (api.sw() - 32) / cols;
        const cellH = (api.sh() - 44) / rows;
        let localMisses = 0;
        let realBtn = null;

        for (let i = 0; i < total; i++) {
          const btn = document.createElement("button");
          btn.className = "target-btn" + (i % 3 === 0 ? " blue" : i % 3 === 1 ? "" : " purple");
          const col = i % cols;
          const row = Math.floor(i / cols);
          btn.style.left = Math.round(18 + col * cellW) + "px";
          btn.style.top = Math.round(24 + row * cellH) + "px";

          if (i === realIdx) {
            btn.textContent = "确认";
            realBtn = btn;
            btn.addEventListener("click", (e) => {
              e.stopPropagation();
              if (localMisses === 0) api.unlock("eagle_eye");
              const c = btnCenter(btn, api.stage);
              api.win("火眼金睛！一眼揪出唯一真身！", c.x, c.y);
            });
          } else {
            const label = fakes[i % fakes.length];
            btn.textContent = label;
            btn.addEventListener("click", (e) => {
              e.stopPropagation();
              localMisses++;
              const c = btnCenter(btn, api.stage);
              api.addMiss(`那是「${label}」，不是「确认」哦！`, c.x, c.y, `是「${label}」!`);
              btn.style.opacity = "0.22";
              btn.disabled = true;
              if (localMisses >= 3 && realBtn) {
                realBtn.classList.add("subtle-wink");
              }
            });
          }
          api.content.appendChild(btn);
        }
      }
    },

    // 4. 重力弹弹球
    {
      id: "gravity",
      name: "重力弹弹球",
      hints: [
        "它会在舞台内上下弹跳，指针离太近会把它往上顶飞。",
        "预判它弹到最高点速度最慢的瞬间，或者等它掉到角落时果断出手！"
      ],
      setup(api) {
        api.narrate("第 4 关：按钮突然有了牛顿重力，还会被你的指针弹成皮球！", "🏀");
        const btn = document.createElement("button");
        btn.className = "target-btn";
        btn.textContent = "确认";
        api.content.appendChild(btn);

        let x = Math.round(api.sw() * 0.42);
        let y = 60;
        let vx = 155;
        let vy = 0;
        let alive = true;
        let squash = 0;

        const onMove = (e) => {
          const r = api.stage.getBoundingClientRect();
          const mx = e.clientX - r.left;
          const my = e.clientY - r.top;
          const dx = x + btn.offsetWidth / 2 - mx;
          const dy = y + btn.offsetHeight / 2 - my;
          const dist = Math.hypot(dx, dy);
          if (dist < 74 && dist > 1) {
            vx += (dx / dist) * 140;
            vy -= 155;
          }
        };
        api.stage.addEventListener("pointermove", onMove);
        api.addCleanup(() => {
          alive = false;
          api.stage.removeEventListener("pointermove", onMove);
        });

        let last = performance.now();
        function step(ts) {
          if (!alive) return;
          const dt = Math.min(0.035, (ts - last) / 1000);
          last = ts;
          vy += 640 * dt;
          x += vx * dt;
          y += vy * dt;
          vx *= 0.992;
          vx = clamp(vx, -420, 420);
          vy = clamp(vy, -560, 620);

          const maxX = api.sw() - btn.offsetWidth - 10;
          const maxY = api.sh() - btn.offsetHeight - 10;
          if (x < 10) { x = 10; vx = Math.abs(vx) * 0.78; }
          if (x > maxX) { x = maxX; vx = -Math.abs(vx) * 0.78; }
          if (y > maxY) {
            y = maxY;
            vy = -Math.max(240, Math.abs(vy) * 0.72);
            squash = 1;
          }
          if (y < 10) { y = 10; vy = Math.abs(vy) * 0.6; }

          squash = Math.max(0, squash - dt * 6);
          const sx = 1 + squash * 0.18;
          const sy = 1 - squash * 0.15;
          btn.style.left = x + "px";
          btn.style.top = y + "px";
          btn.style.transform = `scale(${sx.toFixed(2)}, ${sy.toFixed(2)})`;
          requestAnimationFrame(step);
        }
        requestAnimationFrame(step);

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const c = btnCenter(btn, api.stage);
          api.win("空中接球满分！牛顿为你点赞！", c.x, c.y);
        });
      }
    },

    // 5. 关灯捉迷藏
    {
      id: "darkness",
      name: "关灯捉迷藏",
      hints: [
        "在黑漆漆的舞台上移动鼠标或手指，光圈就是你的手电筒。",
        "别理会电表箱和假路人，照到绿色的「确认」按钮后直接点下去！"
      ],
      setup(api) {
        api.narrate("第 5 关：谁把电闸拉了？用鼠标/手指当手电筒，摸黑找出「确认」！", "🔦");

        const spots = [
          { x: 0.18, y: 0.22 },
          { x: 0.72, y: 0.24 },
          { x: 0.22, y: 0.72 },
          { x: 0.70, y: 0.70 },
          { x: 0.46, y: 0.50 }
        ].sort(() => Math.random() - 0.5);

        const real = document.createElement("button");
        real.className = "target-btn green";
        real.textContent = "确认";
        real.style.left = Math.round(clamp(spots[0].x * api.sw(), 24, api.sw() - 120)) + "px";
        real.style.top = Math.round(clamp(spots[0].y * api.sh(), 24, api.sh() - 75)) + "px";
        api.content.appendChild(real);

        const decoys = [
          { text: "⚡ 电表箱", msg: "滋啦！这是电表箱，不是按钮！" },
          { text: "😴 路过的砖块", msg: "别照我眼睛，我只是一块砖！" }
        ];
        decoys.forEach((d, idx) => {
          const el = document.createElement("button");
          el.className = "dark-decoy";
          el.textContent = d.text;
          el.style.left = Math.round(clamp(spots[idx + 1].x * api.sw(), 20, api.sw() - 150)) + "px";
          el.style.top = Math.round(clamp(spots[idx + 1].y * api.sh(), 20, api.sh() - 70)) + "px";
          el.addEventListener("click", (e) => {
            e.stopPropagation();
            const c = btnCenter(el, api.stage);
            api.addMiss(d.msg, c.x, c.y, "不是我!");
          });
          api.content.appendChild(el);
        });

        const mask = document.createElement("div");
        mask.className = "dark-mask";
        mask.style.background = "radial-gradient(circle 105px at 50% 50%, transparent 0%, rgba(10,12,20,0.97) 100%)";
        api.content.appendChild(mask);

        const moveLight = (e) => {
          const r = api.stage.getBoundingClientRect();
          const mx = e.clientX - r.left;
          const my = e.clientY - r.top;
          mask.style.background = `radial-gradient(circle 105px at ${mx}px ${my}px, transparent 0%, rgba(10,12,20,0.97) 100%)`;
        };
        api.stage.addEventListener("pointermove", moveLight);
        api.stage.addEventListener("pointerdown", moveLight);
        api.addCleanup(() => {
          api.stage.removeEventListener("pointermove", moveLight);
          api.stage.removeEventListener("pointerdown", moveLight);
        });

        real.addEventListener("click", (e) => {
          e.stopPropagation();
          const c = btnCenter(real, api.stage);
          api.win("摸黑也能精准抓获！夜视仪级眼神！", c.x, c.y);
        });
      }
    },

    // 6. 必须读完用户协议
    {
      id: "tos",
      name: "必须读完协议",
      hints: [
        "滚动条会偷偷往回弹，需要快速滚到最底部。",
        "到底后记得先勾选「我发誓我真的读完了」，再点「确认」！"
      ],
      setup(api) {
        api.narrate("第 6 关：请认真读完《史上最正经用户协议》并拉到底部确认（滚动条有点叛逆）。", "📜");
        const wrap = document.createElement("div");
        wrap.className = "tos-wrap";
        const clauses = [
          "本按钮保留随时逃跑、装死、变色与吐槽玩家的最终解释权。",
          "阅读本协议期间，滚动条有权因为紧张而偷偷往上缩一点点。",
          "如因手速过慢导致血压升高，本页面仅提供口头安慰。",
          "禁止对屏幕大喊大叫，按钮听不见而且会偷笑。",
          "第 5 条纯属凑字数，但你还是看完了这一行。",
          "如果你正在快速往下滑，说明你根本没认真读前五条！",
          "别停！再往下滚一点就能看见曙光了。",
          "滚动条正在努力往回爬，加油跑赢它！"
        ];
        let bodyHtml = "<h3>《史上最正经用户协议 v16.0》</h3>";
        for (let i = 1; i <= 22; i++) {
          bodyHtml += `<p><strong>第 ${i} 条：</strong>${clauses[(i - 1) % clauses.length]}</p>`;
        }
        bodyHtml += `
          <div class="tos-footer-row">
            <label class="tos-check"><input type="checkbox" id="tosCheck" /> 我发誓我真的逐字读完了</label>
            <button class="target-btn green static-btn" id="tosConfirm">确认</button>
          </div>`;

        wrap.innerHTML = `<div class="tos-progress"><div class="tos-progress-fill" id="tosFill"></div></div><div class="tos-box" id="tosBox">${bodyHtml}</div>`;
        api.content.appendChild(wrap);

        const box = wrap.querySelector("#tosBox");
        const fill = wrap.querySelector("#tosFill");
        const check = wrap.querySelector("#tosCheck");
        const confirmBtn = wrap.querySelector("#tosConfirm");

        const updateBar = () => {
          const maxScroll = Math.max(1, box.scrollHeight - box.clientHeight);
          const pct = clamp((box.scrollTop / maxScroll) * 100, 0, 100);
          fill.style.width = pct.toFixed(1) + "%";
        };
        box.addEventListener("scroll", updateBar);
        wrap.addEventListener("click", (e) => e.stopPropagation());

        const timer = setInterval(() => {
          const maxScroll = box.scrollHeight - box.clientHeight;
          if (box.scrollTop > 0 && box.scrollTop < maxScroll - 70) {
            box.scrollTop = Math.max(0, box.scrollTop - 10);
            updateBar();
          }
        }, 200);
        api.addCleanup(() => clearInterval(timer));

        confirmBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!check.checked) {
            const c = btnCenter(confirmBtn, api.stage);
            api.addMiss("先勾选左边的「我发誓我真的读完了」才能确认！", c.x, c.y, "先打勾!");
            return;
          }
          const c = btnCenter(confirmBtn, api.stage);
          api.win("手速跑赢了回弹滚动条！模范守约公民！", c.x, c.y);
        });
      }
    },

    // 7. 反话正说
    {
      id: "opposite",
      name: "反话正说",
      hints: [
        "这关所有按钮上写的话都要反着理解。",
        "越让你「千万别点」的那个按钮，才是真正的过关按钮！"
      ],
      setup(api) {
        api.narrate("第 7 关：警告！本关所有按钮都在说反话，千万别信它们字面意思！", "🙃");
        const specs = [
          { text: "点我立刻过关！", cls: "green", win: false, msg: "都说了在说反话啦，绿油油的是陷阱！" },
          { text: "绝对是真确认 ✔", cls: "yellow", win: false, msg: "越说自己是真确认，越是假货！" },
          { text: "千万别点我（假按钮）", cls: "blue", win: true }
        ].sort(() => Math.random() - 0.5);

        const gap = api.sw() / 3;
        specs.forEach((sp, i) => {
          const btn = document.createElement("button");
          btn.className = "target-btn " + sp.cls;
          btn.textContent = sp.text;
          btn.style.left = Math.round(clamp(gap * i + gap * 0.5 - 78, 12, api.sw() - 175)) + "px";
          btn.style.top = Math.round(api.sh() * (i === 1 ? 0.56 : 0.36)) + "px";
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const c = btnCenter(btn, api.stage);
            if (sp.win) {
              api.win("逆向思维满分！套路根本骗不了你！", c.x, c.y);
            } else {
              api.addMiss(sp.msg, c.x, c.y, "反话陷阱!");
            }
          });
          api.content.appendChild(btn);
        });
      }
    },

    // 8. 藏在道具后面
    {
      id: "hidden",
      name: "藏在道具后面",
      hints: [
        "画面里的牌子、纸箱和盆栽都是可以按住拖动的。",
        "把它们一个个拖开，真正的「确认」按钮就藏在其中一个下面！"
      ],
      setup(api) {
        api.narrate("第 8 关：咦，按钮去哪了？试试按住拖动画面里那些可疑的道具！", "🕵️");
        const slots = [
          { x: 0.24, y: 0.44 },
          { x: 0.52, y: 0.36 },
          { x: 0.68, y: 0.56 }
        ];
        const hideIdx = Math.floor(Math.random() * slots.length);
        const targetSpot = slots[hideIdx];

        const real = document.createElement("button");
        real.className = "target-btn green";
        real.textContent = "确认";
        real.style.left = Math.round(clamp(targetSpot.x * api.sw() - 42, 24, api.sw() - 120)) + "px";
        real.style.top = Math.round(clamp(targetSpot.y * api.sh() - 18, 24, api.sh() - 75)) + "px";
        real.addEventListener("click", (e) => {
          e.stopPropagation();
          const c = btnCenter(real, api.stage);
          api.win("掀开伪装，抓个现行！", c.x, c.y);
        });
        api.content.appendChild(real);

        const props = [
          { text: "🚧 此处并无按钮", cls: "" },
          { text: "📦 闲置纸箱", cls: "box-prop" },
          { text: "🪴 假装是盆栽", cls: "plant-prop" }
        ];

        props.forEach((p, i) => {
          const el = document.createElement("div");
          el.className = "drag-cover " + p.cls;
          el.textContent = p.text;
          el.style.left = Math.round(clamp(slots[i].x * api.sw() - 95, 10, api.sw() - 210)) + "px";
          el.style.top = Math.round(clamp(slots[i].y * api.sh() - 26, 12, api.sh() - 80)) + "px";

          let dragging = false;
          let ox = 0;
          let oy = 0;
          el.addEventListener("pointerdown", (e) => {
            e.stopPropagation();
            dragging = true;
            el.setPointerCapture(e.pointerId);
            el.style.zIndex = "9";
            ox = e.clientX - el.offsetLeft;
            oy = e.clientY - el.offsetTop;
            api.audio.click();
          });
          el.addEventListener("pointermove", (e) => {
            if (!dragging) return;
            const nx = clamp(e.clientX - ox, 6, api.sw() - el.offsetWidth - 6);
            const ny = clamp(e.clientY - oy, 6, api.sh() - el.offsetHeight - 6);
            el.style.left = nx + "px";
            el.style.top = ny + "px";
          });
          const endDrag = () => { dragging = false; el.style.zIndex = "6"; };
          el.addEventListener("pointerup", endDrag);
          el.addEventListener("pointercancel", endDrag);
          el.addEventListener("click", (e) => e.stopPropagation());
          api.content.appendChild(el);
        });
      }
    },

    // 9. 变小逃逸术（新关卡）
    {
      id: "shrink",
      name: "缩骨功与打气筒",
      hints: [
        "指针一靠近「确认」它就会缩得极小，看看舞台左下角有什么工具？",
        "连点左下角的「💨 给按钮打气」把它吹胀，大到缩不回去再点它！"
      ],
      setup(api) {
        api.narrate("第 9 关：这按钮练过缩骨功，你越靠近它就越小！想想办法治治它。", "🔍");
        const btn = document.createElement("button");
        btn.className = "target-btn";
        btn.textContent = "确认";
        btn.style.left = Math.round(api.sw() * 0.5 - 46) + "px";
        btn.style.top = Math.round(api.sh() * 0.36) + "px";
        api.content.appendChild(btn);

        let pumpLevel = 0;
        let currentScale = 1;
        const complaints = [
          "喂！你在干嘛？！",
          "别打了！我变胖了！",
          "停手！要被吹爆啦！",
          "啊啊啊太大了缩不回去了！"
        ];

        const updateScale = (near) => {
          const base = 1 + pumpLevel * 0.32;
          const shrinkFactor = pumpLevel >= 4 ? 0.92 : (near ? 0.24 : 1);
          currentScale = base * shrinkFactor;
          btn.style.transform = `scale(${currentScale.toFixed(2)})`;
        };

        const onMove = (e) => {
          const r = api.stage.getBoundingClientRect();
          const mx = e.clientX - r.left;
          const my = e.clientY - r.top;
          const c = btnCenter(btn, api.stage);
          const dist = Math.hypot(c.x - mx, c.y - my);
          updateScale(dist < 115);
        };
        api.stage.addEventListener("pointermove", onMove);
        api.addCleanup(() => api.stage.removeEventListener("pointermove", onMove));

        const station = document.createElement("div");
        station.className = "pump-station";
        station.innerHTML = `<button class="mini" id="pumpBtn">💨 给按钮打气</button><div class="pump-meter"><div class="pump-meter-fill" id="pumpFill"></div></div>`;
        station.addEventListener("click", (e) => e.stopPropagation());
        api.content.appendChild(station);

        const pumpBtn = station.querySelector("#pumpBtn");
        const pumpFill = station.querySelector("#pumpFill");
        pumpBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (pumpLevel < 4) {
            pumpLevel++;
            pumpFill.style.width = (pumpLevel / 4) * 100 + "%";
            api.audio.pump(pumpLevel);
            const c = btnCenter(btn, api.stage);
            api.fx.floatText(c.x, c.y - 24, `+气压 ${pumpLevel}/4`, "good");
            api.narrate(`按钮惊呼：「${complaints[pumpLevel - 1]}」`, pumpLevel >= 4 ? "😱" : "😰");
            updateScale(false);
          } else {
            api.fx.floatText(110, api.sh() - 60, "已经吹满啦，快点它！", "good");
          }
        });

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const c = btnCenter(btn, api.stage);
          api.win("充气成功！巨型按钮一巴掌拍中！", c.x, c.y);
        });
      }
    },

    // 10. 加载卡在 99%（新关卡）
    {
      id: "stuck99",
      name: "卡在 99% 的按钮",
      hints: [
        "进度条永远卡在 99%，光靠干等是不会动的。",
        "按住进度条上那个黄色小圆点，手动把它往右拖到 100%！"
      ],
      setup(api) {
        api.narrate("第 10 关：按钮正在加载中… 99%… 怎么好像卡死了？帮它一把吧！", "⏳");
        const card = document.createElement("div");
        card.className = "stuck-card";
        card.innerHTML = `
          <div style="font-weight:900;font-size:16px;" id="stuckTitle">正在召唤「确认」按钮… 99%</div>
          <div class="stuck-track" id="stuckTrack">
            <div class="stuck-fill" id="stuckFill" style="width:86%"></div>
            <div class="stuck-knob" id="stuckKnob" style="left:86%" title="拖我试试？">→</div>
          </div>
          <div><button class="target-btn gray static-btn" id="stuckBtn">确认 (加载中 99%)</button></div>
        `;
        card.addEventListener("click", (e) => e.stopPropagation());
        api.content.appendChild(card);

        const track = card.querySelector("#stuckTrack");
        const fill = card.querySelector("#stuckFill");
        const knob = card.querySelector("#stuckKnob");
        const title = card.querySelector("#stuckTitle");
        const btn = card.querySelector("#stuckBtn");

        let unlocked = false;
        let dragging = false;

        knob.addEventListener("pointerdown", (e) => {
          if (unlocked) return;
          e.stopPropagation();
          dragging = true;
          knob.setPointerCapture(e.pointerId);
          api.audio.click();
        });

        knob.addEventListener("pointermove", (e) => {
          if (!dragging || unlocked) return;
          const tr = track.getBoundingClientRect();
          const ratio = clamp((e.clientX - tr.left) / tr.width, 0.82, 1);
          const pct = Math.round(ratio * 100);
          fill.style.width = pct + "%";
          knob.style.left = pct + "%";
          if (ratio >= 0.985) {
            unlocked = true;
            dragging = false;
            fill.style.width = "100%";
            knob.style.left = "100%";
            knob.textContent = "✓";
            knob.style.background = "#4ade80";
            title.textContent = "加载完成！100% 🎉";
            btn.className = "target-btn green static-btn";
            btn.textContent = "确认";
            api.audio.pop();
            api.narrate("居然真被你手推到 100% 了！快点确认吧！", "😲");
          }
        });

        const stopDrag = () => { dragging = false; };
        knob.addEventListener("pointerup", stopDrag);
        knob.addEventListener("pointercancel", stopDrag);

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const c = btnCenter(btn, api.stage);
          if (!unlocked) {
            api.addMiss("还差最后 1%！试试抓住进度条上的小黄点往右推！", c.x, c.y, "卡在99%!");
          } else {
            api.win("物理催更进度条成功，治好了强迫症！", c.x, c.y);
          }
        });
      }
    },

    // 11. 调皮的滑动验证码（新关卡）
    {
      id: "captcha",
      name: "调皮验证码",
      hints: [
        "拖动下方黄色滑块，把「确认」方块对准虚线缺口。",
        "第一次快对准时缺口会故意躲开一次，再对准一次锁定后，直接点绿色的「确认」方块！"
      ],
      setup(api) {
        api.narrate("第 11 关：请先通过人类验证——拖动滑块把「确认」拼进虚线槽！", "🤖");
        const card = document.createElement("div");
        card.className = "captcha-card";
        card.innerHTML = `
          <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:900;">
            <span>安全验证：证明你是真人类</span>
            <span id="capStatus" style="color:#64748b;">未对齐</span>
          </div>
          <div class="captcha-arena" id="capArena">
            <div class="captcha-slot" id="capSlot">缺口</div>
            <div class="captcha-piece" id="capPiece">确认</div>
          </div>
          <div class="captcha-track" id="capTrack">
            <span>按住滑块向右拖动 →</span>
            <div class="captcha-handle" id="capHandle">»</div>
          </div>
        `;
        card.addEventListener("click", (e) => e.stopPropagation());
        api.content.appendChild(card);

        const arena = card.querySelector("#capArena");
        const slot = card.querySelector("#capSlot");
        const piece = card.querySelector("#capPiece");
        const track = card.querySelector("#capTrack");
        const handle = card.querySelector("#capHandle");
        const status = card.querySelector("#capStatus");

        let slotPct = 0.68;
        let dodgedOnce = false;
        let locked = false;
        let dragging = false;
        let currentRatio = 0;

        function layoutPositions() {
          const maxPieceX = Math.max(40, arena.clientWidth - 84);
          slot.style.left = Math.round(12 + maxPieceX * slotPct) + "px";
          piece.style.left = Math.round(12 + maxPieceX * currentRatio) + "px";
          const maxHandleX = Math.max(20, track.clientWidth - 60);
          handle.style.left = Math.round(4 + maxHandleX * currentRatio) + "px";
        }
        requestAnimationFrame(layoutPositions);

        handle.addEventListener("pointerdown", (e) => {
          if (locked) return;
          e.stopPropagation();
          dragging = true;
          handle.setPointerCapture(e.pointerId);
        });

        handle.addEventListener("pointermove", (e) => {
          if (!dragging || locked) return;
          const tr = track.getBoundingClientRect();
          currentRatio = clamp((e.clientX - tr.left - 28) / Math.max(40, tr.width - 60), 0, 1);
          layoutPositions();

          if (!dodgedOnce && Math.abs(currentRatio - slotPct) < 0.09) {
            dodgedOnce = true;
            slotPct = slotPct > 0.55 ? 0.34 : 0.78;
            api.audio.dodge();
            api.narrate("哈哈差点就被你拼上了！缺口自己搬家了，再追一次！", "😜");
            status.textContent = "缺口跑啦!";
            layoutPositions();
          }
        });

        const finishSlide = () => {
          if (!dragging || locked) return;
          dragging = false;
          if (Math.abs(currentRatio - slotPct) < 0.08) {
            locked = true;
            currentRatio = slotPct;
            layoutPositions();
            piece.classList.add("locked");
            status.textContent = "验证通过，快点确认!";
            status.style.color = "#16a34a";
            api.audio.pop();
            api.narrate("验证通过！现在点一下那个变绿的「确认」方块吧！", "😎");
          } else {
            api.audio.miss();
            status.textContent = "差一点，再对准点";
          }
        };
        handle.addEventListener("pointerup", finishSlide);
        handle.addEventListener("pointercancel", finishSlide);

        piece.addEventListener("click", (e) => {
          e.stopPropagation();
          const c = btnCenter(piece, api.stage);
          if (!locked) {
            api.addMiss("还没拼进虚线缺口呢，先拉下面的滑块！", c.x, c.y, "先拼好!");
          } else {
            api.win("高难度反人类验证码轻松拿下！", c.x, c.y);
          }
        });
      }
    },

    // 12. 红绿灯拆弹
    {
      id: "traffic",
      name: "红绿灯拆弹",
      hints: [
        "看上方的信号灯节奏：红灯停，黄灯准备，绿灯亮起时立刻点击！",
        "偶尔黄灯后会虚晃一枪变回红灯，确认按钮变绿再出手。"
      ],
      setup(api) {
        api.narrate("第 12 关：拆弹时刻！只有绿灯亮起变成「确认！」时才能点，闯红灯会扣分！", "🚦");
        const box = document.createElement("div");
        box.className = "traffic-box";
        box.innerHTML = `<div class="tl-lamp on-red" id="tlR"></div><div class="tl-lamp" id="tlY"></div><div class="tl-lamp" id="tlG"></div>`;
        api.content.appendChild(box);

        const rLamp = box.querySelector("#tlR");
        const yLamp = box.querySelector("#tlY");
        const gLamp = box.querySelector("#tlG");

        const btn = document.createElement("button");
        btn.className = "target-btn";
        btn.textContent = "红灯别点！";
        btn.style.left = Math.round(api.sw() * 0.5 - 76) + "px";
        btn.style.top = Math.round(api.sh() * 0.48) + "px";
        api.content.appendChild(btn);

        let state = "red"; // red | yellow | green
        let alive = true;
        let timerId = null;

        function setLight(next) {
          state = next;
          rLamp.className = "tl-lamp" + (next === "red" ? " on-red" : "");
          yLamp.className = "tl-lamp" + (next === "yellow" ? " on-yellow" : "");
          gLamp.className = "tl-lamp" + (next === "green" ? " on-green" : "");
          if (next === "green") {
            btn.className = "target-btn green";
            btn.textContent = "确认！（快点）";
            api.audio.tick();
          } else if (next === "yellow") {
            btn.className = "target-btn yellow";
            btn.textContent = "准备…别急…";
          } else {
            btn.className = "target-btn";
            btn.textContent = "红灯别点！";
          }
        }

        function scheduleNext() {
          if (!alive) return;
          let delay = 750;
          if (state === "red") {
            delay = 700 + Math.random() * 500;
            timerId = setTimeout(() => { setLight("yellow"); scheduleNext(); }, delay);
          } else if (state === "yellow") {
            delay = 360 + Math.random() * 200;
            const fakeout = Math.random() < 0.25;
            timerId = setTimeout(() => {
              setLight(fakeout ? "red" : "green");
              scheduleNext();
            }, delay);
          } else {
            delay = 580 + Math.random() * 240;
            timerId = setTimeout(() => { setLight("red"); scheduleNext(); }, delay);
          }
        }
        setLight("red");
        scheduleNext();
        api.addCleanup(() => { alive = false; clearTimeout(timerId); });

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const c = btnCenter(btn, api.stage);
          if (state === "green") {
            api.win("卡点精准，剪断绿线成功拆弹！", c.x, c.y);
          } else {
            api.addMiss(state === "yellow" ? "抢跑啦！黄灯不算绿灯！" : "闯红灯扣 12 分！等变绿再点！", c.x, c.y, "闯红灯!");
            clearTimeout(timerId);
            setLight("red");
            scheduleNext();
          }
        });
      }
    },

    // 13. 镜像幽灵指针（新关卡）
    {
      id: "mirror",
      name: "镜像幽灵指针",
      hints: [
        "右侧的「确认」按钮不吃你的真实点击，只认那个左右对称移动的幽灵小手 👆。",
        "把你的鼠标/手指移到左侧镜像对应的位置，让右侧的幽灵小手停在「确认」上再点一下！"
      ],
      setup(api) {
        api.narrate("第 13 关：右侧玻璃罩只认「镜像幽灵指针」的点击！用左侧操控它对准按钮。", "🪞");
        const divider = document.createElement("div");
        divider.className = "mirror-divider";
        api.content.appendChild(divider);

        const lblL = document.createElement("div");
        lblL.className = "mirror-zone-label";
        lblL.style.left = "14px";
        lblL.textContent = "👈 在这里操控";
        const lblR = document.createElement("div");
        lblR.className = "mirror-zone-label";
        lblR.style.right = "14px";
        lblR.textContent = "🪞 镜像区（仅幽灵手有效）";
        api.content.appendChild(lblL);
        api.content.appendChild(lblR);

        const btn = document.createElement("button");
        btn.className = "target-btn green";
        btn.textContent = "确认";
        const bx = Math.round(api.sw() * 0.64 + Math.random() * Math.max(20, api.sw() * 0.22 - 90));
        const by = Math.round(90 + Math.random() * Math.max(60, api.sh() - 170));
        btn.style.left = clamp(bx, api.sw() * 0.56, api.sw() - 110) + "px";
        btn.style.top = by + "px";
        api.content.appendChild(btn);

        const ghost = document.createElement("div");
        ghost.className = "ghost-cursor";
        ghost.textContent = "👆";
        ghost.style.left = Math.round(api.sw() * 0.75) + "px";
        ghost.style.top = Math.round(api.sh() * 0.5) + "px";
        api.content.appendChild(ghost);

        let gx = api.sw() * 0.75;
        let gy = api.sh() * 0.5;

        const updateGhost = (e) => {
          const r = api.stage.getBoundingClientRect();
          const mx = e.clientX - r.left;
          const my = e.clientY - r.top;
          gx = clamp(api.sw() - mx, 8, api.sw() - 8);
          gy = clamp(my, 8, api.sh() - 8);
          ghost.style.left = gx + "px";
          ghost.style.top = gy + "px";
        };

        const onStageClick = (e) => {
          updateGhost(e);
          const sr = api.stage.getBoundingClientRect();
          const br = btn.getBoundingClientRect();
          const bl = br.left - sr.left;
          const bt = br.top - sr.top;
          if (gx >= bl - 6 && gx <= bl + br.width + 6 && gy >= bt - 6 && gy <= bt + br.height + 6) {
            e.stopPropagation();
            api.win("左右互搏大成！隔空点穴成功！", gx, gy);
          } else if (e.target === btn) {
            e.stopPropagation();
            api.addMiss("直接点按钮无效！要用右侧的镜像幽灵手 👆 去点它！", bl + br.width / 2, bt, "隔着玻璃!");
          }
        };

        api.stage.addEventListener("pointermove", updateGhost);
        api.stage.addEventListener("pointerdown", updateGhost);
        api.content.addEventListener("click", onStageClick);
        api.addCleanup(() => {
          api.stage.removeEventListener("pointermove", updateGhost);
          api.stage.removeEventListener("pointerdown", updateGhost);
          api.content.removeEventListener("click", onStageClick);
        });
      }
    },

    // 14. 赖床的按钮（新关卡）
    {
      id: "wakeup",
      name: "赖床的按钮",
      hints: [
        "现在是深夜，按钮睡死过去了，点它只会让它赖床。",
        "按住左下角的太阳 ☀️，把它一路拖到舞台最上方升起，天亮它就醒了！"
      ],
      setup(api) {
        api.narrate("第 14 关：嘘… 天黑了，按钮正在呼呼大睡。想办法叫醒它上班！", "😴");
        const sky = document.createElement("div");
        sky.className = "sky-stage";
        sky.style.background = "linear-gradient(180deg, #0f172a 0%, #1e293b 100%)";
        api.content.appendChild(sky);

        const btn = document.createElement("button");
        btn.className = "target-btn gray";
        btn.textContent = "😴 确认 Zzz";
        btn.style.left = Math.round(api.sw() * 0.5 - 68) + "px";
        btn.style.top = Math.round(api.sh() * 0.52) + "px";
        sky.appendChild(btn);

        const zzz = document.createElement("div");
        zzz.className = "sleep-zzz";
        zzz.textContent = "Zzz...";
        zzz.style.left = Math.round(api.sw() * 0.5 + 48) + "px";
        zzz.style.top = Math.round(api.sh() * 0.44) + "px";
        sky.appendChild(zzz);

        const sun = document.createElement("div");
        sun.className = "sun-orb";
        sun.textContent = "☀️";
        let sx = 34;
        let sy = api.sh() - 88;
        sun.style.left = sx + "px";
        sun.style.top = sy + "px";
        sky.appendChild(sun);

        let awake = false;
        let dragging = false;
        let ox = 0;
        let oy = 0;

        const updateSky = () => {
          const progress = clamp(1 - (sy - 26) / Math.max(80, api.sh() - 120), 0, 1);
          if (progress < 0.5) {
            sky.style.background = `linear-gradient(180deg, #0f172a 0%, #312e81 ${Math.round(50 + progress * 80)}%, #f97316 140%)`;
          } else {
            sky.style.background = `linear-gradient(180deg, #38bdf8 0%, #bae6fd 65%, #fef9c3 100%)`;
          }
          if (!awake && progress >= 0.84) {
            awake = true;
            zzz.remove();
            btn.className = "target-btn green";
            btn.textContent = "😳 确认！（我醒了）";
            api.audio.rooster();
            api.fx.floatText(api.sw() * 0.5, api.sh() * 0.42, "喔喔喔！天亮啦！", "good");
            api.narrate("太阳升到头顶了！按钮一个激灵爬起来上班了，快点它！", "🌞");
          }
        };

        sun.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          dragging = true;
          sun.setPointerCapture(e.pointerId);
          ox = e.clientX - sun.offsetLeft;
          oy = e.clientY - sun.offsetTop;
        });
        sun.addEventListener("pointermove", (e) => {
          if (!dragging) return;
          sx = clamp(e.clientX - ox, 12, api.sw() - 76);
          sy = clamp(e.clientY - oy, 18, api.sh() - 76);
          sun.style.left = sx + "px";
          sun.style.top = sy + "px";
          updateSky();
        });
        const endDrag = () => { dragging = false; };
        sun.addEventListener("pointerup", endDrag);
        sun.addEventListener("pointercancel", endDrag);
        sun.addEventListener("click", (e) => e.stopPropagation());

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const c = btnCenter(btn, api.stage);
          if (!awake) {
            api.addMiss("按钮翻了个身嘟囔：「天还没亮，再睡五分钟…」", c.x, c.y, "Zzz...");
          } else {
            api.win("人工升太阳叫醒成功，早安打工人！", c.x, c.y);
          }
        });
      }
    },

    // 15. 俄罗斯套娃安全盒（新关卡）
    {
      id: "matryoshka",
      name: "过度包装安全盒",
      hints: [
        "先点大礼盒拆开外包装，再把里面的 3 个安全开关全部打开。",
        "「非机器人」开关需要连续确认两次，全部变绿后黄金「确认」就会弹出来！"
      ],
      setup(api) {
        api.narrate("第 15 关：为了防止你误触，设计师给按钮加了三层过度包装。", "📦");
        const box = document.createElement("div");
        box.className = "panel-box";
        box.addEventListener("click", (e) => e.stopPropagation());
        api.content.appendChild(box);

        function renderStep1() {
          box.innerHTML = `
            <div style="font-weight:900;font-size:15px;">🔒 第 1 层：防误触外壳</div>
            <button class="target-btn yellow static-btn" id="openShell">🎁 拆开按钮礼盒</button>
          `;
          box.querySelector("#openShell").addEventListener("click", () => {
            api.audio.pop();
            api.narrate("拆开了外壳！里面还有一套「安全点火开关」…", "😅");
            renderStep2();
          });
        }

        function renderStep2() {
          const state = { power: false, safety: false, human: 0 };
          box.innerHTML = `
            <div style="font-weight:900;font-size:15px;">⚙️ 第 2 层：全部打开才能释放按钮</div>
            <div class="switch-row">
              <button class="toggle-chip" id="sw1">⚡ 接通电源</button>
              <button class="toggle-chip" id="sw2">🔓 解除保险</button>
              <button class="toggle-chip" id="sw3">🤖 我不是机器人</button>
            </div>
            <div id="finalSlot" style="min-height:48px;display:flex;align-items:center;justify-content:center;color:#64748b;font-size:12px;font-weight:700;">等待 3 个开关全部亮绿…</div>
          `;
          const sw1 = box.querySelector("#sw1");
          const sw2 = box.querySelector("#sw2");
          const sw3 = box.querySelector("#sw3");
          const slot = box.querySelector("#finalSlot");

          function checkAll() {
            if (state.power && state.safety && state.human >= 2) {
              api.audio.win();
              api.narrate("所有保险已解除！黄金「确认」按钮现身了！", "✨");
              slot.innerHTML = `<button class="target-btn green static-btn" id="realConfirm">✨ 确认</button>`;
              const btn = slot.querySelector("#realConfirm");
              btn.addEventListener("click", () => {
                const c = btnCenter(btn, api.stage);
                api.win("层层拆包成功！设计师流下了感动的泪水！", c.x, c.y);
              });
            }
          }

          sw1.addEventListener("click", () => {
            state.power = true;
            sw1.classList.add("on");
            sw1.textContent = "⚡ 已通电";
            api.audio.click();
            checkAll();
          });
          sw2.addEventListener("click", () => {
            state.safety = true;
            sw2.classList.add("on");
            sw2.textContent = "🔓 已解锁";
            api.audio.click();
            checkAll();
          });
          sw3.addEventListener("click", () => {
            state.human++;
            api.audio.click();
            if (state.human === 1) {
              sw3.textContent = "🤨 你确定不是？再点一次";
              api.narrate("系统怀疑你在敷衍它，再点一次证明你是人类！", "🤨");
            } else {
              sw3.classList.add("on");
              sw3.textContent = "✅ 真人类认证";
              checkAll();
            }
          });
        }

        renderStep1();
      }
    },

    // 16. 冰封按钮（新关卡）
    {
      id: "ice",
      name: "冰封按钮",
      hints: [
        "按钮被冻在厚厚的冰块里，硬点是点不动的。",
        "按住左下角的小火苗 🔥，把它拖到冰块上方持续烘烤，等冰块完全融化就能点到按钮！"
      ],
      setup(api) {
        api.narrate("第 16 关：按钮被速冻在冰块里了！用舞台上的小火苗把它融化吧。", "🧊");
        const cx = Math.round(api.sw() * 0.52);
        const cy = Math.round(api.sh() * 0.44);

        const wrap = document.createElement("div");
        wrap.className = "ice-wrap";
        wrap.style.left = clamp(cx - 72, 20, api.sw() - 160) + "px";
        wrap.style.top = clamp(cy - 34, 24, api.sh() - 110) + "px";
        wrap.innerHTML = `
          <button class="target-btn green static-btn" id="iceBtn">确认</button>
          <div class="ice-shell" id="iceShell">🧊 冰封中 100%</div>
        `;
        api.content.appendChild(wrap);

        const btn = wrap.querySelector("#iceBtn");
        const shell = wrap.querySelector("#iceShell");

        const flame = document.createElement("div");
        flame.className = "flame-orb";
        flame.textContent = "🔥";
        let fx = 36;
        let fy = api.sh() - 92;
        flame.style.left = fx + "px";
        flame.style.top = fy + "px";
        api.content.appendChild(flame);

        let icePct = 100;
        let melted = false;
        let dragging = false;
        let ox = 0;
        let oy = 0;
        let lastSizzle = 0;

        flame.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          dragging = true;
          flame.setPointerCapture(e.pointerId);
          ox = e.clientX - flame.offsetLeft;
          oy = e.clientY - flame.offsetTop;
        });
        flame.addEventListener("pointermove", (e) => {
          if (!dragging) return;
          fx = clamp(e.clientX - ox, 8, api.sw() - 68);
          fy = clamp(e.clientY - oy, 8, api.sh() - 68);
          flame.style.left = fx + "px";
          flame.style.top = fy + "px";
        });
        const stopFlame = () => { dragging = false; };
        flame.addEventListener("pointerup", stopFlame);
        flame.addEventListener("pointercancel", stopFlame);
        flame.addEventListener("click", (e) => e.stopPropagation());

        const meltIv = setInterval(() => {
          if (melted) return;
          const ic = btnCenter(wrap, api.stage);
          const fc = btnCenter(flame, api.stage);
          const dist = Math.hypot(ic.x - fc.x, ic.y - fc.y);
          if (dist < 88) {
            icePct = Math.max(0, icePct - 4.5);
            shell.style.opacity = Math.max(0.18, icePct / 100).toFixed(2);
            shell.textContent = `🧊 融化中 ${Math.ceil(icePct)}%`;
            const now = performance.now();
            if (now - lastSizzle > 260) {
              api.audio.sizzle();
              api.fx.floatText(ic.x + (Math.random() - 0.5) * 34, ic.y - 24, "💧", "good");
              lastSizzle = now;
            }
            if (icePct <= 0) {
              melted = true;
              shell.remove();
              api.audio.pop();
              api.unlock("ice_melter");
              api.narrate("冰块完全融化啦！瑟瑟发抖的「确认」按钮现身了，快点它！", "🔥");
            }
          }
        }, 70);
        api.addCleanup(() => clearInterval(meltIv));

        shell.addEventListener("click", (e) => {
          e.stopPropagation();
          const c = btnCenter(wrap, api.stage);
          api.addMiss("邦邦硬！拖左下角的小火苗 🔥 过来烤化冰块！", c.x, c.y, "冻住了!");
        });

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const c = btnCenter(btn, api.stage);
          if (!melted) {
            api.addMiss("还冻在冰块里呢，先用小火苗融化它！", c.x, c.y, "太硬了!");
          } else {
            api.win("破冰解救成功！温暖人心！", c.x, c.y);
          }
        });
      }
    },

    // 17. 按钮躲进输入框（新关卡）
    {
      id: "input_trap",
      name: "按钮躲进命令行",
      hints: [
        "系统找不到按钮，需要你亲手把它「打」出来。",
        "在输入框里输入「确认」（或直接依次点击下方的快捷字块「确」「认」），按钮就会弹出来！"
      ],
      setup(api) {
        api.narrate("第 17 关：按钮逃进了系统命令行！输入它的真名把它召唤出来吧。", "⌨️");
        const card = document.createElement("div");
        card.className = "terminal-card";
        card.innerHTML = `
          <div class="term-head"><span>● ● ●</span><span>BUTTON_SUMMONER v2.0</span></div>
          <div class="term-body">
            <div class="term-line">&gt; 请输入要召唤的按钮名称：</div>
            <div class="term-input-row">
              <input type="text" id="termInput" class="term-input" placeholder="输入「确认」…" autocomplete="off" />
              <button class="mini" id="termSearch">召唤</button>
            </div>
            <div class="term-chips">
              <span style="font-size:11px;color:#94a3b8;font-weight:700;">快捷输入：</span>
              <button class="mini term-key" data-ch="确">确</button>
              <button class="mini term-key" data-ch="认">认</button>
              <button class="mini term-key" data-ch="清">清空</button>
            </div>
            <div class="term-out" id="termOut">等待指令输入…</div>
          </div>
        `;
        card.addEventListener("click", (e) => e.stopPropagation());
        api.content.appendChild(card);

        const input = card.querySelector("#termInput");
        const out = card.querySelector("#termOut");
        const searchBtn = card.querySelector("#termSearch");
        let summoned = false;

        function checkSummon() {
          if (summoned) return;
          if (input.value.trim().includes("确认")) {
            summoned = true;
            api.audio.pop();
            api.narrate("召唤成功！「确认」按钮被迫从终端里钻出来了，快点它！", "✨");
            out.innerHTML = `<button class="target-btn green static-btn" id="summonedBtn">✨ 确认</button>`;
            out.querySelector("#summonedBtn").addEventListener("click", (e) => {
              e.stopPropagation();
              const c = btnCenter(e.currentTarget, api.stage);
              api.win("言出法随！键盘侠召唤术大成功！", c.x, c.y);
            });
          }
        }

        input.addEventListener("input", checkSummon);
        searchBtn.addEventListener("click", () => {
          checkSummon();
          if (!summoned) {
            const c = btnCenter(searchBtn, api.stage);
            api.addMiss("终端提示：查无此钮！请输入两个字「确认」。", c.x, c.y, "查无此钮!");
          }
        });

        card.querySelectorAll(".term-key").forEach((k) => {
          k.addEventListener("click", () => {
            const ch = k.getAttribute("data-ch");
            api.audio.click();
            if (ch === "清") {
              input.value = "";
            } else {
              input.value += ch;
              checkSummon();
            }
          });
        });
      }
    },

    // 18. 磁铁排斥术（新关卡）
    {
      id: "magnet",
      name: "磁铁同极排斥",
      hints: [
        "按钮是 N 极磁铁，你的光标默认也是 N 极，所以同极相斥越追越远。",
        "点击左下角的磁极切换开关，把光标切换成「S 极（吸引）」，按钮就会乖乖自己飞过来！"
      ],
      setup(api) {
        api.narrate("第 18 关：物理法则生效！按钮和你的光标都是 N 极磁铁，同极疯狂相斥！", "🧲");
        const btn = document.createElement("button");
        btn.className = "target-btn";
        btn.textContent = "🧲 N 确认";
        let x = Math.round(api.sw() * 0.5 - 56);
        let y = Math.round(api.sh() * 0.36);
        btn.style.left = x + "px";
        btn.style.top = y + "px";
        api.content.appendChild(btn);

        let cursorPole = "N"; // N repels, S attracts
        let usedAttract = false;

        const swBox = document.createElement("div");
        swBox.className = "pump-station";
        swBox.innerHTML = `<button class="mini" id="poleBtn">🧲 光标磁极：[N极 · 排斥]</button>`;
        swBox.addEventListener("click", (e) => e.stopPropagation());
        api.content.appendChild(swBox);

        const poleBtn = swBox.querySelector("#poleBtn");
        poleBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          cursorPole = cursorPole === "N" ? "S" : "N";
          if (cursorPole === "S") {
            usedAttract = true;
            poleBtn.textContent = "🧲 光标磁极：[S极 · 吸引]";
            poleBtn.style.background = "#bbf7d0";
            api.audio.magnet(true);
            api.narrate("磁极已翻转成 S 极！现在移动光标，按钮会自己吸过来！", "🤩");
          } else {
            poleBtn.textContent = "🧲 光标磁极：[N极 · 排斥]";
            poleBtn.style.background = "#fff";
            api.audio.magnet(false);
          }
        });

        const onMove = (e) => {
          const r = api.stage.getBoundingClientRect();
          const mx = e.clientX - r.left;
          const my = e.clientY - r.top;
          const bx = x + btn.offsetWidth / 2;
          const by = y + btn.offsetHeight / 2;
          const dx = bx - mx;
          const dy = by - my;
          const d = Math.hypot(dx, dy);
          if (cursorPole === "N" && d < 155 && d > 1) {
            x = clamp(x + (dx / d) * 46, 12, api.sw() - btn.offsetWidth - 12);
            y = clamp(y + (dy / d) * 46, 12, api.sh() - btn.offsetHeight - 66);
            btn.style.left = x + "px";
            btn.style.top = y + "px";
          } else if (cursorPole === "S" && d > 8 && d < 280) {
            const pull = Math.min(26, d * 0.25);
            x = clamp(x - (dx / d) * pull, 12, api.sw() - btn.offsetWidth - 12);
            y = clamp(y - (dy / d) * pull, 12, api.sh() - btn.offsetHeight - 66);
            btn.style.left = x + "px";
            btn.style.top = y + "px";
          }
        };
        api.stage.addEventListener("pointermove", onMove);
        api.addCleanup(() => api.stage.removeEventListener("pointermove", onMove));

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (usedAttract) api.unlock("magnet_master");
          const c = btnCenter(btn, api.stage);
          api.win("异性相吸！法拉第含泪点赞！", c.x, c.y);
        });
      }
    },

    // 19. 123 木头人（新关卡）
    {
      id: "freeze_tag",
      name: "123 木头人",
      hints: [
        "上方大眼睛警卫闭眼（绿色）时，迅速把光标移向「确认」按钮并点击。",
        "警卫睁眼扫描（红色）时千万别移动鼠标/手指，否则按钮会瞬间逃回角落！"
      ],
      setup(api) {
        api.narrate("第 19 关：123 木头人！警卫转头闭眼时靠近按钮，睁眼扫描时千万别动！", "👁️");

        const guard = document.createElement("div");
        guard.className = "guard-banner safe";
        guard.textContent = "🙈 警卫背过身了（快移动！）";
        api.content.appendChild(guard);

        const btn = document.createElement("button");
        btn.className = "target-btn green";
        btn.textContent = "确认";
        let corner = 0;
        const corners = [
          () => ({ x: api.sw() - 120, y: Math.round(api.sh() * 0.68) }),
          () => ({ x: 24, y: Math.round(api.sh() * 0.68) }),
          () => ({ x: api.sw() - 120, y: 88 })
        ];
        function placeCorner() {
          const p = corners[corner % corners.length]();
          btn.style.left = p.x + "px";
          btn.style.top = p.y + "px";
        }
        placeCorner();
        api.content.appendChild(btn);

        let watching = false;
        let caughtCount = 0;
        let alive = true;
        let timerId = null;
        let lastMoveTime = 0;
        let watchStartedAt = 0;

        function toggleWatch() {
          if (!alive) return;
          watching = !watching;
          if (watching) {
            watchStartedAt = performance.now();
            guard.className = "guard-banner danger";
            guard.textContent = "👁️ 警卫正在扫描！别动！";
            api.audio.tick();
          } else {
            guard.className = "guard-banner safe";
            guard.textContent = "🙈 警卫没在看（快靠近！）";
          }
          const delay = watching ? (1100 + Math.random() * 650) : (1250 + Math.random() * 700);
          timerId = setTimeout(toggleWatch, delay);
        }
        timerId = setTimeout(toggleWatch, 1300);

        const onMove = (e) => {
          const now = performance.now();
          if (watching && now - watchStartedAt > 260 && now - lastMoveTime > 650) {
            lastMoveTime = now;
            caughtCount++;
            corner++;
            placeCorner();
            const r = api.stage.getBoundingClientRect();
            api.audio.alarm();
            api.addMiss("抓到你动啦！按钮趁机瞬移逃跑了！", e.clientX - r.left, e.clientY - r.top, "抓到你了!");
          }
        };
        api.stage.addEventListener("pointermove", onMove);
        api.addCleanup(() => {
          alive = false;
          clearTimeout(timerId);
          api.stage.removeEventListener("pointermove", onMove);
        });

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (caughtCount === 0) api.unlock("red_light_pro");
          const c = btnCenter(btn, api.stage);
          api.win("潜行大师！木头人全场零破绽！", c.x, c.y);
        });
      }
    },

    // 20. 音量太小听不见（新关卡）
    {
      id: "whisper",
      name: "音量太小听不见",
      hints: [
        "按钮被静音锁住了，而且音量滑块松手就会往下滑。",
        "先取消勾选「静音锁定」，再把音量滑块一路拉到 90% 以上，等按钮变大喊出「确认！！！」立刻点它！"
      ],
      setup(api) {
        api.narrate("第 20 关：按钮声音太小听不见你的点击！解除静音并把音量拉满！", "🔇");
        const card = document.createElement("div");
        card.className = "panel-box";
        card.innerHTML = `
          <div style="font-weight:900;font-size:15px;" id="volHead">🔇 当前按钮音量：0%</div>
          <label class="tos-check"><input type="checkbox" id="muteLock" checked /> 🔒 静音锁定（开启中）</label>
          <input type="range" id="volRange" min="0" max="100" value="0" class="vol-slider" disabled />
          <div style="min-height:54px;display:flex;align-items:center;justify-content:center;">
            <button class="target-btn gray static-btn" id="volBtn" style="transform:scale(0.75)">确认 (听不见)</button>
          </div>
        `;
        card.addEventListener("click", (e) => e.stopPropagation());
        api.content.appendChild(card);

        const head = card.querySelector("#volHead");
        const muteLock = card.querySelector("#muteLock");
        const slider = card.querySelector("#volRange");
        const btn = card.querySelector("#volBtn");

        let ready = false;
        let holding = false;

        function syncUI() {
          const val = Number(slider.value);
          head.textContent = (val === 0 ? "🔇" : val < 90 ? "🔉" : "🔊") + ` 当前按钮音量：${val}%`;
          if (val >= 90) {
            ready = true;
            btn.className = "target-btn green static-btn";
            btn.textContent = "🔊 确认！！！";
            btn.style.transform = "scale(1.12)";
          } else {
            ready = false;
            btn.className = "target-btn gray static-btn";
            btn.textContent = val > 40 ? "确认 (再大声点)" : "确认 (听不见)";
            btn.style.transform = `scale(${(0.75 + (val / 100) * 0.25).toFixed(2)})`;
          }
        }

        muteLock.addEventListener("change", () => {
          slider.disabled = muteLock.checked;
          api.audio.click();
          if (!muteLock.checked) {
            api.narrate("静音锁定解除了！快把音量滑块拉满（小心它会偷偷滑回去）！", "🔊");
          } else {
            slider.value = "0";
            syncUI();
          }
        });

        slider.addEventListener("pointerdown", () => { holding = true; });
        slider.addEventListener("pointerup", () => { holding = false; });
        slider.addEventListener("input", syncUI);

        const decayIv = setInterval(() => {
          if (!holding && !muteLock.checked && Number(slider.value) > 0 && Number(slider.value) < 95) {
            slider.value = String(Math.max(0, Number(slider.value) - 5));
            syncUI();
          }
        }, 180);
        api.addCleanup(() => clearInterval(decayIv));

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const c = btnCenter(btn, api.stage);
          if (!ready) {
            api.addMiss("喂？听不见！先把静音勾掉，再把音量拉到 90% 以上！", c.x, c.y, "听不见!");
          } else {
            api.win("震耳欲聋！全场都听见你点确认了！", c.x, c.y);
          }
        });
      }
    },

    // 21. 假装 404 页面（新关卡）
    {
      id: "fake404",
      name: "假装 404 崩溃",
      hints: [
        "这只是按钮伪装出来的假 404 页面，刷新按钮是没用的。",
        "试着猛点那个巨大的「404」大字 3 次，把假牌子敲碎，藏在后面的真按钮就会掉出来！"
      ],
      setup(api) {
        api.narrate("第 21 关：糟糕！页面 404 了，按钮不见了？！等等…真的崩溃了吗？", "💀");
        const box = document.createElement("div");
        box.className = "fake404-wrap";
        box.innerHTML = `
          <div class="fake404-code" id="code404" title="总觉得这几个字后面藏了东西…">404</div>
          <div class="fake404-sub">Not Found · 确认按钮已离家出走</div>
          <button class="mini" id="fakeRefresh">↻ 刷新页面</button>
          <div id="dropSlot" style="min-height:54px;display:flex;align-items:center;justify-content:center;"></div>
        `;
        box.addEventListener("click", (e) => e.stopPropagation());
        api.content.appendChild(box);

        const codeEl = box.querySelector("#code404");
        const refreshBtn = box.querySelector("#fakeRefresh");
        const dropSlot = box.querySelector("#dropSlot");
        let hits = 0;
        let broken = false;

        refreshBtn.addEventListener("click", () => {
          const c = btnCenter(refreshBtn, api.stage);
          api.addMiss("刷新也没用！仔细看看上面那个超大号「404」，是不是有点可疑？", c.x, c.y, "刷新无效!");
        });

        codeEl.addEventListener("click", () => {
          if (broken) return;
          hits++;
          const c = btnCenter(codeEl, api.stage);
          api.audio.glassCrack();
          api.fx.shake();
          if (hits === 1) {
            codeEl.style.transform = "rotate(-4deg)";
            api.fx.floatText(c.x, c.y - 10, "咔嚓！松动了！", "hit");
            api.narrate("哎哟！404 牌子晃了一下，再敲两下试试！", "😲");
          } else if (hits === 2) {
            codeEl.style.transform = "rotate(7deg) scale(0.95)";
            api.fx.floatText(c.x, c.y - 10, "裂开了！再敲一下！", "hit");
          } else {
            broken = true;
            codeEl.textContent = "💥 200 OK";
            codeEl.style.transform = "rotate(0deg)";
            codeEl.style.color = "var(--green)";
            api.unlock("fourth_wall");
            api.narrate("假 404 牌子被你砸碎了！按钮灰头土脸地掉了出来！", "😂");
            dropSlot.innerHTML = `<button class="target-btn green static-btn" id="real404Btn">确认</button>`;
            dropSlot.querySelector("#real404Btn").addEventListener("click", (e) => {
              const bc = btnCenter(e.currentTarget, api.stage);
              api.win("打破第四面墙！休想用 404 糊弄我！", bc.x, bc.y);
            });
          }
        });
      }
    },

    // 22. 终极 Boss 战：按钮之王
    {
      id: "boss",
      name: "终极 Boss · 按钮之王",
      hints: [
        "Boss 有 8 点血条，分三个阶段：一阶段瞬移，二阶段召唤假分身，三阶段狂暴抖动。",
        "二阶段只点头上戴着皇冠 👑 的真身！三阶段稳住准星完成最后两击即可通关！"
      ],
      setup(api) {
        const MAX_HP = 8;
        let hp = MAX_HP;
        api.narrate("第 22 关（最终关）：按钮彻底怒了！它戴上皇冠化身【按钮之王】，连续命中 8 次击败它！", "👑");

        const hud = document.createElement("div");
        hud.className = "boss-hud";
        hud.innerHTML = `
          <div class="boss-meta">
            <span id="bossPhase">阶段一 · 傲慢瞬移</span>
            <span id="bossHpText">HP ${MAX_HP} / ${MAX_HP}</span>
          </div>
          <div class="hp-bar"><div class="hp-fill" id="bossHpFill" style="width:100%"></div></div>
        `;
        api.content.appendChild(hud);

        const phaseEl = hud.querySelector("#bossPhase");
        const hpText = hud.querySelector("#bossHpText");
        const hpFill = hud.querySelector("#bossHpFill");

        const boss = document.createElement("button");
        boss.className = "target-btn";
        boss.textContent = "👑 确认";
        api.fx.attachEyes(boss);
        let bx = Math.round(api.sw() * 0.5 - 64);
        let by = Math.round(api.sh() * 0.5);
        boss.style.left = bx + "px";
        boss.style.top = by + "px";
        boss.style.zIndex = "8";
        api.content.appendChild(boss);

        let clones = [];
        function clearClones() {
          clones.forEach((c) => c.remove());
          clones = [];
        }

        function randomPos(padTop) {
          return {
            x: Math.round(clamp(20 + Math.random() * (api.sw() - 165), 16, api.sw() - 140)),
            y: Math.round(clamp((padTop || 78) + Math.random() * (api.sh() - 150), 74, api.sh() - 72))
          };
        }

        function spawnClones(count) {
          clearClones();
          for (let i = 0; i < count; i++) {
            const cl = document.createElement("button");
            cl.className = "target-btn boss-clone";
            cl.textContent = i === 0 ? "假确认" : "确以";
            const p = randomPos(80);
            cl.style.left = p.x + "px";
            cl.style.top = p.y + "px";
            cl.style.zIndex = "7";
            cl.addEventListener("click", (e) => {
              e.stopPropagation();
              const c = btnCenter(cl, api.stage);
              api.addMiss("打到分身啦！认准戴皇冠 👑 的真身！", c.x, c.y, "烟雾分身!");
              cl.remove();
            });
            api.content.appendChild(cl);
            clones.push(cl);
          }
        }

        const taunts = [
          "哼，只是擦伤而已！",
          "你手速怎么这么快？！",
          "出来吧，影分身之术！",
          "别打了！我可是按钮之王！",
          "竟然能看穿我的分身？！",
          "警告！进入最终狂暴形态！！",
          "最后一点血了，求放过…！"
        ];

        const onMove = (e) => {
          if (hp > 2) return;
          // Phase 3 gentle micro-dodge so it's thrilling yet beatable
          const r = api.stage.getBoundingClientRect();
          const mx = e.clientX - r.left;
          const my = e.clientY - r.top;
          const cx = bx + boss.offsetWidth / 2;
          const cy = by + boss.offsetHeight / 2;
          const dx = cx - mx;
          const dy = cy - my;
          const d = Math.hypot(dx, dy);
          if (d < 82 && d > 1) {
            bx = clamp(bx + (dx / d) * 18, 14, api.sw() - boss.offsetWidth - 14);
            by = clamp(by + (dy / d) * 18, 76, api.sh() - boss.offsetHeight - 14);
            boss.style.left = bx + "px";
            boss.style.top = by + "px";
          }
        };
        api.stage.addEventListener("pointermove", onMove);
        api.addCleanup(() => {
          clearClones();
          api.stage.removeEventListener("pointermove", onMove);
        });

        boss.addEventListener("click", (e) => {
          e.stopPropagation();
          const c = btnCenter(boss, api.stage);
          hp--;
          hpFill.style.width = (hp / MAX_HP) * 100 + "%";
          hpText.textContent = `HP ${hp} / ${MAX_HP}`;
          api.fx.floatText(c.x, c.y - 16, "-1 HP!", "hit");
          api.fx.shake();

          if (hp <= 0) {
            clearClones();
            boss.classList.remove("boss-rage");
            boss.classList.add("green");
            boss.textContent = "🏳️ 我认输！";
            api.unlock("boss_slayer");
            api.fx.confetti(c.x, c.y, 48);
            api.win("按钮之王举白旗投降！你征服了全部 22 关！", c.x, c.y);
            return;
          }

          api.audio.bossHit(MAX_HP - hp);
          const taunt = taunts[MAX_HP - hp - 1] || "别点我！";
          api.narrate(`按钮之王：「${taunt}」`, hp <= 2 ? "🤬" : "😤");

          const np = randomPos(78);
          bx = np.x;
          by = np.y;
          boss.style.left = bx + "px";
          boss.style.top = by + "px";

          if (hp === 5) {
            phaseEl.textContent = "阶段二 · 影分身乱舞";
            api.audio.bossRoar();
            spawnClones(2);
          } else if (hp > 2 && hp < 5) {
            spawnClones(2);
          } else if (hp === 2) {
            clearClones();
            phaseEl.textContent = "阶段三 · 终极狂暴！";
            boss.classList.add("boss-rage");
            api.audio.bossRoar();
          }
        });
      }
    }
  ];
})(window);
