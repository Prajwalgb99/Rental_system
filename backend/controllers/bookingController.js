// backend/controllers/bookingController.js
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

// @desc    Create booking request (tenant)
// @route   POST /api/bookings
// @access  Private (tenant only)
const createBooking = asyncHandler(async (req, res) => {
  const { propertyId, message, moveInDate, duration } = req.body;

  const property = await Property.findById(propertyId);
  if (!property) {
    throw new AppError('Property not found', 404);
  }

  if (!property.availability) {
    throw new AppError('This property is not available for booking', 400);
  }

  // Prevent owner from booking their own property
  if (property.ownerId.toString() === req.user._id.toString()) {
    throw new AppError('You cannot book your own property', 400);
  }

  // Check if already requested
  const existing = await Booking.findOne({
    propertyId,
    tenantId: req.user._id,
  });

  if (existing) {
    throw new AppError('You have already sent a booking request for this property', 400);
  }

  const booking = await Booking.create({
    propertyId,
    tenantId: req.user._id,
    ownerId: property.ownerId,
    message,
    moveInDate,
    duration,
  });

  const populated = await booking.populate([
    { path: 'propertyId', select: 'title location rent images' },
    { path: 'tenantId', select: 'name email' },
    { path: 'ownerId', select: 'name email' },
  ]);

  res.status(201).json({ success: true, data: populated });
});

// @desc    Get tenant's own bookings
// @route   GET /api/bookings/my-bookings
// @access  Private (tenant only)
const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ tenantId: req.user._id })
    .populate('propertyId', 'title location rent images availability')
    .populate('ownerId', 'name email')
    .sort('-createdAt');

  res.status(200).json({ success: true, data: bookings });
});

// @desc    Get incoming booking requests for owner
// @route   GET /api/bookings/owner-requests
// @access  Private (owner only)
const getOwnerRequests = asyncHandler(async (req, res) => {
  const { status, propertyId } = req.query;
  const filter = { ownerId: req.user._id };

  if (status) filter.status = status;
  if (propertyId) filter.propertyId = propertyId;

  const bookings = await Booking.find(filter)
    .populate('propertyId', 'title location rent images')
    .populate('tenantId', 'name email')
    .sort('-createdAt');

  res.status(200).json({ success: true, data: bookings });
});

// @desc    Update booking status (owner accepts/rejects)
// @route   PATCH /api/bookings/:id/status
// @access  Private (owner only)
const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  if (!['approved', 'rejected'].includes(status)) {
    throw new AppError('Status must be approved or rejected', 400);
  }

  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  if (booking.ownerId.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized to update this booking', 403);
  }

  if (booking.status !== 'pending') {
    throw new AppError('Can only update pending bookings', 400);
  }

  booking.status = status;
  await booking.save();

  const populated = await booking.populate([
    { path: 'propertyId', select: 'title location rent images' },
    { path: 'tenantId', select: 'name email' },
  ]);

  res.status(200).json({ success: true, data: populated });
});

// @desc    Get single booking
// @route   GET /api/bookings/:id
// @access  Private
const getBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('propertyId', 'title location rent images')
    .populate('tenantId', 'name email')
    .populate('ownerId', 'name email');

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  const isOwner = booking.ownerId._id.toString() === req.user._id.toString();
  const isTenant = booking.tenantId._id.toString() === req.user._id.toString();

  if (!isOwner && !isTenant) {
    throw new AppError('Not authorized to view this booking', 403);
  }

  res.status(200).json({ success: true, data: booking });
});

// @desc    Cancel booking (tenant cancels pending booking)
// @route   DELETE /api/bookings/:id
// @access  Private (tenant only)
const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  if (booking.tenantId.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized to cancel this booking', 403);
  }

  if (booking.status !== 'pending') {
    throw new AppError('Can only cancel pending bookings', 400);
  }

  await booking.deleteOne();

  res.status(200).json({ success: true, message: 'Booking cancelled successfully' });
});

module.exports = {
  createBooking,
  getMyBookings,
  getOwnerRequests,
  updateBookingStatus,
  getBooking,
  cancelBooking,
};
