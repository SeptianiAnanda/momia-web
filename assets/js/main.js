/* ======================================================
   Momia Dessert — main.js
   Vanilla JS. No dependencies.
   ====================================================== */
(function () {
  "use strict";

  var d = document;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Footer year ---------- */
  var yearEl = d.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Mobile nav ---------- */
  var hamburger = d.getElementById("hamburger");
  var nav = d.getElementById("primary-nav");

  function closeNav() {
    d.body.classList.remove("nav-open");
    if (hamburger) hamburger.setAttribute("aria-expanded", "false");
  }

  if (hamburger && nav) {
    hamburger.addEventListener("click", function () {
      var open = d.body.classList.toggle("nav-open");
      hamburger.setAttribute("aria-expanded", open ? "true" : "false");
    });

    // close when clicking a real link
    nav.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (a) closeNav();
    });

    // click on overlay closes
    d.addEventListener("click", function (e) {
      if (d.body.classList.contains("nav-open") &&
          !nav.contains(e.target) && !hamburger.contains(e.target)) {
        closeNav();
      }
    });

    d.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeNav();
    });
  }

  /* ---------- Dropdown (Produk Kami) — mobile tap toggle ---------- */
  var toggle = d.querySelector(".nav__toggle");
  var dropdownParent = toggle ? toggle.closest(".has-dropdown") : null;
  if (toggle && dropdownParent) {
    toggle.addEventListener("click", function (e) {
      // Only intercept on mobile where dropdown is tap-driven
      if (window.innerWidth <= 768) {
        e.preventDefault();
        var open = dropdownParent.classList.toggle("open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      }
    });
  }

  /* ---------- Metric count-up ---------- */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count")) || 0;
    var suffix = el.getAttribute("data-suffix") || "";
    if (reduceMotion) { el.textContent = target + suffix; return; }
    var start = 0, dur = 1400, t0 = null;
    function tick(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      var val = Math.round(target * eased);
      el.textContent = val + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  var metricNums = d.querySelectorAll(".metric__num");
  if ("IntersectionObserver" in window && metricNums.length) {
    var mObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { animateCount(en.target); mObs.unobserve(en.target); }
      });
    }, { threshold: 0.5 });
    metricNums.forEach(function (n) { mObs.observe(n); });
  } else {
    metricNums.forEach(function (n) {
      n.textContent = (n.getAttribute("data-count") || "") + (n.getAttribute("data-suffix") || "");
    });
  }

  /* ---------- FAQ accordion (single open) ---------- */
  var faqItems = d.querySelectorAll(".faq__item");
  faqItems.forEach(function (item) {
    item.addEventListener("toggle", function () {
      if (item.open) {
        faqItems.forEach(function (other) {
          if (other !== item) other.removeAttribute("open");
        });
      }
    });
  });

  /* ---------- Testimonial carousel ---------- */
  function initCarousel(opts) {
    var track = d.getElementById(opts.track);
    var viewport = d.getElementById(opts.viewport);
    if (!track || !viewport) return;

    var cards = Array.prototype.slice.call(track.children);
    var dotsWrap = opts.dots ? d.getElementById(opts.dots) : null;
    var prevBtn = opts.prev ? d.getElementById(opts.prev) : null;
    var nextBtn = opts.next ? d.getElementById(opts.next) : null;

    var index = 0, perView = 1, step = 0, maxIndex = 0, timer = null;

    function measure() {
      var first = cards[0];
      var cardW = first.getBoundingClientRect().width;
      var mr = parseFloat(getComputedStyle(first).marginRight) || 0;
      step = cardW + mr;
      perView = Math.max(1, Math.round(viewport.clientWidth / step));
      maxIndex = Math.max(0, cards.length - perView);
      if (index > maxIndex) index = maxIndex;
      buildDots();
      update();
    }

    function buildDots() {
      if (!dotsWrap) return;
      dotsWrap.innerHTML = "";
      for (var i = 0; i <= maxIndex; i++) {
        var b = d.createElement("button");
        b.setAttribute("aria-label", "Ke slide " + (i + 1));
        (function (i) { b.addEventListener("click", function () { go(i); restart(); }); })(i);
        dotsWrap.appendChild(b);
      }
    }

    function update() {
      track.style.transform = "translateX(" + (-index * step) + "px)";
      if (dotsWrap) {
        Array.prototype.forEach.call(dotsWrap.children, function (dot, i) {
          dot.classList.toggle("active", i === index);
        });
      }
    }

    function go(i) {
      index = i < 0 ? maxIndex : (i > maxIndex ? 0 : i);
      update();
    }
    function next() { go(index + 1); }
    function prev() { go(index - 1); }

    function start() {
      if (reduceMotion || !opts.autoplay) return;
      timer = setInterval(next, opts.interval || 4500);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function restart() { stop(); start(); }

    if (nextBtn) nextBtn.addEventListener("click", function () { next(); restart(); });
    if (prevBtn) prevBtn.addEventListener("click", function () { prev(); restart(); });

    viewport.addEventListener("mouseenter", stop);
    viewport.addEventListener("mouseleave", start);

    // touch swipe
    var x0 = null;
    viewport.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; stop(); }, { passive: true });
    viewport.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) { dx < 0 ? next() : prev(); }
      x0 = null; start();
    });

    var rt;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(measure, 150); });

    measure();
    start();
  }

  initCarousel({
    viewport: "testiCarousel",
    track: "testiTrack",
    dots: "testiDots",
    prev: "testiPrev",
    next: "testiNext",
    autoplay: true,
    interval: 4500
  });

  /* ---------- Product carousel (Kue Hantaran) — arrows only, no dots ---------- */
  initCarousel({
    viewport: "hantaranCarousel",
    track: "hantaranTrack",
    prev: "hantaranPrev",
    next: "hantaranNext",
    autoplay: true,
    interval: 3500
  });

  /* ---------- Product carousel (Birthday Cake) — arrows only, no dots ---------- */
  initCarousel({
    viewport: "cakeCarousel",
    track: "cakeTrack",
    prev: "cakePrev",
    next: "cakeNext",
    autoplay: true,
    interval: 3500
  });

  /* ---------- Product carousel (Italian Wedding Cake) — arrows only, no dots ---------- */
  initCarousel({
    viewport: "wcCarousel",
    track: "wcTrack",
    prev: "wcPrev",
    next: "wcNext",
    autoplay: true,
    interval: 3500
  });

  /* ---------- Product carousel (Dessert Table) — arrows only, no dots ---------- */
  initCarousel({
    viewport: "dtCarousel",
    track: "dtTrack",
    prev: "dtPrev",
    next: "dtNext",
    autoplay: true,
    interval: 3500
  });

  /* ---------- Gallery carousel (Baking Class Offline) — arrows only, no dots ---------- */
  initCarousel({
    viewport: "bcOfflineCarousel",
    track: "bcOfflineTrack",
    prev: "bcOfflinePrev",
    next: "bcOfflineNext",
    autoplay: true,
    interval: 3500
  });

  /* ---------- Menu tabs (Kue Hantaran) ---------- */
  var menuTabs = d.getElementById("menuTabs");
  if (menuTabs) {
    var mTabs = Array.prototype.slice.call(menuTabs.querySelectorAll(".menu-tabs__tab"));
    var mPanels = Array.prototype.slice.call(menuTabs.querySelectorAll(".menu-tabs__panel"));
    mTabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var id = tab.getAttribute("aria-controls");
        mTabs.forEach(function (t) {
          var active = t === tab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", active ? "true" : "false");
        });
        mPanels.forEach(function (p) {
          var active = p.id === id;
          p.classList.toggle("is-active", active);
          if (active) { p.removeAttribute("hidden"); } else { p.setAttribute("hidden", ""); }
        });
      });
    });
  }

  /* ---------- Portfolio mobile carousel dots ---------- */
  var pGrid = d.getElementById("portfolioGrid");
  var pDots = d.getElementById("portfolioDots");
  if (pGrid && pDots) {
    function isMobile() { return window.innerWidth <= 768; }
    var items = Array.prototype.slice.call(pGrid.children);

    function buildPortfolioDots() {
      pDots.innerHTML = "";
      if (!isMobile()) { pDots.style.display = "none"; return; }
      pDots.style.display = "flex";
      items.forEach(function (item, i) {
        var b = d.createElement("button");
        b.setAttribute("aria-label", "Karya " + (i + 1));
        b.addEventListener("click", function () {
          item.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        });
        pDots.appendChild(b);
      });
      updatePortfolioDots();
    }

    function updatePortfolioDots() {
      if (!isMobile()) return;
      var center = pGrid.scrollLeft + pGrid.clientWidth / 2;
      var best = 0, bestDist = Infinity;
      items.forEach(function (item, i) {
        var mid = item.offsetLeft + item.offsetWidth / 2;
        var dist = Math.abs(mid - center);
        if (dist < bestDist) { bestDist = dist; best = i; }
      });
      Array.prototype.forEach.call(pDots.children, function (dot, i) {
        dot.classList.toggle("active", i === best);
      });
    }

    var sTimer;
    pGrid.addEventListener("scroll", function () {
      clearTimeout(sTimer); sTimer = setTimeout(updatePortfolioDots, 60);
    }, { passive: true });

    var rTimer;
    window.addEventListener("resize", function () {
      clearTimeout(rTimer); rTimer = setTimeout(buildPortfolioDots, 150);
    });

    buildPortfolioDots();
  }

})();
