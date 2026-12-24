/* ==========================================================================
   BOLU TANITIM SİTESİ — ETKİLEŞİMLİ MODÜLLER & ANİMASYON MOTORU
   Zero-dependency Vanilla JS (compatible with file:// & http://)
   ========================================================================== */

(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouchPointer = window.matchMedia("(pointer: coarse)").matches;
  let currentLang = "tr";
  let lastWeatherData = null;

  function getEn() {
    return currentLang === "en" && window.BOLU_EN ? window.BOLU_EN : null;
  }

  /* ------------------------------------------------------------------------
     0. DIALOG FOCUS MANAGEMENT (MOVE IN, TRAP TAB, RESTORE ON CLOSE)
     ------------------------------------------------------------------------ */
  let dialogReturnFocus = null;

  // The browser's back button closes what is open instead of leaving the site.
  // Each open layer has one history entry; history.state.overlay counts them.
  const overlays = [];
  let overlaySyncTimer = null;
  let overlayMoving = false;

  function openOverlays() {
    return overlays.filter((layer) => layer.isOpen());
  }

  function overlayDepth() {
    return (history.state && history.state.overlay) || 0;
  }

  function syncOverlayHistory() {
    if (overlayMoving) return;
    const open = openOverlays().length;
    let depth = overlayDepth();
    if (open < depth) {
      overlayMoving = true;
      history.go(open - depth);
      return;
    }
    if (open > depth) {
      // Keep the page where it is when the entry below is restored
      history.scrollRestoration = "manual";
      if (!history.state) history.replaceState({ overlay: 0 }, "");
      while (depth < open) history.pushState({ overlay: ++depth }, "");
    }
  }

  // Deferred, so closing one window and opening another in one step needs no history change
  function overlayChanged() {
    clearTimeout(overlaySyncTimer);
    overlaySyncTimer = setTimeout(syncOverlayHistory, 0);
  }

  window.addEventListener("popstate", (e) => {
    if (!e.state || typeof e.state.overlay !== "number") return; // an ordinary #link
    if (overlayMoving) {
      overlayMoving = false;
    } else {
      openOverlays().reverse().slice(0, Math.max(0, openOverlays().length - e.state.overlay)).forEach((layer) => layer.close());
    }
    if (!e.state.overlay) history.scrollRestoration = "auto";
    overlayChanged();
  });

  // Fade and arrow at the bottom of a window while part of its text is below the edge
  document.querySelectorAll(".modal-card").forEach((card) => {
    const more = document.createElement("div");
    more.className = "modal-more";
    more.setAttribute("aria-hidden", "true");
    more.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
    card.appendChild(more);
    const update = () => more.classList.toggle("is-on", card.scrollHeight - card.scrollTop - card.clientHeight > 12);
    card.addEventListener("scroll", update, { passive: true });
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(update);
      observer.observe(card);
      Array.from(card.children).forEach((child) => observer.observe(child));
    }
  });

  function showDialog(dialog, focusTarget) {
    const card = dialog.querySelector(".modal-card");
    const wasOpen = dialog.classList.contains("is-open");
    if (!wasOpen) dialogReturnFocus = document.activeElement;
    dialog.classList.add("is-open");
    dialog.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (card) card.scrollTop = 0; // also when "next district" swaps the content
    if (!wasOpen && focusTarget) focusTarget.focus({ preventScroll: true });
    overlayChanged();
  }

  function hideDialog(dialog) {
    dialog.classList.remove("is-open");
    dialog.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (dialogReturnFocus && dialogReturnFocus.isConnected) {
      dialogReturnFocus.focus({ preventScroll: true });
    }
    dialogReturnFocus = null;
    overlayChanged();
  }

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    const dialog = document.querySelector(".modal-backdrop.is-open");
    if (!dialog) return;
    const items = Array.from(dialog.querySelectorAll("button, a[href]")).filter((el) => el.getClientRects().length && !el.disabled);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (!dialog.contains(document.activeElement)) {
      e.preventDefault();
      first.focus();
    } else if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  /* ------------------------------------------------------------------------
     1. PRELOADER & HERO REVEAL
     ------------------------------------------------------------------------ */
  const preloader = document.getElementById("preloader");
  let preloaderDone = false;

  function dismissPreloader() {
    if (preloader && !preloader.classList.contains("is-hidden")) {
      preloader.classList.add("is-hidden");
    }
    preloaderDone = true;
    document.body.classList.add("hero-ready");
  }

  window.addEventListener("load", () => {
    setTimeout(dismissPreloader, prefersReducedMotion ? 50 : 450);
  });

  // Failsafe so preloader never blocks interaction
  setTimeout(dismissPreloader, 800);

  /* ------------------------------------------------------------------------
     1C. CINEMATIC HERO MULTI-SLIDE CONTROLLER (CANAKKALE-INSPIRED)
     ------------------------------------------------------------------------ */
  const heroSectionEl = document.getElementById("hero");
  const heroBgWrap = document.querySelector(".hero-bg-wrap");
  const heroSlides = document.querySelectorAll(".hero-slide");
  const heroSlideTabs = document.querySelectorAll(".hero-slide-tab");
  let heroSlideIdx = 0;
  let heroSlideTimer = null;
  let heroInView = true;

  function setHeroSlide(idx) {
    if (!heroSlides.length) return;
    heroSlideIdx = (idx + heroSlides.length) % heroSlides.length;

    heroSlides.forEach((slide, i) => {
      slide.classList.toggle("is-active", i === heroSlideIdx);
    });

    heroSlideTabs.forEach((tab, i) => {
      const active = i === heroSlideIdx;
      tab.classList.remove("is-active");
      tab.setAttribute("aria-selected", String(active));
      if (active) {
        void tab.offsetWidth;
        tab.classList.add("is-active");
      }
    });
  }

  function startHeroSlider() {
    clearInterval(heroSlideTimer);
    if (prefersReducedMotion || heroSlides.length < 2) return;
    heroSlideTimer = setInterval(() => {
      if (!document.hidden && heroInView) {
        setHeroSlide(heroSlideIdx + 1);
      }
    }, 8000);
  }

  heroSlideTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const idx = Number(tab.dataset.heroSlide || 0);
      setHeroSlide(idx);
      startHeroSlider();
    });
  });

  if (heroSectionEl && "IntersectionObserver" in window) {
    const heroSlideObs = new IntersectionObserver(
      (entries) => {
        heroInView = entries[0].isIntersecting;
        heroSectionEl.classList.toggle("is-offscreen", !heroInView);
      },
      { threshold: 0.05 }
    );
    heroSlideObs.observe(heroSectionEl);
  }

  startHeroSlider();

  /* ------------------------------------------------------------------------
     1B. LIVE BOLU WEATHER PILL (OPEN-METEO WITH 10-MIN CACHE & FALLBACK)
     ------------------------------------------------------------------------ */
  const weatherIconEl = document.getElementById("weather-icon");
  const weatherTempEl = document.getElementById("weather-temp");
  const weatherDescEl = document.getElementById("weather-desc");

  function mapWmoWeather(code) {
    const en = currentLang === "en";
    if (code === 0) return { icon: "☀️", label: en ? "Clear" : "Açık" };
    if (code === 1 || code === 2) return { icon: "🌤️", label: en ? "Partly Sunny" : "Az Bulutlu" };
    if (code === 3) return { icon: "☁️", label: en ? "Cloudy" : "Bulutlu" };
    if (code === 45 || code === 48) return { icon: "🌫️", label: en ? "Foggy" : "Sisli" };
    if (code >= 51 && code <= 67) return { icon: "🌧️", label: en ? "Rainy" : "Yağmurlu" };
    if (code >= 71 && code <= 77) return { icon: "❄️", label: en ? "Snowy" : "Karlı" };
    if (code >= 80 && code <= 82) return { icon: "🌦️", label: en ? "Showers" : "Sağanak" };
    if (code === 85 || code === 86) return { icon: "🌨️", label: en ? "Snow Showers" : "Kar Sağanağı" };
    if (code >= 95 && code <= 99) return { icon: "⛈️", label: en ? "Stormy" : "Fırtınalı" };
    return { icon: "🌤️", label: en ? "Partly Cloudy" : "Parçalı Bulutlu" };
  }

  function applyWeatherPill(temp, code) {
    lastWeatherData = { temp, code };
    if (!weatherIconEl || !weatherTempEl || !weatherDescEl) return;
    const mapped = mapWmoWeather(code);
    weatherIconEl.textContent = mapped.icon;
    weatherTempEl.textContent = currentLang === "en" ? `Bolu Now ${Math.round(temp)}°C` : `Bolu Şu An ${Math.round(temp)}°C`;
    weatherDescEl.textContent = currentLang === "en" ? `${mapped.label} • Live Weather` : `${mapped.label} • Canlı Hava`;
  }

  function applyWeatherFallback() {
    if (!weatherIconEl || !weatherTempEl || !weatherDescEl) return;
    weatherIconEl.textContent = "";
    weatherTempEl.textContent = currentLang === "en" ? "Historic Towns" : "Tarihi Kasabalar";
    weatherDescEl.textContent = currentLang === "en" ? "Göynük & Mudurnu • 4 Seasons" : "Göynük & Mudurnu • 4 Mevsim";
  }

  (async function loadBoluWeather() {
    if (!weatherTempEl) return;
    const cacheKey = "bolu_weather_v1";
    try {
      const cachedRaw = sessionStorage.getItem(cacheKey);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (cached && Date.now() - cached.ts < 600000 && typeof cached.temp === "number") {
          applyWeatherPill(cached.temp, cached.code);
          return;
        }
      }
    } catch (_) {
      // Ignore storage restrictions
    }

    try {
      const resp = await fetch(
        "https://api.open-meteo.com/v1/forecast?latitude=40.735&longitude=31.6061&current=temperature_2m,weather_code&timezone=Europe%2FIstanbul"
      );
      if (!resp.ok) throw new Error("Weather request failed");
      const json = await resp.json();
      const temp = json && json.current && json.current.temperature_2m;
      const code = json && json.current && json.current.weather_code;
      if (typeof temp !== "number") throw new Error("Invalid weather payload");

      applyWeatherPill(temp, code);
      try {
        sessionStorage.setItem(cacheKey, JSON.stringify({ temp, code, ts: Date.now() }));
      } catch (_) {
        // Ignore storage restrictions
      }
    } catch (_) {
      applyWeatherFallback();
    }
  })();

  /* ------------------------------------------------------------------------
     2. FOREST FIREFLIES & BOTANICAL MOTES CANVAS (#forest-canvas)
     Pre-rendered sprites + ~30fps cap + visibility/hidden pause
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById("forest-canvas");
  if (canvas && !prefersReducedMotion && !isTouchPointer && window.innerWidth > 768) {
    const ctx = canvas.getContext("2d", { alpha: true });
    const heroEl = document.getElementById("hero");
    let width = 0;
    let height = 0;
    let heroRect = { left: 0, top: 0, width: 1280, height: 800 };
    let particles = [];
    let pointer = { x: -9999, y: -9999 };
    let heroVisible = true;
    let rafId = null;
    let lastFrame = 0;

    function createGlowSprite(rgb) {
      const sprite = document.createElement("canvas");
      sprite.width = 24;
      sprite.height = 24;
      const sctx = sprite.getContext("2d");
      const grad = sctx.createRadialGradient(12, 12, 0, 12, 12, 12);
      grad.addColorStop(0, `rgba(${rgb}, 1)`);
      grad.addColorStop(0.35, `rgba(${rgb}, 0.45)`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 24, 24);
      return sprite;
    }

    const emeraldSprite = createGlowSprite("110, 231, 183");
    const amberSprite = createGlowSprite("251, 191, 36");

    function resizeCanvas() {
      const rawW = heroEl ? heroEl.clientWidth : window.innerWidth;
      const rawH = heroEl ? heroEl.clientHeight : window.innerHeight;
      width = canvas.width = Math.min(rawW, 640);
      height = canvas.height = Math.round(rawH * (width / Math.max(1, rawW)));
    }

    function createParticles() {
      const count = Math.min(12, Math.max(8, Math.floor(width / 56)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 10 + Math.random() * 12,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -0.25 - Math.random() * 0.42,
        alpha: 0.28 + Math.random() * 0.48,
        phase: Math.random() * Math.PI * 2,
        sprite: Math.random() > 0.2 ? emeraldSprite : amberSprite
      }));
    }

    function drawParticles(time) {
      if (!heroVisible || document.hidden) {
        rafId = null;
        return;
      }
      if (isScrollingNow || time - lastFrame < 42) {
        rafId = requestAnimationFrame(drawParticles);
        return;
      }
      lastFrame = time;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx + Math.sin(time * 0.0008 + p.phase) * 0.24;
        p.y += p.vy;

        if (p.y < -20) {
          p.y = height + 20;
          p.x = Math.random() * width;
        }
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;

        ctx.globalAlpha = p.alpha * (0.68 + 0.32 * Math.sin(time * 0.002 + p.phase));
        const half = p.size * 0.5;
        ctx.drawImage(p.sprite, p.x - half, p.y - half, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(drawParticles);
    }

    resizeCanvas();
    createParticles();
    rafId = requestAnimationFrame(drawParticles);

    let canvasResizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(canvasResizeTimer);
      canvasResizeTimer = setTimeout(() => {
        resizeCanvas();
        createParticles();
      }, 160);
    });

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && heroVisible && !rafId) {
        lastFrame = 0;
        rafId = requestAnimationFrame(drawParticles);
      }
    });

    if (heroEl) {
      const heroObserver = new IntersectionObserver(
        (entries) => {
          heroVisible = entries[0].isIntersecting;
          heroEl.classList.toggle("is-offscreen", !heroVisible);
          if (heroVisible && !document.hidden && !rafId) {
            lastFrame = 0;
            rafId = requestAnimationFrame(drawParticles);
          }
        },
        { threshold: 0.05 }
      );
      heroObserver.observe(heroEl);
    }
  } else if (heroSectionEl && "IntersectionObserver" in window) {
    const heroOffscreenObs = new IntersectionObserver(
      (entries) => {
        heroSectionEl.classList.toggle("is-offscreen", !entries[0].isIntersecting);
      },
      { threshold: 0.02 }
    );
    heroOffscreenObs.observe(heroSectionEl);
  }

  /* ------------------------------------------------------------------------
     3. NAVBAR, SCROLL PROGRESS, SECTION DOTS & BACK-TO-TOP (ZERO-REFLOW)
     ------------------------------------------------------------------------ */
  const navbar = document.getElementById("navbar");
  const scrollProgress = document.getElementById("scroll-progress");
  const backToTopBtn = document.getElementById("back-to-top");
  const mobileToggle = document.getElementById("mobile-menu-toggle");
  const mobileDrawer = document.getElementById("mobile-drawer");
  const mobileDrawerClose = document.getElementById("mobile-drawer-close");
  const navLinks = document.querySelectorAll(".nav-link");
  const dotItems = document.querySelectorAll(".dot-item");
  const mobileDrawerLinks = document.querySelectorAll(".mobile-link");
  const sections = document.querySelectorAll("main section[id]");
  const timelineWrapper = document.querySelector(".timeline-wrapper");
  const timelineLine = document.getElementById("timeline-progress-line");

  function setDrawerOpen(isOpen) {
    if (!mobileToggle || !mobileDrawer) return;
    const focusWasInside = mobileDrawer.contains(document.activeElement);
    mobileToggle.classList.toggle("is-open", isOpen);
    mobileDrawer.classList.toggle("is-open", isOpen);
    mobileToggle.setAttribute("aria-expanded", String(isOpen));
    mobileDrawer.setAttribute("aria-hidden", String(!isOpen));
    if (isOpen && mobileDrawerClose) {
      mobileDrawerClose.focus({ preventScroll: true });
    } else if (!isOpen && focusWasInside) {
      mobileToggle.focus({ preventScroll: true });
    }
    overlayChanged();
  }

  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !mobileDrawer.classList.contains("is-open");
      setDrawerOpen(willOpen);
    });

    if (mobileDrawerClose) {
      mobileDrawerClose.addEventListener("click", () => setDrawerOpen(false));
    }

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        // The link takes over the menu's history entry
        if (overlayDepth()) {
          history.scrollRestoration = "auto";
          history.replaceState(null, "", link.hash);
        }
        setDrawerOpen(false);
      });
    });

    document.addEventListener("click", (e) => {
      if (
        mobileDrawer.classList.contains("is-open") &&
        !mobileDrawer.contains(e.target) &&
        !mobileToggle.contains(e.target)
      ) {
        setDrawerOpen(false);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mobileDrawer.classList.contains("is-open")) {
        setDrawerOpen(false);
      }
    });
  }

  const economyBanner = document.querySelector(".economy-banner");
  const economyBannerImg = economyBanner ? economyBanner.querySelector("img") : null;
  let cachedDocHeight = 1;
  let cachedHeroHeight = 760;
  let cachedTimelineTop = 0;
  let cachedTimelineHeight = 1;
  let cachedEconTop = 0;
  let cachedEconHeight = 360;
  let cachedViewMid = window.innerHeight * 0.65;
  let cachedWinHeight = window.innerHeight;
  let lastScrollY = window.scrollY;
  let scrollVelocity = 0;
  let scrollTicking = false;
  let isScrollingNow = false;
  let scrollIdleTimer = null;
  let econInView = false;
  let timelineInView = false;
  let lastScrolledState = null;
  let lastBackToTopState = null;
  let lastHeroPy = "";
  let lastEconPy = "";
  let lastTimelineProgress = "";

  if (economyBanner && "IntersectionObserver" in window) {
    const econObs = new IntersectionObserver(
      (entries) => {
        econInView = entries[0].isIntersecting;
      },
      { rootMargin: "150px 0px", threshold: 0 }
    );
    econObs.observe(economyBanner);
  }

  if (timelineWrapper && "IntersectionObserver" in window) {
    const tlObs = new IntersectionObserver(
      (entries) => {
        timelineInView = entries[0].isIntersecting;
      },
      { rootMargin: "160px 0px", threshold: 0 }
    );
    tlObs.observe(timelineWrapper);
  }

  function cacheLayoutMetrics() {
    cachedWinHeight = window.innerHeight;
    cachedDocHeight = Math.max(1, document.documentElement.scrollHeight - cachedWinHeight);
    cachedViewMid = cachedWinHeight * 0.65;
    if (heroSectionEl) {
      cachedHeroHeight = Math.max(400, heroSectionEl.offsetHeight);
    }
    if (timelineWrapper) {
      const rect = timelineWrapper.getBoundingClientRect();
      cachedTimelineTop = rect.top + window.scrollY;
      cachedTimelineHeight = Math.max(1, rect.height);
    }
    if (economyBanner) {
      const eRect = economyBanner.getBoundingClientRect();
      cachedEconTop = eRect.top + window.scrollY;
      cachedEconHeight = Math.max(200, eRect.height);
    }
  }

  function updateScrollUI() {
    scrollTicking = false;
    const scrollY = window.scrollY;
    const delta = scrollY - lastScrollY;
    lastScrollY = scrollY;
    scrollVelocity = Math.max(-45, Math.min(45, delta * 0.55));

    const ratio = Math.min(1, Math.max(0, scrollY / cachedDocHeight));

    if (scrollProgress) scrollProgress.style.transform = `scaleX(${ratio.toFixed(4)})`;
    const isScrolled = scrollY > 40;
    if (navbar && isScrolled !== lastScrolledState) {
      lastScrolledState = isScrolled;
      navbar.classList.toggle("is-scrolled", isScrolled);
    }
    const showBackToTop = scrollY > 520;
    if (backToTopBtn && showBackToTop !== lastBackToTopState) {
      lastBackToTopState = showBackToTop;
      backToTopBtn.classList.toggle("is-visible-btn", showBackToTop);
    }

    if (timelineLine && timelineInView && window.innerWidth > 768) {
      const progress = Math.min(1, Math.max(0, (scrollY + cachedViewMid - cachedTimelineTop) / cachedTimelineHeight)).toFixed(4);
      if (progress !== lastTimelineProgress) {
        lastTimelineProgress = progress;
        timelineLine.style.transform = `scaleY(${progress})`;
      }
    }
  }

  function onScroll() {
    isScrollingNow = true;
    clearTimeout(scrollIdleTimer);
    scrollIdleTimer = setTimeout(() => {
      isScrollingNow = false;
    }, 160);
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateScrollUI);
    }
  }

  cacheLayoutMetrics();
  updateScrollUI();
  window.addEventListener("load", cacheLayoutMetrics);
  window.addEventListener("scroll", onScroll, { passive: true });

  let layoutResizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(layoutResizeTimer);
    layoutResizeTimer = setTimeout(() => {
      cacheLayoutMetrics();
      updateScrollUI();
    }, 160);
  });

  // Zero-reflow active section scroll-spy via IntersectionObserver
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const activeId = entry.target.id;
        navLinks.forEach((link) => {
          const sec = link.dataset.section;
          const match = sec === activeId || (activeId === "rakamlarla-bolu" && sec === "hero");
          link.classList.toggle("active", match);
        });
        dotItems.forEach((dot) => {
          dot.classList.toggle("active", dot.dataset.section === activeId);
        });
        mobileDrawerLinks.forEach((item) => {
          item.classList.toggle("is-active", item.getAttribute("href") === `#${activeId}`);
        });
      });
    },
    { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
  );
  sections.forEach((sec) => sectionObserver.observe(sec));

  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    });
  }

  /* ------------------------------------------------------------------------
     4. INTERSECTION OBSERVER: STAGGERED REVEALS & NUMERIC COUNTERS
     ------------------------------------------------------------------------ */
  document
    .querySelectorAll(".metrics-grid, .places-grid, .outdoor-grid")
    .forEach((grid) => {
      Array.from(grid.children).forEach((item, idx) => {
        item.style.setProperty("--stagger-i", String(idx % 4));
      });
    });

  document
    .querySelectorAll(".districts-photo-grid")
    .forEach((grid) => {
      Array.from(grid.children).forEach((item, idx) => {
        item.style.setProperty("--stagger-i", String(idx));
      });
    });

  document
    .querySelectorAll(".festivals-grid")
    .forEach((grid) => {
      Array.from(grid.children).forEach((item, idx) => {
        item.style.setProperty("--stagger-i", String(idx % 3));
      });
    });

  const revealEls = document.querySelectorAll(".reveal, .reveal-left, .reveal-right");
  const revealTimers = new WeakMap();
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const el = entry.target;
        const pending = revealTimers.get(el);
        if (pending) {
          clearTimeout(pending);
          revealTimers.delete(el);
        }

        if (entry.isIntersecting) {
          if (entry.intersectionRatio >= 0.1 || entry.boundingClientRect.height > window.innerHeight * 0.65) {
            const delay = Number(el.dataset.delay || 0);
            if (delay <= 0) {
              el.classList.add("is-visible");
              revealObserver.unobserve(el);
            } else {
              const timerId = setTimeout(() => {
                el.classList.add("is-visible");
                revealTimers.delete(el);
                revealObserver.unobserve(el);
              }, delay);
              revealTimers.set(el, timerId);
            }
          }
        }
      });
    },
    { threshold: [0, 0.12], rootMargin: "0px 0px -55px 0px" }
  );

  revealEls.forEach((el) => revealObserver.observe(el));

  const monumentEls = document.querySelectorAll(".timeline-showcase");
  if (monumentEls.length) {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      monumentEls.forEach((el) => el.classList.add("is-entered"));
    } else {
      const monumentObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-entered");
              monumentObs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.28, rootMargin: "0px 0px -65px 0px" }
      );
      monumentEls.forEach((el) => monumentObs.observe(el));
    }
  }

  const counters = document.querySelectorAll(".counter");
  const counterRafs = new WeakMap();
  function animateCounter(el) {
    const prevRaf = counterRafs.get(el);
    if (prevRaf) {
      cancelAnimationFrame(prevRaf);
      counterRafs.delete(el);
    }

    const target = Number(el.dataset.target || 0);
    const prefix = el.dataset.prefix || "";
    const suffix = el.dataset.suffix || "";

    if (prefersReducedMotion) {
      el.textContent = `${prefix}${target}${suffix}`;
      return;
    }

    const duration = 2200;
    const start = performance.now();

    function tick(now) {
      const elapsed = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      const current = Math.round(target * eased);
      el.textContent = `${prefix}${current}${suffix}`;
      if (elapsed < 1) {
        counterRafs.set(el, requestAnimationFrame(tick));
      } else {
        el.textContent = `${prefix}${target}${suffix}`;
        counterRafs.delete(el);
      }
    }

    counterRafs.set(el, requestAnimationFrame(tick));
  }

  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const el = entry.target;
        if (entry.isIntersecting) {
          animateCounter(el);
        } else if (!prefersReducedMotion) {
          const prevRaf = counterRafs.get(el);
          if (prevRaf) {
            cancelAnimationFrame(prevRaf);
            counterRafs.delete(el);
          }
          const prefix = el.dataset.prefix || "";
          const suffix = el.dataset.suffix || "";
          el.textContent = `${prefix}0${suffix}`;
        }
      });
    },
    { threshold: 0.35 }
  );

  counters.forEach((c) => counterObserver.observe(c));

  /* ------------------------------------------------------------------------
     5. CARD HOVER EFFECTS HANDLED IN PURE GPU CSS (ZERO MOUSEMOVE REPAINTS)
     ------------------------------------------------------------------------ */

  /* ------------------------------------------------------------------------
     6. PLACE CATEGORY FILTER WITH SLIDING EMERALD PILL
     ------------------------------------------------------------------------ */
  const filterBtns = document.querySelectorAll(".filter-btn");
  const filterPill = document.getElementById("filter-pill");
  const placeCards = document.querySelectorAll(".place-card");

  function moveFilterPill(activeBtn) {
    if (!filterPill || !activeBtn) return;
    if (window.innerWidth <= 600) {
      filterPill.style.opacity = "0";
      return;
    }
    filterPill.style.opacity = "1";
    filterPill.style.width = `${activeBtn.offsetWidth}px`;
    filterPill.style.transform = `translateX(${activeBtn.offsetLeft - 7}px)`;
  }

  const initialFilterBtn = document.querySelector(".filter-btn.active");
  if (initialFilterBtn) {
    requestAnimationFrame(() => moveFilterPill(initialFilterBtn));
  }
  window.addEventListener("resize", () => {
    const active = document.querySelector(".filter-btn.active");
    if (active) moveFilterPill(active);
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      filterBtns.forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", String(b === btn));
      });
      moveFilterPill(btn);

      placeCards.forEach((card) => {
        const categories = (card.dataset.category || "").split(" ");
        const matches = filter === "all" || categories.includes(filter);
        card.classList.remove("is-filtering-in");
        if (matches) {
          card.classList.remove("is-hidden-card");
          void card.offsetWidth;
          card.classList.add("is-filtering-in");
        } else {
          card.classList.add("is-hidden-card");
        }
      });
    });
  });

  /* ------------------------------------------------------------------------
     7. DESTINATION DETAIL MODAL (#place-modal)
     ------------------------------------------------------------------------ */
  const PLACES_DATA = {
    abant: {
      title: "Abant Gölü Tabiat Parkı",
      badge: "Tabiat Parkı",
      coords: "40°36'K • 31°16'D",
      bestTime: "Dört Mevsim",
      img: "assets/images/abant-lake.jpg",
      desc: "Bolu merkezine yaklaşık 34 km uzaklıkta, 1.328 metre yükseklikte yer alan Abant Gölü; etrafını saran sık çam ve köknar ormanları, nilüferlerle süslü kıyıları ve 7 kilometrelik yürüyüş-bisiklet parkuruyla Türkiye’nin en sevilen göl destinasyonlarından biridir.",
      highlights: [
        "7 km göl çevresi yürüyüş & bisiklet yolu",
        "Kıyı şeridinde beyaz nilüfer çiçekleri",
        "Sonbaharda sarı-kırmızı yaprak şöleni",
        "Kışın donan göl yüzeyi ve kar manzarası"
      ]
    },
    yedigoller: {
      title: "Yedigöller Milli Parkı",
      badge: "Milli Park",
      coords: "40°56'K • 31°44'D",
      bestTime: "İlkbahar & Sonbahar",
      img: "assets/images/yedigoller.jpg",
      desc: "Büyükgöl, Seringöl, Deringöl, Nazlıgöl, Küçükgöl, İncegöl ve Sazlıgöl olmak üzere yedi heyelan set gölünden oluşan milli park; şelaleleri, dilek çeşmesi, ahşap köprüleri ve kayın-gürgen ormanlarının sonbahar renk cümbüşüyle fotoğrafçıların ve kampçıların vazgeçilmezidir.",
      highlights: [
        "7 birbirine bağlı heyelan set gölü",
        "Kapankaya Seyir Terası panaroması",
        "Doğa kampı ve foto safari rotaları",
        "Şelaleler ve Gülen Kayalar doğa yürüyüşü"
      ]
    },
    golcuk: {
      title: "Gölcük Tabiat Parkı",
      badge: "Simge Mekan",
      coords: "40°39'K • 31°37'D",
      bestTime: "Sabah Saatleri",
      img: "assets/images/hero-golcuk.jpg",
      desc: "Bolu şehir merkezine sadece 13 km mesafede bulunan suni set gölü; kıyısındaki meşhur ahşap Devlet Konukevi’nin suya vuran yansımasıyla Bolu’nun kartpostallık simgesidir. Çevresindeki yürüyüş parkuru her mevsim huzur sunar.",
      highlights: [
        "İkonik ahşap Devlet Konukevi silüeti",
        "Merkeze 13 km kolay ulaşım",
        "Göl çevresi yürüyüş & piknik alanları",
        "Kır kahvelerinde orman manzaralı mola"
      ]
    },
    goynuk: {
      title: "Göynük",
      badge: "Tarihi Kasaba",
      coords: "40°24'K • 30°47'D",
      bestTime: "İlkbahar & Sonbahar",
      img: "assets/images/goynuk-mudurnu.jpg",
      desc: "Tarihi Osmanlı evleri, cumbalı ahşap konakları ve dingin sokak yaşamıyla öne çıkan Göynük; Kurtuluş Savaşı anısına dikilen Zafer Kulesi, Akşemseddin Hazretleri Türbesi ve yöresel Uğut tatlısıyla tanınır.",
      highlights: [
        "Tescilli Osmanlı ahşap sivil mimarisi",
        "Tepeye hakim tarihi Zafer Kulesi",
        "Akşemseddin Türbesi & Gazi Süleyman Paşa Camii",
        "Yöresel Göynük Uğut tatlısı & el dokuması"
      ]
    },
    mudurnu: {
      title: "Mudurnu",
      badge: "Tarihi Kasaba",
      coords: "40°28'K • 31°12'D",
      bestTime: "Tüm Yıl",
      img: "assets/images/mudurnu-konaklar.jpg",
      desc: "Tarihi İpek Yolu güzergahında yer alan Mudurnu; Armutçular ve Kazanlar konakları, Yıldırım Bayezid Camii ve Hamamı, asırlık Demirciler Çarşısı ve yüzlerce yıllık Esnaf Duası geleneğiyle yaşayan bir tarihtir.",
      highlights: [
        "Yıldırım Bayezid Camii & Saat Kulesi",
        "Tarihi Demirciler Çarşısı & Ahi duası",
        "Korunmuş tarihi konaklar ve sokaklar",
        "Meşhur Mudurnu Saray Helvası"
      ]
    },
    kartalkaya: {
      title: "Kartalkaya Kayak Merkezi",
      badge: "Kış Turizmi",
      coords: "40°35'K • 31°48'D",
      bestTime: "Aralık – Nisan",
      img: "assets/images/kartalkaya-nature.jpg",
      desc: "Köroğlu Dağları’nın zirvelerinde 2.000–2.200 metre rakımda kurulu Kartalkaya; yüksek kar kalitesi, çam ormanları arasından süzülen kayak ve snowboard pistleri, kızak alanları ve dağ otelleriyle Türkiye’nin en önemli kış sporları merkezlerindendir.",
      highlights: [
        "Aralık – Nisan arası kaliteli toz kar",
        "Her seviyeye uygun kayak & snowboard pistleri",
        "Çam ormanlarıyla çevrili alp atmosferi",
        "Modern telesiyej ve dağ konaklama tesisleri"
      ]
    },
    akkaya: {
      title: "Akkaya Travertenleri",
      badge: "Jeolojik Harika",
      coords: "40°41'K • 31°31'D",
      bestTime: "İlkbahar & Yaz",
      img: "assets/images/akkaya-traverten.jpg",
      desc: "'Bolu’nun Pamukkale’si' olarak anılan Akkaya Travertenleri; mineral içerikli termal kaynak sularının yemyeşil bir orman vadisi içinde oluşturduğu bembeyaz basamaklar ve turkuaz havuzcuklarıyla benzersiz bir doğa sürprizidir.",
      highlights: [
        "Bembeyaz doğal mineral traverten teraslar",
        "Yeşil orman ve kayalıklarla eşsiz kontrast",
        "Doğal maden suyu ve serin piknik alanı",
        "Merkez – Mudurnu yolu üzerinde kolay erişim"
      ]
    },
    sunnet: {
      title: "Sünnet Gölü, Yaylalar & Karacasu Termal",
      badge: "Doğa & Termal",
      coords: "40°27'K • 30°57'D",
      bestTime: "Tüm Yıl",
      img: "assets/images/sunnet-golu.jpg",
      desc: "Göynük sınırlarında sık çam ormanlarının kucağındaki sakin Sünnet Gölü, Aladağ ve Sarıalan yaylalarının temiz havası ve merkeze yakın Karacasu Kaplıcaları’nın şifalı termal suları; hem dinlenmek hem sağlık bulmak isteyenlerin gözdesidir.",
      highlights: [
        "Kalabalıktan uzak huzurlu Sünnet Gölü",
        "Sarıalan & Aladağ yaylalarında trekking",
        "Karacasu’da şifalı termal ve rehabilitasyon suları",
        "Kamp, karavan ve olta balıkçılığı imkanları"
      ]
    }
  };

  const modalBackdrop = document.getElementById("place-modal");
  const modalCloseBtn = document.getElementById("modal-close");
  const modalImg = document.getElementById("modal-img");
  const modalBadge = document.getElementById("modal-badge");
  const modalCoords = document.getElementById("modal-coords");
  const modalBestTime = document.getElementById("modal-best-time");
  const modalTitle = document.getElementById("modal-title");
  const modalDesc = document.getElementById("modal-desc");
  const modalHighlights = document.getElementById("modal-highlights");
  let activePlaceModalKey = null;
  let activeEduPhotoKey = null;
  let activeFestivalModalKey = null;

  /* ------------------------------------------------------------------------
     7B. DIRECTIONS FROM THE VISITOR'S LOCATION
     Asks for the location only on click, then hands it to Google Maps.
     ------------------------------------------------------------------------ */
  const ROUTE_TARGETS = {
    merkez: "Bolu Merkez, Bolu",
    gerede: "Gerede, Bolu",
    mengen: "Mengen, Bolu",
    yenicaga: "Yeniçağa, Bolu",
    dortdivan: "Dörtdivan, Bolu",
    kibriscik: "Kıbrıscık, Bolu",
    seben: "Seben, Bolu",
    mudurnu: "Mudurnu, Bolu",
    goynuk: "Göynük, Bolu",
    abant: "Abant Gölü, Bolu",
    yedigoller: "Yedigöller Milli Parkı, Bolu",
    golcuk: "Gölcük Tabiat Parkı, Bolu",
    kartalkaya: "Kartalkaya Kayak Merkezi, Bolu",
    akkaya: "Akkaya Travertenleri, Bolu",
    sunnet: "Sünnet Gölü, Göynük, Bolu",
    baibu: "Bolu Abant İzzet Baysal Üniversitesi Gölköy Kampüsü, Bolu"
  };
  const ROUTE_TEXT = {
    tr: {
      locating: "Konumunuz alınıyor… Tarayıcı izin isterse “İzin ver”i seçin.",
      ready: "Rotanız hazır. Harita açılmadıysa aşağıdaki düğmeye basın.",
      denied: "Konum izni verilmedi. Haritayı yine de açabilir, başlangıç noktasını kendiniz yazabilirsiniz.",
      failed: "Konumunuz şu an alınamadı. Haritayı açıp başlangıç noktasını kendiniz seçebilirsiniz.",
      openRoute: "Rotayı Google Haritalar’da Aç →",
      openMap: "Google Haritalar’ı Aç →"
    },
    en: {
      locating: "Getting your location… Choose “Allow” if the browser asks.",
      ready: "Your route is ready. If the map did not open, use the button below.",
      denied: "Location access was not allowed. You can still open the map and type your starting point.",
      failed: "Your location could not be found right now. You can open the map and choose a starting point.",
      openRoute: "Open Route in Google Maps →",
      openMap: "Open Google Maps →"
    }
  };
  const placeRouteBox = document.getElementById("place-route");
  const mapRouteBox = document.getElementById("map-route");
  let routeRequestId = 0;

  function resetRoute(box) {
    routeRequestId++;
    const btn = box.querySelector(".route-btn");
    btn.disabled = false;
    box.querySelector(".route-status").hidden = true;
    box.querySelector(".route-link").hidden = true;
  }

  function routeUrl(key, coords) {
    const params = new URLSearchParams({ api: "1", destination: ROUTE_TARGETS[key], travelmode: "driving" });
    if (coords) params.set("origin", `${coords.latitude.toFixed(5)},${coords.longitude.toFixed(5)}`);
    return `https://www.google.com/maps/dir/?${params}`;
  }

  function startRoute(box, key) {
    if (!box || !ROUTE_TARGETS[key]) return;
    resetRoute(box);
    const requestId = routeRequestId;
    const text = ROUTE_TEXT[currentLang];
    const btn = box.querySelector(".route-btn");
    const status = box.querySelector(".route-status");
    const link = box.querySelector(".route-link");

    const finish = (message, linkLabel, coords) => {
      // The visitor closed the window or picked another place meanwhile
      if (requestId !== routeRequestId) return;
      const url = routeUrl(key, coords);
      btn.disabled = false;
      status.textContent = message;
      link.textContent = linkLabel;
      link.href = url;
      link.hidden = false;
      link.scrollIntoView({ block: "nearest" });
      if (coords) {
        // May be blocked when the permission prompt took long; the link above covers that
        const tab = window.open(url, "_blank");
        if (tab) tab.opener = null;
      }
    };

    status.hidden = false;
    if (!("geolocation" in navigator)) {
      finish(text.failed, text.openMap);
      return;
    }
    btn.disabled = true;
    status.textContent = text.locating;
    navigator.geolocation.getCurrentPosition(
      (pos) => finish(text.ready, text.openRoute, pos.coords),
      (err) => finish(err.code === 1 ? text.denied : text.failed, text.openMap),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 }
    );
  }

  if (placeRouteBox) {
    placeRouteBox.querySelector(".route-btn").addEventListener("click", () => startRoute(placeRouteBox, activePlaceModalKey));
  }
  if (mapRouteBox) {
    mapRouteBox.querySelector(".route-btn").addEventListener("click", () => startRoute(mapRouteBox, activeMapKey));
  }
  document.querySelectorAll(".card-route-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openPlaceModal(btn.dataset.route);
      startRoute(placeRouteBox, btn.dataset.route);
    });
  });

  function showModalData(data) {
    if (!data || !modalBackdrop) return;

    modalImg.referrerPolicy = data.referrerPolicy || "";
    if (data.fallback) {
      modalImg.onerror = () => {
        modalImg.onerror = null;
        modalImg.src = data.fallback;
      };
    } else {
      modalImg.onerror = null;
    }

    modalImg.style.objectPosition = data.imgPos || "50% 50%";
    modalImg.src = data.img;
    modalImg.alt = data.title;
    modalBadge.textContent = data.badge;
    if (modalCoords) modalCoords.textContent = data.coords || "";
    modalBestTime.textContent = data.bestTime;
    modalTitle.textContent = data.title;
    modalDesc.textContent = data.desc;
    modalHighlights.innerHTML = data.highlights.map((item) => `<li>✓ ${item}</li>`).join("");
    if (placeRouteBox) {
      placeRouteBox.hidden = !activePlaceModalKey;
      resetRoute(placeRouteBox);
    }

    showDialog(modalBackdrop, modalCloseBtn);
  }

  function openPlaceModal(key) {
    const base = PLACES_DATA[key];
    if (!base) return;
    activePlaceModalKey = key;
    activeEduPhotoKey = null;
    activeFestivalModalKey = null;
    const en = getEn();
    const override = en && en.placesData && en.placesData[key] ? en.placesData[key] : null;
    showModalData(override ? { ...base, ...override } : base);
  }

  function closePlaceModal() {
    if (!modalBackdrop || !modalBackdrop.classList.contains("is-open")) return;
    activePlaceModalKey = null;
    activeEduPhotoKey = null;
    activeFestivalModalKey = null;
    if (placeRouteBox) resetRoute(placeRouteBox);
    hideDialog(modalBackdrop);
  }

  document.querySelectorAll(".detail-trigger").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openPlaceModal(btn.dataset.place);
    });
  });

  placeCards.forEach((card) => {
    card.addEventListener("click", () => {
      openPlaceModal(card.dataset.place);
    });
  });

  if (modalCloseBtn) modalCloseBtn.addEventListener("click", closePlaceModal);
  if (modalBackdrop) {
    modalBackdrop.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) closePlaceModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closePlaceModal();
  });

  /* ------------------------------------------------------------------------
     8. 4 MEVSİM BOLU ETKİLEŞİMLİ PANEL
     ------------------------------------------------------------------------ */
  const SEASONS_DATA = {
    ilkbahar: {
      title: "İlkbahar: Şelaleler & Çam Kokusu",
      desc: "Karların erimesiyle coşan Yedigöller şelaleleri, Abant kıyısında açan nilüferler ve taze çam filizleriyle Bolu’nun en taze, oksijeni en yüksek dönemi.",
      tags: ["Yedigöller Doğa Yürüyüşü", "Abant Çevresi Bisiklet", "Akkaya Travertenleri"],
      badge: "Nisan – Haziran",
      spot: "Önerilen Durak: Abant & Gölcük",
      tip: "Sabahın erken saatlerinde göl üzerindeki sis manzarasını kaçırmayın."
    },
    yaz: {
      title: "Yaz: Serin Yaylalar & Göllerde Ferahlık",
      desc: "Büyük şehirlerin bunaltıcı sıcaklarından kaçıp Sarıalan ve Aladağ yaylalarının serin çam gölgelerinde nefes almak, kamp ve piknik yapmak için ideal mevsim.",
      tags: ["Aladağ & Sarıalan Yaylaları", "Sünnet Gölü Kampı", "Göynük & Mudurnu Gezisi"],
      badge: "Temmuz – Ağustos",
      spot: "Önerilen Durak: Yaylalar & Sünnet Gölü",
      tip: "Akşamları yayla havası serinlediğinden yanınıza hafif bir hırka alın."
    },
    sonbahar: {
      title: "Sonbahar: Yedigöller’de Renk Şöleni",
      desc: "Yeşilin, sarının, turuncunun ve kızılın binbir tonunun göl sularına yansıdığı, doğa fotoğrafçılarının Türkiye’deki bir numaralı sonbahar rotası.",
      tags: ["Yedigöller Foto Safari", "Gölcük Sonbahar Yansımaları", "Mengen Gastronomi Rotası"],
      badge: "Eylül – Kasım",
      spot: "Önerilen Durak: Yedigöller Milli Parkı",
      tip: "Virajlı orman yollarında keyifli bir sürüş için sabah erken yola çıkın."
    },
    kis: {
      title: "Kış: Kartalkaya’da Kar & Termal Şifa",
      desc: "Köroğlu Dağları’nda beyaz örtüyle kaplı çam ormanları arasında kayak keyfi yapıp, akşamında Karacasu kaplıcalarının sıcak sularında dinlenme zamanı.",
      tags: ["Kartalkaya Kayak & Snowboard", "Karacasu Termal Kaplıcaları", "Buz Tutan Abant Manzarası"],
      badge: "Aralık – Mart",
      spot: "Önerilen Durak: Kartalkaya & Karacasu",
      tip: "Kış lastiği ve zincir hazırlığıyla dağ yollarında güvenle seyahat edin."
    }
  };

  const seasonBtns = document.querySelectorAll(".season-btn");
  const seasonDisplay = document.getElementById("season-display");
  const seasonTitle = document.getElementById("season-title");
  const seasonDesc = document.getElementById("season-desc");
  const seasonHighlights = document.getElementById("season-highlights");
  const seasonBadge = document.getElementById("season-badge");
  const seasonSpot = document.getElementById("season-spot");
  const seasonTip = document.getElementById("season-tip");
  let activeSeasonKey = "ilkbahar";

  function applySeasonPanel(key, syncCompare) {
    const en = getEn();
    const src = en && en.seasonsData && en.seasonsData[key] ? en.seasonsData[key] : SEASONS_DATA[key];
    if (!src) return;
    activeSeasonKey = key;

    seasonBtns.forEach((b) => {
      const match = b.dataset.season === key;
      b.classList.toggle("active", match);
      b.setAttribute("aria-selected", String(match));
    });

    if (seasonDisplay) seasonDisplay.dataset.theme = key;
    if (seasonTitle) seasonTitle.textContent = src.title;
    if (seasonDesc) seasonDesc.textContent = src.desc;
    if (seasonHighlights) seasonHighlights.innerHTML = src.tags.map((t) => `<span>${t}</span>`).join("");
    if (seasonBadge) seasonBadge.textContent = src.badge;
    if (seasonSpot) seasonSpot.textContent = src.spot;
    if (seasonTip) seasonTip.textContent = src.tip;

    if (syncCompare && typeof setCompareScene === "function") {
      if (key === "sonbahar") {
        setCompareScene("yedigoller");
      } else if (key === "kis") {
        setCompareScene("abant");
      } else {
        setCompareScene("golcuk");
      }
    }
  }

  seasonBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      applySeasonPanel(btn.dataset.season, true);
    });
  });

  /* ------------------------------------------------------------------------
     8B. SEASONAL BEFORE/AFTER PHOTO COMPARISON SLIDER (#mevsim-karsilastir)
     ------------------------------------------------------------------------ */
  const COMPARE_SCENES = {
    golcuk: {
      leftImg: "assets/images/compare-golcuk-summer.jpg",
      rightImg: "assets/images/compare-golcuk-winter.jpg",
      leftLabel: "Yaz • Gölcük",
      rightLabel: "Kış • Gölcük",
      leftAlt: "Yaz mevsiminde yemyeşil Gölcük Tabiat Parkı ve Devlet Konukevi",
      rightAlt: "Kış mevsiminde karla kaplı Gölcük Tabiat Parkı ve Devlet Konukevi"
    },
    abant: {
      leftImg: "assets/images/compare-abant-summer.jpg",
      rightImg: "assets/images/compare-abant-winter.jpg",
      leftLabel: "Yaz • Abant Gölü",
      rightLabel: "Kış • Abant Gölü",
      leftAlt: "Yaz mevsiminde güneşli Abant Gölü kıyısı ve ormanları",
      rightAlt: "Kış mevsiminde karla ve buzla kaplı Abant Gölü kıyısı"
    },
    yedigoller: {
      leftImg: "assets/images/compare-yedigoller-summer.jpg",
      rightImg: "assets/images/compare-yedigoller-autumn.jpg",
      leftLabel: "Yaz • Yedigöller",
      rightLabel: "Sonbahar • Yedigöller",
      leftAlt: "Yaz mevsiminde yemyeşil ormanlarla çevrili Yedigöller",
      rightAlt: "Sonbahar yapraklarıyla kaplı Yedigöller kıyısı"
    }
  };

  const compareStage = document.getElementById("compare-stage");
  const compareRange = document.getElementById("compare-range");
  const compareBeforeImg = document.getElementById("compare-before-img");
  const compareAfterImg = document.getElementById("compare-after-img");
  const compareLabelLeft = document.getElementById("compare-label-left");
  const compareLabelRight = document.getElementById("compare-label-right");
  const compareSceneBtns = document.querySelectorAll(".compare-scene-btn");
  let activeCompareKey = "golcuk";

  function setComparePos(pct) {
    const clamped = Math.max(5, Math.min(95, Number(pct) || 50));
    if (compareStage) compareStage.style.setProperty("--pos", `${clamped}%`);
    if (compareRange && Number(compareRange.value) !== Math.round(clamped)) {
      compareRange.value = String(Math.round(clamped));
    }
  }

  function setCompareScene(key) {
    const trScene = COMPARE_SCENES[key];
    if (!trScene) return;
    activeCompareKey = key;
    const en = getEn();
    const enScene = en && en.compareScenes && en.compareScenes[key] ? en.compareScenes[key] : null;

    compareSceneBtns.forEach((btn) => {
      const match = btn.dataset.compare === key;
      btn.classList.toggle("active", match);
      btn.setAttribute("aria-selected", String(match));
    });

    if (compareBeforeImg) {
      compareBeforeImg.src = trScene.leftImg;
      compareBeforeImg.alt = enScene ? enScene.leftAlt : trScene.leftAlt;
    }
    if (compareAfterImg) {
      compareAfterImg.src = trScene.rightImg;
      compareAfterImg.alt = enScene ? enScene.rightAlt : trScene.rightAlt;
    }
    if (compareLabelLeft) compareLabelLeft.textContent = enScene ? enScene.leftLabel : trScene.leftLabel;
    if (compareLabelRight) compareLabelRight.textContent = enScene ? enScene.rightLabel : trScene.rightLabel;
  }

  let compareUserInteracted = false;
  let compareNudgeRaf = null;

  function stopCompareNudge() {
    compareUserInteracted = true;
    if (compareNudgeRaf) {
      cancelAnimationFrame(compareNudgeRaf);
      compareNudgeRaf = null;
    }
  }

  if (compareRange) {
    compareRange.addEventListener("pointerdown", stopCompareNudge, { passive: true });
    compareRange.addEventListener("input", () => {
      stopCompareNudge();
      setComparePos(compareRange.value);
    });
  }

  if (compareStage) {
    let compareDragging = false;
    function updateFromPointer(clientX) {
      const rect = compareStage.getBoundingClientRect();
      if (!rect.width) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      setComparePos(pct);
    }

    compareStage.addEventListener("pointerdown", (e) => {
      stopCompareNudge();
      compareDragging = true;
      updateFromPointer(e.clientX);
    });

    if (!prefersReducedMotion && "IntersectionObserver" in window) {
      const nudgeObs = new IntersectionObserver(
        (entries) => {
          if (!entries[0].isIntersecting) return;
          nudgeObs.disconnect();
          if (compareUserInteracted) return;
          const start = performance.now();
          const duration = 1350;
          function stepNudge(now) {
            if (compareUserInteracted) return;
            const t = Math.min(1, (now - start) / duration);
            const eased = Math.sin(t * Math.PI * 2) * (1 - t * 0.15) * 9;
            setComparePos(50 + eased);
            if (t < 1) {
              compareNudgeRaf = requestAnimationFrame(stepNudge);
            } else {
              setComparePos(50);
              compareNudgeRaf = null;
            }
          }
          compareNudgeRaf = requestAnimationFrame(stepNudge);
        },
        { threshold: 0.45 }
      );
      nudgeObs.observe(compareStage);
    }
    window.addEventListener("pointermove", (e) => {
      if (compareDragging) updateFromPointer(e.clientX);
    });
    window.addEventListener("pointerup", () => {
      compareDragging = false;
    });
    window.addEventListener("pointercancel", () => {
      compareDragging = false;
    });
  }

  compareSceneBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      setCompareScene(btn.dataset.compare);
    });
  });

  /* ------------------------------------------------------------------------
     8C. YEAR-ROUND BOLU FESTIVALS CALENDAR FILTER (#festivaller)
     ------------------------------------------------------------------------ */
  const festivalFilterBtns = document.querySelectorAll(".festival-filter-btn");
  const festivalCards = document.querySelectorAll(".festival-card");

  function filterFestivals(seasonKey) {
    festivalFilterBtns.forEach((b) => {
      const match = b.dataset.fseason === seasonKey;
      b.classList.toggle("active", match);
      b.setAttribute("aria-selected", String(match));
    });

    let visibleIdx = 0;
    festivalCards.forEach((card) => {
      const match = seasonKey === "all" || card.dataset.fseason === seasonKey;
      card.classList.remove("is-filtering-in");
      if (match) {
        card.classList.remove("is-hidden-card");
        card.classList.add("is-visible");
        card.style.setProperty("--stagger-i", String(visibleIdx % 3));
        visibleIdx++;
        void card.offsetWidth;
        card.classList.add("is-filtering-in");
      } else {
        card.classList.add("is-hidden-card");
      }
    });
  }

  const FESTIVALS_DATA = {
    "izzet-baysal": {
      title: "İzzet Baysal Şükran Günleri",
      badge: "İlkbahar • Mayıs",
      bestTime: "Bolu Merkez & BAİBÜ",
      img: "assets/images/festival-izzet-baysal.jpg",
      imgPos: "50% 42%",
      desc: "Her yıl Mayıs ayında düzenlenen İzzet Baysal Şükran Günleri, Bolu’ya eğitim ve sağlık alanında 146’yı aşkın eser kazandıran hayırsever İzzet Baysal’ı anma ve teşekkür geleneğidir. Kent meydanından Gölköy Kampüsü’ne uzanan programlar Boluluları ve öğrencileri aynı duyguda buluşturur.",
      highlights: [
        "Kent Meydanı & BAİBÜ törenleri",
        "İzzet Baysal eserleri sergileri",
        "Öğrenci konserleri & bilim-sanat söyleşileri",
        "Geleneksel şükran yürüyüşü"
      ]
    },
    aksemseddin: {
      title: "Akşemseddin Hz. Anma Günü",
      badge: "İlkbahar • Mayıs Sonu",
      bestTime: "Göynük • Tarihi Merkez",
      img: "assets/images/festival-aksemseddin.jpg",
      imgPos: "50% 56%",
      desc: "Fatih Sultan Mehmet’in hocası Akşemseddin Hazretleri’nin Göynük’te yaşattığı ilmi ve manevi mirası anan buluşmalardır. Tarihi ahşap konakların sıralandığı sokaklarda dinletiler, paneller ve geleneksel ikramlarla ilçe dört bir yandan ziyaretçi ağırlar.",
      highlights: [
        "Akşemseddin Türbesi & Gazi Süleyman Paşa Camii",
        "Tasavvuf musikisi dinletileri",
        "Geleneksel Göynük ikramları & Uğut",
        "Tarihi konak sokaklarında el sanatları"
      ]
    },
    koroglu: {
      title: "Uluslararası Köroğlu Festivali",
      badge: "Yaz • Ağustos",
      bestTime: "Bolu Merkez & Dörtdivan",
      img: "assets/images/festival-koroglu.jpg",
      imgPos: "50% 34%",
      desc: "Bolu’nun efsanevi halk kahramanı Köroğlu’nun adalet, yiğitlik ve özgürlük hikayesini yaşatan en büyük yaz festivalidir. Bolu Merkez ve Köroğlu’nun memleketi Dörtdivan’da düzenlenen etkinlikler kültürel buluşmaya dönüşür.",
      highlights: [
        "Atlı cirit ve geleneksel okçuluk gösterileri",
        "Köroğlu destanı & halk ozanları",
        "Türk dünyası halk oyunları & konserler",
        "Dörtdivan yayla şöleni"
      ]
    },
    "mengen-ascilik": {
      title: "Uluslararası Mengen Aşçılık Festivali",
      badge: "Sonbahar • Eylül",
      bestTime: "Mengen",
      img: "assets/images/festival-mengen.webp",
      imgPos: "50% 42%",
      desc: "Osmanlı saray mutfağından günümüze usta şefler yetiştiren Mengen’de her Eylül’ün ilk haftası düzenlenen köklü lezzet buluşmasıdır. Dev kazanlarda pişen yöresel yemekler, yarışmalar ve atölyelerle gastronomi dünyası Bolu’da toplanır.",
      highlights: [
        "Usta şeflerden kazan yemekleri & Mengen Pilavı",
        "Ulusal ve uluslararası gastronomi yarışmaları",
        "Mengen Aşçılık Lisesi & akademi buluşması",
        "Yöresel lezzet stantları ve atölyeler"
      ]
    },
    "gerede-panayiri": {
      title: "Asırlık Gerede Panayırı",
      badge: "Sonbahar • Eylül",
      bestTime: "Gerede",
      img: "assets/images/festival-gerede.jpg",
      imgPos: "50% 58%",
      desc: "Yüzyıllardır süren Gerede Hayvan ve Emtia Panayırı, Batı Karadeniz’in en canlı geleneksel ticaret ve kültür buluşmalarından biridir. Eylül ortasından sonuna kadar kurulan stantlar, bölge halkını ve çevre illerden gelen ziyaretçileri bir araya getirir.",
      highlights: [
        "Asırlık geleneksel emtia ve yöresel ürün pazarı",
        "Meşhur kızarmış kaz eti ve şakşak helvası",
        "Gerede el sanatları ve deri ürünleri",
        "Çevre illerden gelen canlı panayır atmosferi"
      ]
    },
    "kartalkaya-kis": {
      title: "Kartalkaya & Arkut Kış Sezonu",
      badge: "Kış • Aralık – Mart",
      bestTime: "Kartalkaya & Gerede Arkut",
      img: "assets/images/kartalkaya-nature.jpg",
      imgPos: "50% 45%",
      desc: "Köroğlu Dağları’nın yüksek çam ormanları içinde açılan kış sezonu, hem kayak ve snowboard tutkunlarını hem de profesyonel sporcuları Bolu’da buluşturur. Kartalkaya’daki pistler ve Gerede Arkut Dağı’ndaki parkurlar kış boyunca hareketlidir.",
      highlights: [
        "Köroğlu zirvelerinde alp disiplini & snowboard",
        "Gerede Arkut Dağı’nda kayaklı koşu & biatlon",
        "Kar şenlikleri ve aile kış etkinlikleri",
        "Çam ormanları içinde kış konaklaması"
      ]
    }
  };

  function openFestivalModal(key) {
    const base = FESTIVALS_DATA[key];
    if (!base) return;
    activeFestivalModalKey = key;
    activePlaceModalKey = null;
    activeEduPhotoKey = null;
    const en = getEn();
    const override = en && en.festivalsData && en.festivalsData[key] ? en.festivalsData[key] : null;
    showModalData(override ? { ...base, ...override } : base);
  }

  document.querySelectorAll(".festival-detail-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openFestivalModal(btn.dataset.festival);
    });
  });

  festivalCards.forEach((card) => {
    card.addEventListener("click", () => {
      openFestivalModal(card.dataset.festival);
    });
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openFestivalModal(card.dataset.festival);
      }
    });
  });

  festivalFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterFestivals(btn.dataset.fseason);
    });
  });

  /* ------------------------------------------------------------------------
     8B. SPORTS SHOWCASE: EACH PHOTO IS PAIRED WITH ITS OWN TEXT (#diger-sporlar)
     ------------------------------------------------------------------------ */
  const sportShow = document.getElementById("sport-show");
  if (sportShow) {
    const sportSlides = Array.from(sportShow.querySelectorAll(".sport-slide"));
    const sportTabs = Array.from(document.querySelectorAll(".sport-tab"));
    const sportCounter = document.getElementById("sport-counter");
    let sportIndex = 0;

    const goToSport = (index) => {
      sportIndex = (index + sportSlides.length) % sportSlides.length;
      sportSlides.forEach((slide, i) => slide.classList.toggle("is-active", i === sportIndex));
      sportTabs.forEach((tab, i) => {
        tab.classList.toggle("is-active", i === sportIndex);
        tab.setAttribute("aria-pressed", String(i === sportIndex));
      });
      sportCounter.textContent = `${sportIndex + 1} / ${sportSlides.length}`;
    };

    sportTabs.forEach((tab, i) => tab.addEventListener("click", () => goToSport(i)));
    document.getElementById("sport-prev").addEventListener("click", () => goToSport(sportIndex - 1));
    document.getElementById("sport-next").addEventListener("click", () => goToSport(sportIndex + 1));
    sportShow.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      goToSport(sportIndex + (e.key === "ArrowRight" ? 1 : -1));
    });

    let sportTouch = null;
    sportShow.addEventListener("touchstart", (e) => { sportTouch = e.changedTouches[0]; }, { passive: true });
    sportShow.addEventListener("touchend", (e) => {
      if (!sportTouch) return;
      const dx = e.changedTouches[0].clientX - sportTouch.clientX;
      const dy = e.changedTouches[0].clientY - sportTouch.clientY;
      sportTouch = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) goToSport(sportIndex + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     9. BAİBÜ HERO PHOTO CAROUSEL (5 CAMPUS & HOSPITAL SLIDES)
     ------------------------------------------------------------------------ */
  const EDU_SLIDES = [
    {
      src: "assets/images/baibu-golkoy-havadan.jpg",
      fallback: "assets/images/baibu-campus-bolu.jpg",
      alt: "Bolu Abant İzzet Baysal Üniversitesi Gölköy Ana Yerleşkesi havadan görünümü",
      label: "BAİBÜ Gölköy Ana Yerleşkesi"
    },
    {
      src: "assets/images/baibu-hukuk-fakultesi.jpg",
      fallback: "assets/images/baibu-campus-bolu.jpg",
      alt: "BAİBÜ Gölköy Kampüsü Hukuk Fakültesi binası",
      label: "BAİBÜ Hukuk Fakültesi • Gölköy"
    },
    {
      src: "https://izzetbaysalvakfi.org.tr/app/files/5314_7644_1811-IB-TipFakultesi-MorfolojiVeDekanlik2.jpg",
      fallback: "assets/images/baibu-campus-bolu.jpg",
      alt: "BAİBÜ Tıp Fakültesi Morfoloji ve Dekanlık Binası",
      label: "Tıp Fakültesi & Morfoloji Binası"
    },
    {
      src: "https://izzetbaysalvakfi.org.tr/app/files/9314_7644_1161-IB-ArastirmaVeUygulama.jpg",
      fallback: "assets/images/baibu-campus-bolu.jpg",
      alt: "Bolu AİBÜ İzzet Baysal Eğitim ve Araştırma Hastanesi",
      label: "İzzet Baysal Araştırma Hastanesi"
    },
    {
      src: "https://izzetbaysalvakfi.org.tr/app/files/4514_7644_2027-IB-FizikTedaviVeRehabilitasyon.jpg",
      fallback: "assets/images/baibu-campus-bolu.jpg",
      alt: "İzzet Baysal Fizik Tedavi ve Rehabilitasyon Hastanesi",
      label: "Fizik Tedavi & Rehabilitasyon"
    }
  ];

  const eduSlider = document.getElementById("edu-slider");
  const eduSliderImg = document.getElementById("edu-slider-img");
  const eduSliderLabel = document.getElementById("edu-slider-label");
  const eduSliderCounter = document.getElementById("edu-slider-counter");
  const eduSliderPrev = document.getElementById("edu-slider-prev");
  const eduSliderNext = document.getElementById("edu-slider-next");
  const eduSliderDots = document.querySelectorAll(".edu-slider-dot");
  let eduSlideIndex = 0;

  function goToEduSlide(index, skipSwapAnim) {
    if (!eduSliderImg) return;
    eduSlideIndex = (index + EDU_SLIDES.length) % EDU_SLIDES.length;
    const baseSlide = EDU_SLIDES[eduSlideIndex];
    const en = getEn();
    const enSlide = en && en.eduSlides && en.eduSlides[eduSlideIndex] ? en.eduSlides[eduSlideIndex] : null;

    if (!skipSwapAnim) {
      eduSliderImg.classList.add("is-swapping");
      eduSliderImg.referrerPolicy = baseSlide.src.startsWith("http") ? "no-referrer" : "";
      eduSliderImg.onerror = () => {
        eduSliderImg.onerror = null;
        eduSliderImg.src = baseSlide.fallback;
      };
      eduSliderImg.src = baseSlide.src;
      requestAnimationFrame(() => {
        setTimeout(() => eduSliderImg.classList.remove("is-swapping"), 140);
      });
    }
    eduSliderImg.alt = enSlide ? enSlide.alt : baseSlide.alt;

    if (eduSliderLabel) eduSliderLabel.textContent = enSlide ? enSlide.label : baseSlide.label;
    if (eduSliderCounter) eduSliderCounter.textContent = `${eduSlideIndex + 1} / ${EDU_SLIDES.length}`;

    eduSliderDots.forEach((dot, idx) => {
      const isActive = idx === eduSlideIndex;
      dot.classList.toggle("active", isActive);
      dot.setAttribute("aria-selected", String(isActive));
    });
  }

  if (eduSliderPrev) {
    eduSliderPrev.addEventListener("click", () => goToEduSlide(eduSlideIndex - 1));
  }
  if (eduSliderNext) {
    eduSliderNext.addEventListener("click", () => goToEduSlide(eduSlideIndex + 1));
  }
  eduSliderDots.forEach((dot) => {
    dot.addEventListener("click", () => goToEduSlide(Number(dot.dataset.slide || 0)));
  });
  if (eduSlider) {
    eduSlider.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToEduSlide(eduSlideIndex - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goToEduSlide(eduSlideIndex + 1);
      }
    });

    let touchStartX = 0;
    eduSlider.addEventListener(
      "touchstart",
      (e) => {
        if (e.changedTouches && e.changedTouches[0]) {
          touchStartX = e.changedTouches[0].clientX;
        }
      },
      { passive: true }
    );
    eduSlider.addEventListener(
      "touchend",
      (e) => {
        if (!e.changedTouches || !e.changedTouches[0]) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 40) {
          goToEduSlide(dx > 0 ? eduSlideIndex - 1 : eduSlideIndex + 1);
        }
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     9B. EDUCATION HUB TABS & CAMPUS / HOSPITAL PHOTO GALLERY
     ------------------------------------------------------------------------ */
  const EDU_TABS_DATA = {
    egitim: {
      img: "https://izzetbaysalvakfi.org.tr/app/files/5314_7644_1811-IB-TipFakultesi-MorfolojiVeDekanlik2.jpg",
      fallback: "assets/images/baibu-campus-bolu.jpg",
      alt: "BAİBÜ Tıp Fakültesi Morfoloji ve Dekanlık Binası",
      caption: "BAİBÜ Tıp Fakültesi Morfoloji ve Dekanlık Binası",
      kicker: "AKADEMİK KALİTE & ARAŞTIRMA",
      title: "Akredite Programlar, Güçlü Kadro ve 7/24 Kütüphane",
      desc: "16 fakülte, 8 MYO ve 1 enstitüde 1.482 akademisyenle eğitim verir; YÖKAK 5 yıllık Tam Akreditasyonun yanı sıra Tıp, Diş ve Sağlık programları ulusal akreditedir.",
      bullets: [
        "Fuat Sezgin Kütüphanesi: 14.100 m² alan, 1.000+ oturma ve sınav dönemlerinde 7/24 açık",
        "120.000+ basılı kitap, 800.000+ e-kitap ve 70+ uluslararası veri tabanı",
        "Erasmus+ değişim programları ve Bolu Teknokent ile doğrudan staj/Ar-Ge imkânı"
      ],
      metrics: [
        { val: "14.100 m²", label: "Fuat Sezgin Kütüphanesi" },
        { val: "800.000+", label: "Elektronik Kitap" },
        { val: "16 Fakülte", label: "8 MYO & 1 Enstitü" },
        { val: "YÖKAK 5 Yıl", label: "Tam Akreditasyon" }
      ]
    },
    hastane: {
      img: "https://izzetbaysalvakfi.org.tr/app/files/9314_7644_1161-IB-ArastirmaVeUygulama.jpg",
      fallback: "assets/images/baibu-campus-bolu.jpg",
      alt: "Bolu AİBÜ İzzet Baysal Eğitim ve Araştırma Hastanesi binası",
      caption: "Bolu AİBÜ İzzet Baysal Eğitim ve Araştırma Hastanesi",
      kicker: "3. BASAMAK SAĞLIK ÜSSÜ & KLİNİK EĞİTİM",
      title: "İzzet Baysal Eğitim ve Araştırma Hastanesi ve Sağlık Kompleksi",
      desc: "~420 yatak kapasitesi (+300 yataklı ek bina projesi) ve 50+ polikliniğiyle Batı Karadeniz’in 3. basamak referans sağlık merkezidir.",
      bullets: [
        "3. basamak yoğun bakım, Nükleer Tıp, girişimsel radyoloji, kemoterapi ve tüp bebek merkezi",
        "Gölköy Kampüsü’nde 8 anabilim dallı modern Diş Hekimliği uygulama klinikleri",
        "Karacasu’da robotik yürüme ve ergoterapi üniteli Fizik Tedavi Hastanesi"
      ],
      metrics: [
        { val: "~420 Yatak", label: "Araştırma Hastanesi (+300 Ek)" },
        { val: "50+ Poliklinik", label: "3. Basamak Sağlık Hizmeti" },
        { val: "8 Anabilim Dalı", label: "Diş Hekimliği Klinikleri" },
        { val: "Robotik FTR", label: "Fizik Tedavi Hastanesi" }
      ]
    },
    konum: {
      img: "assets/images/baibu-golkoy-havadan.jpg",
      fallback: "assets/images/baibu-campus-bolu.jpg",
      alt: "BAİBÜ Gölköy Kampüsü havadan görünümü",
      caption: "BAİBÜ Gölköy Ana Yerleşkesi (Havadan Görünüm)",
      kicker: "STRATEJİK KONUM & DOĞA KAMPÜSÜ",
      title: "Gölköy’de 3.926 Dönüm Orman Kampüsü ve İlçelere Yayılan Ağ",
      desc: "Bolu merkeze ~8 km uzaklıktaki 3.926 dönümlük Gölköy Orman Kampüsü, UI GreenMetric çevreci üniversiteler listesinde Türkiye 70.’sidir.",
      bullets: [
        "Merkezden sık otobüs ve minibüs seferleriyle 15–20 dakikada indirimli ulaşım",
        "Çam ormanları içinde temiz hava ve Mavi Su Verimliliği belgeli yeşil kampüs",
        "Gerede, Mengen, Mudurnu, Seben ve Yeniçağa’ya yayılan 6 ilçelik kampüs ağı"
      ],
      metrics: [
        { val: "~8 km", label: "Bolu Merkeze" },
        { val: "3.926 Dönüm", label: "Orman İçi Ana Kampüs" },
        { val: "6 İlçe", label: "Bolu Geneli Kampüs Ağı" },
        { val: "GreenMetric #70", label: "Türkiye Çevreci Sıralama" }
      ]
    },
    yasam: {
      img: "assets/images/izzet-baysal-caddesi.jpg",
      fallback: "assets/images/hero-golcuk.jpg",
      alt: "Bolu İzzet Baysal Caddesi ve şehirdeki öğrenci sosyal yaşamı",
      caption: "İzzet Baysal Caddesi, Bolu",
      kicker: "KAMPÜS KÜLTÜRÜ, BARINMA & SPOR",
      title: "100+ Topluluk, KYK Yurtları ve Dört Mevsim Aktif Öğrenci Yaşamı",
      desc: "Sakin ve güvenli şehir dokusunun yanında ~11.907 yataklı KYK yurtları, spor kompleksleri ve 100+ toplulukla dolu dolu kampüs hayatı sunar.",
      bullets: [
        "100+ öğrenci topluluğu ve 10.350 m² İzzet Baysal Kültür Merkezi’nde yıl boyu etkinlikler",
        "Kapalı yüzme havuzu, fitness, tenis kortları ve orman içi koşu parkurları",
        "Kampüs içi yurtlar ve hafta sonu Gölcük, Abant, Yedigöller’e kolay ulaşım"
      ],
      metrics: [
        { val: "~11.907", label: "KYK Yurt Kapasitesi" },
        { val: "100+", label: "Aktif Öğrenci Topluluğu" },
        { val: "10.350 m²", label: "İzzet Baysal Kültür Mrk." },
        { val: "Yüzme & Fitness", label: "Kampüs Spor Tesisleri" }
      ]
    }
  };

  const EDU_PHOTOS_DATA = {
    hukuk: {
      title: "BAİBÜ Hukuk Fakültesi — Gölköy Kampüsü",
      badge: "Gölköy Kampüsü",
      coords: "40°42'K • 31°31'D",
      bestTime: "İzzet Baysal Vakfı Eseri",
      img: "assets/images/baibu-hukuk-fakultesi.jpg",
      fallback: "assets/images/baibu-campus-bolu.jpg",
      referrerPolicy: "no-referrer",
      desc: "Temeli 2019’da atılıp 2023’te BAİBÜ Rektörlüğüne teslim edilen Hukuk Fakültesi binası; 3.926.500 m²’lik orman içi Gölköy Kampüsü’nün en yeni akademik yapılarından biridir.",
      highlights: [
        "3.926 dönüm orman içi Gölköy Ana Yerleşkesi",
        "Modern amfiler, seminer salonları ve kapalı otopark",
        "Prof. Dr. Fuat Sezgin Kütüphanesi’ne yürüme mesafesi",
        "İzzet Baysal Vakfı tarafından üniversiteye kazandırılmıştır"
      ]
    },
    tip: {
      title: "BAİBÜ Tıp Fakültesi Morfoloji ve Dekanlık Binası",
      badge: "Tıp & Akademi",
      coords: "40°42'K • 31°31'D",
      bestTime: "Gölköy Kampüsü",
      img: "https://izzetbaysalvakfi.org.tr/app/files/5314_7644_1811-IB-TipFakultesi-MorfolojiVeDekanlik2.jpg",
      fallback: "assets/images/baibu-campus-bolu.jpg",
      referrerPolicy: "no-referrer",
      desc: "Ulusal tıp eğitimi akreditasyonuna (TEPDAD) sahip BAİBÜ Tıp Fakültesi’nin Gölköy Kampüsü’ndeki morfoloji laboratuvarları, derslikleri ve dekanlık kompleksi; öğrencilere Araştırma Hastanesi ile entegre eğitim sunar.",
      highlights: [
        "TEPDAD akreditasyonlu modern tıp eğitimi",
        "Anatomi ve temel tıp bilimleri laboratuvarları",
        "Araştırma Hastanesi ile doğrudan klinik entegrasyon",
        "1998–2002 döneminde Vakıf desteğiyle inşa edilmiştir"
      ]
    },
    hastane: {
      title: "Bolu AİBÜ İzzet Baysal Eğitim ve Araştırma Hastanesi",
      badge: "Üniversite Hastanesi",
      coords: "40°42'K • 31°31'D",
      bestTime: "3. Basamak Sağlık Üssü",
      img: "https://izzetbaysalvakfi.org.tr/app/files/9314_7644_1161-IB-ArastirmaVeUygulama.jpg",
      fallback: "assets/images/baibu-campus-bolu.jpg",
      referrerPolicy: "no-referrer",
      desc: "2003’te hizmete açılan ve ~420 yatak kapasitesi ile 50’yi aşkın (~57) polikliniğe sahip BAİBÜ Eğitim ve Araştırma Hastanesi; KVC, yenidoğan ve erişkin 3. basamak yoğun bakımları, Nükleer Tıp, uyku laboratuvarı ve tüp bebek merkeziyle bölgenin ana sağlık üssüdür.",
      highlights: [
        "~420 yatak kapasitesi ve planlanan 300 yataklı ek bina",
        "50+ poliklinik ve 3. basamak yoğun bakım üniteleri",
        "Nükleer Tıp, kemoterapi, diyaliz ve tüp bebek merkezi",
        "Tıp ve Sağlık Bilimleri öğrencileri için aktif ihtisas merkezi"
      ]
    },
    ftr: {
      title: "İzzet Baysal Fizik Tedavi ve Rehabilitasyon Hastanesi",
      badge: "Rehabilitasyon Üssü",
      coords: "40°40'K • 31°36'D",
      bestTime: "Karacasu • Bolu",
      img: "https://izzetbaysalvakfi.org.tr/app/files/4514_7644_2027-IB-FizikTedaviVeRehabilitasyon.jpg",
      fallback: "assets/images/baibu-campus-bolu.jpg",
      referrerPolicy: "no-referrer",
      desc: "Karacasu mevkiinde 2012’de hizmete açılan İzzet Baysal Fizik Tedavi ve Rehabilitasyon Eğitim ve Araştırma Hastanesi; robotik yürüme, ergoterapi, konuşma rehabilitasyonu, lenfödem ve GETAT üniteleriyle hem şifa dağıtır hem de Fizyoterapi öğrencilerine klinik uygulama alanı sunar.",
      highlights: [
        "Robotik yürüme ve nörolojik rehabilitasyon ünitesi",
        "Ergoterapi, konuşma terapisi ve lenfödem klinikleri",
        "Karacasu’nun termal su kaynaklarıyla entegre tedavi",
        "BAİBÜ Sağlık Bilimleri ve Tıp öğrencileri için klinik eğitim"
      ]
    }
  };

  const eduTabs = document.querySelectorAll(".edu-tab");
  const eduHubImg = document.getElementById("edu-hub-img");
  const eduHubCaption = document.getElementById("edu-hub-caption");
  const eduHubKicker = document.getElementById("edu-hub-kicker");
  const eduHubTitle = document.getElementById("edu-hub-title");
  const eduHubDesc = document.getElementById("edu-hub-desc");
  const eduHubBullets = document.getElementById("edu-hub-bullets");
  const eduHubMetrics = document.getElementById("edu-hub-metrics");
  let activeEduTabKey = "egitim";

  function renderEduTab(tabKey, skipImgReload) {
    const base = EDU_TABS_DATA[tabKey];
    if (!base) return;
    activeEduTabKey = tabKey;
    const en = getEn();
    const override = en && en.eduTabsData && en.eduTabsData[tabKey] ? en.eduTabsData[tabKey] : null;
    const data = override ? { ...base, ...override } : base;

    eduTabs.forEach((t) => {
      const match = t.dataset.eduTab === tabKey;
      t.classList.toggle("active", match);
      t.setAttribute("aria-selected", String(match));
    });

    if (eduHubImg) {
      if (!skipImgReload) {
        eduHubImg.referrerPolicy = "no-referrer";
        eduHubImg.onerror = () => {
          eduHubImg.onerror = null;
          eduHubImg.src = data.fallback;
        };
        eduHubImg.src = data.img;
      }
      eduHubImg.alt = data.alt;
    }
    if (eduHubCaption) eduHubCaption.textContent = data.caption;
    if (eduHubKicker) eduHubKicker.textContent = data.kicker;
    if (eduHubTitle) eduHubTitle.textContent = data.title;
    if (eduHubDesc) eduHubDesc.textContent = data.desc;
    if (eduHubBullets) {
      eduHubBullets.innerHTML = data.bullets.map((item) => `<li>${item}</li>`).join("");
    }
    if (eduHubMetrics) {
      eduHubMetrics.innerHTML = data.metrics
        .map(
          (m) => `
          <div class="edu-metric-box">
            <strong>${m.val}</strong>
            <span>${m.label}</span>
          </div>`
        )
        .join("");
    }
  }

  eduTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      renderEduTab(tab.dataset.eduTab, false);
    });
  });

  function openEduPhotoModal(key) {
    const base = EDU_PHOTOS_DATA[key];
    if (!base) return;
    activeEduPhotoKey = key;
    activePlaceModalKey = null;
    activeFestivalModalKey = null;
    const en = getEn();
    const override = en && en.eduPhotosData && en.eduPhotosData[key] ? en.eduPhotosData[key] : null;
    showModalData(override ? { ...base, ...override } : base);
  }

  document.querySelectorAll(".edu-gallery-card").forEach((card) => {
    card.addEventListener("click", () => {
      openEduPhotoModal(card.dataset.eduPhoto);
    });
  });

  /* ------------------------------------------------------------------------
     10. ECONOMY: 6-SECTOR INTERACTIVE EXPLORER
     ------------------------------------------------------------------------ */
  const SECTORS_DATA = {
    osb: {
      kicker: "İMALAT & İHRACAT GÜCÜ",
      title: "Bolu Karma OSB ve Dev Üretim Tesisleri",
      desc: "Yüksek doluluk oranına ulaşan Bolu Karma & Tekstil İhtisas OSB, Gerede OSB ve Yeniçağa OSB’nin yanı sıra 2. OSB genişleme projeleri yatırımcılara kapı açmaktadır. Türkiye’nin en büyük beyaz eşya üretim üslerinden Arçelik Pişirici Cihazlar İşletmesi, binlerce kişiye istihdam sağlar.",
      bullets: [
        "Arçelik Pişirici Cihazlar İşletmesi (fırın ve ocak üretimi)",
        "Bolu Karma & Tekstil İhtisas, Gerede ve Yeniçağa OSB’leri",
        "D-100 ve TEM Otoyolu üzerinde kesintisiz lojistik ve dağıtım ağı"
      ],
      meters: [
        { label: "İstihdam Katkısı", val: 92 },
        { label: "İhracat & Pazar Erişimi", val: 88 },
        { label: "Çevreci & Sürdürülebilir Altyapı", val: 85 }
      ]
    },
    deri: {
      kicker: "İHTİSAS SANAYİ MERKEZİ",
      title: "Gerede Deri İhtisas Organize Sanayi Bölgesi",
      desc: "Gerede ilçesinde D-100 karayolu güzergahında 1.315.000 m² alan üzerine kurulan çevre dostu ihtisas OSB; modern arıtma sistemleri ve köklü tabakhanecilik geleneğiyle Türkiye deri sektörünün lokomotif üretim merkezlerinden biridir.",
      bullets: [
        "1.315.000 m² alana kurulu çevre dostu ihtisas OSB",
        "Modern ortak atık su arıtma ve çevreci üretim altyapısı",
        "Yüzyıllık Gerede deri işçiliği mirası ve ihracat ağı"
      ],
      meters: [
        { label: "Sektörel Uzmanlaşma", val: 95 },
        { label: "Çevre Arıtma Uyumu", val: 90 },
        { label: "İhracat Potansiyeli", val: 86 }
      ]
    },
    tarim: {
      kicker: "GIDA GÜVENLİĞİ & TARIMSAL ÜRETİM",
      title: "Türkiye’nin Beyaz Et Üssü ve Modern Tarım",
      desc: "Bolu, Türkiye’nin piliç eti ve yumurta üretiminde öncü entegre tesislere ev sahipliği yapar. Patates, şeker pancarı ve hububat üretiminin yanı sıra Seben ve Mudurnu’da Besi OSB ile jeotermal kaynaklara dayalı Sera OSB projeleri tarıma katma değer katar.",
      bullets: [
        "Dev entegre beyaz et, yem ve gıda işleme tesisleri",
        "Bolu patatesi, şeker pancarı ve verimli tarım ovaları",
        "Seben-Mudurnu Besi OSB ve jeotermal Sera OSB vizyonu"
      ],
      meters: [
        { label: "Ulusal Üretim Payı", val: 96 },
        { label: "Entegre Tesis Altyapısı", val: 91 },
        { label: "Jeotermal Tarım Vizyonu", val: 84 }
      ]
    },
    orman: {
      kicker: "YEŞİL EKONOMİ & AĞAÇ İŞLERİ",
      title: "Orman Ürünleri, Kereste ve Mobilya Sanayii",
      desc: "Topraklarının %65’i ormanlarla kaplı olan Bolu, Türkiye’nin en yüksek orman varlığına sahip 4. ilidir. Sürdürülebilir ormancılık ilkeleri doğrultusunda kereste, suntalam, mobilya ve ambalaj sanayii iç pazara ve ihracata yön verir.",
      bullets: [
        "%65 orman örtüsüyle sürdürülebilir hammadde gücü",
        "Mobilya, suntalam, kereste ve ahşap ambalaj tesisleri",
        "Doğal dengeyi koruyan planlı ormancılık kültürü"
      ],
      meters: [
        { label: "Doğal Kaynak Zenginliği", val: 98 },
        { label: "Katma Değerli Ahşap Üretimi", val: 87 },
        { label: "Sürdürülebilirlik Dengesi", val: 93 }
      ]
    },
    teknokent: {
      kicker: "BİLİM, YAZILIM & İNOVASYON",
      title: "Bolu Teknokent ve Ar-Ge Ekosistemi",
      desc: "BAİBÜ Gölköy Kampüsü yanında konumlanan Bolu Teknoloji Geliştirme Bölgesi (Bolu Teknokent); akademisyenleri, genç girişimcileri ve mühendislik firmalarını yazılım, otomasyon ve yeşil teknoloji projelerinde buluşturur.",
      bullets: [
        "BAİBÜ ile doğrudan üniversite-sanayi iş birliği",
        "Yazılım, bilişim, mühendislik ve Ar-Ge girişimleri",
        "Doğa içinde yüksek odaklı çalışma ve kuluçka ortamı"
      ],
      meters: [
        { label: "Üniversite-Sanayi İş Birliği", val: 90 },
        { label: "Ar-Ge & İnovasyon Hızı", val: 85 },
        { label: "Genç Girişimci Desteği", val: 88 }
      ]
    },
    turizm: {
      kicker: "DÖRT MEVSİM HİZMET & İSTİHDAM",
      title: "Doğa, Kış, Sağlık ve Gastronomi Turizmi",
      desc: "Abant, Yedigöller, Gölcük, Kartalkaya, Karacasu termal tesisleri ile tarihi Osmanlı kasabaları Göynük ve Mudurnu; dört mevsim Türkiye’nin dört bir yanından milyonlarca ziyaretçiyi ağırlayarak konaklama, rehberlik ve gastronomi sektörlerinde güçlü istihdam yaratır.",
      bullets: [
        "12 ay kesintisiz ekoturizm, kamp-karavan ve kış turizmi",
        "Karacasu kaplıcalarıyla büyüyen sağlık turizmi",
        "Mengen aşçılık mirasıyla yükselen gastronomi ekonomisi"
      ],
      meters: [
        { label: "4 Mevsim Ziyaretçi Talebi", val: 94 },
        { label: "Gastronomi Marka Değeri", val: 95 },
        { label: "Hizmet Sektörü İstihdamı", val: 89 }
      ]
    }
  };

  const sectorTabs = document.querySelectorAll(".sector-tab");
  const sectorKicker = document.getElementById("sector-kicker");
  const sectorTitle = document.getElementById("sector-title");
  const sectorDesc = document.getElementById("sector-desc");
  const sectorBullets = document.getElementById("sector-bullets");
  let activeSectorKey = "osb";

  function renderSectorTab(sectorKey) {
    const base = SECTORS_DATA[sectorKey];
    if (!base) return;
    activeSectorKey = sectorKey;
    const en = getEn();
    const override = en && en.sectorsData && en.sectorsData[sectorKey] ? en.sectorsData[sectorKey] : null;
    const data = override ? { ...base, ...override } : base;

    sectorTabs.forEach((t) => {
      const match = t.dataset.sector === sectorKey;
      t.classList.toggle("active", match);
      t.setAttribute("aria-selected", String(match));
    });

    if (sectorKicker) sectorKicker.textContent = data.kicker;
    if (sectorTitle) sectorTitle.textContent = data.title;
    if (sectorDesc) sectorDesc.textContent = data.desc;
    if (sectorBullets) sectorBullets.innerHTML = data.bullets.map((b) => `<li>${b}</li>`).join("");

    data.meters.forEach((m, idx) => {
      const i = idx + 1;
      const lbl = document.getElementById(`meter-label-${i}`);
      const val = document.getElementById(`meter-val-${i}`);
      const fill = document.getElementById(`meter-fill-${i}`);
      if (lbl) lbl.textContent = m.label;
      if (val) val.textContent = currentLang === "en" ? `${m.val}%` : `%${m.val}`;
      if (fill) fill.style.width = `${m.val}%`;
    });
  }

  sectorTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      renderSectorTab(tab.dataset.sector);
    });
  });

  /* ------------------------------------------------------------------------
     11A. INTERACTIVE EMERALD BOLU SVG MAP
     ------------------------------------------------------------------------ */
  const MAP_POINTS_DATA = {
    merkez: {
      kind: "ilce",
      badge: "İL MERKEZİ",
      distance: "Başlangıç Noktası",
      title: "Bolu Merkez",
      desc: "Abant, Gölcük ve Yedigöller rotalarının kesiştiği yeşil vadi kalbi. BAİBÜ yerleşkesi, Karacasu Termal ve İzzet Baysal Caddesi ile ilin yaşam merkezi.",
      tags: ["~222.000 Nüfus", "Abant & Gölcük Kapısı", "Ana Kavşak"],
      districtKey: "merkez",
      actionLabel: "İlçe Rehberinde Gör →"
    },
    gerede: {
      kind: "ilce",
      badge: "DOĞU İLÇESİ",
      distance: "Merkeze ~52 km",
      title: "Gerede",
      desc: "Arkut Dağı kayak ve kamp parkurları, Esentepe mesire alanı ve köklü deri sanayisiyle doğayı üretimle birleştiren yüksek yayla ilçesi.",
      tags: ["Arkut Dağı", "Esentepe", "Deri İhtisas OSB"],
      districtKey: "gerede",
      actionLabel: "İlçe Rehberinde Gör →"
    },
    mengen: {
      kind: "ilce",
      badge: "GASTRONOMİ DİYARI",
      distance: "Merkeze ~58 km",
      title: "Mengen",
      desc: "Saray mutfağından günümüze usta aşçıların anavatanı. Orman içindeki Şirinyazı Göleti ve uluslararası aşçılık festivaliyle tanınır.",
      tags: ["Aşçılığın Başkenti", "Şirinyazı Göleti", "Festival"],
      districtKey: "mengen",
      actionLabel: "İlçe Rehberinde Gör →"
    },
    yenicaga: {
      kind: "ilce",
      badge: "GÖL KIYISI",
      distance: "Merkeze ~38 km",
      title: "Yeniçağa",
      desc: "Göçmen kuşların uğrak yeri Yeniçağa Gölü, sazlık yürüyüş yolları ve sakin göl kıyısı manzarasıyla doğa fotoğrafçılarının gözdesi.",
      tags: ["Kuş Gözlem Alanı", "Yeniçağa Gölü", "Huzurlu Rota"],
      districtKey: "yenicaga",
      actionLabel: "İlçe Rehberinde Gör →"
    },
    dortdivan: {
      kind: "ilce",
      badge: "YAYLA İLÇESİ",
      distance: "Merkeze ~43 km",
      title: "Dörtdivan",
      desc: "Köroğlu Dağları'nın eteğinde uzanan serin yaylaları, geleneksel şenlikleri ve halk kültürüyle yayla yaşamının en otantik durağı.",
      tags: ["Köroğlu Yaylaları", "1.120 m Rakım", "Halk Kültürü"],
      districtKey: "dortdivan",
      actionLabel: "İlçe Rehberinde Gör →"
    },
    kibriscik: {
      kind: "ilce",
      badge: "GÜNEY YAYLASI",
      distance: "Merkeze ~71 km",
      title: "Kıbrıscık",
      desc: "Köroğlu zirvelerine komşu yüksek geçitleri, Karagöl Tabiat Parkı ve el değmemiş çam ormanlarıyla Bolu'nun en sakin doğa köşesi.",
      tags: ["Karagöl Tabiat Parkı", "Köroğlu Zirvesi", "Sakin Doğa"],
      districtKey: "kibriscik",
      actionLabel: "İlçe Rehberinde Gör →"
    },
    seben: {
      kind: "ilce",
      badge: "TARİH VE GÖL",
      distance: "Merkeze ~55 km",
      title: "Seben",
      desc: "Kayalara oyulmuş Solaklar Kaya Evleri, milyon yıllık Hoçaş Fosil Ormanı ve Seben Gölü ile tarihsel derinliği olan güney ilçesi.",
      tags: ["Solaklar Kaya Evleri", "Seben Gölü", "Fosil Ormanı"],
      districtKey: "seben",
      actionLabel: "İlçe Rehberinde Gör →"
    },
    mudurnu: {
      kind: "ilce",
      badge: "TARİHİ KONAKLAR",
      distance: "Merkeze ~52 km",
      title: "Mudurnu",
      desc: "Osmanlı dönemi konakları, ahşap mimarisi, asırlık Ahilik geleneği ve Sülüklü Göl'e ev sahipliği yapan tarihi ilçe.",
      tags: ["Tarihi Konaklar", "Sülüklü Göl", "Ahilik Mirası"],
      modalKey: "mudurnu",
      actionLabel: "Detay Kartını Aç →"
    },
    goynuk: {
      kind: "ilce",
      badge: "OSMANLI MİRASI",
      distance: "Merkeze ~98 km",
      title: "Göynük",
      desc: "Zafer Kulesi, Akşemseddin Türbesi, koruma altındaki tarihi konakları ve Çubuk ile Sünnet gölleriyle zamanın durduğu tarihi ilçe.",
      tags: ["Zafer Kulesi", "Sünnet & Çubuk Gölü", "Osmanlı Evleri"],
      modalKey: "goynuk",
      actionLabel: "Detay Kartını Aç →"
    },
    yedigoller: {
      kind: "nokta",
      badge: "MİLLİ PARK",
      distance: "Merkeze ~42 km",
      title: "Yedigöller Milli Parkı",
      desc: "Heyelan settiyle oluşmuş 7 farklı göl, kayın ve meşe ormanlarının mevsim geçişlerindeki eşsiz renk harmonisiyle nefes kesen rota.",
      tags: ["7 Göl", "Kamp & Trekking", "Fotoğraf Rotası"],
      modalKey: "yedigoller",
      actionLabel: "Detay Kartını Aç →"
    },
    baibu: {
      kind: "nokta",
      badge: "ÜNİVERSİTE & HASTANE",
      distance: "Merkeze ~10 km",
      title: "BAİBÜ Gölköy Kampüsü",
      desc: "Çam ormanları içindeki Gölköy Yerleşkesi, 16 fakülte, Araştırma & Uygulama Hastanesi ve TEKNOKENT ile genç ve dinamik yaşam alanı.",
      tags: ["30.000+ Öğrenci", "Üniversite Hastanesi", "Gölköy"],
      scrollTarget: "#egitim",
      actionLabel: "Eğitim Bölümüne Git →"
    },
    golcuk: {
      kind: "nokta",
      badge: "TABİAT PARKI",
      distance: "Merkeze ~13 km",
      title: "Gölcük Tabiat Parkı",
      desc: "Çam ağaçlarıyla çevrili krater görünümü ve ikonik ahşap eviyle Bolu'nun dört mevsim kartpostallık yürüyüş ve fotoğraf durağı.",
      tags: ["~1.217 m Rakım", "İkonik Ahşap Ev", "Göl Yürüyüşü"],
      modalKey: "golcuk",
      actionLabel: "Detay Kartını Aç →"
    },
    abant: {
      kind: "nokta",
      badge: "TABİAT PARKI",
      distance: "Merkeze ~34 km",
      title: "Abant Gölü",
      desc: "1.328 metre rakımda nilüferler, fayton ve bisiklet parkurlarıyla çevrili doğal set gölü; her mevsim bambaşka bir doğa atmosferi sunar.",
      tags: ["1.328 m Rakım", "7 km Göl Turu", "Nilüferler"],
      modalKey: "abant",
      actionLabel: "Detay Kartını Aç →"
    },
    kartalkaya: {
      kind: "nokta",
      badge: "KIŞ SPORLARI MERKEZİ",
      distance: "Merkeze ~38 km",
      title: "Kartalkaya",
      desc: "Köroğlu Dağları'nın 2.200 metreye ulaşan zirvelerinde kış boyunca kristal kar kalitesiyle kayak ve snowboard tutkunlarının adresi.",
      tags: ["1.850–2.200 m", "Kayak & Snowboard", "Köroğlu Zirvesi"],
      modalKey: "kartalkaya",
      actionLabel: "Detay Kartını Aç →"
    }
  };

  const mapPins = document.querySelectorAll(".map-pin");
  const mapFilterBtns = document.querySelectorAll(".map-filter-btn");
  const mapRouteArc = document.getElementById("map-route-arc");
  const mapInfoCard = document.getElementById("map-info-card");
  const mapBadgeEl = document.getElementById("map-badge");
  const mapDistanceEl = document.getElementById("map-distance");
  const mapTitleEl = document.getElementById("map-title");
  const mapDescEl = document.getElementById("map-desc");
  const mapTagsEl = document.getElementById("map-tags");
  const mapActionBtn = document.getElementById("map-action-btn");

  const MERKEZ_POS = { x: 392, y: 166 };
  let activeMapKey = "merkez";

  function updateMapRouteArc(targetX, targetY) {
    if (!mapRouteArc) return;
    if (targetX === MERKEZ_POS.x && targetY === MERKEZ_POS.y) {
      mapRouteArc.setAttribute("d", `M${MERKEZ_POS.x},${MERKEZ_POS.y} Q${MERKEZ_POS.x},${MERKEZ_POS.y} ${MERKEZ_POS.x},${MERKEZ_POS.y}`);
      mapRouteArc.classList.remove("is-drawn");
      return;
    }

    const midX = (MERKEZ_POS.x + targetX) / 2;
    const midY = (MERKEZ_POS.y + targetY) / 2 - 28;
    mapRouteArc.setAttribute("d", `M${MERKEZ_POS.x},${MERKEZ_POS.y} Q${midX},${midY} ${targetX},${targetY}`);
    mapRouteArc.classList.add("is-drawn");
  }

  function selectMapPin(key) {
    const base = MAP_POINTS_DATA[key];
    if (!base) return;
    const en = getEn();
    const override = en && en.mapPointsData && en.mapPointsData[key] ? en.mapPointsData[key] : null;
    const data = override ? { ...base, ...override } : base;

    activeMapKey = key;

    let selectedPin = null;
    mapPins.forEach((pin) => {
      const isMatch = pin.dataset.pin === key;
      pin.classList.toggle("active", isMatch);
      if (isMatch) selectedPin = pin;
    });

    if (selectedPin) {
      const x = Number(selectedPin.dataset.x);
      const y = Number(selectedPin.dataset.y);
      updateMapRouteArc(x, y);
    }

    if (mapBadgeEl) mapBadgeEl.textContent = data.badge;
    if (mapDistanceEl) mapDistanceEl.textContent = data.distance;
    if (mapTitleEl) mapTitleEl.textContent = data.title;
    if (mapDescEl) mapDescEl.textContent = data.desc;
    if (mapTagsEl) {
      mapTagsEl.innerHTML = data.tags.map((tag) => `<span>${tag}</span>`).join("");
    }
    if (mapActionBtn) {
      mapActionBtn.textContent = data.actionLabel;
    }
    if (mapRouteBox) resetRoute(mapRouteBox);

    if (mapInfoCard && !prefersReducedMotion) {
      mapInfoCard.classList.remove("is-updating");
      void mapInfoCard.offsetWidth;
      mapInfoCard.classList.add("is-updating");
    }
  }

  mapPins.forEach((pin) => {
    pin.addEventListener("click", () => {
      selectMapPin(pin.dataset.pin);
    });

    pin.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectMapPin(pin.dataset.pin);
      }
    });
  });

  mapFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      mapFilterBtns.forEach((b) => b.classList.toggle("active", b === btn));

      let activePinDimmed = false;
      mapPins.forEach((pin) => {
        const matches = filter === "all" || pin.dataset.kind === filter;
        pin.classList.toggle("is-dimmed-pin", !matches);
        if (!matches && pin.dataset.pin === activeMapKey) {
          activePinDimmed = true;
        }
      });

      if (activePinDimmed) {
        const firstVisible = Array.from(mapPins).find((pin) => !pin.classList.contains("is-dimmed-pin"));
        if (firstVisible) {
          selectMapPin(firstVisible.dataset.pin);
        }
      }
    });
  });

  const boluMapBox = document.getElementById("bolu-harita");
  if (boluMapBox && "IntersectionObserver" in window) {
    const mapVisObs = new IntersectionObserver(
      (entries) => {
        boluMapBox.classList.toggle("is-offscreen", !entries[0].isIntersecting);
      },
      { rootMargin: "80px 0px", threshold: 0 }
    );
    mapVisObs.observe(boluMapBox);
  }

  if (mapActionBtn) {
    mapActionBtn.addEventListener("click", () => {
      const data = MAP_POINTS_DATA[activeMapKey];
      if (!data) return;

      if (data.modalKey) {
        openPlaceModal(data.modalKey);
        return;
      }

      if (data.scrollTarget) {
        const target = document.querySelector(data.scrollTarget);
        if (target) {
          target.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
        }
        return;
      }

      if (data.districtKey) {
        openDistrictModal(data.districtKey);
      }
    });
  }

  /* ------------------------------------------------------------------------
     11. 9 İLÇE FOTOĞRAFLI GALERİ VE DETAY MODALI
     ------------------------------------------------------------------------ */
  const DISTRICTS_ORDER = [
    "merkez",
    "gerede",
    "mengen",
    "mudurnu",
    "goynuk",
    "seben",
    "dortdivan",
    "yenicaga",
    "kibriscik"
  ];

  const DISTRICTS_DATA = {
    merkez: {
      img: "assets/images/bolu-industry-green.jpg",
      fallback: "assets/images/hero-golcuk.jpg",
      tag: "İL MERKEZİ • YAŞAM KALBİ",
      name: "Bolu Merkez",
      subtitle: "Yeşil vadide üniversite, termal şifa ve doğa rotalarının kesiştiği yönetim merkezi.",
      population: "~222.000",
      altitude: "",
      distance: "Merkez",
      identity: "Eğitim & Termal",
      desc: "Bolu’nun yönetim, eğitim ve ticaret kalbi olan Merkez ilçe; İzzet Baysal Caddesi’nin canlı kent yaşamını sadece dakikalar uzaklıktaki Abant, Gölcük ve Yedigöller gibi tabiat harikalarıyla birleştirir. BAİBÜ Gölköy Yerleşkesi, Tıp Fakültesi Hastanesi ve Organize Sanayi Bölgesi ilçeye dört mevsim dinamizm kazandırır.",
      places: [
        "Gölcük Tabiat Parkı & Ahşap Ev",
        "Abant Gölü & Akkaya Travertenleri",
        "Karacasu Termal Kaplıcaları",
        "Bolu Müzesi & Yukarı Taşhan"
      ],
      culture: "Patatesli Köy Ekmeği, Bolu Köftesi, Abant Kebabı ve Bolu çikolatası ilçe gastronomisinin vazgeçilmezleridir; el değmemiş yaylaları ve termal tesisleriyle dört mevsim misafir ağırlar."
    },
    gerede: {
      img: "assets/images/district-gerede.jpg",
      fallback: "assets/images/kartalkaya-nature.jpg",
      tag: "SANAYİ VE YAYLA KAPISI",
      name: "Gerede",
      subtitle: "Köklü dericilik zanaatını yüksek rakımlı çam yaylaları ve kayak parkurlarıyla buluşturan ilçe.",
      population: "~35.500",
      altitude: "1.450 m",
      distance: "52 km (Doğu)",
      identity: "Sanayi & Kış Sporları",
      desc: "Türkiye’nin önde gelen deri işleme merkezlerinden biri olan Gerede, modern Deri İhtisas OSB’si ile üretim gücünü korurken Esentepe Mesireliği ve Arkut Dağı Kayaklı Koşu Merkezi sayesinde spor ile doğa turizminin de gözde durakları arasında yer alır.",
      places: [
        "Arkut Dağı Kayaklı Koşu & Biatlon Merkezi",
        "Esentepe Mesireliği & Panoramik Seyir",
        "Tarihi Keçi Kalesi & Yıldırım Bayezid Camii",
        "Asırlık Gerede Panayırları (Geleneksel Panayır)"
      ],
      culture: "Asırlardır kurulan Gerede Hayvan ve Emtia Panayırı, kızarmış kaz eti, şakşak helvası ve dünyaca ünlü Gerede dericiliği ilçenin kültürel mirasını oluşturur."
    },
    mengen: {
      img: "assets/images/district-mengen.jpg",
      fallback: "assets/images/yedigoller.jpg",
      tag: "AŞÇILIĞIN BAŞKENTİ",
      name: "Mengen",
      subtitle: "Osmanlı saray mutfağından modern gastronomi akademilerine uzanan usta şeflerin anavatanı.",
      population: "~14.000",
      altitude: "610 m",
      distance: "58 km (Kuzeydoğu)",
      identity: "Gastronomi & Orman",
      desc: "Yüzyıllardır Türkiye’nin ve dünyanın en seçkin mutfaklarına başaşçılar yetiştiren Mengen; yemyeşil orman vadileri, yüksek oksijen oranı ve gastronomiyi akademik düzeyde yaşatan okullarıyla benzersiz bir kültür ilçesidir.",
      places: [
        "Şirinyazı Göleti & Çam Ormanları",
        "Gentaş & Gökçesu Yayla Parkurları",
        "Ağalar Gölü & Soğuksu Doğa Yürüyüşü",
        "Mengen Aşçılık Müzesi & Festival Alanı"
      ],
      culture: "Her yıl düzenlenen Uluslararası Mengen Aşçılık ve Turizm Festivali, kuzu etli ve cevizli Mengen Pilavı, höşmerim ve el açması yöresel börekler ilçenin adını gastronomi dünyasında zirvede tutar."
    },
    mudurnu: {
      img: "assets/images/mudurnu-konaklar.jpg",
      fallback: "assets/images/mudurnu-konaklar.jpg",
      tag: "TARİHİ KONAKLAR",
      name: "Mudurnu",
      subtitle: "Ahilik geleneği, korunmuş Osmanlı konakları ve Sülüklü Göl ile yaşayan tarih kasabası.",
      population: "~18.600",
      altitude: "840 m",
      distance: "52 km (Güneybatı)",
      identity: "Tarihi Konak & Ahilik",
      desc: "UNESCO Dünya Mirası Geçici Listesi’nde yer alan tarihi Mudurnu; beyaz badanalı cumbalı evleri, Yıldırım Bayezid Camii ve Hamamı ile ziyaretçilerine bozulmamış bir Osmanlı şehir dokusu sunar.",
      places: [
        "Tarihi Armutçular & Keyvanlar Konakları",
        "Yıldırım Bayezid Camii & Tarihi Saat Kulesi",
        "Sülüklü Göl Tabiat Parkı",
        "Demirciler Çarşısı & Babas Kaplıcaları"
      ],
      culture: "Yedi yüz yılı aşkın süredir her cuma sabahı tekrarlanan geleneksel Esnaf Duası, coğrafi işaretli Saray Helvası ve bakırcılık–demircilik zanaatları Mudurnu kimliğinin temelidir."
    },
    goynuk: {
      img: "assets/images/goynuk-mudurnu.jpg",
      fallback: "assets/images/goynuk-mudurnu.jpg",
      tag: "OSMANLI MİRASI",
      name: "Göynük",
      subtitle: "Zafer Kulesi’nin gölgesinde Akşemseddin mirası ve sakin göllerle çevrili tarih ilçesi.",
      population: "~14.500",
      altitude: "720 m",
      distance: "98 km (Batı)",
      identity: "Tarih & Maneviyat",
      desc: "İki vadi arasına kurulu tarihi evleri ve 1923’te Sakarya Zaferi anısına inşa edilen Zafer Kulesi ile tanınan Göynük; iyi korunmuş sokaklarında hem Osmanlı sivil mimarisini hem de doğa göllerini bir arada sunar.",
      places: [
        "Tarihi Zafer Kulesi (Şehir Seyir Tepesi)",
        "Akşemseddin Hz. Türbesi & Gazi Süleyman Paşa Camii",
        "Çubuk Gölü (Yel Değirmenleri)",
        "Sünnet Gölü Tabiat Parkı"
      ],
      culture: "İlave şeker kullanılmadan çimlendirilmiş buğday özünden yapılan coğrafi işaretli Göynük Uğut Tatlısı, tohumluk fasulyesi, tokalı örtme dokumacılığı ve cevizli keşli eriştesi ünlüdür."
    },
    seben: {
      img: "assets/images/district-seben.jpg",
      fallback: "assets/images/akkaya-traverten.jpg",
      tag: "KAYA EVLERİ & FOSİL ORMANI",
      name: "Seben",
      subtitle: "Kayalara oyulmuş bin yıllık yerleşimler, milyon yıllık fosil ormanı ve elma bahçeleri.",
      population: "~4.700",
      altitude: "770 m",
      distance: "55 km (Güney)",
      identity: "Arkeoloji & Tarım",
      desc: "Bolu’nun güneyinde yer alan Seben, kayalara oyulmuş Solaklar Kaya Evleri ve jeolojik açıdan nadir Hoçaş Fosil Ormanı ile binlerce yıllık doğa ve insanlık tarihine ışık tutar. Geniş Seben Gölü havzası ise yayla ve balıkçılık rotalarının başında gelir.",
      places: [
        "Solaklar Kaya Evleri (İlk Çağ & Bizans İzleri)",
        "Hoçaş Taşlaşmış Fosil Ormanı",
        "Seben Gölü & Yayla Çevresi",
        "Pavlu Termal Kaplıcaları"
      ],
      culture: "Mikroklima özelliği sayesinde yetiştirilen sulu Seben elması, kiraz ve bağcılığın yanı sıra geleneksel kaya evi rotaları ilçeye özgün bir karakter kazandırır."
    },
    dortdivan: {
      img: "assets/images/district-dortdivan.jpg",
      fallback: "assets/images/kartalkaya-nature.jpg",
      tag: "KÖROĞLU’NUN DİYARI",
      name: "Dörtdivan",
      subtitle: "Köroğlu Dağları’nın eteklerinde geniş yaylaları ve yaşayan halk kültürüyle yayla ovası.",
      population: "~6.500",
      altitude: "1.120 m",
      distance: "43 km (Doğu)",
      identity: "Yayla & Halk Kültürü",
      desc: "Geniş ova ve yayla dokusuyla Köroğlu Dağları’nın eteğinde uzanan Dörtdivan; yüksek rakımlı çam ormanları, geleneksel yayla evleri, şenlikleri ve hayvancılık kültürüyle Bolu’nun en saf Anadolu dokularından birini yaşatır.",
      places: [
        "Köroğlu Dağları & Seyir Yaylaları",
        "Sorkun & Çetikören Yayla Rotaları",
        "Tarihi Himmet Efendi Türbesi",
        "Yüksek İrtifa Doğa Yürüyüş Parkurları"
      ],
      culture: "Köroğlu Kültür Şenlikleri, geleneksel cirit ve güreş etkinlikleri, Dörtdivan yöresel hayvancılığı ve etli köy yemekleri ilçenin canlı kültürünü yansıtır."
    },
    yenicaga: {
      img: "assets/images/district-yenicaga.jpg",
      fallback: "assets/images/abant-lake.jpg",
      tag: "KUŞ CENNETİ & GÖL KIYISI",
      name: "Yeniçağa",
      subtitle: "Göçmen kuşların uğrak durağı Yeniçağa Gölü kıyısında doğa fotoğrafçılığı ve huzurlu yaşam.",
      population: "~6.700",
      altitude: "1.000 m",
      distance: "38 km (Doğu)",
      identity: "Sulak Alan & Kuş Gözlem",
      desc: "180’den fazla kuş türüne ev sahipliği yapan Yeniçağa Gölü ile doğaseverlerin ve ornitologların dikkatini çeken ilçe; ahşap kuş gözlem kuleleri, sazlık yürüyüş yolları ve gelişen Yeniçağa OSB’si ile dingin bir göl yerleşimidir.",
      places: [
        "Yeniçağa Gölü Kuş Cenneti & Gözlem Kulesi",
        "Göl Kıyısı Sazlık Yürüyüş Parkuru",
        "Tarihi Yıldırım Bayezid Hamamı Kalıntısı",
        "Batı Karadeniz Yayla Geçiş Rotaları"
      ],
      culture: "Gölden elde edilen sazan–turna balığı kültürü, köy fırınlarında pişen ekmekler ve kuş gözlem festivalleri ilçenin öne çıkan değerleridir."
    },
    kibriscik: {
      img: "assets/images/district-kibriscik.jpg",
      fallback: "assets/images/yedigoller.jpg",
      tag: "SAKİN YAYLALAR & KARAGÖL",
      name: "Kıbrıscık",
      subtitle: "Köroğlu zirvelerinin ardında el değmemiş doğa, Karagöl Tabiat Parkı ve taş yayla köyleri.",
      population: "~2.900",
      altitude: "1.140 m",
      distance: "71 km (Güneydoğu)",
      identity: "Ekoturizm & Sakin Doğa",
      desc: "Bolu’nun en sakin ve doğayla en iç içe ilçesi olan Kıbrıscık; Köroğlu Tepesi’ne (2.400 m) uzanan dik kayalıkları, Karagöl Tabiat Parkı, şelaleleri ve geleneksel köy mimarisiyle kalabalıktan uzaklaşmak isteyen doğa tutkunları için gerçek bir sığınaktır.",
      places: [
        "Karagöl Tabiat Parkı (Bungalov & Kamp)",
        "Köroğlu Zirvesi (2.400 m) Tırmanış Rotası",
        "Karaköy & Bölücekkaya Kanyon Vadisi",
        "Geleneksel Ahşap Kıbrıscık Yaylaları"
      ],
      culture: "Coğrafi potansiyele sahip ünlü Kıbrıscık Karılgan pirinci, doğal yayla balı ve yayla şenlikleri ilçenin yüzyıllardır korunan yerel mirasıdır."
    }
  };

  const districtPhotoCards = document.querySelectorAll(".district-photo-card");
  const districtModal = document.getElementById("district-modal");
  const districtModalClose = document.getElementById("district-modal-close");
  const districtModalImg = document.getElementById("district-modal-img");
  const districtModalTag = document.getElementById("district-modal-tag");
  const districtModalTitle = document.getElementById("district-modal-title");
  const districtModalSubtitle = document.getElementById("district-modal-subtitle");
  const dmPop = document.getElementById("dm-pop");
  const dmAlt = document.getElementById("dm-alt");
  const dmDist = document.getElementById("dm-dist");
  const dmIdentity = document.getElementById("dm-identity");
  const districtModalDesc = document.getElementById("district-modal-desc");
  const districtModalPlaces = document.getElementById("district-modal-places");
  const districtModalCulture = document.getElementById("district-modal-culture");
  const districtModalPrev = document.getElementById("district-modal-prev");
  const districtModalCounter = document.getElementById("district-modal-counter");
  const districtModalNext = document.getElementById("district-modal-next");

  let activeDistrictKey = "merkez";

  function openDistrictModal(key) {
    const base = DISTRICTS_DATA[key];
    if (!base || !districtModal) return;
    const en = getEn();
    const override = en && en.districtsData && en.districtsData[key] ? en.districtsData[key] : null;
    const data = override ? { ...base, ...override } : base;

    activeDistrictKey = key;

    if (modalBackdrop && modalBackdrop.classList.contains("is-open")) {
      closePlaceModal();
    }

    if (districtModalImg) {
      districtModalImg.referrerPolicy = "no-referrer";
      districtModalImg.onerror = () => {
        if (data.fallback2 && districtModalImg.dataset.fb2 !== key) {
          districtModalImg.dataset.fb2 = key;
          districtModalImg.src = data.fallback2;
        } else {
          districtModalImg.onerror = null;
          districtModalImg.src = data.fallback;
        }
      };
      districtModalImg.dataset.fb2 = "";
      districtModalImg.src = data.img;
      districtModalImg.alt = en ? `${data.name} photo` : `${data.name} fotoğrafı`;
    }

    if (districtModalTag) districtModalTag.textContent = data.tag;
    if (districtModalTitle) districtModalTitle.textContent = data.name;
    if (districtModalSubtitle) districtModalSubtitle.textContent = data.subtitle;
    if (dmPop) dmPop.textContent = data.population;
    if (dmAlt) {
      const altWrap = dmAlt.closest(".district-stat-item");
      if (altWrap) altWrap.style.display = data.altitude ? "" : "none";
      dmAlt.textContent = data.altitude;
    }
    if (dmDist) dmDist.textContent = data.distance;
    if (dmIdentity) dmIdentity.textContent = data.identity;
    if (districtModalDesc) districtModalDesc.textContent = data.desc;
    if (districtModalPlaces) {
      districtModalPlaces.innerHTML = data.places.map((item) => `<li>✓ ${item}</li>`).join("");
    }
    if (districtModalCulture) districtModalCulture.textContent = data.culture;

    const idx = DISTRICTS_ORDER.indexOf(key);
    if (districtModalCounter && idx !== -1) {
      districtModalCounter.textContent = `${idx + 1} / ${DISTRICTS_ORDER.length}`;
    }

    showDialog(districtModal, districtModalClose);
  }

  function closeDistrictModal() {
    if (!districtModal || !districtModal.classList.contains("is-open")) return;
    hideDialog(districtModal);
  }

  districtPhotoCards.forEach((card) => {
    card.addEventListener("click", () => {
      openDistrictModal(card.dataset.district);
    });

    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openDistrictModal(card.dataset.district);
      }
    });
  });

  if (districtModalClose) {
    districtModalClose.addEventListener("click", closeDistrictModal);
  }

  if (districtModal) {
    districtModal.addEventListener("click", (e) => {
      if (e.target === districtModal) closeDistrictModal();
    });
  }

  if (districtModalPrev) {
    districtModalPrev.addEventListener("click", () => {
      const idx = DISTRICTS_ORDER.indexOf(activeDistrictKey);
      const prevIdx = (idx - 1 + DISTRICTS_ORDER.length) % DISTRICTS_ORDER.length;
      openDistrictModal(DISTRICTS_ORDER[prevIdx]);
    });
  }

  if (districtModalNext) {
    districtModalNext.addEventListener("click", () => {
      const idx = DISTRICTS_ORDER.indexOf(activeDistrictKey);
      const nextIdx = (idx + 1) % DISTRICTS_ORDER.length;
      openDistrictModal(DISTRICTS_ORDER[nextIdx]);
    });
  }

  document.addEventListener("keydown", (e) => {
    if (!districtModal || !districtModal.classList.contains("is-open")) return;
    if (e.key === "Escape") {
      closeDistrictModal();
    } else if (e.key === "ArrowLeft" && districtModalPrev) {
      districtModalPrev.click();
    } else if (e.key === "ArrowRight" && districtModalNext) {
      districtModalNext.click();
    }
  });

  /* ------------------------------------------------------------------------
     11B. INTERACTIVE BOLU & MENGEN GASTRONOMY SHOWCASE
     ------------------------------------------------------------------------ */
  const DISHES_ORDER = [
    "abant-kebabi",
    "bolu-koftesi",
    "mengen-pilavi",
    "ovmac-corbasi",
    "patatesli-ekmek",
    "ugut-tatlisi",
    "saray-helvasi",
    "kasik-tatlisi"
  ];

  const DISHES_DATA = {
    "abant-kebabi": {
      name: "Abant Kebabı",
      img: "assets/images/dish-abant-kebabi.jpg",
      fallback: "assets/images/dish-abant-kebabi.jpg",
      illustrative: true,
      origin: "Bolu Merkez & Abant",
      category: "Saray & Doğa Mutfağı",
      serving: "Taş Fırında Güveç Sunumu",
      desc: "Közlenmiş patlıcan teknelerinin içi kuzu kuşbaşı, mantar, biber ve domates sosuyla doldurulup üzerine yöresel kaşar eritilerek fırınlanır. Bolu’nun orman ve yayla lezzetlerini tek tabakta buluşturan imza ana yemeğidir.",
      features: ["Köz Patlıcan Teknesi", "Kuzu Eti & Orman Mantarı", "Fırınlanmış Kaşar", "Özel Domates Sosu"]
    },
    "bolu-koftesi": {
      name: "Bolu Köftesi",
      img: "assets/images/dish-bolu-koftesi.jpg",
      fallback: "assets/images/dish-bolu-koftesi.jpg",
      illustrative: true,
      origin: "Bolu Merkez",
      category: "Izgara Klasiği",
      serving: "Köz Biber & Piyaz Eşliğinde",
      desc: "Bolu yaylalarında beslenen danaların döş etinden hazırlanan, az baharatla etin doğal tadını öne çıkaran sulu ve yumuşak ızgara köfte; odun ateşinde dinlendirilen köftecilerin vazgeçilmezidir.",
      features: ["Yayla Dana Döş Eti", "Özel Dinlendirilmiş Harç", "Odun Ateşi Izgara", "Sade & Aromatik Tat"]
    },
    "mengen-pilavi": {
      name: "Mengen Pilavı",
      img: "assets/images/dish-mengen-pilavi.jpg",
      fallback: "assets/images/dish-mengen-pilavi.jpg",
      illustrative: true,
      origin: "Mengen (Aşçılığın Başkenti)",
      category: "Osmanlı Saray Mirası",
      serving: "Bakır Sahan & Tereyağlı Sunum",
      desc: "Osmanlı saray mutfağına başaşçılar yetiştiren Mengen’in tescilli şaheseri; kuzu eti, doğranmış mantar, ceviz içi, dereotu, domates ve köy tereyağıyla ağır ateşte demlenerek festival ve düğün sofralarının baş tacı olur.",
      features: ["Kuzu Eti & Mantar", "İri Kıyılmış Ceviz", "Taze Dereotu & Tereyağı", "Saray Aşçısı Tekniği"]
    },
    "ovmac-corbasi": {
      name: "Ovmaç Çorbası",
      img: "assets/images/dish-ovmac-corbasi.jpg",
      fallback: "assets/images/dish-ovmac-corbasi.jpg",
      illustrative: true,
      origin: "Bolu & Batı Karadeniz Köyleri",
      category: "Geleneksel Köy Çorbası",
      serving: "Kızgın Tereyağlı Nane Sosuyla",
      desc: "Un, su ve yumurtanın elde ovalanarak küçük hamur taneciklerine (ovmaç) dönüştürülüp et suyu veya sütlü salçalı terbiyede pişirilmesiyle yapılır. Kış aylarında Bolu sofralarını ısıtan en köklü başlangıç çorbasıdır.",
      features: ["El Ovmalı Hamur Tanesi", "Et Suyu & Salçalı Sos", "Kızgın Tereyağlı Nane", "Kış Sofralarının Şifası"]
    },
    "patatesli-ekmek": {
      name: "Patatesli Köy Ekmeği",
      img: "assets/images/bolu-patatesli-ekmek.jpg",
      fallback: "assets/images/bolu-patatesli-ekmek.jpg",
      origin: "Bolu Merkez & Kıbrıscık Köyleri",
      category: "Coğrafi İşaretli Lezzet",
      serving: "Taş Fırından Sıcak Dilim",
      desc: "Bolu’nun meşhur nişastalı patateslerinin haşlanıp ezilerek ekşi maya hamuruna katılması ve taş fırınlarda pişirilmesiyle üretilir. Günlerce bayatlamayan pamuksu içi ve çıtır kabuğuyla kahvaltıların yıldızıdır.",
      features: ["Coğrafi İşaretli Tarif", "Haşlanmış Bolu Patatesi", "Doğal Ekşi Maya", "Taş Fırında Uzun Tazelik"]
    },
    "ugut-tatlisi": {
      name: "Göynük Uğut Tatlısı",
      img: "assets/images/goynuk-ugut-tatlisi.jpg",
      fallback: "assets/images/goynuk-ugut-tatlisi.jpg",
      origin: "Göynük",
      category: "Coğrafi İşaretli Doğal Tatlı",
      serving: "Ceviz & Kaymak Eşliğinde",
      desc: "İlave şeker kullanılmadan yalnızca çimlendirilmiş buğdayın suyu ve unun bakır kazanlarda saatlerce ağır ateşte karıştırılmasıyla elde edilen şifalı marmelat tatlıdır. Göynük’ün asırlık imece kültürünün en özel mirasıdır.",
      features: ["%100 Şeker İlavesiz", "Çimlendirilmiş Buğday Özü", "Bakır Kazanda Uzun Pişirme", "Göynük Coğrafi İşareti"]
    },
    "saray-helvasi": {
      name: "Saray Helvası",
      img: "assets/images/dish-saray-helvasi.jpg",
      fallback: "assets/images/dish-saray-helvasi.jpg",
      illustrative: true,
      origin: "Mudurnu",
      category: "Coğrafi İşaretli Saray Tatlısı",
      serving: "Kare Dilimlerde Çay Yanında",
      desc: "Tereyağında sabırla kavrulan unun ince çekilmiş şeker şerbetiyle tel tel yoğrulup tepside bastırılmasıyla hazırlanır. Ağızda pamuk gibi dağılan Mudurnu Saray Helvası, Bolu’nun en sevilen hediyelik lezzetidir.",
      features: ["Mudurnu Coğrafi İşareti", "Ağızda Dağılan Lifli Doku", "Kavrulmuş Un & Tereyağı", "Geleneksel Tepsi Yoğurma"]
    },
    "kasik-tatlisi": {
      name: "Kaşık Tatlısı (Kaşık Sapı)",
      img: "assets/images/bolu-kasik-tatlisi.jpg",
      fallback: "assets/images/bolu-kasik-tatlisi.jpg",
      origin: "Bolu & Mengen Mutfağı",
      category: "Yöresel Hamur Lezzeti",
      serving: "Ceviz & Tereyağı Eşliğinde",
      desc: "El açması hamurun kaşık ucu veya parmakla minik parçalar halinde şekillendirilip haşlandıktan sonra kızgın tereyağı ve bol dövülmüş cevizle harmanlandığı geleneksel Bolu lezzetidir.",
      features: ["El Açması Yöresel Hamur", "Bol Dövülmüş Ceviz İçi", "Kızgın Köy Tereyağı", "Geleneksel Bolu Sofrası"]
    }
  };

  const dishDrawer = document.getElementById("dish-drawer");
  const dishDetailCard = document.getElementById("dish-detail-card");
  const dishPhoto = document.getElementById("dish-photo");
  const dishServing = document.getElementById("dish-serving");
  const dishIllustrative = document.getElementById("dish-illustrative");
  const dishOrigin = document.getElementById("dish-origin");
  const dishCategory = document.getElementById("dish-category");
  const dishName = document.getElementById("dish-name");
  const dishDesc = document.getElementById("dish-desc");
  const dishFeatures = document.getElementById("dish-features");
  const dishPrevBtn = document.getElementById("dish-prev");
  const dishNextBtn = document.getElementById("dish-next");
  const dishCloseBtn = document.getElementById("dish-close");
  const dishStripViewport = document.getElementById("dish-strip-viewport");
  const dishStripTrack = document.getElementById("dish-strip-track");
  const dishStripPrev = document.getElementById("dish-strip-prev");
  const dishStripNext = document.getElementById("dish-strip-next");
  const dishChips = document.querySelectorAll(".dish-chip");
  let activeDishKey = null;
  let stripHoverPaused = false;
  let stripDragging = false;
  let stripDragged = false;
  let stripOffset = 0;
  let stripNudge = 0;
  let stripLastTime = 0;
  let cachedStripPeriod = 0;
  let stripVisible = false;
  let stripRafId = null;

  function measureStripPeriod() {
    if (!dishStripTrack) {
      cachedStripPeriod = 0;
      return 0;
    }
    if (dishChips.length >= 16) {
      const period = dishChips[8].offsetLeft - dishChips[0].offsetLeft;
      if (period > 0) {
        cachedStripPeriod = period;
        return period;
      }
    }
    cachedStripPeriod = dishStripTrack.scrollWidth * 0.5;
    return cachedStripPeriod;
  }

  function normalizeOffset(val, period) {
    if (!period || period <= 0) return 0;
    return ((val % period) + period) % period;
  }

  function applyStripTransform() {
    if (!dishStripTrack) return;
    dishStripTrack.style.transform = `translate3d(${-stripOffset.toFixed(2)}px, 0, 0)`;
  }

  function openDish(key) {
    const base = DISHES_DATA[key];
    if (!base || !dishDrawer) return;
    const en = getEn();
    const override = en && en.dishesData && en.dishesData[key] ? en.dishesData[key] : null;
    const data = override ? { ...base, ...override } : base;
    activeDishKey = key;

    dishChips.forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.dish === key);
    });

    if (dishPhoto) {
      dishPhoto.referrerPolicy = data.img.startsWith("http") ? "no-referrer" : "";
      dishPhoto.onerror = () => {
        dishPhoto.onerror = null;
        dishPhoto.src = data.fallback;
      };
      dishPhoto.src = data.img;
      dishPhoto.alt = data.name;
      dishPhoto.classList.remove("is-photo-enter");
      void dishPhoto.offsetWidth;
      dishPhoto.classList.add("is-photo-enter");
    }

    if (dishServing) dishServing.textContent = data.serving;
    if (dishIllustrative) dishIllustrative.hidden = !data.illustrative;
    if (dishOrigin) dishOrigin.textContent = data.origin;
    if (dishCategory) dishCategory.textContent = data.category;
    if (dishName) dishName.textContent = data.name;
    if (dishDesc) dishDesc.textContent = data.desc;

    if (dishFeatures) {
      dishFeatures.innerHTML = data.features
        .map((feat, idx) => `<span class="dish-feature-pill" style="--i:${idx}">${feat}</span>`)
        .join("");
    }

    dishDrawer.classList.add("is-open");
    dishDrawer.setAttribute("aria-hidden", "false");
    overlayChanged();

    if (dishDetailCard) {
      dishDetailCard.classList.remove("is-swapping-dish");
      void dishDetailCard.offsetWidth;
      dishDetailCard.classList.add("is-swapping-dish");
    }
  }

  function closeDishDrawer() {
    if (!dishDrawer) return;
    if (dishDrawer.contains(document.activeElement)) {
      const chip = Array.from(dishChips).find((c) => c.dataset.dish === activeDishKey);
      if (chip) chip.focus({ preventScroll: true });
    }
    activeDishKey = null;
    dishDrawer.classList.remove("is-open");
    dishDrawer.setAttribute("aria-hidden", "true");
    dishChips.forEach((chip) => chip.classList.remove("active"));
    overlayChanged();
  }

  // Bottom to top: the back button closes the last one that is open
  [
    [dishDrawer, closeDishDrawer],
    [mobileDrawer, () => setDrawerOpen(false)],
    [modalBackdrop, closePlaceModal],
    [districtModal, closeDistrictModal]
  ].forEach(([el, close]) => {
    if (el) overlays.push({ isOpen: () => el.classList.contains("is-open"), close });
  });

  function startStripRaf() {
    if (!dishStripViewport || !dishStripTrack) return;
    if (stripVisible && !document.hidden && !stripRafId) {
      stripLastTime = 0;
      stripRafId = requestAnimationFrame(stepContinuousStrip);
    }
  }

  function stepContinuousStrip(now) {
    if (!dishStripViewport || !dishStripTrack || !stripVisible || document.hidden) {
      stripRafId = null;
      stripLastTime = 0;
      return;
    }
    if (!stripLastTime) stripLastTime = now;
    const dt = Math.min(48, now - stripLastTime);
    stripLastTime = now;

    const period = cachedStripPeriod > 10 ? cachedStripPeriod : measureStripPeriod();
    if (period > 10) {
      if (!stripHoverPaused && !stripDragging) {
        stripOffset += (dt / 1000) * 58;
      }
      if (Math.abs(stripNudge) > 0.25) {
        const step = stripNudge * Math.min(1, dt * 0.014);
        stripOffset += step;
        stripNudge -= step;
      } else if (stripNudge !== 0) {
        stripOffset += stripNudge;
        stripNudge = 0;
      }
      stripOffset = normalizeOffset(stripOffset, period);
      applyStripTransform();
    }
    stripRafId = requestAnimationFrame(stepContinuousStrip);
  }

  if (dishStripViewport && dishStripTrack) {
    measureStripPeriod();
    window.addEventListener("load", measureStripPeriod);
    let stripResizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(stripResizeTimer);
      stripResizeTimer = setTimeout(measureStripPeriod, 120);
    });
    if ("IntersectionObserver" in window) {
      const stripObs = new IntersectionObserver(
        (entries) => {
          stripVisible = entries[0].isIntersecting;
          if (stripVisible) {
            startStripRaf();
          } else if (stripRafId) {
            cancelAnimationFrame(stripRafId);
            stripRafId = null;
            stripLastTime = 0;
          }
        },
        { rootMargin: "120px 0px", threshold: 0.01 }
      );
      stripObs.observe(dishStripViewport);
    } else {
      stripVisible = true;
      startStripRaf();
    }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (stripRafId) {
          cancelAnimationFrame(stripRafId);
          stripRafId = null;
          stripLastTime = 0;
        }
      } else {
        startStripRaf();
      }
    });
  }

  if (dishStripPrev) {
    dishStripPrev.addEventListener("click", () => {
      stripNudge -= 280;
    });
  }

  if (dishStripNext) {
    dishStripNext.addEventListener("click", () => {
      stripNudge += 280;
    });
  }

  if (dishStripViewport) {
    let startX = 0;
    let startOffset = 0;

    dishStripViewport.addEventListener("mouseenter", () => {
      stripHoverPaused = true;
    });
    dishStripViewport.addEventListener("mouseleave", () => {
      stripHoverPaused = false;
    });

    dishStripViewport.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      stripDragging = true;
      stripDragged = false;
      stripNudge = 0;
      startX = e.clientX;
      startOffset = stripOffset;
      dishStripViewport.classList.add("is-dragging");
    });

    window.addEventListener("pointermove", (e) => {
      if (!stripDragging) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) stripDragged = true;
      if (stripDragged) {
        const period = cachedStripPeriod > 10 ? cachedStripPeriod : measureStripPeriod();
        stripOffset = normalizeOffset(startOffset - dx, period);
        applyStripTransform();
      }
    });

    function endStripDrag() {
      if (!stripDragging) return;
      stripDragging = false;
      if (dishStripViewport) dishStripViewport.classList.remove("is-dragging");
      setTimeout(() => {
        stripDragged = false;
      }, 60);
    }

    window.addEventListener("pointerup", endStripDrag);
    window.addEventListener("pointercancel", endStripDrag);
  }

  dishChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      if (stripDragged) return;
      const key = chip.dataset.dish;
      if (!key) return;
      if (activeDishKey === key && dishDrawer && dishDrawer.classList.contains("is-open")) {
        closeDishDrawer();
      } else {
        openDish(key);
      }
    });
  });

  if (dishPrevBtn) {
    dishPrevBtn.addEventListener("click", () => {
      const idx = DISHES_ORDER.indexOf(activeDishKey);
      const prevIdx = idx <= 0 ? DISHES_ORDER.length - 1 : idx - 1;
      openDish(DISHES_ORDER[prevIdx]);
    });
  }

  if (dishNextBtn) {
    dishNextBtn.addEventListener("click", () => {
      const idx = DISHES_ORDER.indexOf(activeDishKey);
      const nextIdx = idx < 0 || idx >= DISHES_ORDER.length - 1 ? 0 : idx + 1;
      openDish(DISHES_ORDER[nextIdx]);
    });
  }

  if (dishCloseBtn) {
    dishCloseBtn.addEventListener("click", closeDishDrawer);
  }

  /* ------------------------------------------------------------------------
     12. BOLU DOĞA SPORLARI & AÇIK HAVA FİLTRE + İPUCU KARTLARI
     ------------------------------------------------------------------------ */
  const outdoorFilterBtns = document.querySelectorAll(".outdoor-filter-btn");
  const outdoorCards = document.querySelectorAll(".outdoor-card");

  outdoorFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.dataset.ocat;
      outdoorFilterBtns.forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", String(b === btn));
      });

      let visibleIdx = 0;
      outdoorCards.forEach((card) => {
        const cats = (card.dataset.ocat || "").split(" ");
        const match = cat === "all" || cats.includes(cat);
        card.classList.remove("is-filtering-in");
        if (match) {
          card.classList.remove("is-hidden-card");
          card.style.setProperty("--i", visibleIdx++);
          void card.offsetWidth;
          card.classList.add("is-filtering-in");
        } else {
          card.classList.add("is-hidden-card");
        }
      });
    });
  });

  outdoorCards.forEach((card) => {
    card.addEventListener("click", () => {
      card.classList.toggle("is-tip-open");
    });
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        card.classList.toggle("is-tip-open");
      }
    });
  });

  /* ------------------------------------------------------------------------
     13. KINETIC CITY IDENTITY RIBBON ENGINE (#kinetic-track)
     ------------------------------------------------------------------------ */
  const kineticTrack = document.getElementById("kinetic-track");
  if (kineticTrack && !prefersReducedMotion) {
    let kineticOffset = 0;
    let kineticPeriod = 0;
    let kineticVisible = false;
    let kineticRaf = null;
    let kineticLastTime = 0;

    function measureKineticPeriod() {
      kineticPeriod = kineticTrack.scrollWidth / 2;
    }

    function tickKinetic(now) {
      if (!kineticVisible || document.hidden) {
        kineticRaf = null;
        kineticLastTime = 0;
        return;
      }
      if (!kineticLastTime) kineticLastTime = now;
      const dt = Math.min(48, now - kineticLastTime);
      kineticLastTime = now;

      if (kineticPeriod <= 0) measureKineticPeriod();
      if (kineticPeriod > 20) {
        const boost = Math.abs(scrollVelocity) * 0.85;
        scrollVelocity *= 0.92;
        kineticOffset = (kineticOffset + (dt / 1000) * (26 + boost)) % kineticPeriod;
        kineticTrack.style.transform = `translate3d(${-kineticOffset.toFixed(1)}px, 0, 0)`;
      }
      kineticRaf = requestAnimationFrame(tickKinetic);
    }

    const kineticRibbon = kineticTrack.parentElement;
    if (kineticRibbon && "IntersectionObserver" in window) {
      const kObs = new IntersectionObserver(
        (entries) => {
          kineticVisible = entries[0].isIntersecting;
          if (kineticVisible && !document.hidden && !kineticRaf) {
            kineticRaf = requestAnimationFrame(tickKinetic);
          }
        },
        { threshold: 0.01 }
      );
      kObs.observe(kineticRibbon);
    }

    window.addEventListener("resize", measureKineticPeriod);
  }

  /* ------------------------------------------------------------------------
     14. PERSISTENT SITE-WIDE LIVE SEARCH (#site-search-input, Ctrl+K)
     ------------------------------------------------------------------------ */
  const searchInput = document.getElementById("site-search-input");
  const searchClear = document.getElementById("site-search-clear");
  const searchDropdown = document.getElementById("site-search-results");
  const searchWrap = document.querySelector(".nav-search-wrap");

  function normTr(str) {
    return (str || "")
      .normalize("NFC")
      .replace(/İ/g, "i")
      .replace(/I/g, "i")
      .toLowerCase()
      .replace(/ç/g, "c")
      .replace(/ğ/g, "g")
      .replace(/ı/g, "i")
      .replace(/ö/g, "o")
      .replace(/ş/g, "s")
      .replace(/ü/g, "u");
  }

  // Turkish consonant softening: "kebap" must also find "kebabı", "ağaç" -> "ağacı"
  function foldSearch(str) {
    return normTr(str).replace(/p/g, "b").replace(/t/g, "d").replace(/k/g, "g");
  }

  const SEARCH_ITEMS = [];
  const initEn = window.BOLU_EN || {};
  Object.keys(PLACES_DATA).forEach((k) => {
    const p = PLACES_DATA[k];
    const pEn = initEn.placesData && initEn.placesData[k] ? initEn.placesData[k] : {};
    SEARCH_ITEMS.push({
      type: "place",
      key: k,
      title: p.title,
      titleEn: pEn.title || p.title,
      sub: p.badge,
      subEn: pEn.badge || p.badge,
      catTr: "Gezi",
      catEn: "Place",
      keywords: normTr(`${p.title} ${p.badge} ${p.desc} ${(p.highlights || []).join(" ")} ${pEn.title || ""} ${pEn.badge || ""} ${pEn.desc || ""}`)
    });
  });
  Object.keys(DISTRICTS_DATA).forEach((k) => {
    const d = DISTRICTS_DATA[k];
    const dEn = initEn.districtsData && initEn.districtsData[k] ? initEn.districtsData[k] : {};
    SEARCH_ITEMS.push({
      type: "district",
      key: k,
      title: d.name,
      titleEn: dEn.name || d.name,
      sub: d.identity,
      subEn: dEn.identity || d.identity,
      catTr: "İlçe",
      catEn: "District",
      keywords: normTr(`${d.name} ${d.subtitle} ${d.identity} ${(d.places || []).join(" ")} ${d.culture} ${dEn.name || ""} ${dEn.identity || ""} ${dEn.subtitle || ""}`)
    });
  });
  Object.keys(DISHES_DATA).forEach((k) => {
    const dish = DISHES_DATA[k];
    const dishEn = initEn.dishesData && initEn.dishesData[k] ? initEn.dishesData[k] : {};
    SEARCH_ITEMS.push({
      type: "dish",
      key: k,
      title: dish.name,
      titleEn: dishEn.name || dish.name,
      sub: dish.origin,
      subEn: dishEn.origin || dish.origin,
      catTr: "Mutfak",
      catEn: "Cuisine",
      keywords: normTr(`${dish.name} ${dish.origin} ${dish.category} ${dish.desc} ${dishEn.name || ""} ${dishEn.origin || ""} ${dishEn.category || ""}`)
    });
  });
  [
    { season: "ilkbahar", title: "İzzet Baysal Şükran Günleri", sub: "Mayıs • Bolu Merkez" },
    { season: "ilkbahar", title: "Akşemseddin Hz. Anma Günü", sub: "Mayıs • Göynük" },
    { season: "yaz", title: "Uluslararası Köroğlu Festivali", sub: "Ağustos • Dörtdivan & Merkez" },
    { season: "sonbahar", title: "Uluslararası Mengen Aşçılık Festivali", sub: "Eylül • Mengen" },
    { season: "sonbahar", title: "Asırlık Gerede Panayırı", sub: "Eylül • Gerede" },
    { season: "kis", title: "Kartalkaya & Arkut Kış Sezonu", sub: "Aralık – Mart • Köroğlu" }
  ].forEach((f, idx) => {
    const fEn = initEn.searchFestivals && initEn.searchFestivals[idx] ? initEn.searchFestivals[idx] : {};
    SEARCH_ITEMS.push({
      type: "festival",
      key: f.season,
      title: f.title,
      titleEn: fEn.title || f.title,
      sub: f.sub,
      subEn: fEn.sub || f.sub,
      catTr: "Festival",
      catEn: "Festival",
      keywords: normTr(`${f.title} ${f.sub} festival senlik panayir ${fEn.kwEn || ""}`)
    });
  });
  [
    { id: "#egitim", title: "BAİBÜ & Üniversite Hastanesi", sub: "Gölköy Kampüsü • Eğitim", catTr: "Bölüm", catEn: "Section", kw: "universite baibu hastane tip kutuphane kampus" },
    { id: "#egitim", title: "Mengen Aşçılık Lisesi (1985)", sub: "Mengen • Türkiye’nin İlk Aşçılık Lisesi", catTr: "Eğitim", catEn: "Education", kw: "mengen ascilik lisesi asci meslek lisesi 1985 gastronomi" },
    { id: "#bolu-harita", title: "Bolu İlçe ve Doğa Haritası", sub: "14 Nokta & Rota Çizimi", catTr: "Harita", catEn: "Map", kw: "harita map ilceler rota pin" },
    { id: "#mevsim-karsilastir", title: "Aynı Açıdan Mevsim Karşılaştırma", sub: "Canlı Sürgü", catTr: "Görsel", catEn: "Compare", kw: "mevsim karsilastir surgu yaz kis sonbahar" },
    { id: "#outdoor-grid", title: "Doğa Sporları & Açık Hava", sub: "Kamp, Kayak, Termal, Bisiklet", catTr: "Aktivite", catEn: "Outdoor", kw: "doga spor kamp kayak bisiklet trekking termal" },
    { id: "#ekonomi", title: "Sanayi & Bolu Teknokent", sub: "OSB • Üretim & Ar-Ge", catTr: "Ekonomi", catEn: "Economy", kw: "ekonomi sanayi osb teknokent arge istihdam" },
    { id: "#spor", title: "Boluspor", sub: "Futbol • Kırmızı Beyaz • 1965", catTr: "Spor", catEn: "Sports", kw: "spor futbol takim kulup stadyum stat ataturk stadyumu mac lig kupa kirmizi beyaz ridvan dilmen recep cetin" },
    { id: "#diger-sporlar", title: "Bolu’nun Diğer Sporları", sub: "Voleybol • Hentbol • Hokey • Kayak", catTr: "Spor", catEn: "Sports", kw: "spor voleybol hentbol hokey kayakli kosu belediyespor olimpiyat irem dursun abdullah yilmaz arkut sultanlar ligi kartalkaya snowboard" },
    { id: "#hediyelik", title: "Bolu’dan Ne Alınır?", sub: "Şekerleme • Peynir • Oya • Dokuma", catTr: "Alışveriş", catEn: "Shopping", kw: "hediyelik hediye alisveris findik sekeri cikolata kizilcik tarhanasi mengen peyniri igne oyasi tokali ortme cografi isaret" },
    { id: "#sorular", title: "Sık Sorulan Sorular", sub: "Ulaşım • Mevsim • Kamp • Kayak", catTr: "Bilgi", catEn: "Info", kw: "sss soru cevap ulasim nasil gidilir otobus tren havalimani yol kapali kamp cadir karavan mangal kac gun" }
  ].forEach((sec, idx) => {
    const secEn = initEn.searchSections && initEn.searchSections[idx] ? initEn.searchSections[idx] : {};
    SEARCH_ITEMS.push({
      type: "section",
      key: sec.id,
      title: sec.title,
      titleEn: secEn.title || sec.title,
      sub: sec.sub,
      subEn: secEn.sub || sec.sub,
      catTr: sec.catTr,
      catEn: sec.catEn,
      keywords: `${sec.kw} ${secEn.kwEn || ""}`.trim()
    });
  });

  SEARCH_ITEMS.forEach((it) => {
    it.foldTitles = [foldSearch(it.title), foldSearch(it.titleEn)];
    it.foldText = foldSearch(`${it.title} ${it.titleEn} ${it.sub} ${it.subEn} ${it.keywords}`);
  });

  // Higher is better, 0 means no match. Title matches always outrank description matches.
  function scoreSearchItem(it, query) {
    const q = foldSearch(query).replace(/\s+/g, " ").trim();
    const words = q.split(" ");
    const compact = q.replace(/ /g, "");
    if (it.foldTitles.includes(q)) return 5;
    if (it.foldTitles.some((t) => t.startsWith(q))) return 4;
    if (it.foldTitles.some((t) => words.every((w) => t.includes(w)))) return 3;
    if (compact.length > 2 && it.foldTitles.some((t) => t.replace(/ /g, "").includes(compact))) return 2;
    return words.every((w) => it.foldText.includes(w)) ? 1 : 0;
  }

  let searchFocusedIdx = -1;
  let currentMatches = [];

  function runSearchResult(item) {
    if (!item) return;
    closeSearchDropdown();
    if (searchInput) searchInput.blur();

    if (item.type === "place") {
      openPlaceModal(item.key);
    } else if (item.type === "district") {
      openDistrictModal(item.key);
    } else if (item.type === "dish") {
      const gastro = document.querySelector(".gastronomy-wrap");
      if (gastro) gastro.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "center" });
      openDish(item.key);
    } else if (item.type === "festival") {
      filterFestivals(item.key);
      const festEl = document.getElementById("festivaller");
      if (festEl) festEl.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
    } else if (item.type === "section") {
      const el = document.querySelector(item.key);
      if (el) el.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
    }
  }

  function renderSearchResults(query) {
    if (!searchDropdown) return;
    const q = normTr((query || "").trim());
    if (searchClear) searchClear.hidden = q.length === 0;

    if (!q) {
      currentMatches = [
        SEARCH_ITEMS.find((i) => i.key === "abant"),
        SEARCH_ITEMS.find((i) => i.key === "yedigoller"),
        SEARCH_ITEMS.find((i) => i.key === "mengen"),
        SEARCH_ITEMS.find((i) => i.key === "ugut-tatlisi"),
        SEARCH_ITEMS.find((i) => i.key === "#egitim"),
        SEARCH_ITEMS.find((i) => i.key === "sonbahar" && i.type === "festival")
      ].filter(Boolean);
    } else {
      currentMatches = SEARCH_ITEMS.map((it) => ({ it, score: scoreSearchItem(it, q) }))
        .filter((m) => m.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 8)
        .map((m) => m.it);
    }

    searchFocusedIdx = -1;
    if (!currentMatches.length) {
      const emptyMsg = currentLang === "en" ? "No matching result found." : "Aradığınız kriterde sonuç bulunamadı.";
      searchDropdown.innerHTML = `<div class="search-empty">${emptyMsg}</div>`;
    } else {
      searchDropdown.innerHTML = currentMatches
        .map((it, i) => {
          const title = currentLang === "en" ? it.titleEn || it.title : it.title;
          const sub = currentLang === "en" ? it.subEn || it.sub : it.sub;
          const cat = currentLang === "en" ? it.catEn : it.catTr;
          return `<button type="button" class="search-result-item" data-sidx="${i}" role="option"><span class="search-result-main"><strong>${title}</strong><small>${sub}</small></span><span class="search-result-cat">${cat}</span></button>`;
        })
        .join("");

      searchDropdown.querySelectorAll(".search-result-item").forEach((btn) => {
        btn.addEventListener("click", () => {
          runSearchResult(currentMatches[Number(btn.dataset.sidx)]);
        });
      });
    }

    searchDropdown.classList.add("is-open");
    searchDropdown.setAttribute("aria-hidden", "false");
  }

  function closeSearchDropdown() {
    if (!searchDropdown) return;
    searchDropdown.classList.remove("is-open");
    searchDropdown.setAttribute("aria-hidden", "true");
    searchFocusedIdx = -1;
  }

  if (searchInput) {
    searchInput.addEventListener("focus", () => renderSearchResults(searchInput.value));
    searchInput.addEventListener("input", () => renderSearchResults(searchInput.value));
    searchInput.addEventListener("keydown", (e) => {
      if (!searchDropdown || !searchDropdown.classList.contains("is-open")) return;
      const items = searchDropdown.querySelectorAll(".search-result-item");
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!items.length) return;
        searchFocusedIdx = (searchFocusedIdx + 1) % items.length;
        items.forEach((el, idx) => el.classList.toggle("is-focused", idx === searchFocusedIdx));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!items.length) return;
        searchFocusedIdx = (searchFocusedIdx - 1 + items.length) % items.length;
        items.forEach((el, idx) => el.classList.toggle("is-focused", idx === searchFocusedIdx));
      } else if (e.key === "Enter") {
        e.preventDefault();
        const pickIdx = searchFocusedIdx >= 0 ? searchFocusedIdx : 0;
        if (currentMatches[pickIdx]) runSearchResult(currentMatches[pickIdx]);
      } else if (e.key === "Escape") {
        closeSearchDropdown();
        searchInput.blur();
      }
    });
  }

  if (searchClear && searchInput) {
    searchClear.addEventListener("click", () => {
      searchInput.value = "";
      searchClear.hidden = true;
      renderSearchResults("");
      searchInput.focus();
    });
  }

  document.addEventListener("click", (e) => {
    if (searchWrap && !searchWrap.contains(e.target)) {
      closeSearchDropdown();
    }
  });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (searchInput && !document.querySelector(".modal-backdrop.is-open")) {
        searchInput.focus();
        searchInput.select();
      }
    }
  });

  /* ------------------------------------------------------------------------
     15. FULL TR / EN LANGUAGE SWITCHER (#lang-toggle + window.BOLU_EN)
     ------------------------------------------------------------------------ */
  const langToggleBtn = document.getElementById("lang-toggle");
  const TR_TEXT_CACHE = new WeakMap();
  const TR_HTML_CACHE = new WeakMap();
  const TR_COUNTER_CACHE = new WeakMap();
  const trDocumentTitle = document.title;

  function setTextCached(el, enText, useHtml) {
    if (!el || enText === undefined) return;
    if (useHtml) {
      if (!TR_HTML_CACHE.has(el)) TR_HTML_CACHE.set(el, el.innerHTML);
      el.innerHTML = currentLang === "en" ? enText : TR_HTML_CACHE.get(el);
    } else {
      if (!TR_TEXT_CACHE.has(el)) TR_TEXT_CACHE.set(el, el.textContent);
      el.textContent = currentLang === "en" ? enText : TR_TEXT_CACHE.get(el);
    }
  }

  function applyPairMap(selector, list, useHtml) {
    if (!Array.isArray(list)) return;
    const els = document.querySelectorAll(selector);
    els.forEach((el, idx) => {
      if (list[idx] !== undefined) setTextCached(el, list[idx], useHtml);
    });
  }

  const TR_ATTR_CACHE = new WeakMap();

  // Swaps Turkish alt / aria-label / title / content values using the dictionary
  function applyAttributeTranslations(dict) {
    if (!dict) return;
    document.querySelectorAll('[aria-label], [title], img[alt], meta[name="description"]').forEach((el) => {
      ["aria-label", "title", "alt", "content"].forEach((attr) => {
        const cache = TR_ATTR_CACHE.get(el) || {};
        if (currentLang === "en") {
          const value = el.getAttribute(attr);
          if (value && dict[value]) {
            cache[attr] = value;
            TR_ATTR_CACHE.set(el, cache);
            el.setAttribute(attr, dict[value]);
          }
        } else if (cache[attr]) {
          el.setAttribute(attr, cache[attr]);
          delete cache[attr];
        }
      });
    });
  }

  function syncCountersLanguage(enDict) {
    counters.forEach((el, idx) => {
      if (!TR_COUNTER_CACHE.has(el)) {
        TR_COUNTER_CACHE.set(el, {
          prefix: el.dataset.prefix || "",
          suffix: el.dataset.suffix || ""
        });
      }
      const trCfg = TR_COUNTER_CACHE.get(el);
      const oldPrefix = el.dataset.prefix || "";
      const oldSuffix = el.dataset.suffix || "";
      const nextCfg = currentLang === "en" && enDict && enDict.counters && enDict.counters[idx]
        ? enDict.counters[idx]
        : trCfg;

      el.dataset.prefix = nextCfg.prefix;
      el.dataset.suffix = nextCfg.suffix;

      if (!counterRafs.has(el)) {
        const isZero = el.textContent === `${oldPrefix}0${oldSuffix}`;
        const num = isZero ? "0" : (el.dataset.target || "0");
        el.textContent = `${nextCfg.prefix}${num}${nextCfg.suffix}`;
      }
    });
  }

  function applyLanguage(lang) {
    currentLang = lang === "en" ? "en" : "tr";
    document.documentElement.lang = currentLang;
    const en = window.BOLU_EN || {};
    const d = en.staticDom || {};

    if (en.meta && en.meta.title) {
      document.title = currentLang === "en" ? en.meta.title : trDocumentTitle;
    }
    if (en.meta && en.meta.preloaderBrand) {
      setTextCached(document.querySelector(".preloader-brand"), en.meta.preloaderBrand, true);
    }

    if (langToggleBtn) {
      langToggleBtn.querySelectorAll(".lang-opt").forEach((opt) => {
        opt.classList.toggle("is-active", opt.dataset.lang === currentLang);
      });
    }

    if (searchInput) {
      searchInput.placeholder = currentLang === "en" ? "Search Bolu..." : "Bolu’da ara...";
    }

    applyAttributeTranslations(en.attributes);

    // Header, Mobile Drawer & Section Dots
    applyPairMap(".brand-text small", d.brandSubtitles);
    applyPairMap(".nav-link", d.navLinks);
    setTextCached(document.querySelector(".nav-cta"), d.navCta);
    setTextCached(document.getElementById("mobile-drawer-title"), d.mobileDrawerTitle);
    applyPairMap(".mobile-link .shortcut-title", d.mobileLinks);
    applyPairMap(".dot-label", d.dotLabels);

    // Hero
    setTextCached(document.querySelector(".hero-badge span:last-child"), d.heroBadge);
    setTextCached(document.querySelector(".hero-title"), d.heroTitleHtml, true);
    setTextCached(document.querySelector(".hero-subtitle"), d.heroSubtitle);
    applyPairMap(".hero-cta-group .btn span", d.heroCtas);
    applyPairMap(".hero-stat-pills .stat-pill:not(.stat-pill-live) strong", d.heroStatStrong);
    applyPairMap(".hero-stat-pills .stat-pill:not(.stat-pill-live) small", d.heroStatSmall);
    applyPairMap(".slide-meta", d.heroSlideMeta, true);
    setTextCached(document.querySelector(".hero-scroll-cue span:first-child"), d.heroScrollCue);

    // Metrics & Counters + Kinetic Ribbon
    applyPairMap(".metric-card .metric-kicker", d.metricKickers);
    applyPairMap(".metric-card h3", d.metricTitles);
    applyPairMap(".metric-card p", d.metricDescs);
    syncCountersLanguage(en);
    applyPairMap(".kinetic-item", d.kineticItems);

    // History Timeline
    setTextCached(document.querySelector("#tarih .section-tag"), d.historyTag);
    setTextCached(document.querySelector("#tarih .section-header h2"), d.historyTitleHtml, true);
    setTextCached(document.querySelector("#tarih .section-header p"), d.historyDesc);
    applyPairMap("#tarih .timeline-card .era-badge", d.timelineEras);
    applyPairMap("#tarih .timeline-card h3", d.timelineTitles);
    applyPairMap("#tarih .timeline-card p", d.timelineDescsHtml, true);
    applyPairMap("#tarih .timeline-showcase-caption", d.timelineShowcaseCaptions);

    // Places Section & Cards
    setTextCached(document.querySelector("#gezilecek-yerler .section-tag"), d.placesTag);
    setTextCached(document.querySelector("#gezilecek-yerler .section-header h2"), d.placesTitleHtml, true);
    setTextCached(document.querySelector("#gezilecek-yerler .section-header p"), d.placesDesc);
    applyPairMap(".filter-btn", d.placeFilters);
    applyPairMap(".place-card .place-badge", d.placeBadges);
    applyPairMap(".place-card .place-season-tag", d.placeSeasonTags);
    applyPairMap(".place-card .place-body h3", d.placeCardTitles);
    applyPairMap(".place-card .place-body p", d.placeCardDescs);
    applyPairMap(".place-card .place-meta > span", d.placeCardLocs);
    applyPairMap(".place-card .detail-trigger", d.placeTriggers);

    // Interactive SVG Map
    setTextCached(document.querySelector("#bolu-harita .map-kicker"), d.mapKicker);
    setTextCached(document.querySelector("#bolu-harita .map-header h3"), d.mapTitle);
    applyPairMap(".map-filter-btn", d.mapFilters);
    applyPairMap(".map-legend span", d.mapLegendsHtml, true);
    setTextCached(document.querySelector("#bolu-harita .map-compass text"), d.mapCompassLetter);
    setTextCached(document.querySelector('#bolu-harita .map-pin[data-pin="merkez"] .pin-label'), d.mapMerkezPinLabel);

    // Before/After Compare & 4 Seasons
    setTextCached(document.querySelector("#mevsim-karsilastir .mini-label"), d.compareKicker);
    setTextCached(document.querySelector("#mevsim-karsilastir .compare-header h3"), d.compareTitle);
    setTextCached(document.querySelector("#mevsim-karsilastir .compare-sub"), d.compareSub);
    applyPairMap(".compare-scene-btn", d.compareBtns);
    setTextCached(document.querySelector("#dort-mevsim .mini-label"), d.seasonsKicker);
    setTextCached(document.querySelector("#dort-mevsim h3"), d.seasonsTitle);
    applyPairMap(".season-btn", d.seasonBtns);

    // Festivals Section
    setTextCached(document.querySelector("#festivaller .section-tag"), d.festivalsTag);
    setTextCached(document.querySelector("#festivaller .section-header h2"), d.festivalsTitleHtml, true);
    setTextCached(document.querySelector("#festivaller .section-header p"), d.festivalsDesc);
    applyPairMap(".festival-filter-btn", d.festivalFilters);
    applyPairMap(".festival-card .festival-month", d.festivalMonths);
    applyPairMap(".festival-card .festival-season-pill", d.festivalSeasonPills);
    applyPairMap(".festival-card .festival-loc", d.festivalLocs);
    applyPairMap(".festival-card h3", d.festivalTitles);
    applyPairMap(".festival-card > p", d.festivalDescs);
    applyPairMap(".festival-card .festival-tags span", d.festivalTags);
    applyPairMap(".festival-detail-btn", d.festivalTriggers);

    // Sports: Boluspor
    setTextCached(document.querySelector("#spor .section-tag"), d.sportTag);
    setTextCached(document.querySelector("#spor .section-header h2"), d.sportTitleHtml, true);
    setTextCached(document.querySelector("#spor .section-header p"), d.sportDesc);
    setTextCached(document.querySelector(".sport-body h3"), d.sportName);
    applyPairMap(".sport-lead", d.sportLeads);
    applyPairMap(".sport-facts dt", d.sportFactLabels);
    applyPairMap(".sport-facts dd", d.sportFactValues);
    setTextCached(document.querySelector(".sport-body h4"), d.sportHonoursTitle);
    applyPairMap(".sport-honours span", d.sportHonours);
    setTextCached(document.querySelector(".sport-branches h3"), d.sportBranchesTitle);
    applyPairMap(".sport-branch-kind", d.sportBranchKinds);
    setTextCached(document.querySelector(".sport-branches-head p"), d.sportBranchesHint);
    applyPairMap(".sport-tab", d.sportBranchKinds);
    applyPairMap(".sport-slide h4", d.sportBranchNames);
    applyPairMap(".sport-slide-body p", d.sportBranchDescs);
    applyPairMap(".sport-slide figcaption", d.sportPhotoNotes);
    applyPairMap(".sport-photos figcaption", d.sportClubCaptions);
    setTextCached(document.querySelector(".sport-more"), d.sportMoreHtml, true);

    // 9 Districts, Gastronomy & Outdoor Sports
    setTextCached(document.querySelector("#kesfet-bolu .section-tag"), d.discoverTag);
    setTextCached(document.querySelector("#kesfet-bolu .section-header h2"), d.discoverTitleHtml, true);
    setTextCached(document.querySelector("#kesfet-bolu .section-header p"), d.discoverDesc);
    setTextCached(document.querySelector("#ilceler-galeri .mini-label"), d.districtsKicker);
    setTextCached(document.querySelector("#ilceler-galeri h3"), d.districtsTitle);
    setTextCached(document.querySelector(".districts-gallery-hint"), d.districtsHint);
    applyPairMap(".district-photo-card .district-card-tag", d.districtTags);
    applyPairMap(".district-photo-card h3", d.districtTitles);
    applyPairMap(".district-photo-card .district-card-meta", d.districtMetas);
    applyPairMap(".district-card-cta", d.districtCtas);

    setTextCached(document.querySelector(".gastronomy-head h3"), d.gastronomyTitle);
    setTextCached(document.querySelector(".gastronomy-hint"), d.gastronomyHint);
    setTextCached(document.querySelector(".gastronomy-head > span"), d.gastronomyBadge);
    applyPairMap(".dish-chip span", d.dishChipNames);

    setTextCached(document.querySelector(".outdoor-box .mini-label"), d.outdoorKicker);
    setTextCached(document.querySelector(".outdoor-box h3"), d.outdoorTitle);
    setTextCached(document.querySelector(".outdoor-sub"), d.outdoorSub);
    applyPairMap(".outdoor-filter-btn", d.outdoorFilters);
    applyPairMap(".outdoor-card .diff-badge", d.outdoorDiffs);
    applyPairMap(".outdoor-card .season-pill-mini", d.outdoorSeasons);
    applyPairMap(".outdoor-card .outdoor-loc", d.outdoorLocs);
    applyPairMap(".outdoor-card h4", d.outdoorTitles);
    applyPairMap(".outdoor-card > p", d.outdoorDescs);
    applyPairMap(".outdoor-card .outdoor-facts span", d.outdoorFacts);
    applyPairMap(".outdoor-card .outdoor-tip-cue", d.outdoorTipCues);
    applyPairMap(".outdoor-card .outdoor-tip-inner p", d.outdoorTips);

    // Local Gifts, FAQ & Directions
    setTextCached(document.querySelector("#hediyelik .section-tag"), d.giftTag);
    setTextCached(document.querySelector("#hediyelik .section-header h2"), d.giftTitleHtml, true);
    setTextCached(document.querySelector("#hediyelik .section-header p"), d.giftDesc);
    applyPairMap(".gift-card h3", d.giftNames);
    applyPairMap(".gift-body p", d.giftDescs);
    applyPairMap(".gift-loc", d.giftLocs);
    applyPairMap(".gift-tip", d.giftTips);
    applyPairMap(".gift-photo figcaption", d.giftPhotoNotes);
    document.querySelectorAll(".gift-ci").forEach((el) => setTextCached(el, d.giftBadge));
    setTextCached(document.querySelector(".gift-note"), d.giftNote);
    setTextCached(document.querySelector("#sorular .section-tag"), d.faqTag);
    setTextCached(document.querySelector("#sorular .section-header h2"), d.faqTitleHtml, true);
    setTextCached(document.querySelector("#sorular .section-header p"), d.faqDesc);
    applyPairMap(".faq-q", d.faqQuestions);
    applyPairMap(".faq-a", d.faqAnswersHtml, true);
    document.querySelectorAll(".route-btn-label").forEach((el) => setTextCached(el, d.routeBtn));
    setTextCached(document.querySelector(".route-note"), d.routeNote);

    // Education & BAİBÜ
    setTextCached(document.querySelector("#egitim .section-tag"), d.eduTag);
    setTextCached(document.querySelector("#egitim .edu-content h2"), d.eduTitleHtml, true);
    setTextCached(document.querySelector("#egitim .lead-p"), d.eduLeadHtml, true);
    setTextCached(document.querySelector(".edu-floating-card strong"), d.eduFloatingStrong);
    setTextCached(document.querySelector(".edu-floating-card span"), d.eduFloatingSpan);
    applyPairMap(".edu-quick-stats strong", d.eduQuickStrong);
    applyPairMap(".edu-quick-stats span", d.eduQuickSpan);
    setTextCached(document.querySelector(".edu-hub-header .mini-label"), d.eduHubKicker);
    setTextCached(document.querySelector(".edu-hub-header h3"), d.eduHubHeading);
    applyPairMap(".edu-tab", d.eduTabs);
    applyPairMap(".edu-gallery-card strong", d.eduGalleryStrong);
    applyPairMap(".edu-gallery-card small", d.eduGallerySmall);
    applyPairMap(".spotlight-card h3", d.spotlightTitles);
    applyPairMap(".spotlight-card p", d.spotlightDescs, true);

    // Economy & Sectors
    setTextCached(document.querySelector("#ekonomi .section-tag"), d.econTag);
    setTextCached(document.querySelector(".economy-banner-overlay h2"), d.econTitleHtml, true);
    setTextCached(document.querySelector(".economy-banner-overlay p"), d.econDesc);
    applyPairMap(".sector-tab", d.sectorTabsHtml, true);
    setTextCached(document.querySelector(".sector-meters h4"), d.sectorMetersHeading);

    // Footer & Static Modal Headings
    setTextCached(document.querySelector(".footer-brand p"), d.footerDesc);
    setTextCached(document.querySelector(".footer-links h4"), d.footerLinksTitle);
    applyPairMap(".footer-links a", d.footerLinks);
    setTextCached(document.querySelector(".footer-quote h4"), d.footerQuoteTitle);
    setTextCached(document.querySelector(".footer-quote blockquote"), d.footerQuoteText);
    setTextCached(document.querySelector(".footer-quote small"), d.footerQuoteSmall);
    applyPairMap(".footer-bottom span", d.footerBottom);
    setTextCached(document.querySelector(".photo-credits summary"), d.creditsTitle);
    setTextCached(document.querySelector(".photo-credits p"), d.creditsNote);
    applyPairMap(".photo-credits .credit-subject", d.creditSubjects);
    setTextCached(dishIllustrative, d.dishIllustrative);

    setTextCached(document.querySelector("#place-modal .modal-highlights-wrap h4"), d.placeModalHighlightsTitle);
    applyPairMap("#district-modal .district-stat-item small", d.districtStatLabels);
    setTextCached(document.querySelector("#district-modal .modal-highlights-wrap h4"), d.districtHighlightsTitle);
    setTextCached(document.querySelector("#district-modal .district-culture-box .mini-label"), d.districtCultureLabel);
    setTextCached(document.getElementById("district-modal-prev"), d.districtPrevBtn);
    setTextCached(document.getElementById("district-modal-next"), d.districtNextBtn);

    // Refresh all interactive components & open drawers/modals
    applySeasonPanel(activeSeasonKey, false);
    setCompareScene(activeCompareKey);
    selectMapPin(activeMapKey);
    goToEduSlide(eduSlideIndex, true);
    renderEduTab(activeEduTabKey, true);
    renderSectorTab(activeSectorKey);
    if (dishDrawer && dishDrawer.classList.contains("is-open") && activeDishKey) {
      openDish(activeDishKey);
    }
    if (districtModal && districtModal.classList.contains("is-open") && activeDistrictKey) {
      openDistrictModal(activeDistrictKey);
    }
    if (modalBackdrop && modalBackdrop.classList.contains("is-open")) {
      if (activePlaceModalKey) openPlaceModal(activePlaceModalKey);
      else if (activeFestivalModalKey) openFestivalModal(activeFestivalModalKey);
      else if (activeEduPhotoKey) openEduPhotoModal(activeEduPhotoKey);
    }
    if (searchDropdown && searchDropdown.classList.contains("is-open") && searchInput) {
      renderSearchResults(searchInput.value);
    }

    if (lastWeatherData) {
      applyWeatherPill(lastWeatherData.temp, lastWeatherData.code);
    } else {
      applyWeatherFallback();
    }

    // Recompute layout-sensitive widths (sliding filter pill + kinetic ribbon loop width)
    requestAnimationFrame(() => {
      const activeFilter = document.querySelector(".filter-btn.active");
      if (activeFilter) moveFilterPill(activeFilter);
      window.dispatchEvent(new Event("resize"));
    });

    try {
      localStorage.setItem("bolu_lang_v1", currentLang);
    } catch (_) {
      // Ignore storage restrictions
    }
  }

  if (langToggleBtn) {
    langToggleBtn.addEventListener("click", () => {
      applyLanguage(currentLang === "tr" ? "en" : "tr");
    });
  }

  try {
    if (localStorage.getItem("bolu_lang_v1") === "en") {
      applyLanguage("en");
    }
  } catch (_) {
    // Ignore storage restrictions
  }
})();
