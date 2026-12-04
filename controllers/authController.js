const jwt = require("jsonwebtoken");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });

const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  phone: u.phone,
  course: u.course,
  year: u.year,
  room: u.room,
});

// POST /api/auth/register  (public) - always creates a STUDENT account
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, course, year, guardianName, guardianPhone, address } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ message: "Name, email and password are required" });
  if (password.length < 6)
    return res.status(400).json({ message: "Password must be at least 6 characters" });

  if (await User.findOne({ email: email.toLowerCase() }))
    return res.status(409).json({ message: "An account with this email already exists" });

  const user = await User.create({
    name, email, password, phone, course, year, guardianName, guardianPhone, address,
    role: "student",
  });
  res.status(201).json({ message: "Registration successful", token: signToken(user._id), user: publicUser(user) });
});

// POST /api/auth/login  (public)
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: "Email and password are required" });

  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
  if (!user || !(await user.matchPassword(password)))
    return res.status(401).json({ message: "Invalid email or password" });
  if (!user.isActive) return res.status(403).json({ message: "Account is deactivated" });

  res.json({ message: "Login successful", token: signToken(user._id), user: publicUser(user) });
});

// GET /api/auth/me
exports.me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate("room", "roomNumber block floor type pricePerMonth");
  res.json({ user });
});

// PUT /api/auth/me  - update own profile
exports.updateMe = asyncHandler(async (req, res) => {
  const allowed = ["name", "phone", "course", "year", "guardianName", "guardianPhone", "address"];
  const user = await User.findById(req.user._id);
  allowed.forEach((f) => req.body[f] !== undefined && (user[f] = req.body[f]));
  await user.save();
  res.json({ message: "Profile updated", user });
});

// PUT /api/auth/change-password
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || newPassword.length < 6)
    return res.status(400).json({ message: "Current password and a new password (min 6 chars) are required" });
  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.matchPassword(currentPassword)))
    return res.status(401).json({ message: "Current password is incorrect" });
  user.password = newPassword;
  await user.save();
  res.json({ message: "Password changed" });
});
