const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Member = require('../models/Member');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  department: user.department,
  course: user.course,
  studentId: user.studentId,
  avatar: user.avatar,
  isActive: user.isActive,
  memberProfile: user.memberProfile,
  preferences: user.preferences,
  createdAt: user.createdAt,
});

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, department, course, studentId } = req.body;

  if (!name || !email || !password) {
    throw new AppError('Name, email, and password are required.', 400);
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const generatedStudentId =
    (studentId && studentId.trim().toUpperCase()) ||
    `STU-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const existingMemberBySid = await Member.findOne({ studentId: generatedStudentId });
  if (existingMemberBySid) {
    throw new AppError('A member with this Student ID already exists.', 409);
  }

  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password,
    role: 'student',
    phone: phone || '',
    department: department || 'General Studies',
    course: course || 'Undergraduate',
    studentId: generatedStudentId,
  });

  // Link or create Member profile for the student
  let member = await Member.findOne({ email: user.email });
  if (!member) {
    member = await Member.create({
      user: user._id,
      fullName: user.name,
      studentId: generatedStudentId,
      email: user.email,
      phone: phone || 'Not provided',
      department: department || 'General Studies',
      course: course || 'Undergraduate',
      status: 'active',
    });
  } else {
    member.user = user._id;
    await member.save();
  }

  user.memberProfile = member._id;
  await user.save();

  const populatedUser = await User.findById(user._id).populate('memberProfile');
  const token = signToken(populatedUser);

  res.status(201).json({
    success: true,
    message: 'Registration successful.',
    token,
    user: sanitizeUser(populatedUser),
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new AppError('Please provide both email and password.', 400);
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() })
    .select('+password')
    .populate('memberProfile');

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account is inactive. Please contact an administrator.', 403);
  }

  const token = signToken(user);

  res.json({
    success: true,
    message: 'Login successful.',
    token,
    user: sanitizeUser(user),
  });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: sanitizeUser(req.user),
  });
});

// PUT /api/auth/profile
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, department, course, preferences } = req.body;
  const user = await User.findById(req.user._id);

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  if (name) user.name = name.trim();
  if (phone !== undefined) user.phone = phone.trim();
  if (department !== undefined) user.department = department.trim();
  if (course !== undefined) user.course = course.trim();
  if (preferences) {
    user.preferences = {
      ...user.preferences.toObject(),
      ...preferences,
    };
  }

  await user.save();

  if (user.memberProfile) {
    await Member.findByIdAndUpdate(user.memberProfile, {
      ...(name && { fullName: name.trim() }),
      ...(phone && { phone: phone.trim() }),
      ...(department && { department: department.trim() }),
      ...(course && { course: course.trim() }),
    });
  }

  const updated = await User.findById(user._id).populate('memberProfile');
  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: sanitizeUser(updated),
  });
});

// PUT /api/auth/password
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    throw new AppError('Current password and new password are required.', 400);
  }
  if (newPassword.length < 6) {
    throw new AppError('New password must be at least 6 characters.', 400);
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw new AppError('Current password is incorrect.', 400);
  }

  user.password = newPassword;
  await user.save();

  res.json({
    success: true,
    message: 'Password updated successfully.',
  });
});

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
};
