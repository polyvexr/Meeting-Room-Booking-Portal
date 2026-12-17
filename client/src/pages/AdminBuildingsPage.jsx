import { useEffect, useState } from 'react';
import {
  createBuilding,
  deactivateBuilding,
  getBuildings,
  updateBuilding,
} from '../services/api';

export default function AdminBuildingsPage() {
  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function loadBuildings() {
    setLoading(true);
    try {
      const res = await getBuildings({ includeInactive: 'true' });
      setBuildings(res.data.buildings || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load buildings');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBuildings();
  }, []);

  function startEdit(building) {
    setEditingId(building._id);
    setName(building.name);
    setAddress(building.address);
    setError('');
    setMessage('');
  }

  function resetForm() {
    setEditingId(null);
    setName('');
    setAddress('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      if (editingId) {
        await updateBuilding(editingId, { name, address });
        setMessage('Building updated successfully.');
      } else {
        await createBuilding({ name, address });
        setMessage('Building created successfully.');
      }
      resetForm();
      await loadBuildings();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save building');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(building) {
    setError('');
    setMessage('');
    try {
      if (building.isActive) {
        await deactivateBuilding(building._id);
        setMessage(`Building "${building.name}" deactivated.`);
      } else {
        await updateBuilding(building._id, { isActive: true });
        setMessage(`Building "${building.name}" reactivated.`);
      }
      await loadBuildings();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update building status');
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Manage Buildings</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <section className="card">
        <h2>{editingId ? 'Edit Building' : 'Add Building'}</h2>
        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="bld-name">Building Name</label>
              <input
                id="bld-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. North Tower"
              />
            </div>

            <div className="form-group">
              <label htmlFor="bld-address">Address</label>
              <input
                id="bld-address"
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. 100 Corporate Blvd"
              />
            </div>
          </div>

          <div className="actions-row">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : editingId ? 'Update Building' : 'Create Building'}
            </button>
            {editingId && (
              <button type="button" className="btn btn-secondary" onClick={resetForm}>
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card">
        <h2>All Buildings</h2>
        {loading && <p className="muted-text">Loading buildings...</p>}
        {!loading && buildings.length === 0 && <p className="muted-text">No buildings yet.</p>}
        {!loading && buildings.length > 0 && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Address</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {buildings.map((b) => (
                  <tr key={b._id}>
                    <td>{b.name}</td>
                    <td>{b.address}</td>
                    <td>
                      <span
                        className={`badge ${b.isActive ? 'badge-success' : 'badge-error'}`}
                      >
                        {b.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td>
                      <div className="actions-row">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => startEdit(b)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            b.isActive ? 'btn-danger' : 'btn-secondary'
                          }`}
                          onClick={() => handleToggleActive(b)}
                        >
                          {b.isActive ? 'Deactivate' : 'Reactivate'}
                        </button>
                      </div>
                    </td>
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
