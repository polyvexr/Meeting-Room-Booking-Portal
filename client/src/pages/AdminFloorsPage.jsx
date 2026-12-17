import { useEffect, useState } from 'react';
import { createFloor, getBuildings, getFloors, updateFloor } from '../services/api';

export default function AdminFloorsPage() {
  const [buildings, setBuildings] = useState([]);
  const [floors, setFloors] = useState([]);
  const [filterBuilding, setFilterBuilding] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [buildingId, setBuildingId] = useState('');
  const [floorNumber, setFloorNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [bRes, fRes] = await Promise.all([
        getBuildings({ includeInactive: 'true' }),
        getFloors({ includeInactive: 'true' }),
      ]);
      const bList = bRes.data.buildings || [];
      setBuildings(bList);
      setFloors(fRes.data.floors || []);
      if (!buildingId && bList.length > 0) {
        setBuildingId(bList[0]._id);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load floors');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function startEdit(floor) {
    setEditingId(floor._id);
    setBuildingId(floor.building?._id || '');
    setFloorNumber(String(floor.floorNumber));
    setError('');
    setMessage('');
  }

  function resetForm() {
    setEditingId(null);
    setFloorNumber('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      if (editingId) {
        await updateFloor(editingId, {
          building: buildingId,
          floorNumber: Number(floorNumber),
        });
        setMessage('Floor updated successfully.');
      } else {
        await createFloor({
          building: buildingId,
          floorNumber: Number(floorNumber),
        });
        setMessage('Floor added successfully.');
      }
      resetForm();
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save floor');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(floor) {
    setError('');
    setMessage('');
    try {
      await updateFloor(floor._id, { isActive: !floor.isActive });
      setMessage(
        `Floor ${floor.floorNumber} ${floor.isActive ? 'deactivated' : 'reactivated'}.`
      );
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update floor status');
    }
  }

  const visibleFloors = filterBuilding
    ? floors.filter((f) => f.building?._id === filterBuilding)
    : floors;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Manage Floors</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <section className="card">
        <h2>{editingId ? 'Edit Floor' : 'Add Floor'}</h2>
        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="fl-building">Building</label>
              <select
                id="fl-building"
                required
                value={buildingId}
                onChange={(e) => setBuildingId(e.target.value)}
              >
                <option value="">Select building</option>
                {buildings.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name} {!b.isActive ? '(Inactive)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="fl-number">Floor Number</label>
              <input
                id="fl-number"
                type="number"
                required
                value={floorNumber}
                onChange={(e) => setFloorNumber(e.target.value)}
                placeholder="e.g. 1"
              />
            </div>
          </div>

          <div className="actions-row">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : editingId ? 'Update Floor' : 'Add Floor'}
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
        <div className="page-header" style={{ marginBottom: '12px' }}>
          <h2>All Floors</h2>
          <div className="form-group" style={{ minWidth: '220px' }}>
            <select
              aria-label="Filter floors by building"
              value={filterBuilding}
              onChange={(e) => setFilterBuilding(e.target.value)}
            >
              <option value="">All Buildings</option>
              {buildings.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading && <p className="muted-text">Loading floors...</p>}
        {!loading && visibleFloors.length === 0 && (
          <p className="muted-text">No floors found.</p>
        )}
        {!loading && visibleFloors.length > 0 && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Building</th>
                  <th>Floor Number</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleFloors.map((f) => (
                  <tr key={f._id}>
                    <td>{f.building?.name || 'Unknown'}</td>
                    <td>Floor {f.floorNumber}</td>
                    <td>
                      <span
                        className={`badge ${f.isActive ? 'badge-success' : 'badge-error'}`}
                      >
                        {f.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td>
                      <div className="actions-row">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => startEdit(f)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            f.isActive ? 'btn-danger' : 'btn-secondary'
                          }`}
                          onClick={() => handleToggleActive(f)}
                        >
                          {f.isActive ? 'Deactivate' : 'Reactivate'}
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
