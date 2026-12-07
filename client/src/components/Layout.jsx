import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function roleLabel(role) {
  if (role === 'doctor') return 'Doctor';
  return 'Patient';
}

export function Layout({ children }) {
  const { user, logout } = useAuth();
  const isDoctor = user?.role === 'doctor';

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <Link to={isDoctor ? '/doctor' : '/'} className="brand-link">
            <p className="app-brand">Sweety</p>
            <p className="app-tagline">Glucose diary</p>
          </Link>
          <div className="header-user">
            <div className="header-meta">
              <span className="header-name">{user?.name}</span>
              <span className="role-pill">{roleLabel(user?.role)}</span>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="app-main">{children}</main>
      <footer className="app-footer">
        <nav className="app-nav" aria-label="Primary">
          {isDoctor ? (
            <NavLink
              to="/doctor"
              className={({ isActive }) => `app-nav-link${isActive ? ' app-nav-link--active' : ''}`}
            >
              Patients
            </NavLink>
          ) : (
            <>
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `app-nav-link${isActive ? ' app-nav-link--active' : ''}`
                }
              >
                Dashboard
              </NavLink>
              <NavLink
                to="/readings"
                className={({ isActive }) =>
                  `app-nav-link${isActive ? ' app-nav-link--active' : ''}`
                }
              >
                All readings
              </NavLink>
            </>
          )}
        </nav>
      </footer>
    </div>
  );
}
