const mongoose = require("mongoose");

const allocationSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    room: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date },
    status: { type: String, enum: ["active", "vacated"], default: "active" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Allocation", allocationSchema);
