const Payment = require("../models/Payment");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");

const receipt = () => `RCPT-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 900 + 100)}`;

// POST /api/payments  (admin) - raise a fee for one student
// body: { studentId, amount, month: "2026-12", description? }
exports.createPayment = asyncHandler(async (req, res) => {
  const { studentId, amount, month, description } = req.body;
  const student = await User.findOne({ _id: studentId, role: "student" });
  if (!student) return res.status(404).json({ message: "Student not found" });
  const payment = await Payment.create({ student: studentId, amount, month, description });
  res.status(201).json({ message: "Fee raised", payment });
});

// POST /api/payments/bulk  (admin) - raise a fee for every student that has a room
// body: { month: "2026-12", description? }  (amount = the room's monthly price)
exports.createBulkPayments = asyncHandler(async (req, res) => {
  const { month, description } = req.body;
  if (!month) return res.status(400).json({ message: "month (YYYY-MM) is required" });

  const students = await User.find({ role: "student", room: { $ne: null } }).populate("room", "pricePerMonth");
  let created = 0;
  let skipped = 0;
  for (const s of students) {
    try {
      await Payment.create({ student: s._id, amount: s.room.pricePerMonth, month, description });
      created++;
    } catch (e) {
      if (e.code === 11000) skipped++;
      else throw e;
    }
  }
  res.status(201).json({ message: `Fees raised for ${created} students (${skipped} already existed)`, created, skipped });
});

// GET /api/payments?status=pending&month=2026-12 - admin all, student own
exports.getPayments = asyncHandler(async (req, res) => {
  const filter = req.user.role === "admin" ? {} : { student: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.month) filter.month = req.query.month;
  if (req.user.role === "admin" && req.query.studentId) filter.student = req.query.studentId;

  const payments = await Payment.find(filter).populate("student", "name email").sort({ month: -1, createdAt: -1 });
  const totalPaid = payments.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0);
  const totalPending = payments.filter((p) => p.status === "pending").reduce((s, p) => s + p.amount, 0);
  res.json({ count: payments.length, totalPaid, totalPending, payments });
});

// PUT /api/payments/:id/pay  - admin or the owning student (simulated payment)
// body: { method: "cash|upi|card|bank" }
exports.markPaid = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) return res.status(404).json({ message: "Payment not found" });
  if (req.user.role !== "admin" && String(payment.student) !== String(req.user._id))
    return res.status(403).json({ message: "You can only pay your own fees" });
  if (payment.status === "paid") return res.status(400).json({ message: "Already paid" });

  payment.status = "paid";
  payment.method = req.body.method || "cash";
  payment.paidOn = new Date();
  payment.receiptNo = receipt();
  await payment.save();
  res.json({ message: "Payment recorded", payment });
});

// DELETE /api/payments/:id  (admin)
exports.deletePayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findByIdAndDelete(req.params.id);
  if (!payment) return res.status(404).json({ message: "Payment not found" });
  res.json({ message: "Payment deleted" });
});
