const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!reduceMotion) {
  root.classList.add("page-transition-ready");
  document.addEventListener("click", function (event) {
    const link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.target && link.target !== "_self" || link.hasAttribute("download")) return;

    const destination = new URL(link.href, window.location.href);
    if (destination.origin !== window.location.origin || destination.pathname === window.location.pathname) return;

    const homePath = new URL("./index.html", window.location.href).pathname;
    if (destination.pathname === homePath) {
      try { sessionStorage.removeItem("gelsene-intro-seen"); } catch {}
    }

    event.preventDefault();
    root.classList.add("page-leaving");
    window.setTimeout(function () { window.location.assign(destination.href); }, 220);
  });
}
