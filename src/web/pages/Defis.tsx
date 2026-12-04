import { type Acces, adresseDocument, avecAdresse, DEFIS_PRESENTES } from '../catalogueDefis.ts';
import type { DefiMonte } from '../defis.ts';
import { useTitre } from '../titre.ts';
import { LienVue } from '../transitions.tsx';

/** Comment essayer un défi, d'après son type d'accès. */
function Essayer({
  acces,
  dossier,
  charges,
}: {
  acces: Acces;
  dossier: string | null;
  charges: readonly DefiMonte[] | null;
}) {
  const origine = window.location.origin;
  switch (acces.type) {
    case 'page': {
      // La page n'existe que si son `web.tsx` s'est chargé.
      const prete = charges?.some((d) => d.nom === dossier && d.Page);
      if (prete && dossier) {
        return (
          <p className="defi__acces">
            <LienVue to={`/defis/${dossier}`} className="defi__lien">
              {acces.libelle}
            </LienVue>
          </p>
        );
      }
      return (
        <p className="defi__acces defi__precision">
          {charges === null ? 'Chargement…' : 'Cette page n’est pas disponible pour l’instant.'}
        </p>
      );
    }
    case 'terminal':
      return (
        <div className="defi__acces">
          <p className="defi__consigne">Dans un terminal :</p>
          <pre className="defi__commande">
            <code>{avecAdresse(acces.commande, origine)}</code>
          </pre>
          <p className="defi__precision">{acces.precision}</p>
        </div>
      );
    case 'assistant':
      return (
        <div className="defi__acces">
          <p className="defi__consigne">Adresse du serveur :</p>
          <pre className="defi__commande">
            <code>{avecAdresse(acces.adresse, origine)}</code>
          </pre>
          <p className="defi__precision">{acces.precision}</p>
        </div>
      );
    case 'hors-site':
      return <p className="defi__acces defi__precision">{acces.precision}</p>;
  }
}

/** La page « Les défis » : ce que l'équipe a relevé en plus du musée, et comment l'essayer. */
export function PageDefis({ charges }: { charges: readonly DefiMonte[] | null }) {
  useTitre('Les défis');
  return (
    <article className="defis">
      <nav className="fil" aria-label="Fil d'Ariane">
        <ol className="fil__chemin">
          <li>
            <LienVue to="/salles">Les salles</LienVue>
          </li>
          <li aria-current="page">Les défis</li>
        </ol>
      </nav>
      <h1>Les défis</h1>
      <p className="defis__intro">
        Pendant la Nuit de l’Info, l’équipe a relevé cinq défis proposés par des entreprises et des
        écoles. Chacun ajoute une autre façon de visiter le musée.
      </p>
      <ul className="defis__liste">
        {DEFIS_PRESENTES.map((defi) => (
          <li key={defi.nom} className="cadre defi">
            <h2 className="defi__nom">{defi.nom}</h2>
            <p className="defi__porteur">Proposé par {defi.porteur}</p>
            <p className="defi__resume">{defi.resume}</p>
            <Essayer acces={defi.acces} dossier={defi.dossier} charges={charges} />
            {defi.documents.length > 0 && (
              <div className="defi__documents">
                <p className="defi__consigne">Documents, sur le dépôt public :</p>
                <ul>
                  {defi.documents.map((document) => (
                    <li key={document.chemin}>
                      <a href={adresseDocument(document)} rel="noopener">
                        {document.libelle}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        ))}
      </ul>
    </article>
  );
}
