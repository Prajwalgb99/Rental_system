const express = require('express');
const router = express.Router();
const { getAnalytics } = require('../controllers/ownerController');
const { protect, authorize } = require('../middleware/auth');

router.get('/analytics', protect, authorize('owner'), getAnalytics);

module.exports = router;
