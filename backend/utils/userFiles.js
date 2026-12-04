const User = require("../models/User");
const { remove, maskId } = require("./upload");

// Copies uploaded files (req.files) and ID details (req.body) onto a User document.
// Old files are deleted from disk when replaced. Caller saves the document.
function applyFiles(user, req) {
  const { photo, idFile } = req.files || {};

  if (photo?.[0]) {
    remove("photo", user.photo);
    user.photo = photo[0].filename;
  }

  if (idFile?.[0]) {
    const f = idFile[0];
    remove("idFile", user.idDocument?.file);
    const type = User.ID_TYPES.includes(req.body.idType) ? req.body.idType : "other";
    user.idDocument = {
      type,
      numberMasked: maskId(req.body.idNumber) || user.idDocument?.numberMasked || "",
      file: f.filename,
      originalName: f.originalname.slice(0, 120),
      mimeType: f.mimetype,
      uploadedAt: new Date(),
      verified: false, // a new scan must be checked again
    };
  }
}

// Delete every file that belongs to a user (used when the account is deleted)
function deleteUserFiles(user) {
  remove("photo", user.photo);
  remove("idFile", user.idDocument?.file);
}

module.exports = { applyFiles, deleteUserFiles };
