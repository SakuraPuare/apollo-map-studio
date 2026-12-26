# 地图包（@apollo-map-studio/core 与 @apollo-map-studio/viewer）

apollo-map-studio 把地图类型、几何工具和只读地图查看器拆成两个可独立使用的包，
发布为 GitHub Release 附件（tarball），供 apollocloud 等宿主项目直接通过 URL 安装。
本文说明包结构、宿主接入方式与发版流程。

## 包结构

| 目录              | 包名                        | 版本    | 内容                                                                                                                                                                                                                                                          |
| ----------------- | --------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/core`   | `@apollo-map-studio/core`   | `0.1.1` | 纯 TypeScript（无 React / DOM）：Apollo 地图、场景、路线、选区类型，以及只读几何工具（`getCurvePoints`、`getBoundaryPoints`、`getStopLinePoints`、`getSignalLocation`、`getStopSignLocation`、`getDocumentBounds` 等）。`tsc` 输出 ESM + `.d.ts` 到 `dist/`。 |
| `packages/viewer` | `@apollo-map-studio/viewer` | `0.1.1` | React 只读地图查看器：`ApolloMapViewer`（别名 `ApolloCanvas`），保持 apollocloud 原 `ApolloCanvas` 的 props / DOM / `data-testid="apollo-v3-*"` / class 字符串，并重新导出 core 类型。依赖 `@apollo-map-studio/core`，React 为 peer 依赖（`>=18`）。          |

`viewer` 的 `dist/` 由构建产出；它不依赖 apollocloud 的应用组件或 Tailwind 配置，
样式类名原样保留，**宿主需要把 `node_modules/@apollo-map-studio/viewer/dist` 加入 Tailwind
扫描范围**（`@source` 或 `content`）。

每个发布包的 tarball 只包含 `dist/`、`package.json` 和许可/说明文件（若存在），
不包含 `src/`、测试或 `node_modules/`；发版脚本会移除 `devDependencies` 和依赖 workspace 的
`scripts`，并强制 `files` 含 `dist`。

## apollocloud 如何通过 Release 附件 URL 安装

包不是发布到 npm registry，而是挂在 GitHub Release 的 tag（默认 `packages-v0.1.1`）下。
`apollocloud/web/package.json` 直接依赖两个 tarball URL：

```json
{
  "dependencies": {
    "@apollo-map-studio/core": "https://github.com/SakuraPuare/apollo-map-studio/releases/download/packages-v0.1.1/apollo-map-studio-core-0.1.1.tgz",
    "@apollo-map-studio/viewer": "https://github.com/SakuraPuare/apollo-map-studio/releases/download/packages-v0.1.1/apollo-map-studio-viewer-0.1.1.tgz"
  }
}
```

说明：

- `@apollo-map-studio/viewer` tarball 内部的 `package.json` 已把对 `@apollo-map-studio/core`
  的 `workspace:*` 改写成同一个 tag 下的 `apollo-map-studio-core-<core 版本>.tgz` 绝对 URL，
  因此安装 viewer 时包管理器会一并按该 URL 拉取 core，无需宿主再配 workspace 或 file 路径。
- 必须先在 GitHub 建好 Release 并上传两个 `.tgz`，再在宿主安装依赖（apollocloud 用 `npm install`），否则 URL 404。
- 宿主安装后只需在应用代码里 `import { ApolloMapViewer } from '@apollo-map-studio/viewer'`
  （类型可从 viewer 或 `@apollo-map-studio/core` 导入）。apollocloud 的锁文件会固定 tarball
  的完整性哈希，升级即改 URL 后重新安装更新锁文件。

## 发版流程

构建只能在 develop 构建机（`192.168.100.162`）上做，不要在 Mac 上跑 pnpm/npm。

1. 确认两个包的 `packages/core/package.json` 与 `packages/viewer/package.json` 版本号
   与本次 tag 匹配（见下节「版本与 tag 联动」）。
2. 在 develop 上构建两个包：

   ```bash
   ssh -i ~/.ssh/id_ed25519 sakurapuare@192.168.100.162 \
     'bash -lc "cd ~/apollo-map-studio && pnpm install --frozen-lockfile && pnpm --filter @apollo-map-studio/core build && pnpm --filter @apollo-map-studio/viewer build"'
   ```

3. 在 develop 上打包（脚本会再按顺序执行两个 build，然后校验 tarball 内容）：

   ```bash
   ssh -i ~/.ssh/id_ed25519 sakurapuare@192.168.100.162 \
     'bash -lc "cd ~/apollo-map-studio && node scripts/pack-map-packages.mjs"'
   ```

   产物在 `dist-packages/`：

   - `dist-packages/apollo-map-studio-core-0.1.1.tgz`
   - `dist-packages/apollo-map-studio-viewer-0.1.1.tgz`

   脚本会清掉 `dist-packages/` 里旧的 `.tgz`，打印每个产物的绝对路径与 `sha256`，
   并检查 tarball 内确有 `package/dist/index.js`、`package/dist/index.d.ts`、无
   `src/` / `node_modules/`、无残留 `workspace:` 引用、viewer 的 core 依赖为预期 URL。
   可选参数：
   - `--no-build`：跳过构建，直接用已有 `dist/` 打包；
   - `--tag <tag>` 或环境变量 `PACKAGE_RELEASE_TAG`：Release tag，默认 `packages-v0.1.1`；
   - 环境变量 `PACKAGE_REPO`：GitHub `owner/repo`，默认 `SakuraPuare/apollo-map-studio`。

4. 把 `dist-packages/*.tgz` 从 develop 拷到本机（或直接在能访问 GitHub 的机器上执行）：

   ```bash
   scp -i ~/.ssh/id_ed25519 \
     'sakurapuare@192.168.100.162:~/apollo-map-studio/dist-packages/*.tgz' \
     ./dist-packages/
   ```

5. 创建 Release 并上传附件（本机 `gh` 已登录时）：

   ```bash
   gh release create packages-v0.1.1 \
     dist-packages/apollo-map-studio-core-0.1.1.tgz \
     dist-packages/apollo-map-studio-viewer-0.1.1.tgz \
     --repo SakuraPuare/apollo-map-studio \
     --title "Map packages v0.1.1" \
     --notes "apollo-map-studio core/viewer packages v0.1.1"
   ```

   Release 已存在、只需补传或替换同一版本的附件：

   ```bash
   gh release upload packages-v0.1.1 \
     dist-packages/apollo-map-studio-core-0.1.1.tgz \
     dist-packages/apollo-map-studio-viewer-0.1.1.tgz \
     --repo SakuraPuare/apollo-map-studio --clobber
   ```

6. 用 Web 端或直链验证两个附件可下载、`sha256` 与步骤 3 输出一致；然后在 apollocloud
   更新依赖 URL、`npm install`，确认锁文件指向新 tarball 且地图只读展示正常。

## 版本与 tag 联动

- **两个包的版本号必须一起 bump，并与 tag、URL 同步修改**：tag 名（如 `packages-v0.1.1` →
  `packages-v0.2.0`）和 tarball 文件名（`<包名>-<版本>.tgz`）同时出现在 Release URL 里；
  viewer 内部指向 core 的 URL 还依赖 core 的版本号（由 `packages/core/package.json` 读取）。
  只改 tag 不改版本、或只改一个包版本，都会让 URL 指向不存在的附件。
- 建议发版步骤：同时把 `packages/core/package.json` 与 `packages/viewer/package.json` 的
  `version` 改为新版本（如 `0.2.0`）→ 在 develop 打包时用 `--tag packages-v0.2.0`
  （或设 `PACKAGE_RELEASE_TAG=packages-v0.2.0`）→ 创建同名 Release 并上传 →
  把 apollocloud 里两个 tarball URL 同步改成 `packages-v0.2.0` 与 `-0.2.0.tgz` → 重新安装并提交锁文件。
- 已发布的版本号 + tag 视为不可变：修复或变更请发新版本，不要复用旧 URL 覆盖附件
  （当前 apollocloud 使用 0.1.1，对应 `packages-v0.1.1`；`--clobber` 仅用于新版本发布过程中
  补传/重传尚未被宿主锁定的附件）。
- 验证包契约是否变化：宿主断言 `data-testid="apollo-v3-*"`、组件 props 与导出类型时，
  以新版本实际运行 apollocloud 前端测试为准。
