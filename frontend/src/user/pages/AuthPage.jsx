import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import { Button, Card, ErrorBanner, Field, Input, PageTitle, TextLink } from '../../ui/index.js';
import { UserLayout } from '../layout/UserLayout.jsx';

export function resolveSafeNext(rawNext) {
  if (!rawNext || typeof rawNext !== 'string') return '/';
  return rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/';
}

function AuthFields({ isRegister, form, setForm, fieldErrors }) {
  return (
    <>
      {isRegister && (
        <Field label="Name" htmlFor="auth-name" error={fieldErrors.name?.[0]}>
          <Input id="auth-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </Field>
      )}
      <Field label="Email" htmlFor="auth-email" error={fieldErrors.email?.[0]}>
        <Input id="auth-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
      </Field>
      <Field label="Password" htmlFor="auth-password" error={fieldErrors.password?.[0]}>
        <Input id="auth-password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
      </Field>
    </>
  );
}

function AuthCard({ isRegister, form, setForm, fieldErrors, error, submitting, onSubmit }) {
  return (
    <Card className="p-6 space-y-5">
      <PageTitle>{isRegister ? 'Create account' : 'Log in'}</PageTitle>
      {error && <ErrorBanner message={error} />}
      <form onSubmit={onSubmit} className="space-y-4">
        <AuthFields isRegister={isRegister} form={form} setForm={setForm} fieldErrors={fieldErrors} />
        <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
          {submitting ? 'Please wait…' : isRegister ? 'Sign up' : 'Log in'}
        </Button>
      </form>
      <p className="text-13 text-muted text-center">
        {isRegister ? 'Already have an account? ' : 'New to EventHub? '}
        <TextLink to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Sign up'}</TextLink>
      </p>
    </Card>
  );
}

/** Public login and registration page with safe ?next= redirect handling. */
export function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setFieldErrors({});
    try {
      const user = isRegister ? await register(form) : await login(form);
      const next = resolveSafeNext(searchParams.get('next'));
      navigate(user?.is_staff && next === '/' ? '/admin' : next, { replace: true });
    } catch (err) {
      setFieldErrors(err.fields || {});
      setError(err.message || 'Authentication failed.');
      setSubmitting(false);
    }
  };

  return (
    <UserLayout>
      <div className="mx-auto max-w-md py-6">
        <AuthCard isRegister={isRegister} form={form} setForm={setForm} fieldErrors={fieldErrors} error={error} submitting={submitting} onSubmit={onSubmit} />
      </div>
    </UserLayout>
  );
}
