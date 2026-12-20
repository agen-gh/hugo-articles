/* Mermaid：只有页面里确实有图表时才加载渲染库（约 2.7 MB），并且等页面空闲后再加载。 */
(() => {
  const src = document.body.getAttribute("data-mermaid");
  const nodes = Array.from(document.querySelectorAll("pre.mermaid"));
  if (!src || !nodes.length) return;

  const sources = nodes.map((node) => node.textContent);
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

  const render = async () => {
    try {
      await load();
      // 渲染后 <pre> 里已经是 SVG，先把源码还原回去才能重新渲染
      nodes.forEach((node, i) => {
        node.removeAttribute("data-processed");
        node.textContent = sources[i];
      });
      mermaid.initialize({
        startOnLoad: false,
        theme: document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "default",
        fontFamily: getComputedStyle(document.body).fontFamily,
      });
      await mermaid.run({ nodes });
    } catch (e) {
      /* 库没加载成功或图表语法有误时，保留原始代码，不打断页面 */
    }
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
