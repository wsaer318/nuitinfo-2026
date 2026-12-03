import type { DefiServeur } from '../types.ts';
import { resultat } from './resultat.ts';

const brancher: DefiServeur = (app, nom, musee) => {
  app.get(`/api/defis/${nom}/resultat`, (c) => c.json(resultat(musee)));
};

export default brancher;
