import { useCallback, useEffect, useRef, useState } from 'react';
<<<<<<< HEAD
import { api, apiMode } from './services/api.js';
import Navbar from './components/Navbar.jsx';
import { Toast } from './components/Feedback.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ExpensesPage from './pages/ExpensesPage.jsx';
=======
import { api, apiMode, auth, authRequired, setUnauthorizedHandler } from './services/api.js';
import Navbar from './components/Navbar.jsx';
import { Toast, Spinner } from './components/Feedback.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ExpensesPage from './pages/ExpensesPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
>>>>>>> origin/main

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
<<<<<<< HEAD
=======
  // Auth is only active in live mode with Supabase configured (see services/api.js).
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(!authRequired);
>>>>>>> origin/main
  const timer = useRef(null);

  const notify = useCallback((type, message) => {
    setToast({ type, message });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

<<<<<<< HEAD
=======
  // Restore an existing session and follow sign-in / sign-out.
  useEffect(() => {
    if (!authRequired) return;
    let cancelled = false;
    auth
      .getUser()
      .then((u) => !cancelled && setUser(u))
      .catch(() => {})
      .finally(() => !cancelled && setAuthReady(true));
    const unsubscribe = auth.onChange((u) => !cancelled && setUser(u));
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  // The API answered 401 (expired/invalid token): sign out so the login page shows.
  useEffect(() => {
    setUnauthorizedHandler(async () => {
      await auth.signOut();
      notify('error', 'Your session has expired. Please sign in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, [notify]);

>>>>>>> origin/main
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

<<<<<<< HEAD
  const page =
    route === '/expenses' ? <ExpensesPage notify={notify} /> : <DashboardPage />;

  return (
    <>
      <Navbar route={route === '/expenses' ? '/expenses' : '/'} apiStatus={apiStatus} />
=======
  if (!authReady) {
    return (
      <main className="container">
        <Spinner label="Loading…" />
      </main>
    );
  }

  if (authRequired && !user) {
    return (
      <>
        <AuthPage />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  const page = route === '/expenses' ? <ExpensesPage notify={notify} /> : <DashboardPage />;

  return (
    <>
      <Navbar
        route={route === '/expenses' ? '/expenses' : '/'}
        apiStatus={apiStatus}
        user={authRequired ? user : null}
        onSignOut={() => auth.signOut()}
      />
>>>>>>> origin/main
      <main className="container">{page}</main>
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
