const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const rateLimit = require("express-rate-limit");
const mongoose = require("mongoose");
const path = require("path");
const routes = require("./routes");
const { notFound, errorHandler } = require("./middleware/error");

const app = express();
app.set("trust proxy", 1); // correct client IPs behind Render / Railway / Nginx

// Security headers. Images are shown by the frontend on another origin, so allow cross-origin loads.
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(compression());
app.use(cors({ origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(",") : true }));
app.use(express.json({ limit: "1mb" }));

// Rate limits (switched off while testing). Login/register are limited harder to slow down password guessing.
const limit = (windowMs, max, message) =>
  process.env.NODE_ENV === "test" || process.env.DISABLE_RATE_LIMIT === "1"
    ? (req, res, next) => next()
    : rateLimit({ windowMs, max, standardHeaders: true, legacyHeaders: false, message: { message } });
app.use("/api", limit(60 * 1000, 300, "Too many requests, please slow down"));
app.use(["/api/auth/login", "/api/auth/register"], limit(15 * 60 * 1000, 40, "Too many attempts. Try again in a few minutes."));

// Profile photos are public static files; ID scans are NOT here (see /api/files/id/:userId)
app.use("/api/uploads/photos", express.static(path.join(__dirname, "uploads", "photos"), { maxAge: "7d", index: false }));

const status = () => ({
  name: "Hostel Management System API",
  status: "running",
  database: ["disconnected", "connected", "connecting", "disconnecting"][mongoose.connection.readyState] || "unknown",
  uptimeSeconds: Math.round(process.uptime()),
});
app.get("/", (req, res) => res.json(status()));
app.get("/api/health", (req, res) => {
  const s = status();
  res.status(s.database === "connected" ? 200 : 503).json(s);
});
app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
