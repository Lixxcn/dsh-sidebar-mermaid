# dsh-sidebar-mermaid

为 DeepSeek Harness（DSH）右侧边栏的 Markdown 文档预览渲染 Mermaid 图表。

在侧边栏 Files 中打开任意 `.md` / `.markdown` 文件，文档里的 ```` ```mermaid ```` 代码块会自动渲染为流程图、时序图等；普通代码块、KaTeX 数学块、图片和 frontmatter 仍按 Markdown 预览展示（frontmatter 显示为原文块）。

Mermaid 已打包进 `client.js`，不依赖外部 CDN，离线可用。

## 安装

在 DSH 的 **Plugins** 页面选择 **Add plugin** 安装本目录（或把本仓库克隆到本地后指向仓库目录）。关闭或卸载插件后，Markdown 文件回到内置预览，mermaid 代码块显示为普通代码块。

## 实现

- 通过 `ctx.documentPreviews.register` 为 `.md` / `.markdown` 注册优先级更高的实现，打开 Markdown 文件时自动生效，无需额外配置。
- 正文使用 DSH 的 `MarkdownText` 渲染，并通过 `MarkdownDelegateProvider` 的 `renderCode` 只拦截 `mermaid` 代码块。
- 例图见 [`examples/mermaid-demo.md`](examples/mermaid-demo.md)。

## 开发

```powershell
npm install
node build.mjs
```

修改 `src/entry.jsx` 后重新执行 `node build.mjs`，再在 DSH 插件页重载或调用 `plugin_manager` 的 `set_plugin` 应用新的 `client.js`。
