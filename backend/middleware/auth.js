const jwt = require("jsonwebtoken");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");

// Verifies "Authorization: Bearer <token>" and attaches req.user
exports.protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.split(" ")[1] : null;
  if (!token) return res.status(401).json({ message: "Not authorized, token missing" });

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Not authorized, token invalid or expired" });
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.isActive)
    return res.status(401).json({ message: "Account not found or deactivated" });

  req.user = user;
  next();
});

// Restrict a route to given roles: authorize("admin")
exports.authorize =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user.role))
      return res.status(403).json({ message: "Forbidden: insufficient permissions" });
    next();
  };
