const Complaint = require("../models/Complaint");
const asyncHandler = require("../utils/asyncHandler");

// POST /api/complaints  (student)
exports.createComplaint = asyncHandler(async (req, res) => {
  const { title, description, category } = req.body;
  const complaint = await Complaint.create({ student: req.user._id, title, description, category });
  res.status(201).json({ message: "Complaint submitted", complaint });
});

// GET /api/complaints?status=open  - admin sees all, student sees own
exports.getComplaints = asyncHandler(async (req, res) => {
  const filter = req.user.role === "admin" ? {} : { student: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  const complaints = await Complaint.find(filter)
    .populate("student", "name email room")
    .sort({ createdAt: -1 });
  res.json({ count: complaints.length, complaints });
});

// PUT /api/complaints/:id  (admin) body: { status, adminResponse }
exports.updateComplaint = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) return res.status(404).json({ message: "Complaint not found" });
  if (req.body.status) complaint.status = req.body.status;
  if (req.body.adminResponse !== undefined) complaint.adminResponse = req.body.adminResponse;
  await complaint.save();
  res.json({ message: "Complaint updated", complaint });
});

// DELETE /api/complaints/:id  - admin any, student only their own OPEN complaint
exports.deleteComplaint = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) return res.status(404).json({ message: "Complaint not found" });

  if (req.user.role !== "admin") {
    if (String(complaint.student) !== String(req.user._id))
      return res.status(403).json({ message: "You can only delete your own complaints" });
    if (complaint.status !== "open")
      return res.status(400).json({ message: "Only open complaints can be withdrawn" });
  }
  await complaint.deleteOne();
  res.json({ message: "Complaint deleted" });
});
