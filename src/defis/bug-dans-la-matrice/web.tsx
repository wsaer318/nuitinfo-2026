import { type FormEvent, useState } from 'react';
import { SOUVENIRS } from '../../core/index.ts';
import { LienVue } from '../../web/transitions.tsx';
import type { DefiWeb } from '../types.ts';
import {
  CHAMPS,
  type Champ,
  INCOHERENCES,
  prochainIndice,
  progression,
  verifier,
} from './enquete.ts';
import './style.css';

const CLE_ENQUETE = 'remanence.enquete';

function lire(): number[] {
  try {
    const brut = JSON.parse(sessionStorage.getItem(CLE_ENQUETE) ?? '[]') as unknown;
    return Array.isArray(brut) ? brut.filter((x): x is number => typeof x === 'number') : [];
  } catch {
    return [];
  }
}

function enregistrer(trouvees: number[]) {
  try {
    sessionStorage.setItem(CLE_ENQUETE, JSON.stringify(trouvees));
  } catch {
    // Le stockage peut être refusé : l’enquête reste utilisable dans la page.
  }
}

function titreDuSouvenir(id: string): string {
  return SOUVENIRS.find((souvenir) => souvenir.id === id)?.titre ?? id;
}

function Page() {
  const futures = SOUVENIRS.filter((souvenir) => souvenir.annee >= 2027);
  const [souvenirId, setSouvenirId] = useState(futures[0]?.id ?? '');
  const [champ, setChamp] = useState<Champ>('cartel');
  const [trouvees, setTrouvees] = useState<number[]>(lire);
  const [message, setMessage] = useState('');
  const avancement = progression(trouvees);
  const [dejaTermineeAuChargement] = useState(avancement.finie);

  function libelleDuChoix(id: string, champChoisi: Champ): string {
    const souvenir = SOUVENIRS.find((element) => element.id === id);
    return `${souvenir?.annee ?? ''} — ${souvenir?.titre ?? id}, ${CHAMPS[champChoisi]}`;
  }

  function signaler(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const incoherence = verifier(souvenirId, champ);
    const debut = libelleDuChoix(souvenirId, champ);
    let texte = `${debut} : ce n'est pas ce détail-là.`;

    if (!incoherence) {
      setMessage('');
      requestAnimationFrame(() => setMessage(texte));
      return;
    }

    if (trouvees.includes(incoherence.numero)) {
      texte = `${debut} : vous l'aviez déjà repéré.`;
      setMessage('');
      requestAnimationFrame(() => setMessage(texte));
      return;
    }

    const nouvelles = [...trouvees, incoherence.numero];
    setTrouvees(nouvelles);
    enregistrer(nouvelles);
    const nouvelleProgression = progression(nouvelles);
    texte = nouvelleProgression.finie
      ? `${debut} : bien vu. ${incoherence.explication} Vous avez tout retrouvé. La mémoire de 2046 vous remercie.`
      : `${debut} : bien vu. ${incoherence.explication}`;
    setMessage('');
    requestAnimationFrame(() => setMessage(texte));
  }

  function donnerIndice() {
    const indice = prochainIndice(trouvees);
    const texte = indice ? `Indice : ${indice}` : 'Vous avez déjà retrouvé tous les détails.';
    setMessage('');
    requestAnimationFrame(() => setMessage(texte));
  }

  const trouveesDansOrdre = INCOHERENCES.filter((incoherence) =>
    trouvees.includes(incoherence.numero),
  );

  return (
    <section className="bug-enquete cadre" aria-labelledby="titre-enquete">
      <header className="bug-enquete__entete">
        <p className="surtitre">Défi</p>
        <h1 id="titre-enquete">L&apos;enquête</h1>
        <p>
          Vous revenez de 2046, et votre mémoire n&apos;est pas parfaite. Dans les souvenirs du
          futur, cinq détails ne tiennent pas debout. Les souvenirs d&apos;avant 2027, eux, sont des
          faits vérifiés : ne cherchez pas là.
        </p>
      </header>

      <p className="bug-enquete__progression" aria-live="polite">
        {avancement.trouvees} {avancement.trouvees <= 1 ? 'détail trouvé' : 'détails trouvés'} sur{' '}
        {avancement.total}
      </p>

      <form className="bug-enquete__formulaire" onSubmit={signaler}>
        <label>
          <span>Souvenir</span>
          <select value={souvenirId} onChange={(e) => setSouvenirId(e.currentTarget.value)}>
            {futures.map((souvenir) => (
              <option key={souvenir.id} value={souvenir.id}>
                {souvenir.annee} — {souvenir.titre}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>Détail qui cloche</span>
          <select value={champ} onChange={(e) => setChamp(e.currentTarget.value as Champ)}>
            {Object.entries(CHAMPS).map(([valeur, libelle]) => (
              <option key={valeur} value={valeur}>
                {libelle}
              </option>
            ))}
          </select>
        </label>

        {souvenirId && (
          <LienVue className="bug-enquete__lien" to={`/souvenirs/${souvenirId}`}>
            Relire ce souvenir
          </LienVue>
        )}

        <button type="submit">Signaler ce détail</button>
        <button type="button" onClick={donnerIndice}>
          Donner un indice
        </button>
      </form>

      <p className="bug-enquete__statut" role="status" aria-live="polite" aria-atomic="true">
        {avancement.finie && dejaTermineeAuChargement
          ? 'Vous avez tout retrouvé. La mémoire de 2046 vous remercie.'
          : message}
      </p>

      <section className="bug-enquete__trouves" aria-labelledby="titre-trouves">
        <h2 id="titre-trouves">Ce que vous avez trouvé</h2>
        {trouveesDansOrdre.length === 0 ? (
          <p>Aucun détail retrouvé pour l&apos;instant.</p>
        ) : (
          <ol>
            {trouveesDansOrdre.map((incoherence) => (
              <li key={incoherence.numero}>
                <strong>{titreDuSouvenir(incoherence.souvenir)}</strong>
                <span> — {CHAMPS[incoherence.champ]}</span>
                <p>{incoherence.explication}</p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </section>
  );
}

const defi: DefiWeb = { titre: 'L’enquête', Page };

export default defi;
