// Integration test: needs a real Postgres (see docker-compose.yml / CI).
// Proves that a write through the API reaches clients via LISTEN/NOTIFY.
// `npm test` skips this file (see "jest" in package.json); run it with
// `npm run test:integration`.
const fs = require("fs");
const path = require("path");
const request = require("supertest");

const pool = require("../db");
const app = require("../app");
const { startOrderListener } = require("../listener");

describe("LISTEN/NOTIFY pipeline", () => {
  let listener;
  const events = [];
  const io = { emit: (name, payload) => events.push({ name, payload }) };

  const nextEvent = () =>
    new Promise((resolve, reject) => {
      const start = events.length;
      const timer = setTimeout(() => reject(new Error("no event received")), 5000);
      const poll = setInterval(() => {
        if (events.length > start) {
          clearInterval(poll);
          clearTimeout(timer);
          resolve(events[events.length - 1]);
        }
      }, 20);
    });

  beforeAll(async () => {
    const schema = fs.readFileSync(path.join(__dirname, "../../database/schema.sql"), "utf8");
    await pool.query(schema);
    await pool.query("TRUNCATE orders RESTART IDENTITY");
    listener = await startOrderListener(io);
  });

  afterAll(async () => {
    await listener.end();
    await pool.end();
  });

  test("INSERT through the API is pushed to clients", async () => {
    const waiting = nextEvent();
    const res = await request(app)
      .post("/orders")
      .send({ customer_name: "Asha", product_name: "Keyboard", status: "pending" });
    expect(res.status).toBe(201);
    const event = await waiting;
    expect(event).toEqual({ name: "ordersUpdated", payload: { op: "INSERT", id: res.body.id } });
  });

  test("a write from outside the API is pushed too", async () => {
    const waiting = nextEvent();
    await pool.query("UPDATE orders SET status = 'shipped' WHERE id = 1");
    const event = await waiting;
    expect(event.payload).toEqual({ op: "UPDATE", id: 1 });
  });

  test("DELETE is pushed to clients", async () => {
    const waiting = nextEvent();
    await request(app).delete("/orders/1").expect(200);
    expect((await waiting).payload).toEqual({ op: "DELETE", id: 1 });
  });
});
