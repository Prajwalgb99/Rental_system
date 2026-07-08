const Property = require('../models/Property');
const Booking = require('../models/Booking');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

exports.getAnalytics = asyncHandler(async (req, res) => {
  const ownerId = req.user._id;

  const [propertyStats, bookingStats, bookingByProperty, revenueStats] = await Promise.all([
    Property.aggregate([
      { $match: { ownerId } },
      { $group: { _id: null, total: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $match: { ownerId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $match: { ownerId } },
      { $group: { _id: '$propertyId', count: { $sum: 1 } } },
      { $lookup: { from: 'properties', localField: '_id', foreignField: '_id', as: 'property' } },
      { $unwind: '$property' },
      { $project: { _id: 1, count: 1, title: '$property.title' } },
      { $sort: { count: -1 } },
    ]),
    Booking.aggregate([
      { $match: { ownerId, status: 'approved' } },
      { $lookup: { from: 'properties', localField: 'propertyId', foreignField: '_id', as: 'property' } },
      { $unwind: '$property' },
      { $group: { _id: null, totalRevenue: { $sum: '$property.rent' } } },
    ]),
  ]);

  const totalProperties = propertyStats[0]?.total || 0;
  const totalRevenue = revenueStats[0]?.totalRevenue || 0;
  const bookingsByStatus = bookingStats.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  res.status(200).json({
    success: true,
    data: {
      totalProperties,
      totalRevenue,
      bookingsByStatus,
      bookingsPerProperty: bookingByProperty.map((item) => ({
        propertyId: item._id,
        title: item.title,
        count: item.count,
      })),
    },
  });
});
