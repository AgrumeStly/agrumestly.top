# YAML 解析库

本站唯一新增运行依赖为 **js-yaml 5.5.0**，固定版本、站内托管，无 CDN 运行依赖，也无需包管理器或构建步骤。2026-10-19 从 npm 官方 registry 的 `latest` 元数据核对为 5.5.0；[官方固定标签变更记录](https://github.com/nodeca/js-yaml/blob/5.5.0/CHANGELOG.md)记载其发布日期为 2026-10-16。

## 来源与文件

- 官方项目：[nodeca/js-yaml](https://github.com/nodeca/js-yaml)。
- 官方固定版本包：[js-yaml-5.5.0.tgz](https://registry.npmjs.org/js-yaml/-/js-yaml-5.5.0.tgz)。
- 官方浏览器入口由 [5.5.0 的 package.json](https://github.com/nodeca/js-yaml/blob/5.5.0/package.json) 指定为 `dist/browser/js-yaml.umd.min.js`。
- `js-yaml.min.js`：来自该 UMD 浏览器文件，仅删除末尾指向未部署 sourcemap 的注释，库代码没有修改；62,510 字节，SHA-256 `7518bca569e550f1a4022863d5d383011d407bcf7b156d43bf73ee55b6e9357e`。
- 上游 UMD 原文件 SHA-256：`02970a652376ad653ff069c606ee7440b0514f52ed94a98426cb52426c8e5a02`。
- npm 包已按 registry 提供的 SHA-512 integrity 校验：`sha512-paNr4LFIFPjeeSmwNYdrb8FafLLG/Cr2Af3GjbsHJ5CxIjH4r0c2emlmRdAtpPAieP1gRVzk6buBbVP5gBMGAg==`。
- `LICENSE-js-yaml.txt`：上游 MIT 许可证原文，保留版权及许可声明。[官方许可证](https://github.com/nodeca/js-yaml/blob/5.5.0/LICENSE)。

## 使用边界与校验

经典浏览器脚本暴露 `window.jsyaml`。使用 `jsyaml.load(source, { schema: jsyaml.JSON_SCHEMA, filename: 'data/site.yml', maxDepth: 20, maxAliases: 0 })` 读取单个配置文档；不注册自定义标签，不开启重复键覆盖模式。JSON_SCHEMA 是 YAML 的安全类型 schema，不代表内容文件使用 JSON。本站简单内容结构不需要 YAML 别名；禁用别名并限制深度以保持解析与校验可控。选项定义见[官方版本 API 文档](https://github.com/nodeca/js-yaml/tree/5.5.0/docs)与[安全说明](https://github.com/nodeca/js-yaml/blob/5.5.0/docs/safety.md)。

已在隔离的 Node VM 中直接执行站内 UMD 文件，确认 `jsyaml.load` / `JSON_SCHEMA` 存在，中文、空值、空数组可解析；可执行类型标签、别名和语法错误会抛出带 `mark.line`、`mark.column`、`mark.snippet` 的 `YAMLException`。实际页面网络加载与渲染由主页面浏览器验收另行记录。库解析不取代程序的字段、链接校验及安全文本渲染。
