// backend/routes/upload.js
const express = require('express');
const router = express.Router();
const { uploadImage, uploadMultipleImages, deleteImage } = require('../controllers/uploadController');
const { protect } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');

// POST /api/upload - Single image
router.post('/', protect, upload.single('image'), uploadImage);

// POST /api/upload/multiple - Multiple images (max 5)
router.post('/multiple', protect, upload.array('images', 5), uploadMultipleImages);

// DELETE /api/upload/:publicId - Delete image
router.delete('/:publicId', protect, deleteImage);

module.exports = router;
