const mongoose = require("mongoose");

const roomSchema = new mongoose.Schema(
  {
    roomNumber: { type: String, required: true, unique: true, trim: true },
    block: { type: String, required: true, trim: true },
    floor: { type: Number, default: 0, min: 0 },
    type: { type: String, enum: ["single", "double", "triple", "dorm"], default: "double" },
    capacity: { type: Number, required: true, min: 1 },
    pricePerMonth: { type: Number, required: true, min: 0 },
    amenities: [{ type: String, trim: true }],
    occupants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// Virtuals are skipped when a query projected out occupants/capacity (e.g. populate with select)
roomSchema.virtual("status").get(function () {
  if (!this.occupants || this.capacity === undefined) return undefined;
  if (this.occupants.length === 0) return "vacant";
  return this.occupants.length >= this.capacity ? "full" : "partial";
});

roomSchema.virtual("availableBeds").get(function () {
  if (!this.occupants || this.capacity === undefined) return undefined;
  return Math.max(this.capacity - this.occupants.length, 0);
});

module.exports = mongoose.model("Room", roomSchema);
