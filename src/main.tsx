import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { hydrateFromSave } from './app/store';
import { destroyGame, startGame } from './game/GameApp';
import './styles/global.css';

const container = document.getElementById('ui-root');
const game = startGame();

if (container) {
  createRoot(container).render(<App />);
}

// Load the IndexedDB autosave (or migrate legacy P2A/P2B localStorage data)
// once the UI is mounted; store updates re-render the HUD and dialogs.
void hydrateFromSave();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    destroyGame();
  });
}

if (!game) {
  // Surface a readable fallback if the browser cannot create the renderer.
  if (container) {
    container.innerHTML =
      '<div style="position:fixed;inset:0;display:grid;place-items:center;padding:24px;text-align:center;color:#f3e6cc;font-family:Georgia,serif;">Unable to start the game canvas. Please enable WebGL or reload the page.</div>';
  }
}
