const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Room name is required'],
      trim: true,
    },
    building: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Building',
      required: [true, 'Building is required'],
    },
    floor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Floor',
      required: [true, 'Floor is required'],
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1'],
    },
    facilities: {
      projector: { type: Boolean, default: false },
      videoCall: { type: Boolean, default: false },
      whiteboard: { type: Boolean, default: false },
    },
    openingTime: {
      type: String,
      default: '09:00',
      match: [/^\d{2}:\d{2}$/, 'openingTime must be in HH:MM format'],
    },
    closingTime: {
      type: String,
      default: '18:00',
      match: [/^\d{2}:\d{2}$/, 'closingTime must be in HH:MM format'],
    },
    slotDuration: {
      type: Number,
      default: 30,
      min: [15, 'Slot duration must be at least 15 minutes'],
      max: [120, 'Slot duration cannot exceed 120 minutes'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

roomSchema.index({ building: 1, floor: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Room', roomSchema);
