// backend/controllers/reviewController.js
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const mongoose = require('mongoose');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

// @desc    Get all reviews for a property
// @route   GET /api/reviews/property/:propertyId
// @access  Public
const getPropertyReviews = asyncHandler(async (req, res) => {
  const { propertyId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(propertyId)) {
    throw new AppError('Invalid property id', 400);
  }

  const property = await Property.findById(propertyId);
  if (!property) {
    throw new AppError('Property not found', 404);
  }

  const reviews = await Review.find({ propertyId })
    .populate('userId', 'name')
    .sort('-createdAt');

  res.status(200).json({ success: true, data: reviews });
});

// @desc    Create review for a property (tenant only)
// @route   POST /api/reviews/property/:propertyId
// @access  Private (tenant only)
const createReview = asyncHandler(async (req, res) => {
  const { propertyId } = req.params;
  const { rating, comment } = req.body;

  if (!mongoose.Types.ObjectId.isValid(propertyId)) {
    throw new AppError('Invalid property id', 400);
  }

  const property = await Property.findById(propertyId);
  if (!property) {
    throw new AppError('Property not found', 404);
  }

  // Check tenant has an approved booking for this property
  const approvedBooking = await Booking.findOne({
    propertyId,
    tenantId: req.user._id,
    status: 'approved',
  });

  if (!approvedBooking) {
    throw new AppError(
      'You can only review properties where your booking has been approved',
      403
    );
  }

  // Check if already reviewed
  const existingReview = await Review.findOne({
    propertyId,
    userId: req.user._id,
  });

  if (existingReview) {
    throw new AppError('You have already reviewed this property', 400);
  }

  const review = await Review.create({
    propertyId,
    userId: req.user._id,
    rating,
    comment,
  });

  const populated = await review.populate('userId', 'name');

  res.status(201).json({ success: true, data: populated });
});

// @desc    Delete own review
// @route   DELETE /api/reviews/:id
// @access  Private (tenant only - own review)
const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    throw new AppError('Review not found', 404);
  }

  if (review.userId.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized to delete this review', 403);
  }

  await Review.findOneAndDelete({ _id: req.params.id });

  res.status(200).json({ success: true, message: 'Review deleted successfully' });
});

// @desc    Check if user can review a property
// @route   GET /api/reviews/can-review/:propertyId
// @access  Private (tenant only)
const canReview = asyncHandler(async (req, res) => {
  const { propertyId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(propertyId)) {
    return res.status(400).json({ success: false, message: 'Invalid property id' });
  }

  const approvedBooking = await Booking.findOne({
    propertyId,
    tenantId: req.user._id,
    status: 'approved',
  });

  const existingReview = await Review.findOne({
    propertyId,
    userId: req.user._id,
  });

  res.status(200).json({
    success: true,
    canReview: !!approvedBooking && !existingReview,
    hasReviewed: !!existingReview,
    hasApprovedBooking: !!approvedBooking,
    review: existingReview || null,
  });
});

module.exports = { getPropertyReviews, createReview, deleteReview, canReview };
