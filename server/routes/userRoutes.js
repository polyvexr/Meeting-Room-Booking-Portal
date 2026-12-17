const express = require('express');
const {
  listFacilitiesManagers,
  createFacilitiesManager,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('ADMIN'));
router.get('/facilities-managers', listFacilitiesManagers);
router.post('/facilities-managers', createFacilitiesManager);

module.exports = router;
