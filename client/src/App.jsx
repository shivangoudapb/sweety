import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { DoctorOnly } from './components/RoleRoute.jsx';
import AllReadings from './pages/AllReadings.jsx';
import DoctorDashboard from './pages/DoctorDashboard.jsx';
import DoctorPatient from './pages/DoctorPatient.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';

function homePathFor(user) {
  return user?.role === 'doctor' ? '/doctor' : '/';
}

function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <p className="page-loading">Loading…</p>;
  }
  if (user) {
    return <Navigate to={homePathFor(user)} replace />;
  }
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicOnly>
            <Login />
          </PublicOnly>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnly>
            <Register />
          </PublicOnly>
        }
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Home />
          </ProtectedRoute>
        }
      />
      <Route
        path="/doctor"
        element={
          <ProtectedRoute>
            <DoctorOnly>
              <DoctorDashboard />
            </DoctorOnly>
          </ProtectedRoute>
        }
      />
      <Route
        path="/doctor/patients/:patientId"
        element={
          <ProtectedRoute>
            <DoctorOnly>
              <DoctorPatient />
            </DoctorOnly>
          </ProtectedRoute>
        }
      />
      <Route
        path="/readings"
        element={
          <ProtectedRoute>
            <AllReadings />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
