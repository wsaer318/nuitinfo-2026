/** Vrai si la requête vient d'un terminal (curl, wget…) et non d'un navigateur. */
export function estTerminal(accept: string | undefined, agent: string | undefined): boolean {
  if ((accept ?? '').includes('text/html')) return false;
  return !(agent ?? '').includes('Mozilla');
}
