import { useCallback, useEffect, useRef, useState } from 'react';
import { api, apiMode } from './services/api.js';
import Navbar from './components/Navbar.jsx';
import { Toast } from './components/Feedback.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ExpensesPage from './pages/ExpensesPage.jsx';

// Minimal hash router ("#/", "#/expenses") — avoids adding a router dependency.
function useHashRoute() {
  const read = () => (window.location.hash.replace(/^#/, '') || '/').split('?')[0];
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => setRoute(read());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export default function App() {
  const route = useHashRoute();
  const [toast, setToast] = useState(null);
  const [apiStatus, setApiStatus] = useState(apiMode === 'mock' ? 'mock' : 'checking');
  const timer = useRef(null);

  const notify = useCallback((type, message) => {
    setToast({ type, message });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (apiMode === 'mock') return;
    let cancelled = false;
    api
      .checkHealth()
      .then(() => !cancelled && setApiStatus('online'))
      .catch(() => !cancelled && setApiStatus('offline'));
    return () => {
      cancelled = true;
    };
  }, []);

  const page =
    route === '/expenses' ? <ExpensesPage notify={notify} /> : <DashboardPage />;

  return (
    <>
      <Navbar route={route === '/expenses' ? '/expenses' : '/'} apiStatus={apiStatus} />
      <main className="container">{page}</main>
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
