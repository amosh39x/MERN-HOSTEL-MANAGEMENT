// Run with:  npm run seed
// Creates the admin account (from .env) plus sample rooms, students, notices.
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");
const Room = require("./models/Room");
const Notice = require("./models/Notice");
const Allocation = require("./models/Allocation");
const Payment = require("./models/Payment");
const Complaint = require("./models/Complaint");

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
    const names = ["Arun Kumar", "Priya Sharma", "Rahul Verma", "Sneha Iyer", "Karthik Raja", "Divya Nair", "Mohammed Faiz", "Ananya Das",
      "Vikram Singh", "Lakshmi Menon", "Suresh Babu", "Pooja Patel", "Naveen Reddy", "Ishita Gupta"];
    const courses = ["B.E. CSE", "B.E. ECE", "B.Tech IT", "MBA", "B.Sc Physics"];
    for (const [i, name] of names.entries()) {
      await User.create({
        name,
        email: `${name.split(" ")[0].toLowerCase()}@student.com`,
        password: "Student@123",
        course: courses[i % courses.length],
        year: (i % 4) + 1,
        phone: `98765432${String(10 + i).padStart(2, "0")}`,
        gender: i % 2 ? "female" : "male",
        bloodGroup: ["A+", "B+", "O+", "AB+"][i % 4],
        guardianName: `${name.split(" ")[1]} Sr.`,
        guardianPhone: `90000000${String(10 + i).padStart(2, "0")}`,
      });
    }
    console.log(`${names.length} sample students created (password: Student@123)`);

    // Put the first 10 students in rooms so the dashboard, bed map and fees have something to show
    const students = await User.find({ role: "student" }).sort({ createdAt: 1 }).limit(10);
    const rooms = await Room.find().sort({ roomNumber: 1 });
    let ri = 0;
    for (const st of students) {
      while (rooms[ri] && rooms[ri].occupants.length >= rooms[ri].capacity) ri++;
      const room = rooms[ri];
      if (!room) break;
      room.occupants.push(st._id);
      await room.save();
      st.room = room._id;
      await st.save();
      await Allocation.create({ student: st._id, room: room._id });
      const d = new Date();
      for (let m = 2; m >= 0; m--) {
        const x = new Date(d.getFullYear(), d.getMonth() - m, 1);
        const month = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`;
        const paid = m > 0 || st.year % 2 === 0;
        await Payment.create({
          student: st._id, amount: room.pricePerMonth, month, description: "Hostel fee",
          status: paid ? "paid" : "pending",
          ...(paid ? { method: "upi", paidOn: x, receiptNo: `RCP-${month.replace("-", "")}-${st._id.toString().slice(-5).toUpperCase()}` } : {}),
        });
      }
    }
    await Complaint.create([
      { student: students[0]._id, title: "Fan makes noise", description: "Ceiling fan wobbles at high speed.", category: "electrical" },
      { student: students[1]._id, title: "Tap leaking", description: "Bathroom tap drips all night.", category: "plumbing", status: "in-progress", adminResponse: "Plumber visits tomorrow." },
      { student: students[2]._id, title: "Wi-Fi is slow", description: "Evening speeds are very low.", category: "maintenance", status: "resolved", adminResponse: "Router replaced." },
    ]);
    console.log("Sample allocations, fees and complaints created");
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
