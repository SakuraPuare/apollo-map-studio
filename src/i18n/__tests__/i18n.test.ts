import { afterEach, describe, expect, it } from 'vitest';
import { interpolate, t, translate, useI18nStore } from '@/i18n';
import { en, zhCN } from '@/i18n/messages';

afterEach(() => {
  useI18nStore.setState({ locale: 'en' });
});

describe('i18n catalogs', () => {
  it('keeps English and Chinese key sets identical with non-empty values', () => {
    expect(Object.keys(zhCN).toSorted()).toEqual(Object.keys(en).toSorted());
    for (const key of Object.keys(en) as Array<keyof typeof en>) {
      expect(en[key].length, `en:${key}`).toBeGreaterThan(0);
      expect(zhCN[key].length, `zh-CN:${key}`).toBeGreaterThan(0);
    }
  });

  it('interpolates named placeholders and leaves unknown ones intact', () => {
    expect(interpolate('{count} of {total}', { count: 2, total: 5 })).toBe('2 of 5');
    expect(interpolate('{missing}', {})).toBe('{missing}');
    expect(interpolate('no params')).toBe('no params');
  });

  it('translates by explicit locale and updates active locale for t()', () => {
    expect(translate('en', 'common.close')).toBe('Close');
    expect(translate('zh-CN', 'common.close')).toBe('关闭');

    useI18nStore.setState({ locale: 'zh-CN' });
    expect(t('common.cancel')).toBe('取消');

    useI18nStore.setState({ locale: 'en' });
    expect(t('common.cancel')).toBe('Cancel');
  });
});
