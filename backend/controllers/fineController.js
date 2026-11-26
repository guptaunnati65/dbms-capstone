const Fine = require('../models/Fine');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/fines
const getFines = asyncHandler(async (req, res) => {
  const { status = '', search = '' } = req.query;
  const query = {};

  if (req.user.role === 'student') {
    const myMemberId = req.user.memberProfile?._id || req.user.memberProfile;
    if (!myMemberId) {
      return res.json({
        success: true,
        fines: [],
        summary: { pendingTotal: 0, paidTotal: 0, waivedTotal: 0, pendingCount: 0 },
      });
    }
    query.member = myMemberId;
  }

  if (status && status !== 'all') {
    query.status = status;
  }

  let fines = await Fine.find(query)
    .populate('member', 'fullName studentId email department')
    .populate('book', 'title author isbn')
    .populate('transaction', 'issueDate dueDate returnDate')
    .populate('recordedBy', 'name')
    .sort({ createdAt: -1 })
    .lean();

  if (search.trim()) {
    const term = search.trim().toLowerCase();
    fines = fines.filter(
      (f) =>
        f.member?.fullName?.toLowerCase().includes(term) ||
        f.member?.studentId?.toLowerCase().includes(term) ||
        f.book?.title?.toLowerCase().includes(term)
    );
  }

  const summary = fines.reduce(
    (acc, fine) => {
      if (fine.status === 'pending') {
        acc.pendingTotal += fine.amount;
        acc.pendingCount += 1;
      } else if (fine.status === 'paid') {
        acc.paidTotal += fine.amount;
      } else if (fine.status === 'waived') {
        acc.waivedTotal += fine.amount;
      }
      return acc;
    },
    { pendingTotal: 0, paidTotal: 0, waivedTotal: 0, pendingCount: 0 }
  );

  res.json({
    success: true,
    fines,
    summary,
  });
});

// PUT /api/fines/:id/pay
const payFine = asyncHandler(async (req, res) => {
  const { paymentMethod = 'cash', action = 'pay', notes = '' } = req.body;
  const fine = await Fine.findById(req.params.id);

  if (!fine) {
    throw new AppError('Fine record not found.', 404);
  }
  if (fine.status !== 'pending') {
    throw new AppError(`This fine is already marked as ${fine.status}.`, 400);
  }

  fine.status = action === 'waive' ? 'waived' : 'paid';
  fine.paidAt = new Date();
  fine.recordedBy = req.user._id;
  fine.paymentMethod = action === 'waive' ? 'waiver' : paymentMethod;
  if (notes) fine.notes = notes;

  await fine.save();

  const populated = await Fine.findById(fine._id)
    .populate('member', 'fullName studentId email')
    .populate('book', 'title isbn')
    .populate('transaction', 'issueDate dueDate returnDate')
    .populate('recordedBy', 'name');

  res.json({
    success: true,
    message:
      fine.status === 'waived' ? 'Fine waived successfully.' : 'Fine payment recorded successfully.',
    fine: populated,
  });
});

module.exports = {
  getFines,
  payFine,
};
