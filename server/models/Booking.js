const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  referenceNumber: {
    type: String,
    required: true,
    unique: true,
  },
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Employee is required'],
  },
  room: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: [true, 'Room is required'],
  },
  meetingTitle: {
    type: String,
    required: [true, 'Meeting title is required'],
    trim: true,
  },
  attendeeCount: {
    type: Number,
    required: [true, 'Attendee count is required'],
    min: [1, 'Attendee count must be at least 1'],
  },
  date: {
    type: String,
    required: [true, 'Booking date is required'],
    match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
  },
  startTime: {
    type: String,
    required: [true, 'Start time is required'],
    match: [/^\d{2}:\d{2}$/, 'startTime must be in HH:MM format'],
  },
  endTime: {
    type: String,
    required: [true, 'End time is required'],
    match: [/^\d{2}:\d{2}$/, 'endTime must be in HH:MM format'],
  },
  // Discrete slot start times (e.g. ['09:00', '09:30']) for atomic overlap prevention.
  slots: {
    type: [String],
    required: true,
  },
  status: {
    type: String,
    enum: ['BOOKED', 'CANCELLED'],
    default: 'BOOKED',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Prevent overlapping active bookings on the same room and date atomically.
bookingSchema.index(
  { room: 1, date: 1, slots: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'BOOKED' },
  }
);

// Enforce at most one active booking per employee per room per day.
bookingSchema.index(
  { employee: 1, room: 1, date: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'BOOKED' },
  }
);

module.exports = mongoose.model('Booking', bookingSchema);
