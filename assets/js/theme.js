/* 主题切换。
   <head> 里的内联脚本已经赶在首屏绘制前设好了 data-theme，这里只负责按钮和系统主题变化。 */
(() => {
  const root = document.documentElement;
  const KEY = "theme";
  const btn = document.querySelector("[data-theme-toggle]");
  const media = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");

  const stored = () => {
    try {
      return localStorage.getItem(KEY);
    } catch (e) {
      return null;
    }
  };

  const paint = () => {
    const dark = root.getAttribute("data-theme") === "dark";
    const label = dark ? "切换为浅色" : "切换为深色";
    btn.setAttribute("aria-label", label);
    btn.setAttribute("title", label);
  };

  const set = (theme, save) => {
    // 切换的瞬间挂上过渡类，让明暗变化有一个很短的渐变
    root.classList.add("theming");
    clearTimeout(set.timer);
    set.timer = setTimeout(() => root.classList.remove("theming"), 300);

    root.setAttribute("data-theme", theme);
    if (save) {
      try {
        localStorage.setItem(KEY, theme);
      } catch (e) {
        /* 隐私模式下写入失败，忽略 */
      }
    }
    if (btn) paint();
    document.dispatchEvent(new CustomEvent("themechange", { detail: theme }));
  };

  if (btn) {
    paint();
    btn.addEventListener("click", () => {
      set(root.getAttribute("data-theme") === "dark" ? "light" : "dark", true);
    });
  }

  // 跟随系统：auto 模式始终跟随；toggle 模式只在用户没有手动选过时跟随。
  // dark / light 是强制模式，不跟随。
  if (media && media.addEventListener) {
    const follow = root.dataset.themeMode === "auto";
    if (follow || root.dataset.themeMode === "toggle") {
      media.addEventListener("change", (e) => {
        if (follow || !stored()) set(e.matches ? "dark" : "light", false);
      });
    }
  }
})();
