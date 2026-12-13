// Recipe search, used by the nav-bar search on every page and by the
// standalone search page, plus the site-wide back-to-top button. search.json is fetched lazily on first use so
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
