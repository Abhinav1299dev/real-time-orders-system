const express = require("express");
const pool = require("../db");

const router = express.Router();

const STATUSES = ["pending", "shipped", "delivered"];

// Returns an error message, or null when the body is valid.
function validateOrder(body) {
  const { customer_name, product_name, status } = body || {};
  if (typeof customer_name !== "string" || !customer_name.trim()) {
    return "customer_name is required";
  }
  if (typeof product_name !== "string" || !product_name.trim()) {
    return "product_name is required";
  }
  if (customer_name.length > 100 || product_name.length > 100) {
    return "Names must be 100 characters or fewer";
  }
  if (!STATUSES.includes(status)) {
    return `status must be one of: ${STATUSES.join(", ")}`;
  }
  return null;
}

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Live updates are not emitted here: the Postgres trigger fires NOTIFY on
// every write, and listener.js forwards it to clients.

router.get("/", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM orders ORDER BY id ASC");
    res.status(200).json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
});

router.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid order id" });

  try {
    const result = await pool.query("SELECT * FROM orders WHERE id = $1", [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Order not found" });
    }
    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Database error" });
  }
});

router.post("/", async (req, res) => {
  const invalid = validateOrder(req.body);
  if (invalid) return res.status(400).json({ message: invalid });

  const { customer_name, product_name, status } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO orders (customer_name, product_name, status)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [customer_name.trim(), product_name.trim(), status]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to create order" });
  }
});

router.put("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid order id" });

  const invalid = validateOrder(req.body);
  if (invalid) return res.status(400).json({ message: invalid });

  const { customer_name, product_name, status } = req.body;
  try {
    const result = await pool.query(
      `UPDATE orders
       SET customer_name = $1,
           product_name = $2,
           status = $3,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING *`,
      [customer_name.trim(), product_name.trim(), status, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Order not found" });
    }
    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to update order" });
  }
});

router.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid order id" });

  try {
    const result = await pool.query(
      "DELETE FROM orders WHERE id = $1 RETURNING *",
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Order not found" });
    }
    res.status(200).json({ message: "Order deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to delete order" });
  }
});

module.exports = router;
module.exports.validateOrder = validateOrder;
