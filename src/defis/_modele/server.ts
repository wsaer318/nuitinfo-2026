import type { DefiServeur } from '../types.ts';

const brancher: DefiServeur = (app, nom, _musee) => {
  app.get(`/api/defis/${nom}`, (c) => c.json({ defi: nom, ok: true }));
};

export default brancher;
