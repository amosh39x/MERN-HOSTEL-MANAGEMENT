const jwt = require("jsonwebtoken");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const { cleanup, remove } = require("../utils/upload");
const { applyFiles } = require("../utils/userFiles");

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });

const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  studentId: u.studentId,
  phone: u.phone,
  course: u.course,
  year: u.year,
  photo: u.photo,
  room: u.room,
});

const PROFILE_FIELDS = ["name", "phone", "gender", "dateOfBirth", "bloodGroup", "course", "year", "guardianName", "guardianPhone", "address"];

// POST /api/auth/register  (public) - always creates a STUDENT account.
// Accepts JSON, or multipart/form-data with optional files: photo, idFile (+ idType, idNumber)
exports.register = asyncHandler(async (req, res) => {
  let ok = false;
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ message: "Name, email and password are required" });
    if (password.length < 6)
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    if (await User.findOne({ email: email.toLowerCase() }))
      return res.status(409).json({ message: "An account with this email already exists" });

    const user = new User({ name, email, password, role: "student" });
    PROFILE_FIELDS.forEach((f) => req.body[f] !== undefined && f !== "name" && (user[f] = req.body[f]));
    applyFiles(user, req);
    await user.save();
    ok = true;
    res.status(201).json({ message: "Registration successful", token: signToken(user._id), user: publicUser(user) });
  } finally {
    if (!ok) cleanup(req); // never leave orphan files behind when registration fails
  }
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
  const user = await User.findById(req.user._id).populate("room", "roomNumber block floor type pricePerMonth amenities");
  res.json({ user });
});

// PUT /api/auth/me  - update own profile
exports.updateMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  PROFILE_FIELDS.forEach((f) => req.body[f] !== undefined && (user[f] = req.body[f]));
  await user.save();
  res.json({ message: "Profile updated", user });
});

// PUT /api/auth/me/photo   (multipart: photo)
exports.uploadMyPhoto = asyncHandler(async (req, res) => {
  if (!req.files?.photo) return res.status(400).json({ message: "Choose a photo to upload (field name: photo)" });
  const user = await User.findById(req.user._id);
  applyFiles(user, req);
  await user.save();
  res.json({ message: "Photo updated", user });
});

// DELETE /api/auth/me/photo
exports.deleteMyPhoto = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  remove("photo", user.photo);
  user.photo = "";
  await user.save();
  res.json({ message: "Photo removed", user });
});

// PUT /api/auth/me/id-document   (multipart: idFile, idType, idNumber)
exports.uploadMyId = asyncHandler(async (req, res) => {
  if (!req.files?.idFile) return res.status(400).json({ message: "Choose an ID file to upload (field name: idFile)" });
  const user = await User.findById(req.user._id);
  applyFiles(user, req);
  await user.save();
  res.json({ message: "ID document uploaded. The warden will verify it.", user });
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
