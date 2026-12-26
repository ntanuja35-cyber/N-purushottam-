import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { FirebaseProvider } from './contexts/FirebaseContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary sectionName="StudyFlow AI">
    <FirebaseProvider>
      <App />
    </FirebaseProvider>
  </ErrorBoundary>
);
