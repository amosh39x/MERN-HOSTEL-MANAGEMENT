const express = require("express");
const cors = require("cors");
const routes = require("./routes");
const { notFound, errorHandler } = require("./middleware/error");

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(",") : true }));
app.use(express.json());

app.get("/", (req, res) => res.json({ name: "Hostel Management System API", status: "running" }));
app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
