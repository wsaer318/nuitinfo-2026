import { SOUVENIRS, type Souvenir } from '../../core/index.ts';
import { Trait } from '../composants/Trait.tsx';
import { useMemoire } from '../memoire.tsx';
import { useTitre } from '../titre.ts';
import { LienVue } from '../transitions.tsx';

function compte(n: number): string {
  return n > 1 ? `${n} souvenirs` : `${n} souvenir`;
}

/** La sortie : les souvenirs ravivés par ce visiteur, et leurs traits réunis en un seul dessin. */
export function PageSortie() {
  useTitre('Sortie');
  const { ravives } = useMemoire();
  const retenus = ravives
    .map((id) => SOUVENIRS.find((s) => s.id === id))
    .filter((s): s is Souvenir => s !== undefined);

  if (retenus.length === 0) {
    return (
      <article className="sortie">
        <h1>Vous n'avez encore rien ravivé</h1>
        <p>Un souvenir ne tient que si quelqu'un le regarde. Commencez par le plus fragile.</p>
        <p>
          <LienVue to="/salles">Voir les salles</LienVue>
        </p>
      </article>
    );
  }

  return (
    <article className="sortie">
      <h1>Ce que vous avez retenu</h1>
      <p>Vous avez ravivé {compte(retenus.length)} pendant votre visite.</p>

      <div
        className="sortie__dessin"
        role="img"
        aria-label={
          retenus.length > 1
            ? `Les traits de vos ${compte(retenus.length)}, réunis`
            : 'Le trait du souvenir ravivé'
        }
      >
        {retenus.map((s) => (
          <Trait key={s.id} souvenir={s} part={1} taille="grand" decoratif />
        ))}
      </div>

      {/* biome-ignore lint/a11y/noRedundantRoles: sans puces, Safari ne l'annonce plus comme une liste. */}
      <ul className="sortie__liste" role="list">
        {retenus.map((s) => (
          <li key={s.id}>
            <Trait souvenir={s} part={1} taille="petit" decoratif />
            <LienVue to={`/souvenirs/${s.id}`}>{s.titre}</LienVue>
            <span>{s.annee}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
