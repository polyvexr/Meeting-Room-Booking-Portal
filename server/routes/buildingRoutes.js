const express = require('express');
const {
  getBuildings,
  createBuilding,
  updateBuilding,
  deactivateBuilding,
} = require('../controllers/buildingController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/', getBuildings);
router.post('/', authorize('ADMIN'), createBuilding);
router.put('/:id', authorize('ADMIN'), updateBuilding);
router.patch('/:id/deactivate', authorize('ADMIN'), deactivateBuilding);

module.exports = router;
