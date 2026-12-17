import { useEffect, useState } from 'react';
import { cancelBooking, getBookings, getBuildings, getRooms } from '../services/api';
import { isBookingUpcoming } from '../components/SlotSelector';

export default function AdminBookingsPage() {
  const [buildings, setBuildings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [filters, setFilters] = useState({
    date: '',
    building: '',
    room: '',
    status: '',
  });

  useEffect(() => {
    async function loadMeta() {
      try {
        const [bRes, rRes] = await Promise.all([
          getBuildings({ includeInactive: 'true' }),
          getRooms({ includeInactive: 'true' }),
        ]);
        setBuildings(bRes.data.buildings || []);
        setRooms(rRes.data.rooms || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load filter options');
      }
    }
    loadMeta();
  }, []);

  async function loadBookings() {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filters.date) params.date = filters.date;
      if (filters.building) params.building = filters.building;
      if (filters.room) params.room = filters.room;
      if (filters.status) params.status = filters.status;
      const res = await getBookings(params);
      setBookings(res.data.bookings || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookings();
  }, [filters]);

  async function handleAdminCancel(bookingId) {
    if (!window.confirm('Cancel this booking and release its slots?')) return;
    setError('');
    setMessage('');
    try {
      await cancelBooking(bookingId);
      setMessage('Booking cancelled successfully.');
      await loadBookings();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel booking');
    }
  }

  const visibleRooms = filters.building
    ? rooms.filter((r) => r.building?._id === filters.building)
    : rooms;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>All Bookings</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <section className="card">
        <div className="filter-bar">
          <div className="form-group">
            <label htmlFor="ab-date">Date</label>
            <input
              id="ab-date"
              type="date"
              value={filters.date}
              onChange={(e) => setFilters((p) => ({ ...p, date: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label htmlFor="ab-building">Building</label>
            <select
              id="ab-building"
              value={filters.building}
              onChange={(e) =>
                setFilters((p) => ({ ...p, building: e.target.value, room: '' }))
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
            <label htmlFor="ab-room">Room</label>
            <select
              id="ab-room"
              value={filters.room}
              onChange={(e) => setFilters((p) => ({ ...p, room: e.target.value }))}
            >
              <option value="">All Rooms</option>
              {visibleRooms.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="ab-status">Status</label>
            <select
              id="ab-status"
              value={filters.status}
              onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="">All Statuses</option>
              <option value="BOOKED">BOOKED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>

          <div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() =>
                setFilters({ date: '', building: '', room: '', status: '' })
              }
            >
              Clear Filters
            </button>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Bookings ({bookings.length})</h2>
        {loading && <p className="muted-text">Loading bookings...</p>}
        {!loading && bookings.length === 0 && (
          <p className="muted-text">No bookings match the selected filters.</p>
        )}
        {!loading && bookings.length > 0 && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Date & Time</th>
                  <th>Organizer</th>
                  <th>Building & Room</th>
                  <th>Meeting Title</th>
                  <th>Attendees</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b._id}>
                    <td>{b.referenceNumber}</td>
                    <td>
                      {b.date}
                      <div className="muted-text">
                        {b.startTime} - {b.endTime}
                      </div>
                    </td>
                    <td>
                      {b.employee?.name}
                      <div className="muted-text">{b.employee?.email}</div>
                    </td>
                    <td>
                      {b.room?.name}
                      <div className="muted-text">{b.room?.building?.name}</div>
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
                    <td>
                      {isBookingUpcoming(b) && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleAdminCancel(b._id)}
                        >
                          Cancel
                        </button>
                      )}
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
