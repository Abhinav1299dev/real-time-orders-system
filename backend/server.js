const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
require("dotenv").config();

const pool = require("./db");
const orderRoutes = require("./routes/orders");

const app = express();

// Create HTTP server
const server = http.createServer(app);

// Create Socket.IO server
const io = new Server(server, {
    cors: {
        origin: "*",
    },
});

// Make io available inside routes
app.set("io", io);

app.use(cors());
app.use(express.json());

// Routes
app.use("/orders", orderRoutes);

// Home Route
app.get("/", (req, res) => {
    res.send("Real-Time Orders Backend Running 🚀");
});

// Test Database
app.get("/test-db", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");

        res.json({
            success: true,
            serverTime: result.rows[0].now,
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Database Connection Failed",
        });

    }
});

// Socket Connection
io.on("connection", (socket) => {

    console.log("Client Connected:", socket.id);

    socket.on("disconnect", () => {
        console.log("Client Disconnected:", socket.id);
    });

});

const PORT = process.env.PORT || 4000;

server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});