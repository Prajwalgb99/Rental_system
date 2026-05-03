// backend/controllers/uploadController.js
const { cloudinary } = require('../config/cloudinary');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

// @desc    Upload single image to Cloudinary
// @route   POST /api/upload
// @access  Private
const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('No file uploaded', 400);
  }

  // The file has already been uploaded to Cloudinary via multer middleware
  res.status(200).json({
    success: true,
    url: req.file.path, // Cloudinary secure URL
    publicId: req.file.filename,
  });
});

// @desc    Upload multiple images to Cloudinary
// @route   POST /api/upload/multiple
// @access  Private
const uploadMultipleImages = asyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    throw new AppError('No files uploaded', 400);
  }

  const urls = req.files.map((file) => file.path);

  res.status(200).json({
    success: true,
    urls,
    count: urls.length,
  });
});

// @desc    Delete image from Cloudinary
// @route   DELETE /api/upload/:publicId
// @access  Private
const deleteImage = asyncHandler(async (req, res) => {
  const { publicId } = req.params;

  if (!publicId) {
    throw new AppError('Public ID is required', 400);
  }

  const result = await cloudinary.uploader.destroy(
    `rental-properties/${publicId}`
  );

  if (result.result !== 'ok') {
    throw new AppError('Failed to delete image', 400);
  }

  res.status(200).json({ success: true, message: 'Image deleted successfully' });
});

module.exports = { uploadImage, uploadMultipleImages, deleteImage };
