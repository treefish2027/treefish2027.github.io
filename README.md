# 樹の魚 · 漫画官方网站维护说明

网站使用静态 HTML、CSS、JavaScript 和 JSON，由 GitHub Pages 托管。日常更新可直接在 GitHub 网页上传图片、编辑 JSON。作品和人物分别使用共用模板。

## 内容文件在哪里

| 要更新的内容 | 文件 |
| --- | --- |
| 首页推荐作品、作品和人物显示顺序、公告、作者信息 | `content/site.json` |
| 《人间误差》的宣传图、封面、简介、人物列表与更新记录 | `content/works/human-error/work.json` |
| 《断层线》的宣传图、封面、简介、人物列表与更新记录 | `content/works/the-fault-line/work.json` |
| 江原壬子的介绍、基本资料、立绘与设计稿 | `content/characters/ehara-renzi/character.json` |

每个作品和人物的图片与对应 JSON 同级，放进该目录下的 `images/`。上传和编辑时，在 GitHub 左上角先确认选中的分支。V1 在 `redesign-v1` 审阅，正式上线由维护者确认后合并。

## 换宣传图、封面或立绘

1. 进入对应的 `images/` 文件夹，在 GitHub 选择 **Add file → Upload files**。
2. 在作品的 `work.json` 中编辑 `hero`（宣传图）或 `cover`（封面）。在人物的 `character.json` 中编辑 `portrait`（主立绘）。
3. 将对应字段的 `null` 换成下面这样的对象。文件名要和实际上传的一致，区分大小写。 `alt` 用短句描述图片，供屏幕阅读器使用。

```json
{ "file": "images/portrait.webp", "alt": "人物主立绘" }
```

首页固定宣传图取自 `featuredWork` 对应作品的 `hero`。未配置或图片加载失败时会显示排版占位。图片等比例完整显示，不会裁切原图。文件名建议用小写英文字母、数字和短横线。照片或彩稿可用 WebP，需保留透明、细线或原始像素时可用 PNG。

## 修改介绍和人物基本信息

作品 `summary`、人物 `intro` 和作者 `bio` 都是段落数组，每个引号内的字符串是一段正文。留空用 `[]`。

人物的 `facts` 是按页面显示顺序排列的数组。每项包含 `label` 和 `value`。通过增删或移动整项调整字段及顺序。所属作品由 `work` 自动生成。

```json
[
  { "label": "字段名称", "value": "确认公开的字段内容" }
]
```

## 上传人物设计稿

把图片放到该人物的 `images/` 文件夹。在 `galleries` 找到相应分类，把图片对象加入它的 `images` 数组。想加入新分类时，新增一个带 `title` 和 `images` 的对象即可。

```json
{
  "title": "服装设计稿",
  "images": [
    {
      "file": "images/outfit-preview.webp",
      "full": "images/outfit-full.webp",
      "alt": "服装设计稿",
      "caption": "服装设计"
    }
  ]
}
```

`file` 是页面加载的预览图。`full` 可选，点击放大时才加载。只有一张图时，删掉整行 `full`。空分类和无法加载的缩略图会自动隐藏。放大后可点击「关闭」、按 Esc 或点击预览外侧返回。

## 添加一部作品

1. 选择一个英文编号，例如 `new-comic`。在 `content/works/new-comic/` 放入 `work.json` 和 `images/`。
2. 复制现有的 `work.json` 作样板，修改 `title` 和 `kind`。可选 `subtitle` 用于副标题。`theme` 可填 `human-error`（冷灰网格）或 `fault-line`（断面）。把尚未公开的图片设为 `null`，把空列表设为 `[]`。
3. 把 `"new-comic"` 加入 `content/site.json` 的 `works`。作品页面会自动出现在首页，地址为 `/works/?id=new-comic`。若要替换首页推荐作品，再把 `featuredWork` 改为这个编号。

## 添加一个人物

1. 选择一个英文编号，例如 `new-character`。在 `content/characters/new-character/` 放入 `character.json` 和 `images/`。
2. 复制现有的 `character.json` 作样板，填写 `name` 和 `work`。 `work` 是所属作品的英文编号。
3. 把 `"new-character"` 加入 `content/site.json` 的 `characters`，同时加入对应作品 `work.json` 的 `characters`。详情页会自动生成，地址为 `/characters/?id=new-character`。

## 公告、作者链接和章节

- 首页公告使用 `site.json` 的 `news`，作品更新记录使用各自 `work.json` 的 `updates`。条目格式为 `{ "date": "YYYY-MM-DD", "title": "标题", "text": "正文" }`，按数组顺序显示。
- 作者链接放进 `site.json` 的 `author.links`，格式为 `{ "label": "平台名称", "url": "https://你的公开链接" }`。
- `chapters` 为将来的目录预留，当前填入 `{ "title": "章节标题" }` 只显示标题。翻译可以在以后增加独立的语言入口及内容文件，共用当前样式与页面组件。
- JSON 使用英文双引号，最后一项末尾不加逗号。此仓库为公开仓库，请只提交已确认可公开的文字和图片。

## 本地查看与发布

在仓库根目录运行 `python -m http.server 8000`，然后访问 `http://localhost:8000/`。需要用浏览器访问 HTTP 地址来读取 JSON。

审核通过后，在 GitHub 将开发分支合并到 GitHub Pages 的发布分支。保留根目录的 `CNAME` 和 `.nojekyll`。部署完成后检查 `https://treefish.art/`、两部作品入口，以及人物页面的图片预览。
