import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function Layout({ children }) {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <p className="app-brand">Sweety</p>
          <p className="app-tagline">Blood glucose tracker</p>
        </div>
        <div className="header-user">
          <span>{user?.name}</span>
          <button type="button" className="btn btn-secondary" onClick={logout}>
            Log out
          </button>
        </div>
      </header>
      <main className="app-main">{children}</main>
      <footer className="app-footer">
        {user?.role === 'doctor' ? (
          <Link to="/doctor">Patients</Link>
        ) : (
          <>
            <Link to="/">Dashboard</Link>
            <span aria-hidden="true"> · </span>
            <Link to="/readings">All readings</Link>
          </>
        )}
      </footer>
    </div>
  );
}
