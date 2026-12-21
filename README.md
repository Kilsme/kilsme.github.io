<a href="https://kilsme.github.io/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="preview/night.jpg">
    <img src="preview/day.jpg" alt="打开 Kilsme 的像素风技术博客" width="100%">
  </picture>
</a>

## [Kilsme 的博客](https://kilsme.github.io/)

[文章归档](https://kilsme.github.io/archive/) · [标签](https://kilsme.github.io/tags/) · [开源项目](https://kilsme.github.io/projects/) · [留言板](https://kilsme.github.io/guestbook/) · [关于我](https://kilsme.github.io/about/)

记录后端开发、AI Agent 与开源实践。第一次来，可以先读这三篇。

- [TravelScope 的多智能体旅行规划](https://kilsme.github.io/posts/travelscope/)
- [手写 RPC 框架，跟踪一次远程调用](https://kilsme.github.io/posts/rpc-java/)
- [Go 入门笔记：切片背后的数组](https://kilsme.github.io/posts/go-slice/)

<details>
<summary>写作与发布</summary>

在[写作室](https://kilsme.github.io/studio/)用 Markdown 写作。未连接身份服务时，草稿只保留在当前浏览器，可以导出 Markdown。连接 GitHub 登录应用后，读者可登录留言。站长可在写作室添加已登录过的 GitHub 用户作为协作者。

协作者可以查看、修改所有共享草稿。保存时校验版本，只有站长可以发布、撤回或恢复原站文章。线上共享草稿、已发布的修改、评论和协作者信息都保存在 Cloudflare D1 中。新建的线上文章需连接后台才能读取。首次导入的六篇文章另有静态版本，接口不可用时仍可阅读。

静态内容用 Node.js 22 或更高版本维护。

1. 在 `articles.mjs` 中编辑项目和文章内容。新文章放在 `posts` 数组开头，使用唯一的英文短名作为 `id`。日期格式为 YYYY-MM-DD。
2. 运行 `node render.mjs`，更新页面、全文搜索索引及站点地图。
3. 可在仓库根目录运行 `python -m http.server 8080 --bind 127.0.0.1 --directory docs`，打开 [本地预览](http://127.0.0.1:8080/)。
4. 将源文件和更新后的 `docs/` 一并提交到 `main`。GitHub Pages 从该分支的 `/docs` 目录发布。

页面布局和交互在 `docs/style.css`、`docs/blog.js`、`docs/journal.css` 和 `docs/journal.js` 中。字体 DM Sans 和 Jersey 10 的许可文本位于 `docs/assets/`，Marked 和 DOMPurify 的许可文本位于 `docs/vendor/`。

后台入口为 `backend/worker.mjs`。用 Node.js 24 执行 `node --test backend/test.mjs` 可通过内存 SQLite 和模拟 GitHub 身份进行权限测试。用 Wrangler 4 执行 `wrangler deploy` 更新 Worker。`backend/schema.sql` 为幂等建表脚本，`backend/origin.txt` 保存公开接口地址。GitHub 登录应用的回调为 `https://kilsme.github.io/authorize/`。在 Worker 的加密变量里设置 `GH_CLIENT` 和 `GH_SECRET`，请勿提交密钥或写入前端。

</details>
