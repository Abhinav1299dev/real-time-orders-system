// Unit tests for the LISTEN connection, with pg's Client replaced by a fake.
const mockClients = [];
let mockConnectFailures = 0;

jest.mock("pg", () => {
  const EventEmitter = require("events");
  class FakeClient extends EventEmitter {
    constructor() {
      super();
      mockClients.push(this);
      this.query = jest.fn().mockResolvedValue({});
      this.end = jest.fn().mockResolvedValue();
    }
    async connect() {
      if (mockConnectFailures > 0) {
        mockConnectFailures -= 1;
        throw new Error("ECONNREFUSED");
      }
    }
  }
  return { Client: FakeClient, Pool: jest.fn() };
});

const { startOrderListener, CHANNEL } = require("../listener");

const flush = () => new Promise((resolve) => jest.requireActual("timers").setImmediate(resolve));

beforeEach(() => {
  mockClients.length = 0;
  mockConnectFailures = 0;
  jest.useFakeTimers();
  jest.spyOn(console, "log").mockImplementation(() => {});
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test("subscribes to the channel and forwards notifications", async () => {
  const io = { emit: jest.fn() };
  const client = await startOrderListener(io);

  expect(client.query).toHaveBeenCalledWith(`LISTEN ${CHANNEL}`);

  client.emit("notification", { payload: '{"op":"INSERT","id":7}' });
  client.emit("notification", { payload: "not json" });

  expect(io.emit).toHaveBeenNthCalledWith(1, "ordersUpdated", { op: "INSERT", id: 7 });
  expect(io.emit).toHaveBeenNthCalledWith(2, "ordersUpdated", {});
});

test("keeps retrying after a failed reconnect instead of giving up", async () => {
  const io = { emit: jest.fn() };
  const first = await startOrderListener(io, { retryMs: 100 });

  // Postgres goes away, and the first reconnect attempt is refused.
  mockConnectFailures = 1;
  first.emit("error", new Error("terminating connection"));
  first.emit("error", new Error("second error from the same socket"));
  expect(first.end).toHaveBeenCalledTimes(1);

  jest.advanceTimersByTime(100);
  await flush();
  expect(mockClients).toHaveLength(2); // one failed attempt

  jest.advanceTimersByTime(100);
  await flush();
  expect(mockClients).toHaveLength(3); // retried and succeeded

  const latest = mockClients[2];
  expect(latest.query).toHaveBeenCalledWith(`LISTEN ${CHANNEL}`);
  latest.emit("notification", { payload: '{"op":"UPDATE","id":1}' });
  expect(io.emit).toHaveBeenCalledWith("ordersUpdated", { op: "UPDATE", id: 1 });

  // No further reconnects once the connection is healthy.
  jest.advanceTimersByTime(1000);
  await flush();
  expect(mockClients).toHaveLength(3);
});
