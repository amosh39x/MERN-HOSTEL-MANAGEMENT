const fs = require("fs");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const { idPath } = require("../utils/upload");

// GET /api/files/id/:userId   - the ID scan is private: only its owner or an admin may open it
exports.getIdDocument = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (req.user.role !== "admin" && String(req.user._id) !== userId)
    return res.status(403).json({ message: "Forbidden: you can only open your own ID document" });

  const user = await User.findById(userId);
  const doc = user?.idDocument;
  if (!doc?.file || !fs.existsSync(idPath(doc.file)))
    return res.status(404).json({ message: "No ID document uploaded" });

  res.setHeader("Content-Type", doc.mimeType || "application/octet-stream");
  res.setHeader("Content-Disposition", `inline; filename="${encodeURIComponent(doc.originalName || "id-document")}"`);
  res.setHeader("Cache-Control", "private, no-store");
  fs.createReadStream(idPath(doc.file)).pipe(res);
});
