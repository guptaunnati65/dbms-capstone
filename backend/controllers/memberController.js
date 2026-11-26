const Member = require('../models/Member');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Fine = require('../models/Fine');
const Reservation = require('../models/Reservation');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/members
const getMembers = asyncHandler(async (req, res) => {
  const { search = '', status = '', department = '', page = 1, limit = 15 } = req.query;

  const query = {};
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [
      { fullName: regex },
      { studentId: regex },
      { email: regex },
      { department: regex },
      { course: regex },
    ];
  }
  if (status && status !== 'all') query.status = status;
  if (department && department !== 'all') query.department = department;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Number(limit) === 0 ? 0 : Math.min(100, Math.max(1, Number(limit) || 15));

  const [members, total, departments] = await Promise.all([
    Member.find(query)
      .sort({ createdAt: -1 })
      .skip(limitNum === 0 ? 0 : (pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Member.countDocuments(query),
    Member.distinct('department'),
  ]);

  const memberIds = members.map((m) => m._id);
  const [borrowCounts, fineTotals] = await Promise.all([
    Transaction.aggregate([
      { $match: { member: { $in: memberIds }, status: { $in: ['issued', 'overdue'] } } },
      { $group: { _id: '$member', count: { $sum: 1 } } },
    ]),
    Fine.aggregate([
      { $match: { member: { $in: memberIds }, status: 'pending' } },
      { $group: { _id: '$member', total: { $sum: '$amount' } } },
    ]),
  ]);

  const borrowMap = Object.fromEntries(borrowCounts.map((b) => [b._id.toString(), b.count]));
  const fineMap = Object.fromEntries(fineTotals.map((f) => [f._id.toString(), f.total]));

  const enrichedMembers = members.map((m) => ({
    ...m,
    activeBorrows: borrowMap[m._id.toString()] || 0,
    pendingFines: fineMap[m._id.toString()] || 0,
  }));

  res.json({
    success: true,
    members: enrichedMembers,
    departments: departments.sort(),
    pagination: {
      total,
      page: pageNum,
      limit: limitNum || total,
      pages: limitNum === 0 ? 1 : Math.ceil(total / limitNum),
    },
  });
});

// GET /api/members/:id
const getMemberById = asyncHandler(async (req, res) => {
  const member = await Member.findById(req.params.id);
  if (!member) {
    throw new AppError('Member not found.', 404);
  }

  const [transactions, fines, reservations] = await Promise.all([
    Transaction.find({ member: member._id })
      .populate('book', 'title author isbn coverImage shelfLocation')
      .sort({ issueDate: -1 }),
    Fine.find({ member: member._id })
      .populate('book', 'title isbn')
      .sort({ createdAt: -1 }),
    Reservation.find({ member: member._id })
      .populate('book', 'title author isbn availableCopies')
      .sort({ requestDate: -1 }),
  ]);

  res.json({
    success: true,
    member,
    history: {
      transactions,
      fines,
      reservations,
    },
  });
});

// POST /api/members
const createMember = asyncHandler(async (req, res) => {
  const {
    fullName,
    studentId,
    email,
    phone,
    department,
    course,
    status,
    maxBorrowLimit,
    password,
  } = req.body;

  if (!fullName || !studentId || !email || !phone || !department || !course) {
    throw new AppError('Please fill in all required member fields.', 400);
  }

  const normalizedEmail = email.toLowerCase().trim();
  const normalizedSid = studentId.toUpperCase().trim();

  const duplicate = await Member.findOne({
    $or: [{ email: normalizedEmail }, { studentId: normalizedSid }],
  });
  if (duplicate) {
    throw new AppError('A member with this email or Student ID already exists.', 409);
  }

  let linkedUser = await User.findOne({ email: normalizedEmail });
  const member = await Member.create({
    user: linkedUser ? linkedUser._id : null,
    fullName: fullName.trim(),
    studentId: normalizedSid,
    email: normalizedEmail,
    phone: phone.trim(),
    department: department.trim(),
    course: course.trim(),
    status: status || 'active',
    maxBorrowLimit: Number(maxBorrowLimit) || 5,
  });

  // Also create a student portal login if one does not exist
  if (!linkedUser) {
    linkedUser = await User.create({
      name: fullName.trim(),
      email: normalizedEmail,
      password: password || 'Student@123',
      role: 'student',
      phone: phone.trim(),
      department: department.trim(),
      course: course.trim(),
      studentId: normalizedSid,
      memberProfile: member._id,
    });
    member.user = linkedUser._id;
    await member.save();
  } else if (!linkedUser.memberProfile) {
    linkedUser.memberProfile = member._id;
    await linkedUser.save();
  }

  res.status(201).json({
    success: true,
    message: 'Member registered successfully.',
    member,
  });
});

// PUT /api/members/:id
const updateMember = asyncHandler(async (req, res) => {
  const member = await Member.findById(req.params.id);
  if (!member) {
    throw new AppError('Member not found.', 404);
  }

  const fields = [
    'fullName',
    'studentId',
    'email',
    'phone',
    'department',
    'course',
    'status',
    'maxBorrowLimit',
  ];

  fields.forEach((field) => {
    if (req.body[field] !== undefined) {
      if (field === 'maxBorrowLimit') {
        member[field] = Number(req.body[field]);
      } else if (field === 'studentId') {
        member[field] = String(req.body[field]).toUpperCase().trim();
      } else if (field === 'email') {
        member[field] = String(req.body[field]).toLowerCase().trim();
      } else {
        member[field] = req.body[field];
      }
    }
  });

  await member.save();

  if (member.user) {
    await User.findByIdAndUpdate(member.user, {
      name: member.fullName,
      phone: member.phone,
      department: member.department,
      course: member.course,
      studentId: member.studentId,
      isActive: member.status === 'active',
    });
  }

  res.json({
    success: true,
    message: 'Member details updated.',
    member,
  });
});

// DELETE /api/members/:id
const deleteMember = asyncHandler(async (req, res) => {
  const member = await Member.findById(req.params.id);
  if (!member) {
    throw new AppError('Member not found.', 404);
  }

  const activeLoans = await Transaction.countDocuments({
    member: member._id,
    status: { $in: ['issued', 'overdue'] },
  });

  if (activeLoans > 0) {
    throw new AppError(
      `Cannot remove member with ${activeLoans} unreturned book(s).`,
      400
    );
  }

  if (req.query.deactivate === 'true') {
    member.status = 'inactive';
    await member.save();
    if (member.user) {
      await User.findByIdAndUpdate(member.user, { isActive: false });
    }
    return res.json({
      success: true,
      message: 'Member deactivated successfully.',
      member,
    });
  }

  if (member.user) {
    await User.findByIdAndUpdate(member.user, { memberProfile: null, isActive: false });
  }
  await Reservation.deleteMany({ member: member._id, status: { $in: ['pending', 'ready'] } });
  await member.deleteOne();

  res.json({
    success: true,
    message: 'Member deleted successfully.',
  });
});

module.exports = {
  getMembers,
  getMemberById,
  createMember,
  updateMember,
  deleteMember,
};
