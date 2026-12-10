/* =====================================================================
   研究者のたまご — interactions
   ===================================================================== */
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- nav: mobile toggle ---------- */
  const nav = document.querySelector(".nav");
  const toggle = document.querySelector(".nav__toggle");
  if (nav && toggle) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open);
    });
    nav.querySelectorAll(".nav__links a").forEach(a =>
      a.addEventListener("click", () => nav.classList.remove("is-open")));
  }

  /* ---------- JST clock ---------- */
  const clock = document.querySelector("[data-clock]");
  if (clock) {
    const fmt = new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    const tick = () => { clock.textContent = fmt.format(new Date()); };
    tick(); setInterval(tick, 1000);
  }

  /* ---------- reveal on scroll ---------- */
  const targets = document.querySelectorAll(".section-head, .split > *, .strip, .card, .board, .id-card, .route__wp, .pass, .profile > *, .frame--wide");
  if ("IntersectionObserver" in window && !reduced) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    targets.forEach((el, i) => {
      el.classList.add("reveal");
      el.style.transitionDelay = `${(i % 4) * 70}ms`;
      io.observe(el);
    });
  }

  /* ---------- HUD (home hero) ---------- */
  const tape = document.querySelector("[data-heading]");
  if (tape) {
    let html = "";
    for (let k = 0; k < 3; k++) for (let d = 0; d < 360; d += 10) html += `<span>${String(d).padStart(3, "0")}</span>`;
    tape.innerHTML = html;
    const mach = document.querySelector("[data-mach]");
    const alt = document.querySelector("[data-alt]");
    let t0 = performance.now();
    const hud = now => {
      const t = (now - t0) / 1000;
      const heading = 90 + Math.sin(t * 0.25) * 25;          // gently oscillating heading
      tape.style.transform = `translateX(${-(heading + 360) * 4 + tape.parentElement.clientWidth / 2 - 20}px)`;
      if (mach) mach.textContent = Math.round(250 + Math.sin(t * 0.7) * 3).toString();
      if (alt) alt.textContent = Math.round(35000 + Math.sin(t * 0.3) * 120).toString();
      if (!reduced) requestAnimationFrame(hud);
    };
    requestAnimationFrame(hud);
  }

  /* ---------- Kármán vortex street behind a circular cylinder ----------
     Kinematic model (not a CFD solve):
       uniform flow + doublet (cylinder) + wake velocity deficit
       + alternately shed Lamb–Oseen vortices advected downstream.
     Dye is released at the two separation points, so its streaklines roll up
     into the vortex street; dim tracers fill the rest of the field. */
  document.querySelectorAll("[data-flow]").forEach(canvas => flow(canvas, canvas.hasAttribute("data-flow-lite")));

  function flow(canvas, lite) {
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ST = 0.2;                       // Strouhal number
    let W, H, cyl, R, U, T, frame, tracers, dye, vortices, sign, visible = true, mobile;

    function layout() {
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mobile = W < 860;
      if (lite) { R = Math.max(12, Math.min(H * 0.075, 26)); cyl = { x: W * (mobile ? 0.3 : 0.52), y: H * 0.55 }; }
      else if (mobile) { R = Math.max(14, Math.min(W, H) * 0.055); cyl = { x: W * 0.14, y: H * 0.2 }; }
      else { R = Math.max(18, Math.min(Math.min(W, H) * 0.045, 46)); cyl = { x: W * 0.12, y: H * 0.26 }; }
      U = lite ? 1.9 : 2.2;                // free-stream speed [px/frame]
      T = (2 * R) / (ST * U);              // shedding period [frames]
      frame = 0; sign = 1; vortices = []; dye = [];
      const N = lite ? 220 : mobile ? 320 : 620;
      tracers = Array.from({ length: N }, () => spawnTracer(true));
      ctx.fillStyle = "#060a12"; ctx.fillRect(0, 0, W, H);
    }

    function spawnTracer(anywhere) {
      return { x: anywhere ? Math.random() * W : -5 - Math.random() * 40, y: Math.random() * H };
    }

    function shed() {
      // top vortex turns clockwise on screen (sign +1), bottom counter-clockwise (−1)
      vortices.push({ x: cyl.x + 1.1 * R, y: cyl.y - sign * 0.55 * R, s: sign, age: 0 });
      sign = -sign;
    }

    function stepVortices() {
      for (const v of vortices) {
        v.age++;
        const ramp = 1 - Math.exp(-v.age / (0.5 * T));
        v.x += U * (0.25 + 0.6 * ramp);                         // accelerate to ~0.85 U
        const yTarget = cyl.y - v.s * 1.15 * R;                   // street half-width ≈ 0.6 D
        v.y += (yTarget - v.y) * 0.012;
        v.G = v.s * 3.2 * U * R * (1 - Math.exp(-v.age / (0.3 * T)));
        v.rc = R * (0.45 + 0.35 * Math.min(1, v.age / (3 * T))); // core grows by diffusion
      }
      vortices = vortices.filter(v => v.x < W + 6 * R);
    }

    function vel(x, y) {
      const dx = x - cyl.x, dy = y - cyl.y;
      const r2 = dx * dx + dy * dy, R2 = R * R, r4 = r2 * r2;
      // uniform flow + doublet
      let u = U * (1 - R2 * (dx * dx - dy * dy) / r4);
      let v = -U * 2 * R2 * dx * dy / r4;
      // wake deficit behind the cylinder
      if (dx > 0) {
        const w = 1.1 * R + 0.04 * dx;
        const wall = Math.min(1, Math.max(0, (Math.sqrt(r2) - R) / R));   // no deficit at the surface
        u -= wall * U * 0.55 * Math.exp(-(dy * dy) / (w * w)) * Math.exp(-dx / (14 * R));
      }
      // shed vortices (Lamb–Oseen)
      for (const vt of vortices) {
        const ex = x - vt.x, ey = y - vt.y, q2 = ex * ex + ey * ey + 1e-6;
        const k = vt.G / (2 * Math.PI * q2) * (1 - Math.exp(-q2 / (vt.rc * vt.rc)));
        u += -k * ey; v += k * ex;
      }
      return [u, v];
    }

    const inside = (x, y, f) => { const dx = x - cyl.x, dy = y - cyl.y; return dx * dx + dy * dy < R * R * f; };

    function emitDye() {
      const n = lite ? 1 : mobile ? 1 : 2;
      const th = (100 * Math.PI) / 180;    // separation ≈ 80° from the front stagnation point
      for (const s of [1, -1]) for (let i = 0; i < n; i++) {
        const a = th + (Math.random() - 0.5) * 0.08;
        dye.push({ x: cyl.x + 1.06 * R * Math.cos(a), y: cyl.y - s * 1.06 * R * Math.sin(a), s, life: 0 });
      }
    }

    function step(draw = true) {
      frame++;
      if (frame % Math.round(T / 2) === 1) shed();
      stepVortices();
      emitDye();

      if (draw) {
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = "rgba(6,10,18,0.09)";
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = "lighter";
      }

      // tracers
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(116,182,255,0.26)";
      ctx.beginPath();
      for (const p of tracers) {
        const [u, v] = vel(p.x, p.y);
        if (draw) { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + u, p.y + v); }
        p.x += u; p.y += v;
        if (p.x > W + 10 || p.y < -10 || p.y > H + 10 || inside(p.x, p.y, 0.95)) Object.assign(p, spawnTracer(false));
      }
      if (draw) ctx.stroke();

      // dye (two colours, one per shear layer)
      ctx.lineWidth = 1.3;
      for (const s of [1, -1]) {
        ctx.strokeStyle = s > 0 ? "rgba(95,242,198,0.5)" : "rgba(255,179,71,0.5)";
        ctx.beginPath();
        for (const p of dye) {
          if (p.s !== s) continue;
          const [u, v] = vel(p.x, p.y);
          if (draw) { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + u, p.y + v); }
          p.x += u; p.y += v; p.life++;
          if (inside(p.x, p.y, 1.02)) {      // keep dye on the surface instead of losing it
            const ax = p.x - cyl.x, ay = p.y - cyl.y, m = Math.hypot(ax, ay) || 1;
            p.x = cyl.x + ax / m * 1.02 * R; p.y = cyl.y + ay / m * 1.02 * R;
          }
        }
        if (draw) ctx.stroke();
      }
      dye = dye.filter(p => p.x < W + 10 && p.y > -10 && p.y < H + 10 && p.life < 2400);

      // cylinder
      if (!draw) return;
      ctx.globalCompositeOperation = "source-over";
      ctx.beginPath(); ctx.arc(cyl.x, cyl.y, R, 0, Math.PI * 2);
      ctx.fillStyle = "#0b1322"; ctx.fill();
      ctx.strokeStyle = "rgba(95,242,198,0.75)"; ctx.lineWidth = 1.2; ctx.stroke();
    }

    function loop() {
      if (visible) step();
      requestAnimationFrame(loop);
    }

    // advance the field so the street is already developed on first paint
    const warm = () => { const n = Math.ceil((W - cyl.x) / (0.8 * U)) + 60; for (let i = 0; i < n; i++) step(false); for (let i = 0; i < 40; i++) step(); };
    layout(); warm();
    if (!reduced) {
      if ("IntersectionObserver" in window) new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(canvas);
      document.addEventListener("visibilitychange", () => { visible = !document.hidden; });
      loop();
    }
    // Re-layout whenever the canvas' CSS box changes size (not only on window resize):
    // on first load the box can still be growing (fonts/CSS/viewport settling) after
    // layout() measured it, which would leave a stretched, blurry bitmap.
    let rt;
    const relayout = () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        const r = canvas.getBoundingClientRect();
        if (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1) return;
        layout(); warm();
      }, 150);
    };
    if ("ResizeObserver" in window) new ResizeObserver(relayout).observe(canvas);
    else addEventListener("resize", relayout);
    addEventListener("load", relayout);
  }

  /* ---------- blog filter + search ---------- */
  const filters = document.querySelector("[data-filters]");
  if (filters) {
    const cards = [...document.querySelectorAll("[data-cards] .card")];
    const input = filters.querySelector("[data-search]");
    const empty = document.querySelector("[data-empty]");
    let cat = new URLSearchParams(location.search).get("cat") || "";
    const apply = () => {
      const q = input.value.trim().toLowerCase();
      let shown = 0;
      cards.forEach(c => {
        const ok = (!cat || c.dataset.categories.split("|").includes(cat)) && (!q || c.dataset.search.toLowerCase().includes(q));
        c.hidden = !ok; if (ok) shown++;
      });
      empty.hidden = shown > 0;
      filters.querySelectorAll("[data-cat]").forEach(b => b.classList.toggle("is-active", b.dataset.cat === cat));
    };
    filters.querySelectorAll("[data-cat]").forEach(b => b.addEventListener("click", () => {
      cat = b.dataset.cat;
      const url = new URL(location); cat ? url.searchParams.set("cat", cat) : url.searchParams.delete("cat");
      history.replaceState(null, "", url);
      apply();
    }));
    input.addEventListener("input", apply);
    apply();
  }

  /* ---------- contact form: mailto fallback ---------- */
  const form = document.querySelector(".pass__form");
  if (form && !form.getAttribute("action")) {
    form.addEventListener("submit", e => {
      e.preventDefault();
      const d = new FormData(form);
      const subject = d.get("subject") || form.dataset.subject;
      const body = `${d.get("message") || ""}\n\n--\n${d.get("last_name")} ${d.get("first_name")}\n${d.get("email")}`;
      location.href = `mailto:${form.dataset.mailto}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }
})();
