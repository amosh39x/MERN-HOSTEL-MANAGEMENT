const mongoose = require("mongoose");

const complaintSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["maintenance", "electrical", "plumbing", "cleanliness", "food", "security", "other"],
      default: "other",
    },
    status: { type: String, enum: ["open", "in-progress", "resolved"], default: "open" },
    adminResponse: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Complaint", complaintSchema);
