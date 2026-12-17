import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getBuildings, getFloors, getRooms } from '../services/api';

export default function BrowseRoomsPage() {
  const [buildings, setBuildings] = useState([]);
  const [floors, setFloors] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    building: '',
    floor: '',
    capacity: '',
    projector: false,
    videoCall: false,
    whiteboard: false,
  });

  useEffect(() => {
    async function loadInitialFilters() {
      try {
        const [bRes, fRes] = await Promise.all([getBuildings(), getFloors()]);
        setBuildings(bRes.data.buildings || []);
        setFloors(fRes.data.floors || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load building filters');
      }
    }
    loadInitialFilters();
  }, []);

  useEffect(() => {
    let active = true;
    async function fetchFilteredRooms() {
      setLoading(true);
      setError('');
      try {
        const params = {};
        if (filters.building) params.building = filters.building;
        if (filters.floor) params.floor = filters.floor;
        if (filters.capacity) params.capacity = filters.capacity;
        if (filters.projector) params.projector = 'true';
        if (filters.videoCall) params.videoCall = 'true';
        if (filters.whiteboard) params.whiteboard = 'true';

        const res = await getRooms(params);
        if (active) setRooms(res.data.rooms || []);
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load rooms');
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchFilteredRooms();
    return () => {
      active = false;
    };
  }, [filters]);

  const visibleFloors = filters.building
    ? floors.filter((f) => f.building?._id === filters.building)
    : floors;

  function resetFilters() {
    setFilters({
      building: '',
      floor: '',
      capacity: '',
      projector: false,
      videoCall: false,
      whiteboard: false,
    });
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Browse Meeting Rooms</h1>
      </div>

      <section className="card">
        <div className="filter-bar">
          <div className="form-group">
            <label htmlFor="filter-building">Building</label>
            <select
              id="filter-building"
              value={filters.building}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  building: e.target.value,
                  floor: '',
                }))
              }
            >
              <option value="">All Buildings</option>
              {buildings.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-floor">Floor</label>
            <select
              id="filter-floor"
              value={filters.floor}
              onChange={(e) => setFilters((prev) => ({ ...prev, floor: e.target.value }))}
            >
              <option value="">All Floors</option>
              {visibleFloors.map((f) => (
                <option key={f._id} value={f._id}>
                  {f.building?.name} - Floor {f.floorNumber}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-capacity">Min Capacity</label>
            <input
              id="filter-capacity"
              type="number"
              min="1"
              placeholder="e.g. 6"
              value={filters.capacity}
              onChange={(e) => setFilters((prev) => ({ ...prev, capacity: e.target.value }))}
            />
          </div>

          <div>
            <button type="button" className="btn btn-secondary" onClick={resetFilters}>
              Reset Filters
            </button>
          </div>
        </div>

        <div className="checkbox-row" style={{ marginTop: '14px' }}>
          <span className="muted-text">Facilities:</span>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={filters.projector}
              onChange={(e) => setFilters((prev) => ({ ...prev, projector: e.target.checked }))}
            />
            Projector
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={filters.videoCall}
              onChange={(e) => setFilters((prev) => ({ ...prev, videoCall: e.target.checked }))}
            />
            Video Call
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={filters.whiteboard}
              onChange={(e) => setFilters((prev) => ({ ...prev, whiteboard: e.target.checked }))}
            />
            Whiteboard
          </label>
        </div>
      </section>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <p className="muted-text">Loading available rooms...</p>}

      {!loading && !error && rooms.length === 0 && (
        <div className="card">
          <p className="muted-text">No active meeting rooms match the selected filters.</p>
        </div>
      )}

      {!loading && rooms.length > 0 && (
        <div className="cards-grid">
          {rooms.map((room) => (
            <div key={room._id} className="room-card">
              <div>
                <h3>{room.name}</h3>
                <p className="muted-text" style={{ marginBottom: '10px' }}>
                  {room.building?.name} · Floor {room.floor?.floorNumber}
                </p>

                <div style={{ fontSize: '0.875rem', marginBottom: '10px' }}>
                  <div>Capacity: {room.capacity} people</div>
                  <div>
                    Hours: {room.openingTime} - {room.closingTime} ({room.slotDuration} min slots)
                  </div>
                </div>

                <div className="tags-row">
                  {room.facilities?.projector && <span className="badge">Projector</span>}
                  {room.facilities?.videoCall && <span className="badge">Video Call</span>}
                  {room.facilities?.whiteboard && <span className="badge">Whiteboard</span>}
                  {!room.facilities?.projector &&
                    !room.facilities?.videoCall &&
                    !room.facilities?.whiteboard && (
                      <span className="muted-text">Standard room</span>
                    )}
                </div>
              </div>

              <Link to={`/employee/rooms/${room._id}`} className="btn btn-primary btn-full">
                Check Slots & Book
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
