const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Counter = require("./Counter");

const ID_TYPES = ["aadhaar", "college", "passport", "driving", "voter", "other"];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ["admin", "student"], default: "student" },

    // Hostel ID, generated automatically for students, e.g. HST-2026-0007
    studentId: { type: String, unique: true, sparse: true },

    phone: { type: String, trim: true },
    gender: { type: String, enum: ["male", "female", "other", ""], default: "" },
    dateOfBirth: { type: Date },
    bloodGroup: { type: String, enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", ""], default: "" },
    course: { type: String, trim: true },
    year: { type: Number, min: 1, max: 8 },
    guardianName: { type: String, trim: true },
    guardianPhone: { type: String, trim: true },
    address: { type: String, trim: true },

    // Profile photo: file name inside uploads/photos (served publicly at /api/uploads/photos/<name>)
    photo: { type: String, default: "" },

    // Identity proof. The scan is private: it is only served to the owner and admins.
    // Only the LAST 4 characters of the ID number are stored (e.g. "XXXXXXXX1234").
    idDocument: {
      type: { type: String, enum: [...ID_TYPES, ""], default: "" },
      numberMasked: { type: String, default: "" },
      file: { type: String, default: "" },
      originalName: { type: String, default: "" },
      mimeType: { type: String, default: "" },
      uploadedAt: { type: Date },
      verified: { type: Boolean, default: false },
      verifiedAt: { type: Date },
    },

    room: { type: mongoose.Schema.Types.ObjectId, ref: "Room", default: null },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        // never expose the private file name, only whether a scan exists
        if (ret.idDocument) {
          ret.idDocument.uploaded = !!ret.idDocument.file;
          delete ret.idDocument.file;
        }
        return ret;
      },
    },
  }
);

userSchema.pre("save", async function (next) {
  try {
    if (this.role === "student" && !this.studentId) {
      const seq = await Counter.next("studentId");
      this.studentId = `HST-${new Date().getFullYear()}-${String(seq).padStart(4, "0")}`;
    }
    if (!this.isModified("password")) return next();
    this.password = await bcrypt.hash(this.password, 10);
    next();
  } catch (err) {
    next(err);
  }
});

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.statics.ID_TYPES = ID_TYPES;

module.exports = mongoose.model("User", userSchema);
