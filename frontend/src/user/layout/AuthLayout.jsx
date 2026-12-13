import { Link } from 'react-router-dom';
import { BrandLogo } from '../../ui/index.js';

/** Minimal distraction-free layout for /login and /register (brand bar only, no footer). */
export function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col">
      <header className="h-16 border-b border-line bg-surface">
        <div className="mx-auto flex h-full max-w-[1200px] items-center px-4 sm:px-6">
          <Link to="/" className="no-underline" aria-label="EventHub Home">
            <BrandLogo size="sm" />
          </Link>
        </div>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-8 min-h-[calc(100vh-64px)]">
        <div className="w-full max-w-[420px]">{children}</div>
      </main>
    </div>
  );
}
