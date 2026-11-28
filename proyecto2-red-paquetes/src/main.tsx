import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './estilos.css';
import App from './presentacion/App';

const contenedorRaiz = document.getElementById('root');

if (!contenedorRaiz) {
  throw new Error('No se encontró el elemento raíz #root en index.html.');
}

createRoot(contenedorRaiz).render(
  <StrictMode>
    <App />
  </StrictMode>
);
