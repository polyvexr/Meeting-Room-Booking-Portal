const express = require('express');
const { getFloors, createFloor, updateFloor } = require('../controllers/floorController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/', getFloors);
router.post('/', authorize('ADMIN'), createFloor);
router.put('/:id', authorize('ADMIN'), updateFloor);

module.exports = router;
