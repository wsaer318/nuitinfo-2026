import { useState } from 'react';
import { plusMenaces, SOUVENIRS } from '../../core/index.ts';
import { BoutonRaviver } from '../composants/BoutonRaviver.tsx';
import { Etat } from '../composants/Etat.tsx';
import { Mention } from '../composants/Mention.tsx';
import { Trait } from '../composants/Trait.tsx';
import { useMemoire } from '../memoire.tsx';
import { useTitre } from '../titre.ts';
import { LienVue } from '../transitions.tsx';

export function PageEphemere() {
  useTitre('Exposition éphémère');
  const { memoire, indisponible, maintenant, situation } = useMemoire();
  const [sauve, setSauve] = useState<string | null>(null);

  const menaces = memoire ? plusMenaces(SOUVENIRS, memoire, maintenant(), 5) : [];

  return (
    <section className="ephemere" aria-labelledby="ephemere-titre">
      <h1 id="ephemere-titre">Exposition éphémère</h1>
      <p>Les cinq souvenirs les plus menacés, du plus près de disparaître au moins menacé.</p>

      {indisponible && <p role="status">La mémoire commune ne répond pas pour l'instant.</p>}

      {sauve && (
        <p role="status">{titreDuSouvenir(sauve)} est de nouveau net : il a quitté l'exposition.</p>
      )}

      {memoire ? (
        <ol className="ephemere__liste">
          {menaces.map((souvenir) => {
            const etat = situation(souvenir);
            return (
              <li className="ephemere__carte" key={souvenir.id}>
                <Trait
                  souvenir={souvenir}
                  part={etat?.nettete ?? null}
                  taille="moyen"
                  nomTransition={`trait-${souvenir.id}`}
                />
                <h2 className="ephemere__titre">
                  <LienVue to={`/souvenirs/${souvenir.id}`}>{souvenir.titre}</LienVue>
                </h2>
                <p>
                  <span>{souvenir.annee}</span> <Mention souvenir={souvenir} />{' '}
                  <Etat etat={etat?.etat ?? null} />
                </p>
                <BoutonRaviver
                  souvenir={souvenir}
                  libelle="Raviver ce souvenir pour tout le monde"
                  onRavive={(reponse) => {
                    if (reponse?.resultat === 'accepte') setSauve(souvenir.id);
                  }}
                />
              </li>
            );
          })}
        </ol>
      ) : (
        <p role="status">Chargement des souvenirs menacés.</p>
      )}
    </section>
  );
}

function titreDuSouvenir(id: string): string {
  return SOUVENIRS.find((souvenir) => souvenir.id === id)?.titre ?? id;
}
