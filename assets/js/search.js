// Recipe search, used by the nav-bar search on every page and by the
// standalone search page, plus the site-wide back-to-top button, the
// fixed-header height sync, and the category bar on listing pages.
// search.json is fetched lazily on first use so
// ordinary page loads stay fast. Results are built with
// textContent/createElement, never innerHTML, so recipe titles cannot
// inject markup.
(function () {
  "use strict";
  var script = document.currentScript;
  var jsonUrl = script.getAttribute("data-search-json");
  var recipes = null;
  var loading = null;

  function load() {
    if (recipes) return Promise.resolve(recipes);
    if (!loading) {
      loading = fetch(jsonUrl)
        .then(function (response) { return response.json(); })
        .then(function (data) { recipes = data; return data; })
        .catch(function () { recipes = []; return recipes; });
    }
    return loading;
  }

  function find(query, limit) {
    var terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length || !recipes) return null;
    return recipes.filter(function (recipe) {
      var haystack = (recipe.title + " " + recipe.tags).toLowerCase();
      return terms.every(function (term) {
        return haystack.indexOf(term) !== -1;
      });
    }).slice(0, limit);
  }

  function fillList(list, found) {
    list.textContent = "";
    if (found.length === 0) {
      var none = document.createElement("li");
      none.className = "no-results";
      none.textContent = "No recipes found.";
      list.appendChild(none);
      return;
    }
    found.forEach(function (recipe) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = recipe.url;
      a.textContent = recipe.title;
      li.appendChild(a);
      list.appendChild(li);
    });
  }

  function countText(found) {
    return found.length === 1
      ? "1 recipe found."
      : found.length + " recipes found.";
  }

  // ---- Nav-bar search: inline dropdown results ----
  var navInput = document.getElementById("nav-search-input");
  var panel = document.getElementById("nav-search-results");
  if (navInput && panel) {
    var navList = panel.querySelector(".nav-results-list");
    var navStatus = panel.querySelector(".nav-results-status");

    function closePanel() {
      panel.hidden = true;
      navInput.setAttribute("aria-expanded", "false");
    }

    var clearBtn = document.getElementById("nav-search-clear");
    var allLink = document.getElementById("nav-search-all");
    var allBase = allLink ? allLink.getAttribute("href") : null;

    function renderNav() {
      if (clearBtn) clearBtn.hidden = navInput.value.length === 0;
      var found = find(navInput.value, 12);
      if (found === null) { closePanel(); return; }
      fillList(navList, found);
      navStatus.textContent = countText(found);
      if (allLink && allBase) {
        allLink.href = allBase + "?q=" + encodeURIComponent(navInput.value.trim());
      }
      panel.hidden = false;
      navInput.setAttribute("aria-expanded", "true");
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        navInput.value = "";
        clearBtn.hidden = true;
        closePanel();
        navInput.focus();
      });
    }

    navInput.addEventListener("focus", function () {
      load().then(renderNav);
    });
    navInput.addEventListener("input", function () {
      load().then(renderNav);
    });
    navInput.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closePanel();
      } else if (event.key === "ArrowDown" && !panel.hidden) {
        var first = navList.querySelector("a");
        if (first) { event.preventDefault(); first.focus(); }
      }
    });
    panel.addEventListener("keydown", function (event) {
      var links = Array.prototype.slice.call(navList.querySelectorAll("a"));
      var index = links.indexOf(document.activeElement);
      if (event.key === "Escape") {
        closePanel();
        navInput.focus();
      } else if (event.key === "ArrowDown" && index > -1 && index < links.length - 1) {
        event.preventDefault();
        links[index + 1].focus();
      } else if (event.key === "ArrowUp" && index > -1) {
        event.preventDefault();
        if (index === 0) navInput.focus(); else links[index - 1].focus();
      }
    });
    document.addEventListener("pointerdown", function (event) {
      if (!panel.hidden && !event.target.closest(".nav-search")) closePanel();
    });
    // Enter in the input submits the form to the full search results
    // page (/search.html?q=...). Enter on an arrow-key-highlighted
    // result link opens that recipe (native link behavior).
  }

  // ---- Standalone search page ----
  var input = document.getElementById("search-input");
  var results = document.getElementById("results-container");
  var status = document.getElementById("search-status");
  if (input && results) {
    function renderPage() {
      var found = find(input.value, 50);
      if (found === null) {
        results.textContent = "";
        if (status) status.textContent = "";
        return;
      }
      fillList(results, found);
      if (status) status.textContent = countText(found);
    }
    var initial = new URLSearchParams(window.location.search).get("q");
    if (initial) input.value = initial;
    load().then(renderPage);
    input.addEventListener("input", function () {
      load().then(renderPage);
    });
    var form = input.closest("form");
    if (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
      });
    }
  }

  // ---- Back to top (every page; markup in the default layout) ----
  // The link points at #top so it works as a plain anchor; JS reveals
  // it only after scrolling down and smooth-scrolls on click.
  var toTop = document.getElementById("back-to-top");
  if (toTop) {
    var ticking = false;
    function updateToTop() {
      ticking = false;
      var show = window.scrollY > 80;
      if (show && toTop.hidden) {
        toTop.hidden = false;
        // Force reflow so the fade/slide-in transition runs.
        void toTop.offsetWidth;
        toTop.classList.add("visible");
      } else if (!show && !toTop.hidden) {
        toTop.classList.remove("visible");
        toTop.hidden = true;
      }
    }
    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateToTop);
      }
    }, { passive: true });
    updateToTop();
    toTop.addEventListener("click", function (event) {
      event.preventDefault();
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      toTop.blur();
    });
  }
})();

  // Keep --header-h equal to the fixed header's measured height.
  // The stylesheet's values are only a no-JS fallback: at some widths
  // (iPad-mini portrait, smaller iPhones) the header used to wrap a
  // row taller than the assumed constant, so content and category
  // headers hid underneath the nav and jump links landed under it
  // too. Measuring the real header (safe-area inset included) keeps
  // the body padding, category-bar offset, and jump landing exact at
  // every width, text size, and orientation. Changing the variable
  // cannot change the header's own height, so the observer cannot loop.
  (function () {
    var header = document.querySelector(".site-header");
    if (!header) return;
    var last = 0;
    function sync() {
      var height = header.getBoundingClientRect().height;
      if (height > 0 && Math.abs(height - last) > 0.5) {
        last = height;
        document.documentElement.style.setProperty(
          "--header-h", height + "px");
      }
    }
    sync();
    if ("ResizeObserver" in window) {
      new ResizeObserver(sync).observe(header);
    } else {
      window.addEventListener("resize", sync);
      window.addEventListener("orientationchange", sync);
    }
  })();

  // Category bar on listing pages. The category headings cannot use
  // position: sticky -- Safari 26 makes sticky elements disappear
  // past a scroll threshold (bugs.webkit.org/298709), which took the
  // menu with it when the menu was sticky too. Instead the menu is
  // fixed (CSS) and this shows a fixed bar under it naming the
  // category whose heading has scrolled under the menu, for as long
  // as that section is still passing underneath. It hides again at
  // the section's end (the next heading is arriving in flow) and
  // when scrolling back up to the real heading, so the two never
  // show at once. The bar is fixed, so it only toggles at section
  // boundaries -- no per-frame positioning to jitter while scrolling.
  (function () {
    var bar = document.querySelector(".category-bar");
    var header = document.querySelector(".site-header");
    if (!bar || !header) return;
    var label = bar.querySelector("span");
    var sections = Array.prototype.slice.call(
      document.querySelectorAll(".category")).map(function (section) {
        return { section: section, heading: section.querySelector("h2") };
      }).filter(function (entry) { return entry.heading; });
    if (!sections.length) return;
    var ticking = false;
    function update() {
      ticking = false;
      var headerH = header.getBoundingClientRect().height;
      var current = null;
      sections.forEach(function (entry) {
        var headingTop = entry.heading.getBoundingClientRect().top;
        var sectionBottom = entry.section.getBoundingClientRect().bottom;
        // Heading has reached the menu, and the section still extends
        // below where the bar sits (bar height ~= heading height).
        if (headingTop <= headerH + 1 &&
            sectionBottom > headerH + entry.heading.offsetHeight + 1) {
          current = entry;
        }
      });
      if (current) {
        var text = current.heading.textContent;
        if (label.textContent !== text) label.textContent = text;
        if (bar.hidden) bar.hidden = false;
      } else if (!bar.hidden) {
        bar.hidden = true;
      }
    }
    function queue() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    window.addEventListener("orientationchange", queue);
    update();
  })();

  // Same-page anchor links (category jump chips, skip link): scroll in
  // place instead of letting the browser perform a hash navigation, which
  // makes Safari show its loading progress bar as if a page were loading.
  document.addEventListener("click", function (event) {
    var link = event.target.closest ? event.target.closest('a[href^="#"]') : null;
    if (!link || link.id === "back-to-top") return;
    var hash = link.getAttribute("href");
    if (!hash || hash.length < 2) return;
    var target = document.getElementById(hash.slice(1));
    if (!target) return;
    event.preventDefault();
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    if (window.history && history.pushState) history.pushState(null, "", hash);
  });

  // Prefetch same-site pages before the click/tap so navigation feels
  // instant. GitHub Pages' time-to-first-byte varies a lot (measured
  // 0.13-0.5s, occasionally over 1s) even though the pages themselves
  // are tiny, and Safari shows its loading bar for the whole wait.
  // Warming the HTTP cache ahead of time hides that wait: the HTML is
  // served with Cache-Control: max-age=600, and the CSS/JS (same
  // cache-bust token on every page) are already cached from this page.
  // A plain fetch() is used instead of <link rel="prefetch"> because
  // Safari's prefetch support is unreliable; fetch is same-origin, so
  // the CSP connect-src 'self' allows it.
  (function () {
    var conn = navigator.connection;
    if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ""))) return;
    if (!window.fetch || !window.URL) return;

    var done = {};       // url -> true once queued/fetched
    var queue = [];
    var active = 0;
    var MAX_ACTIVE = 3;
    var MAX_TOTAL = 40;  // bound viewport prefetching on long listings
    var total = 0;

    function pump() {
      while (active < MAX_ACTIVE && queue.length) {
        var url = queue.shift();
        active++;
        fetch(url, { credentials: "same-origin" })
          .then(function (r) { return r.text(); })
          .catch(function () {})
          .then(function () { active--; pump(); });
      }
    }

    function prefetch(url, priority) {
      if (!url || done[url] || total >= MAX_TOTAL) return;
      done[url] = true;
      total++;
      if (priority) queue.unshift(url); else queue.push(url);
      pump();
    }

    function pageUrl(link) {
      if (!link || !link.href) return null;
      var url;
      try { url = new URL(link.href, window.location.href); } catch (e) { return null; }
      if (url.origin !== window.location.origin) return null;
      if (url.pathname === window.location.pathname) return null;
      if (!/(\.html|\/)$/.test(url.pathname)) return null;
      url.hash = "";
      url.search = "";
      return url.href;
    }

    function onIntent(event) {
      var link = event.target.closest ? event.target.closest("a[href]") : null;
      var url = pageUrl(link);
      if (url) prefetch(url, true);
    }
    // Hover (desktop), keyboard focus, and touch-down (mobile) all
    // signal "about to navigate"; touchstart still beats the tap.
    document.addEventListener("pointerover", onIntent, { passive: true });
    document.addEventListener("focusin", onIntent);
    document.addEventListener("touchstart", onIntent, { passive: true });

    // On listing pages, also prefetch recipe cards as they scroll into
    // view (after the page has loaded and gone idle), so a tap on a
    // visible card is served from cache. Each recipe page is only a
    // few KB compressed; the cap and concurrency limit keep it polite.
    function watchCards() {
      if (!("IntersectionObserver" in window)) return;
      var links = document.querySelectorAll('main a[href*="/recipes/"]');
      if (!links.length) return;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            io.unobserve(entry.target);
            var url = pageUrl(entry.target);
            if (url) prefetch(url, false);
          }
        });
      }, { rootMargin: "200px" });
      Array.prototype.forEach.call(links, function (link) { io.observe(link); });
    }
    function whenIdle() {
      if (window.requestIdleCallback) window.requestIdleCallback(watchCards, { timeout: 2000 });
      else setTimeout(watchCards, 200);
    }
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle);
  })();

  // Tap feedback for cards and other tappables. CSS :active can't tell a
  // tap from the start of a scroll on iOS (it lights up whatever is under
  // the thumb mid-scroll), so hover/active styles are mouse-only and this
  // adds .is-pressed only for a deliberate press: it appears after a short
  // delay, vanishes if the finger moves (scrolling) or the page scrolls,
  // and lingers briefly after release so the tap visibly registers.
  (function () {
    var SELECTOR = ".recipe-grid a, .jump-bar a, .nav-links a, .brand, " +
      ".quick-links a, .nav-results a, .nav-results-all, " +
      "#results-container a, .back-to-top";
    var pressed = null;
    var startX = 0;
    var startY = 0;
    var showTimer = null;
    var hideTimer = null;

    function clearTimers() {
      if (showTimer) { clearTimeout(showTimer); showTimer = null; }
      if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    }
    function release() {
      clearTimers();
      if (pressed) pressed.classList.remove("is-pressed");
      pressed = null;
    }
    function show() {
      showTimer = null;
      if (pressed) pressed.classList.add("is-pressed");
    }

    document.addEventListener("pointerdown", function (event) {
      if (event.button !== undefined && event.button !== 0) return;
      var link = event.target.closest ? event.target.closest(SELECTOR) : null;
      if (!link) return;
      release();
      pressed = link;
      startX = event.clientX;
      startY = event.clientY;
      // Brief delay: a scroll's first pointermove cancels before this
      // fires, so scrolling never highlights anything.
      showTimer = setTimeout(show, 60);
    }, { passive: true });

    document.addEventListener("pointermove", function (event) {
      if (!pressed) return;
      if (Math.abs(event.clientX - startX) > 10 ||
          Math.abs(event.clientY - startY) > 10) {
        release();
      }
    }, { passive: true });

    document.addEventListener("pointerup", function () {
      if (!pressed) return;
      // A quick tap may release before the show delay; flash the pressed
      // state anyway and keep it a beat so the tap registers visually
      // before navigation. Navigation itself is not delayed.
      if (showTimer) { clearTimeout(showTimer); showTimer = null; show(); }
      var link = pressed;
      pressed = null;
      hideTimer = setTimeout(function () {
        link.classList.remove("is-pressed");
        hideTimer = null;
      }, 160);
    }, { passive: true });

    document.addEventListener("pointercancel", release, { passive: true });
    window.addEventListener("scroll", function () {
      if (pressed) release();
    }, { passive: true });

    // Keyboard: Enter on a focused card/link flashes the same feedback.
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Enter" || event.repeat) return;
      var link = event.target.closest ? event.target.closest(SELECTOR) : null;
      if (!link) return;
      link.classList.add("is-pressed");
      setTimeout(function () { link.classList.remove("is-pressed"); }, 180);
    });
  })();
