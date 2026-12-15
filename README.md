<a href="https://kilsme.github.io/?v=starlake">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="preview/night.jpg">
    <img src="preview/day.jpg" alt="打开 Kilsme 的像素风技术博客" width="100%">
  </picture>
</a>

## [Kilsme 的博客](https://kilsme.github.io/?v=starlake)

[文章归档](https://kilsme.github.io/archive/) · [开源项目](https://kilsme.github.io/projects/) · [关于我](https://kilsme.github.io/about/)

记录后端开发、AI Agent 与开源实践。第一次来，可以先读这三篇。

- [TravelScope 的多智能体旅行规划](https://kilsme.github.io/posts/travelscope/)
- [手写 RPC 框架，跟踪一次远程调用](https://kilsme.github.io/posts/rpc-java/)
- [Go 入门笔记：切片背后的数组](https://kilsme.github.io/posts/go-slice/)

<details>
<summary>写作与发布</summary>

用 Node.js 22 或更高版本运行，无需安装依赖。

1. 在 `articles.mjs` 中编辑项目和文章内容。新文章放在 `posts` 数组开头，使用唯一的英文短名作为 `id`。日期格式为 YYYY-MM-DD。
2. 运行 `node render.mjs`，更新页面、全文搜索索引及站点地图。
3. 可在仓库根目录运行 `python -m http.server 8080 --bind 127.0.0.1 --directory docs`，打开 [本地预览](http://127.0.0.1:8080/)。
4. 将源文件和更新后的 `docs/` 一并提交到 `main`。GitHub Pages 从该分支的 `/docs` 目录发布。

样式和页面交互分别在 `docs/style.css`、`docs/blog.js` 中。字体 DM Sans 和 Jersey 10 的许可文本位于 `docs/assets/`。

</details>
