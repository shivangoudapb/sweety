import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function DoctorOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <p className="page-loading">Loading…</p>;
  }
  if (user?.role !== 'doctor') {
    return <Navigate to="/" replace />;
  }
  return children;
}
