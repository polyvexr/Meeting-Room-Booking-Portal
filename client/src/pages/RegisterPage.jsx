import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { getRoleHomePath, useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    employeeId: '',
    department: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const createdUser = await register(form);
      navigate(getRoleHomePath(createdUser.role));
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="card auth-card">
        <h1>Employee Registration</h1>
        <p className="muted-text auth-subtitle">
          Create your account to browse and book meeting rooms
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-group">
            <label htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              name="name"
              type="text"
              required
              value={form.name}
              onChange={handleChange}
              placeholder="Jane Doe"
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-email">Company Email</label>
            <input
              id="reg-email"
              name="email"
              type="email"
              required
              value={form.email}
              onChange={handleChange}
              placeholder="jane.doe@company.com"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="reg-emp-id">Employee ID</label>
              <input
                id="reg-emp-id"
                name="employeeId"
                type="text"
                required
                value={form.employeeId}
                onChange={handleChange}
                placeholder="EMP-1042"
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-dept">Department</label>
              <input
                id="reg-dept"
                name="department"
                type="text"
                required
                value={form.department}
                onChange={handleChange}
                placeholder="Engineering"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="reg-password">Password (min 6 characters)</label>
            <input
              id="reg-password"
              name="password"
              type="password"
              minLength={6}
              required
              value={form.password}
              onChange={handleChange}
              placeholder="Create a password"
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <p className="auth-footer muted-text">
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
