/* Mermaid：只有页面里确实有图表时才加载渲染库（约 2.7 MB），并且等页面空闲后再加载。
   文章里的图表按卡片宽度完整显示；点击后在弹窗里单独渲染一份，可以缩放和拖动。 */
(() => {
  const src = document.body.getAttribute("data-mermaid");
  // 每个图表的源码在 <pre class="mermaid"> 里，外面套着 .diagram 卡片
  const items = Array.from(document.querySelectorAll("pre.mermaid"))
    .map((node) => ({ node, box: node.closest(".diagram"), svg: null, wired: false }))
    .filter((item) => item.box);
  if (!src || !items.length) return;

  const sources = items.map((item) => item.node.textContent);
  let loading = null;

  const load = () => {
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(new Error("mermaid failed to load"));
      document.head.appendChild(script);
    });
    return loading;
  };

  /* ---------- 查看器：全站共用的一个弹窗 ---------- */
  const MIN = 0.2;
  const MAX = 4;
  const STEP = 1.25;
  // 初始比例：缩到这个比例以上还能整个放进窗口，就完整显示；再小就看不清了，改为原始大小 + 滚动
  const LEGIBLE = 0.7;
  const CLOSE_ICON =
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  let viewer = null;

  const naturalWidth = (svg) => svg.viewBox.baseVal.width || svg.getBoundingClientRect().width;
  const naturalHeight = (svg) => svg.viewBox.baseVal.height || svg.getBoundingClientRect().height;

  // 刚好整个放进图表区的比例；图表本来就不超出时保持 100%，不放大
  function fitScale() {
    const { canvas, svg } = viewer;
    const cs = getComputedStyle(canvas);
    const width = canvas.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const height = canvas.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    return Math.min(1, width / naturalWidth(svg), height / naturalHeight(svg));
  }

  // 把图表设成指定比例。anchor 是缩放前图表区里一个点的位置（相对图表区左上角），
  // 缩放后让这一点底下的内容留在原处：按钮以视图中心为锚点，滚轮以指针为锚点。
  function apply(scale, anchor) {
    const { canvas, svg } = viewer;
    if (!svg) return;
    scale = Math.min(MAX, Math.max(MIN, scale));

    const canvasRect = canvas.getBoundingClientRect();
    const svgRect = svg.getBoundingClientRect();
    const before = svgRect.width;
    const cs = getComputedStyle(canvas);
    const padX = parseFloat(cs.paddingLeft) || 0;
    const padY = parseFloat(cs.paddingTop) || 0;

    svg.style.width = Math.round(naturalWidth(svg) * scale) + "px";
    svg.style.height = "auto";
    svg.style.maxWidth = "none";

    // 图表超出图表区之后是顶着内边距摆放的；还放得下时滚动量本来就会被归零
    const ratio = before ? svg.getBoundingClientRect().width / before : 1;
    if (anchor && ratio !== 1) {
      canvas.scrollLeft = padX + (anchor.x - (svgRect.left - canvasRect.left)) * ratio - anchor.x;
      canvas.scrollTop = padY + (anchor.y - (svgRect.top - canvasRect.top)) * ratio - anchor.y;
    }
    viewer.scale = scale;
    sync();
  }

  function sync() {
    const { canvas } = viewer;
    viewer.value.textContent = Math.round(viewer.scale * 100) + "%";
    viewer.fitBtn.setAttribute("aria-pressed", String(viewer.fit));
    const pannable = canvas.scrollWidth > canvas.clientWidth + 1 || canvas.scrollHeight > canvas.clientHeight + 1;
    canvas.classList.toggle("is-pannable", pannable);
  }

  const center = () => ({ x: viewer.canvas.clientWidth / 2, y: viewer.canvas.clientHeight / 2 });
  const zoomBy = (factor, anchor = center()) => {
    viewer.fit = false;
    apply(viewer.scale * factor, anchor);
  };
  const zoomTo = (scale, anchor = center()) => {
    viewer.fit = false;
    apply(scale, anchor);
  };
  const zoomFit = (anchor = center()) => {
    viewer.fit = true;
    apply(fitScale(), anchor);
  };

  function wireViewer() {
    const { dialog, canvas, stage } = viewer;

    dialog.querySelector(".zoom").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-zoom]");
      if (!btn) return;
      if (btn.dataset.zoom === "in") zoomBy(STEP);
      else if (btn.dataset.zoom === "out") zoomBy(1 / STEP);
      else if (btn.dataset.zoom === "fit") zoomFit();
      else zoomTo(1);
    });
    viewer.closeBtn.addEventListener("click", () => dialog.close());

    // 缩放快捷键；Esc 由浏览器处理
    dialog.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "+" || e.key === "=") zoomBy(STEP);
      else if (e.key === "-" || e.key === "_") zoomBy(1 / STEP);
      else if (e.key === "0") zoomTo(1);
      else return;
      e.preventDefault();
    });

    // 双击图表：在「适应窗口」和「原始大小」之间切换
    canvas.addEventListener("dblclick", (e) => {
      if (!e.target.closest("svg")) return;
      if (viewer.fit) zoomTo(1);
      else zoomFit();
    });

    // 触控板双指缩放、Ctrl / ⌘ + 滚轮：围绕指针缩放。普通滚轮不受影响，照常滚动图表区
    canvas.addEventListener(
      "wheel",
      (e) => {
        if (!e.ctrlKey && !e.metaKey) return;
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
        zoomBy(Math.exp(-Math.max(-60, Math.min(60, delta)) * 0.005), { x: e.clientX - rect.left, y: e.clientY - rect.top });
      },
      { passive: false },
    );

    // 按住拖动平移。触摸交给浏览器原生的滚动，这里只处理鼠标
    let drag = null;
    canvas.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || !canvas.classList.contains("is-pannable")) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: canvas.scrollLeft, top: canvas.scrollTop, moved: false };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
        drag.moved = true;
        canvas.classList.add("is-dragging");
      }
      canvas.scrollLeft = drag.left - dx;
      canvas.scrollTop = drag.top - dy;
    });
    const endDrag = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.moved) canvas.dataset.dragged = "1";
      canvas.classList.remove("is-dragging");
      drag = null;
    };
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    // 点图表以外的空白处关闭。拖动之后紧跟的那次点击不算；图表自带的链接也不拦
    canvas.addEventListener("click", (e) => {
      const dragged = canvas.dataset.dragged;
      delete canvas.dataset.dragged;
      if (dragged || e.target.closest("svg, a[href]")) return;
      dialog.close();
    });

    // 图表区大小变了（窗口缩放、旋转屏幕）：处于「适应窗口」的图表重新适配
    if ("ResizeObserver" in window) {
      let size = canvas.clientWidth + "x" + canvas.clientHeight;
      new ResizeObserver(() => {
        const now = canvas.clientWidth + "x" + canvas.clientHeight;
        if (now === size || !viewer.svg) return; // 查看器关着的时候没有图表可调
        size = now;
        if (viewer.fit) apply(fitScale());
        else sync();
      }).observe(canvas);
    }

    dialog.addEventListener("close", () => {
      viewer.token++; // 让还没完成的渲染作废
      stage.replaceChildren();
      viewer.svg = null;
      viewer.fit = false;
    });
  }

  function buildViewer() {
    const dialog = document.createElement("dialog");
    dialog.className = "viewer";
    dialog.setAttribute("aria-label", "图表查看器");
    dialog.innerHTML =
      '<div class="viewer-bar">' +
      '<span class="viewer-title"></span>' +
      '<div class="viewer-tools">' +
      '<div class="zoom" role="group" aria-label="缩放图表">' +
      '<button type="button" class="zoom-btn" data-zoom="out" aria-label="缩小">−</button>' +
      '<button type="button" class="zoom-btn zoom-value" data-zoom="reset" aria-label="恢复原始大小">100%</button>' +
      '<button type="button" class="zoom-btn" data-zoom="in" aria-label="放大">+</button>' +
      '<button type="button" class="zoom-btn" data-zoom="fit" aria-pressed="false">适应窗口</button>' +
      "</div>" +
      '<button type="button" class="icon-btn viewer-close" aria-label="关闭">' +
      CLOSE_ICON +
      "</button>" +
      "</div>" +
      "</div>" +
      '<div class="viewer-canvas" tabindex="-1"><div class="viewer-stage"></div></div>';
    document.body.appendChild(dialog);
    // 渲染时临时测量文字用的节点：要参与排版才能量得准，但不显示出来
    const scratch = document.createElement("div");
    scratch.setAttribute("aria-hidden", "true");
    scratch.style.cssText = "position:absolute;visibility:hidden;pointer-events:none";
    dialog.appendChild(scratch);

    viewer = {
      dialog,
      canvas: dialog.querySelector(".viewer-canvas"),
      stage: dialog.querySelector(".viewer-stage"),
      scratch,
      title: dialog.querySelector(".viewer-title"),
      value: dialog.querySelector('[data-zoom="reset"]'),
      fitBtn: dialog.querySelector('[data-zoom="fit"]'),
      closeBtn: dialog.querySelector(".viewer-close"),
      svg: null,
      scale: 1,
      fit: false,
      token: 0,
    };
    wireViewer();
  }

  async function open(item) {
    if (!viewer) buildViewer();
    const v = viewer;
    const token = ++v.token;
    v.title.textContent = (item.box.dataset.type ? item.box.dataset.type + " " : "") + "图表";
    v.stage.replaceChildren();
    v.svg = null;
    v.scale = 1;
    v.fit = false;
    v.value.textContent = "100%";
    if (!v.dialog.open) v.dialog.showModal();
    v.canvas.focus({ preventScroll: true });

    // 在查看器里单独渲染一份：id 不会和页面里的重复，图表自带的交互也能用。
    // mermaid.render 只拿传入的容器临时测量文字，并且会清空它，所以给专用的空节点。
    // 渲染失败时退回克隆页面上已经渲染好的那一份。
    const source = sources[items.indexOf(item)];
    const rendered = await mermaid.render("mermaid-viewer-" + token, source, v.scratch).catch(() => null);
    if (token !== v.token) return; // 期间关闭了，或者又打开了别的图表
    if (rendered) {
      v.stage.innerHTML = rendered.svg;
      if (rendered.bindFunctions) rendered.bindFunctions(v.stage);
    } else if (item.svg) {
      v.stage.append(item.svg.cloneNode(true));
    }
    v.svg = v.stage.querySelector("svg");
    if (!v.svg || !naturalWidth(v.svg)) return;

    const fit = fitScale();
    if (fit >= LEGIBLE) zoomFit();
    else zoomTo(1);
  }

  function wireItem(item) {
    if (item.wired) return;
    item.wired = true;
    item.box.addEventListener("click", (e) => {
      // 有些图表类型支持点击节点跳转，这些链接照常打开
      if (e.target.closest("a[href]")) return;
      open(item);
    });
  }

  const render = async () => {
    try {
      await load();
      // 渲染后 <pre> 里已经是 SVG，先把源码还原回去才能重新渲染
      items.forEach((item, i) => {
        item.node.removeAttribute("data-processed");
        item.node.textContent = sources[i];
      });
      mermaid.initialize({
        startOnLoad: false,
        theme: document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "default",
        fontFamily: getComputedStyle(document.body).fontFamily,
      });
      await mermaid.run({ nodes: items.map((item) => item.node) });
    } catch (e) {
      /* 渲染库没加载成功，或者有个别图表语法错误（mermaid.run 会把它抛出来）。
         后一种情况下其余图表已经渲染好了，所以不能就此返回。 */
    }
    if (typeof mermaid === "undefined") return;

    items.forEach((item) => {
      // 渲染成功的图表，<pre> 里直接就是一个 <svg>；语法错误时 Mermaid 放进去的是一个提示块，不能放大
      const el = item.node.firstElementChild;
      item.svg = el && el.tagName.toLowerCase() === "svg" ? el : null;
      if (!item.svg) return;
      item.box.classList.add("is-rendered");
      wireItem(item);
    });
  };

  const start = () => ("requestIdleCallback" in window ? requestIdleCallback(render, { timeout: 2000 }) : setTimeout(render, 300));
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start);

  // 切换明暗后用对应的主题重新渲染
  let timer = null;
  document.addEventListener("themechange", () => {
    if (!loading) return;
    clearTimeout(timer);
    timer = setTimeout(render, 150);
  });
})();
