import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import SlotSelector, { getTodayDateString } from '../components/SlotSelector';
import { createBooking, getRoomById } from '../services/api';

export default function RoomDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [date, setDate] = useState(getTodayDateString());
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [meetingTitle, setMeetingTitle] = useState('');
  const [attendeeCount, setAttendeeCount] = useState(1);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadRoom() {
      try {
        const res = await getRoomById(id);
        setRoom(res.data.room);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load room details');
      } finally {
        setLoading(false);
      }
    }
    loadRoom();
  }, [id]);

  async function handleBookSubmit(e) {
    e.preventDefault();
    setSubmitError('');

    if (!startTime || !endTime) {
      setSubmitError('Please select at least one available time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createBooking({
        roomId: room._id,
        date,
        startTime,
        endTime,
        meetingTitle,
        attendeeCount: Number(attendeeCount),
      });
      navigate(`/employee/bookings/${res.data.booking._id}`);
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Could not complete booking');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="page-container">
        <p className="muted-text">Loading room details...</p>
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="page-container">
        <div className="alert alert-error">{error || 'Room not found'}</div>
        <Link to="/employee/rooms" className="btn btn-secondary">
          Back to Browse Rooms
        </Link>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>{room.name}</h1>
          <p className="muted-text">
            {room.building?.name} · Floor {room.floor?.floorNumber}
          </p>
        </div>
        <Link to="/employee/rooms" className="btn btn-secondary">
          Back to Rooms
        </Link>
      </div>

      <div className="two-col-layout">
        <section className="card">
          <h2>Room Information</h2>
          <div className="detail-list">
            <span className="detail-label">Building</span>
            <span>{room.building?.name}</span>

            <span className="detail-label">Address</span>
            <span>{room.building?.address}</span>

            <span className="detail-label">Floor</span>
            <span>Floor {room.floor?.floorNumber}</span>

            <span className="detail-label">Max Capacity</span>
            <span>{room.capacity} attendees</span>

            <span className="detail-label">Office Hours</span>
            <span>
              {room.openingTime} - {room.closingTime}
            </span>

            <span className="detail-label">Slot Duration</span>
            <span>{room.slotDuration} minutes (max 4 slots)</span>

            <span className="detail-label">Facilities</span>
            <div className="tags-row">
              {room.facilities?.projector && <span className="badge">Projector</span>}
              {room.facilities?.videoCall && <span className="badge">Video Call</span>}
              {room.facilities?.whiteboard && <span className="badge">Whiteboard</span>}
              {!room.facilities?.projector &&
                !room.facilities?.videoCall &&
                !room.facilities?.whiteboard && <span className="muted-text">None</span>}
            </div>
          </div>
        </section>

        <section className="card">
          <h2>Available Time Slots & Booking</h2>

          <SlotSelector
            roomId={room._id}
            date={date}
            onDateChange={setDate}
            selectedStart={startTime}
            selectedEnd={endTime}
            onRangeChange={(start, end) => {
              setStartTime(start);
              setEndTime(end);
            }}
          />

          <form onSubmit={handleBookSubmit} className="form-stack" style={{ marginTop: '18px' }}>
            {submitError && <div className="alert alert-error">{submitError}</div>}

            <div className="alert alert-info" style={{ marginBottom: 0 }}>
              {startTime && endTime
                ? `Selected Slot: ${date}, ${startTime} - ${endTime}`
                : 'No time slot selected yet.'}
            </div>

            <div className="form-group">
              <label htmlFor="meeting-title">Meeting Title</label>
              <input
                id="meeting-title"
                type="text"
                required
                value={meetingTitle}
                onChange={(e) => setMeetingTitle(e.target.value)}
                placeholder="e.g. Sprint Planning"
              />
            </div>

            <div className="form-group">
              <label htmlFor="attendee-count">
                Attendee Count (1 - {room.capacity})
              </label>
              <input
                id="attendee-count"
                type="number"
                min={1}
                max={room.capacity}
                required
                value={attendeeCount}
                onChange={(e) => setAttendeeCount(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !startTime || !endTime}
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
