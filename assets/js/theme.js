/* 主题与主题色切换。
   <head> 里的内联脚本已经赶在首屏绘制前设好了 data-theme 和强调色，
   这里只负责按钮、系统主题变化，以及侧栏的圆形色块。 */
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

/* 主题色：点侧栏的圆形色块切换强调色，并记住选择。
   颜色是模板校验过的十六进制值，直接写在 <html> 的内联样式上，
   其余派生颜色（--accent、--accent-soft 等）都由它计算得来。 */
(() => {
  const root = document.documentElement;
  const KEY = "accent";
  const swatches = Array.from(document.querySelectorAll(".swatch[data-light]"));
  if (!swatches.length) return;

  const norm = (v) => (v || "").trim().toLowerCase();

  const paint = () => {
    // 内联样式为空说明站点没有配置强调色、读者也没选过，此时沿用服务端标好的第一项
    const current = norm(root.style.getPropertyValue("--accent-light"));
    swatches.forEach((s, i) => {
      s.setAttribute("aria-pressed", String(current ? norm(s.dataset.light) === current : i === 0));
    });
  };

  swatches.forEach((s) => {
    s.addEventListener("click", () => {
      const light = s.dataset.light;
      const dark = s.dataset.dark || light;
      root.classList.add("theming");
      clearTimeout(paint.timer);
      paint.timer = setTimeout(() => root.classList.remove("theming"), 300);

      root.style.setProperty("--accent-light", light);
      root.style.setProperty("--accent-dark", dark);
      try {
        localStorage.setItem(KEY, JSON.stringify({ light, dark }));
      } catch (e) {
        /* 隐私模式下写入失败，忽略 */
      }
      paint();
    });
  });

  paint();
})();
