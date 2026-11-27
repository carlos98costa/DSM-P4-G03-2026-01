// Interações leves e dinâmicas sem alterar conteúdo/estrutura
(() => {
  function safeQuery(selector) {
    try {
      return document.querySelectorAll(selector) || [];
    } catch (e) {
      return [];
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const reduceMotionQuery = window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
    const narrowScreenQuery = window.matchMedia
      ? window.matchMedia("(max-width: 1024px)")
      : null;

    // "Reduzir movimento" desliga só as animações (reveal e parallax);
    // menu, cabeçalho e navegação ativa continuam funcionando.
    const reduceMotion = !!reduceMotionQuery?.matches;

    const selectors = [
      ".hero-titulo",
      ".hero-subtitulo",
      ".hero-ctas",
      ".hero-qr",
      ".hero-media img",
      ".hero-time-inner",
      ".team-card",
      ".team-item",
      ".contact-cta",
      ".contact-note",
      ".funciona-etapa",
      ".sobre-texto",
      ".sobre-imagem",
      ".footer-inner",
    ];

    if (!reduceMotion) {
      for (const sel of selectors) {
        for (const el of safeQuery(sel)) {
          el.classList.add("reveal");
        }
      }

      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("show");
              io.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.12 },
      );

      for (const el of safeQuery(".reveal")) {
        io.observe(el);
      }
    }

    const header = document.querySelector(".site-header");
    const menuToggle = document.querySelector(".menu-toggle");
    const mainNav = document.querySelector(".main-nav");
    const navLinks = Array.prototype.slice.call(
      document.querySelectorAll(".main-nav a"),
    );

    function closeMenu() {
      if (!header || !menuToggle) return;
      header.classList.remove("menu-open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Abrir menu de navegação");
    }

    if (menuToggle && mainNav) {
      menuToggle.addEventListener("click", () => {
        const isOpen = header.classList.toggle("menu-open");
        menuToggle.setAttribute("aria-expanded", String(isOpen));
        menuToggle.setAttribute(
          "aria-label",
          isOpen ? "Fechar menu de navegação" : "Abrir menu de navegação",
        );
      });
      for (const link of navLinks) {
        link.addEventListener("click", closeMenu);
      }
    }

    function onScrollHeader() {
      if (!header) return;
      if (window.scrollY > 40) header.classList.add("scrolled");
      else header.classList.remove("scrolled");
    }
    window.addEventListener("scroll", onScrollHeader, { passive: true });
    onScrollHeader();

    const sections = Array.prototype.slice.call(
      document.querySelectorAll("main section[id]"),
    );
    function updateActiveNav() {
      if (!sections.length) return;
      let current = sections[0];
      const scrollAnchor = window.scrollY + 140;
      for (let i = 0; i < sections.length; i++) {
        if (sections[i].offsetTop <= scrollAnchor) current = sections[i];
      }
      const atPageBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 8;
      if (atPageBottom) current = sections[sections.length - 1];
      for (const a of navLinks) {
        a.classList.remove("active");
      }
      const active = document.querySelector(
        `.main-nav a[href="#${current?.id}"]`,
      );
      if (active) active.classList.add("active");
    }
    window.addEventListener("scroll", updateActiveNav, { passive: true });
    updateActiveNav();

    const heroMedia = document.querySelector(".hero-media");
    function onParallax() {
      if (!heroMedia || reduceMotion) return;
      if (narrowScreenQuery?.matches) {
        heroMedia.style.transform = "";
        return;
      }
      const rect = heroMedia.getBoundingClientRect();
      const pct =
        (window.innerHeight - rect.top) / (window.innerHeight + rect.height);
      const shift = Math.max(Math.min((pct - 0.5) * 14, 12), -12);
      heroMedia.style.transform = `translateY(${Math.round(shift)}px)`;
    }
    window.addEventListener("scroll", onParallax, { passive: true });
    onParallax();
  });
})();

// Demo interativa do fluxo SOS (seção #demo)
(() => {
  document.addEventListener("DOMContentLoaded", () => {
    const demo = document.querySelector("[data-demo]");
    if (!demo) return;

    const btn = demo.querySelector("[data-demo-play]");
    const caption = demo.querySelector("[data-demo-caption]");
    const chip = demo.querySelector("[data-chip]");
    const taps = demo.querySelectorAll(".jewel-taps span");
    const stepItems = demo.querySelectorAll(".demo-steps li");
    const route = demo.querySelector("#demo-route");
    const trail = demo.querySelector("#demo-trail");
    const pin = demo.querySelector("#demo-pin");
    // ?animar força as animações mesmo com "reduzir movimento" ativo no sistema
    const forceMotion = new URLSearchParams(location.search).has("animar");
    if (forceMotion) demo.classList.add("force-motion");
    const reduce =
      !forceMotion &&
      !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const captions = [
      "Veja o que acontece quando a joia é acionada.",
      "Três toques discretos na joia.",
      "O sinal chega ao celular e o app registra o alerta.",
      "A localização é enviada aos contatos de confiança.",
      "Seus contatos acompanham o trajeto em tempo real.",
    ];

    const total = route ? route.getTotalLength() : 0;
    let timers = [];
    let raf = 0;
    let played = false;

    function later(fn, ms) {
      timers.push(setTimeout(fn, ms));
    }

    function placePin(t) {
      if (!route || !pin) return;
      const p = route.getPointAtLength(total * t);
      pin.setAttribute("transform", `translate(${p.x} ${p.y})`);
      if (trail) {
        trail.style.strokeDasharray = `${total * t} ${total}`;
      }
    }

    function setStep(n) {
      demo.dataset.step = String(n);
      if (caption) caption.textContent = captions[n];
      for (const li of stepItems) {
        const s = Number(li.dataset.s);
        li.classList.toggle("done", s < n);
        li.classList.toggle("current", s === n);
      }
      if (chip) chip.textContent = n >= 4 ? "Ao vivo" : "Localização enviada";
    }

    function tapSequence() {
      for (const d of taps) d.classList.remove("on");
      [100, 700, 1300].forEach((ms, i) => {
        later(() => taps[i]?.classList.add("on"), ms);
      });
    }

    function track(duration) {
      cancelAnimationFrame(raf);
      if (reduce) {
        placePin(1);
        return;
      }
      const start = performance.now();
      const tick = (now) => {
        const t = Math.min((now - start) / duration, 1);
        const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        placePin(eased);
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }

    function reset() {
      timers.forEach(clearTimeout);
      timers = [];
      cancelAnimationFrame(raf);
      for (const d of taps) d.classList.remove("on");
      placePin(0);
      setStep(0);
    }

    function play() {
      reset();
      played = true;
      btn.disabled = true;
      btn.textContent = "Simulando…";
      // força reflow para reiniciar as animações CSS
      void demo.offsetWidth;
      setStep(1);
      tapSequence();
      later(() => setStep(2), 2000);
      later(() => setStep(3), 3800);
      later(() => {
        setStep(4);
        track(6500);
      }, 5600);
      later(() => {
        btn.disabled = false;
        btn.textContent = "Repetir simulação";
      }, 8200);
    }

    btn.addEventListener("click", play);
    placePin(0);
    setStep(0);

    // Inicia sozinha na primeira vez que a seção fica visível
    if (!reduce && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting) && !played) {
            io.disconnect();
            later(play, 500);
          }
        },
        { threshold: 0.55 },
      );
      io.observe(demo);
    }
  });
})();

// Modo palco (?palco): sair com Esc/botão, F para tela cheia
(() => {
  const root = document.documentElement;
  const palco = document.getElementById("palco");
  if (!palco) return;

  function exitPalco() {
    root.classList.remove("palco-on");
    const url = new URL(location.href);
    url.searchParams.delete("palco");
    history.replaceState(null, "", url.pathname + url.search + url.hash);
    if (document.fullscreenElement) document.exitFullscreen?.();
  }

  document
    .querySelector("[data-palco-exit]")
    ?.addEventListener("click", exitPalco);

  document.addEventListener("keydown", (e) => {
    if (!root.classList.contains("palco-on")) return;
    if (e.key === "Escape") {
      exitPalco();
    } else if (e.key === "f" || e.key === "F") {
      if (document.fullscreenElement) document.exitFullscreen?.();
      else root.requestFullscreen?.().catch(() => {});
    }
  });
})();

// Hero vivo: título palavra a palavra e inclinação suave seguindo o mouse
(() => {
  document.addEventListener("DOMContentLoaded", () => {
    const reduce = !!window.matchMedia?.("(prefers-reduced-motion: reduce)")
      .matches;
    const forced = new URLSearchParams(location.search).has("animar");
    if (forced) document.documentElement.classList.add("force-motion");
    if (reduce && !forced) return;

    const title = document.querySelector(".hero-titulo");
    if (title && !title.querySelector(".w")) {
      const text = title.textContent.trim();
      title.setAttribute("aria-label", text);
      title.textContent = "";
      text.split(/\s+/).forEach((word, i) => {
        const span = document.createElement("span");
        span.className = "w";
        span.setAttribute("aria-hidden", "true");
        span.style.setProperty("--i", String(i));
        span.textContent = word;
        title.appendChild(span);
        title.appendChild(document.createTextNode(" "));
      });
    }

    const tilt = document.querySelector("[data-hero-tilt]");
    const fine = window.matchMedia?.(
      "(hover: hover) and (pointer: fine)",
    ).matches;
    if (!tilt || !fine) return;

    const hero = tilt.closest(".hero") || tilt;
    let frame = 0;
    hero.addEventListener("mousemove", (e) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = tilt.getBoundingClientRect();
        const px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        const py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
        tilt.style.setProperty("--rx", `${((px - 0.5) * 7).toFixed(2)}deg`);
        tilt.style.setProperty("--ry", `${((0.5 - py) * 5).toFixed(2)}deg`);
        tilt.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
        tilt.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
        tilt.classList.add("is-active");
      });
    });
    hero.addEventListener("mouseleave", () => {
      cancelAnimationFrame(frame);
      tilt.style.setProperty("--rx", "0deg");
      tilt.style.setProperty("--ry", "0deg");
      tilt.classList.remove("is-active");
    });
  });
})();
