import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SlotSelector, { isBookingUpcoming } from '../components/SlotSelector';
import { cancelBooking, getBookingById, rescheduleBooking } from '../services/api';

export default function BookingDetailsPage() {
  const { id } = useParams();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [rescheduling, setRescheduling] = useState(false);
  const [nextDate, setNextDate] = useState('');
  const [nextStart, setNextStart] = useState('');
  const [nextEnd, setNextEnd] = useState('');
  const [nextTitle, setNextTitle] = useState('');
  const [nextAttendees, setNextAttendees] = useState(1);
  const [saving, setSaving] = useState(false);

  async function loadBooking() {
    setLoading(true);
    setError('');
    try {
      const res = await getBookingById(id);
      const b = res.data.booking;
      setBooking(b);
      setNextDate(b.date);
      setNextStart(b.startTime);
      setNextEnd(b.endTime);
      setNextTitle(b.meetingTitle);
      setNextAttendees(b.attendeeCount);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load booking details');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBooking();
  }, [id]);

  async function handleCancel() {
    if (!window.confirm('Cancel this booking and release its time slots?')) return;
    setError('');
    setMessage('');
    try {
      const res = await cancelBooking(booking._id);
      setBooking(res.data.booking);
      setRescheduling(false);
      setMessage('Booking cancelled successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel booking');
    }
  }

  async function handleRescheduleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!nextStart || !nextEnd) {
      setError('Please select a new time slot before saving.');
      return;
    }

    setSaving(true);
    try {
      const res = await rescheduleBooking(booking._id, {
        date: nextDate,
        startTime: nextStart,
        endTime: nextEnd,
        meetingTitle: nextTitle,
        attendeeCount: Number(nextAttendees),
      });
      setBooking(res.data.booking);
      setRescheduling(false);
      setMessage('Booking rescheduled successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reschedule booking');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="page-container">
        <p className="muted-text">Loading booking details...</p>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="page-container">
        <div className="alert alert-error">{error || 'Booking not found'}</div>
        <Link to="/employee/bookings" className="btn btn-secondary">
          Back to My Bookings
        </Link>
      </div>
    );
  }

  const canModify = isBookingUpcoming(booking);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Booking Details</h1>
          <p className="muted-text">Reference: {booking.referenceNumber}</p>
        </div>
        <Link to="/employee/bookings" className="btn btn-secondary">
          Back to My Bookings
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <section className="card">
        <div className="page-header" style={{ marginBottom: '12px' }}>
          <h2>{booking.meetingTitle}</h2>
          <span
            className={`badge ${
              booking.status === 'BOOKED' ? 'badge-success' : 'badge-error'
            }`}
          >
            {booking.status}
          </span>
        </div>

        <div className="detail-list">
          <span className="detail-label">Reference Number</span>
          <span>{booking.referenceNumber}</span>

          <span className="detail-label">Date</span>
          <span>{booking.date}</span>

          <span className="detail-label">Time</span>
          <span>
            {booking.startTime} - {booking.endTime}
          </span>

          <span className="detail-label">Room</span>
          <span>{booking.room?.name}</span>

          <span className="detail-label">Building</span>
          <span>
            {booking.room?.building?.name} ({booking.room?.building?.address})
          </span>

          <span className="detail-label">Floor</span>
          <span>Floor {booking.room?.floor?.floorNumber}</span>

          <span className="detail-label">Attendees</span>
          <span>
            {booking.attendeeCount} / {booking.room?.capacity}
          </span>

          <span className="detail-label">Booked On</span>
          <span>{new Date(booking.createdAt).toLocaleString()}</span>
        </div>

        {canModify && (
          <div className="actions-row" style={{ marginTop: '20px' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setRescheduling((prev) => !prev)}
            >
              {rescheduling ? 'Close Reschedule' : 'Reschedule Booking'}
            </button>
            <button type="button" className="btn btn-danger" onClick={handleCancel}>
              Cancel Booking
            </button>
          </div>
        )}
      </section>

      {canModify && rescheduling && (
        <section className="card">
          <h2>Reschedule Booking</h2>
          <SlotSelector
            roomId={booking.room?._id}
            date={nextDate}
            onDateChange={setNextDate}
            excludeBookingId={booking._id}
            selectedStart={nextStart}
            selectedEnd={nextEnd}
            onRangeChange={(s, e) => {
              setNextStart(s);
              setNextEnd(e);
            }}
          />

          <form onSubmit={handleRescheduleSubmit} className="form-stack" style={{ marginTop: '16px' }}>
            <div className="alert alert-info" style={{ marginBottom: 0 }}>
              {nextStart && nextEnd
                ? `New Slot: ${nextDate}, ${nextStart} - ${nextEnd}`
                : 'Select an available slot above'}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="resched-title">Meeting Title</label>
                <input
                  id="resched-title"
                  type="text"
                  required
                  value={nextTitle}
                  onChange={(e) => setNextTitle(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="resched-attendees">
                  Attendees (1 - {booking.room?.capacity})
                </label>
                <input
                  id="resched-attendees"
                  type="number"
                  min={1}
                  max={booking.room?.capacity}
                  required
                  value={nextAttendees}
                  onChange={(e) => setNextAttendees(e.target.value)}
                />
              </div>
            </div>

            <div className="actions-row">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving || !nextStart || !nextEnd}
              >
                {saving ? 'Saving...' : 'Save Reschedule'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setRescheduling(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
