import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { GoogleSignInButton } from '../../auth/GoogleSignInButton.jsx';
import { useAuth } from '../../auth/useAuth.js';
import { Button, ErrorBanner, Field, Input, PageTitle, TextLink } from '../../ui/index.js';

export function resolveSafeNext(rawNext) {
  if (!rawNext || typeof rawNext !== 'string') return '/';
  return rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/';
}

function PasswordInput({ value, onChange, isRegister }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input id="auth-password" type={show ? 'text' : 'password'} placeholder={isRegister ? 'Create a password' : 'Your password'} autoComplete={isRegister ? 'new-password' : 'current-password'} value={value} onChange={onChange} required className="w-full h-12 pr-11" />
      <span className="absolute right-1.5 top-1.5">
        <Button variant="plain" size="sm" iconOnly icon={show ? 'eyeOff' : 'eye'} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow((v) => !v)} className="h-9 w-9" />
      </span>
    </div>
  );
}

function AuthFields({ isRegister, form, setForm, fieldErrors, firstRef }) {
  return (
    <>
      {isRegister && (
        <Field label="Full name" htmlFor="auth-name" error={fieldErrors.name?.[0]}>
          <Input ref={firstRef} id="auth-name" placeholder="Your name" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="h-12" />
        </Field>
      )}
      <Field label="Email" htmlFor="auth-email" error={fieldErrors.email?.[0]}>
        <Input ref={isRegister ? undefined : firstRef} id="auth-email" type="email" inputMode="email" placeholder="you@example.com" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required className="h-12" />
      </Field>
      <Field label="Password" htmlFor="auth-password" hint={isRegister ? 'At least 8 characters' : undefined} error={fieldErrors.password?.[0]}>
        <PasswordInput isRegister={isRegister} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      </Field>
    </>
  );
}

function GoogleAuthBlock({ onSuccess, onError }) {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
  return (
    <>
      {clientId ? (
        <GoogleSignInButton clientId={clientId} onSuccess={onSuccess} onError={onError} />
      ) : (
        <Button type="button" variant="outline" className="w-full min-h-12 border-field bg-surface text-ink font-semibold" onClick={() => onError(new Error('Google OAuth is not configured in this environment. Set VITE_GOOGLE_CLIENT_ID or continue with email.'))}>
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-chip text-11 font-bold text-ink">G</span>
          Continue with Google
        </Button>
      )}
      <div className="flex items-center gap-3 text-13 text-muted"><div className="h-px flex-1 bg-line" /><span>or use email</span><div className="h-px flex-1 bg-line" /></div>
    </>
  );
}

function AuthFormPanel({ isRegister, form, setForm, fieldErrors, error, submitting, onSubmit, onGoogleSuccess, onGoogleError, firstRef }) {
  return (
    <div className="flex flex-1 items-center justify-center p-6 sm:p-10 bg-surface">
      <div className="w-full max-w-sm space-y-4">
        <Link to="/" className="inline-block text-22 font-bold text-brand no-underline">EventHub</Link>
        <PageTitle className="text-32 tracking-tight-03">{isRegister ? 'Create your account' : 'Sign in'}</PageTitle>
        <p className="m-0 text-14 text-muted">{isRegister ? 'It takes less than a minute.' : 'Welcome back. Pick up where you left off.'}</p>
        {error && <ErrorBanner message={error} />}
        <GoogleAuthBlock onSuccess={onGoogleSuccess} onError={onGoogleError} />
        <form onSubmit={onSubmit} className="space-y-4">
          <AuthFields isRegister={isRegister} form={form} setForm={setForm} fieldErrors={fieldErrors} firstRef={firstRef} />
          <Button type="submit" variant="primary" className="w-full min-h-12 text-16" loading={submitting}>{isRegister ? 'Create account' : 'Sign in'}</Button>
        </form>
        <p className="m-0 text-13 text-muted">By continuing you agree to our event booking and cancellation terms.</p>
        <div className="flex items-center justify-between pt-1 text-14 text-muted">
          <span>{isRegister ? 'Have an account? ' : 'New to EventHub? '}<TextLink to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</TextLink></span>
          <TextLink to="/">Back to events</TextLink>
        </div>
      </div>
    </div>
  );
}

function AuthShowcase() {
  return (
    <div className="hidden lg:flex flex-1 p-6">
      <div className="flex w-full flex-col justify-between rounded-16 bg-warning-soft p-12">
        <Link to="/" className="text-24 font-bold text-brand no-underline">EventHub</Link>
        <div className="space-y-3 max-w-md">
          <h2 className="m-0 text-30 font-semibold text-ink leading-tight">Live events, booked in seconds.</h2>
          <p className="m-0 text-15 text-ink-2">Concerts, comedy, theatre, sports, and conferences with transparent pricing and instant seat confirmation.</p>
        </div>
        <span className="text-13 text-muted">Instant booking · Free cancellation before start</span>
      </div>
    </div>
  );
}

/** AirAuthSignIn / AirAuthSignUp split-screen auth page with Google OAuth 2.0 and safe ?next= redirect. */
export function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const { isAuthenticated, isAdmin, login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const firstRef = useRef(null);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const next = resolveSafeNext(searchParams.get('next'));

  useEffect(() => { firstRef.current?.focus(); }, [isRegister]);
  if (isAuthenticated) return <Navigate to={isAdmin && next === '/' ? '/admin' : next} replace />;
  const finishAuth = (user) => navigate(user?.is_staff && next === '/' ? '/admin' : next, { replace: true });

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setFieldErrors({});
    try { finishAuth(isRegister ? await register(form) : await login(form)); } catch (err) {
      setFieldErrors(err.fields || {});
      setError(err.message || 'Authentication failed.');
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-surface text-ink">
      <AuthShowcase />
      <AuthFormPanel isRegister={isRegister} form={form} setForm={setForm} fieldErrors={fieldErrors} error={error} submitting={submitting} onSubmit={onSubmit} onGoogleSuccess={finishAuth} onGoogleError={(err) => setError(err.message || 'Google sign-in failed.')} firstRef={firstRef} />
    </div>
  );
}
