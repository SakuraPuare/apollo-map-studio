import { describe, expect, it } from 'vitest';
import {
  TOP_LEVEL_ENTITY_TYPES,
  getEntityColor,
  getEntityEntry,
  getEntityIcon,
  getEntityLabel,
  getEntityPluralLabel,
} from '../entityRegistry';
import { t } from '@/i18n';
import { ELEMENT_DESCRIPTORS, getElementDescriptor } from '../elementDescriptors';

describe('entityRegistry', () => {
  it('derives every registry entry from the element descriptor table', () => {
    for (const descriptor of ELEMENT_DESCRIPTORS) {
      expect(getElementDescriptor(descriptor.type)).toBe(descriptor);
      expect(getEntityEntry(descriptor.type)).toMatchObject({
        type: descriptor.type,
        labelKey: descriptor.labelKey,
        pluralLabelKey: descriptor.pluralLabelKey,
        icon: descriptor.icon,
        color: descriptor.color,
        topLevelOrder: descriptor.topLevelOrder,
      });
      expect(getEntityIcon(descriptor.type)).toBe(descriptor.icon);
      expect(getEntityLabel(descriptor.type)).toBe(t(descriptor.labelKey));
      expect(getEntityPluralLabel(descriptor.type)).toBe(t(descriptor.pluralLabelKey));
      expect(getEntityColor(descriptor.type)).toBe(descriptor.color);
    }

    expect(TOP_LEVEL_ENTITY_TYPES).toEqual(
      ELEMENT_DESCRIPTORS.toSorted((a, b) => a.topLevelOrder - b.topLevelOrder).map(
        (descriptor) => descriptor.type,
      ),
    );
    expect(getElementDescriptor('not-a-real-entity')).toBeUndefined();
  });

  it('keeps top-level entity types in UI ordering', () => {
    expect(TOP_LEVEL_ENTITY_TYPES).toEqual([
      'road',
      'junction',
      'lane',
      'signal',
      'crosswalk',
      'stopSign',
      'yieldSign',
      'speedBump',
      'clearArea',
      'parkingSpace',
      'parkingLot',
      'pncJunction',
      'rsu',
      'area',
      'barrierGate',
      'overlap',
      'speedControl',
      'polyline',
      'bezier',
      'arc',
      'rect',
      'polygon',
      'catmullRom',
    ]);
  });

  it('resolves registered entity metadata', () => {
    expect(getElementDescriptor('lane')).toMatchObject({ type: 'lane', color: '#4a9eff' });
    expect(getEntityEntry('lane')).toMatchObject({
      type: 'lane',
      labelKey: 'elements.lane.label',
      pluralLabelKey: 'elements.lane.plural',
      color: '#4a9eff',
    });
    expect(getEntityIcon('lane')).toBe(getEntityEntry('lane')!.icon);
    expect(getEntityLabel('parkingSpace')).toBe('Parking Space');
    expect(getEntityPluralLabel('parkingSpace')).toBe('Parking Spaces');
    expect(getEntityColor('parkingSpace')).toBe('#7c5cbf');
  });

  it('falls back safely for unknown entity types', () => {
    const fallbackIcon = getEntityIcon('not-a-real-entity');

    expect(getEntityEntry('not-a-real-entity')).toBeUndefined();
    expect(['function', 'object']).toContain(typeof fallbackIcon);
    expect(fallbackIcon).toBeTruthy();
    expect(getEntityLabel('not-a-real-entity')).toBe('not-a-real-entity');
    expect(getEntityPluralLabel('not-a-real-entity')).toBe('not-a-real-entity');
    expect(getEntityColor('not-a-real-entity')).toBeUndefined();
  });
});
