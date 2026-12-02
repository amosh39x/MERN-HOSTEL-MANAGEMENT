const Notice = require("../models/Notice");
const asyncHandler = require("../utils/asyncHandler");

// GET /api/notices  (any logged-in user)
exports.getNotices = asyncHandler(async (req, res) => {
  const notices = await Notice.find().populate("createdBy", "name").sort({ createdAt: -1 });
  res.json({ count: notices.length, notices });
});

// POST /api/notices  (admin)
exports.createNotice = asyncHandler(async (req, res) => {
  const { title, message } = req.body;
  const notice = await Notice.create({ title, message, createdBy: req.user._id });
  res.status(201).json({ message: "Notice posted", notice });
});

// DELETE /api/notices/:id  (admin)
exports.deleteNotice = asyncHandler(async (req, res) => {
  const notice = await Notice.findByIdAndDelete(req.params.id);
  if (!notice) return res.status(404).json({ message: "Notice not found" });
  res.json({ message: "Notice deleted" });
});
