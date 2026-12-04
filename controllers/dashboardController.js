const User = require("../models/User");
const Room = require("../models/Room");
const Complaint = require("../models/Complaint");
const Payment = require("../models/Payment");
const asyncHandler = require("../utils/asyncHandler");

// GET /api/dashboard/stats  (admin)
exports.getStats = asyncHandler(async (req, res) => {
  const [totalStudents, allocatedStudents, rooms, complaintsByStatus, payments] = await Promise.all([
    User.countDocuments({ role: "student" }),
    User.countDocuments({ role: "student", room: { $ne: null } }),
    Room.find().select("capacity occupants"),
    Complaint.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Payment.aggregate([{ $group: { _id: "$status", total: { $sum: "$amount" }, count: { $sum: 1 } } }]),
  ]);

  const totalBeds = rooms.reduce((s, r) => s + r.capacity, 0);
  const occupiedBeds = rooms.reduce((s, r) => s + r.occupants.length, 0);
  const toMap = (arr, key) => Object.fromEntries(arr.map((x) => [x._id, x[key]]));

  res.json({
    students: { total: totalStudents, allocated: allocatedStudents, unallocated: totalStudents - allocatedStudents },
    rooms: {
      total: rooms.length,
      vacant: rooms.filter((r) => r.occupants.length === 0).length,
      full: rooms.filter((r) => r.occupants.length >= r.capacity).length,
    },
    beds: {
      total: totalBeds,
      occupied: occupiedBeds,
      available: totalBeds - occupiedBeds,
      occupancyPercent: totalBeds ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
    },
    complaints: {
      open: toMap(complaintsByStatus, "count").open || 0,
      inProgress: toMap(complaintsByStatus, "count")["in-progress"] || 0,
      resolved: toMap(complaintsByStatus, "count").resolved || 0,
    },
    payments: {
      collected: toMap(payments, "total").paid || 0,
      pending: toMap(payments, "total").pending || 0,
    },
  });
});
