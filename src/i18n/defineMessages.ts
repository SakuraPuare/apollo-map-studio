export interface MessagePair<T extends Record<string, string>> {
  en: T;
  'zh-CN': { [K in keyof T]: string };
}

/**
 * Declare one English/Simplified-Chinese message fragment. The mapped
 * second parameter makes a missing Chinese key a compile-time error.
 */
export function defineMessages<const T extends Record<string, string>>(
  en: T,
  zhCN: { [K in keyof T]: string },
): MessagePair<T> {
  return { en, 'zh-CN': zhCN };
}
