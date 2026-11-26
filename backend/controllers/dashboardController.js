const Book = require('../models/Book');
const Member = require('../models/Member');
const Transaction = require('../models/Transaction');
const Reservation = require('../models/Reservation');
const Fine = require('../models/Fine');
const asyncHandler = require('../utils/asyncHandler');
const { syncOverdueTransactions } = require('../utils/overdueHelper');

// GET /api/dashboard/stats
const getStats = asyncHandler(async (req, res) => {
  await syncOverdueTransactions();

  const [
    bookAgg,
    issuedBooks,
    overdueBooks,
    totalMembers,
    pendingReservations,
    pendingFinesAgg,
  ] = await Promise.all([
    Book.aggregate([
      {
        $group: {
          _id: null,
          totalTitles: { $sum: 1 },
          totalCopies: { $sum: '$totalCopies' },
          availableCopies: { $sum: '$availableCopies' },
        },
      },
    ]),
    Transaction.countDocuments({ status: { $in: ['issued', 'overdue'] } }),
    Transaction.countDocuments({ status: 'overdue' }),
    Member.countDocuments({ status: 'active' }),
    Reservation.countDocuments({ status: { $in: ['pending', 'ready'] } }),
    Fine.aggregate([
      { $match: { status: 'pending' } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
  ]);

  const booksSummary = bookAgg[0] || { totalTitles: 0, totalCopies: 0, availableCopies: 0 };
  const finesSummary = pendingFinesAgg[0] || { total: 0, count: 0 };

  let studentStats = null;
  if (req.user.role === 'student' && req.user.memberProfile) {
    const memberId = req.user.memberProfile._id || req.user.memberProfile;
    const [myBorrowed, myOverdue, myReservations, myReadyReservations, myFinesAgg] =
      await Promise.all([
        Transaction.countDocuments({ member: memberId, status: { $in: ['issued', 'overdue'] } }),
        Transaction.countDocuments({ member: memberId, status: 'overdue' }),
        Reservation.countDocuments({ member: memberId, status: { $in: ['pending', 'ready'] } }),
        Reservation.countDocuments({ member: memberId, status: 'ready' }),
        Fine.aggregate([
          { $match: { member: memberId, status: 'pending' } },
          { $group: { _id: null, total: { $sum: '$amount' } } },
        ]),
      ]);

    studentStats = {
      myBorrowed,
      myOverdue,
      myReservations,
      myReadyReservations,
      myPendingFines: myFinesAgg[0]?.total || 0,
    };
  }

  res.json({
    success: true,
    stats: {
      totalBooks: booksSummary.totalTitles,
      totalCopies: booksSummary.totalCopies,
      availableBooks: booksSummary.availableCopies,
      issuedBooks,
      totalMembers,
      overdueBooks,
      pendingReservations,
      pendingFinesAmount: Number(finesSummary.total.toFixed(2)),
      pendingFinesCount: finesSummary.count,
      studentStats,
    },
  });
});

// GET /api/dashboard/analytics
const getAnalytics = asyncHandler(async (req, res) => {
  await syncOverdueTransactions();

  // Build 6-month window labels
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [
    monthlyIssuesRaw,
    monthlyReturnsRaw,
    categoryDistribution,
    recentTransactions,
    recentBooks,
    overdueNotifications,
    fineBreakdown,
  ] = await Promise.all([
    Transaction.aggregate([
      { $match: { issueDate: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$issueDate' }, month: { $month: '$issueDate' } },
          issued: { $sum: 1 },
        },
      },
    ]),
    Transaction.aggregate([
      { $match: { returnDate: { $gte: sixMonthsAgo }, status: 'returned' } },
      {
        $group: {
          _id: { year: { $year: '$returnDate' }, month: { $month: '$returnDate' } },
          returned: { $sum: 1 },
        },
      },
    ]),
    Book.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          copies: { $sum: '$totalCopies' },
          available: { $sum: '$availableCopies' },
        },
      },
      { $sort: { count: -1 } },
    ]),
    Transaction.find()
      .populate('book', 'title author isbn coverImage')
      .populate('member', 'fullName studentId')
      .sort({ issueDate: -1 })
      .limit(6)
      .lean(),
    Book.find().sort({ createdAt: -1 }).limit(6).lean(),
    Transaction.find({ status: 'overdue' })
      .populate('book', 'title isbn shelfLocation')
      .populate('member', 'fullName studentId email phone')
      .sort({ dueDate: 1 })
      .limit(8)
      .lean(),
    Fine.aggregate([
      {
        $group: {
          _id: '$status',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyStats = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const issueEntry = monthlyIssuesRaw.find((r) => r._id.year === y && r._id.month === m);
    const returnEntry = monthlyReturnsRaw.find((r) => r._id.year === y && r._id.month === m);
    monthlyStats.push({
      month: `${monthNames[m - 1]} ${String(y).slice(-2)}`,
      issued: issueEntry ? issueEntry.issued : 0,
      returned: returnEntry ? returnEntry.returned : 0,
    });
  }

  res.json({
    success: true,
    analytics: {
      monthlyStats,
      categoryDistribution: categoryDistribution.map((c) => ({
        name: c._id,
        books: c.count,
        copies: c.copies,
        available: c.available,
      })),
      recentTransactions,
      recentBooks,
      overdueNotifications,
      fineBreakdown,
    },
  });
});

module.exports = {
  getStats,
  getAnalytics,
};
