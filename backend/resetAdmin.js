require("dotenv").config();

const connectDB = require("./config/db");
const mongoose = require("mongoose");
const User = require("./models/User");

async function resetAdmin() {
  try {
    await connectDB();

    const email = (process.env.ADMIN_EMAIL || "admin@hostel.com").toLowerCase();
    const password = process.env.ADMIN_PASSWORD || "Admin@123";

    const admin = await User.findOne({ email }).select("+password");

    if (!admin) {
      console.log("Admin account not found:", email);
      return;
    }

    admin.password = password;
    admin.role = "admin";

    await admin.save();

    console.log("Admin password successfully reset");
    console.log("Email:", email);
  } catch (error) {
    console.error("Reset failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

resetAdmin();