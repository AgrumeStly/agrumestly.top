# 《兰亭序》神龙本背景

取自 [HanDuctus · 漢跡譜 v1.4.1](https://github.com/AgrumeStly/HanDuctus) 的本地数据，版本 `lanting/dpm-228279`。王羲之《兰亭序》，[北京故宫博物院藏，故00002597](https://www.dpm.org.cn/collection/handwriting/228279.html)。馆藏题名《冯承素行书摹兰亭序卷》，院方对摹者归属存疑。底图为 A-cai 上传至 [Wikimedia Commons 的 LantingXu.jpg](https://commons.wikimedia.org/wiki/File:LantingXu.jpg)，该页标记 PD-Art / Public Domain Mark 1.0，各地适用条件可能不同。HanDuctus 的 MIT 许可只覆盖软件，标注、整理轮廓和衍生数据未另行授权。

保留纯黑整理版的正文坐标、轮廓、飞白、牵丝及涂墨。28 列共 324 个字次，另有一处未释涂墨，2,513 个推定笔段。笔路、出锋和节奏沿用该版整理结果，仍待逐笔复核，不能据此断定书家的实际运笔。

## 本地重建

装有 Node、Playwright 和 Chrome 时，在本目录执行 `node export.cjs D:/Projects/HanDuctus`，使用本地库的 `player/model.mjs`、`player/clean.mjs`、`player/order.mjs` 与 `works/lanting/shenlong/` 下的 `index.json`、`ink.bin`、`clean/glyphs.json`。网站运行无需这些工具。源库此次使用的 ink.bin 的 SHA-256 为 `94192d63a67a9ef855a9b1d22ed8ba129500a10d981103a4aa06bac4bd42ba4d`，glyphs.json 为 `c51cb5cccb8c05c693e676e7ab1e186e4f149a935bb3d1cd5017c5a0bf1bb7f9`。

- `scroll.png` 是 4513 × 1480 的透明终帧，供减少动态效果或无法解压数据的浏览器使用。
- 本目录的 `ink.bin` 是 gzip 压缩的逐列小端 uint32 序列。列头依次为起止毫秒、列中心横坐标、含列头的字数。最高字节为零时记录时间差，单位为半毫秒，列初值为 −1。非零时最高字节为墨色透明度，低 24 位为相对上一像素的有符号位置差，按原图行优先排列，列初值为 0。纯黑版在接触区间中点显墨，只需记录产生可见墨量的事件。导出时校验每列覆盖与像素唯一性。

## 调整

`js/ink-background.js` 中 `speed` 默认为 1，完整播放 451.338 秒。竖屏将墨卷高度设为容器的 `mobileHeight` 倍，默认 0.9，每次换列用 `panMs`（默认 1350 毫秒）平滑移动取景框。横屏及静态模式显示完整正文。父容器负责透明度和裁切，`initInk(host)` 返回 `pause()`、`resume()` 与 `destroy()`。
