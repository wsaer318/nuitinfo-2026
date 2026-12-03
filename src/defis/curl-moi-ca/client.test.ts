import { expect, test } from 'vitest';
import { estTerminal } from './client.ts';

test('curl est reconnu comme un terminal', () => {
  expect(estTerminal('*/*', 'curl/8.4.0')).toBe(true);
});

test('un navigateur qui demande une page n’est pas un terminal', () => {
  expect(estTerminal('text/html,application/xhtml+xml', 'Mozilla/5.0')).toBe(false);
});

test('un fetch du navigateur n’est pas un terminal', () => {
  expect(estTerminal('*/*', 'Mozilla/5.0')).toBe(false);
});

test('une requête sans en-têtes est traitée comme un terminal', () => {
  expect(estTerminal(undefined, undefined)).toBe(true);
});
