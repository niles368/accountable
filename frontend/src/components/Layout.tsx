import { Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getTheme, initTheme, setTheme as persistTheme, subscribe, type Theme } from '../lib/theme';

export function Layout() {
  const [theme, setTheme] = useState<Theme>(() => getTheme());

  // Read the persisted theme on mount and apply it to <html> immediately.
  useEffect(() => {
    setTheme(initTheme());
  }, []);

  // Re-render whenever the theme is toggled from anywhere in the app.
  useEffect(() => {
    return subscribe(setTheme);
  }, []);

  const toggleTheme = () => {
    persistTheme(theme === 'light' ? 'dark' : 'light');
  };

  return (
    <div className="shell">
      <nav className="navbar">
        <div className="navbar-inner">
          <a href="/" className="brand">
            Accountable<span className="brand-accent">.</span>
          </a>
          <div className="nav">
            <NavLink to="/" exact>
              Dashboard
            </NavLink>
            <NavLink to="/organizations">Organizations</NavLink>
            <NavLink to="/contacts">Contacts</NavLink>
            <NavLink to="/deals">Deals</NavLink>
            <NavLink to="/pipeline">Pipeline</NavLink>
            <button
              className="btn btn-sm btn-outline"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
          </div>
        </div>
      </nav>
      <main className="page">
        <Outlet />
      </main>
    </div>
  );
}

function NavLink(props: { to: string; children: React.ReactNode; exact?: boolean }) {
  const { to, children, exact } = props;
  const navigate = useNavigate();
  const active = exact ? window.location.pathname === to : window.location.pathname.startsWith(to);
  return (
    <a
      href={to}
      onClick={(e) => {
        e.preventDefault();
        navigate(to);
      }}
      className={`nav ${active ? 'active' : ''}`}
    >
      {children}
    </a>
  );
}
