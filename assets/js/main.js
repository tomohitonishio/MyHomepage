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
      if (mach) mach.textContent = (3 + Math.sin(t * 0.7) * 0.04).toFixed(2);
      if (alt) alt.textContent = Math.round(35000 + Math.sin(t * 0.3) * 120).toString();
      if (!reduced) requestAnimationFrame(hud);
    };
    requestAnimationFrame(hud);
  }

  /* ---------- supersonic flow past a blunt body (bow shock) ---------- */
  document.querySelectorAll("[data-flow]").forEach(canvas => flow(canvas, canvas.hasAttribute("data-flow-lite")));

  function flow(canvas, lite) {
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W, H, body, shock, parts = [], running = true, visible = true;

    function layout() {
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const mobile = W < 860;
      const R = lite ? Math.min(H * 0.18, 70) : Math.min(W, H) * (mobile ? 0.11 : 0.085);
      body = { x: W * (lite ? 0.84 : mobile ? 0.8 : 0.8), y: H * (lite ? 0.55 : mobile ? 0.84 : 0.52), R };
      // bow-shock: hyperbola  x_s(y) = x0 + (sqrt(a^2 + dy^2) - a) * cot(beta)
      shock = { x0: body.x - R * 1.38, a: R * 1.25, cot: 0.62 };
      const N = lite ? 260 : mobile ? 380 : 720;
      parts = Array.from({ length: N }, () => spawn(true));
      ctx.fillStyle = "#060a12"; ctx.fillRect(0, 0, W, H);
    }

    const shockX = y => { const dy = y - body.y; return shock.x0 + (Math.sqrt(shock.a * shock.a + dy * dy) - shock.a) * shock.cot; };

    function spawn(anywhere) {
      return { x: anywhere ? Math.random() * W : -10 - Math.random() * 60, y: Math.random() * H, post: false, life: 0 };
    }

    // velocity field: uniform upstream, slowed potential flow around a cylinder downstream of the shock
    function vel(p) {
      const U = lite ? 2.2 : 2.8;
      if (p.x < shockX(p.y)) return [U, 0, 0];
      const dx = p.x - body.x, dy = p.y - body.y;
      const r2 = dx * dx + dy * dy, R2 = body.R * body.R * 1.08;
      const r4 = r2 * r2;
      const U2 = U * 0.42;
      let u = U2 * (1 - R2 * (dx * dx - dy * dy) / r4);
      let v = U2 * (-2 * R2 * dx * dy / r4);
      // pressure-like intensity: high near stagnation
      const q = Math.max(0, 1 - Math.hypot(u, v) / (U2 * 1.6));
      // make the wake expand/accelerate behind the body
      if (dx > 0) { u = u * (1 + dx / (body.R * 6)); }
      return [u, v, q];
    }

    function step() {
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "rgba(6,10,18,0.10)";
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineWidth = 1.1;
      for (const p of parts) {
        const [u, v, q] = vel(p);
        const nx = p.x + u, ny = p.y + v;
        const post = nx >= shockX(ny);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y); ctx.lineTo(nx, ny);
        if (!post) ctx.strokeStyle = "rgba(116,182,255,0.35)";
        else {
          // blend teal -> amber with intensity
          const r = Math.round(95 + (255 - 95) * q), g = Math.round(242 - (242 - 179) * q), b = Math.round(198 - (198 - 71) * q);
          ctx.strokeStyle = `rgba(${r},${g},${b},${0.5 + q * 0.5})`;
        }
        ctx.stroke();
        p.x = nx; p.y = ny; p.life++;
        const dx = p.x - body.x, dy = p.y - body.y;
        if (p.x > W + 10 || p.y < -10 || p.y > H + 10 || dx * dx + dy * dy < body.R * body.R * 0.9 || p.life > 1400) Object.assign(p, spawn(false));
      }
      drawGeometry();
    }

    function drawGeometry() {
      ctx.globalCompositeOperation = "source-over";
      // shock
      ctx.beginPath();
      for (let y = -20; y <= H + 20; y += 6) { const x = shockX(y); y === -20 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.strokeStyle = "rgba(255,179,71,0.55)"; ctx.lineWidth = 1.6;
      ctx.shadowColor = "rgba(255,179,71,0.8)"; ctx.shadowBlur = 12;
      ctx.stroke(); ctx.shadowBlur = 0;
      // body
      ctx.beginPath(); ctx.arc(body.x, body.y, body.R, 0, Math.PI * 2);
      ctx.fillStyle = "#0b1322"; ctx.fill();
      ctx.strokeStyle = "rgba(95,242,198,0.7)"; ctx.lineWidth = 1.2; ctx.stroke();
      // stagnation marker + label
      ctx.fillStyle = "rgba(95,242,198,0.9)";
      ctx.font = "500 10px 'JetBrains Mono', monospace";
      if (!lite && W >= 860) {
        ctx.fillText("BOW SHOCK", shockX(body.y - body.R * 2.6) + 14, body.y - body.R * 2.6);
        ctx.fillText(`M∞ = 3.0`, body.x - body.R * 0.55, body.y + 4);
      }
    }

    function loop() {
      if (!running) return;
      if (visible) step();
      requestAnimationFrame(loop);
    }

    layout();
    if (reduced) { for (let i = 0; i < 160; i++) step(); }
    else {
      if ("IntersectionObserver" in window) new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(canvas);
      document.addEventListener("visibilitychange", () => { visible = !document.hidden; });
      loop();
    }
    let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { layout(); if (reduced) for (let i = 0; i < 160; i++) step(); }, 150); });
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
        const ok = (!cat || c.dataset.category === cat) && (!q || c.dataset.search.toLowerCase().includes(q));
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
