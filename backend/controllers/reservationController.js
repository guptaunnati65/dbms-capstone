const Reservation = require('../models/Reservation');
const Book = require('../models/Book');
const Member = require('../models/Member');
const Transaction = require('../models/Transaction');
const Setting = require('../models/Setting');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// POST /api/reservations
const createReservation = asyncHandler(async (req, res) => {
  const { bookId, memberId, notes } = req.body;
  if (!bookId) {
    throw new AppError('Book ID is required.', 400);
  }

  const resolvedMemberId =
    req.user.role === 'student'
      ? req.user.memberProfile?._id || req.user.memberProfile
      : memberId;

  if (!resolvedMemberId) {
    throw new AppError('Member profile is required to place a reservation.', 400);
  }

  const [book, member] = await Promise.all([
    Book.findById(bookId),
    Member.findById(resolvedMemberId),
  ]);

  if (!book) throw new AppError('Book not found.', 404);
  if (!member) throw new AppError('Member not found.', 404);
  if (member.status !== 'active') {
    throw new AppError('Only active members can reserve books.', 403);
  }

  if (book.availableCopies > 0) {
    throw new AppError(
      'This book currently has available copies on the shelf and does not need a reservation.',
      400
    );
  }

  const alreadyBorrowed = await Transaction.findOne({
    book: book._id,
    member: member._id,
    status: { $in: ['issued', 'overdue'] },
  });
  if (alreadyBorrowed) {
    throw new AppError('You already have an active loan for this book.', 400);
  }

  const existingReservation = await Reservation.findOne({
    book: book._id,
    member: member._id,
    status: { $in: ['pending', 'ready'] },
  });
  if (existingReservation) {
    throw new AppError('An active reservation for this book already exists.', 409);
  }

  const reservation = await Reservation.create({
    book: book._id,
    member: member._id,
    user: req.user._id,
    status: 'pending',
    notes: notes || '',
  });

  const populated = await Reservation.findById(reservation._id)
    .populate('book', 'title author isbn availableCopies coverImage shelfLocation')
    .populate('member', 'fullName studentId email');

  res.status(201).json({
    success: true,
    message: 'Book reserved successfully. You will be notified when a copy is returned.',
    reservation: populated,
  });
});

// GET /api/reservations
const getReservations = asyncHandler(async (req, res) => {
  const { status = '', search = '' } = req.query;

  const query = {};
  if (req.user.role === 'student') {
    const myMemberId = req.user.memberProfile?._id || req.user.memberProfile;
    if (!myMemberId) {
      return res.json({ success: true, reservations: [] });
    }
    query.member = myMemberId;
  }

  if (status && status !== 'all') {
    query.status = status;
  }

  let reservations = await Reservation.find(query)
    .populate('book', 'title author isbn availableCopies totalCopies coverImage shelfLocation')
    .populate('member', 'fullName studentId email department')
    .sort({ createdAt: -1 })
    .lean();

  if (search.trim()) {
    const term = search.trim().toLowerCase();
    reservations = reservations.filter(
      (r) =>
        r.book?.title?.toLowerCase().includes(term) ||
        r.book?.isbn?.toLowerCase().includes(term) ||
        r.member?.fullName?.toLowerCase().includes(term) ||
        r.member?.studentId?.toLowerCase().includes(term)
    );
  }

  res.json({
    success: true,
    reservations,
  });
});

// PUT /api/reservations/:id
const updateReservation = asyncHandler(async (req, res) => {
  const { status, notes } = req.body;
  const reservation = await Reservation.findById(req.params.id);

  if (!reservation) {
    throw new AppError('Reservation not found.', 404);
  }

  if (req.user.role === 'student') {
    const myMemberId = (req.user.memberProfile?._id || req.user.memberProfile)?.toString();
    if (!myMemberId || reservation.member.toString() !== myMemberId) {
      throw new AppError('Not authorized to modify this reservation.', 403);
    }
    if (status && status !== 'cancelled') {
      throw new AppError('Students can only cancel their own reservations.', 403);
    }
  }

  if (status) {
    reservation.status = status;
    if (status === 'ready') {
      const config = await Setting.getConfig();
      reservation.notified = true;
      reservation.expiryDate = new Date(
        Date.now() + (config.reservationHoldDays || 3) * 24 * 60 * 60 * 1000
      );
    }
  }
  if (notes !== undefined) {
    reservation.notes = notes;
  }

  await reservation.save();

  const populated = await Reservation.findById(reservation._id)
    .populate('book', 'title author isbn availableCopies coverImage')
    .populate('member', 'fullName studentId email');

  res.json({
    success: true,
    message: 'Reservation updated successfully.',
    reservation: populated,
  });
});

// DELETE /api/reservations/:id
const deleteReservation = asyncHandler(async (req, res) => {
  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) {
    throw new AppError('Reservation not found.', 404);
  }

  if (req.user.role === 'student') {
    const myMemberId = (req.user.memberProfile?._id || req.user.memberProfile)?.toString();
    if (!myMemberId || reservation.member.toString() !== myMemberId) {
      throw new AppError('Not authorized to delete this reservation.', 403);
    }
  }

  await reservation.deleteOne();

  res.json({
    success: true,
    message: 'Reservation removed.',
  });
});

module.exports = {
  createReservation,
  getReservations,
  updateReservation,
  deleteReservation,
};
