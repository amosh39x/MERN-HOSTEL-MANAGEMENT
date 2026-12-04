const crypto = require("crypto");
const User = require("../models/User");
const Room = require("../models/Room");
const Allocation = require("../models/Allocation");
const asyncHandler = require("../utils/asyncHandler");
const { cleanup, remove } = require("../utils/upload");
const { applyFiles, deleteUserFiles } = require("../utils/userFiles");
const { allocateBed } = require("../utils/allocation");

const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const FIELDS = ["name", "email", "phone", "gender", "dateOfBirth", "bloodGroup", "course", "year", "guardianName", "guardianPhone", "address"];

// A readable one-time password, e.g. "Hx7k-92Qm-aP"
const tempPassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const pick = (n) => Array.from(crypto.randomBytes(n), (b) => chars[b % chars.length]).join("");
  return `${pick(4)}-${pick(4)}-${pick(2)}`;
};

// GET /api/students?q=name-email-course-id&allocated=true|false&idStatus=verified|pending|missing
exports.getStudents = asyncHandler(async (req, res) => {
  const filter = { role: "student" };
  if (req.query.q) {
    const rx = new RegExp(escapeRx(req.query.q), "i");
    filter.$or = [{ name: rx }, { email: rx }, { course: rx }, { studentId: rx }];
  }
  if (req.query.allocated === "true") filter.room = { $ne: null };
  if (req.query.allocated === "false") filter.room = null;
  if (req.query.idStatus === "verified") filter["idDocument.verified"] = true;
  if (req.query.idStatus === "pending") Object.assign(filter, { "idDocument.verified": false, "idDocument.file": { $ne: "" } });
  if (req.query.idStatus === "missing") filter["idDocument.file"] = "";

  const students = await User.find(filter).populate("room", "roomNumber block").sort({ createdAt: -1 });
  res.json({ count: students.length, students });
});

// GET /api/students/:id
exports.getStudent = asyncHandler(async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, role: "student" }).populate("room");
  if (!student) return res.status(404).json({ message: "Student not found" });
  res.json({ student });
});

// POST /api/students  (admin)   JSON or multipart (photo, idFile, idType, idNumber)
// Optional: roomId -> allocate straight away. Without a password a random one is generated and returned ONCE.
exports.createStudent = asyncHandler(async (req, res) => {
  let student, ok = false;
  try {
    const { name, email, password, roomId } = req.body;
    if (!name || !email) return res.status(400).json({ message: "Name and email are required" });
    if (password && password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters" });

    if (roomId) {
      const room = await Room.findById(roomId);
      if (!room) return res.status(404).json({ message: "Room not found" });
      if (room.occupants.length >= room.capacity) return res.status(400).json({ message: "Room is full" });
    }

    const plain = password || tempPassword();
    student = new User({ name, email, password: plain, role: "student" });
    FIELDS.forEach((f) => req.body[f] !== undefined && f !== "name" && f !== "email" && (student[f] = req.body[f]));
    applyFiles(student, req);
    await student.save();

    let allocation;
    if (roomId) ({ allocation } = await allocateBed(student, roomId));

    ok = true;
    res.status(201).json({
      message: `Account created for ${student.name} (${student.studentId})`,
      student,
      allocation,
      temporaryPassword: password ? undefined : plain,
    });
  } finally {
    if (!ok) {
      cleanup(req);
      if (student?._id) await User.deleteOne({ _id: student._id }).catch(() => {}); // room claim lost a race -> undo
    }
  }
});

// PUT /api/students/:id  (admin)
exports.updateStudent = asyncHandler(async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, role: "student" });
  if (!student) return res.status(404).json({ message: "Student not found" });

  [...FIELDS, "isActive"].forEach((f) => req.body[f] !== undefined && (student[f] = req.body[f]));
  await student.save();
  res.json({ message: "Student updated", student });
});

// PUT /api/students/:id/photo  (admin, multipart: photo)
exports.uploadPhoto = asyncHandler(async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, role: "student" });
  if (!student) { cleanup(req); return res.status(404).json({ message: "Student not found" }); }
  if (!req.files?.photo) return res.status(400).json({ message: "Choose a photo to upload (field name: photo)" });
  applyFiles(student, req);
  await student.save();
  res.json({ message: "Photo updated", student });
});

// DELETE /api/students/:id/photo  (admin)
exports.deletePhoto = asyncHandler(async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, role: "student" });
  if (!student) return res.status(404).json({ message: "Student not found" });
  remove("photo", student.photo);
  student.photo = "";
  await student.save();
  res.json({ message: "Photo removed", student });
});

// PUT /api/students/:id/id-document  (admin, multipart: idFile, idType, idNumber)
exports.uploadIdDocument = asyncHandler(async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, role: "student" });
  if (!student) { cleanup(req); return res.status(404).json({ message: "Student not found" }); }
  if (!req.files?.idFile) return res.status(400).json({ message: "Choose an ID file to upload (field name: idFile)" });
  applyFiles(student, req);
  await student.save();
  res.json({ message: "ID document uploaded", student });
});

// PUT /api/students/:id/verify-id  (admin)  body: { verified: true|false }
exports.verifyId = asyncHandler(async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, role: "student" });
  if (!student) return res.status(404).json({ message: "Student not found" });
  if (!student.idDocument?.file) return res.status(400).json({ message: "This student has not uploaded an ID document" });
  const verified = req.body.verified !== false && req.body.verified !== "false";
  student.idDocument.verified = verified;
  student.idDocument.verifiedAt = verified ? new Date() : undefined;
  await student.save();
  res.json({ message: verified ? "ID verified" : "ID verification removed", student });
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
  deleteUserFiles(student);
  await student.deleteOne();
  res.json({ message: "Student deleted" });
});
