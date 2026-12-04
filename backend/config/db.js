const mongoose = require("mongoose");

// Explains the most common MongoDB Atlas problems in plain words
const explain = (err) => {
  const m = err.message || "";
  if (/bad auth|authentication failed/i.test(m))
    return "Atlas rejected the username/password. Check the database user in Atlas > Database Access, and URL-encode special characters in the password (@ -> %40, # -> %23).";
  if (/ENOTFOUND|querySrv|ECONNREFUSED.*27017/i.test(m) && /mongodb\+srv|querySrv/i.test(m + (process.env.MONGO_URI || "")))
    return "Cannot find the cluster address. Check the host in MONGO_URI (copy it again from Atlas > Connect > Drivers).";
  if (/Server selection timed out|ReplicaSetNoPrimary|whitelist|not allowed/i.test(m))
    return "Cannot reach the database. On Atlas: Network Access > Add IP Address > add your current IP (or 0.0.0.0/0 for testing). On local MongoDB: make sure the MongoDB service is running.";
  return null;
};

const connectDB = async (uri = process.env.MONGO_URI) => {
  if (!uri) throw new Error("MONGO_URI is not set in .env");
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  } catch (err) {
    const hint = explain(err);
    if (hint) err.message = `${err.message}\n\nHint: ${hint}`;
    throw err;
  }
  const where = uri.startsWith("mongodb+srv") ? "MongoDB Atlas" : "MongoDB";
  console.log(`${where} connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
};

module.exports = connectDB;
