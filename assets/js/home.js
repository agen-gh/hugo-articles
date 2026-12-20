/* 首页：按标签筛选 + 按关键词过滤。
   所有文章都在页面里，纯前端过滤，不需要任何搜索库。
   没有脚本时，标签 pill 是指向 /tags/<name>/ 的普通链接，列表完整显示。 */
(() => {
  const list = document.querySelector("[data-filter-list]");
  if (!list) return;

  const rows = Array.from(list.querySelectorAll("[data-post]"));
  const pills = Array.from(document.querySelectorAll("[data-pill]"));
  const input = document.querySelector("[data-search-input]");
  const title = document.querySelector("[data-list-title]");
  const count = document.querySelector("[data-list-count]");
  const empty = list.querySelector(".empty");
  const allTitle = title.textContent;

  const state = { tag: "all", q: "" };

  const esc = (s) =>
    s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // 把标题里命中的关键词包成 <mark>
  const hl = (text, q) => {
    if (!q) return esc(text);
    const i = text.toLowerCase().indexOf(q);
    if (i < 0) return esc(text);
    return esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + q.length)) + "</mark>" + esc(text.slice(i + q.length));
  };

  const tagFromHash = () => {
    const m = location.hash.match(/^#tag=(.+)$/);
    return m ? decodeURIComponent(m[1]) : "all";
  };

  function apply() {
    const q = state.q.trim().toLowerCase();
    let n = 0;

    rows.forEach((row) => {
      const hitTag = state.tag === "all" || row.dataset.tags.split(" ").indexOf(state.tag) >= 0;
      const hitQuery = !q || row.dataset.search.indexOf(q) >= 0;
      row.hidden = !(hitTag && hitQuery);
      if (!row.hidden) n++;

      const link = row.querySelector(".row-title");
      link.innerHTML = hl(row.dataset.title, q);
    });

    pills.forEach((pill) => {
      const on = pill.getAttribute("data-pill") === state.tag;
      pill.classList.toggle("is-active", on);
      if (on) pill.setAttribute("aria-current", "true");
      else pill.removeAttribute("aria-current");
    });

    list.classList.toggle("is-filtered", state.tag !== "all");
    title.textContent = state.tag === "all" ? allTitle : "#" + state.tag;
    if (count) count.textContent = q ? n + " 条结果" : n + " 篇";
    if (empty) empty.hidden = n > 0;
  }

  const selectTag = (tag) => {
    if (tag !== "all" && !pills.some((p) => p.getAttribute("data-pill") === tag)) tag = "all";
    state.tag = tag;
    // 选中状态写进 URL，可以直接分享和前进后退
    history.pushState(null, "", tag === "all" ? location.pathname + location.search : "#tag=" + encodeURIComponent(tag));
    apply();
  };

  pills.forEach((pill) => {
    pill.addEventListener("click", (e) => {
      e.preventDefault();
      selectTag(pill.getAttribute("data-pill"));
    });
  });

  window.addEventListener("popstate", () => {
    state.tag = tagFromHash();
    apply();
  });

  if (input) {
    input.addEventListener("input", () => {
      state.q = input.value;
      apply();
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && input.value) {
        input.value = "";
        state.q = "";
        apply();
      }
    });

    // / 或 Ctrl/Cmd + K 聚焦搜索框
    const focusSearch = () => {
      input.focus();
      input.select();
    };
    document.addEventListener("keydown", (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      if ((e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        focusSearch();
      }
    });

    // 快捷键提示：按当前系统显示 ⌘ K 或 Ctrl K
    const kbd = document.createElement("kbd");
    kbd.className = "kbd";
    kbd.textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K";
    input.parentNode.appendChild(kbd);
  }

  state.tag = tagFromHash();
  apply();
})();
