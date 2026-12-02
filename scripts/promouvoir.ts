// Porte `dev` sur `main`, la branche mise en ligne.
// Usage : npm run promouvoir   (depuis `dev`, sans modification en attente)
//
// Le commit promu est exactement celui qui vient de passer `npm run check`.
// `main` est avancée sans changer de branche : en cas d'échec, on reste sur `dev`.
import { spawnSync } from 'node:child_process';

function git(...args: string[]): { ok: boolean; sortie: string } {
  const r = spawnSync('git', args, { encoding: 'utf8' });
  return { ok: r.status === 0, sortie: `${r.stdout}${r.stderr}`.trim() };
}

function abandonner(message: string): never {
  console.error(`Promotion annulée : ${message}`);
  process.exit(1);
}

const branche = git('rev-parse', '--abbrev-ref', 'HEAD').sortie;
if (branche !== 'dev') abandonner(`tu es sur « ${branche} », pas sur « dev ».`);

if (git('status', '--porcelain').sortie !== '') {
  abandonner('des modifications ne sont pas validées. Valide-les ou range-les avant.');
}

const commit = git('rev-parse', 'HEAD').sortie;

if (!git('merge-base', '--is-ancestor', 'main', commit).ok) {
  abandonner('« main » contient des commits absents de « dev ». Fusionne « main » dans « dev ».');
}

const verification = spawnSync('npm', ['run', 'check'], { stdio: 'inherit', shell: true });
if (verification.status !== 0) abandonner('« npm run check » échoue.');

if (git('status', '--porcelain').sortie !== '' || git('rev-parse', 'HEAD').sortie !== commit) {
  abandonner('le dépôt a changé pendant la vérification. Relance la commande.');
}

const avance = git('branch', '-f', 'main', commit);
if (!avance.ok) abandonner(avance.sortie);
console.log(`« main » est maintenant sur ${commit.slice(0, 7)}.`);

if (!git('remote', 'get-url', 'origin').ok) {
  console.warn("Aucun dépôt distant « origin » : rien n'est poussé, donc rien n'est en ligne.");
  process.exit(0);
}

const pousse = git('push', 'origin', 'dev', 'main');
if (!pousse.ok) abandonner(`« main » est avancée ici, mais la poussée a échoué.\n${pousse.sortie}`);
console.log('« dev » et « main » sont poussées. Vérifie le site en ligne.');
