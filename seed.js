// Run with:  npm run seed
// Creates the admin account (from .env) plus sample rooms, students, notices.
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");
const Room = require("./models/Room");
const Notice = require("./models/Notice");

const seed = async () => {
  await connectDB();

  const email = (process.env.ADMIN_EMAIL || "admin@hostel.com").toLowerCase();
  let admin = await User.findOne({ email });
  if (!admin) {
    admin = await User.create({
      name: process.env.ADMIN_NAME || "Hostel Admin",
      email,
      password: process.env.ADMIN_PASSWORD || "Admin@123",
      role: "admin",
    });
    console.log(`Admin created: ${email}`);
  } else {
    console.log(`Admin already exists: ${email}`);
  }

  if ((await Room.countDocuments()) === 0) {
    const rooms = [];
    for (const block of ["A", "B"]) {
      for (let floor = 0; floor < 2; floor++) {
        for (let n = 1; n <= 3; n++) {
          const type = n === 1 ? "single" : n === 2 ? "double" : "triple";
          rooms.push({
            roomNumber: `${block}${floor}${n}`,
            block,
            floor,
            type,
            capacity: n,
            pricePerMonth: type === "single" ? 6000 : type === "double" ? 4500 : 3500,
            amenities: ["WiFi", "Fan", "Study table"],
          });
        }
      }
    }
    await Room.insertMany(rooms);
    console.log(`${rooms.length} sample rooms created`);
  }

  if ((await User.countDocuments({ role: "student" })) === 0) {
    const names = ["Arun Kumar", "Priya Sharma", "Rahul Verma", "Sneha Iyer"];
    for (const [i, name] of names.entries()) {
      await User.create({
        name,
        email: `${name.split(" ")[0].toLowerCase()}@student.com`,
        password: "Student@123",
        course: "B.E. CSE",
        year: (i % 4) + 1,
        phone: `98765432${10 + i}`,
      });
    }
    console.log("4 sample students created (password: Student@123)");
  }

  if ((await Notice.countDocuments()) === 0) {
    await Notice.create({
      title: "Welcome to the hostel portal",
      message: "Mess timings: Breakfast 7-9, Lunch 12-2, Dinner 7:30-9:30. Report any issue through Complaints.",
      createdBy: admin._id,
    });
  }

  console.log("Seeding complete.");
  await mongoose.disconnect();
};

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
