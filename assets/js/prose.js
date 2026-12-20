/* 正文增强：表格包一层可横向滚动的容器；点击图片用原生 dialog 放大查看。 */
(() => {
  document.querySelectorAll(".prose table").forEach((table) => {
    if (table.parentElement.classList.contains("table-wrap")) return;
    const wrap = document.createElement("div");
    wrap.className = "table-wrap";
    table.parentNode.insertBefore(wrap, table);
    wrap.appendChild(table);
  });

  // 带链接的图片保持原有的跳转行为，不做灯箱
  const images = Array.from(document.querySelectorAll(".prose img")).filter((img) => !img.closest("a"));
  if (!images.length) return;

  const dlg = document.createElement("dialog");
  dlg.className = "lightbox";
  dlg.setAttribute("aria-label", "图片预览");
  dlg.innerHTML =
    '<img alt="" />' +
    '<button class="lightbox-close" type="button" aria-label="关闭">' +
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
    "</button>";
  const big = dlg.querySelector("img");
  document.body.appendChild(dlg);

  const open = (img) => {
    big.src = img.currentSrc || img.src;
    big.alt = img.alt;
    dlg.showModal();
  };

  images.forEach((img) => {
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", "放大图片" + (img.alt ? "：" + img.alt : ""));
    img.addEventListener("click", () => open(img));
    img.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open(img);
      }
    });
  });

  // 点击图片以外的区域关闭；Esc 由浏览器处理
  dlg.addEventListener("click", (e) => {
    if (e.target !== big) dlg.close();
  });
})();
