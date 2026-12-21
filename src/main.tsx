import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { FirebaseErrorBoundary } from './components/FirebaseErrorBoundary';
import './hooks/usePWAInstall';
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

async function startApp() {
  const root = document.getElementById('root')!;
  try {
    const { default: App } = await import('./App.tsx');
    createRoot(root).render(
      <FirebaseErrorBoundary>
        <App />
      </FirebaseErrorBoundary>,
    );
  } catch (error) {
    console.error('BUILDPLAN could not start:', error);
    root.textContent = 'BUILDPLAN could not load. Please refresh the page and try again.';
  }
}

void startApp();
