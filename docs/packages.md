# 地图包（@apollo-map-studio/core / viewer / scenario-editor）

apollo-map-studio 把地图类型、几何工具、只读地图查看器和完整场景编辑 UI 拆成三个可独立使用的包，
发布为 GitHub Release 附件（tarball），供 apollocloud 等宿主项目直接通过 URL 安装。
本文说明包结构、宿主接入方式与发版流程。

## 包结构

| 目录                       | 包名                                 | 版本    | 内容                                                                                                                                                                                                                                                                                                                                                                                        |
| -------------------------- | ------------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/core`            | `@apollo-map-studio/core`            | `0.3.1` | 纯 TypeScript（无 React / DOM）：Apollo 地图、场景、路线、选区类型，以及只读几何工具（`getCurvePoints`、`getBoundaryPoints`、`getStopLinePoints`、`getSignalLocation`、`getStopSignLocation`、`getDocumentBounds` 等）。`tsc` 输出 ESM + `.d.ts` 到 `dist/`。                                                                                                                               |
| `packages/viewer`          | `@apollo-map-studio/viewer`          | `0.3.1` | React 只读地图查看器：`ApolloMapViewer`（别名 `ApolloCanvas`），保持 apollocloud 原 `ApolloCanvas` 的 props / DOM / `data-testid="apollo-map-*"` / class 字符串，并重新导出 core 类型。依赖 `@apollo-map-studio/core`，React 为 peer 依赖（`>=18`）。                                                                                                                                       |
| `packages/scenario-editor` | `@apollo-map-studio/scenario-editor` | `0.3.1` | React 全功能场景编辑 UI：`ScenarioEditor`。输入 `base_map` 字节（bin/txt）与可选场景（classic / openscenario），渲染只读地图背景 + 场景作者界面（放置/选择/移动/旋转障碍物、ego 起终点/航点、轨迹绘制、红绿灯配时、动态事件、时间轴播放/拖动、撤销/重做、场景浏览器、属性表单、schema/JSON 文档编辑、保存回调）。不包含绘图模式地图编辑、地图导入导出、许可证/Electron 外壳或地图修改控件。 |

### `@apollo-map-studio/scenario-editor` 说明

- **打包方式**：Vite library mode（`packages/scenario-editor/vite.config.ts`）把编辑器实现及其依赖
  （含 `maplibre-gl`、CodeMirror、xstate/zustand、protobufjs 等）打包进 `dist/index.js`，
  并把 worker/静态资源输出到 `dist/assets/`。**React / React DOM 是 external peer 依赖**（`>=18`），
  由宿主提供；其余依赖全部内置，宿主无需再安装 maplibre-gl 或 Map Studio 的内部依赖。
- **样式**：`dist/style.css` 由 Tailwind v4 编译，并在构建后由 PostCSS 插件把**全部选择器**限定在
  `[data-testid="apollo-scenario-editor"]` 之下（也把 `:root` 主题变量限定在该根节点内），
  因此不会污染宿主的全局样式或按钮/输入重置。宿主导入一次即可：

  ```tsx
  import { ScenarioEditor } from '@apollo-map-studio/scenario-editor';
  import '@apollo-map-studio/scenario-editor/style.css';

  <ScenarioEditor
    map={{ id: map.id, name: map.name, format: map.format, baseMap: bytes, mapDir: map.mapDir }}
    scenario={
      scene
        ? {
            name: scene.name,
            description: scene.description,
            raw: scene.apolloScenario,
            format: scene.format,
          }
        : null
    }
    defaultFormat="openscenario"
    locale="zh"
    onSave={async (payload) => {
      // payload = { name, description?, raw, format } —— raw 为完整 Apollo 场景 JSON
      await api.saveScene(sceneId ? payload : { ...payload, mapId: map.id });
    }}
    onDirtyChange={(dirty) => setDirty(dirty)}
  />;
  ```

- **无需 Tailwind 扫描**：不要给该包加 `@source ".../node_modules/@apollo-map-studio/scenario-editor/dist"`
  （viewer 需要，scenario-editor 自带完整编译后的 `style.css`）。
- 宿主在 `onSave` 收到的是 `{ name, description?, raw, format }`；编辑器内部用
  `serializeScenario(doc)` 产出完整场景 JSON，保证 classic / openscenario 原始字段无损保留。
  场景作者权限、保存接口与 scope 由宿主页面负责（编辑器不直接调用后端）。
- `map` 的 `baseMap` 以 `ArrayBuffer | Uint8Array` 传入；编辑器导入前会复制字节，不会 detach 宿主
  持有的 buffer。`base_map` 通过 Apollo IO worker 解码（与主应用同一导入路径），读取 header 投影并
  设置场景渲染投影；编辑器会等到地图加载成功后才显示画布。
- `readOnly` 时编辑器禁用保存/工具/侧栏编辑并阻挡地图操作。
- 公开类型与组件签名由手写声明文件 `src/public-api.d.ts` 生成 `dist/index.d.ts`（`scripts/emit-dts.mjs`），
  避免把内部 `@/` 别名路径泄漏到包声明中。

每个发布包的 tarball 只包含 `dist/`、`package.json` 和许可/说明文件（若存在），
不包含 `src/`、测试或 `node_modules/`；发版脚本会移除 `devDependencies` 和依赖 workspace 的
`scripts`，并强制 `files` 含 `dist`。任何声明为 `workspace:*` 的运行依赖都会被改写成同一 Release
tag 下的绝对 tarball URL。

## apollocloud 如何通过 Release 附件 URL 安装

包不是发布到 npm registry，而是挂在 GitHub Release 的 tag（默认 `packages-v0.3.1`）下。
`apollocloud/web/package.json` 直接依赖 tarball URL：

```json
{
  "dependencies": {
    "@apollo-map-studio/core": "https://github.com/SakuraPuare/apollo-map-studio/releases/download/packages-v0.3.1/apollo-map-studio-core-0.3.1.tgz",
    "@apollo-map-studio/viewer": "https://github.com/SakuraPuare/apollo-map-studio/releases/download/packages-v0.3.1/apollo-map-studio-viewer-0.3.1.tgz",
    "@apollo-map-studio/scenario-editor": "https://github.com/SakuraPuare/apollo-map-studio/releases/download/packages-v0.3.1/apollo-map-studio-scenario-editor-0.3.1.tgz"
  }
}
```

说明：

- `@apollo-map-studio/viewer` tarball 内部的 `package.json` 已把对 `@apollo-map-studio/core`
  的 `workspace:*` 改写成同一个 tag 下的 `apollo-map-studio-core-<core 版本>.tgz` 绝对 URL，
  因此安装 viewer 时包管理器会一并按该 URL 拉取 core，无需宿主再配 workspace 或 file 路径。
- `scenario-editor` 把除 React 外的运行依赖全部内置，tarball 内 `dependencies` 为空；React 由宿主
  通过 peer 提供。
- 必须先在 GitHub 建好 Release 并上传三个 `.tgz`，再在宿主安装依赖（apollocloud 用 `npm install`），否则 URL 404。
- 宿主安装后只需在应用代码里 `import { ApolloMapViewer } from '@apollo-map-studio/viewer'`
  / `import { ScenarioEditor } from '@apollo-map-studio/scenario-editor'` 并导入 `style.css`
  （类型可从对应包或 `@apollo-map-studio/core` 导入）。apollocloud 的锁文件会固定 tarball
  的完整性哈希，升级即改 URL 后重新安装更新锁文件。

## 发版流程

构建只能在 develop 构建机（`${BUILD_HOST}`）上做，不要在 Mac 上跑 pnpm/npm。
下文命令中的 `${BUILD_USER}` / `${BUILD_HOST}` 请按实际环境设置，例如：
`export BUILD_USER=<user> BUILD_HOST=<build-host>`。

1. 确认三个包的 `packages/core/package.json`、`packages/viewer/package.json`、
   `packages/scenario-editor/package.json` 版本号与本次 tag 匹配（见下节「版本与 tag 联动」）。
2. 在 develop 上构建三个包：

   ```bash
   ssh -i ~/.ssh/id_ed25519 ${BUILD_USER}@${BUILD_HOST} \
     'bash -lc "cd ~/apollo-map-studio && pnpm install --frozen-lockfile && pnpm --filter @apollo-map-studio/core build && pnpm --filter @apollo-map-studio/viewer build && pnpm --filter @apollo-map-studio/scenario-editor build"'
   ```

3. 在 develop 上打包（脚本会再按顺序执行三个 build，然后校验 tarball 内容）：

   ```bash
   ssh -i ~/.ssh/id_ed25519 ${BUILD_USER}@${BUILD_HOST} \
     'bash -lc "cd ~/apollo-map-studio && node scripts/pack-map-packages.mjs"'
   ```

   产物在 `dist-packages/`：

   - `dist-packages/apollo-map-studio-core-0.3.1.tgz`
   - `dist-packages/apollo-map-studio-viewer-0.3.1.tgz`
   - `dist-packages/apollo-map-studio-scenario-editor-0.3.1.tgz`

   脚本会清掉 `dist-packages/` 里旧的 `.tgz`，打印每个产物的绝对路径与 `sha256`，
   并检查 tarball 内确有 `package/dist/index.js`、`package/dist/index.d.ts`（scenario-editor 还要
   `package/dist/style.css` 与 `package/dist/assets/`）、无 `src/` / `node_modules/`、无残留
   `workspace:` 引用、viewer 的 core 依赖与任何 workspace 运行依赖为预期 URL。
   可选参数：
   - `--no-build`：跳过构建，直接用已有 `dist/` 打包；
   - `--tag <tag>` 或环境变量 `PACKAGE_RELEASE_TAG`：Release tag，默认 `packages-v0.3.1`；
   - 环境变量 `PACKAGE_REPO`：GitHub `owner/repo`，默认 `SakuraPuare/apollo-map-studio`。

4. 把 `dist-packages/*.tgz` 从 develop 拷到本机（或直接在能访问 GitHub 的机器上执行）：

   ```bash
   scp -i ~/.ssh/id_ed25519 \
     '${BUILD_USER}@${BUILD_HOST}:~/apollo-map-studio/dist-packages/*.tgz' \
     ./dist-packages/
   ```

5. 创建 Release 并上传附件（本机 `gh` 已登录时）：

   ```bash
   gh release create packages-v0.3.1 \
     dist-packages/apollo-map-studio-core-0.3.1.tgz \
     dist-packages/apollo-map-studio-viewer-0.3.1.tgz \
     dist-packages/apollo-map-studio-scenario-editor-0.3.1.tgz \
     --repo SakuraPuare/apollo-map-studio \
     --title "Map packages v0.3.1" \
     --notes "apollo-map-studio core/viewer/scenario-editor packages v0.3.1"
   ```

   Release 已存在、只需补传或替换同一版本的附件：

   ```bash
   gh release upload packages-v0.3.1 \
     dist-packages/apollo-map-studio-core-0.3.1.tgz \
     dist-packages/apollo-map-studio-viewer-0.3.1.tgz \
     dist-packages/apollo-map-studio-scenario-editor-0.3.1.tgz \
     --repo SakuraPuare/apollo-map-studio --clobber
   ```

6. 用 Web 端或直链验证三个附件可下载、`sha256` 与步骤 3 输出一致；然后在 apollocloud
   更新依赖 URL、`npm install`，确认锁文件指向新 tarball 且地图查看/场景编辑页正常。

## 版本与 tag 联动

- **三个包的版本号必须一起 bump，并与 tag、URL 同步修改**：tag 名（如 `packages-v0.1.2` →
  `packages-v0.3.1`）和 tarball 文件名（`<包名>-<版本>.tgz`）同时出现在 Release URL 里；
  viewer 内部指向 core 的 URL 还依赖 core 的版本号（由 `packages/core/package.json` 读取）。
  只改 tag 不改版本、或只改一个包版本，都会让 URL 指向不存在的附件。
- 建议发版步骤：同时把 `packages/core/package.json`、`packages/viewer/package.json` 与
  `packages/scenario-editor/package.json` 的 `version` 改为新版本（如 `0.3.1`）→ 在 develop
  打包时用 `--tag packages-v0.3.1`（或设 `PACKAGE_RELEASE_TAG=packages-v0.3.1`）→
  创建同名 Release 并上传 → 把 apollocloud 里 tarball URL 同步改成 `packages-v0.3.1` 与
  `-0.3.1.tgz` → 重新安装并提交锁文件。
- 已发布的版本号 + tag 视为不可变：修复或变更请发新版本，不要复用旧 URL 覆盖附件
  （`--clobber` 仅用于新版本发布过程中补传/重传尚未被宿主锁定的附件）。
- 验证包契约是否变化：宿主断言 `data-testid="apollo-map-*"` / `data-testid="apollo-scenario-editor"`
  与组件 props 时，以新版本实际运行 apollocloud 前端测试为准。
