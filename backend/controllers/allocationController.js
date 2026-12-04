const User = require("../models/User");
const Room = require("../models/Room");
const Allocation = require("../models/Allocation");
const asyncHandler = require("../utils/asyncHandler");
const { allocateBed } = require("../utils/allocation");

// POST /api/allocations  (admin)  body: { studentId, roomId }
exports.allocate = asyncHandler(async (req, res) => {
  const { studentId, roomId } = req.body;
  if (!studentId || !roomId) return res.status(400).json({ message: "studentId and roomId are required" });

  const student = await User.findOne({ _id: studentId, role: "student" });
  if (!student) return res.status(404).json({ message: "Student not found" });

  const { room, allocation } = await allocateBed(student, roomId); // atomic bed claim, see utils/allocation.js
  res.status(201).json({ message: `Room ${room.roomNumber} allocated to ${student.name}`, allocation });
});

// PUT /api/allocations/:id/vacate  (admin)
exports.vacate = asyncHandler(async (req, res) => {
  const allocation = await Allocation.findById(req.params.id);
  if (!allocation) return res.status(404).json({ message: "Allocation not found" });
  if (allocation.status === "vacated") return res.status(400).json({ message: "Already vacated" });

  await Room.updateOne({ _id: allocation.room }, { $pull: { occupants: allocation.student } });
  await User.updateOne({ _id: allocation.student }, { room: null });
  allocation.status = "vacated";
  allocation.endDate = new Date();
  await allocation.save();

  res.json({ message: "Room vacated", allocation });
});

// GET /api/allocations?status=active  (admin)
exports.getAllocations = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  const allocations = await Allocation.find(filter)
    .populate("student", "name email course")
    .populate("room", "roomNumber block type")
    .sort({ createdAt: -1 });
  res.json({ count: allocations.length, allocations });
});

// GET /api/allocations/my  (student) - own allocation history
exports.myAllocations = asyncHandler(async (req, res) => {
  const allocations = await Allocation.find({ student: req.user._id })
    .populate("room", "roomNumber block floor type pricePerMonth amenities")
    .sort({ createdAt: -1 });
  res.json({ count: allocations.length, allocations });
});
