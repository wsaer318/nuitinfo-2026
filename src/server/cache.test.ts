import { expect, test } from 'vitest';
import { politiqueCache } from './cache.ts';

test('les fichiers à empreinte se gardent, la page se revalide', () => {
  expect(politiqueCache('/assets/index-DnSre80U.js')).toBe('public, max-age=31536000, immutable');
  expect(politiqueCache('/')).toBe('no-cache');
  expect(politiqueCache('/salles/soigner')).toBe('no-cache');
  expect(politiqueCache('/index.html')).toBe('no-cache');
  expect(politiqueCache('/favicon.svg')).toBe('no-cache');
});
