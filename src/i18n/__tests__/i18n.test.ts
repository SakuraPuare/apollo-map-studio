import { afterEach, describe, expect, it } from 'vitest';
import { getLocale, setLocale, t, translate } from '@/i18n';
import { en, zhCN } from '@/i18n/messages';

afterEach(() => {
  setLocale('en');
});

describe('i18n catalogs', () => {
  it('keeps English and Chinese key sets identical with non-empty values', () => {
    expect(Object.keys(zhCN).toSorted()).toEqual(Object.keys(en).toSorted());
    for (const key of Object.keys(en) as Array<keyof typeof en>) {
      expect(en[key].length, `en:${key}`).toBeGreaterThan(0);
      expect(zhCN[key].length, `zh-CN:${key}`).toBeGreaterThan(0);
    }
  });

  it('interpolates named placeholders through i18next', () => {
    expect(
      translate('en', 'scenario.editor.fieldCount', { count: 3, path: '$.scenario.road' }),
    ).toBe('3 fields · $.scenario.road');
    expect(translate('zh-CN', 'layout.search.matchMany', { count: 2 })).toBe('2 个匹配');
  });

  it('translates by explicit locale and updates active locale for t()', () => {
    expect(translate('en', 'common.close')).toBe('Close');
    expect(translate('zh-CN', 'common.close')).toBe('关闭');

    setLocale('zh-CN');
    expect(getLocale()).toBe('zh-CN');
    expect(t('common.cancel')).toBe('取消');

    setLocale('en');
    expect(getLocale()).toBe('en');
    expect(t('common.cancel')).toBe('Cancel');
  });
});
