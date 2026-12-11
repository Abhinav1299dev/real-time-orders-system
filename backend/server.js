const http = require("http");
const { Server } = require("socket.io");
require("dotenv").config();

const app = require("./app");
const { startOrderListener } = require("./listener");

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CORS_ORIGIN || "*" },
});

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);
  socket.on("disconnect", () => console.log("Client disconnected:", socket.id));
});

const PORT = process.env.PORT || 4000;

server.listen(PORT, async () => {
  console.log(`Server running on http://localhost:${PORT}`);
  try {
    await startOrderListener(io);
  } catch (err) {
    console.error("Could not start the Postgres listener:", err.message);
    process.exit(1);
  }
});
