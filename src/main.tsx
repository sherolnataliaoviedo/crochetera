import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './estilos.css';

createRoot(document.querySelector('#root')!).render(<StrictMode><App /></StrictMode>);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const workerUrl = new URL('service-worker.js', document.baseURI);
  void navigator.serviceWorker.register(workerUrl).catch((error: unknown) => {
    console.error('No se pudo preparar Crochetera para usarla sin conexión.', error);
  });
}
