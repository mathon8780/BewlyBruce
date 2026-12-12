<p align="center">
  <img src="./assets/icon-512.png" width="128" alt="BewlyBruce 图标">
</p>

<h1 align="center">BewlyBruce</h1>

<p align="center">在 B 站首页追番、整理收藏，按自己的习惯决定播放页上显示什么。</p>

<p align="center">
  <a href="#安装">安装</a> · <a href="docs/USAGE-cmn_CN.md">使用指南</a> · <a href="docs/LOCAL_DEVELOPMENT-cmn_CN.md">本地开发</a> · <a href="LICENSE">MIT 许可</a>
</p>

简体中文 | [繁體中文](README-cmn_TW.md) | [廣東話](README-jyut.md) | [English](README-en.md)

BewlyBruce 是基于 [BewlyBewly](https://github.com/BewlyBewly/BewlyBewly) 开发的 Bilibili 浏览器扩展，支持 Chrome、Edge 和 Firefox。它保留了原项目的自定义首页、顶栏和 Dock，重点改进了订阅剧集、收藏管理和播放页过滤。

## 主要功能

| 想做什么 | 从哪里开始 |
| --- | --- |
| 一起看追番和追剧 | 在首页打开「订阅剧集」，按上映时间浏览两类内容。已有缓存会先显示，点刷新可立即检查更新。 |
| 调整剧集卡片 | 在「设置 → BewlyBruce 页面 → 订阅剧集」切换封面叠加、海报详情或下方信息，分别设置封面裁切、标题行数和显示字段。 |
| 调整界面字体 | 在「设置 → 通用 → 语言和字体」填写本机已安装的字体名。验证通过后自动应用，每行中间显示预览。清空后恢复默认，中文用微软雅黑，拉丁文和数字用 Segoe UI。 |
| 整理收藏 | 在「我的收藏」里搜索当前收藏夹，批量复制、移动或清理失效视频。在「合集」里长按手柄拖动排序，误取消订阅后可从通知撤销。 |
| 减少播放干扰 | 在「设置 → BewlyBruce 页面 → 视频」的「屏蔽」分组中隐藏视频标签栏，也可屏蔽相关推荐，或只保留 UP 主本人发表并置顶的评论。屏蔽推荐也会关闭自动连播，仍可使用分 P、合集和播放队列。 |
| 屏蔽投稿人 | 打开视频卡片的三点菜单，按投稿人屏蔽。正在关注、App 推荐和 B 站原生列表不受影响。 |
| 边看视频边查通知 | 点击顶栏铃铛，在当前页右侧查看通知。打开方式可在「设置 → 桌面和 Dock 栏」调整。 |

## 安装

从 [BewlyBruce 源码](https://github.com/mathon8780/BewlyBruce) 构建时，需要 Node.js 24 或更高版本和 pnpm 9.5.0。在项目根目录安装依赖，再按浏览器选择一条构建命令。

```sh
pnpm install --frozen-lockfile
```

| 浏览器 | 构建命令 | 加载方式 |
| --- | --- | --- |
| Chrome / Edge | `pnpm build` | 打开 `chrome://extensions/` 或 `edge://extensions/`，启用开发者模式，点击「加载已解压的扩展程序」，选择 `extension/`。 |
| Firefox | `pnpm build-firefox` | 打开 `about:debugging#/runtime/this-firefox`，点击「临时载入附加组件」，选择 `extension-firefox/manifest.json`。 |

如果已有构建好的安装包，Chrome 和 Edge 用户可解压 `extension.zip`，选择包含 `manifest.json` 的目录。Firefox 可直接临时加载 `extension-firefox.zip`，重启后需要重新加载。长期安装需要 [Mozilla 签名](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/)的 XPI，本地构建的 `extension.xpi` 仅供测试。

按提示授予扩展访问 Bilibili 和 hdslb.com 的权限，然后刷新已打开的 B 站页面。Firefox 还使用 Cookie 和请求头权限维持站点及容器登录状态。

## 开发与贡献

- [开发、测试与打包](docs/LOCAL_DEVELOPMENT-cmn_CN.md) · [贡献指南](docs/CONTRIBUTING-cmn_CN.md) · [Firefox 审核构建说明](docs/FIREFOX_REVIEW.md)
- 提交问题时，请注明浏览器和扩展版本、出错页面、复现步骤及预期结果。截图前请遮挡账号信息。

## 许可与鸣谢

本项目沿用 [MIT 许可证](LICENSE)，保留原作者 Hakadao 的版权声明。感谢 [BewlyBewly 的贡献者](https://github.com/BewlyBewly/BewlyBewly/graphs/contributors)奠定了项目基础。

- [vitesse-webext](https://github.com/antfu/vitesse-webext) - 该项目使用的模板
- [UserScripts/bilibiliHome](https://github.com/indefined/UserScripts/tree/master/bilibiliHome),
[bilibili-app-recommend](https://github.com/magicdawn/bilibili-app-recommend) - 获取访问密钥的参考来源
- [Bilibili-Evolved](https://github.com/the1812/Bilibili-Evolved) - 部分功能实现
- [bilibili-API-collect](https://github.com/SocialSisterYi/bilibili-API-collect)
