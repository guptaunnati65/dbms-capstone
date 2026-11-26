const Book = require('../models/Book');
const Transaction = require('../models/Transaction');
const Reservation = require('../models/Reservation');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/books
const getBooks = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    availability = '',
    sortBy = 'createdAt',
    order = 'desc',
    page = 1,
    limit = 12,
  } = req.query;

  const query = {};

  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [
      { title: regex },
      { author: regex },
      { isbn: regex },
      { category: regex },
      { publisher: regex },
    ];
  }

  if (category && category !== 'all') {
    query.category = category;
  }

  if (availability === 'available') {
    query.availableCopies = { $gt: 0 };
  } else if (availability === 'unavailable') {
    query.availableCopies = 0;
  }

  const allowedSortFields = ['title', 'publicationYear', 'createdAt', 'availableCopies'];
  const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
  const sortDirection = order === 'asc' ? 1 : -1;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Number(limit) === 0 ? 0 : Math.min(100, Math.max(1, Number(limit) || 12));

  const [books, total, categories] = await Promise.all([
    Book.find(query)
      .sort({ [sortField]: sortDirection })
      .skip(limitNum === 0 ? 0 : (pageNum - 1) * limitNum)
      .limit(limitNum),
    Book.countDocuments(query),
    Book.distinct('category'),
  ]);

  res.json({
    success: true,
    books,
    categories: categories.sort(),
    pagination: {
      total,
      page: pageNum,
      limit: limitNum || total,
      pages: limitNum === 0 ? 1 : Math.ceil(total / limitNum),
    },
  });
});

// GET /api/books/:id
const getBookById = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id).populate('addedBy', 'name email');
  if (!book) {
    throw new AppError('Book not found.', 404);
  }

  const [activeReservationsCount, recentBorrows] = await Promise.all([
    Reservation.countDocuments({ book: book._id, status: { $in: ['pending', 'ready'] } }),
    Transaction.find({ book: book._id })
      .populate('member', 'fullName studentId')
      .sort({ issueDate: -1 })
      .limit(5),
  ]);

  let userReservation = null;
  let userActiveBorrow = null;
  if (req.user && req.user.memberProfile) {
    const memberId = req.user.memberProfile._id || req.user.memberProfile;
    [userReservation, userActiveBorrow] = await Promise.all([
      Reservation.findOne({
        book: book._id,
        member: memberId,
        status: { $in: ['pending', 'ready'] },
      }),
      Transaction.findOne({
        book: book._id,
        member: memberId,
        status: { $in: ['issued', 'overdue'] },
      }),
    ]);
  }

  res.json({
    success: true,
    book,
    meta: {
      activeReservationsCount,
      recentBorrows,
      userReservation,
      userActiveBorrow,
    },
  });
});

// POST /api/books
const createBook = asyncHandler(async (req, res) => {
  const {
    title,
    author,
    isbn,
    category,
    publisher,
    publicationYear,
    description,
    coverImage,
    totalCopies,
    availableCopies,
    shelfLocation,
  } = req.body;

  const total = Number(totalCopies);
  const available =
    availableCopies !== undefined && availableCopies !== '' ? Number(availableCopies) : total;

  if (Number.isNaN(total) || total < 1) {
    throw new AppError('Total copies must be at least 1.', 400);
  }
  if (Number.isNaN(available) || available < 0 || available > total) {
    throw new AppError('Available copies must be between 0 and total copies.', 400);
  }

  const uploadedPath = req.file ? `/uploads/covers/${req.file.filename}` : '';

  const book = await Book.create({
    title,
    author,
    isbn,
    category,
    publisher,
    publicationYear: Number(publicationYear),
    description,
    coverImage: uploadedPath || coverImage || '',
    totalCopies: total,
    availableCopies: available,
    shelfLocation,
    addedBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Book added to catalogue.',
    book,
  });
});

// PUT /api/books/:id
const updateBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);
  if (!book) {
    throw new AppError('Book not found.', 404);
  }

  const issuedCount = book.totalCopies - book.availableCopies;
  const nextTotal =
    req.body.totalCopies !== undefined ? Number(req.body.totalCopies) : book.totalCopies;

  if (Number.isNaN(nextTotal) || nextTotal < issuedCount) {
    throw new AppError(
      `Total copies cannot be less than currently issued copies (${issuedCount}).`,
      400
    );
  }

  let nextAvailable = book.availableCopies;
  if (req.body.availableCopies !== undefined && req.body.availableCopies !== '') {
    nextAvailable = Number(req.body.availableCopies);
  } else if (req.body.totalCopies !== undefined) {
    nextAvailable = Math.max(0, nextTotal - issuedCount);
  }

  if (nextAvailable < 0 || nextAvailable > nextTotal) {
    throw new AppError('Available copies must be between 0 and total copies.', 400);
  }

  const fields = [
    'title',
    'author',
    'isbn',
    'category',
    'publisher',
    'publicationYear',
    'description',
    'shelfLocation',
  ];

  fields.forEach((field) => {
    if (req.body[field] !== undefined) {
      book[field] = field === 'publicationYear' ? Number(req.body[field]) : req.body[field];
    }
  });

  if (req.file) {
    book.coverImage = `/uploads/covers/${req.file.filename}`;
  } else if (req.body.coverImage !== undefined) {
    book.coverImage = req.body.coverImage;
  }

  book.totalCopies = nextTotal;
  book.availableCopies = nextAvailable;

  await book.save();

  res.json({
    success: true,
    message: 'Book updated successfully.',
    book,
  });
});

// DELETE /api/books/:id
const deleteBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);
  if (!book) {
    throw new AppError('Book not found.', 404);
  }

  const activeLoans = await Transaction.countDocuments({
    book: book._id,
    status: { $in: ['issued', 'overdue'] },
  });

  if (activeLoans > 0) {
    throw new AppError(
      `Cannot delete book while ${activeLoans} copy/copies are currently issued.`,
      400
    );
  }

  await Reservation.deleteMany({ book: book._id, status: { $in: ['pending', 'ready'] } });
  await book.deleteOne();

  res.json({
    success: true,
    message: 'Book deleted successfully.',
  });
});

module.exports = {
  getBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
};
