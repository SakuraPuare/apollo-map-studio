/**
 * 场景展示标题：优先 descriptionEnTokens / descriptionEn，再回退文件名
 * （raw.id 在 Apollo 导出里常是数据库 id，可读性差，不用于展示）。
 */
export function scenarioDisplayTitle(raw: Record<string, unknown>, filename: string): string {
  if (Array.isArray(raw.descriptionEnTokens)) {
    const token = raw.descriptionEnTokens.find(
      (item): item is string => typeof item === 'string' && item.trim() !== '',
    );
    if (token) return token.trim();
  }
  if (typeof raw.descriptionEn === 'string' && raw.descriptionEn.trim() !== '') {
    return raw.descriptionEn.trim();
  }
  return filename;
}
