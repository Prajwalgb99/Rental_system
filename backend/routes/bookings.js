// backend/routes/bookings.js
const express = require('express');
const router = express.Router();
const {
  createBooking,
  getMyBookings,
  getOwnerRequests,
  updateBookingStatus,
  getBooking,
  cancelBooking,
} = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/auth');
const { validateBooking } = require('../middleware/validation');
const { body } = require('express-validator');
const { validate } = require('../middleware/validation');

// POST /api/bookings - Tenant creates booking
router.post('/', protect, authorize('tenant'), validateBooking, createBooking);

// GET /api/bookings/my-bookings - Tenant sees their bookings
router.get('/my-bookings', protect, authorize('tenant'), getMyBookings);

// GET /api/bookings/owner-requests - Owner sees incoming requests
router.get('/owner-requests', protect, authorize('owner'), getOwnerRequests);

// GET /api/bookings/:id - Get single booking (owner or tenant)
router.get('/:id', protect, getBooking);

// PATCH /api/bookings/:id/status - Owner accepts/rejects
router.patch(
  '/:id/status',
  protect,
  authorize('owner'),
  [
    body('status')
      .isIn(['approved', 'rejected'])
      .withMessage('Status must be approved or rejected'),
    validate,
  ],
  updateBookingStatus
);

// DELETE /api/bookings/:id - Tenant cancels pending booking
router.delete('/:id', protect, authorize('tenant'), cancelBooking);

module.exports = router;
