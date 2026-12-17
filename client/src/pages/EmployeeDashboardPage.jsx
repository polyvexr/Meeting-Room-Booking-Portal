import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getBookings } from '../services/api';
import { getTodayDateString, isBookingUpcoming } from '../components/SlotSelector';

export default function EmployeeDashboardPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadBookings() {
      try {
        const res = await getBookings();
        setBookings(res.data.bookings || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load your bookings');
      } finally {
        setLoading(false);
      }
    }
    loadBookings();
  }, []);

  const upcomingBookings = bookings.filter(isBookingUpcoming);
  const todayStr = getTodayDateString();
  const todayCount = upcomingBookings.filter((b) => b.date === todayStr).length;
  const pastCount = bookings.filter((b) => !isBookingUpcoming(b)).length;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Welcome, {user?.name}</h1>
          <p className="muted-text">
            {user?.department ? `${user.department} · ` : ''}Employee ID: {user?.employeeId || 'N/A'}
          </p>
        </div>
        <div className="actions-row">
          <Link to="/employee/rooms" className="btn btn-primary">
            Browse & Book Rooms
          </Link>
          <Link to="/employee/bookings" className="btn btn-secondary">
            My Bookings
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Upcoming Bookings</div>
          <div className="stat-value">{upcomingBookings.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Meetings Today</div>
          <div className="stat-value">{todayCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Past / Cancelled</div>
          <div className="stat-value">{pastCount}</div>
        </div>
      </div>

      <section className="card">
        <div className="page-header" style={{ marginBottom: '12px' }}>
          <h2>Upcoming Bookings</h2>
          <Link to="/employee/bookings" className="muted-text">
            View all bookings
          </Link>
        </div>

        {loading && <p className="muted-text">Loading upcoming bookings...</p>}

        {!loading && upcomingBookings.length === 0 && (
          <p className="muted-text">
            You have no upcoming bookings.{' '}
            <Link to="/employee/rooms">Browse meeting rooms</Link> to schedule one.
          </p>
        )}

        {!loading && upcomingBookings.length > 0 && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Meeting</th>
                  <th>Room & Building</th>
                  <th>Date & Time</th>
                  <th>Attendees</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {upcomingBookings.slice(0, 6).map((booking) => (
                  <tr key={booking._id}>
                    <td>{booking.referenceNumber}</td>
                    <td>{booking.meetingTitle}</td>
                    <td>
                      {booking.room?.name || 'Room'}
                      <div className="muted-text">
                        {booking.room?.building?.name} · Floor {booking.room?.floor?.floorNumber}
                      </div>
                    </td>
                    <td>
                      {booking.date}
                      <div className="muted-text">
                        {booking.startTime} - {booking.endTime}
                      </div>
                    </td>
                    <td>{booking.attendeeCount}</td>
                    <td>
                      <Link
                        to={`/employee/bookings/${booking._id}`}
                        className="btn btn-secondary btn-sm"
                      >
                        Details
                      </Link>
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
