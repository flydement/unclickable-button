(function (root) {
  "use strict";

  const NS = (root.Unclickable = root.Unclickable || {});
  const COLORS = ["#ff5c35", "#fde047", "#2563eb", "#16a34a", "#ec4899", "#7c3aed"];

  function getLayers() {
    return {
      stage: document.getElementById("stage"),
      fxLayer: document.getElementById("fxLayer")
    };
  }

  NS.FX = {
    floatText(x, y, text, variant) {
      const { fxLayer } = getLayers();
      if (!fxLayer) return;
      const el = document.createElement("div");
      el.className = "fx-float" + (variant ? " " + variant : "");
      el.textContent = text;
      el.style.left = Math.max(48, Math.min(fxLayer.clientWidth - 48, x)) + "px";
      el.style.top = Math.max(24, Math.min(fxLayer.clientHeight - 24, y)) + "px";
      fxLayer.appendChild(el);
      setTimeout(() => el.remove(), 880);
    },

    ripple(x, y) {
      const { fxLayer } = getLayers();
      if (!fxLayer) return;
      const el = document.createElement("div");
      el.className = "fx-ripple";
      el.style.left = x + "px";
      el.style.top = y + "px";
      fxLayer.appendChild(el);
      setTimeout(() => el.remove(), 480);
    },

    confetti(cx, cy, count) {
      const { fxLayer } = getLayers();
      if (!fxLayer) return;
      const total = count || 26;
      const particles = [];
      for (let i = 0; i < total; i++) {
        const p = document.createElement("div");
        p.className = "fx-confetti";
        p.style.background = COLORS[i % COLORS.length];
        const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.4;
        const speed = 110 + Math.random() * 210;
        const item = {
          el: p,
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 90,
          rot: Math.random() * 360,
          vrot: (Math.random() - 0.5) * 540,
          life: 0.75 + Math.random() * 0.45
        };
        p.style.left = cx + "px";
        p.style.top = cy + "px";
        fxLayer.appendChild(p);
        particles.push(item);
      }

      let last = performance.now();
      let elapsed = 0;
      function tick(ts) {
        const dt = Math.min(0.04, (ts - last) / 1000);
        last = ts;
        elapsed += dt;
        let alive = 0;
        for (let i = 0; i < particles.length; i++) {
          const it = particles[i];
          if (elapsed >= it.life) {
            it.el.remove();
            continue;
          }
          alive++;
          it.vy += 480 * dt;
          it.x += it.vx * dt;
          it.y += it.vy * dt;
          it.rot += it.vrot * dt;
          const alpha = Math.max(0, 1 - elapsed / it.life);
          it.el.style.left = it.x + "px";
          it.el.style.top = it.y + "px";
          it.el.style.opacity = alpha.toFixed(2);
          it.el.style.transform = `rotate(${it.rot.toFixed(0)}deg)`;
        }
        if (alive > 0) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    },

    shake() {
      const { stage } = getLayers();
      if (!stage) return;
      stage.classList.remove("shake");
      void stage.offsetWidth;
      stage.classList.add("shake");
    },

    winFlash() {
      const { stage } = getLayers();
      if (!stage) return;
      stage.classList.remove("flash-win");
      void stage.offsetWidth;
      stage.classList.add("flash-win");
    },

    attachEyes(btn) {
      const wrap = document.createElement("span");
      wrap.className = "btn-eyes";
      wrap.innerHTML = `<span class="eye"><span class="pupil"></span></span><span class="eye"><span class="pupil"></span></span>`;
      btn.prepend(wrap);

      const sweat = document.createElement("span");
      sweat.className = "sweat-drop";
      sweat.textContent = "💦";
      btn.appendChild(sweat);

      const pupils = wrap.querySelectorAll(".pupil");
      return {
        lookAt(clientX, clientY, scared) {
          const rect = btn.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const ang = Math.atan2(clientY - cy, clientX - cx);
          const dist = scared ? 3.2 : 2.4;
          const ox = Math.cos(ang) * dist;
          const oy = Math.sin(ang) * dist;
          pupils.forEach((p) => {
            p.style.transform = `translate(calc(-50% + ${ox.toFixed(1)}px), calc(-50% + ${oy.toFixed(1)}px))`;
          });
          sweat.classList.toggle("show", !!scared);
        }
      };
    }
  };
})(window);
