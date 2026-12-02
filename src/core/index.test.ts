import { expect, test } from 'vitest';
import { etat } from './index.ts';

test("l'état du projet porte un nom et un message", () => {
  const e = etat();
  expect(e.projet).not.toBe('');
  expect(e.message).not.toBe('');
});
