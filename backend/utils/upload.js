// File uploads (profile photo + ID scan) with multer.
//  - files are saved to backend/uploads/photos and backend/uploads/ids with random names
//  - only JPG / PNG / WEBP (photo) and JPG / PNG / WEBP / PDF (ID) are accepted
//  - the real file content is checked ("magic bytes"), not just the name the browser sent
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

const ROOT = path.join(__dirname, "..", "uploads");
const DIRS = { photo: path.join(ROOT, "photos"), idFile: path.join(ROOT, "ids") };
Object.values(DIRS).forEach((d) => fs.mkdirSync(d, { recursive: true }));

const EXT = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "application/pdf": ".pdf" };
const ALLOWED = { photo: ["image/jpeg", "image/png", "image/webp"], idFile: Object.keys(EXT) };
const MAX_MB = Number(process.env.MAX_UPLOAD_MB || 5);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, DIRS[file.fieldname]),
  filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString("hex") + (EXT[file.mimetype] || "")),
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_MB * 1024 * 1024, files: 2 },
  fileFilter: (req, file, cb) => {
    if (!DIRS[file.fieldname]) return cb(Object.assign(new Error(`Unexpected file field: ${file.fieldname}`), { status: 400 }));
    if (!ALLOWED[file.fieldname].includes(file.mimetype)) {
      const msg = file.fieldname === "photo" ? "Photo must be a JPG, PNG or WEBP image" : "ID proof must be a JPG, PNG, WEBP or PDF file";
      return cb(Object.assign(new Error(msg), { status: 400 }));
    }
    cb(null, true);
  },
});

// Signature check on the saved file
const sniff = (file) => {
  const fd = fs.openSync(file.path, "r");
  const b = Buffer.alloc(12);
  fs.readSync(fd, b, 0, 12, 0);
  fs.closeSync(fd);
  const is = {
    "image/jpeg": b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
    "image/png": b.subarray(0, 4).toString("hex") === "89504e47",
    "image/webp": b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP",
    "application/pdf": b.subarray(0, 4).toString() === "%PDF",
  };
  return !!is[file.mimetype];
};

const remove = (dirKey, name) => {
  if (!name) return;
  fs.unlink(path.join(DIRS[dirKey], path.basename(name)), () => {});
};

// Express middleware: accepts optional "photo" and "idFile" parts, then verifies their content.
const fields = upload.fields([{ name: "photo", maxCount: 1 }, { name: "idFile", maxCount: 1 }]);
const uploadFiles = (req, res, next) =>
  fields(req, res, (err) => {
    if (err) return next(err.code === "LIMIT_FILE_SIZE" ? Object.assign(new Error(`File is too large (max ${MAX_MB} MB)`), { status: 400 }) : err);
    for (const list of Object.values(req.files || {})) {
      for (const f of list) {
        if (!sniff(f)) {
          cleanup(req);
          return next(Object.assign(new Error(`"${f.originalname}" is not a valid ${f.mimetype.split("/")[1].toUpperCase()} file`), { status: 400 }));
        }
      }
    }
    next();
  });

// Delete files that were just uploaded (used when the request fails afterwards)
const cleanup = (req) => {
  for (const [field, list] of Object.entries(req.files || {})) list.forEach((f) => remove(field, f.filename));
};

const idPath = (name) => path.join(DIRS.idFile, path.basename(name));

// "1234 5678 9012" -> "XXXXXXXX9012"
const maskId = (n) => {
  const s = String(n || "").replace(/\s+/g, "");
  if (!s) return "";
  return "X".repeat(Math.max(s.length - 4, 0)) + s.slice(-4);
};

module.exports = { ROOT, uploadFiles, cleanup, remove, idPath, maskId };
