const mongoose = require('mongoose');

const fineSchema = new mongoose.Schema(
  {
    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
      required: [true, 'Transaction reference is required'],
      unique: true,
    },
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      required: [true, 'Member reference is required'],
    },
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: [true, 'Book reference is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Fine amount is required'],
      min: [0, 'Fine amount cannot be negative'],
    },
    daysOverdue: {
      type: Number,
      required: [true, 'Days overdue is required'],
      min: [1, 'Days overdue must be at least 1'],
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'paid', 'waived'],
        message: 'Fine status must be pending, paid, or waived',
      },
      default: 'pending',
    },
    paidAt: {
      type: Date,
      default: null,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'card', 'online', 'waiver', ''],
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

fineSchema.index({ member: 1, status: 1 });
fineSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Fine', fineSchema);
