// backend/controllers/propertyController.js
const Property = require('../models/Property');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

// @desc    Get all properties with filter, search, pagination
// @route   GET /api/properties
// @access  Public
const getProperties = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 9,
    location,
    minRent,
    maxRent,
    availability,
    propertyType,
    bedrooms,
    sort = '-createdAt',
  } = req.query;

  const filter = {};

  // Location filter (case-insensitive substring)
  if (location) {
    filter.location = { $regex: location.trim(), $options: 'i' };
  }

  // Price range filter
  if (minRent !== undefined || maxRent !== undefined) {
    filter.rent = {};
    if (minRent !== undefined) filter.rent.$gte = Number(minRent);
    if (maxRent !== undefined) filter.rent.$lte = Number(maxRent);
  }

  // Availability filter
  if (availability !== undefined) {
    filter.availability = availability === 'true';
  }

  // Property type filter
  if (propertyType) {
    filter.propertyType = propertyType;
  }

  // Bedrooms filter (exact or 4+ grouped)
  if (bedrooms !== undefined) {
    const bedroomCount = Number(bedrooms);
    if (!Number.isNaN(bedroomCount)) {
      filter.bedrooms = bedroomCount >= 4 ? { $gte: 4 } : bedroomCount;
    }
  }

  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
  const skip = (pageNum - 1) * limitNum;

  const [properties, total] = await Promise.all([
    Property.find(filter)
      .populate('ownerId', 'name email')
      .sort(sort)
      .skip(skip)
      .limit(limitNum),
    Property.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: properties,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  });
});

// @desc    Get single property
// @route   GET /api/properties/:id
// @access  Public
const getProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id)
    .populate('ownerId', 'name email');

  if (!property) {
    throw new AppError('Property not found', 404);
  }

  res.status(200).json({ success: true, data: property });
});

// @desc    Create property
// @route   POST /api/properties
// @access  Private (owner only)
const createProperty = asyncHandler(async (req, res) => {
  const {
    title, rent, location, description, availability,
    bedrooms, bathrooms, propertyType, images,
  } = req.body;

  const property = await Property.create({
    title,
    rent,
    location,
    description,
    availability: availability !== undefined ? availability : true,
    bedrooms,
    bathrooms,
    propertyType,
    images: images || [],
    ownerId: req.user._id,
  });

  const populated = await property.populate('ownerId', 'name email');

  res.status(201).json({ success: true, data: populated });
});

// @desc    Update property
// @route   PUT /api/properties/:id
// @access  Private (owner only - own property)
const updateProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id);

  if (!property) {
    throw new AppError('Property not found', 404);
  }

  if (property.ownerId.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized to update this property', 403);
  }

  const allowedFields = [
    'title', 'rent', 'location', 'description',
    'availability', 'bedrooms', 'bathrooms', 'propertyType', 'images',
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      property[field] = req.body[field];
    }
  });

  await property.save();
  const populated = await property.populate('ownerId', 'name email');

  res.status(200).json({ success: true, data: populated });
});

// @desc    Delete property
// @route   DELETE /api/properties/:id
// @access  Private (owner only - own property)
const deleteProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id);

  if (!property) {
    throw new AppError('Property not found', 404);
  }

  if (property.ownerId.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized to delete this property', 403);
  }

  await property.deleteOne();

  res.status(200).json({ success: true, message: 'Property deleted successfully' });
});

// @desc    Get owner's properties
// @route   GET /api/properties/my-properties
// @access  Private (owner only)
const getMyProperties = asyncHandler(async (req, res) => {
  const properties = await Property.find({ ownerId: req.user._id })
    .sort('-createdAt');

  res.status(200).json({ success: true, data: properties });
});

module.exports = {
  getProperties,
  getProperty,
  createProperty,
  updateProperty,
  deleteProperty,
  getMyProperties,
};
