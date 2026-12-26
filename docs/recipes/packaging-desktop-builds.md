---
title: 打包桌面版本
description: pnpm package:linux/mac/win 用法、electron-builder.yml 配置、代码签名、AppImage / DMG / NSIS、CI release workflow。
---

# 打包桌面版本

桌面版基于 Electron + electron-builder。`package.json` 提供
`package:linux` / `package:mac` / `package:win` 三个脚本；CI 在各平台分别
运行，推送 `v*` tag 时自动创建 release。

::: tip 三个步骤

1. **Web 资产** —— `pnpm build:web` 产出 `dist/`。
2. **Electron 主进程** —— `pnpm build:electron` 编译 TypeScript 到
   `dist-electron/`。
3. **electron-builder** —— 打包成原生安装包，写入 `release/`。

`pnpm package:*` 依次执行全部步骤。
:::

## 目标 (Goal)

产出三平台安装包：

- Linux：AppImage + .deb
- macOS：DMG (universal)
- Windows：NSIS 安装器 + 便携 zip

## 前置条件 (Prerequisites)

- Node 22.22.1+，pnpm 11.5.2。
- macOS 包必须在 macOS 上构建（代码签名只能在本机完成）。
- Windows 包可在 Linux 上交叉构建（无签名时）；但 NSIS 代码签名需要
  Windows 与证书 token。
- 已按 [签发激活码](./issuing-license-keys) 验证过 license 流程。

## 打包流水线

```mermaid
flowchart LR
    Source[源码] --> Web[pnpm build:web<br/>dist/]
    Source --> Main[pnpm build:electron<br/>dist-electron/]
    Web --> Builder[electron-builder]
    Main --> Builder
    Cfg[electron-builder.yml] --> Builder
    Builder --> Linux["release/*.AppImage<br/>release/*.deb"]
    Builder --> Mac[release/*.dmg]
    Builder --> Win["release/*.exe<br/>release/*.zip"]
```

## 步骤 (Step-by-step)

### 1. 本地构建 Linux 包

```bash
pnpm install --frozen-lockfile
pnpm package:linux
ls release/
# Apollo Map Studio-1.0.0-linux-x64.AppImage
# Apollo Map Studio-1.0.0-linux-amd64.deb
```

`release/` 内还有 `builder-debug.yml`、`builder-effective-config.yaml`，
属于 builder 自检产物，CI 已排除，本地可忽略。

### 2. 配置 `electron-builder.yml`

核心字段：

```yaml
appId: com.apollo-map-studio.app
productName: Apollo Map Studio
directories:
  output: release
files:
  - dist/**/*
  - dist-electron/**/*
  - package.json
asar: true
extraMetadata:
  main: dist-electron/main.cjs
  dependencies: {} # 关键：清空，避免把 dev deps 拉进 asar
publish: null
```

::: warning `dependencies: {}` 是有意为之
electron-builder 默认会将 `package.json.dependencies` 全部通过 npm install
打进包内，但所有运行时代码已经由 vite 打包进 `dist-electron/`，重复安装会
增加数百 MB 体积。因此需要手动清空。
:::

### 3. 添加 macOS 配置

```yaml
mac:
  category: public.app-category.developer-tools
  target:
    - target: dmg
      arch: [x64, arm64]
    - target: zip
      arch: [x64, arm64]
  hardenedRuntime: false # 开发期；发版需要 true + entitlements
```

打包：

```bash
pnpm package:mac
# release/Apollo Map Studio-1.0.0-mac-x64.dmg
# release/Apollo Map Studio-1.0.0-mac-arm64.dmg
```

### 4. 代码签名（macOS）

无签名版本会在 macOS Gatekeeper 触发 "已损坏" 警告。正式签名需要：

```bash
# 一次性安装证书到 Keychain
security import developer-id.p12 -P 'password'

# 设置环境变量
export CSC_LINK=$(base64 < developer-id.p12)
export CSC_KEY_PASSWORD='password'
export APPLE_ID='your@dev.account'
export APPLE_APP_SPECIFIC_PASSWORD='abcd-efgh-ijkl-mnop'
export APPLE_TEAM_ID='ABCDE12345'

pnpm package:mac
```

::: danger 不要把证书提交到 git
`developer-id.p12` 不得进入仓库。CI 通过 GitHub secrets 注入：
`secrets.MAC_CSC_LINK` / `secrets.MAC_CSC_KEY_PASSWORD` 等。
:::

### 5. 公证（macOS）

```yaml
mac:
  hardenedRuntime: true
  notarize:
    teamId: ABCDE12345
```

环境变量同上。`pnpm package:mac` 会自动上传到 Apple 公证服务，等待
2-15 分钟。

### 6. Windows NSIS

```yaml
win:
  target:
    - target: nsis
      arch: [x64]
    - target: zip
      arch: [x64]
  artifactName: ${productName}-${version}-${os}-${arch}.${ext}
nsis:
  oneClick: false # 显示安装向导
  perMachine: false # 默认 per-user
  allowToChangeInstallationDirectory: true
```

代码签名（EV / OV cert）：

```bash
export CSC_LINK=$(base64 < windows-cert.pfx)
export CSC_KEY_PASSWORD='password'
pnpm package:win
```

::: warning EV 证书使用 USB token
EV 证书私钥不可导出，必须通过 USB token 签名。CI 中进行 EV 签名较复杂，
常见方案为本地签名后上传至 GitHub Release。
:::

### 7. Linux AppImage / .deb

```yaml
linux:
  category: Development
  maintainer: Apollo Map Studio <maintainers@apollo-map-studio.local>
  target:
    - target: AppImage
      arch: [x64]
    - target: deb
      arch: [x64]
```

无需签名，但 AppImage 推荐带 zsync 文件支持增量更新（暂未启用）。

## CI Release 工作流

```mermaid
sequenceDiagram
    participant Dev as Maintainer
    participant Git as GitHub
    participant CI as Actions
    participant Rel as GitHub Release

    Dev->>Git: git tag v1.2.0 && git push --tags
    Git-->>CI: trigger workflow (refs/tags/v*)
    CI->>CI: check job<br/>(typecheck/lint/test/bench)
    CI->>CI: desktop-package job<br/>(linux/mac/win matrix)
    CI->>Rel: github-release job<br/>(softprops/action-gh-release)
    Rel-->>Dev: 三平台二进制 + web zip 全量发布
```

完整 workflow：[`.github/workflows/ci.yml`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/.github/workflows/ci.yml)。

## 修改的文件 (Files modified)

| 文件                       | 改动                        |
| -------------------------- | --------------------------- |
| `electron-builder.yml`     | 平台 target、签名、公证配置 |
| `electron/main.cts`        | 主进程入口逻辑              |
| `electron/preload.ts`      | 渲染进程桥接                |
| `package.json` `scripts`   | 打包命令                    |
| `.github/workflows/ci.yml` | CI release matrix           |

## 测试清单 (Testing checklist)

- [ ] `pnpm package:linux` 在 Ubuntu 22.04 产出 AppImage 与 deb，双击均可运行。
- [ ] `pnpm package:mac` 在 macOS 14 产出 DMG，执行
      `xattr -d com.apple.quarantine` 后可正常打开。
- [ ] `pnpm package:win` 在 Windows 11 产出 NSIS 安装器，安装器可修改安装目录。
- [ ] 安装后首次启动显示 license 激活弹窗。
- [ ] 离线运行：断开网络后仍可进入编辑器（首次激活除外）。
- [ ] 增量解压：DMG 内 app 大小 < 250 MB（asar 压缩生效）。
- [ ] 启动时间 < 3s（使用 `electron --inspect` 测量）。

## 常见坑 (Common pitfalls)

### `dependencies` 把整个 node_modules 打进去

未设置 `extraMetadata.dependencies: {}`。检查 asar 大小，超过 200 MB 时
需要排查。

### macOS "已损坏，无法打开"

未签名或未公证。开发自测可执行：

```bash
xattr -d com.apple.quarantine /Applications/Apollo\ Map\ Studio.app
```

发布给客户必须完成签名与公证。

### Windows SmartScreen 警告

无 EV 签名时会提示 "Microsoft Defender SmartScreen 已阻止"。需要积累
信誉（Microsoft Defender Reputation Service）或使用 EV 证书。

### Linux .deb 缺依赖

```yaml
linux:
  desktop:
    Categories: 'Development;Graphics'
deb:
  depends: ['libgtk-3-0', 'libnotify4', 'libnss3']
```

electron-builder 默认会推断依赖，但可能遗漏。

### 路径大小写跨平台问题

Linux 大小写敏感，macOS 默认不敏感，Windows 不敏感。`import` 路径大小写
错误时 macOS 本地不报错，但 Linux CI 会失败。提交前应在 Linux 上运行
`pnpm build:web` 验证（CI 也会执行）。

### 启动时报 `Cannot find module 'dist-electron/main.cjs'`

`pnpm build:electron` 没跑，或 `tsconfig.electron.json` 输出路径变了。
检查 `package.json.main` 与 `electron-builder.yml.extraMetadata.main`
保持一致。

## 相关源码 (Source links)

- [`electron-builder.yml`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/electron-builder.yml)
- [`electron/main.cts`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/electron/main.cts)
- [`tsconfig.electron.json`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/tsconfig.electron.json)
- [`.github/workflows/ci.yml`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/.github/workflows/ci.yml) — `desktop-package` matrix
- [electron-builder docs](https://www.electron.build/)

## 进阶 (Advanced)

### 自动更新 (electron-updater)

未启用。要启用：

1. `pnpm add electron-updater`
2. `electron-builder.yml` 加 `publish: { provider: 'github' }`
3. `electron/main.cts` 加 `autoUpdater.checkForUpdatesAndNotify()`

::: warning 自动更新需要签名
未签名包 autoUpdater 拒绝接受新包，避免被中间人替换。
:::

### 多语言安装器 (NSIS)

```yaml
nsis:
  installerLanguages: ['en_US', 'zh_CN']
  language: '2052' # zh_CN
```

### 开机自启

`electron/main.cts`：

```ts
app.setLoginItemSettings({ openAtLogin: true });
```

提供给用户开关，默认 false。

::: tip 发版验证
打 tag 后执行一次 5 分钟手动冒烟测试：安装 → 激活 → 导入示例地图 →
绘制一条 lane → 导出 → 卸载。全部通过表示基本用户流程可用。
:::
