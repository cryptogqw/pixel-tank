# Country Evolution

**Designer： ZIXIA**

让旗手带着国旗出战。转动招募轮盘，按面积合并国家，带领幸存者走过 45 场国家战，再挑战月球和地球。默认英文，支持简体中文。

## 最快开始

解压后，在浏览器中打开根目录的 [index.html](index.html)。这个文件包含整个主游戏、地图、旗帜、配乐、音效和素材署名，可以单独使用，无需联网、构建工具或服务器。初始用户名为 XIAXIA，可自行修改。

**存档跟随浏览器和网站地址。** 切换到 GitHub Pages 后，原游戏网址的本地进度不会自动迁移。浏览器若不允许本地网页保存数据，关闭离线文件后可能无法续玩。游戏包不含玩家存档。

## 上传到 GitHub

- **只想发布游戏**　打开一个空仓库，在网页中选择上传文件，把解压后最外层的 `index.html` 放到仓库根目录并提交。请选与本说明同级的文件，`dist/index.html` 依赖旁边的资源文件。直接上传 ZIP 不能启动游戏。
- **同时保存所有源文件**　用 GitHub Desktop 或 Git 将解压后的全部内容提交到仓库。根目录保留 `index.html` 和本说明。素材较多，网页上传需要分批。
- **启用网页**　进入仓库的 **Settings → Pages**。在 **Build and deployment** 下选择 **Deploy from a branch**，选择刚提交的分支（通常是 `main`）及 **/ (root)**，点击 **Save**。发布完成后从 Pages 页面打开站点。若只想备份项目，可以跳过此步。启用 Pages 前请确认你的公开访问设置。

[GitHub Pages 发布说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [上传文件说明](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository)

## 离线游玩和主屏幕图标

放在 GitHub Pages 这类网站上时，联网打开一次，游戏就会存进浏览器，之后断网也能打开。只发布单个 `index.html` 而不带 `sw.js` 时，游戏照常能玩，只是没有离线缓存。

- iPhone、iPad：用 Safari 打开网址，点分享按钮，选“添加到主屏幕”。
- 安卓：用 Chrome 打开网址，在菜单里选“添加到主屏幕”或“安装应用”。

从主屏幕图标打开是全屏的。存档仍然跟随浏览器和网址。

## 谁先出战？

布阵时最靠近敌人的一排先出战，每方最多同时 5 人。选择依据是站位，与攻击力和运气无关。前排有 3 人且第二排人手充足时，第二排再出 2 人。想让攻击力最高的旗手先打，就把他放在第一排。

有 10 名旗手布阵时，5 人先打，5 人待命。有人倒下后，双方按当时的站位重新选出交战者，可能同时轮换几人。胜利后，所有幸存者满血进入下一关。图鉴候补席中的旗手需要先手动调入阵地。

进入战场，点 **Rules** 或 **规则**，列表最上方就能查看这两条说明。

## 工程文件

| 路径 | 用途 |
|---|---|
| `index.html` | 已打包的 GitHub Pages 入口及离线版 |
| `dist/index.html` | 分文件版游戏入口 |
| `dist/guide.js` | 中英文规则及设置 |
| `dist/arena.js`、`dist/field-rules.js` | 布阵、战斗、招募和面积合并 |
| `dist/flags/`、`dist/audio/` | 197 个旗帜及天体图标、许可、音乐与音效 |
| `dist/space.html` | 保留的早期星际防守玩法，需配合完整的 dist 目录 |
| `sw.js`、`manifest.webmanifest` | 放在网站上时的离线缓存和“添加到主屏幕”的配置，须与根目录的 `index.html` 放在同一层 |
| `dist/icons/` | 浏览器标签页图标和主屏幕图标，打包时会内嵌进 `index.html` |
| `scripts/single-page.cjs` | 将主游戏及其资源打包为独立网页 |
| `tests/` | 关卡、阵形、出战顺序、宝箱、合并和其他测试 |

## 修改之后

使用 Node.js 运行打包脚本和测试，无需安装第三方依赖。请先改 `dist/` 里的源文件，再从项目根目录运行以下命令，更新实际发布的首页。

```sh
node scripts/single-page.cjs index.html
```

运行全部测试（macOS 或 Linux）。

```sh
for test in tests/*.cjs; do node "$test" || exit 1; done
```

更改后记得连同根目录的 `index.html` 一起提交。地理数据、素材来源和许可见 [SOURCES.md](SOURCES.md)、[地图署名](dist/map-credits.txt) 和 [图标许可](dist/flags/LICENSE.txt)。
