import { expect, test } from 'vitest';
import { deciderRavivage } from './ravivage.ts';

test('les refus sont prioritaires et les limites de dix minutes et trente visites sont exactes', () => {
  const cas = { connu: true, dernierDeLaSession: 0, acceptesDansLaMinute: 30, maintenant: 599_999 };
  expect(deciderRavivage({ ...cas, connu: false })).toBe('inconnu');
  expect(deciderRavivage(cas)).toBe('repete');
  expect(deciderRavivage({ ...cas, maintenant: 600_000 })).toBe('sature');
  expect(deciderRavivage({ ...cas, maintenant: 600_000, acceptesDansLaMinute: 29 })).toBe(
    'accepte',
  );
  expect(deciderRavivage({ ...cas, dernierDeLaSession: undefined, acceptesDansLaMinute: 29 })).toBe(
    'accepte',
  );
});
