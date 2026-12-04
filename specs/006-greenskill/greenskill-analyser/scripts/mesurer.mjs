import { gzipSync } from "node:zlib";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const argumentsUtilisateurs = process.argv.slice(2);
const json = argumentsUtilisateurs.includes("--json");
const positions = argumentsUtilisateurs.filter((argument) => argument !== "--json");
const dossierSource = positions[0] ?? "src";
const dossierCompile = positions[1] ?? "dist/web/assets";

function fichiersSous(dossier, extensionAutorisee) {
  if (!existsSync(dossier) || !statSync(dossier).isDirectory()) return [];

  return readdirSync(dossier, { recursive: true })
    .map((nom) => String(nom))
    .filter((nom) => extensionAutorisee.some((extension) => nom.endsWith(extension)))
    .map((nom) => join(dossier, nom))
    .filter((chemin) => existsSync(chemin) && statSync(chemin).isFile());
}

const motifs = [
  ["objets créés", /new (Vector[234]|Color|Matrix4|Quaternion)\(/g],
  ["boucles de rendu", /requestAnimationFrame\(/g],
  ["minuteries", /set(Interval|Timeout)\(/g],
  ["écouteurs posés", /addEventListener\(/g],
  ["lectures de fichier", /readFile(Sync)?\(/g],
  ["appels réseau", /\bfetch\(/g],
];

const poids = [];
let totalOctets = 0;
let totalGzip = 0;

if (existsSync(dossierCompile) && statSync(dossierCompile).isDirectory()) {
  for (const chemin of fichiersSous(dossierCompile, [".js", ".css"])) {
    const contenu = readFileSync(chemin);
    const octets = contenu.length;
    const gzippes = gzipSync(contenu).length;
    poids.push({ fichier: relative(".", chemin).replaceAll("\\", "/"), octets, gzippes });
    totalOctets += octets;
    totalGzip += gzippes;
  }
  poids.sort((a, b) => b.octets - a.octets || a.fichier.localeCompare(b.fichier));
} else {
  poids.length = 0;
}

const occurrences = [];
const fichiersSource = fichiersSous(dossierSource, [".ts", ".tsx"])
  .filter((chemin) => !chemin.endsWith(".test.ts"));

for (const [nom, expression] of motifs) {
  const compteParFichier = [];
  let total = 0;

  for (const chemin of fichiersSource) {
    const contenu = readFileSync(chemin, "utf8");
    const correspondances = contenu.match(new RegExp(expression.source, "g"));
    const nombre = correspondances?.length ?? 0;
    total += nombre;
    if (nombre > 0) {
      compteParFichier.push({
        fichier: relative(".", chemin).replaceAll("\\", "/"),
        nombre,
      });
    }
  }

  compteParFichier.sort((a, b) => b.nombre - a.nombre || a.fichier.localeCompare(b.fichier));
  occurrences.push({
    motif: nom,
    total,
    fichiers: compteParFichier.slice(0, 3),
  });
}

const mesure = {
  dossierSource,
  dossierCompile,
  poids,
  totalOctets,
  totalGzip,
  dossierCompileAbsent: !existsSync(dossierCompile) || !statSync(dossierCompile).isDirectory(),
  occurrences,
};

if (json) {
  process.stdout.write(`${JSON.stringify(mesure, null, 2)}\n`);
} else {
  const lignes = ["# Mesure GreenSkill", "", "## Poids des fichiers compilés", ""];

  if (mesure.dossierCompileAbsent) {
    lignes.push("Dossier compilé absent : lance « npm run build » d’abord.");
  } else if (poids.length === 0) {
    lignes.push("Aucun fichier `.js` ou `.css` trouvé.");
  } else {
    lignes.push("| Fichier | Octets | Gzip |");
    lignes.push("|---|---:|---:|");
    for (const fichier of poids) {
      lignes.push(`| ${fichier.fichier} | ${fichier.octets} | ${fichier.gzippes} |`);
    }
  }

  lignes.push("", `**Total octets** : ${totalOctets}`, `**Total gzip** : ${totalGzip}`, "");
  lignes.push("## Occurrences des motifs", "");
  lignes.push("| Motif | Occurrences | Trois fichiers les plus concernés |");
  lignes.push("|---|---:|---|");

  for (const motif of occurrences) {
    const fichiers = motif.fichiers.length
      ? motif.fichiers.map((item) => `${item.fichier} (${item.nombre})`).join(", ")
      : "aucun";
    lignes.push(`| ${motif.motif} | ${motif.total} | ${fichiers} |`);
  }

  process.stdout.write(`${lignes.join("\n")}\n`);
}
