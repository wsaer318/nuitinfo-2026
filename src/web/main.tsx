import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/fraunces/opsz.css';
import '@fontsource-variable/fraunces/wght-italic.css';
import { App } from './App.tsx';
import './style.css';

const racine = document.getElementById('racine');
if (!racine) throw new Error('Élément #racine absent de index.html');

// Le titre s'écrit quand sa police est là, ou au bout d'une seconde au plus.
const policesPretes = () => document.documentElement.classList.add('polices-pretes');
window.setTimeout(policesPretes, 1000);
document.fonts?.ready.then(policesPretes, policesPretes);

createRoot(racine).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
