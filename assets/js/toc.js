/* 文章目录：滚动时高亮当前章节，并展开它所在的分支。 */
(() => {
  const links = Array.from(document.querySelectorAll(".toc a[href^='#']"));
  if (!links.length) return;

  const byId = new Map();
  links.forEach((a) => {
    const id = decodeURIComponent(a.hash.slice(1));
    if (!byId.has(id)) byId.set(id, []);
    byId.get(id).push(a);
  });

  const headings = Array.from(document.querySelectorAll(".prose :is(h1, h2, h3, h4, h5, h6)[id]")).filter((h) =>
    byId.has(h.id),
  );
  let current = null;
  let ticking = false;

  // 点击目录后记下点中的标题：高亮以它为准，并且滚动停稳后要把它校正回原位。
  // 用户自己一滚动（滚轮、触摸、按键、拖动）就不再干预。
  let clicked = null;
  let lastScrollAt = 0;
  let settleTimer = 0;

  function activate(id) {
    if (id === current) return;
    current = id;

    links.forEach((a) => a.classList.remove("is-active"));
    Array.from(document.querySelectorAll(".toc li.is-open")).forEach((li) => li.classList.remove("is-open"));

    (byId.get(id) || []).forEach((a) => {
      a.classList.add("is-active");
      // 展开从当前项到顶层的整条路径
      for (let li = a.parentElement; li; li = li.parentElement) {
        if (li.tagName === "LI") li.classList.add("is-open");
        else if (li.tagName !== "UL" && li.tagName !== "OL") break;
      }
    });
  }

  function update() {
    // 判定线在顶栏下方 56px 处。点击目录后标题停在顶栏下方 24px（见 html 的 scroll-padding-top），
    // 所以被点的那一项一定已经越过判定线，而紧随其后的子标题通常还没有，高亮的仍是点中的那一项。
    const offset = (parseInt(getComputedStyle(document.documentElement).getPropertyValue("--header-h"), 10) || 0) + 56;
    let active = headings.length ? headings[0] : null;
    for (const h of headings) {
      if (h.getBoundingClientRect().top - offset <= 0) active = h;
      else break;
    }
    // 滚到底部时，高亮最后一个章节
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && headings.length) {
      active = headings[headings.length - 1];
    }
    // 因为点击目录才停在当前位置时（包括页面太短、标题到不了判定线的情况），以点中的那一章为准
    if (clicked) active = clicked;
    if (active) activate(active.id);
  }

  // 点击后滚动途中可能有图片等异步加载出来，把版面撑高，目标标题就被顶走了。
  // 这里不经过平滑滚动，直接把它挪回顶栏下方。
  function correctLanding() {
    if (!clicked) return;
    const diff = clicked.getBoundingClientRect().top - (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
    if (Math.abs(diff) <= 2) return;
    const root = document.documentElement;
    const behavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollBy(0, diff);
    root.style.scrollBehavior = behavior;
  }

  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest(".toc a[href^='#']");
    const target = a && document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (!target) return;
    // 窄屏的折叠目录点完就收起。必须在默认的锚点跳转之前做，跳转才会按收起后的版面计算落点
    const panel = a.closest("details");
    if (panel) panel.open = false;
    clicked = target;
    update();
  });

  const handOver = () => {
    clicked = null;
    clearTimeout(settleTimer);
  };
  window.addEventListener("wheel", handOver, { passive: true });
  window.addEventListener("touchstart", handOver, { passive: true });
  window.addEventListener("mousedown", handOver);
  window.addEventListener("keydown", (e) => {
    if (/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| )$/.test(e.key)) handOver();
  });

  window.addEventListener(
    "scroll",
    () => {
      lastScrollAt = performance.now();
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        update();
      });
      // 滚动停稳 200ms 后再校正落点，避免和平滑滚动动画抢位置
      clearTimeout(settleTimer);
      settleTimer = setTimeout(correctLanding, 200);
    },
    { passive: true },
  );
  window.addEventListener("resize", update);

  // 滚动结束之后才加载出来的图片，同样会把目标顶走
  if ("ResizeObserver" in window && headings.length) {
    const content = headings[0].closest(".prose") || headings[0].parentElement;
    new ResizeObserver(() => {
      if (performance.now() - lastScrollAt > 200) correctLanding();
    }).observe(content);
  }

  update();
})();
