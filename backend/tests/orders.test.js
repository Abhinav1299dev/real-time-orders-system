jest.mock("../db", () => ({ query: jest.fn(), config: {} }));

const request = require("supertest");
const pool = require("../db");
const app = require("../app");

const order = {
  id: 1,
  customer_name: "Asha",
  product_name: "Keyboard",
  status: "pending",
  updated_at: "2026-12-11T10:00:00.000Z",
};

beforeEach(() => pool.query.mockReset());

describe("GET /orders", () => {
  test("returns all orders", async () => {
    pool.query.mockResolvedValue({ rows: [order] });
    const res = await request(app).get("/orders");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([order]);
  });

  test("returns 500 when the database fails", async () => {
    pool.query.mockRejectedValue(new Error("down"));
    jest.spyOn(console, "error").mockImplementation(() => {});
    const res = await request(app).get("/orders");
    expect(res.status).toBe(500);
  });
});

describe("GET /orders/:id", () => {
  test("rejects a non-numeric id without querying", async () => {
    const res = await request(app).get("/orders/abc");
    expect(res.status).toBe(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  test("returns 404 for a missing order", async () => {
    pool.query.mockResolvedValue({ rows: [] });
    const res = await request(app).get("/orders/99");
    expect(res.status).toBe(404);
  });
});

describe("POST /orders", () => {
  test("creates an order with parameterised SQL", async () => {
    pool.query.mockResolvedValue({ rows: [order] });
    const res = await request(app)
      .post("/orders")
      .send({ customer_name: " Asha ", product_name: "Keyboard", status: "pending" });
    expect(res.status).toBe(201);
    expect(pool.query.mock.calls[0][1]).toEqual(["Asha", "Keyboard", "pending"]);
  });

  test.each([
    [{ product_name: "Keyboard", status: "pending" }, "customer_name"],
    [{ customer_name: "Asha", status: "pending" }, "product_name"],
    [{ customer_name: "Asha", product_name: "Keyboard", status: "lost" }, "status"],
  ])("rejects an invalid body %#", async (body, field) => {
    const res = await request(app).post("/orders").send(body);
    expect(res.status).toBe(400);
    expect(res.body.message).toContain(field);
    expect(pool.query).not.toHaveBeenCalled();
  });
});

describe("PUT /orders/:id", () => {
  test("updates an order and responds exactly once", async () => {
    pool.query.mockResolvedValue({ rows: [{ ...order, status: "shipped" }] });
    const res = await request(app)
      .put("/orders/1")
      .send({ customer_name: "Asha", product_name: "Keyboard", status: "shipped" });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("shipped");
  });

  test("returns 404 when the order does not exist", async () => {
    pool.query.mockResolvedValue({ rows: [] });
    const res = await request(app)
      .put("/orders/5")
      .send({ customer_name: "Asha", product_name: "Keyboard", status: "shipped" });
    expect(res.status).toBe(404);
  });
});

describe("DELETE /orders/:id", () => {
  test("deletes an order", async () => {
    pool.query.mockResolvedValue({ rows: [order] });
    const res = await request(app).delete("/orders/1");
    expect(res.status).toBe(200);
  });

  test("returns 404 when the order does not exist", async () => {
    pool.query.mockResolvedValue({ rows: [] });
    const res = await request(app).delete("/orders/1");
    expect(res.status).toBe(404);
  });
});
