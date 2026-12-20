# <p align="center">Hugo Articles Theme</p>

<p align="center">
专用于个人知识笔记的 Hugo 主题，简洁、现代，以阅读为先。
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Hugo-Theme-orange" alt="Hugo Theme" />
  <img src="https://img.shields.io/github/last-commit/agen-gh/hugo-articles" alt="Last Commit" />
  <a href="https://github.com/agen-gh/hugo-articles">
    <img src="https://img.shields.io/github/stars/agen-gh/hugo-articles?style=social" alt="Stars" />
  </a>
  <a href="https://github.com/agen-gh/hugo-articles/releases">
    <img src="https://img.shields.io/github/v/release/agen-gh/hugo-articles?label=release" alt="Release" />
  </a>
</p>

<p align="center">
  <a href="https://agen-gh.github.io/hugo-articles/">
    <img src="https://img.shields.io/badge/GitHub%20Pages-hugo--articles-blue?logo=github" alt="GitHub Pages" />
  </a>
</p>

![首页（左：浅色模式，右：深色模式）](https://raw.githubusercontent.com/agen-gh/hugo-articles/refs/heads/main/images/merged.jpg)

本仓库既是主题本身，也是它的演示站点。

## 特点

- **明暗主题**：默认跟随系统，可手动切换并记住选择；首屏绘制前就定好主题，刷新不闪烁
- **主题色**：侧栏一排圆形色块，点击即切换全站强调色并记住选择；浅色、深色模式各有一套取值
- **首页**：搜索（按标题和标签），标签筛选，筛选结果可深链接（`#tag=标签名`），右侧栏显示概览、标签和主题色
- **文章页**：宽屏右侧吸顶目录，窄屏折叠为面板；标题锚点；代码块带语言标签和复制按钮；宽表格可横向滚动；图片点击放大；上一篇 / 下一篇
- **数学公式**：构建期渲染，浏览器不需要加载任何公式脚本
- **Mermaid 图表**：只在含图表的页面、页面空闲后按需加载；切换明暗时自动重绘；点击图表在弹窗中放大查看，可缩放、拖动、适应窗口
- **轻量**：整站一个样式文件（约 26 KB）和一个脚本文件（约 15 KB），没有任何第三方运行时
- **响应式与无障碍**：适配手机、平板、桌面；全部功能键盘可达，尊重 `prefers-reduced-motion`
- **其它**：RSS、JSON 输出、404 页面、规范的 `title` / 描述 / 分享卡片

## 环境要求

Hugo **0.132.0 或更高版本**，标准版即可。数学公式依赖 0.132.0 引入的构建期渲染。

## 安装

在站点根目录把主题添加为子模块：

```bash
git submodule add https://github.com/agen-gh/hugo-articles themes/articles
```

然后在站点配置里加上 `theme = 'articles'`，并按下一节补齐其余配置。运行 `hugo server` 即可预览。

## 配置

下面是一份完整可用的配置，按需修改 `baseURL`、`title`、`copyright` 和 `params`：

```toml
baseURL = 'https://example.com/'
defaultContentLanguage = 'zh-cn' # 语言键必须全小写
locale = 'zh-CN' # 输出到 <html lang>
timeZone = 'Asia/Shanghai'
title = '只是笔记'
copyright = '© 你的名字' # 没写年份时，页脚会自动补上当前年份
theme = 'articles'

# 作为子模块安装时，不带入本仓库的演示文章
ignoreFiles = ['themes/.*/content/.*']

[params]
  description = '记录学习与工作中的一切。'
  mode = 'toggle'
  accentColor = '#4f46e5'
  accentColorDark = '#8b93ff'
  # 可选：侧栏「主题色」的候选列表。不设则用内置的五组，设为空数组则不显示
  # [[params.accentColors]]
  #   name = '青'
  #   light = '#0891b2'
  #   dark = '#22d3ee'
  katex = true

  [[params.social]]
    name = 'GitHub'
    icon = 'github'
    url = 'https://github.com/your-name'

[outputs]
  home = ['HTML', 'RSS', 'JSON']

[menus]
  # 可选：顶栏站名右侧的菜单。不需要就删掉整个 [menus]
  [[menus.main]]
    name = '标签'
    url = '/tags/'
    weight = 1

[markup]
  [markup.goldmark.renderer]
    unsafe = true # 允许在文章里直接写 HTML
  [markup.goldmark.extensions.passthrough]
    enable = true # 数学公式在构建期渲染，必须开启
    [markup.goldmark.extensions.passthrough.delimiters]
      block = [['\[', '\]'], ['$$', '$$']]
      inline = [['\(', '\)'], ['$','$']]
  [markup.highlight]
    noClasses = false # 保持 false，代码高亮才会使用主题的配色
    tabWidth = 2
  [markup.tableOfContents]
    startLevel = 1
    endLevel = 6

[taxonomies]
  tag = 'tags'
```

### 配置说明

| 配置 | 说明 |
| --- | --- |
| `params.description` | 站点描述，显示在首页标题下方，也用作搜索引擎描述 |
| `params.mode` | `toggle`（默认）跟随系统且可手动切换；`auto` 只跟随系统；`dark` / `light` 强制指定 |
| `params.accentColor` / `accentColorDark` | 浅色 / 深色模式下的强调色，十六进制。也是侧栏主题色里默认选中的那一项 |
| `params.accentColors` | 可选。侧栏主题色的候选列表，每项含 `name`、`light`、`dark`。不设则用内置的五组；设为空数组 `[]` 则不显示主题色切换。`accentColor` 不在列表里时，会作为第一个圆点出现 |
| `params.katex` | 是否渲染数学公式（旧键名 `params.math` 仍然可用） |
| `params.social` | 顶栏里的链接。`icon` 可选：`github` `twitter` `facebook` `linkedin` `youtube` `instagram` `mail` `rss` `globe` `link`（默认） |
| `params.footer` | 可选。页脚右侧的文字，可含 HTML；默认是「由 Hugo 驱动」 |
| `params.og_image` | 可选。分享卡片用的图片路径 |
| `menus.main` | 可选。顶栏菜单 |
| `outputs.home` | 包含 `RSS` 时会生成订阅源，供阅读器订阅 |
| `ignoreFiles` | 屏蔽主题目录里的演示文章，仅作为子模块安装时需要 |

## 写作

文章属性：

```md
---
title: 文章标题
date: 2024-12-09T14:49:41+0800
description: 一句话摘要，显示在首页列表里
tags: [markdown]
---
```

加上 `hidden: true` 可以让文章不出现在首页和标签列表里（仍然可以直接访问）。

数学公式用 `$...$`（行内）或 `$$...$$`（块级）：

```md
行内公式 $E = mc^2$。

$$
\sum_{i=1}^{n} i = \frac{n(n+1)}{2}
$$
```

Mermaid 图表写成语言为 `mermaid` 的代码块：

````md
```mermaid
flowchart TD
  A --> B
```
````

渲染后点击图表（或卡片右上角的放大按钮）会打开弹窗查看器：

- 缩放：工具栏的 `−` / `+` 按钮、`Ctrl`（`⌘`）+ 滚轮或触控板双指缩放，范围 20% – 400%；`100%` 回到原始大小，`适应窗口`让整张图完整显示，双击图表在两者之间切换
- 移动：放大后拖动图表，或用方向键 / 滚轮滚动
- 键盘：`+` / `=` 放大，`-` 缩小，`0` 回到原始大小，`Esc` 关闭
- 点击图表以外的空白处或右上角的关闭按钮同样可以关闭，页面滚动位置保持不变

图片用标准的 Markdown 语法 `![描述](图片地址)`，点击可以放大查看。

## 许可证

[MIT](https://github.com/agen-gh/hugo-articles/blob/main/LICENSE)
