# AgrumeStly

纯静态个人主页，英文界面。头像与社交入口居中，《兰亭序》神龙本在背后逐列显墨。向下拨动浏览项目，点选居中项目打开链接。

## 本地预览

在项目目录运行 `node js/preview.cjs`，打开 http://127.0.0.1:8000/ 。端口占用可运行 `node js/preview.cjs 8157`，Ctrl+C 停止。页面通过 HTTP 加载 YAML、模块和墨迹数据，请勿双击 HTML。无需安装依赖或构建。

## 修改内容

头像固定链接为 [https://agrumestly.top/avatar](https://agrumestly.top/avatar)。外站可以直接使用 `<img src="https://agrumestly.top/avatar" alt="AgrumeStly">`。换头像时只需替换 `assets/images/portrait-512.png`（建议 512×512 PNG）并发布，保留 `data/site.yml` 中的 `avatar: /avatar`。浏览器重新请求时会验证缓存，第三方图片代理可能延迟刷新。标签页和 Apple 主屏幕图标仍使用独立的 16、32、48、180 像素文件。

日常文字内容只需编辑 `data/site.yml`。name、bio 为普通英文文本。links 按顺序填写 label 与 url。项目顺序就是滚轮顺序，在 projects 下按下例添加，缩进使用空格。

```yaml
  - name: Sumi
    description: "A minimalist theme for Hexo."
    url: https://github.com/AgrumeStly/hexo-theme-sumi
    image: assets/images/sumi.webp
```

截图路径相对于网站根目录。image 可省略，建议使用宽屏 WebP，避免放入包含私人信息的截图。删除全部项目时写 `projects: []`。

## 素材与交互

书法来自 [HanDuctus](https://github.com/AgrumeStly/HanDuctus) 的《兰亭序》神龙本数据。原图为传世摹本，笔路和时序为据墨迹推定的演示。来源及生成说明见 assets/lanting/。字形与字序遵循该版本，未用现代字体重绘。思源宋体与 js-yaml 的来源和许可分别见 assets/fonts/ 与 assets/vendor/。

鼠标滚轮、触控板、触屏上下滑动及方向键可切换项目，Home 回到头像，End 到达最后一项。系统开启减少动态效果时静态展示墨迹。设计说明见 docs/design.md。

## 更新文件

### Netlify 自动部署

GitHub 仓库：`AgrumeStly/agrumestly.top`，生产分支：`main`。根目录 `netlify.toml` 指定发布目录为 `.`，无需安装依赖或运行构建命令。Netlify 与该分支连接后，每次推送会触发自动部署。

日常修改 `data/site.yml` 后提交并推送到 `main`，等待 Netlify 部署成功再刷新线上页面。新增头像时一起提交图片。YAML 设置为每次重新验证缓存，无需调整网站源码。

### 一键推送（Windows）

保存修改后，双击项目根目录的 **`push.cmd`**。脚本会检查 YAML 和 JavaScript、获取远端状态、自动提交站点改动并推送到 GitHub `main`，随后由 Netlify 自动部署。需要本机已安装 Git、Node.js，且 Git 已有该仓库的推送权限。窗口会保留成功或错误提示。

只做本地检查、不提交或联网：

```powershell
node scripts/push.cjs --check
```

需要自行填写提交说明时：

```powershell
node scripts/push.cjs --message "更新个人介绍和项目"
```

默认自动生成带时间的提交说明。脚本覆盖 `index.html`、`css/`、`js/`、`data/`、`assets/`、`scripts/`、`push.cmd`、`netlify.toml`、`README.md` 和 `.gitignore`，包括新增、修改和删除；本地验收报告及截图不会自动上传。没有改动时不创建空提交；上次提交成功但推送失败时，重新运行可继续推送。远端有未同步提交或当前不是 `main` 时停止，避免自动合并和覆盖。
