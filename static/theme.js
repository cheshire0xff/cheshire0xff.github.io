(function () {
  var root = document.documentElement;
  var button = document.getElementById("theme-toggle");
  if (!button) { return; }

  // Dark unless the reader picked light; the choice is set early in <head>.
  function isDark() { return root.dataset.theme !== "light"; }
  function sync() { button.setAttribute("aria-pressed", isDark() ? "true" : "false"); }

  button.addEventListener("click", function () {
    var next = isDark() ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) { /* storage blocked */ }
    sync();
  });
  sync();
})();
