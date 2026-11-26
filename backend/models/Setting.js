const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'library_config',
      unique: true,
    },
    libraryName: {
      type: String,
      default: 'Athenaeum Smart Library',
      trim: true,
    },
    defaultBorrowDays: {
      type: Number,
      default: Number(process.env.DEFAULT_BORROW_DAYS) || 14,
      min: 1,
      max: 90,
    },
    finePerDay: {
      type: Number,
      default: Number(process.env.FINE_PER_DAY) || 1.5,
      min: 0,
      max: 100,
    },
    maxBooksPerMember: {
      type: Number,
      default: 5,
      min: 1,
      max: 20,
    },
    reservationHoldDays: {
      type: Number,
      default: 3,
      min: 1,
      max: 14,
    },
    allowStudentSelfReserve: {
      type: Boolean,
      default: true,
    },
    contactEmail: {
      type: String,
      default: 'library@athenaeum.edu',
      trim: true,
    },
  },
  { timestamps: true }
);

settingSchema.statics.getConfig = async function () {
  let config = await this.findOne({ key: 'library_config' });
  if (!config) {
    config = await this.create({ key: 'library_config' });
  }
  return config;
};

module.exports = mongoose.model('Setting', settingSchema);
