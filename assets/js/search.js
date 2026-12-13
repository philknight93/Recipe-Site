// Recipe search: fetches search.json and filters client-side.
// Results are built with textContent/createElement, never innerHTML,
// so recipe titles cannot inject markup.
(function () {
  "use strict";
  var script = document.currentScript;
  var input = document.getElementById("search-input");
  var results = document.getElementById("results-container");
  var status = document.getElementById("search-status");
  if (!input || !results) return;

  var recipes = [];
  fetch(script.getAttribute("data-search-json"))
    .then(function (response) { return response.json(); })
    .then(function (data) { recipes = data; render(input.value); })
    .catch(function () { recipes = []; });

  function matches(recipe, terms) {
    var haystack = (recipe.title + " " + recipe.tags).toLowerCase();
    return terms.every(function (term) { return haystack.indexOf(term) !== -1; });
  }

  function render(query) {
    results.textContent = "";
    var terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) {
      if (status) status.textContent = "";
      return;
    }
    var found = recipes.filter(function (r) { return matches(r, terms); }).slice(0, 50);
    if (status) {
      status.textContent = found.length === 1
        ? "1 recipe found."
        : found.length + " recipes found.";
    }
    if (found.length === 0) {
      var none = document.createElement("li");
      none.className = "no-results";
      none.textContent = "No recipes found.";
      results.appendChild(none);
      return;
    }
    found.forEach(function (recipe) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = recipe.url;
      a.textContent = recipe.title;
      li.appendChild(a);
      results.appendChild(li);
    });
  }

  input.addEventListener("input", function () { render(input.value); });
  var form = input.closest("form");
  if (form) {
    form.addEventListener("submit", function (event) { event.preventDefault(); });
  }
})();
