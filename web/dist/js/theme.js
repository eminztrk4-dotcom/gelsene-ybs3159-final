const root = document.documentElement;
const themeToggle = document.querySelector(".theme-toggle");
const themeColor = document.querySelector('meta[name="theme-color"]');
let transitionTimer;

function setTheme(theme, persist = false) {
  const isDark = theme === "dark";
  if (persist) {
    root.classList.add("theme-switching");
    window.clearTimeout(transitionTimer);
  }
  root.dataset.theme = isDark ? "dark" : "light";
  if (themeToggle) {
    themeToggle.setAttribute("aria-pressed", String(isDark));
    themeToggle.setAttribute("aria-label", isDark ? "Açık temaya geç" : "Koyu temaya geç");
    themeToggle.title = isDark ? "Açık temaya geç" : "Koyu temaya geç";
  }
  if (themeColor) themeColor.content = isDark ? "#151417" : "#fffaf6";
  if (persist) {
    try {
      localStorage.setItem("gelsene-theme", isDark ? "dark" : "light");
    } catch {}
    transitionTimer = window.setTimeout(function () {
      root.classList.remove("theme-switching");
    }, 360);
  }
}

setTheme(root.dataset.theme === "dark" ? "dark" : "light");
themeToggle?.addEventListener("click", function () {
  setTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
});
