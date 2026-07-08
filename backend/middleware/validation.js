// backend/middleware/validation.js
const { body, query, param, validationResult } = require('express-validator');
const { AppError } = require('./errorHandler');

// Handle validation errors
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => e.msg).join('. ');
    throw new AppError(messages, 400);
  }
  next();
};

// Auth validations
const validateSignup = [
  body('name').trim().notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').isIn(['owner', 'tenant']).withMessage('Role must be owner or tenant'),
  validate,
];

const validateLogin = [
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
];

// Property validations
const validateProperty = [
  body('title').trim().notEmpty().withMessage('Title is required')
    .isLength({ min: 5, max: 100 }).withMessage('Title must be 5-100 characters'),
  body('rent').isNumeric().withMessage('Rent must be a number')
    .isFloat({ min: 0 }).withMessage('Rent cannot be negative'),
  body('location').trim().notEmpty().withMessage('Location is required'),
  body('description').trim().notEmpty().withMessage('Description is required')
    .isLength({ min: 20 }).withMessage('Description must be at least 20 characters'),
  body('availability').optional().isBoolean().withMessage('Availability must be boolean'),
  body('bedrooms').optional().isInt({ min: 0 }).withMessage('Bedrooms must be a non-negative integer'),
  body('bathrooms').optional().isInt({ min: 0 }).withMessage('Bathrooms must be a non-negative integer'),
  body('propertyType').optional()
    .isIn(['apartment', 'house', 'villa', 'studio', 'commercial'])
    .withMessage('Invalid property type'),
  validate,
];

// Booking validations
const validateBooking = [
  body('propertyId').isMongoId().withMessage('Valid property ID is required'),
  body('message').optional().trim().isLength({ max: 500 }).withMessage('Message cannot exceed 500 characters'),
  body('moveInDate').optional().isISO8601().withMessage('Invalid date format'),
  body('duration').optional().isInt({ min: 1 }).withMessage('Duration must be at least 1 month'),
  validate,
];

// Review validations
const validateReview = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').trim().notEmpty().withMessage('Comment is required')
    .isLength({ min: 10, max: 1000 }).withMessage('Comment must be 10-1000 characters'),
  validate,
];

// Property query validations
const validatePropertyQuery = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be 1-50'),
  query('minRent').optional().isFloat({ min: 0 }).withMessage('minRent must be non-negative'),
  query('maxRent').optional().isFloat({ min: 0 }).withMessage('maxRent must be non-negative'),
  query('bedrooms').optional().isInt({ min: 0 }).withMessage('Bedrooms filter must be a non-negative integer'),
  query('sort').optional().isIn(['rent', '-rent', 'averageRating', '-averageRating', 'createdAt', '-createdAt']).withMessage('Invalid sort option'),
  validate,
];

module.exports = {
  validateSignup,
  validateLogin,
  validateProperty,
  validateBooking,
  validateReview,
  validatePropertyQuery,
  validate,
};
