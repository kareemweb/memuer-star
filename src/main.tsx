import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { LanguageProvider } from './i18n/LanguageContext';
import './index.css';

// Dedicated route handler for '/lite' before app bootstrap:
// automatically sets 'memuer_lite_mode' flag, activates CSS lite-mode classes, and redirects to homepage
if (typeof window !== 'undefined') {
  const pathname = window.location.pathname.toLowerCase();
  if (pathname === '/lite' || pathname.startsWith('/lite/')) {
    try {
      localStorage.setItem('memuer_lite_mode', 'true');
    } catch (e) {
      console.warn('Unable to write to localStorage:', e);
    }
    document.documentElement.classList.add('lite-mode');
    if (document.body) document.body.classList.add('lite-mode');
    window.location.replace('/');
  } else if (localStorage.getItem('memuer_lite_mode') === 'true') {
    document.documentElement.classList.add('lite-mode');
    if (document.body) document.body.classList.add('lite-mode');
  }
}

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(
    <React.StrictMode>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </React.StrictMode>
  );
}
