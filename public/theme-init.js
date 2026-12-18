// Apply the saved theme before paint to avoid a flash of the wrong mode.
// The site default is light; the visitor's explicit choice wins.
(function () {
  try {
    var stored = localStorage.getItem("ln:theme");
    var theme =
      stored === "dark" || stored === "light" ? stored : "light";
    var root = document.documentElement;
    root.setAttribute("data-theme", theme);
    root.style.colorScheme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta)
      meta.setAttribute(
        "content",
        theme === "dark" ? "#121542" : "#525FE1"
      );
  } catch (e) {}
})();
