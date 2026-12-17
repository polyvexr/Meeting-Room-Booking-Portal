import { useEffect, useState } from 'react';
import { getAvailableSlots } from '../services/api';

export function formatLocalDate(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateString() {
  return formatLocalDate(new Date());
}

export function getMaxBookingDateString() {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return formatLocalDate(d);
}

export function isBookingUpcoming(booking) {
  if (!booking || booking.status !== 'BOOKED') return false;
  const now = new Date();
  const todayStr = formatLocalDate(now);
  if (booking.date > todayStr) return true;
  if (booking.date < todayStr) return false;
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  return booking.endTime > currentTime;
}

export default function SlotSelector({
  roomId,
  date,
  onDateChange,
  excludeBookingId,
  selectedStart,
  selectedEnd,
  onRangeChange,
}) {
  const [slots, setSlots] = useState([]);
  const [hasUserBooking, setHasUserBooking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const minDate = getTodayDateString();
  const maxDate = getMaxBookingDateString();

  useEffect(() => {
    if (!roomId || !date) return;

    let active = true;
    async function loadSlots() {
      setLoading(true);
      setError('');
      try {
        const params = { roomId, date };
        if (excludeBookingId) params.excludeBookingId = excludeBookingId;
        const res = await getAvailableSlots(params);
        if (!active) return;
        setSlots(res.data.slots || []);
        setHasUserBooking(Boolean(res.data.hasUserBookingOnDate));
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || 'Failed to load available time slots');
        setSlots([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSlots();
    return () => {
      active = false;
    };
  }, [roomId, date, excludeBookingId]);

  function handleSlotClick(clickedIndex) {
    const clickedSlot = slots[clickedIndex];
    if (!clickedSlot || !clickedSlot.isAvailable) return;

    if (!selectedStart || !selectedEnd) {
      onRangeChange(clickedSlot.startTime, clickedSlot.endTime);
      return;
    }

    const currentStartIdx = slots.findIndex((s) => s.startTime === selectedStart);
    const currentEndIdx = slots.findIndex((s) => s.endTime === selectedEnd);

    // Clicking before start or after a gap starts a fresh 1-slot selection.
    if (currentStartIdx === -1 || clickedIndex <= currentStartIdx || clickedIndex - currentStartIdx >= 4) {
      onRangeChange(clickedSlot.startTime, clickedSlot.endTime);
      return;
    }

    // If clicking the exact end slot again, reset to that single slot.
    if (clickedIndex === currentEndIdx) {
      onRangeChange(clickedSlot.startTime, clickedSlot.endTime);
      return;
    }

    // Verify every slot between currentStartIdx and clickedIndex is available.
    const allContiguousAvailable = slots
      .slice(currentStartIdx, clickedIndex + 1)
      .every((s) => s.isAvailable);

    if (allContiguousAvailable) {
      onRangeChange(slots[currentStartIdx].startTime, clickedSlot.endTime);
    } else {
      onRangeChange(clickedSlot.startTime, clickedSlot.endTime);
    }
  }

  function isSlotSelected(slot) {
    if (!selectedStart || !selectedEnd) return false;
    return slot.startTime >= selectedStart && slot.endTime <= selectedEnd;
  }

  return (
    <div>
      <div className="form-group" style={{ maxWidth: '240px', marginBottom: '12px' }}>
        <label htmlFor="slot-date-picker">Select Date (up to 30 days ahead)</label>
        <input
          id="slot-date-picker"
          type="date"
          min={minDate}
          max={maxDate}
          value={date}
          onChange={(e) => {
            onRangeChange('', '');
            onDateChange(e.target.value);
          }}
        />
      </div>

      {hasUserBooking && (
        <div className="alert alert-info">
          You already have an active booking for this room on {date}. Only one active booking per room per day is allowed.
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <p className="muted-text">Loading available time slots...</p>}

      {!loading && !error && slots.length === 0 && (
        <p className="muted-text">No time slots configured for this room.</p>
      )}

      {!loading && slots.length > 0 && (
        <>
          <p className="muted-text">
            Click a slot to select it, then optionally click a later available slot (up to 4 consecutive slots).
          </p>
          <div className="slots-grid">
            {slots.map((slot, index) => {
              const selected = isSlotSelected(slot);
              const classNames = ['slot-btn'];
              if (selected) classNames.push('selected');
              else if (slot.isBooked) classNames.push('booked');
              else if (slot.isPast) classNames.push('past');

              return (
                <button
                  key={slot.startTime}
                  type="button"
                  disabled={!slot.isAvailable}
                  className={classNames.join(' ')}
                  onClick={() => handleSlotClick(index)}
                >
                  <div>{slot.startTime} - {slot.endTime}</div>
                  <div style={{ fontSize: '0.7rem', opacity: 0.85 }}>
                    {selected
                      ? 'Selected'
                      : slot.isBooked
                      ? 'Booked'
                      : slot.isPast
                      ? 'Past'
                      : 'Available'}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
