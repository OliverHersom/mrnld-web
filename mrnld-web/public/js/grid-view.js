/* Grid switches (top left). Focus: the card in the middle of the screen grows (on/off).
   View: "Minimal" = the grid as before (label below each card),
   "Detail" = project name inside the card, client · year and core tags on hover.
   The view lives on <html data-grid-view>, set before first paint in index.astro and
   remembered in localStorage; all visual changes are CSS (css/grid-view.css). */

(function () {
  const KEY = "ma-grid-view";
  const root = document.documentElement;

  function initGridView() {
    const sw = document.querySelector("[data-gview]");
    if (!sw) return;
    const opts = [...sw.querySelectorAll("[data-gview-opt]")];

    function apply(view) {
      root.setAttribute("data-grid-view", view);
      opts.forEach((o) => o.setAttribute("aria-pressed", String(o.dataset.gviewOpt === view)));
    }
    apply(root.getAttribute("data-grid-view") === "detail" ? "detail" : "minimal");

    opts.forEach((o) => o.addEventListener("click", () => {
      const view = o.dataset.gviewOpt;
      apply(view);
      try { localStorage.setItem(KEY, view); } catch (e) {}
    }));

    // focus switch: <html data-grid-focus="on|off">, read every frame by js/grid.js
    const focusBtn = document.querySelector("[data-gfocus]");
    if (focusBtn) {
      const setFocus = (on) => {
        root.setAttribute("data-grid-focus", on ? "on" : "off");
        focusBtn.setAttribute("aria-pressed", String(on));
      };
      setFocus(root.getAttribute("data-grid-focus") !== "off");
      focusBtn.addEventListener("click", () => {
        const on = root.getAttribute("data-grid-focus") === "off";
        setFocus(on);
        try { localStorage.setItem("ma-grid-focus", on ? "on" : "off"); } catch (e) {}
      });
    }

    // appears (with the name at the top centre) together with the menu pill:
    // after the intro, or right away when there is none
    const bar = document.querySelector("[data-gbar]") || sw;
    const name = document.querySelector("[data-site-name]");
    const show = () => { bar.classList.add("is--visible"); name && name.classList.add("is--visible"); };
    const intro = document.querySelector("[data-ma-loader]") && !root.classList.contains("no-intro");
    if (intro) window.addEventListener("intro:done", show, { once: true });
    else show();
  }

  document.addEventListener("DOMContentLoaded", initGridView);
})();
