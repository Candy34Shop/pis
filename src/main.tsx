import App from '@root/App';
import { createRoot } from 'react-dom/client';

declare global {
  interface Window {
    _storageReady: Promise<void>;
  }
}

window._storageReady.then(() => {
  createRoot(document.querySelector('#root')!).render(<App />);
});
