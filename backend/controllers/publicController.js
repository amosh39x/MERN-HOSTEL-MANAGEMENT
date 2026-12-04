const User = require("../models/User");
const Room = require("../models/Room");
const asyncHandler = require("../utils/asyncHandler");

// GET /api/public/stats  (no login) - only anonymous totals, used by the landing page counters
exports.getPublicStats = asyncHandler(async (req, res) => {
  const [students, rooms] = await Promise.all([
    User.countDocuments({ role: "student", isActive: true }),
    Room.find().select("type capacity occupants pricePerMonth block"),
  ]);

  const types = {};
  let totalBeds = 0, occupiedBeds = 0, roomsWithFreeBed = 0;
  for (const r of rooms) {
    const free = Math.max(r.capacity - r.occupants.length, 0);
    totalBeds += r.capacity;
    occupiedBeds += r.occupants.length;
    if (free > 0) roomsWithFreeBed++;
    const t = (types[r.type] ||= { type: r.type, rooms: 0, freeBeds: 0, fromPrice: r.pricePerMonth });
    t.rooms++;
    t.freeBeds += free;
    t.fromPrice = Math.min(t.fromPrice, r.pricePerMonth);
  }

  res.json({
    students,
    rooms: { total: rooms.length, withFreeBed: roomsWithFreeBed },
    beds: { total: totalBeds, occupied: occupiedBeds, available: totalBeds - occupiedBeds },
    blocks: new Set(rooms.map((r) => r.block)).size,
    types: Object.values(types),
    updatedAt: new Date(),
  });
});
