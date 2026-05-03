// backend/models/Booking.js
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  propertyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: true,
  },
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'cancelled', 'completed'],
    default: 'pending',
  },
  message: {
    type: String,
    trim: true,
    maxlength: [500, 'Message cannot exceed 500 characters'],
  },
  moveInDate: {
    type: Date,
  },
  duration: {
    type: Number, // months
    min: 1,
  },
}, {
  timestamps: true,
});

// One active booking request per tenant per property
bookingSchema.index({ propertyId: 1, tenantId: 1 }, { unique: true });
bookingSchema.index({ ownerId: 1, status: 1 });
bookingSchema.index({ tenantId: 1, status: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
