# fonts/ 本地字体目录

本目录已接入四个本地字体。站点读取 `fonts.json`，自动注入 `@font-face`，并在「阅读设置 → 分区字体 → 自定义上传字体」中显示。

## 当前字体

| 设置面板名称 | CSS family | WOFF2 | 源文件（本地备份） |
| --- | --- | --- | --- |
| 康熙字典体 | `ArchiveKangxi` | `ArchiveKangxi.woff2` | `nzgrKangxi.ttf` |
| 京华老宋体 | `ArchiveJinghuaOldSong` | `ArchiveJinghuaOldSong.woff2` | `京華老宋体-GB印通表字形.ttf` |
| 朝华标题A | `ArchiveZhaohuaTitleA` | `ArchiveZhaohuaTitleA.woff2` | `朝華標題A.ttf` |
| 汇文明朝体 | `ArchiveHuiwenMing` | `ArchiveHuiwenMing.woff2` | `汇文明朝体.otf` |

当前 WOFF2 是按站点现有字符生成的**子集**，共提取约 1624 个字符，四个文件合计约 2.8MB。

原始 TTF/OTF 合计约 100MB，已移出站点部署目录，保留在本地 `Downloads/font-sources/` 备份中，避免 GitHub 网页上传超过单文件限制。重新生成子集时从该备份取源文件即可。

## fonts.json

```json
{
  "fonts": [
    {
      "family": "ArchiveKangxi",
      "label": "康熙字典体",
      "file": "ArchiveKangxi.woff2",
      "weight": "400",
      "style": "normal"
    }
  ]
}
```

- `family`：CSS 字体族名，必须与 `@font-face` 一致。
- `label`：设置面板显示名称。
- `file`：只能写 `fonts/` 下的文件名，不允许路径分隔符。
- `weight` / `style`：可选，默认 `400` / `normal`。

站点会自动读取 `fonts/fonts.json`，为每个条目注入：

```css
@font-face {
  font-family: 'ArchiveKangxi';
  src: url('./fonts/ArchiveKangxi.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
```

## 相对路径

所有路径均使用：

```css
url('./fonts/ArchiveKangxi.woff2')
```

因此 GitHub Pages 部署在：

```text
https://用户名.github.io/仓库名/
```

时会从：

```text
https://用户名.github.io/仓库名/fonts/ArchiveKangxi.woff2
```

加载，不需要改成绝对路径。

## 新增字体

1. 把 `.woff2` 放入 `fonts/`。
2. 在 `fonts.json` 增加条目。
3. 刷新页面，打开「阅读设置」，在「自定义上传字体」分组选择。
4. 如果字体文件缺失或格式错误，`font-display: swap` 会使用宋体 / 衬线降级，文字不会不可见。

文件名只使用字母、数字、点、下划线和连字符更稳妥。

## 重新生成字体子集

当前子集只覆盖站点现有字符。新增大量角色或剧情后，如果发现缺字，可以重新生成。

### fonttools / pyftsubset

```bash
pip install fonttools brotli
pyftsubset nzgrKangxi.ttf \
  --text-file=glyphs.txt \
  --flavor=woff2 \
  --output-file=ArchiveKangxi.woff2
```

`glyphs.txt` 放入站点用到的全部汉字、标点和拉丁字母。

### Fontmin

Fontmin 也可以完成中文字体子集化与 WOFF2 转换，适合不熟悉命令行的场景。

## 授权提醒

这些 TTF/OTF 由项目使用者提供。商用字体、系统字体、品牌字体在转换为 WOFF2 并随站点分发前，请自行确认授权范围。

部分字体只允许本地安装，不允许嵌入网页或再分发。公开部署前请核对每个字体的授权。
