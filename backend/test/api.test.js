// End-to-end API test. Run:  npm test
// Uses TEST_MONGO_URI (default: local MongoDB, database "hostel_test") and WIPES that database first.
// Set SKIP_RACE_TEST=1 to skip the simultaneous-allocation check (only for MongoDB look-alikes).
process.env.JWT_SECRET = process.env.JWT_SECRET || "test_secret";
process.env.NODE_ENV = "test"; // switches rate limiting off
const mongoose = require("mongoose");
const app = require("../app");
const User = require("../models/User");
const fs = require("fs");
const path = require("path");

const TEST_URI = process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017/hostel_test";
let passed = 0;
let failed = 0;
let base;

const check = (name, cond, extra = "") => {
  if (cond) { passed++; console.log(`  PASS  ${name}`); }
  else { failed++; console.log(`  FAIL  ${name} ${extra}`); }
};

const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch {}
  return { status: res.status, data };
};


// multipart helper: fields = plain values, files = { fieldName: [buffer, filename, mimeType] }
const callForm = async (method, p, { token, fields = {}, files = {} } = {}) => {
  const fd = new FormData();
  Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
  Object.entries(files).forEach(([k, [buf, name, type]]) => fd.append(k, new Blob([buf], { type }), name));
  const res = await fetch(base + p, { method, headers: token ? { Authorization: `Bearer ${token}` } : {}, body: fd });
  let data = {};
  try { data = await res.json(); } catch {}
  return { status: res.status, data };
};

// smallest valid files
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF");
const PHOTOS = path.join(__dirname, "..", "uploads", "photos");
const IDS = path.join(__dirname, "..", "uploads", "ids");
const listFiles = () => [...fs.readdirSync(PHOTOS), ...fs.readdirSync(IDS)].filter((f) => f !== ".gitkeep");
const filesBefore = new Set(listFiles());

(async () => {
  await mongoose.connect(TEST_URI);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  const server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;

  console.log("Auth");
  await User.create({ name: "Admin", email: "admin@test.com", password: "Admin@123", role: "admin" });
  let r = await call("POST", "/auth/login", { body: { email: "admin@test.com", password: "Admin@123" } });
  check("admin login returns token", r.status === 200 && !!r.data.token);
  const admin = r.data.token;

  r = await call("POST", "/auth/login", { body: { email: "admin@test.com", password: "wrong" } });
  check("wrong password rejected (401)", r.status === 401);

  r = await call("POST", "/auth/register", { body: { name: "Asha", email: "asha@test.com", password: "secret1" } });
  check("student registers (201)", r.status === 201 && r.data.user.role === "student");
  const asha = r.data.token, ashaId = r.data.user.id;

  r = await call("POST", "/auth/register", { body: { name: "Ravi", email: "ravi@test.com", password: "secret1" } });
  const ravi = r.data.token, raviId = r.data.user.id;

  r = await call("POST", "/auth/register", { body: { name: "Asha2", email: "ASHA@test.com", password: "secret1" } });
  check("duplicate email rejected (409)", r.status === 409);

  const stored = await User.findOne({ email: "asha@test.com" }).select("+password");
  check("password stored hashed in MongoDB", stored.password.startsWith("$2"));

  r = await call("GET", "/auth/me", { token: asha });
  check("GET /auth/me works", r.status === 200 && r.data.user.email === "asha@test.com");

  r = await call("GET", "/rooms");
  check("no token -> 401", r.status === 401);
  r = await call("POST", "/rooms", { token: asha, body: { roomNumber: "X1", block: "A", capacity: 1, pricePerMonth: 1 } });
  check("student cannot create room (403)", r.status === 403);

  console.log("Rooms");
  r = await call("POST", "/rooms", { token: admin, body: { roomNumber: "A101", block: "A", floor: 1, type: "single", capacity: 1, pricePerMonth: 6000 } });
  check("admin creates room (201)", r.status === 201);
  const roomId = r.data.room._id;
  r = await call("POST", "/rooms", { token: admin, body: { roomNumber: "A101", block: "A", capacity: 1, pricePerMonth: 6000 } });
  check("duplicate room number rejected (409)", r.status === 409);
  r = await call("POST", "/rooms", { token: admin, body: { roomNumber: "B1", block: "B" } });
  check("missing fields rejected (400)", r.status === 400);
  r = await call("POST", "/rooms", { token: admin, body: { roomNumber: "A102", block: "A", type: "double", capacity: 2, pricePerMonth: 4500 } });
  const room2 = r.data.room._id;

  r = await call("GET", "/rooms?status=available", { token: asha });
  check("available filter lists both rooms", r.data.count === 2);

  console.log("Allocation");
  r = await call("POST", "/allocations", { token: admin, body: { studentId: ashaId, roomId } });
  check("allocate Asha -> A101 (201)", r.status === 201);
  const allocId = r.data.allocation._id;
  r = await call("POST", "/allocations", { token: admin, body: { studentId: raviId, roomId } });
  check("full room rejects second student (400)", r.status === 400 && /full/i.test(r.data.message));
  r = await call("POST", "/allocations", { token: admin, body: { studentId: ashaId, roomId: room2 } });
  check("student with room cannot get another (400)", r.status === 400);
  r = await call("GET", "/rooms/" + roomId, { token: asha });
  check("room shows occupant + status full", r.data.room.status === "full" && r.data.room.occupants.length === 1);
  r = await call("GET", "/allocations/my", { token: asha });
  check("student sees own allocation", r.data.count === 1 && r.data.allocations[0].room.roomNumber === "A101");
  r = await call("DELETE", "/rooms/" + roomId, { token: admin });
  check("cannot delete occupied room (400)", r.status === 400);

  r = await call("POST", "/students", { token: admin, body: { name: "S3", email: "s3@test.com" } });
  check("admin creates a student (201)", r.status === 201);

  console.log("Complaints");
  r = await call("POST", "/complaints", { token: asha, body: { title: "Fan broken", description: "Not working", category: "electrical" } });
  check("student files complaint (201)", r.status === 201);
  const cId = r.data.complaint._id;
  r = await call("POST", "/complaints", { token: admin, body: { title: "x", description: "y" } });
  check("admin cannot file complaint (403)", r.status === 403);
  r = await call("GET", "/complaints", { token: ravi });
  check("other student cannot see Asha's complaint", r.data.count === 0);
  r = await call("PUT", "/complaints/" + cId, { token: admin, body: { status: "in-progress", adminResponse: "Electrician coming" } });
  check("admin updates complaint", r.status === 200 && r.data.complaint.status === "in-progress");
  r = await call("DELETE", "/complaints/" + cId, { token: asha });
  check("student cannot withdraw non-open complaint (400)", r.status === 400);
  r = await call("PUT", "/complaints/" + cId, { token: admin, body: { status: "bad" } });
  check("invalid complaint status rejected (400)", r.status === 400);

  console.log("Payments");
  r = await call("POST", "/payments/bulk", { token: admin, body: { month: "2026-12" } });
  check("bulk fees raised for allocated students", r.status === 201 && r.data.created === 1, JSON.stringify(r.data));
  r = await call("POST", "/payments/bulk", { token: admin, body: { month: "2026-12" } });
  check("bulk is idempotent (all skipped)", r.data.created === 0 && r.data.skipped === 1);
  r = await call("GET", "/payments", { token: asha });
  check("student sees only own payment", r.data.count === 1 && r.data.totalPending === 6000);
  const payId = r.data.payments[0]._id;
  r = await call("POST", "/payments", { token: admin, body: { studentId: raviId, amount: 100, month: "2026-11" } });
  const otherPay = r.data.payment._id;
  r = await call("PUT", `/payments/${otherPay}/pay`, { token: asha });
  check("student cannot pay another's fee (403)", r.status === 403);
  r = await call("PUT", `/payments/${payId}/pay`, { token: asha, body: { method: "upi" } });
  check("student pays own fee + gets receipt", r.status === 200 && r.data.payment.status === "paid" && !!r.data.payment.receiptNo);
  r = await call("PUT", `/payments/${payId}/pay`, { token: asha });
  check("double payment rejected (400)", r.status === 400);
  r = await call("POST", "/payments", { token: admin, body: { studentId: ashaId, amount: 500, month: "2026-13" } });
  check("invalid month rejected (400)", r.status === 400);

  console.log("Notices");
  r = await call("POST", "/notices", { token: admin, body: { title: "Water cut", message: "Tomorrow 10-12" } });
  check("admin posts notice", r.status === 201);
  r = await call("GET", "/notices", { token: asha });
  check("student reads notices", r.data.count === 1);
  r = await call("POST", "/notices", { token: asha, body: { title: "a", message: "b" } });
  check("student cannot post notice (403)", r.status === 403);

  console.log("Dashboard");
  r = await call("GET", "/dashboard/stats", { token: admin });
  check("stats: 3 students, 1 allocated", r.data.students.total === 3 && r.data.students.allocated === 1, JSON.stringify(r.data.students));
  check("stats: payments collected 6000", r.data.payments.collected === 6000);
  check("stats: complaints in-progress 1", r.data.complaints.inProgress === 1);
  r = await call("GET", "/dashboard/stats", { token: asha });
  check("student cannot read stats (403)", r.status === 403);

  console.log("Vacate / delete");
  r = await call("PUT", `/allocations/${allocId}/vacate`, { token: admin });
  check("admin vacates room", r.status === 200);
  r = await call("GET", "/rooms/" + roomId, { token: admin });
  check("room is vacant again", r.data.room.status === "vacant");
  r = await call("GET", "/auth/me", { token: asha });
  check("student.room cleared", r.data.user.room === null);
  r = await call("POST", "/allocations", { token: admin, body: { studentId: raviId, roomId: room2 } });
  check("allocate Ravi -> A102 (201)", r.status === 201);
  r = await call("DELETE", "/students/" + raviId, { token: admin });
  check("delete student (200)", r.status === 200);
  r = await call("GET", "/rooms/" + room2, { token: admin });
  check("deleting the student freed the bed", r.data.room.occupants.length === 0 && r.data.room.status === "vacant");
  r = await call("DELETE", "/rooms/" + roomId, { token: admin });
  check("empty room can be deleted", r.status === 200);
  r = await call("GET", "/nope", { token: admin });
  check("unknown route -> 404 JSON", r.status === 404);


  console.log("Uploads, student IDs, public stats");
  // public stats need no login
  r = await call("GET", "/public/stats");
  check("public stats open without login", r.status === 200 && typeof r.data.students === "number" && r.data.beds.total >= 0, JSON.stringify(r.data));
  check("public stats expose only totals (no names)", !JSON.stringify(r.data).includes("@"));
  r = await call("GET", "/health");
  check("health endpoint reports database connected", r.status === 200 && r.data.database === "connected");

  // registration with a photo + ID
  r = await callForm("POST", "/auth/register", {
    fields: { name: "Meera", email: "meera@test.com", password: "secret1", idType: "aadhaar", idNumber: "1234 5678 9012" },
    files: { photo: [PNG, "me.png", "image/png"], idFile: [PDF, "aadhaar.pdf", "application/pdf"] },
  });
  check("register with photo + ID file (201)", r.status === 201 && !!r.data.user.photo, JSON.stringify(r.data));
  const meera = r.data.token, meeraId = r.data.user.id, meeraPhoto = r.data.user.photo;
  check("student gets an ID like HST-YYYY-0001", /^HST-\d{4}-\d{4}$/.test(r.data.user.studentId), r.data.user.studentId);
  r = await fetch(`${base}/uploads/photos/${meeraPhoto}`);
  check("photo is served publicly as an image", r.status === 200 && r.headers.get("content-type").startsWith("image/"));
  r = await call("GET", "/auth/me", { token: meera });
  check("only last 4 digits of ID number stored", r.data.user.idDocument.numberMasked === "XXXXXXXX9012" && r.data.user.idDocument.type === "aadhaar");
  check("ID file name never leaked in JSON", r.data.user.idDocument.file === undefined && r.data.user.idDocument.uploaded === true && r.data.user.idDocument.verified === false);

  // invalid uploads
  let n = listFiles().length;
  r = await callForm("POST", "/auth/register", { fields: { name: "Fake", email: "fake@test.com", password: "secret1" }, files: { photo: [Buffer.from("not an image at all"), "x.png", "image/png"] } });
  check("fake image (wrong content) rejected (400)", r.status === 400, JSON.stringify(r.data));
  r = await callForm("POST", "/auth/register", { fields: { name: "Exe", email: "exe@test.com", password: "secret1" }, files: { photo: [Buffer.from("MZ"), "a.exe", "application/x-msdownload"] } });
  check("non-image photo type rejected (400)", r.status === 400);
  r = await callForm("POST", "/auth/register", { fields: { name: "Big", email: "big@test.com", password: "secret1" }, files: { photo: [Buffer.concat([PNG, Buffer.alloc(6 * 1024 * 1024)]), "big.png", "image/png"] } });
  check("file over the size limit rejected (400)", r.status === 400, JSON.stringify(r.data));
  r = await callForm("POST", "/auth/register", { fields: { name: "Dup", email: "meera@test.com", password: "secret1" }, files: { photo: [PNG, "d.png", "image/png"] } });
  check("duplicate email -> 409 and uploaded file is cleaned up", r.status === 409 && listFiles().length === n);
  check("rejected sign-ups created no user", !(await User.findOne({ email: { $in: ["fake@test.com", "exe@test.com", "big@test.com"] } })));

  // private ID scan
  r = await fetch(`${base}/files/id/${meeraId}`, { headers: { Authorization: `Bearer ${meera}` } });
  check("owner can open own ID scan", r.status === 200 && r.headers.get("content-type") === "application/pdf");
  r = await fetch(`${base}/files/id/${meeraId}`, { headers: { Authorization: `Bearer ${admin}` } });
  check("admin can open any ID scan", r.status === 200);
  r = await fetch(`${base}/files/id/${meeraId}`, { headers: { Authorization: `Bearer ${asha}` } });
  check("another student cannot open it (403)", r.status === 403);
  r = await fetch(`${base}/files/id/${meeraId}`);
  check("anonymous cannot open it (401)", r.status === 401);
  r = await fetch(`${base}/uploads/ids/anything.pdf`);
  check("ID folder is not served statically (404)", r.status === 404);

  // verification flow
  r = await call("PUT", `/students/${meeraId}/verify-id`, { token: meera, body: { verified: true } });
  check("student cannot verify own ID (403)", r.status === 403);
  r = await call("PUT", `/students/${meeraId}/verify-id`, { token: admin, body: { verified: true } });
  check("admin verifies ID", r.status === 200 && r.data.student.idDocument.verified === true);
  r = await callForm("PUT", "/auth/me/id-document", { token: meera, fields: { idType: "college", idNumber: "CS2026" }, files: { idFile: [PNG, "college.png", "image/png"] } });
  check("re-uploading ID resets verification", r.status === 200 && r.data.user.idDocument.verified === false && r.data.user.idDocument.type === "college");
  r = await call("GET", "/students?idStatus=pending", { token: admin });
  check("filter students with ID waiting for check", r.data.students.some((x) => x._id === meeraId));
  r = await callForm("PUT", "/auth/me/photo", { token: asha, files: { photo: [PNG, "a.png", "image/png"] } });
  check("student changes own photo", r.status === 200 && !!r.data.user.photo);
  const oldPhoto = r.data.user.photo;
  r = await callForm("PUT", "/auth/me/photo", { token: asha, files: { photo: [PNG, "b.png", "image/png"] } });
  check("replacing a photo deletes the old file", r.data.user.photo !== oldPhoto && !fs.existsSync(path.join(PHOTOS, oldPhoto)));
  r = await callForm("PUT", "/auth/me/photo", { token: asha });
  check("photo endpoint without a file -> 400", r.status === 400);

  // admin creates an account (with photo + room)
  r = await call("POST", "/rooms", { token: admin, body: { roomNumber: "U1", block: "U", capacity: 1, pricePerMonth: 1000 } });
  const uRoom = r.data.room._id;
  r = await callForm("POST", "/students", { token: admin, fields: { name: "Kiran", email: "kiran@test.com", course: "MBA", roomId: uRoom }, files: { photo: [PNG, "k.png", "image/png"] } });
  check("admin creates student with photo + room (201)", r.status === 201 && !!r.data.student.photo && !!r.data.allocation, JSON.stringify(r.data));
  const kiranId = r.data.student._id, kiranPhoto = r.data.student.photo, tmp = r.data.temporaryPassword;
  check("random temporary password returned once", typeof tmp === "string" && tmp.length >= 8 && tmp !== "Student@123");
  r = await call("POST", "/auth/login", { body: { email: "kiran@test.com", password: tmp } });
  check("new student can log in with temporary password", r.status === 200);
  r = await call("GET", "/rooms/" + uRoom, { token: admin });
  check("student was placed in the room", r.data.room.occupants.length === 1 && r.data.room.status === "full");
  const before = await User.countDocuments();
  r = await call("POST", "/students", { token: admin, body: { name: "Late", email: "late@test.com", roomId: uRoom } });
  check("create into a full room -> 400, no account created", r.status === 400 && (await User.countDocuments()) === before);
  r = await call("POST", "/students", { token: admin, body: { name: "Pwd", email: "pwd@test.com", password: "mine123" } });
  check("own password is not echoed back", r.status === 201 && r.data.temporaryPassword === undefined);
  r = await call("GET", "/students?q=HST-", { token: admin });
  check("search students by student ID", r.data.count >= 3);
  const ids = (await User.find({ role: "student" })).map((u) => u.studentId);
  check("student IDs are unique", new Set(ids).size === ids.length);
  r = await callForm("POST", "/students", { token: asha, fields: { name: "H", email: "h@test.com" } });
  check("student cannot create accounts (403)", r.status === 403);
  r = await call("DELETE", `/students/${kiranId}`, { token: admin });
  check("deleting student also deletes the photo file", r.status === 200 && !fs.existsSync(path.join(PHOTOS, kiranPhoto)));

  r = await call("GET", "/dashboard/stats", { token: admin });
  check("dashboard: per-block occupancy + 6 fee months + ID checks", r.data.blocks.length > 0 && r.data.feesByMonth.length === 6 && r.data.idChecks.pending >= 1, JSON.stringify(r.data.idChecks));
  r = await call("GET", "/public/stats");
  check("public stats beds add up", r.data.beds.available === r.data.beds.total - r.data.beds.occupied);

  // remove files created by this test run
  for (const f of listFiles()) if (!filesBefore.has(f)) { try { fs.unlinkSync(path.join(PHOTOS, f)); } catch {} try { fs.unlinkSync(path.join(IDS, f)); } catch {} }

  console.log("Concurrency");
  if (process.env.SKIP_RACE_TEST) {
    console.log("  SKIP  simultaneous allocation (SKIP_RACE_TEST is set)");
  } else {
    // Two students try to take the LAST bed of a 1-bed room at the same moment.
    // Real MongoDB makes the single-document update atomic, so exactly one must win.
    r = await call("POST", "/rooms", { token: admin, body: { roomNumber: "C1", block: "C", capacity: 1, pricePerMonth: 100 } });
    const raceRoom = r.data.room._id;
    r = await call("POST", "/students", { token: admin, body: { name: "R1", email: "r1@test.com" } });
    const r1 = r.data.student._id;
    r = await call("POST", "/students", { token: admin, body: { name: "R2", email: "r2@test.com" } });
    const r2 = r.data.student._id;
    const [x, y] = await Promise.all([
      call("POST", "/allocations", { token: admin, body: { studentId: r1, roomId: raceRoom } }),
      call("POST", "/allocations", { token: admin, body: { studentId: r2, roomId: raceRoom } }),
    ]);
    check("two simultaneous allocations: exactly one wins", [x.status, y.status].sort().join() === "201,400");
    r = await call("GET", "/rooms/" + raceRoom, { token: admin });
    check("the 1-bed room holds exactly one occupant", r.data.room.occupants.length === 1);
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  server.close();
  await mongoose.disconnect();
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
