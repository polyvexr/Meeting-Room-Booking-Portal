const crypto = require('crypto');
const Booking = require('../models/Booking');
const Room = require('../models/Room');

function formatDateLocal(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTodayDateString() {
  return formatDateLocal(new Date());
}

function getMaxBookingDateString() {
  const maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + 30);
  return formatDateLocal(maxDate);
}

function getCurrentMinutesOfDay() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

function isValidDateString(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  );
}

function isValidTimeString(timeStr) {
  if (!/^\d{2}:\d{2}$/.test(timeStr)) return false;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}

function toMinutes(timeStr) {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

function toTimeString(totalMinutes) {
  const hours = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const minutes = String(totalMinutes % 60).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function validateDateWindow(dateStr) {
  if (!isValidDateString(dateStr)) {
    return 'Invalid date format. Expected YYYY-MM-DD';
  }
  const todayStr = getTodayDateString();
  const maxDateStr = getMaxBookingDateString();
  if (dateStr < todayStr) {
    return 'Bookings cannot be made for past dates';
  }
  if (dateStr > maxDateStr) {
    return 'Bookings can only be made up to 30 days ahead';
  }
  return null;
}

function buildSlotsForBooking(room, dateStr, startTime, endTime) {
  if (!isValidTimeString(startTime) || !isValidTimeString(endTime)) {
    return { error: 'Start time and end time must be in HH:MM format' };
  }

  const slotDuration = room.slotDuration || 30;
  const openMin = toMinutes(room.openingTime || '09:00');
  const closeMin = toMinutes(room.closingTime || '18:00');
  const startMin = toMinutes(startTime);
  const endMin = toMinutes(endTime);

  if (startMin >= endMin) {
    return { error: 'End time must be after start time' };
  }
  if (startMin < openMin || endMin > closeMin) {
    return {
      error: `Booking must be within room hours (${room.openingTime} - ${room.closingTime})`,
    };
  }
  if ((startMin - openMin) % slotDuration !== 0 || (endMin - startMin) % slotDuration !== 0) {
    return {
      error: `Booking times must align with ${slotDuration}-minute slot boundaries`,
    };
  }

  const slotCount = (endMin - startMin) / slotDuration;
  if (slotCount < 1 || slotCount > 4) {
    return { error: 'A meeting must occupy between 1 and 4 consecutive slots' };
  }

  const todayStr = getTodayDateString();
  if (dateStr === todayStr && startMin <= getCurrentMinutesOfDay()) {
    return { error: 'Start time must be in the future for today' };
  }

  const slots = [];
  for (let m = startMin; m < endMin; m += slotDuration) {
    slots.push(toTimeString(m));
  }
  return { slots };
}

function isRoomFullyActive(room) {
  return Boolean(
    room &&
      room.isActive &&
      room.building &&
      room.building.isActive &&
      room.floor &&
      room.floor.isActive
  );
}

function generateReferenceNumber(dateStr) {
  const randomCode = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `MRB-${dateStr.replace(/-/g, '')}-${randomCode}`;
}

function handleDuplicateKeyError(error, res) {
  const keyPattern = error.keyPattern || {};
  if (keyPattern.employee) {
    return res.status(409).json({
      message: 'You already have an active booking for this room on this date',
    });
  }
  if (keyPattern.slots || keyPattern.room) {
    return res.status(409).json({
      message: 'Selected time slot overlaps with an existing active booking',
    });
  }
  return res.status(409).json({ message: 'Booking conflict occurred, please try again' });
}

async function getAvailableSlots(req, res) {
  try {
    const { roomId, date, excludeBookingId } = req.query;
    if (!roomId || !date) {
      return res.status(400).json({ message: 'roomId and date are required' });
    }

    const dateError = validateDateWindow(date);
    if (dateError) {
      return res.status(400).json({ message: dateError });
    }

    const room = await Room.findById(roomId)
      .populate('building', 'name isActive')
      .populate('floor', 'floorNumber isActive');

    if (!isRoomFullyActive(room)) {
      return res.status(404).json({ message: 'Room not found or currently deactivated' });
    }

    const bookingFilter = {
      room: room._id,
      date,
      status: 'BOOKED',
    };
    if (excludeBookingId) {
      bookingFilter._id = { $ne: excludeBookingId };
    }

    const activeBookings = await Booking.find(bookingFilter).select(
      'startTime endTime slots employee'
    );

    const slotDuration = room.slotDuration || 30;
    const openMin = toMinutes(room.openingTime || '09:00');
    const closeMin = toMinutes(room.closingTime || '18:00');
    const isToday = date === getTodayDateString();
    const nowMin = getCurrentMinutesOfDay();

    const slots = [];
    for (let m = openMin; m + slotDuration <= closeMin; m += slotDuration) {
      const slotStart = toTimeString(m);
      const slotEnd = toTimeString(m + slotDuration);
      const isPast = isToday && m <= nowMin;
      const isBooked = activeBookings.some((b) => {
        const bStart = toMinutes(b.startTime);
        const bEnd = toMinutes(b.endTime);
        return bStart < m + slotDuration && bEnd > m;
      });

      slots.push({
        startTime: slotStart,
        endTime: slotEnd,
        isPast,
        isBooked,
        isAvailable: !isPast && !isBooked,
      });
    }

    const hasUserBookingOnDate = activeBookings.some(
      (b) => String(b.employee) === String(req.user._id)
    );

    return res.status(200).json({
      room: {
        _id: room._id,
        name: room.name,
        slotDuration,
        openingTime: room.openingTime,
        closingTime: room.closingTime,
        capacity: room.capacity,
      },
      date,
      hasUserBookingOnDate,
      slots,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load available slots' });
  }
}

async function createBooking(req, res) {
  try {
    const roomId = req.body.roomId || req.body.room;
    const { meetingTitle, attendeeCount, date, startTime, endTime } = req.body;

    if (!roomId || !meetingTitle || !attendeeCount || !date || !startTime || !endTime) {
      return res.status(400).json({
        message: 'Room, meeting title, attendee count, date, start time, and end time are required',
      });
    }

    const dateError = validateDateWindow(date);
    if (dateError) {
      return res.status(400).json({ message: dateError });
    }

    const room = await Room.findById(roomId)
      .populate('building', 'name isActive')
      .populate('floor', 'floorNumber isActive');

    if (!isRoomFullyActive(room)) {
      return res.status(404).json({ message: 'Room not found or currently deactivated' });
    }

    const parsedAttendees = Number(attendeeCount);
    if (!Number.isInteger(parsedAttendees) || parsedAttendees < 1) {
      return res.status(400).json({ message: 'Attendee count must be a positive integer' });
    }
    if (parsedAttendees > room.capacity) {
      return res.status(400).json({
        message: `Attendee count (${parsedAttendees}) cannot exceed room capacity (${room.capacity})`,
      });
    }

    const slotResult = buildSlotsForBooking(room, date, startTime, endTime);
    if (slotResult.error) {
      return res.status(400).json({ message: slotResult.error });
    }

    const existingEmployeeBooking = await Booking.findOne({
      employee: req.user._id,
      room: room._id,
      date,
      status: 'BOOKED',
    });
    if (existingEmployeeBooking) {
      return res.status(409).json({
        message: 'You already have an active booking for this room on this date',
      });
    }

    const overlapping = await Booking.findOne({
      room: room._id,
      date,
      status: 'BOOKED',
      startTime: { $lt: endTime },
      endTime: { $gt: startTime },
    });
    if (overlapping) {
      return res.status(409).json({
        message: 'Selected time slot overlaps with an existing active booking',
      });
    }

    const booking = await Booking.create({
      referenceNumber: generateReferenceNumber(date),
      employee: req.user._id,
      room: room._id,
      meetingTitle: String(meetingTitle).trim(),
      attendeeCount: parsedAttendees,
      date,
      startTime,
      endTime,
      slots: slotResult.slots,
      status: 'BOOKED',
    });

    const populated = await Booking.findById(booking._id)
      .populate('employee', 'name email employeeId department')
      .populate({
        path: 'room',
        populate: [
          { path: 'building', select: 'name address' },
          { path: 'floor', select: 'floorNumber' },
        ],
      });

    return res.status(201).json({ booking: populated });
  } catch (error) {
    if (error.code === 11000) {
      return handleDuplicateKeyError(error, res);
    }
    return res.status(500).json({ message: error.message || 'Failed to create booking' });
  }
}

async function getBookings(req, res) {
  try {
    const filter = {};
    const { date, building, room, status } = req.query;

    if (date) {
      filter.date = date;
    }
    if (status && ['BOOKED', 'CANCELLED'].includes(status)) {
      filter.status = status;
    }

    if (req.user.role === 'EMPLOYEE') {
      filter.employee = req.user._id;
    } else if (req.user.role === 'FACILITIES_MANAGER') {
      const assignedBuildingId = req.user.building?._id || req.user.building;
      if (!assignedBuildingId) {
        return res.status(403).json({ message: 'No building assigned to this Facilities Manager' });
      }
      const buildingRooms = await Room.find({ building: assignedBuildingId }).select('_id');
      const buildingRoomIds = buildingRooms.map((r) => r._id);

      if (room) {
        const ownsRoom = buildingRoomIds.some((id) => String(id) === String(room));
        if (!ownsRoom) {
          return res.status(200).json({ bookings: [] });
        }
        filter.room = room;
      } else {
        filter.room = { $in: buildingRoomIds };
      }
    } else if (req.user.role === 'ADMIN') {
      if (room) {
        filter.room = room;
      } else if (building) {
        const buildingRooms = await Room.find({ building }).select('_id');
        filter.room = { $in: buildingRooms.map((r) => r._id) };
      }
    }

    const bookings = await Booking.find(filter)
      .populate('employee', 'name email employeeId department')
      .populate({
        path: 'room',
        populate: [
          { path: 'building', select: 'name address isActive' },
          { path: 'floor', select: 'floorNumber isActive' },
        ],
      })
      .sort({ date: 1, startTime: 1 });

    return res.status(200).json({ bookings });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load bookings' });
  }
}

async function getBookingById(req, res) {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('employee', 'name email employeeId department')
      .populate({
        path: 'room',
        populate: [
          { path: 'building', select: 'name address isActive' },
          { path: 'floor', select: 'floorNumber isActive' },
        ],
      });

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (req.user.role === 'EMPLOYEE') {
      if (String(booking.employee._id) !== String(req.user._id)) {
        return res.status(403).json({ message: 'Access denied to this booking' });
      }
    } else if (req.user.role === 'FACILITIES_MANAGER') {
      const assignedBuildingId = String(req.user.building?._id || req.user.building || '');
      const bookingBuildingId = String(booking.room?.building?._id || '');
      if (assignedBuildingId !== bookingBuildingId) {
        return res.status(403).json({ message: 'Access denied to bookings outside your building' });
      }
    }

    return res.status(200).json({ booking });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load booking' });
  }
}

async function cancelBooking(req, res) {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (req.user.role === 'EMPLOYEE' && String(booking.employee) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only cancel your own bookings' });
    }

    if (req.user.role === 'FACILITIES_MANAGER') {
      return res.status(403).json({ message: 'Facilities Managers cannot cancel bookings' });
    }

    if (booking.status === 'CANCELLED') {
      return res.status(400).json({ message: 'Booking is already cancelled' });
    }

    const todayStr = getTodayDateString();
    if (
      booking.date < todayStr ||
      (booking.date === todayStr && toMinutes(booking.endTime) <= getCurrentMinutesOfDay())
    ) {
      return res.status(400).json({ message: 'Past bookings cannot be cancelled' });
    }

    booking.status = 'CANCELLED';
    await booking.save();

    const populated = await Booking.findById(booking._id)
      .populate('employee', 'name email employeeId department')
      .populate({
        path: 'room',
        populate: [
          { path: 'building', select: 'name address' },
          { path: 'floor', select: 'floorNumber' },
        ],
      });

    return res.status(200).json({ booking: populated });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to cancel booking' });
  }
}

async function rescheduleBooking(req, res) {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (String(booking.employee) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only reschedule your own bookings' });
    }

    if (booking.status === 'CANCELLED') {
      return res.status(400).json({ message: 'Cancelled bookings cannot be rescheduled' });
    }

    const todayStr = getTodayDateString();
    if (
      booking.date < todayStr ||
      (booking.date === todayStr && toMinutes(booking.endTime) <= getCurrentMinutesOfDay())
    ) {
      return res.status(400).json({ message: 'Past bookings cannot be rescheduled' });
    }

    const nextDate = req.body.date || booking.date;
    const nextStartTime = req.body.startTime || booking.startTime;
    const nextEndTime = req.body.endTime || booking.endTime;
    const nextTitle =
      req.body.meetingTitle !== undefined
        ? String(req.body.meetingTitle).trim()
        : booking.meetingTitle;
    const nextAttendees =
      req.body.attendeeCount !== undefined
        ? Number(req.body.attendeeCount)
        : booking.attendeeCount;

    if (!nextTitle) {
      return res.status(400).json({ message: 'Meeting title cannot be empty' });
    }

    const dateError = validateDateWindow(nextDate);
    if (dateError) {
      return res.status(400).json({ message: dateError });
    }

    const room = await Room.findById(booking.room)
      .populate('building', 'name isActive')
      .populate('floor', 'floorNumber isActive');

    if (!isRoomFullyActive(room)) {
      return res.status(400).json({ message: 'Room is deactivated and cannot be rescheduled' });
    }

    if (!Number.isInteger(nextAttendees) || nextAttendees < 1) {
      return res.status(400).json({ message: 'Attendee count must be a positive integer' });
    }
    if (nextAttendees > room.capacity) {
      return res.status(400).json({
        message: `Attendee count (${nextAttendees}) cannot exceed room capacity (${room.capacity})`,
      });
    }

    const slotResult = buildSlotsForBooking(room, nextDate, nextStartTime, nextEndTime);
    if (slotResult.error) {
      return res.status(400).json({ message: slotResult.error });
    }

    const existingEmployeeBooking = await Booking.findOne({
      _id: { $ne: booking._id },
      employee: req.user._id,
      room: room._id,
      date: nextDate,
      status: 'BOOKED',
    });
    if (existingEmployeeBooking) {
      return res.status(409).json({
        message: 'You already have another active booking for this room on this date',
      });
    }

    const overlapping = await Booking.findOne({
      _id: { $ne: booking._id },
      room: room._id,
      date: nextDate,
      status: 'BOOKED',
      startTime: { $lt: nextEndTime },
      endTime: { $gt: nextStartTime },
    });
    if (overlapping) {
      return res.status(409).json({
        message: 'Selected time slot overlaps with an existing active booking',
      });
    }

    booking.date = nextDate;
    booking.startTime = nextStartTime;
    booking.endTime = nextEndTime;
    booking.slots = slotResult.slots;
    booking.meetingTitle = nextTitle;
    booking.attendeeCount = nextAttendees;

    await booking.save();

    const populated = await Booking.findById(booking._id)
      .populate('employee', 'name email employeeId department')
      .populate({
        path: 'room',
        populate: [
          { path: 'building', select: 'name address' },
          { path: 'floor', select: 'floorNumber' },
        ],
      });

    return res.status(200).json({ booking: populated });
  } catch (error) {
    if (error.code === 11000) {
      return handleDuplicateKeyError(error, res);
    }
    return res.status(500).json({ message: error.message || 'Failed to reschedule booking' });
  }
}

module.exports = {
  getAvailableSlots,
  createBooking,
  getBookings,
  getBookingById,
  cancelBooking,
  rescheduleBooking,
};
