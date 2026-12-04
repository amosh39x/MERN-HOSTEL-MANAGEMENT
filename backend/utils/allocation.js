const Room = require("../models/Room");
const Allocation = require("../models/Allocation");

const fail = (status, message) => Object.assign(new Error(message), { status });

// Put a student (a loaded User document) in a room. Used by "Allocate" and by "create student + room".
// The bed is claimed with ONE atomic update, so two simultaneous requests can never take the last bed.
async function allocateBed(student, roomId) {
  if (student.room) throw fail(400, "Student already has a room. Vacate first.");
  const target = await Room.findById(roomId);
  if (!target) throw fail(404, "Room not found");

  const room = await Room.findOneAndUpdate(
    { _id: roomId, capacity: target.capacity, [`occupants.${target.capacity - 1}`]: { $exists: false } },
    { $push: { occupants: student._id } },
    { new: true }
  );
  if (!room) throw fail(400, "Room is full");

  student.room = room._id;
  await student.save();
  const allocation = await Allocation.create({ student: student._id, room: room._id });
  return { room, allocation };
}

module.exports = { allocateBed, fail };
