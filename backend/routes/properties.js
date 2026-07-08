// backend/routes/properties.js
const express = require('express');
const router = express.Router();
const {
  getProperties,
  getProperty,
  createProperty,
  updateProperty,
  deleteProperty,
  getMyProperties,
} = require('../controllers/propertyController');
const { chatProperty } = require('../controllers/aiController');
const { protect, authorize } = require('../middleware/auth');
const { validateProperty, validatePropertyQuery } = require('../middleware/validation');

// GET /api/properties - Public, with filter/search/pagination
router.get('/', validatePropertyQuery, getProperties);

// GET /api/properties/my-properties - Owner's own properties
router.get('/my-properties', protect, authorize('owner'), getMyProperties);

// POST /api/properties/:id/chat - Public AI chat about a property
router.post('/:id/chat', chatProperty);

// GET /api/properties/:id - Public
router.get('/:id', getProperty);

// POST /api/properties - Owner only
router.post('/', protect, authorize('owner'), validateProperty, createProperty);

// PUT /api/properties/:id - Owner only (own property)
router.put('/:id', protect, authorize('owner'), validateProperty, updateProperty);

// DELETE /api/properties/:id - Owner only (own property)
router.delete('/:id', protect, authorize('owner'), deleteProperty);

module.exports = router;
