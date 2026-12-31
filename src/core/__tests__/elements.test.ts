import { describe, expect, it } from 'vitest';
import {
  ALL_DRAW_TOOLS,
  ELEMENT_MAP,
  MAP_ELEMENTS,
  elementColor,
  laneTypeColor,
  type MapElementType,
} from '../elements';
import {
  DRAWABLE_ELEMENT_DESCRIPTORS,
  ELEMENT_DESCRIPTORS,
  getElementDescriptor,
  isPolygonClosedElement,
} from '../elementDescriptors';

describe('MAP_ELEMENTS', () => {
  it('derives MAP_ELEMENTS from the drawable descriptors in draw order', () => {
    expect(DRAWABLE_ELEMENT_DESCRIPTORS.map((descriptor) => descriptor.type)).toEqual(
      MAP_ELEMENTS.map((element) => element.type),
    );
    expect(MAP_ELEMENTS).toHaveLength(
      ELEMENT_DESCRIPTORS.filter((descriptor) => descriptor.drawable).length,
    );

    for (const element of MAP_ELEMENTS) {
      const descriptor = getElementDescriptor(element.type);
      expect(descriptor?.drawable).toBe(true);
      if (!descriptor || !descriptor.drawable) {
        throw new Error(`Missing descriptor for ${element.type}`);
      }
      expect(element).toEqual({
        type: descriptor.type,
        labelKey: descriptor.labelKey,
        tools: descriptor.tools,
        defaultTool: descriptor.defaultTool,
        color: descriptor.color,
        geometry: descriptor.geometry,
        icon: descriptor.icon,
      });
    }

    for (const descriptor of ELEMENT_DESCRIPTORS) {
      if (descriptor.drawable) {
        expect(ELEMENT_MAP.get(descriptor.type)?.defaultTool).toBe(descriptor.defaultTool);
      } else {
        expect(MAP_ELEMENTS.map((element) => element.type as string)).not.toContain(
          descriptor.type,
        );
      }
    }
  });

  it('lets every polygon-shaped element draw rotated rectangles', () => {
    const polygonElements = MAP_ELEMENTS.filter((element) => element.geometry === 'polygon');

    for (const element of polygonElements) {
      expect(element.tools, `${element.type} should still support polygon drawing`).toContain(
        'drawPolygon',
      );
      expect(element.tools, `${element.type} should expose rotated rectangles`).toContain(
        'drawRotatedRect',
      );
    }
  });

  it('defaults line elements to drawPolyline while keeping drawBezier available', () => {
    for (const type of ['signal', 'stopSign', 'yieldSign', 'speedBump', 'barrierGate'] as const) {
      const element = ELEMENT_MAP.get(type)!;
      expect(element.tools).toContain('drawPolyline');
      expect(element.tools).toContain('drawBezier');
      expect(element.defaultTool).toBe('drawPolyline');
    }
  });

  it('declares the official polygon ring closure per element type', () => {
    for (const type of ['junction', 'pncJunction', 'crosswalk', 'clearArea', 'area'] as const) {
      expect(getElementDescriptor(type)).toMatchObject({ polygonClosed: true });
      expect(isPolygonClosedElement(type)).toBe(true);
    }
    expect(getElementDescriptor('parkingSpace')).toMatchObject({ polygonClosed: false });
    expect(isPolygonClosedElement('parkingSpace')).toBe(false);
    for (const element of MAP_ELEMENTS.filter((entry) => entry.geometry === 'polygon')) {
      expect(
        getElementDescriptor(element.type),
        `${element.type} must declare polygonClosed`,
      ).toHaveProperty('polygonClosed');
    }
  });

  it('registers every editable Apollo map element with a default tool and registry metadata', () => {
    const expectedOrder: MapElementType[] = [
      'lane',
      'junction',
      'pncJunction',
      'parkingSpace',
      'crosswalk',
      'signal',
      'stopSign',
      'speedBump',
      'yieldSign',
      'clearArea',
      'barrierGate',
      'area',
    ];

    expect(MAP_ELEMENTS.map((element) => element.type)).toEqual(expectedOrder);
    expect(ELEMENT_MAP.size).toBe(expectedOrder.length);

    for (const element of MAP_ELEMENTS) {
      expect(ELEMENT_MAP.get(element.type)).toBe(element);
      expect(element.tools).toContain(element.defaultTool);
      expect(element.labelKey).toBeTruthy();
      expect(element.color).toMatch(/^#/);
      expect(['function', 'object']).toContain(typeof element.icon);
      expect(element.icon).toBeTruthy();
      expect(elementColor(element.type)).toBe(element.color);
    }
    expect(elementColor('not-a-real-entity')).toBeUndefined();
  });

  it('defines the drawing tool palette used by the tool strip', () => {
    expect(ALL_DRAW_TOOLS).toEqual([
      { tool: 'drawPolyline', labelKey: 'elements.drawTool.drawPolyline', color: 'bg-sky-500' },
      { tool: 'drawBezier', labelKey: 'elements.drawTool.drawBezier', color: 'bg-pink-500' },
      { tool: 'drawArc', labelKey: 'elements.drawTool.drawArc', color: 'bg-amber-500' },
      {
        tool: 'drawRotatedRect',
        labelKey: 'elements.drawTool.drawRotatedRect',
        color: 'bg-red-500',
      },
      { tool: 'drawPolygon', labelKey: 'elements.drawTool.drawPolygon', color: 'bg-purple-500' },
    ]);
  });

  it('maps every Apollo lane type to its semantic render color and falls back to city driving', () => {
    expect(laneTypeColor('CITY_DRIVING')).toBe('#4a9eff');
    expect(laneTypeColor('BIKING')).toBe('#22cc44');
    expect(laneTypeColor('SIDEWALK')).toBe('#cfd4dc');
    expect(laneTypeColor('PARKING')).toBe('#7c5cbf');
    expect(laneTypeColor('SHOULDER')).toBe('#ffaa00');
    expect(laneTypeColor('SHARED')).toBe('#66aaff');
    expect(laneTypeColor('NONE')).toBe('#6b7280');
    expect(laneTypeColor(undefined)).toBe('#4a9eff');
    expect(laneTypeColor('UNKNOWN')).toBe('#4a9eff');
  });
});
