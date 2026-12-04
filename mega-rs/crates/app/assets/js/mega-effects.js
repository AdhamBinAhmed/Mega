/* Pointer/scroll effects and small browser APIs the Rust side cannot reach.
 *
 * These are the framer-motion behaviours from the original, reimplemented with
 * the Web Animations API and CSS custom properties instead. The Rust components
 * emit the same markup and class names; this file drives them. No animation
 * library is added — nothing here needs one.
 *
 * Everything is idempotent and attaches once, so it survives Dioxus re-renders.
 */

const once = new Set();
function guard(key) {
  if (once.has(key)) return false;
  once.add(key);
  return true;
}

window.megaEffects = {
  /* MouseTracker: a dot that follows the pointer plus a spring-trailed ring.
   * The original used framer-motion springs; this integrates the same way
   * (damping 25 / stiffness 200 / mass 0.5 reduces to simple critical-ish
   * easing per frame) and writes positions as CSS vars. Skipped on coarse
   * pointers, exactly as the original did. */
  initCursor() {
    if (!guard("cursor")) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const root = document.documentElement;
    let x = -100, y = -100, tx = -100, ty = -100, raf = 0;

    const tick = () => {
      // Exponential approach: visually equivalent to the original spring
      // without carrying a physics engine.
      tx += (x - tx) * 0.18;
      ty += (y - ty) * 0.18;
      root.style.setProperty("--cursor-x", `${x}px`);
      root.style.setProperty("--cursor-y", `${y}px`);
      root.style.setProperty("--cursor-tx", `${tx}px`);
      root.style.setProperty("--cursor-ty", `${ty}px`);
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", (e) => {
      x = e.clientX;
      y = e.clientY;
      root.classList.add("cursor-visible");
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });

    document.addEventListener("mouseleave", () => root.classList.remove("cursor-visible"));
    document.addEventListener("mouseenter", () => root.classList.add("cursor-visible"));
  },

  /* Scroll progress bars (.scroll-bar, .w-scroll-bar, .h-scroll-bar,
   * .pal-scroll-bar) — the original drove scaleX from useScroll + useSpring. */
  initScrollBars() {
    if (!guard("scrollbars")) return;
    const update = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const p = max > 0 ? doc.scrollTop / max : 0;
      doc.style.setProperty("--scroll-progress", String(p));
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  },

  /* Aurora / torch parallax: writes --mx/--my (percent) and nudges the three
   * blobs, matching pro/Aurora.tsx. */
  initAurora() {
    if (!guard("aurora")) return;
    let raf = 0;
    window.addEventListener("pointermove", (e) => {
      const px = e.clientX / window.innerWidth;
      const py = e.clientY / window.innerHeight;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const amb = document.querySelector(".ambient");
        if (!amb) return;
        amb.style.setProperty("--mx", `${px * 100}%`);
        amb.style.setProperty("--my", `${py * 100}%`);
        const map = [[24, -24], [-30, 30], [24, 30]];
        amb.querySelectorAll(".aurora-blob").forEach((el, i) => {
          const [ax, ay] = map[i] || [0, 0];
          el.style.transform =
            `translate3d(${(0.5 - px) * 2 * ax}px, ${(0.5 - py) * 2 * ay}px, 0)`;
        });
      });
    }, { passive: true });
  },

  /* TiltCard: rotate + lift toward the pointer. Attaches to any
   * .group\/tilt element, matching pro/TiltCard.tsx (max 12deg, lift 40px). */
  initTilt() {
    if (!guard("tilt")) return;
    const MAX = 12;
    document.addEventListener("pointermove", (e) => {
      const card = e.target instanceof Element ? e.target.closest("[data-tilt]") : null;
      if (!card) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.transform =
        `perspective(900px) rotateY(${(px - 0.5) * 2 * MAX}deg) rotateX(${(0.5 - py) * 2 * MAX}deg) translateZ(12px)`;
    }, { passive: true });
    document.addEventListener("pointerleave", (e) => {
      const card = e.target instanceof Element ? e.target.closest("[data-tilt]") : null;
      if (card) card.style.transform = "";
    }, true);
  },

  /* MagneticButton: pulls the label toward the pointer within the element. */
  initMagnetic() {
    if (!guard("magnetic")) return;
    document.addEventListener("pointermove", (e) => {
      const el = e.target instanceof Element ? e.target.closest("[data-magnetic]") : null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * 0.25;
      const dy = (e.clientY - (r.top + r.height / 2)) * 0.25;
      el.style.transform = `translate(${dx}px, ${dy}px)`;
    }, { passive: true });
    document.addEventListener("pointerleave", (e) => {
      const el = e.target instanceof Element ? e.target.closest("[data-magnetic]") : null;
      if (el) el.style.transform = "";
    }, true);
  },

  /* Reveal-on-scroll, replacing framer-motion's whileInView. Adds .in-view
   * once an element enters the viewport. */
  initReveal() {
    if (!guard("reveal")) return;
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "-60px" }
    );
    const scan = () => document.querySelectorAll("[data-reveal]:not(.in-view)").forEach((el) => io.observe(el));
    scan();
    // Dioxus renders after hydration, so rescan on mutation.
    new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  },

  /* LoadingScreen progress: the original's easing curve exactly —
   * approach 90% asymptotically, then jump to 100% on window load and
   * unmount 1200ms later. Returns nothing; Rust reads the class. */
  initLoader() {
    if (!guard("loader")) return;
    const root = document.documentElement;
    document.body.style.overflow = "hidden";
    window.scrollTo(0, 0);

    let progress = 0;
    let finished = false;
    const set = (v) => {
      progress = v;
      root.style.setProperty("--load-progress", String(v));
    };

    const interval = setInterval(() => {
      if (progress >= 90) return;
      const remaining = 90 - progress;
      set(Math.min(90, progress + Math.max(0.5, remaining * 0.04)));
    }, 30);

    const finish = () => {
      if (finished) return;
      finished = true;
      clearInterval(interval);
      set(100);
      setTimeout(() => {
        root.classList.add("loaded");
        document.body.style.overflow = "";
      }, 1200);
    };

    if (document.readyState === "complete") finish();
    else window.addEventListener("load", finish);
  },

  /* Theme toggle with the original's cross-dissolve: swap <html data-theme> at
   * the trough so nothing re-renders mid-animation. Honours
   * prefers-reduced-motion, as the original did. */
  toggleTheme() {
    const el = document.documentElement;
    const current = el.getAttribute("data-theme") === "light" ? "light" : "dark";
    const next = current === "light" ? "dark" : "light";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const commit = () => {
      el.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch {}
    };

    if (reduce || typeof el.animate !== "function") {
      commit();
      return next;
    }
    el.classList.add("theming");
    const dissolve = el.animate(
      [{ opacity: 1 }, { opacity: 0.5 }, { opacity: 1 }],
      { duration: 260, easing: "ease-in-out" }
    );
    setTimeout(commit, 95);
    dissolve.onfinish = () => el.classList.remove("theming");
    return next;
  },

  /* Restore the saved theme on first paint. */
  initTheme() {
    if (!guard("theme")) return;
    let saved = "dark";
    try { saved = localStorage.getItem("theme") || "dark"; } catch {}
    document.documentElement.setAttribute("data-theme", saved === "light" ? "light" : "dark");
  },

  /* Language: the original persisted to localStorage and mirrored lang/dir
   * onto <html>. Rust owns the current value; this does the DOM side. */
  applyLang(lang) {
    const el = document.documentElement;
    el.setAttribute("lang", lang);
    el.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    try { localStorage.setItem("lang", lang); } catch {}
  },

  savedLang() {
    try {
      const v = localStorage.getItem("lang");
      return v === "ar" || v === "en" ? v : "en";
    } catch {
      return "en";
    }
  },

  copy(text) {
    try {
      navigator.clipboard?.writeText(text);
      return true;
    } catch {
      return false;
    }
  },

  scrollTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  openTab(url) {
    window.open(url, "_blank", "noopener,noreferrer");
  },

  /* Install everything that is always wanted. */
  initAll() {
    this.initTheme();
    this.initLoader();
    this.initCursor();
    this.initScrollBars();
    this.initAurora();
    this.initTilt();
    this.initMagnetic();
    this.initReveal();
  },
};
