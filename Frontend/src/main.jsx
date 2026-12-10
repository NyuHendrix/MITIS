/**
 * @module src/main
 * @responsibility Punto de entrada: monta la app con los providers globales.
 * @requirements RNF-06
 */
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { ConsentProvider } from './context/ConsentContext.jsx';
import { LocaleProvider } from './context/LocaleContext.jsx';
import { AccessibilityProvider } from './context/AccessibilityContext.jsx';
import ErrorBoundary from './components/feedback/ErrorBoundary.jsx';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/print.css';
import './styles/design-system.css';
import './styles/auth.css';
import './styles/dashboard.css';
import './styles/agents.css';
import './styles/governance.css';
import './styles/landing.css';
import './styles/accessibility.css';

try {
  const savedTheme = localStorage.getItem('mitis-theme');
  document.documentElement.classList.toggle('dark', savedTheme === 'Noche del perezoso');
} catch {
  // El navegador puede bloquear storage; la preferencia permanece en memoria.
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <LocaleProvider>
        <AccessibilityProvider>
          <AuthProvider>
            <ConsentProvider>
              <ToastProvider>
                <App />
              </ToastProvider>
            </ConsentProvider>
          </AuthProvider>
        </AccessibilityProvider>
      </LocaleProvider>
    </ErrorBoundary>
  </React.StrictMode>
);