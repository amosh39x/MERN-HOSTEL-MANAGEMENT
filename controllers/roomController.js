const Room = require("../models/Room");
const asyncHandler = require("../utils/asyncHandler");

// GET /api/rooms?block=A&type=double&status=vacant|partial|full|available&q=101
exports.getRooms = asyncHandler(async (req, res) => {
  const { block, type, status, q } = req.query;
  const filter = {};
  if (block) filter.block = block;
  if (type) filter.type = type;
  if (q) filter.roomNumber = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

  let rooms = await Room.find(filter).populate("occupants", "name email course").sort({ block: 1, roomNumber: 1 });

  if (status === "available") rooms = rooms.filter((r) => r.availableBeds > 0);
  else if (status) rooms = rooms.filter((r) => r.status === status);

  res.json({ count: rooms.length, rooms });
});

// GET /api/rooms/:id
exports.getRoom = asyncHandler(async (req, res) => {
  const room = await Room.findById(req.params.id).populate("occupants", "name email phone course year");
  if (!room) return res.status(404).json({ message: "Room not found" });
  res.json({ room });
});

// POST /api/rooms  (admin)
exports.createRoom = asyncHandler(async (req, res) => {
  const { roomNumber, block, floor, type, capacity, pricePerMonth, amenities } = req.body;
  const room = await Room.create({ roomNumber, block, floor, type, capacity, pricePerMonth, amenities });
  res.status(201).json({ message: "Room created", room });
});

// PUT /api/rooms/:id  (admin)
exports.updateRoom = asyncHandler(async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) return res.status(404).json({ message: "Room not found" });

  const { roomNumber, block, floor, type, capacity, pricePerMonth, amenities } = req.body;
  if (capacity !== undefined && capacity < room.occupants.length)
    return res.status(400).json({ message: `Capacity cannot be below current occupancy (${room.occupants.length})` });

  const fields = { roomNumber, block, floor, type, capacity, pricePerMonth, amenities };
  Object.entries(fields).forEach(([k, v]) => v !== undefined && (room[k] = v));
  await room.save();
  res.json({ message: "Room updated", room });
});

// DELETE /api/rooms/:id  (admin) - only empty rooms
exports.deleteRoom = asyncHandler(async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) return res.status(404).json({ message: "Room not found" });
  if (room.occupants.length > 0)
    return res.status(400).json({ message: "Cannot delete a room that still has occupants" });
  await room.deleteOne();
  res.json({ message: "Room deleted" });
});
