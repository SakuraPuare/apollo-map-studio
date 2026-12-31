/**
 * 将 lucide-react SVG 组件栅格化注册到 MapLibre。
 *
 * 底层逻辑：
 *   MapLibre symbol 层在 WebGL canvas 里渲染，React DOM 进不去。
 *   要在地图上用 lucide-react，必须先 SVG → ImageData → map.addImage()。
 *
 * 注册的图标 id（与 GeoJSON feature 的 `icon` 属性一一对应）：
 *   icon-parking  → SquareParking （车位 🅿️）
 *   icon-signal   → TrafficCone   （信号灯 🚦）
 *   icon-barrier  → Construction  （道闸 🚧）
 *   icon-stop     → OctagonX      （停车标志 🛑）
 *   icon-yield    → Triangle      （让行标志 🔻）
 *   icon-speed-bump → TriangleAlert （减速带 ⚠️）
 */
import type { ReactElement } from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  Construction,
  OctagonX,
  SquareParking,
  TrafficCone,
  Triangle,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';

const ICON_PX = 64;
const ICON_COLOR = '#ffffff';

const REGISTRY: Record<string, LucideIcon> = {
  'icon-parking': SquareParking,
  'icon-signal': TrafficCone,
  'icon-barrier': Construction,
  'icon-stop': OctagonX,
  'icon-yield': Triangle,
  'icon-speed-bump': TriangleAlert,
};

export const MAP_ICON_PX = ICON_PX;
interface MapIconRegistry {
  hasImage(id: string): boolean;
  addImage(id: string, image: ImageData): unknown;
}

/**
 * 把 lucide-react 组件渲染成 ImageData。
 * 走 SVG-blob → HTMLImageElement → Canvas 路径，依赖 DOM/Canvas，
 * 因此只能在浏览器主线程调用（不是 worker）。
 */
async function rasterize(Icon: LucideIcon): Promise<ImageData> {
  const node: ReactElement = createElement(Icon, { size: ICON_PX, color: ICON_COLOR });
  const inner = renderToStaticMarkup(node);
  // 兜底补齐缺失的 xmlns（lucide-react 默认已带），以便 Image 能加载
  const svg = inner.includes('xmlns=')
    ? inner
    : inner.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');

  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image(ICON_PX, ICON_PX);
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('icon svg load failed'));
      i.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = ICON_PX;
    canvas.height = ICON_PX;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2d context unavailable');
    ctx.clearRect(0, 0, ICON_PX, ICON_PX);
    ctx.drawImage(img, 0, 0, ICON_PX, ICON_PX);
    return ctx.getImageData(0, 0, ICON_PX, ICON_PX);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function mapHasImage(map: MapIconRegistry, id: string): boolean | null {
  try {
    return map.hasImage(id);
  } catch {
    // MapLibre throws if the style is already torn down during reload/unmount.
    return null;
  }
}

/**
 * 批量把 REGISTRY 里的 icon 注册到 map。已存在的会跳过。
 * 失败的图标不阻塞其他图标注册（错误打到 console）。
 */
export async function registerMapIcons(map: MapIconRegistry): Promise<void> {
  const entries = Object.entries(REGISTRY).filter(([id]) => mapHasImage(map, id) === false);
  const results = await Promise.all(
    entries.map(([id, Icon]) =>
      rasterize(Icon).catch((err) => {
        console.error(`[mapIcons] failed to rasterize "${id}":`, err);
        return null;
      }),
    ),
  );
  for (let i = 0; i < entries.length; i++) {
    const [id] = entries[i]!;
    const data = results[i];
    if (!data) continue;
    const alreadyRegistered = mapHasImage(map, id);
    if (alreadyRegistered === false) {
      try {
        map.addImage(id, data);
      } catch {
        // Ignore late registration after the map style has been disposed.
      }
    }
  }
}
