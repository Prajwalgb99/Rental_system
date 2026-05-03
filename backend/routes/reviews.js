// backend/routes/reviews.js
const express = require('express');
const router = express.Router();
const {
  getPropertyReviews,
  createReview,
  deleteReview,
  canReview,
} = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/auth');
const { validateReview } = require('../middleware/validation');

// GET /api/reviews/property/:propertyId - Public
router.get('/property/:propertyId', getPropertyReviews);

// GET /api/reviews/can-review/:propertyId - Tenant check
router.get('/can-review/:propertyId', protect, authorize('tenant'), canReview);

// POST /api/reviews/property/:propertyId - Tenant creates review
router.post('/property/:propertyId', protect, authorize('tenant'), validateReview, createReview);

// DELETE /api/reviews/:id - Tenant deletes own review
router.delete('/:id', protect, authorize('tenant'), deleteReview);

module.exports = router;
