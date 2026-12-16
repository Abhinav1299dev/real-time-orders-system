const { Client } = require("pg");
const { config } = require("./db");

const CHANNEL = "orders_changed";

// Holds one dedicated connection that LISTENs for row changes and
// forwards each notification to every connected Socket.IO client.
// If the connection drops, it keeps retrying every `retryMs` until
// Postgres is reachable again.
async function startOrderListener(io, { retryMs = 2000 } = {}) {
  const client = new Client(config);
  let reconnecting = false;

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
    // A broken connection can emit more than one error; reconnect once.
    if (reconnecting) return;
    reconnecting = true;
    console.error("Listener connection lost:", err.message);
    client.end().catch(() => {});
    scheduleReconnect(io, retryMs);
  });

  try {
    await client.connect();
    await client.query(`LISTEN ${CHANNEL}`);
  } catch (err) {
    // Startup failed: the caller (or scheduleReconnect) decides what to do.
    reconnecting = true;
    client.end().catch(() => {});
    throw err;
  }
  console.log(`Listening on Postgres channel "${CHANNEL}"`);
  return client;
}

function scheduleReconnect(io, retryMs) {
  setTimeout(() => {
    startOrderListener(io, { retryMs }).catch((err) => {
      console.error("Listener reconnect failed:", err.message);
      scheduleReconnect(io, retryMs);
    });
  }, retryMs);
}

module.exports = { startOrderListener, CHANNEL };
