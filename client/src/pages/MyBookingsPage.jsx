import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBooking, getBookings } from '../services/api';
import { isBookingUpcoming } from '../components/SlotSelector';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState('upcoming');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  async function loadBookings() {
    setLoading(true);
    setError('');
    try {
      const res = await getBookings();
      setBookings(res.data.bookings || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookings();
  }, []);

  async function handleCancel(bookingId) {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    setError('');
    setActionMessage('');
    try {
      await cancelBooking(bookingId);
      setActionMessage('Booking cancelled and time slot released.');
      await loadBookings();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel booking');
    }
  }

  const upcomingBookings = bookings.filter(isBookingUpcoming);
  const pastBookings = bookings
    .filter((b) => !isBookingUpcoming(b))
    .slice()
    .reverse();

  const displayed = tab === 'upcoming' ? upcomingBookings : pastBookings;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>My Bookings</h1>
        <Link to="/employee/rooms" className="btn btn-primary">
          Book a Room
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {actionMessage && <div className="alert alert-success">{actionMessage}</div>}

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'upcoming' ? 'active' : ''}`}
          onClick={() => setTab('upcoming')}
        >
          Upcoming ({upcomingBookings.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'past' ? 'active' : ''}`}
          onClick={() => setTab('past')}
        >
          Past & Cancelled ({pastBookings.length})
        </button>
      </div>

      <section className="card">
        {loading && <p className="muted-text">Loading bookings...</p>}

        {!loading && displayed.length === 0 && (
          <p className="muted-text">
            {tab === 'upcoming'
              ? 'No upcoming bookings found.'
              : 'No past or cancelled bookings found.'}
          </p>
        )}

        {!loading && displayed.length > 0 && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Meeting Title</th>
                  <th>Room</th>
                  <th>Date & Time</th>
                  <th>Attendees</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayed.map((booking) => (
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
                      <span
                        className={`badge ${
                          booking.status === 'BOOKED' ? 'badge-success' : 'badge-error'
                        }`}
                      >
                        {booking.status}
                      </span>
                    </td>
                    <td>
                      <div className="actions-row">
                        <Link
                          to={`/employee/bookings/${booking._id}`}
                          className="btn btn-secondary btn-sm"
                        >
                          Details
                        </Link>
                        {tab === 'upcoming' && booking.status === 'BOOKED' && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleCancel(booking._id)}
                          >
                            Cancel
                          </button>
                        )}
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
