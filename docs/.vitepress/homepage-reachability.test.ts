import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { UserConfig } from 'vitepress';
import docsConfig from './config';

const DOCS_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IGNORED_TOP_LEVEL_DIRS = new Set(['.vitepress', 'public']);

type NavItem = {
  link?: string;
  items?: NavItem[];
};

type ThemeConfigWithNav = {
  nav?: NavItem[];
  sidebar?: Record<string, unknown>;
};

type DocsConfig = UserConfig & {
  locales?: {
    root?: { themeConfig?: ThemeConfigWithNav };
    en?: { themeConfig?: ThemeConfigWithNav };
  };
};

interface DocPage {
  /** Docs-root-relative POSIX path, e.g. `guide/getting-started.md`. */
  file: string;
  /** Canonical site path, e.g. `/guide/getting-started` or `/guide/`. */
  route: string;
  locale: 'root' | 'en';
}

function collectMarkdownFiles(dir: string, prefix = ''): string[] {
  const files: string[] = [];

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!prefix && IGNORED_TOP_LEVEL_DIRS.has(entry.name)) continue;

    const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;

    if (entry.isDirectory()) {
      files.push(...collectMarkdownFiles(path.join(dir, entry.name), relativePath));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      files.push(relativePath);
    }
  }

  return files;
}

function routeForDocFile(file: string): string {
  if (file === 'index.md') return '/';
  if (file.endsWith('/index.md')) return `/${file.slice(0, -'index.md'.length)}`;
  return `/${file.slice(0, -'.md'.length)}`;
}

function createDocPages(): DocPage[] {
  return collectMarkdownFiles(DOCS_ROOT)
    .sort()
    .map((file) => ({
      file,
      route: routeForDocFile(file),
      locale: file === 'en/index.md' || file.startsWith('en/') ? 'en' : 'root',
    }));
}

function normalizeRouteSegments(value: string): string {
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    // Keep the raw value when it does not contain valid percent-encoding.
  }

  const normalized = path.posix.normalize(decoded);

  if (normalized === '.' || normalized === '') return '/';
  return normalized.startsWith('/') ? normalized : `/${normalized}`;
}

function routeFromRelativeFile(sourceFile: string, target: string): string {
  const sourceDir = path.posix.dirname(sourceFile);
  const joined = sourceDir === '.' ? target : path.posix.join(sourceDir, target);
  return normalizeRouteSegments(`/${joined}`);
}

function stripRouteNoise(rawTarget: string): string {
  const withoutHash = rawTarget.split('#')[0] ?? '';
  return (withoutHash.split('?')[0] ?? '').trim();
}

function createRouteIndex(pages: DocPage[]): Map<string, DocPage> {
  const byRoute = new Map<string, DocPage>();

  for (const page of pages) {
    byRoute.set(page.route, page);
  }

  return byRoute;
}

function resolveRoute(
  rawTarget: string,
  sourceFile: string,
  routeIndex: Map<string, DocPage>,
): DocPage | undefined {
  const target = stripRouteNoise(rawTarget);
  if (!target) return undefined;
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(target)) return undefined;
  if (target.startsWith('#')) return undefined;

  const rawRoute = target.startsWith('/')
    ? normalizeRouteSegments(target)
    : routeFromRelativeFile(sourceFile, target);

  const candidates: string[] = [rawRoute];

  if (rawRoute.endsWith('.md')) {
    candidates.unshift(routeForDocFile(rawRoute.slice(1)));
  }

  if (rawRoute.endsWith('/index')) {
    candidates.push(`${rawRoute.slice(0, -'index'.length)}`);
  }

  if (rawRoute.endsWith('/index.md')) {
    candidates.push(`${rawRoute.slice(0, -'index.md'.length)}`);
  }

  // VitePress maps `foo.md` to `/foo` and `foo/index.md` to `/foo/`. Only fall
  // back to the sibling form when the exact route does not exist.
  candidates.push(rawRoute.endsWith('/') ? rawRoute.slice(0, -1) : `${rawRoute}/`);

  for (const candidate of candidates) {
    const page = routeIndex.get(candidate);
    if (page) return page;
  }

  return undefined;
}

function extractFrontmatter(content: string): string {
  if (!content.startsWith('---\n')) return '';
  const end = content.indexOf('\n---', 4);
  if (end === -1) return '';
  return content.slice(4, end);
}

function extractLinksFromMarkdown(content: string): string[] {
  const links: string[] = [];
  const markdownLinkRe = /(!?)\[[^\]]*\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g;

  let match: RegExpExecArray | null;
  while ((match = markdownLinkRe.exec(content)) !== null) {
    if (match[1] === '!') continue;
    links.push(match[2] ?? '');
  }

  return links;
}

function extractFrontmatterLinks(content: string): string[] {
  const frontmatter = extractFrontmatter(content);
  if (!frontmatter) return [];

  const links: string[] = [];
  const linkRe = /^\s*link:\s*['"]?([^'"\s]+)['"]?\s*$/gm;

  let match: RegExpExecArray | null;
  while ((match = linkRe.exec(frontmatter)) !== null) {
    links.push(match[1] ?? '');
  }

  return links;
}

function extractOutboundLinks(content: string): string[] {
  return [...extractFrontmatterLinks(content), ...extractLinksFromMarkdown(content)];
}

function collectNavLinks(items: NavItem[] | undefined): string[] {
  if (!items) return [];

  const links: string[] = [];

  for (const item of items) {
    if (item.link) links.push(item.link);
    if (item.items) links.push(...collectNavLinks(item.items));
  }

  return links;
}

function collectSidebarLinks(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((entry) => collectSidebarLinks(entry));
  }

  if (!value || typeof value !== 'object') return [];

  const links: string[] = [];
  const record = value as Record<string, unknown>;

  if (typeof record.link === 'string') links.push(record.link);
  if (Array.isArray(record.items)) links.push(...collectSidebarLinks(record.items));

  return links;
}

function createLocaleReachability(
  pages: DocPage[],
  locale: 'root' | 'en',
  themeConfig: ThemeConfigWithNav | undefined,
  routeIndex: Map<string, DocPage>,
): { reachable: Set<string>; missing: DocPage[] } {
  const contentByFile = new Map<string, string>();

  const readContent = (file: string): string => {
    let content = contentByFile.get(file);
    if (content === undefined) {
      content = readFileSync(path.join(DOCS_ROOT, file), 'utf8');
      contentByFile.set(file, content);
    }
    return content;
  };

  const linksFromPage = (page: DocPage): string[] => extractOutboundLinks(readContent(page.file));

  const homepageFile = locale === 'en' ? 'en/index.md' : 'index.md';
  const homepage = pages.find((page) => page.file === homepageFile);
  if (!homepage) {
    throw new Error(`Missing locale homepage: ${homepageFile}`);
  }

  const queue: DocPage[] = [];
  const visit = (page: DocPage | undefined): void => {
    if (!page || queue.includes(page)) return;
    queue.push(page);
  };

  visit(homepage);

  const seedLinks = [
    ...collectNavLinks(themeConfig?.nav),
    ...Object.values(themeConfig?.sidebar ?? {}).flatMap((value) => collectSidebarLinks(value)),
  ];

  for (const link of seedLinks) {
    visit(resolveRoute(link, homepageFile, routeIndex));
  }

  const reachable = new Set<string>();
  for (let index = 0; index < queue.length; index += 1) {
    const page = queue[index];
    if (!page || reachable.has(page.file)) continue;
    reachable.add(page.file);

    for (const link of linksFromPage(page)) {
      visit(resolveRoute(link, page.file, routeIndex));
    }
  }

  const localePages = pages.filter((page) => page.locale === locale);
  const missing = localePages.filter((page) => !reachable.has(page.file));

  return { reachable, missing };
}

const REQUIRED_ZH_HOME_LINKS = [
  '/guide/',
  '/guide/getting-started',
  '/guide/reproduce-scenarios-from-blank',
  '/guide/draw-map-from-blank',
  '/guide/exact-retrace-and-verification',
  '/guide/map-downsampling-and-attributes',
  '/guide/operation-videos',
  '/guide/retrace-gallery',
  '/guide/shortcuts',
  '/architecture/',
  '/architecture/exact-retrace-pipeline',
  '/api/',
  '/api/components/map-attributes-dialog',
  '/api/core/toolbox-geometry-tools',
  '/reference/',
  '/reference/exact-map-cli',
  '/reference/retrace-scripts',
  '/recipes/',
  '/contributing/testing',
  '/audits/',
  '/design/',
  '/superpowers/',
];

const REQUIRED_EN_HOME_LINKS = [
  '/en/guide/',
  '/en/guide/getting-started',
  '/guide/reproduce-scenarios-from-blank',
  '/guide/draw-map-from-blank',
  '/en/guide/exact-retrace-and-verification',
  '/en/guide/map-downsampling-and-attributes',
  '/en/guide/operation-videos',
  '/guide/retrace-gallery',
  '/en/guide/shortcuts',
  '/en/architecture/',
  '/en/architecture/exact-retrace-pipeline',
  '/en/api/',
  '/en/api/components/map-attributes-dialog',
  '/en/api/core/toolbox-geometry-tools',
  '/en/reference/',
  '/en/reference/exact-map-cli',
  '/en/reference/retrace-scripts',
  '/en/recipes/',
  '/en/contributing/testing',
  '/en/audits/',
  '/en/design/',
  '/en/superpowers/',
];

function createHomepageTargetSet(rawLinks: string[]): Set<string> {
  const routes = new Set<string>();
  for (const link of rawLinks) {
    const target = stripRouteNoise(link);
    if (!target || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(target) || target.startsWith('#')) continue;
    const route = normalizeRouteSegments(target);
    routes.add(route);
    if (route.endsWith('/')) routes.add(route.slice(0, -1));
    else routes.add(`${route}/`);
  }
  return routes;
}

describe('docs homepage reachability', () => {
  it('reaches every non-public markdown page from its locale homepage, nav and sidebar', () => {
    const pages = createDocPages();
    const routeIndex = createRouteIndex(pages);
    const config = docsConfig as DocsConfig;

    const zh = createLocaleReachability(
      pages,
      'root',
      config.locales?.root?.themeConfig,
      routeIndex,
    );
    const en = createLocaleReachability(pages, 'en', config.locales?.en?.themeConfig, routeIndex);

    const missing = [...zh.missing, ...en.missing].map((page) => page.file);

    expect(missing, `Unreachable documentation pages:\n${missing.join('\n')}`).toEqual([]);
  });

  it('links all major documentation entry points from both homepages', () => {
    const zhHome = readFileSync(path.join(DOCS_ROOT, 'index.md'), 'utf8');
    const enHome = readFileSync(path.join(DOCS_ROOT, 'en/index.md'), 'utf8');

    const zhRoutes = createHomepageTargetSet(extractOutboundLinks(zhHome));
    const enRoutes = createHomepageTargetSet(extractOutboundLinks(enHome));

    expect(
      REQUIRED_ZH_HOME_LINKS.filter((link) => !zhRoutes.has(link) && !zhRoutes.has(`${link}/`)),
      'Missing zh homepage doc-map links',
    ).toEqual([]);

    expect(
      REQUIRED_EN_HOME_LINKS.filter((link) => !enRoutes.has(link) && !enRoutes.has(`${link}/`)),
      'Missing en homepage doc-map links',
    ).toEqual([]);
  });
});
