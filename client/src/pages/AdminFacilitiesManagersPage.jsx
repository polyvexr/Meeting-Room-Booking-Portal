import { useEffect, useState } from 'react';
import {
  createFacilitiesManager,
  getBuildings,
  getFacilitiesManagers,
} from '../services/api';

export default function AdminFacilitiesManagersPage() {
  const [buildings, setBuildings] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    employeeId: '',
    department: 'Facilities',
    password: '',
    building: '',
  });
  const [submitting, setSubmitting] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [bRes, mRes] = await Promise.all([
        getBuildings({ includeInactive: 'true' }),
        getFacilitiesManagers(),
      ]);
      const bList = bRes.data.buildings || [];
      setBuildings(bList);
      setManagers(mRes.data.managers || []);
      if (!form.building && bList.length > 0) {
        setForm((p) => ({ ...p, building: bList[0]._id }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load facilities managers');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      await createFacilitiesManager(form);
      setMessage('Facilities Manager account created successfully.');
      setForm((p) => ({
        ...p,
        name: '',
        email: '',
        employeeId: '',
        department: 'Facilities',
        password: '',
      }));
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create facilities manager');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Facilities Managers</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <section className="card">
        <h2>Create Facilities Manager</h2>
        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="fm-name">Full Name</label>
              <input
                id="fm-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Alex Rivera"
              />
            </div>

            <div className="form-group">
              <label htmlFor="fm-email">Company Email</label>
              <input
                id="fm-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="fm@company.com"
              />
            </div>

            <div className="form-group">
              <label htmlFor="fm-building">Assigned Building</label>
              <select
                id="fm-building"
                required
                value={form.building}
                onChange={(e) => setForm((p) => ({ ...p, building: e.target.value }))}
              >
                <option value="">Select building</option>
                {buildings.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="fm-empid">Employee ID</label>
              <input
                id="fm-empid"
                type="text"
                value={form.employeeId}
                onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))}
                placeholder="FM-001"
              />
            </div>

            <div className="form-group">
              <label htmlFor="fm-dept">Department</label>
              <input
                id="fm-dept"
                type="text"
                value={form.department}
                onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="fm-pass">Temporary Password (min 6 chars)</label>
              <input
                id="fm-pass"
                type="password"
                minLength={6}
                required
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Facilities Manager'}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Existing Facilities Managers ({managers.length})</h2>
        {loading && <p className="muted-text">Loading...</p>}
        {!loading && managers.length === 0 && (
          <p className="muted-text">No facilities managers created yet.</p>
        )}
        {!loading && managers.length > 0 && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Employee ID</th>
                  <th>Assigned Building</th>
                </tr>
              </thead>
              <tbody>
                {managers.map((m) => (
                  <tr key={m._id}>
                    <td>{m.name}</td>
                    <td>{m.email}</td>
                    <td>{m.employeeId || '-'}</td>
                    <td>{m.building?.name || 'Unassigned'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
