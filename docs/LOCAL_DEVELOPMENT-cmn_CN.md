# 本机开发与构建

需要 Node.js 24 或更高版本、pnpm 9.5.0。项目使用 Bilibili 网站服务，不需要本地后端。依赖以 `pnpm-lock.yaml` 为准。

## 开发

运行 `pnpm install --frozen-lockfile`，再按浏览器选择一行。在第一个终端启动开发服务后，可在第二个终端启动测试浏览器，也可以手动加载扩展。

| 浏览器 | 开发服务 | 测试浏览器 | 手动加载 |
| --- | --- | --- | --- |
| Chrome / Edge | `pnpm dev` | `pnpm start:chromium` | 在 `chrome://extensions/` 或 `edge://extensions/` 开启开发者模式，加载 `extension/` |
| Firefox | `pnpm dev-firefox` | `pnpm start:firefox` | 在 `about:debugging#/runtime/this-firefox` 临时加载 `extension-firefox/manifest.json` |

Vite 默认地址为 `http://localhost:3303`。修改清单后按浏览器提示重新加载扩展。生产构建前用 `Ctrl+C` 停止开发服务，避免同时写入同一目录。

## 验证与生产构建

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm knip
```

Knip 对未使用的导出类型和枚举成员给出警告，未使用的值导出会使检查失败。生产构建命令见下表。

## 多平台打包

先用同一份源码完成下表中的两端构建，再执行 `pnpm run pack` 生成两端安装包。版本取自 `package.json`，生成目录与压缩包均不纳入 Git。

| 平台 | 构建 | 打包 | 产物 |
| --- | --- | --- | --- |
| Chrome/Edge | `pnpm build` | `pnpm pack:zip` | `extension/`、`extension.zip` |
| Firefox | `pnpm build-firefox` | `pnpm pack:zip-firefox`、`pnpm pack:xpi` | `extension-firefox/`、`extension-firefox.zip`、`extension.xpi` |

Firefox XPI 是本地未签名测试包。浏览器的加载步骤和长期安装所需的签名见 [README 安装说明](../README.md#安装)。

Firefox 提审另需源码包。验证和打包使用同一份源码。干净工作区可用 `pnpm pack:zip-firefox-sources` 归档对应的 `HEAD`。源码包包含 [Mozilla 审核构建说明](FIREFOX_REVIEW.md)。本地反馈图片放在已忽略的 `feedback/`，不会进入提交或源码归档。

## GitHub Actions 与版本发布

[CI / CD](../.github/workflows/ci.yml) 在分支推送、PR 和手动运行时执行代码检查、类型检查、测试、双端构建和打包。验证通过后可在对应运行记录的 Artifacts 中下载 `BewlyBruce`，保留 7 天。

本地执行 `pnpm run release` 会调用 release-it，按配置只创建版本提交、标签和安装包，不自动推送。确认发布提交已包含工作流，且标签为 `v` 加上该提交的 `package.json` 版本后，在发布提交上执行以下命令。第二条命令会触发公开发布。

```powershell
git push origin main
git push origin "v$((Get-Content package.json -Raw | ConvertFrom-Json).version)"
```

仅推送匹配的版本标签会在检查通过后创建 [GitHub Release](https://github.com/mathon8780/BewlyBruce/releases)，自动生成更新日志并附上上表中的三个安装包。手动运行工作流不会发布。Firefox 签名和商店提交仍需单独处理。

优化内容、体积数据和验证限制统一记录在[仓库优化记录](OPTIMIZATION-cmn_CN.md)。
