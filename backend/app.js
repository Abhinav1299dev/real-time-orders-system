const express = require("express");
const cors = require("cors");
const pool = require("./db");
const orderRoutes = require("./routes/orders");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/orders", orderRoutes);

app.get("/", (req, res) => {
  res.send("Real-Time Orders Backend Running");
});

app.get("/health", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({ success: true, serverTime: result.rows[0].now });
  } catch {
    res.status(503).json({ success: false, message: "Database connection failed" });
  }
});

module.exports = app;
