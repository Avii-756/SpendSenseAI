import { useState } from 'react';
import { auth } from '../services/api.js';
import Icon from '../components/Icons.jsx';
import { ErrorBanner } from '../components/Feedback.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 6; // Supabase default minimum

/** Sign in / sign up. On success, App.jsx is notified through auth.onChange and swaps this page out. */
export default function AuthPage() {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const isSignup = mode === 'signup';

  function switchMode() {
    setMode(isSignup ? 'signin' : 'signup');
    setErrors({});
    setError(null);
    setInfo('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const found = {};
    if (!EMAIL_RE.test(email.trim())) found.email = 'Enter a valid email address.';
    if (password.length < MIN_PASSWORD) found.password = `Password must be at least ${MIN_PASSWORD} characters.`;
    setErrors(found);
    setError(null);
    setInfo('');
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      if (isSignup) {
        const { needsConfirmation } = await auth.signUp(email.trim(), password);
        if (needsConfirmation) {
          setInfo('Account created. Check your email to confirm it, then sign in.');
          setMode('signin');
          setPassword('');
        }
        // If no confirmation is needed, auth.onChange signs the user in automatically.
      } else {
        await auth.signIn(email.trim(), password);
      }
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={handleSubmit} noValidate>
        <div className="auth-brand">
          <span className="navbar__logo" aria-hidden="true">
            <Icon name="wallet" size={17} />
          </span>
          <span>
            SpendSense <span className="navbar__ai">AI</span>
          </span>
        </div>
        <div>
          <h1 className="auth-title">{isSignup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="muted">
            {isSignup ? 'Start tracking your spending.' : 'Sign in to see your expenses.'}
          </p>
        </div>

        {info && (
          <div className="banner banner--info" role="status">
            {info}
          </div>
        )}
        <ErrorBanner error={error} />

        <div className="field">
          <label htmlFor="auth-email">Email</label>
          <input
            id="auth-email"
            type="text"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy}
            aria-invalid={Boolean(errors.email)}
          />
          {errors.email && <p className="field__error">{errors.email}</p>}
        </div>

        <div className="field">
          <label htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={busy}
            aria-invalid={Boolean(errors.password)}
          />
          {errors.password && <p className="field__error">{errors.password}</p>}
        </div>

        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? 'Please wait…' : isSignup ? 'Create account' : 'Sign in'}
        </button>

        <p className="auth-switch muted">
          {isSignup ? 'Already have an account? ' : 'New here? '}
          <button type="button" className="link-btn" onClick={switchMode} disabled={busy}>
            {isSignup ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </form>
    </div>
  );
}
