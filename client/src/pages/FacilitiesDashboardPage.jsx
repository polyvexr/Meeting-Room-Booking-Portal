import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getBookings } from '../services/api';
import { getTodayDateString } from '../components/SlotSelector';

export default function FacilitiesDashboardPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState('today');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadBuildingBookings() {
      try {
        const res = await getBookings();
        setBookings(res.data.bookings || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load building bookings');
      } finally {
        setLoading(false);
      }
    }
    loadBuildingBookings();
  }, []);

  const todayStr = getTodayDateString();
  const todaysBookings = bookings.filter((b) => b.date === todayStr && b.status === 'BOOKED');
  const upcomingBookings = bookings.filter((b) => b.date >= todayStr && b.status === 'BOOKED');

  const displayed =
    tab === 'today' ? todaysBookings : tab === 'upcoming' ? upcomingBookings : bookings;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Facilities Manager Dashboard</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <section className="card">
        <h2>Assigned Building Information</h2>
        {user?.building ? (
          <div className="detail-list">
            <span className="detail-label">Building Name</span>
            <span>{user.building.name}</span>

            <span className="detail-label">Address</span>
            <span>{user.building.address}</span>

            <span className="detail-label">Status</span>
            <span>
              <span
                className={`badge ${
                  user.building.isActive ? 'badge-success' : 'badge-error'
                }`}
              >
                {user.building.isActive ? 'Active' : 'Inactive'}
              </span>
            </span>
          </div>
        ) : (
          <p className="muted-text">No building assigned to your account.</p>
        )}
      </section>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Today&apos;s Bookings</div>
          <div className="stat-value">{todaysBookings.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Upcoming Active</div>
          <div className="stat-value">{upcomingBookings.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Records</div>
          <div className="stat-value">{bookings.length}</div>
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'today' ? 'active' : ''}`}
          onClick={() => setTab('today')}
        >
          Today&apos;s Bookings ({todaysBookings.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'upcoming' ? 'active' : ''}`}
          onClick={() => setTab('upcoming')}
        >
          Upcoming Bookings ({upcomingBookings.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'all' ? 'active' : ''}`}
          onClick={() => setTab('all')}
        >
          All History ({bookings.length})
        </button>
      </div>

      <section className="card">
        {loading && <p className="muted-text">Loading bookings...</p>}

        {!loading && displayed.length === 0 && (
          <p className="muted-text">No bookings found for this view.</p>
        )}

        {!loading && displayed.length > 0 && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Date & Time</th>
                  <th>Organizer</th>
                  <th>Room</th>
                  <th>Meeting Title</th>
                  <th>Attendees</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {displayed.map((b) => (
                  <tr key={b._id}>
                    <td>{b.referenceNumber}</td>
                    <td>
                      {b.date}
                      <div className="muted-text">
                        {b.startTime} - {b.endTime}
                      </div>
                    </td>
                    <td>
                      {b.employee?.name || 'Unknown'}
                      <div className="muted-text">
                        {b.employee?.department || b.employee?.email}
                      </div>
                    </td>
                    <td>
                      {b.room?.name}
                      <div className="muted-text">Floor {b.room?.floor?.floorNumber}</div>
                    </td>
                    <td>{b.meetingTitle}</td>
                    <td>{b.attendeeCount}</td>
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
