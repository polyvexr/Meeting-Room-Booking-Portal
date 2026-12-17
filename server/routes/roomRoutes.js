const express = require('express');
const {
  getRooms,
  getRoomById,
  createRoom,
  updateRoom,
  deactivateRoom,
} = require('../controllers/roomController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/', getRooms);
router.get('/:id', getRoomById);
router.post('/', authorize('ADMIN'), createRoom);
router.put('/:id', authorize('ADMIN'), updateRoom);
router.patch('/:id/deactivate', authorize('ADMIN'), deactivateRoom);

module.exports = router;
