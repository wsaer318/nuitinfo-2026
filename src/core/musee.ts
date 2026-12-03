import { SALLES } from './catalogue/salles.ts';
import { SOUVENIRS } from './catalogue/souvenirs.ts';
import { plusMenaces } from './classement.ts';
import { situationDe } from './nettete.ts';
import { DUREE_REPETITION, deciderRavivage, MINUTE } from './ravivage.ts';
import type { Ecriture, Journal, Memoire, MemoireSouvenir, Musee, Visite } from './types.ts';

export function journalEnMemoire(initial: Ecriture[] = []): Journal {
  const ecritures = initial.map((ecriture) => ({ ...ecriture }));
  return {
    lire: () => ecritures.map((ecriture) => ({ ...ecriture })),
    ajouter: (ecriture) => {
      ecritures.push({ ...ecriture });
    },
  };
}

export function creerMusee(
  journal: Journal,
  options: { horloge?: () => number; ouvertLe?: number } = {},
): Musee {
  const horloge = options.horloge ?? Date.now;
  const ecritures = journal.lire();
  const ouverture = ecritures.find((ecriture) => ecriture.genre === 'ouverture');
  const ouvertLe = ouverture?.quand ?? options.ouvertLe ?? horloge();
  if (!ouverture) journal.ajouter({ genre: 'ouverture', quand: ouvertLe });

  const catalogue = new Map(SOUVENIRS.map((souvenir) => [souvenir.id, souvenir]));
  const releves = new Map<string, MemoireSouvenir>(
    SOUVENIRS.map(({ id }) => [id, { dernierRavivage: null, ravivages: 0 }]),
  );
  const registre: Visite[] = [];
  const engagements = new Map<string, number>();
  const recents = new Map<string, number>();
  let acceptes: number[] = [];
  let dernierRang = 0;

  function compter(visite: Visite): void {
    registre.push(visite);
    const releve = releves.get(visite.souvenir);
    if (releve) {
      releve.ravivages += 1;
      releve.dernierRavivage = visite.quand;
    }
  }

  function compterPromesse(id: string): void {
    engagements.set(id, (engagements.get(id) ?? 0) + 1);
  }

  for (const ecriture of ecritures) {
    if (ecriture.genre === 'visite') {
      const { id, souvenir, quand, provenance } = ecriture;
      compter({ id, souvenir, quand, provenance });
      // Une ligne perdue au milieu du journal peut laisser un trou dans la numérotation.
      if (/^v[1-9]\d*$/.test(id)) {
        const rang = Number(id.slice(1));
        if (Number.isSafeInteger(rang)) dernierRang = Math.max(dernierRang, rang);
      }
    } else if (ecriture.genre === 'promesse') {
      compterPromesse(ecriture.souvenir);
    }
  }

  function memoire(maintenant: number): Memoire {
    return {
      maintenant,
      ouvertLe,
      souvenirs: Object.fromEntries([...releves].map(([id, releve]) => [id, { ...releve }])),
    };
  }

  return {
    salles: SALLES,
    souvenirs: SOUVENIRS,
    souvenir: (id) => catalogue.get(id),
    memoire: () => memoire(horloge()),
    etat(id) {
      const souvenir = catalogue.get(id);
      if (!souvenir) return undefined;
      const maintenant = horloge();
      return situationDe(souvenir, memoire(maintenant), maintenant);
    },
    raviver(id, { session, provenance }) {
      const maintenant = horloge();
      const souvenir = catalogue.get(id);
      const cle = JSON.stringify([session, id]);
      for (const [cleRecente, quand] of recents) {
        if (maintenant - quand >= DUREE_REPETITION) recents.delete(cleRecente);
      }
      acceptes = acceptes.filter((quand) => maintenant - quand < MINUTE);
      const resultat = deciderRavivage({
        connu: souvenir !== undefined,
        dernierDeLaSession: recents.get(cle),
        acceptesDansLaMinute: acceptes.length,
        maintenant,
      });
      if (!souvenir) return { resultat };
      if (resultat !== 'accepte') {
        return { resultat, etat: situationDe(souvenir, memoire(maintenant), maintenant) };
      }

      const visite = { id: `v${dernierRang + 1}`, souvenir: id, quand: maintenant, provenance };
      journal.ajouter({ genre: 'visite', ...visite });
      dernierRang += 1;
      compter(visite);
      recents.set(cle, maintenant);
      acceptes.push(maintenant);
      return {
        resultat,
        visite: visite.id,
        etat: situationDe(souvenir, memoire(maintenant), maintenant),
      };
    },
    visites: (id) =>
      registre
        .filter((visite) => id === undefined || visite.souvenir === id)
        .map((visite) => ({ ...visite })),
    plusMenaces(n) {
      const maintenant = horloge();
      return plusMenaces(SOUVENIRS, memoire(maintenant), maintenant, n);
    },
    promettre(id) {
      if (!catalogue.has(id)) return false;
      journal.ajouter({ genre: 'promesse', souvenir: id, quand: horloge() });
      compterPromesse(id);
      return true;
    },
    promesses: () => Object.fromEntries(engagements),
  };
}
