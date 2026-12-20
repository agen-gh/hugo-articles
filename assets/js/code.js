/* 代码块：给每个代码块加一个复制按钮。 */
(() => {
  const svg = (body) =>
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    body +
    "</svg>";
  const ICON_COPY = svg('<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>');
  const ICON_CHECK = svg('<polyline points="20 6 9 17 4 12"/>');

  const copyText = (text) => {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    // 非安全上下文（比如 http 的自定义域名）下的兜底
    return new Promise((resolve, reject) => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      ok ? resolve() : reject(new Error("copy failed"));
    });
  };

  const paint = (btn, icon, text, done) => {
    btn.classList.toggle("is-done", done);
    btn.innerHTML = icon + "<span>" + text + "</span>";
  };

  document.querySelectorAll(".code-block").forEach((block) => {
    const code = block.querySelector("pre code") || block.querySelector("pre");
    if (!code) return;

    // 没有标注语言时代码块没有标题栏，这里补一个只放按钮的
    let head = block.querySelector(".code-head");
    if (!head) {
      head = document.createElement("div");
      head.className = "code-head";
      head.innerHTML = '<span class="code-lang"></span>';
      block.insertBefore(head, block.firstChild);
    }

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "code-copy";
    btn.setAttribute("aria-label", "复制代码");
    paint(btn, ICON_COPY, "复制", false);

    btn.addEventListener("click", async () => {
      let ok = true;
      try {
        await copyText(code.textContent);
      } catch (e) {
        ok = false;
      }
      paint(btn, ok ? ICON_CHECK : ICON_COPY, ok ? "已复制" : "复制失败", ok);
      clearTimeout(btn.timer);
      btn.timer = setTimeout(() => paint(btn, ICON_COPY, "复制", false), 1600);
    });

    head.appendChild(btn);
  });
})();
