import type { DefiServeur } from '../types.ts';
import { type Cas, fabriquerCas } from './cas.ts';
import { type Decision, lireDemande } from './decisions.ts';
import { resultat } from './resultat.ts';

const brancher: DefiServeur = (app, nom, musee) => {
  const cas = new Map<string, Cas>();
  const decisions: Decision[] = [];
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
  app.post(`/api/defis/${nom}/decisions`, async (c) => {
    let corps: unknown;
    try {
      corps = await c.req.json();
    } catch {
      return c.json({ erreur: 'corps JSON invalide' }, 400);
    }

    const demande = lireDemande(corps);
    if (!demande) return c.json({ erreur: 'demande invalide' }, 400);

    const trouve = cas.get(demande.cas);
    if (!trouve) return c.json({ erreur: 'cas inconnu' }, 404);

    const decision: Decision = {
      ...demande,
      souvenir: trouve.souvenir,
      quand: Date.now(),
      initial: trouve.controle.total,
      corrige: trouve.controle.totalCorrige,
    };
    decisions.unshift(decision);
    if (decisions.length > 200) decisions.pop();
    return c.json({ decision });
  });

  app.get(`/api/defis/${nom}/decisions`, (c) => c.json({ decisions }));
};

export default brancher;
