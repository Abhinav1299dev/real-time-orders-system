const { Client } = require("pg");
const { config } = require("./db");

const CHANNEL = "orders_changed";

// Holds one dedicated connection that LISTENs for row changes and
// forwards each notification to every connected Socket.IO client.
async function startOrderListener(io, { retryMs = 2000 } = {}) {
  const client = new Client(config);

  client.on("notification", (msg) => {
    let payload = {};
    try {
      payload = JSON.parse(msg.payload);
    } catch {
      // Ignore malformed payloads; clients still refetch.
    }
    io.emit("ordersUpdated", payload);
  });

  client.on("error", (err) => {
    console.error("Listener connection lost:", err.message);
    setTimeout(() => startOrderListener(io, { retryMs }), retryMs);
  });

  await client.connect();
  await client.query(`LISTEN ${CHANNEL}`);
  console.log(`Listening on Postgres channel "${CHANNEL}"`);
  return client;
}

module.exports = { startOrderListener, CHANNEL };
