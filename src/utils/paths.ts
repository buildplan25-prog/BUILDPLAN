import type { AppRoute } from '../types/workout';

function readRawEnvBase(): string {
  return typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
    ? String(import.meta.env.BASE_URL)
    : '/';
}

/**
 * Returns the app's deployment base path with a leading and trailing slash
 * (e.g. "/" at root or "/BUILDPLAN/" on GitHub Pages project sites).
 */
export function getNormalizedBase(rawBase?: string): string {
  const value = (rawBase ?? readRawEnvBase()).trim();
  if (!value || value === '/' || value === '.' || value === './') {
    return '/';
  }
  const withLeading = value.startsWith('/') ? value : `/${value}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

/**
 * Resolves a public asset path against the active Vite base URL.
 * Preserves "./" when built with a relative base.
 */
export function withBasePath(assetPath: string, rawBase?: string): string {
  const raw = (rawBase ?? readRawEnvBase()).trim();
  const cleanAsset = assetPath.replace(/^\/+/, '');
  if (raw === '.' || raw === './') {
    return `./${cleanAsset}`;
  }
  const base = getNormalizedBase(raw);
  return `${base}${cleanAsset}`;
}

/**
 * Converts an internal AppRoute into a browser URL respecting the deployment base path.
 */
export function toAppHref(route: AppRoute, rawBase?: string): string {
  const base = getNormalizedBase(rawBase);
  if (base === '/') return route;
  return `${base.replace(/\/$/, '')}${route}`;
}

/**
 * Parses a browser pathname into an AppRoute, stripping any deployment base prefix first.
 */
export function parseAppRoute(pathname: string, rawBase?: string): AppRoute {
  const base = getNormalizedBase(rawBase);
  let relative = pathname;
  if (base !== '/') {
    const baseNoTrail = base.replace(/\/$/, '');
    if (relative === baseNoTrail || relative === base) {
      relative = '/';
    } else if (relative.startsWith(base)) {
      relative = `/${relative.slice(base.length)}`;
    }
  }
  const clean = relative.replace(/\/+$/, '') || '/';
  if (clean === '/timer' || clean.endsWith('/timer')) return '/timer';
  if (clean === '/habits' || clean.endsWith('/habits')) return '/habits';
  if (clean === '/routine' || clean.endsWith('/routine')) return '/routine';
  if (clean === '/leaderboard' || clean.endsWith('/leaderboard')) return '/leaderboard';
  return '/calendar';
}

/**
 * True when pathname points at the root of the deployed app (e.g. "/" or "/BUILDPLAN/").
 */
export function isBaseRootPathname(pathname: string, rawBase?: string): boolean {
  const base = getNormalizedBase(rawBase);
  if (base === '/') {
    return pathname === '' || pathname === '/';
  }
  const baseNoTrail = base.replace(/\/$/, '');
  return pathname === '' || pathname === '/' || pathname === baseNoTrail || pathname === base;
}
