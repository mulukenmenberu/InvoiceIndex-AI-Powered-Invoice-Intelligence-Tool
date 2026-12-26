import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { SiteGate } from './components/common/SiteGate';
import './styles/index.css';
ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <SiteGate>
      <App />
    </SiteGate>
  </React.StrictMode>
);
