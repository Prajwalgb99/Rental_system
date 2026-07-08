// backend/controllers/bookingController.js
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const Notification = require('../models/Notification');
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

  // Create notification for owner
  await Notification.create({
    recipient: property.ownerId,
    sender: req.user._id,
    bookingId: booking._id,
    type: 'booking_request',
    title: 'New Booking Request',
    message: `${req.user.name} has submitted a booking request for your property: ${property.title}.`,
  });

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

  if (!['approved', 'rejected', 'cancelled', 'completed'].includes(status)) {
    throw new AppError('Invalid status', 400);
  }

  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  if (booking.ownerId.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized to update this booking', 403);
  }

  // Handle state transitions
  if (booking.status === 'pending' && !['approved', 'rejected'].includes(status)) {
    throw new AppError('Pending bookings can only be approved or rejected', 400);
  }
  if (booking.status === 'approved' && !['cancelled', 'completed'].includes(status)) {
    throw new AppError('Approved bookings can only be cancelled or completed', 400);
  }
  if (['rejected', 'cancelled', 'completed'].includes(booking.status)) {
    throw new AppError('Cannot update status of a finalized booking', 400);
  }

  if (status === 'approved') {  
    const property = await Property.findById(booking.propertyId);
    if (!property.availability) {
      throw new AppError('Property is no longer available', 400);
    }
    
    // Mark property as unavailable
    property.availability = false;
    await property.save();

    // Reject all other pending requests for this property
    await Booking.updateMany(
      { propertyId: booking.propertyId, status: 'pending', _id: { $ne: booking._id } },
      { $set: { status: 'rejected' } }
    );
  } else if (status === 'cancelled' || status === 'completed') {
    // Restore property availability
    const property = await Property.findById(booking.propertyId);
    if (property) {
      property.availability = true;
      await property.save();
    }
  }

  booking.status = status;
  await booking.save();

  const populated = await booking.populate([
    { path: 'propertyId', select: 'title location rent images' },
    { path: 'tenantId', select: 'name email' },
  ]);

  if (['approved', 'rejected'].includes(status)) {
    await Notification.create({
      recipient: booking.tenantId,
      sender: req.user._id,
      bookingId: booking._id,
      type: 'booking_status',
      title: `Booking Request ${status === 'approved' ? 'Approved' : 'Rejected'}`,
      message: `Your booking request for ${populated.propertyId?.title || 'your selected property'} has been ${status} by the owner.`,
    });
  }

  res.status(200).json({ success: true, data: populated });
});

// @desc    Get single booking
// @route   GET /api/bookings/:id
// @access  Private(Tenet or Owner)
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

  if (booking.status === 'pending') {
    // If pending, just delete the request
    await booking.deleteOne();
    return res.status(200).json({ success: true, message: 'Booking request cancelled successfully' });
  } else if (booking.status === 'approved') {
    // If approved, mark as cancelled and restore property availability
    booking.status = 'cancelled';
    await booking.save();

    const property = await Property.findById(booking.propertyId);
    if (property) {
      property.availability = true;
      await property.save();
    }
    return res.status(200).json({ success: true, message: 'Approved booking cancelled successfully' });
  } else {
    throw new AppError('Cannot cancel a rejected, cancelled, or completed booking', 400);
  }
});

module.exports = {
  createBooking,
  getMyBookings,
  getOwnerRequests,
  updateBookingStatus,
  getBooking,
  cancelBooking,
};
