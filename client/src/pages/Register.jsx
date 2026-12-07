import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/apiFetch.js';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'patient' });
  const [fieldError, setFieldError] = useState({});
  const [banner, setBanner] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setFieldError({});
    setBanner('');

    const next = {};
    if (!form.name.trim()) next.name = 'Name is required.';
    if (!form.email.trim()) next.email = 'Email is required.';
    if (form.password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (Object.keys(next).length) {
      setFieldError(next);
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });
      navigate(user.role === 'doctor' ? '/doctor' : '/');
    } catch (err) {
      if (err instanceof ApiError && err.field) {
        setFieldError({ [err.field]: err.message });
      } else {
        setBanner(err.message || 'Registration failed.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card card">
        <h1>Create your Sweety account</h1>
        <ErrorBanner message={banner} />
        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <label>
            Name
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            {fieldError.name ? <span className="field-error">{fieldError.name}</span> : null}
          </label>
          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
            {fieldError.email ? <span className="field-error">{fieldError.email}</span> : null}
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            />
            {fieldError.password ? (
              <span className="field-error">{fieldError.password}</span>
            ) : null}
          </label>
          <fieldset className="role-fieldset">
            <legend>Account type</legend>
            <label className="radio-inline">
              <input
                type="radio"
                name="role"
                value="patient"
                checked={form.role === 'patient'}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              />
              Patient
            </label>
            <label className="radio-inline">
              <input
                type="radio"
                name="role"
                value="doctor"
                checked={form.role === 'doctor'}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              />
              Doctor
            </label>
          </fieldset>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Register'}
          </button>
        </form>
        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
