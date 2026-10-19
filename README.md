# Agrumestly 个人主页

纯白细线、紧凑文字列表，全站自托管思源宋体 SC。原生 HTML/CSS/JavaScript，无后台、构建步骤或安装命令。日常内容唯一入口是 `data/site.yml`，固定界面文案在 `js/i18n.js`。

## 本地预览

在 PowerShell 运行：

```powershell
cd D:\agrumestly.top
node js/preview.cjs
```

打开 http://127.0.0.1:8000/ 。端口占用时运行 `node js/preview.cjs 8001`；Ctrl+C 停止。不要直接双击 HTML，浏览器需要通过 HTTP 读取 YAML。此服务仅供本地预览，部署仍为静态文件。

## 修改资料和头像

编辑 `data/site.yml`，保存为 UTF-8：

```yaml
name: Agrumestly
avatar: "assets/images/avatar.jpg" # 相对网站根目录；留空 "" 使用字母头像
bio:
  zh: "记录: 一些想法 # 日常"
  en: "Notes: ideas & creations # everyday"
```

头像先放入网站资源目录，再填写路径；建议正方形图片。图片失败会回退字母头像。简介可以省略；缺一种语言时使用已有语言。姓名也用于品牌、页面标题及页尾。社交链接每组只有 `label` 和 `url`，标签固定不翻译；按数组顺序显示。

## 添加、删除、排序项目

在 `projects:` 下复制整组，所有项目同级：

```yaml
projects:
  - name:
      zh: "一个项目"
      en: "A project"
    description:
      zh: "项目介绍。"
      en: "A short introduction."
    url: https://example.com
```

移动整组改变顺序，删除整组移除项目。描述可省略，`url: ""` 或省略链接时显示普通文本行。双语名称至少填写一种。没有项目时写 `projects: []`。不维护 ID、排序数字、隐藏开关或封面；列表只显示标题和简介，不请求项目图片。

YAML **每层用两个空格，不用 Tab**。`#` 开头为注释；含冒号加空格、井号等特殊内容时用引号包住全文，如 `zh: "想法: 记录 #1"`。双引号内的双引号写成 `\"`，或改用单引号（单引号内的单引号写成两个）。不要加入自定义标签、锚点或别名。语法错误时页面会显示可重试提示，浏览器控制台给出文件名、行列及片段；修正后刷新。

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

仅改内容时上传 `data/site.yml`；添加头像时同时上传对应图片。首次部署或本轮升级时同步上传 `index.html`、`css/`、`js/i18n.js`、`js/main.js`、`data/site.yml` 和完整 `assets/`，并删除服务器旧内容文件 `data/site.json`。`js/preview.cjs` 和文档不影响线上运行。保留字体、解析库许可证文件。静态托管需允许 `.yml`，建议 MIME 为 `application/yaml; charset=utf-8`。

保存并上传后刷新查看；若托管缓存未更新，使用 Ctrl+F5 或清理该站缓存。页面请求 YAML 不使用浏览器缓存，但服务器/CDN 缓存仍由托管配置决定。

## 字体、解析和交互

思源宋体 SC 2.003R：正文 400、标题及控件 500，实际 WOFF2 字重，无伪粗体；完整字符按 Unicode 分片按需加载，`font-display: swap`，不会预加载全部分片。加载失败使用本机宋体或其他衬线字体。来源与 OFL 1.1 许可证见 `assets/fonts/SOURCES.md`、`assets/fonts/LICENSE.txt`。

YAML 使用固定版本、站内托管的 js-yaml，来源及 MIT 许可证见 `assets/vendor/SOURCES.md`、`assets/vendor/LICENSE-js-yaml.txt`。只使用数据 schema，不启用可执行标签；字段与链接经过校验，内容以纯文本输出。

保留自然滚动、键盘焦点、首屏进入及悬停反馈。语言切换淡出约100ms、淡入及真实高度过渡约220ms，重复选择不重播，快速选择以最后一次为准；窗口变化时清理临时样式。减少动态效果时立即切换。语言偏好记录在 `preferred-lang`，同时更新页面语言、标题与描述。页尾通过正常 flex 文档流贴底，长内容后自然跟随，并照顾移动端底部安全区。
