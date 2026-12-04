const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true, min: 0 },
    month: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ }, // e.g. 2026-12
    description: { type: String, trim: true, default: "Hostel fee" },
    status: { type: String, enum: ["pending", "paid"], default: "pending" },
    method: { type: String, enum: ["cash", "upi", "card", "bank"], default: undefined },
    paidOn: { type: Date },
    receiptNo: { type: String },
  },
  { timestamps: true }
);

paymentSchema.index({ student: 1, month: 1, description: 1 }, { unique: true });

module.exports = mongoose.model("Payment", paymentSchema);
