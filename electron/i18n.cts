import { app } from 'electron';

export type ElectronLocale = 'en' | 'zh-CN';

export type ElectronMessageParams = Record<string, string | number>;

const enMessages = {
  'menu.file': 'File',
  'menu.importApollo': 'Import Apollo Map...',
  'menu.newScenario': 'New Scenario...',
  'menu.openScenario': 'Open Scenario...',
  'menu.exportScenario': 'Export Scenario',
  'menu.exportApolloBin': 'Export Apollo Map (.bin)',
  'menu.exportApolloText': 'Export Apollo Map (.txt)',
  'menu.settings': 'Settings',
  'menu.settingsEllipsis': 'Settings...',
  'menu.edit': 'Edit',
  'menu.undo': 'Undo',
  'menu.redo': 'Redo',
  'menu.deleteSelection': 'Delete Selection',
  'menu.defaultMode': 'Default (Pan)',
  'menu.connectLanes': 'Connect Lanes',
  'menu.boundaryBrush': 'Boundary Brush',
  'menu.view': 'View',
  'menu.resetLayout': 'Reset Layout',
  'menu.mapEditor': 'Map Editor',
  'menu.outline': 'Outline',
  'menu.layers': 'Layers',
  'menu.search': 'Search',
  'menu.inspector': 'Inspector',
  'menu.timeline': 'Timeline',
  'menu.toggleGrid': 'Toggle Grid',
  'menu.toggleSnap': 'Toggle Snap',
  'menu.commandPalette': 'Command Palette',
  'menu.window': 'Window',
  'menu.help': 'Help',
  'menu.helpDocumentation': 'Help Documentation',
  'menu.about': 'About Apollo Map Studio',
  'dialog.startFailedTitle': 'Apollo Map Studio failed to start',
  'dialog.helpOpenFailedTitle': 'Help documentation failed to open',
  'dialog.helpUnavailableTitle': 'Help documentation is unavailable',
  'dialog.helpUnavailableDetail':
    'The packaged VitePress documentation was not found. Run `pnpm build` or `pnpm docs:build` before opening Help in the desktop shell.',
  'window.helpTitle': 'Apollo Map Studio Help',
  'window.accessDeniedTitle': 'Access Denied',
} as const;

export type ElectronMessageKey = keyof typeof enMessages;

const zhCNMessages: Record<ElectronMessageKey, string> = {
  'menu.file': '文件',
  'menu.importApollo': '导入 Apollo 地图...',
  'menu.newScenario': '新建场景...',
  'menu.openScenario': '打开场景...',
  'menu.exportScenario': '导出场景',
  'menu.exportApolloBin': '导出 Apollo 地图 (.bin)',
  'menu.exportApolloText': '导出 Apollo 地图 (.txt)',
  'menu.settings': '设置',
  'menu.settingsEllipsis': '设置...',
  'menu.edit': '编辑',
  'menu.undo': '撤销',
  'menu.redo': '重做',
  'menu.deleteSelection': '删除所选',
  'menu.defaultMode': '默认（平移）',
  'menu.connectLanes': '连接车道',
  'menu.boundaryBrush': '边界画笔',
  'menu.view': '视图',
  'menu.resetLayout': '重置布局',
  'menu.mapEditor': '地图编辑器',
  'menu.outline': '大纲',
  'menu.layers': '图层',
  'menu.search': '搜索',
  'menu.inspector': '检查器',
  'menu.timeline': '时间轴',
  'menu.toggleGrid': '切换网格',
  'menu.toggleSnap': '切换吸附',
  'menu.commandPalette': '命令面板',
  'menu.window': '窗口',
  'menu.help': '帮助',
  'menu.helpDocumentation': '帮助文档',
  'menu.about': '关于 Apollo Map Studio',
  'dialog.startFailedTitle': 'Apollo Map Studio 启动失败',
  'dialog.helpOpenFailedTitle': '帮助文档打开失败',
  'dialog.helpUnavailableTitle': '帮助文档不可用',
  'dialog.helpUnavailableDetail':
    '未找到打包的 VitePress 文档。请在桌面端打开帮助前运行 `pnpm build` 或 `pnpm docs:build`。',
  'window.helpTitle': 'Apollo Map Studio 帮助',
  'window.accessDeniedTitle': '访问被拒绝',
};

const messages: Record<ElectronLocale, Record<ElectronMessageKey, string>> = {
  en: enMessages,
  'zh-CN': zhCNMessages,
};

let activeLocale: ElectronLocale | null = null;

export function isElectronLocale(value: unknown): value is ElectronLocale {
  return value === 'en' || value === 'zh-CN';
}

export function resolveElectronLocale(systemLocale: string | null | undefined): ElectronLocale {
  return typeof systemLocale === 'string' && systemLocale.trim().toLowerCase().startsWith('zh')
    ? 'zh-CN'
    : 'en';
}

function resolveSystemLocale(): ElectronLocale {
  try {
    return resolveElectronLocale(app.getLocale());
  } catch {
    return 'en';
  }
}

export function getElectronLocale(): ElectronLocale {
  activeLocale ??= resolveSystemLocale();
  return activeLocale;
}

export function setElectronLocale(locale: ElectronLocale): void {
  activeLocale = locale;
}

export function interpolateElectronMessage(
  template: string,
  params?: ElectronMessageParams,
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}

export function tr(key: ElectronMessageKey, params?: ElectronMessageParams): string {
  const template = messages[getElectronLocale()][key] ?? messages.en[key];
  return interpolateElectronMessage(template, params);
}
