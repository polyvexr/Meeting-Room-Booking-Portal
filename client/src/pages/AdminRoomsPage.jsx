import { useEffect, useState } from 'react';
import {
  createRoom,
  deactivateRoom,
  getBuildings,
  getFloors,
  getRooms,
  updateRoom,
} from '../services/api';

const EMPTY_FORM = {
  name: '',
  building: '',
  floor: '',
  capacity: 6,
  openingTime: '09:00',
  closingTime: '18:00',
  slotDuration: 30,
  projector: false,
  videoCall: false,
  whiteboard: false,
};

export default function AdminRoomsPage() {
  const [buildings, setBuildings] = useState([]);
  const [floors, setFloors] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [bRes, fRes, rRes] = await Promise.all([
        getBuildings({ includeInactive: 'true' }),
        getFloors({ includeInactive: 'true' }),
        getRooms({ includeInactive: 'true' }),
      ]);
      setBuildings(bRes.data.buildings || []);
      setFloors(fRes.data.floors || []);
      setRooms(rRes.data.rooms || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load rooms');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const buildingFloors = floors.filter((f) => f.building?._id === form.building);

  function handleBuildingChange(buildingId) {
    const firstFloor = floors.find((f) => f.building?._id === buildingId);
    setForm((prev) => ({
      ...prev,
      building: buildingId,
      floor: firstFloor ? firstFloor._id : '',
    }));
  }

  function startEdit(room) {
    setEditingId(room._id);
    setForm({
      name: room.name,
      building: room.building?._id || '',
      floor: room.floor?._id || '',
      capacity: room.capacity,
      openingTime: room.openingTime,
      closingTime: room.closingTime,
      slotDuration: room.slotDuration,
      projector: Boolean(room.facilities?.projector),
      videoCall: Boolean(room.facilities?.videoCall),
      whiteboard: Boolean(room.facilities?.whiteboard),
    });
    setError('');
    setMessage('');
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);

    const payload = {
      name: form.name,
      building: form.building,
      floor: form.floor,
      capacity: Number(form.capacity),
      openingTime: form.openingTime,
      closingTime: form.closingTime,
      slotDuration: Number(form.slotDuration),
      facilities: {
        projector: form.projector,
        videoCall: form.videoCall,
        whiteboard: form.whiteboard,
      },
    };

    try {
      if (editingId) {
        await updateRoom(editingId, payload);
        setMessage('Room updated successfully.');
      } else {
        await createRoom(payload);
        setMessage('Room created successfully.');
      }
      resetForm();
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save room');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(room) {
    setError('');
    setMessage('');
    try {
      if (room.isActive) {
        await deactivateRoom(room._id);
        setMessage(`Room "${room.name}" deactivated.`);
      } else {
        await updateRoom(room._id, { isActive: true });
        setMessage(`Room "${room.name}" reactivated.`);
      }
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update room status');
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Manage Meeting Rooms</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <section className="card">
        <h2>{editingId ? 'Edit Room' : 'Create Room'}</h2>
        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="rm-name">Room Name</label>
              <input
                id="rm-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Boardroom Alpha"
              />
            </div>

            <div className="form-group">
              <label htmlFor="rm-building">Building</label>
              <select
                id="rm-building"
                required
                value={form.building}
                onChange={(e) => handleBuildingChange(e.target.value)}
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
              <label htmlFor="rm-floor">Floor</label>
              <select
                id="rm-floor"
                required
                value={form.floor}
                onChange={(e) => setForm((p) => ({ ...p, floor: e.target.value }))}
              >
                <option value="">Select floor</option>
                {buildingFloors.map((f) => (
                  <option key={f._id} value={f._id}>
                    Floor {f.floorNumber} {!f.isActive ? '(Inactive)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="rm-capacity">Capacity</label>
              <input
                id="rm-capacity"
                type="number"
                min={1}
                required
                value={form.capacity}
                onChange={(e) => setForm((p) => ({ ...p, capacity: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="rm-open">Opening Time</label>
              <input
                id="rm-open"
                type="time"
                required
                value={form.openingTime}
                onChange={(e) => setForm((p) => ({ ...p, openingTime: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="rm-close">Closing Time</label>
              <input
                id="rm-close"
                type="time"
                required
                value={form.closingTime}
                onChange={(e) => setForm((p) => ({ ...p, closingTime: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="rm-duration">Slot Duration (minutes)</label>
              <select
                id="rm-duration"
                value={form.slotDuration}
                onChange={(e) => setForm((p) => ({ ...p, slotDuration: e.target.value }))}
              >
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>
          </div>

          <div className="checkbox-row">
            <span className="muted-text">Facilities:</span>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={form.projector}
                onChange={(e) => setForm((p) => ({ ...p, projector: e.target.checked }))}
              />
              Projector
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={form.videoCall}
                onChange={(e) => setForm((p) => ({ ...p, videoCall: e.target.checked }))}
              />
              Video Call
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={form.whiteboard}
                onChange={(e) => setForm((p) => ({ ...p, whiteboard: e.target.checked }))}
              />
              Whiteboard
            </label>
          </div>

          <div className="actions-row">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : editingId ? 'Update Room' : 'Create Room'}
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
        <h2>All Rooms ({rooms.length})</h2>
        {loading && <p className="muted-text">Loading rooms...</p>}
        {!loading && rooms.length === 0 && <p className="muted-text">No rooms created yet.</p>}
        {!loading && rooms.length > 0 && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Room</th>
                  <th>Building & Floor</th>
                  <th>Capacity</th>
                  <th>Hours & Slot</th>
                  <th>Facilities</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((r) => (
                  <tr key={r._id}>
                    <td>{r.name}</td>
                    <td>
                      {r.building?.name}
                      <div className="muted-text">Floor {r.floor?.floorNumber}</div>
                    </td>
                    <td>{r.capacity}</td>
                    <td>
                      {r.openingTime} - {r.closingTime}
                      <div className="muted-text">{r.slotDuration} min</div>
                    </td>
                    <td>
                      <div className="tags-row">
                        {r.facilities?.projector && <span className="badge">Projector</span>}
                        {r.facilities?.videoCall && <span className="badge">Video Call</span>}
                        {r.facilities?.whiteboard && <span className="badge">Whiteboard</span>}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`badge ${r.isActive ? 'badge-success' : 'badge-error'}`}
                      >
                        {r.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td>
                      <div className="actions-row">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => startEdit(r)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            r.isActive ? 'btn-danger' : 'btn-secondary'
                          }`}
                          onClick={() => handleToggleActive(r)}
                        >
                          {r.isActive ? 'Deactivate' : 'Reactivate'}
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
