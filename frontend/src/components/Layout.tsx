import { Outlet, useNavigate } from 'react-router-dom';

export function Layout() {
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
