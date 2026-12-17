import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  getBookings,
  getBuildings,
  getFacilitiesManagers,
  getFloors,
  getRooms,
} from '../services/api';
import { getTodayDateString } from '../components/SlotSelector';

export default function AdminOverviewPage() {
  const [counts, setCounts] = useState({
    buildings: 0,
    floors: 0,
    rooms: 0,
    bookings: 0,
    todayBookings: 0,
    managers: 0,
  });
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadOverview() {
      try {
        const [bRes, fRes, rRes, bkRes, fmRes] = await Promise.all([
          getBuildings({ includeInactive: 'true' }),
          getFloors({ includeInactive: 'true' }),
          getRooms({ includeInactive: 'true' }),
          getBookings(),
          getFacilitiesManagers(),
        ]);

        const buildings = bRes.data.buildings || [];
        const floors = fRes.data.floors || [];
        const rooms = rRes.data.rooms || [];
        const bookings = bkRes.data.bookings || [];
        const managers = fmRes.data.managers || [];
        const todayStr = getTodayDateString();

        setCounts({
          buildings: buildings.filter((b) => b.isActive).length,
          floors: floors.filter((f) => f.isActive).length,
          rooms: rooms.filter((r) => r.isActive).length,
          bookings: bookings.length,
          todayBookings: bookings.filter((b) => b.date === todayStr && b.status === 'BOOKED')
            .length,
          managers: managers.length,
        });

        setRecentBookings(bookings.slice(-8).reverse());
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load admin overview');
      } finally {
        setLoading(false);
      }
    }
    loadOverview();
  }, []);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Admin Overview</h1>
        <div className="actions-row">
          <Link to="/admin/rooms" className="btn btn-primary">
            Manage Rooms
          </Link>
          <Link to="/admin/bookings" className="btn btn-secondary">
            View All Bookings
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Active Buildings</div>
          <div className="stat-value">{counts.buildings}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Floors</div>
          <div className="stat-value">{counts.floors}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Rooms</div>
          <div className="stat-value">{counts.rooms}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Today&apos;s Bookings</div>
          <div className="stat-value">{counts.todayBookings}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Bookings</div>
          <div className="stat-value">{counts.bookings}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Facilities Managers</div>
          <div className="stat-value">{counts.managers}</div>
        </div>
      </div>

      <section className="card">
        <h2>Quick Administration</h2>
        <div className="actions-row">
          <Link to="/admin/buildings" className="btn btn-secondary">
            Manage Buildings
          </Link>
          <Link to="/admin/floors" className="btn btn-secondary">
            Manage Floors
          </Link>
          <Link to="/admin/rooms" className="btn btn-secondary">
            Manage Rooms
          </Link>
          <Link to="/admin/facilities-managers" className="btn btn-secondary">
            Create Facilities Manager
          </Link>
          <Link to="/admin/bookings" className="btn btn-secondary">
            Filter All Bookings
          </Link>
        </div>
      </section>

      <section className="card">
        <h2>Bookings Snapshot</h2>
        {loading && <p className="muted-text">Loading bookings...</p>}
        {!loading && recentBookings.length === 0 && (
          <p className="muted-text">No bookings recorded yet.</p>
        )}
        {!loading && recentBookings.length > 0 && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Organizer</th>
                  <th>Room</th>
                  <th>Date & Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.map((b) => (
                  <tr key={b._id}>
                    <td>{b.referenceNumber}</td>
                    <td>{b.employee?.name}</td>
                    <td>
                      {b.room?.name} ({b.room?.building?.name})
                    </td>
                    <td>
                      {b.date} · {b.startTime} - {b.endTime}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          b.status === 'BOOKED' ? 'badge-success' : 'badge-error'
                        }`}
                      >
                        {b.status}
                      </span>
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
