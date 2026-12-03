import type { DefiServeur } from '../types.ts';
import { type Cas, fabriquerCas } from './cas.ts';
import { resultat } from './resultat.ts';

const brancher: DefiServeur = (app, nom, musee) => {
  const cas = new Map<string, Cas>();
  let rang = 0;
  const idsConnus = new Set(musee.souvenirs.map(({ id }) => id));

  app.get(`/api/defis/${nom}/resultat`, (c) => c.json(resultat(musee)));

  app.post(`/api/defis/${nom}/cas`, (c) => {
    const { premier } = resultat(musee);
    const souvenir = premier ? { id: premier.souvenir, titre: premier.titre } : musee.souvenirs[0];
    if (!souvenir) return c.json({ erreur: 'aucun souvenir' }, 404);

    const nouveau = fabriquerCas(`cas-${++rang}`, souvenir, premier?.visites ?? [], idsConnus);
    cas.set(nouveau.id, nouveau);
    if (cas.size > 50) {
      const plusAncien = cas.keys().next();
      if (!plusAncien.done) cas.delete(plusAncien.value);
    }
    return c.json(nouveau);
  });

  app.get(`/api/defis/${nom}/cas/:id`, (c) => {
    const trouve = cas.get(c.req.param('id'));
    return trouve ? c.json(trouve) : c.json({ erreur: 'cas inconnu' }, 404);
  });
};

export default brancher;
