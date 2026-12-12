/* Grid view switch (top left): "Minimal" = the grid as before (label below each card),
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

    // appears (with the name at the top centre) together with the menu pill:
    // after the intro, or right away when there is none
    const name = document.querySelector("[data-site-name]");
    const show = () => { sw.classList.add("is--visible"); name && name.classList.add("is--visible"); };
    const intro = document.querySelector("[data-ma-loader]") && !root.classList.contains("no-intro");
    if (intro) window.addEventListener("intro:done", show, { once: true });
    else show();
  }

  document.addEventListener("DOMContentLoaded", initGridView);
})();
