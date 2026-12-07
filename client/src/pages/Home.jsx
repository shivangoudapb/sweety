import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Dashboard from './Dashboard.jsx';

export default function Home() {
  const { user } = useAuth();
  if (user?.role === 'doctor') {
    return <Navigate to="/doctor" replace />;
  }
  return <Dashboard />;
}
