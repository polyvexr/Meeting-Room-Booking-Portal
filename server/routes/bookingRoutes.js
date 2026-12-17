const express = require('express');
const {
  getAvailableSlots,
  createBooking,
  getBookings,
  getBookingById,
  cancelBooking,
  rescheduleBooking,
} = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/available-slots', getAvailableSlots);
router.get('/', getBookings);
router.get('/:id', getBookingById);
router.post('/', authorize('EMPLOYEE'), createBooking);
router.patch('/:id/cancel', authorize('EMPLOYEE', 'ADMIN'), cancelBooking);
router.patch('/:id/reschedule', authorize('EMPLOYEE'), rescheduleBooking);

module.exports = router;
