(function () {
  var htmlEl = document.documentElement;
  var savedTone = localStorage.getItem("bonuschip:color-theme");
  if (savedTone === "light" || savedTone === "dark") {
    htmlEl.setAttribute("data-tone", savedTone);
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/bonus/sw.js").catch(function () {});
  }
})();
