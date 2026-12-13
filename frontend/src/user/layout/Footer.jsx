import { Link } from 'react-router-dom';
import { useNow } from '../../lib/clock.js';

/** Minimal 64px site footer for public user pages (not shown on auth pages). */
export function Footer() {
  const year = useNow().getUTCFullYear();
  return (
    <footer className="border-0 border-t border-solid border-line bg-surface">
      <div className="box-border mx-auto flex h-16 max-w-[1280px] items-center justify-between px-4 text-13 text-muted sm:px-6 lg:px-10">
        <span>EventHub · {year}</span>
        <div className="flex items-center gap-5">
          <Link to="/" className="text-muted hover:text-ink no-underline">
            Events
          </Link>
          <Link to="/bookings" className="text-muted hover:text-ink no-underline">
            My bookings
          </Link>
        </div>
      </div>
    </footer>
  );
}
