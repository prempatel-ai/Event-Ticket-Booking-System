import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/httpClient.js';
import { useToast } from '../../ui/index.js';

function FieldBox({ label, value, onChange, type = 'text', required = true }) {
  return (
    <label className="m-0 flex h-14 items-center justify-between gap-4 rounded-10 border border-solid border-field bg-surface px-4 text-15 focus-within:border-ink">
      <input
        type={type}
        value={value}
        required={required}
        aria-label={label}
        placeholder={label}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 border-0 bg-transparent font-sans text-15 font-medium text-ink outline-none placeholder:text-subtle"
      />
      <span className="shrink-0 text-12 font-semibold text-muted">{label}</span>
    </label>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84Z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z"
        fill="#EB4335"
      />
    </svg>
  );
}

/** Split-screen Login & Register page connected to authApi. */
export function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      if (isRegister) {
        const name = `${firstName} ${lastName}`.trim();
        await authApi.register({ name, email, password });
        showToast({ message: 'Account created!', type: 'success' });
      } else {
        await authApi.login({ email, password });
        showToast({ message: 'Welcome back!', type: 'success' });
      }
      navigate('/');
    } catch (err) {
      setError(err?.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="min-h-screen bg-surface p-3 text-ink antialiased">
      <div className="grid min-h-[calc(100vh-1.5rem)] gap-6 lg:grid-cols-[0.94fr_1.06fr]">
        <div className="flex items-center rounded-12 border border-solid border-line bg-surface px-6 py-12 sm:px-10 lg:px-14 xl:px-20">
          <div className="mx-auto w-full max-w-[520px]">
            <Link
              to="/"
              className="mb-8 inline-flex items-center gap-2.5 text-17 font-semibold text-ink no-underline"
            >
              <span className="grid h-8 w-8 place-items-center rounded-8 bg-ink text-12 font-bold text-surface">
                EH
              </span>
              <span>EventHub</span>
            </Link>

            <h1 className="m-0 text-32 font-semibold tracking-tight-12 text-ink sm:text-40">
              {isRegister ? 'Create an account' : 'Welcome back'}
            </h1>
            <p className="mt-2.5 text-16 text-muted">
              {isRegister
                ? 'Book live concerts, movies, and comedy shows in seconds.'
                : 'Sign in to manage your tickets and upcoming events.'}
            </p>

            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-10 border border-solid border-field bg-surface px-3 text-14 font-semibold text-ink hover:bg-canvas-alt"
              >
                <GoogleIcon />
                <span>Continue with Google</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-10 border border-solid border-field bg-surface px-3 text-14 font-semibold text-ink hover:bg-canvas-alt"
              >
                <span>Continue as Guest</span>
              </button>
            </div>

            <div className="my-7 text-center text-14 font-medium text-muted">or</div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {isRegister && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <FieldBox label="First Name" value={firstName} onChange={setFirstName} />
                  <FieldBox label="Last Name" value={lastName} onChange={setLastName} />
                </div>
              )}

              <FieldBox label="Email" value={email} onChange={setEmail} type="email" />
              <FieldBox label="Password" value={password} onChange={setPassword} type="password" />

              {error && (
                <div className="rounded-8 bg-danger-soft px-3.5 py-2.5 text-13 font-medium text-danger-ink">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex h-12 w-full cursor-pointer items-center justify-center rounded-10 border-0 bg-ink text-16 font-semibold text-surface transition-colors hover:bg-ink-2 disabled:opacity-60"
              >
                {loading
                  ? 'Please wait...'
                  : isRegister
                    ? 'Create account'
                    : 'Sign in'}
              </button>
            </form>

            <div className="mt-6 text-center text-14 text-muted">
              {isRegister ? (
                <>
                  Already have an account?{' '}
                  <Link to="/login" className="font-bold text-brand-ink no-underline">
                    Sign in
                  </Link>
                </>
              ) : (
                <>
                  New to EventHub?{' '}
                  <Link to="/register" className="font-bold text-brand-ink no-underline">
                    Create an account
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        <div
          style={{
            background:
              'radial-gradient(circle at 85% 20%, #FC7819 0%, rgba(252,120,25,0.45) 28%, #101828 70%, #050505 100%)',
          }}
          className="relative hidden min-h-[680px] flex-col justify-between overflow-hidden rounded-12 p-12 text-surface lg:flex"
        >
          <h2 className="m-0 max-w-[540px] pt-10 text-56 font-semibold leading-[1.02] tracking-tight-12 text-surface">
            Think fast,
            <br />
            Book faster.
          </h2>
          <div className="rounded-10 border border-solid border-surface/20 bg-surface/10 px-5 py-3.5 text-15 font-medium text-surface backdrop-blur-sm">
            Instant e-tickets · Zero convenience fees · Live seat selection
          </div>
        </div>
      </div>
    </section>
  );
}
