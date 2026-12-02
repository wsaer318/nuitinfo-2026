// Remet en place, dans une copie neuve du dépôt, ce que git ne suit pas :
// le bac à sable et l'outillage Spec Kit. La constitution existante est conservée.
// Usage : npm run outils
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));

for (const dossier of ['missions/consignes', 'missions/retours', 'essais', 'kits']) {
  mkdirSync(`bac_a_sable/${dossier}`, { recursive: true });
}
console.log('Bac à sable prêt : bac_a_sable/ (missions, essais, kits).');

const scripts = process.platform === 'win32' ? 'ps' : 'sh';
const installation = spawnSync(
  `specify init --here --force --non-interactive --integration claude --script ${scripts} --extension git`,
  {
    shell: true,
    encoding: 'utf8',
    env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' },
  },
);

if (installation.status !== 0) {
  console.error('Spec Kit non installé : la commande « specify » a échoué ou est introuvable.');
  console.error(`${installation.stdout ?? ''}${installation.stderr ?? ''}`.trim().slice(-800));
  process.exit(1);
}
console.log('Spec Kit installé : .specify/ et .claude/skills/.');
