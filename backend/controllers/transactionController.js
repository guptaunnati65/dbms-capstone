const Transaction = require('../models/Transaction');
const Book = require('../models/Book');
const Member = require('../models/Member');
const Reservation = require('../models/Reservation');
const Fine = require('../models/Fine');
const Setting = require('../models/Setting');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { syncOverdueTransactions, calculateOverdueDetails } = require('../utils/overdueHelper');

// POST /api/transactions/issue
const issueBook = asyncHandler(async (req, res) => {
  const { bookId, memberId, issueDate, dueDate, borrowDays, notes } = req.body;

  if (!bookId || !memberId) {
    throw new AppError('Both book and member must be selected.', 400);
  }

  const [book, member, config] = await Promise.all([
    Book.findById(bookId),
    Member.findById(memberId),
    Setting.getConfig(),
  ]);

  if (!book) throw new AppError('Selected book not found.', 404);
  if (!member) throw new AppError('Selected member not found.', 404);

  if (member.status !== 'active') {
    throw new AppError(`Member account is currently ${member.status}.`, 400);
  }

  if (book.availableCopies < 1) {
    throw new AppError('No available copies of this book remain on shelf.', 400);
  }

  const activeLoans = await Transaction.countDocuments({
    member: member._id,
    status: { $in: ['issued', 'overdue'] },
  });
  const borrowLimit = member.maxBorrowLimit || config.maxBooksPerMember;
  if (activeLoans >= borrowLimit) {
    throw new AppError(
      `Member has reached the maximum borrowing limit of ${borrowLimit} books.`,
      400
    );
  }

  const duplicateLoan = await Transaction.findOne({
    book: book._id,
    member: member._id,
    status: { $in: ['issued', 'overdue'] },
  });
  if (duplicateLoan) {
    throw new AppError('This member already has an active copy of this book.', 400);
  }

  const start = issueDate ? new Date(issueDate) : new Date();
  const days = Number(borrowDays) || config.defaultBorrowDays || 14;
  const computedDue = dueDate
    ? new Date(dueDate)
    : new Date(start.getTime() + days * 24 * 60 * 60 * 1000);

  if (computedDue <= start) {
    throw new AppError('Due date must be after the issue date.', 400);
  }

  const transaction = await Transaction.create({
    book: book._id,
    member: member._id,
    issuedBy: req.user._id,
    issueDate: start,
    dueDate: computedDue,
    status: computedDue < new Date() ? 'overdue' : 'issued',
    notes: notes || '',
  });

  book.availableCopies -= 1;
  await book.save();

  // Fulfill any active reservation by this member for this book
  await Reservation.findOneAndUpdate(
    { book: book._id, member: member._id, status: { $in: ['pending', 'ready'] } },
    { status: 'fulfilled' }
  );

  const populated = await Transaction.findById(transaction._id)
    .populate('book', 'title author isbn coverImage shelfLocation')
    .populate('member', 'fullName studentId email department')
    .populate('issuedBy', 'name role');

  res.status(201).json({
    success: true,
    message: 'Book issued successfully.',
    transaction: populated,
  });
});

// POST /api/transactions/return
const returnBook = asyncHandler(async (req, res) => {
  const { transactionId, returnDate, notes } = req.body;

  if (!transactionId) {
    throw new AppError('Transaction ID is required.', 400);
  }

  const [transaction, config] = await Promise.all([
    Transaction.findById(transactionId).populate('book').populate('member'),
    Setting.getConfig(),
  ]);

  if (!transaction) {
    throw new AppError('Transaction not found.', 404);
  }
  if (transaction.status === 'returned') {
    throw new AppError('This book has already been returned.', 400);
  }

  const actualReturnDate = returnDate ? new Date(returnDate) : new Date();
  const { daysOverdue, fineAmount } = calculateOverdueDetails(
    transaction.dueDate,
    actualReturnDate,
    config.finePerDay
  );

  transaction.returnDate = actualReturnDate;
  transaction.status = 'returned';
  transaction.fineAmount = fineAmount;
  transaction.returnedTo = req.user._id;
  if (notes) {
    transaction.notes = transaction.notes ? `${transaction.notes} | ${notes}` : notes;
  }
  await transaction.save();

  // Restore book availability
  const book = await Book.findById(transaction.book._id);
  if (book) {
    book.availableCopies = Math.min(book.totalCopies, book.availableCopies + 1);
    await book.save();
  }

  // Create Fine record if overdue
  let fine = null;
  if (fineAmount > 0) {
    fine = await Fine.create({
      transaction: transaction._id,
      member: transaction.member._id,
      book: transaction.book._id,
      amount: fineAmount,
      daysOverdue,
      status: 'pending',
      notes: `Late return (${daysOverdue} day${daysOverdue > 1 ? 's' : ''} overdue @ $${config.finePerDay}/day)`,
    });
  }

  // Notify next pending reservation in queue
  let promotedReservation = null;
  const nextReservation = await Reservation.findOne({
    book: transaction.book._id,
    status: 'pending',
  }).sort({ requestDate: 1 });

  if (nextReservation) {
    const holdDays = config.reservationHoldDays || 3;
    nextReservation.status = 'ready';
    nextReservation.notified = true;
    nextReservation.expiryDate = new Date(Date.now() + holdDays * 24 * 60 * 60 * 1000);
    await nextReservation.save();
    promotedReservation = nextReservation;
  }

  const populated = await Transaction.findById(transaction._id)
    .populate('book', 'title author isbn coverImage')
    .populate('member', 'fullName studentId email')
    .populate('issuedBy', 'name')
    .populate('returnedTo', 'name');

  res.json({
    success: true,
    message:
      fineAmount > 0
        ? `Book returned with an overdue fine of $${fineAmount.toFixed(2)}.`
        : 'Book returned successfully.',
    transaction: populated,
    fine,
    promotedReservation,
  });
});

// GET /api/transactions
const getTransactions = asyncHandler(async (req, res) => {
  await syncOverdueTransactions();

  const {
    status = '',
    memberId = '',
    bookId = '',
    search = '',
    page = 1,
    limit = 15,
  } = req.query;

  const query = {};

  if (req.user.role === 'student') {
    const myMemberId = req.user.memberProfile?._id || req.user.memberProfile;
    if (!myMemberId) {
      return res.json({
        success: true,
        transactions: [],
        pagination: { total: 0, page: 1, limit: 15, pages: 1 },
      });
    }
    query.member = myMemberId;
  } else if (memberId) {
    query.member = memberId;
  }

  if (bookId) query.book = bookId;
  if (status && status !== 'all') {
    if (status === 'active') {
      query.status = { $in: ['issued', 'overdue'] };
    } else {
      query.status = status;
    }
  }

  let allTransactions = await Transaction.find(query)
    .populate('book', 'title author isbn category coverImage shelfLocation')
    .populate('member', 'fullName studentId email department')
    .populate('issuedBy', 'name')
    .populate('returnedTo', 'name')
    .sort({ issueDate: -1 })
    .lean();

  if (search.trim()) {
    const term = search.trim().toLowerCase();
    allTransactions = allTransactions.filter(
      (t) =>
        t.book?.title?.toLowerCase().includes(term) ||
        t.book?.isbn?.toLowerCase().includes(term) ||
        t.member?.fullName?.toLowerCase().includes(term) ||
        t.member?.studentId?.toLowerCase().includes(term)
    );
  }

  const total = allTransactions.length;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Number(limit) === 0 ? 0 : Math.min(100, Math.max(1, Number(limit) || 15));

  const paginated =
    limitNum === 0
      ? allTransactions
      : allTransactions.slice((pageNum - 1) * limitNum, pageNum * limitNum);

  res.json({
    success: true,
    transactions: paginated,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum || total,
      pages: limitNum === 0 ? 1 : Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

// GET /api/transactions/:id
const getTransactionById = asyncHandler(async (req, res) => {
  await syncOverdueTransactions();

  const transaction = await Transaction.findById(req.params.id)
    .populate('book')
    .populate('member')
    .populate('issuedBy', 'name email role')
    .populate('returnedTo', 'name email role');

  if (!transaction) {
    throw new AppError('Transaction not found.', 404);
  }

  if (req.user.role === 'student') {
    const myMemberId = (req.user.memberProfile?._id || req.user.memberProfile)?.toString();
    if (!myMemberId || transaction.member?._id.toString() !== myMemberId) {
      throw new AppError('Not authorized to view this transaction.', 403);
    }
  }

  const fine = await Fine.findOne({ transaction: transaction._id });

  res.json({
    success: true,
    transaction,
    fine,
  });
});

module.exports = {
  issueBook,
  returnBook,
  getTransactions,
  getTransactionById,
};
