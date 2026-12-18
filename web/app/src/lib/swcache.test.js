// The service worker's rules (public/swcache.js, imported by public/sw.js as it is served)
import { test, expect } from 'vitest';
import { cacheName, shouldCache, isOurs } from '../../public/swcache.js';

test('cache_name_follows_build', () => {
  expect(cacheName('abc123')).toBe('fpvdroid-abc123');
  expect(cacheName('abc123')).not.toBe(cacheName('def456'));
});

test('only_same_origin_get_cached', () => {
  const origin = 'https://example.github.io';
  expect(shouldCache({ url: 'https://example.github.io/fpvdroid/assets/index.js', method: 'GET' }, origin)).toBe(true);
  expect(shouldCache({ url: 'https://zadig.akeo.ie/', method: 'GET' }, origin)).toBe(false);
  expect(shouldCache({ url: 'https://example.github.io/fpvdroid/x', method: 'POST' }, origin)).toBe(false);
});

test('old_caches_are_ours_to_delete_others_are_not', () => {
  expect(isOurs('fpvdroid-old1')).toBe(true);
  expect(isOurs('some-other-app')).toBe(false);
});

test('old_caches_kept_while_another_window_runs_them', async () => {
  const { cachesToDelete } = await import('../../public/swcache.js');
  const keys = ['fpvdroid-a', 'fpvdroid-b', 'other'];
  // the new build's own page and an old tab: the old tab still loads its fonts and OSD font from fpvdroid-a
  expect(cachesToDelete(keys, 'fpvdroid-b', 2)).toEqual([]);
  // only the new page (or none): the old copies go
  expect(cachesToDelete(keys, 'fpvdroid-b', 1)).toEqual(['fpvdroid-a']);
  expect(cachesToDelete(keys, 'fpvdroid-b', 0)).toEqual(['fpvdroid-a']);
});
