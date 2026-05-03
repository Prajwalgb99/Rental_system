// backend/models/Property.js
const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    minlength: [5, 'Title must be at least 5 characters'],
    maxlength: [100, 'Title cannot exceed 100 characters'],
  },
  rent: {
    type: Number,
    required: [true, 'Rent is required'],
    min: [0, 'Rent cannot be negative'],
  },
  location: {
    type: String,
    required: [true, 'Location is required'],
    trim: true,
    maxlength: [200, 'Location cannot exceed 200 characters'],
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    minlength: [20, 'Description must be at least 20 characters'],
    maxlength: [2000, 'Description cannot exceed 2000 characters'],
  },
  availability: {
    type: Boolean,
    default: true,
  },
  images: [{
    type: String,
    validate: {
      validator: (v) => /^https?:\/\/.+/.test(v),
      message: 'Image must be a valid URL',
    },
  }],
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  bedrooms: {
    type: Number,
    default: 1,
    min: 0,
  },
  bathrooms: {
    type: Number,
    default: 1,
    min: 0,
  },
  propertyType: {
    type: String,
    enum: ['apartment', 'house', 'villa', 'studio', 'commercial'],
    default: 'apartment',
  },
  averageRating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5,
  },
  reviewCount: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
});

// Index for search/filter performance
propertySchema.index({ location: 'text', title: 'text' });
propertySchema.index({ rent: 1 });
propertySchema.index({ ownerId: 1 });
propertySchema.index({ availability: 1 });

module.exports = mongoose.model('Property', propertySchema);
