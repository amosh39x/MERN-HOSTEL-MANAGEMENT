const User = require("../models/User");
const Room = require("../models/Room");
const Allocation = require("../models/Allocation");
const asyncHandler = require("../utils/asyncHandler");

// GET /api/students?q=name-or-email
exports.getStudents = asyncHandler(async (req, res) => {
  const filter = { role: "student" };
  if (req.query.q) {
    const rx = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { email: rx }, { course: rx }];
  }
  if (req.query.allocated === "true") filter.room = { $ne: null };
  if (req.query.allocated === "false") filter.room = null;

  const students = await User.find(filter).populate("room", "roomNumber block").sort({ createdAt: -1 });
  res.json({ count: students.length, students });
});

// GET /api/students/:id
exports.getStudent = asyncHandler(async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, role: "student" }).populate("room");
  if (!student) return res.status(404).json({ message: "Student not found" });
  res.json({ student });
});

// POST /api/students  (admin)
exports.createStudent = asyncHandler(async (req, res) => {
  const { name, email, password, phone, course, year, guardianName, guardianPhone, address } = req.body;
  if (!name || !email) return res.status(400).json({ message: "Name and email are required" });
  const student = await User.create({
    name, email, phone, course, year, guardianName, guardianPhone, address,
    password: password || "Student@123",
    role: "student",
  });
  res.status(201).json({
    message: password ? "Student created" : "Student created with default password Student@123",
    student,
  });
});

// PUT /api/students/:id  (admin)
exports.updateStudent = asyncHandler(async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, role: "student" });
  if (!student) return res.status(404).json({ message: "Student not found" });

  const allowed = ["name", "email", "phone", "course", "year", "guardianName", "guardianPhone", "address", "isActive"];
  allowed.forEach((f) => req.body[f] !== undefined && (student[f] = req.body[f]));
  await student.save();
  res.json({ message: "Student updated", student });
});

// DELETE /api/students/:id  (admin) - frees the bed first
exports.deleteStudent = asyncHandler(async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, role: "student" });
  if (!student) return res.status(404).json({ message: "Student not found" });

  if (student.room) {
    await Room.updateOne({ _id: student.room }, { $pull: { occupants: student._id } });
    await Allocation.updateMany(
      { student: student._id, status: "active" },
      { status: "vacated", endDate: new Date() }
    );
  }
  await student.deleteOne();
  res.json({ message: "Student deleted" });
});
