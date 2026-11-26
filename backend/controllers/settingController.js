const Setting = require('../models/Setting');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/settings
const getSettings = asyncHandler(async (req, res) => {
  const settings = await Setting.getConfig();
  res.json({
    success: true,
    settings,
  });
});

// PUT /api/settings
const updateSettings = asyncHandler(async (req, res) => {
  const config = await Setting.getConfig();
  const allowedFields = [
    'libraryName',
    'defaultBorrowDays',
    'finePerDay',
    'maxBooksPerMember',
    'reservationHoldDays',
    'allowStudentSelfReserve',
    'contactEmail',
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      config[field] = req.body[field];
    }
  });

  await config.save();
  res.json({
    success: true,
    message: 'Library settings updated.',
    settings: config,
  });
});

module.exports = {
  getSettings,
  updateSettings,
};
