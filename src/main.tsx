import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { hydrateFromSave } from './app/store';
import { installViewportSync } from './app/viewport';
import { destroyLazyGame } from './game/lazyGame';
import './styles/global.css';

installViewportSync();

const container = document.getElementById('ui-root');
if (container) {
  createRoot(container).render(<App />);
}

// Load the IndexedDB autosave (or migrate legacy P2A/P2B localStorage data) once the UI is mounted.
// D-19 (F1): Phaser + GameScene are imported lazily after the title screen, so the first paint
// only ships the React shell and stays light.
void hydrateFromSave();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    destroyLazyGame();
  });
}
