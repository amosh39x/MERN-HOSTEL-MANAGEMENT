const express = require("express");
const { protect, authorize } = require("../middleware/auth");

const auth = require("../controllers/authController");
const rooms = require("../controllers/roomController");
const students = require("../controllers/studentController");
const allocations = require("../controllers/allocationController");
const complaints = require("../controllers/complaintController");
const payments = require("../controllers/paymentController");
const notices = require("../controllers/noticeController");
const dashboard = require("../controllers/dashboardController");
const files = require("../controllers/fileController");
const publicApi = require("../controllers/publicController");
const { uploadFiles } = require("../utils/upload");

const router = express.Router();
const admin = [protect, authorize("admin")];
const student = [protect, authorize("student")];

// ---- Public (no login) ----
router.get("/public/stats", publicApi.getPublicStats);

// ---- Auth ----
router.post("/auth/register", uploadFiles, auth.register);
router.post("/auth/login", auth.login);
router.get("/auth/me", protect, auth.me);
router.put("/auth/me", protect, auth.updateMe);
router.put("/auth/me/photo", protect, uploadFiles, auth.uploadMyPhoto);
router.delete("/auth/me/photo", protect, auth.deleteMyPhoto);
router.put("/auth/me/id-document", protect, uploadFiles, auth.uploadMyId);
router.put("/auth/change-password", protect, auth.changePassword);

// ---- Dashboard ----
router.get("/dashboard/stats", ...admin, dashboard.getStats);

// ---- Rooms ----
router.get("/rooms", protect, rooms.getRooms);
router.get("/rooms/:id", protect, rooms.getRoom);
router.post("/rooms", ...admin, rooms.createRoom);
router.put("/rooms/:id", ...admin, rooms.updateRoom);
router.delete("/rooms/:id", ...admin, rooms.deleteRoom);

// ---- Students (admin) ----
router.get("/students", ...admin, students.getStudents);
router.post("/students", ...admin, uploadFiles, students.createStudent);
router.get("/students/:id", ...admin, students.getStudent);
router.put("/students/:id", ...admin, students.updateStudent);
router.put("/students/:id/photo", ...admin, uploadFiles, students.uploadPhoto);
router.delete("/students/:id/photo", ...admin, students.deletePhoto);
router.put("/students/:id/id-document", ...admin, uploadFiles, students.uploadIdDocument);
router.put("/students/:id/verify-id", ...admin, students.verifyId);
router.delete("/students/:id", ...admin, students.deleteStudent);

// ---- Private files (ID scans) ----
router.get("/files/id/:userId", protect, files.getIdDocument);

// ---- Allocations ----
router.get("/allocations/my", ...student, allocations.myAllocations);
router.get("/allocations", ...admin, allocations.getAllocations);
router.post("/allocations", ...admin, allocations.allocate);
router.put("/allocations/:id/vacate", ...admin, allocations.vacate);

// ---- Complaints ----
router.get("/complaints", protect, complaints.getComplaints);
router.post("/complaints", ...student, complaints.createComplaint);
router.put("/complaints/:id", ...admin, complaints.updateComplaint);
router.delete("/complaints/:id", protect, complaints.deleteComplaint);

// ---- Payments ----
router.get("/payments", protect, payments.getPayments);
router.post("/payments/bulk", ...admin, payments.createBulkPayments);
router.post("/payments", ...admin, payments.createPayment);
router.put("/payments/:id/pay", protect, payments.markPaid);
router.delete("/payments/:id", ...admin, payments.deletePayment);

// ---- Notices ----
router.get("/notices", protect, notices.getNotices);
router.post("/notices", ...admin, notices.createNotice);
router.delete("/notices/:id", ...admin, notices.deleteNotice);

module.exports = router;
