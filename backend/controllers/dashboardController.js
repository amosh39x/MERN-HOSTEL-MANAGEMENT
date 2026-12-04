const User = require("../models/User");
const Room = require("../models/Room");
const Complaint = require("../models/Complaint");
const Payment = require("../models/Payment");
const asyncHandler = require("../utils/asyncHandler");

// last N months as "YYYY-MM", oldest first
const lastMonths = (n) => {
  const out = [];
  const d = new Date();
  d.setDate(1);
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`);
  }
  return out;
};

// GET /api/dashboard/stats  (admin)
exports.getStats = asyncHandler(async (req, res) => {
  const [totalStudents, allocatedStudents, rooms, complaintsByStatus, payments, feeRows, categoryRows, recentStudents, recentComplaints, idVerified, idPending] =
    await Promise.all([
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: "student", room: { $ne: null } }),
      Room.find().select("block type capacity occupants"),
      Complaint.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Payment.aggregate([{ $group: { _id: "$status", total: { $sum: "$amount" }, count: { $sum: 1 } } }]),
      Payment.aggregate([{ $group: { _id: { month: "$month", status: "$status" }, total: { $sum: "$amount" } } }]),
      Complaint.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
      User.find({ role: "student" }).sort({ createdAt: -1 }).limit(5).populate("room", "roomNumber block"),
      Complaint.find().sort({ createdAt: -1 }).limit(5).populate("student", "name photo"),
      User.countDocuments({ role: "student", "idDocument.verified": true }),
      User.countDocuments({ role: "student", "idDocument.verified": false, "idDocument.file": { $ne: "" } }),
    ]);

  const totalBeds = rooms.reduce((s, r) => s + r.capacity, 0);
  const occupiedBeds = rooms.reduce((s, r) => s + r.occupants.length, 0);
  const toMap = (arr, key) => Object.fromEntries(arr.map((x) => [x._id, x[key]]));

  // occupancy per block
  const blockMap = {};
  for (const r of rooms) {
    const b = (blockMap[r.block] ||= { block: r.block, rooms: 0, beds: 0, occupied: 0 });
    b.rooms++;
    b.beds += r.capacity;
    b.occupied += r.occupants.length;
  }

  // fees per month for the last 6 months
  const feeMap = {};
  for (const row of feeRows) {
    (feeMap[row._id.month] ||= { paid: 0, pending: 0 })[row._id.status] = row.total;
  }
  const feesByMonth = lastMonths(6).map((month) => ({ month, paid: feeMap[month]?.paid || 0, pending: feeMap[month]?.pending || 0 }));

  res.json({
    students: { total: totalStudents, allocated: allocatedStudents, unallocated: totalStudents - allocatedStudents },
    rooms: {
      total: rooms.length,
      vacant: rooms.filter((r) => r.occupants.length === 0).length,
      full: rooms.filter((r) => r.occupants.length >= r.capacity).length,
      withFreeBed: rooms.filter((r) => r.occupants.length < r.capacity).length,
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
    blocks: Object.values(blockMap).sort((a, b) => a.block.localeCompare(b.block)),
    feesByMonth,
    complaintCategories: categoryRows.map((c) => ({ category: c._id, count: c.count })).sort((a, b) => b.count - a.count),
    idChecks: { verified: idVerified, pending: idPending, missing: totalStudents - idVerified - idPending },
    recentStudents,
    recentComplaints,
  });
});
