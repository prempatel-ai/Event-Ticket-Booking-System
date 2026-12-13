import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { GoogleSignInButton } from '../../auth/GoogleSignInButton.jsx';
import { useAuth } from '../../auth/useAuth.js';
import { Button, Card, ErrorBanner, Field, Input, Logo, PageTitle, TextLink } from '../../ui/index.js';
import { AuthLayout } from '../layout/AuthLayout.jsx';

export function resolveSafeNext(rawNext) {
  if (!rawNext || typeof rawNext !== 'string') return '/';
  return rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/';
}

function PasswordInput({ value, onChange, isRegister }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input id="auth-password" type={show ? 'text' : 'password'} placeholder="Enter your password" autoComplete={isRegister ? 'new-password' : 'current-password'} value={value} onChange={onChange} required className="w-full pr-11" />
      <span className="absolute right-1 top-1">
        <Button variant="plain" size="sm" iconOnly icon={show ? 'eyeOff' : 'eye'} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow((v) => !v)} className="h-9 w-9" />
      </span>
    </div>
  );
}

function AuthFields({ isRegister, form, setForm, fieldErrors, firstRef }) {
  const pwHint = isRegister ? 'At least 8 characters.' : undefined;
  return (
    <>
      {isRegister && (
        <Field label="Name" htmlFor="auth-name" error={fieldErrors.name?.[0]}>
          <Input ref={firstRef} id="auth-name" placeholder="Enter your name" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </Field>
      )}
      <Field label="Email" htmlFor="auth-email" error={fieldErrors.email?.[0]}>
        <Input ref={isRegister ? undefined : firstRef} id="auth-email" type="email" inputMode="email" placeholder="Enter your email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
      </Field>
      <Field label="Password" htmlFor="auth-password" hint={pwHint} error={fieldErrors.password?.[0]}>
        <PasswordInput isRegister={isRegister} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      </Field>
    </>
  );
}

function AuthCard({ isRegister, form, setForm, fieldErrors, error, submitting, onSubmit, onGoogleSuccess, onGoogleError, firstRef, onClose }) {
  const hasGoogle = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);
  return (
    <Card className="relative p-8 rounded-16 border-line shadow-none space-y-5">
      <Button variant="plain" size="sm" iconOnly icon="close" aria-label="Back to events" onClick={onClose} className="absolute right-4 top-4 h-9 w-9 text-muted hover:text-ink" />
      <div className="flex flex-col items-center text-center space-y-2 pt-1">
        <Logo collapsed />
        <PageTitle className="text-28">{isRegister ? 'Create your account' : 'Welcome back'}</PageTitle>
        <p className="text-14 text-muted">{isRegister ? 'Sign up to book tickets and manage your bookings.' : 'Log in to book tickets and manage your bookings.'}</p>
      </div>
      {error && <ErrorBanner message={error} />}
      {hasGoogle && (
        <>
          <GoogleSignInButton onSuccess={onGoogleSuccess} onError={onGoogleError} />
          <div className="flex items-center gap-3 text-12 text-muted"><div className="h-px flex-1 bg-line" /><span>or</span><div className="h-px flex-1 bg-line" /></div>
        </>
      )}
      <form onSubmit={onSubmit} className="space-y-4">
        <AuthFields isRegister={isRegister} form={form} setForm={setForm} fieldErrors={fieldErrors} firstRef={firstRef} />
        <Button type="submit" variant="primary" className="w-full" loading={submitting}>{isRegister ? 'Sign up' : 'Log in'}</Button>
      </form>
      <div className="space-y-2 text-center text-13 text-muted">
        <p>{isRegister ? 'Already have an account? ' : 'New to EventHub? '}<TextLink to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Sign up'}</TextLink></p>
        <p><TextLink to="/">Back to events</TextLink></p>
      </div>
    </Card>
  );
}

/** Public login and registration page with centered card, Google Sign-In, and safe ?next= redirect. */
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
    <AuthLayout>
      <AuthCard isRegister={isRegister} form={form} setForm={setForm} fieldErrors={fieldErrors} error={error} submitting={submitting} onSubmit={onSubmit} onGoogleSuccess={finishAuth} onGoogleError={(err) => setError(err.message || 'Google sign-in failed.')} firstRef={firstRef} onClose={() => navigate('/')} />
    </AuthLayout>
  );
}
