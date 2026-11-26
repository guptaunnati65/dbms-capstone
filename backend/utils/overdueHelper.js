const Transaction = require('../models/Transaction');

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Mark issued transactions whose dueDate has passed as 'overdue'.
 */
const syncOverdueTransactions = async () => {
  const now = new Date();
  await Transaction.updateMany(
    { status: 'issued', dueDate: { $lt: now } },
    { $set: { status: 'overdue' } }
  );
};

/**
 * Calculate overdue days and monetary fine based on dueDate, returnDate, and finePerDay.
 */
const calculateOverdueDetails = (dueDate, referenceDate = new Date(), finePerDay = 1.5) => {
  const due = new Date(dueDate);
  const ref = new Date(referenceDate);

  // Normalize to start of day so same-day returns are never penalized
  const dueStart = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const refStart = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());

  const diffDays = Math.floor((refStart - dueStart) / MS_PER_DAY);
  if (diffDays <= 0) {
    return { daysOverdue: 0, fineAmount: 0 };
  }

  const fineAmount = Number((diffDays * finePerDay).toFixed(2));
  return { daysOverdue: diffDays, fineAmount };
};

module.exports = {
  syncOverdueTransactions,
  calculateOverdueDetails,
};
