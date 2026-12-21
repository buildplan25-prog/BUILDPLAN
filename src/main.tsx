import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { FirebaseErrorBoundary } from './components/FirebaseErrorBoundary';
import './index.css';

if (import.meta.env.PROD) {
  try {
    registerSW({
      immediate: true,
      onRegisterError(error) {
        console.warn('Service worker registration skipped:', error);
      },
    });
  } catch (error) {
    console.warn('Service worker unavailable:', error);
  }
}

createRoot(document.getElementById('root')!).render(
  <FirebaseErrorBoundary>
    <App />
  </FirebaseErrorBoundary>,
);
