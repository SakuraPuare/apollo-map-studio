import { defineMessages } from '../defineMessages';

export const editorMessages = defineMessages(
  {
    'editor.mapIO.task.importApollo': 'Importing Apollo map',
    'editor.mapIO.task.importOpenDrive': 'Importing OpenDRIVE map',
    'editor.mapIO.task.exportSim': 'Exporting sim_map',
    'editor.mapIO.task.exportRouting': 'Exporting routing_map',
    'editor.mapIO.task.exportApollo': 'Exporting Apollo map',
    'editor.mapIO.error.importFailed': 'Import failed: {message}',
    'editor.mapIO.error.unsupportedFile':
      'Unsupported file: {filename}. Use an Apollo .bin/.txt/.pb.txt or OpenDRIVE .xodr map.',
    'editor.mapIO.error.exportFailed': 'Export failed: {message}',
    'editor.mapIO.error.nothingToExport':
      'Nothing to export - draw or import Apollo map elements first.',
    'editor.mapIO.error.noMapForProjection': 'Import a map before switching its projection.',
    'editor.mapIO.error.invalidProjection': 'Invalid projection: {message}',
    'editor.mapIO.error.switchProjectionFailed': 'Switch projection failed: {message}',
    'editor.coldSync.rendering': 'Rendering map layers',
    'editor.coldSync.entityCount': '{count} entities',
    'editor.license.loadingReason': 'License state is loading.',
    'editor.license.readFailed': 'Failed to read license state.',
    'editor.webLicense.reason.trialExpired':
      'Web trial expired. Activate this browser session to keep editing.',
    'editor.webLicense.reason.trialManaged': 'Web trial is managed locally in this browser.',
    'editor.webLicense.reason.licenseExpired': 'Web license expired. Renew to continue editing.',
    'editor.webLicense.reason.licenseActivated': 'Web license activated for this browser.',
    'editor.webLicense.error.endpointMissing':
      'Web activation endpoint is not configured. Set VITE_AMS_WEB_LICENSE_ENDPOINT.',
    'editor.webLicense.error.requestFailed': 'Activation request failed: {message}',
    'editor.webLicense.error.serverStatus': 'Activation server returned {status}.',
    'editor.webLicense.error.invalidResponse': 'Activation server returned an invalid response.',
    'editor.webLicense.error.invalidJson': 'Activation server returned invalid JSON.',
    'editor.webLicense.error.activationFailed': 'Activation failed.',
    'editor.webLicense.error.persistFailed':
      'Could not persist the web license in browser storage.',
  },
  {
    'editor.mapIO.task.importApollo': '正在导入 Apollo 地图',
    'editor.mapIO.task.importOpenDrive': '正在导入 OpenDRIVE 地图',
    'editor.mapIO.task.exportSim': '正在导出 sim_map',
    'editor.mapIO.task.exportRouting': '正在导出 routing_map',
    'editor.mapIO.task.exportApollo': '正在导出 Apollo 地图',
    'editor.mapIO.error.importFailed': '导入失败：{message}',
    'editor.mapIO.error.unsupportedFile':
      '不支持的文件：{filename}。请使用 Apollo .bin/.txt/.pb.txt 或 OpenDRIVE .xodr 地图。',
    'editor.mapIO.error.exportFailed': '导出失败：{message}',
    'editor.mapIO.error.nothingToExport': '没有可导出的内容，请先绘制或导入 Apollo 地图元素。',
    'editor.mapIO.error.noMapForProjection': '请先导入地图再切换投影。',
    'editor.mapIO.error.invalidProjection': '无效的投影：{message}',
    'editor.mapIO.error.switchProjectionFailed': '切换投影失败：{message}',
    'editor.coldSync.rendering': '正在渲染地图图层',
    'editor.coldSync.entityCount': '{count} 个实体',
    'editor.license.loadingReason': '正在读取许可证状态。',
    'editor.license.readFailed': '读取许可证状态失败。',
    'editor.webLicense.reason.trialExpired': '网页试用已过期。请激活此浏览器会话以继续编辑。',
    'editor.webLicense.reason.trialManaged': '网页试用由当前浏览器本地管理。',
    'editor.webLicense.reason.licenseExpired': '网页许可证已过期。请续期以继续编辑。',
    'editor.webLicense.reason.licenseActivated': '网页许可证已在此浏览器激活。',
    'editor.webLicense.error.endpointMissing':
      '未配置网页激活端点。请设置 VITE_AMS_WEB_LICENSE_ENDPOINT。',
    'editor.webLicense.error.requestFailed': '激活请求失败：{message}',
    'editor.webLicense.error.serverStatus': '激活服务器返回 {status}。',
    'editor.webLicense.error.invalidResponse': '激活服务器返回了无效响应。',
    'editor.webLicense.error.invalidJson': '激活服务器返回了无效的 JSON。',
    'editor.webLicense.error.activationFailed': '激活失败。',
    'editor.webLicense.error.persistFailed': '无法将网页许可证保存到浏览器存储。',
  },
);
