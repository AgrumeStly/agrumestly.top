# 全站宋体来源与维护

本站自托管 **Adobe 思源宋体 Source Han Serif SC 2.003R** 的 Regular / 400 与 Medium / 500。中文使用官方简体 SC 默认字形，英文使用同一字体的拉丁字形。来源为 [Adobe 官方项目](https://github.com/adobe-fonts/source-han-serif)、[2.003R 发布](https://github.com/adobe-fonts/source-han-serif/releases/tag/2.003R)及[固定提交的格式说明](https://github.com/adobe-fonts/source-han-serif/blob/7889f11/README.md)。

## 文件与接入

- `serif-sc.css`：176 条 `@font-face`，400、500 各 88 条；均为 `font-style: normal`、`font-display: swap`，通过 `unicode-range` 按页面实际字符加载。不预加载全套中文分片。
- `serif-sc-400-000.woff2` 至 `serif-sc-400-087.woff2`：Regular 正文字重。
- `serif-sc-500-000.woff2` 至 `serif-sc-500-087.woff2`：Medium 标题及控件字重，保留上轮文件。
- `manifest.json`：两个字重的原始来源、SHA-256、覆盖数量和每个分片的范围、字节数及 SHA-256。
- `LICENSE.txt`：原样保留 Adobe 的版权声明及 SIL Open Font License 1.1。

CSS 使用内部 family `Agrumestly Serif SC`，全站正文 400、标题 500，控件继承字体；`font-synthesis: none` 禁止伪粗体。失败时依次使用合理的系统宋体和通用衬线字体。不含 Apple 字体文件，也不使用 `local()` 绕过实际资源加载。

## 上游来源与完整覆盖

从官方仓库固定提交 `7889f11` 获取：

| 字重 | 原始文件 | SHA-256 |
| --- | --- | --- |
| 400 | [SourceHanSerifSC-Regular.otf](https://raw.githubusercontent.com/adobe-fonts/source-han-serif/7889f11/OTF/SimplifiedChinese/SourceHanSerifSC-Regular.otf) | `78aa7a328fd974df2d688c8a9fd74a33d8334dfa84ab24d9d11efb2ffc464117` |
| 500 | [SourceHanSerifSC-Medium.otf](https://raw.githubusercontent.com/adobe-fonts/source-han-serif/7889f11/OTF/SimplifiedChinese/SourceHanSerifSC-Medium.otf) | `1d4dc4b757c07034e2412d6edf48f54f94ec7172d4deb3b90a3e4fc9dcb94f5d` |

每个字重都以原字体全部 **44,779 个 Unicode 编码映射**为输入，按码位顺序每 512 个字符分片，最后一片为余数；没有只裁切当前页面文案。以后在 `data/site.yml` 添加原字体覆盖范围内的汉字或拉丁字符，会自动加载相应分片，无需重新生成字体。已确认“龘、麤、曦、鹤”在两个字重中均有映射。单一字体仍不覆盖全部 Unicode，超出覆盖的文字交由后续字体显示。

转换在临时目录使用 FontTools 4.67.0 和 Brotli 1.2.0，保留原始 SC 默认轮廓与水平排版特性 `kern`、`liga`、`clig`、`ccmp`、`mark`、`mkmk`、`calt`、`rlig`、`rclt`，移除本站不用的垂直及其他地区替代字形特性；全部原始编码映射保留。[FontTools 官方 subset 文档](https://fonttools.readthedocs.io/en/latest/subset/index.html)。转换工具和原始 OTF 无需部署，网站没有字体构建步骤。

生成后逐片反读，确认预期字符集合完全相同、`OS/2.usWeightClass` 分别为 400 / 500。400 共 13,949,328 字节，500 共 14,147,896 字节，两套合计 28,097,224 字节（约 26.80 MiB）；浏览器仅请求实际使用字符对应的分片。字库文件体积不等于首屏网络传输量，具体加载情况由浏览器验收记录。

## 许可证与衍生名称

上游使用 [SIL Open Font License 1.1](https://github.com/adobe-fonts/source-han-serif/blob/7889f11/LICENSE.txt)，保留字体名为 `Source`。分片和格式转换属于修改，故将内部 family、full name、PostScript 名称改为 **Agrumestly Serif SC** / **AgrumestlySerifSC-Regular** / **AgrumestlySerifSC-Medium**，避免用保留名称作衍生字体主名称；版权与来源仍归于 Adobe。衍生字体继续遵守同一 OFL 1.1 许可证。

## 浏览器验证

生成校验不代替实际浏览器验证。浏览器验收应检查正文 400 与标题 500 的实际 `.woff2` 请求、`document.fonts.load()` 的加载结果、新增汉字的分片请求以及字体请求失败时的衬线回退。请按本轮交付报告记录已执行项与限制，部署时保留两个字重的全部分片及许可证。
