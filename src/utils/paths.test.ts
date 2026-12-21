import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getNormalizedBase,
  isBaseRootPathname,
  parseAppRoute,
  toAppHref,
  withBasePath,
} from './paths';

test('getNormalizedBase normalizes root, relative, and repo subpaths', () => {
  assert.equal(getNormalizedBase('/'), '/');
  assert.equal(getNormalizedBase(''), '/');
  assert.equal(getNormalizedBase('./'), '/');
  assert.equal(getNormalizedBase('/BUILDPLAN'), '/BUILDPLAN/');
  assert.equal(getNormalizedBase('BUILDPLAN/'), '/BUILDPLAN/');
  assert.equal(getNormalizedBase('/BUILDPLAN/'), '/BUILDPLAN/');
});

test('withBasePath prefixes public assets without double slashes', () => {
  assert.equal(withBasePath('/pwa-192x192.png', '/'), '/pwa-192x192.png');
  assert.equal(withBasePath('assets/aistudio/logo.png', '/'), '/assets/aistudio/logo.png');
  assert.equal(withBasePath('/pwa-192x192.png', './'), './pwa-192x192.png');
  assert.equal(withBasePath('assets/aistudio/logo.png', './'), './assets/aistudio/logo.png');
  assert.equal(withBasePath('/pwa-192x192.png', '/BUILDPLAN/'), '/BUILDPLAN/pwa-192x192.png');
  assert.equal(
    withBasePath('assets/aistudio/logo.png', '/BUILDPLAN/'),
    '/BUILDPLAN/assets/aistudio/logo.png',
  );
});

test('toAppHref builds correct links at root and on GitHub Pages subpath', () => {
  assert.equal(toAppHref('/calendar', '/'), '/calendar');
  assert.equal(toAppHref('/leaderboard', '/'), '/leaderboard');
  assert.equal(toAppHref('/calendar', '/BUILDPLAN/'), '/BUILDPLAN/calendar');
  assert.equal(toAppHref('/leaderboard', '/BUILDPLAN/'), '/BUILDPLAN/leaderboard');
});

test('parseAppRoute strips deployment base prefix before matching routes', () => {
  assert.equal(parseAppRoute('/', '/'), '/calendar');
  assert.equal(parseAppRoute('/timer', '/'), '/timer');
  assert.equal(parseAppRoute('/leaderboard/', '/'), '/leaderboard');
  assert.equal(parseAppRoute('/BUILDPLAN', '/BUILDPLAN/'), '/calendar');
  assert.equal(parseAppRoute('/BUILDPLAN/', '/BUILDPLAN/'), '/calendar');
  assert.equal(parseAppRoute('/BUILDPLAN/habits', '/BUILDPLAN/'), '/habits');
  assert.equal(parseAppRoute('/BUILDPLAN/routine/', '/BUILDPLAN/'), '/routine');
  assert.equal(parseAppRoute('/BUILDPLAN/leaderboard', '/BUILDPLAN/'), '/leaderboard');
  assert.equal(parseAppRoute('/BUILDPLAN/unknown', '/BUILDPLAN/'), '/calendar');
});

test('isBaseRootPathname detects root on both root and subpath deployments', () => {
  assert.equal(isBaseRootPathname('/', '/'), true);
  assert.equal(isBaseRootPathname('/calendar', '/'), false);
  assert.equal(isBaseRootPathname('/BUILDPLAN', '/BUILDPLAN/'), true);
  assert.equal(isBaseRootPathname('/BUILDPLAN/', '/BUILDPLAN/'), true);
  assert.equal(isBaseRootPathname('/BUILDPLAN/timer', '/BUILDPLAN/'), false);
});
