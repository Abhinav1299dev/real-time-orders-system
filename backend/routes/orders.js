const express = require("express");
const router = express.Router();
const pool = require("../db");

// ==========================================
// GET ALL ORDERS
// GET /orders
// ==========================================
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM orders ORDER BY id ASC"
        );

        res.status(200).json(result.rows);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch orders"
        });
    }
});

// ==========================================
// GET SINGLE ORDER
// GET /orders/:id
// ==========================================
router.get("/:id", async (req, res) => {

    const { id } = req.params;

    try {

        const result = await pool.query(
            "SELECT * FROM orders WHERE id = $1",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        res.status(200).json(result.rows[0]);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Database error"
        });

    }
});

// ==========================================
// CREATE ORDER
// POST /orders
// ==========================================
router.post("/", async (req, res) => {

    const {
        customer_name,
        product_name,
        status
    } = req.body;

    try {

        const result = await pool.query(
            
            `INSERT INTO orders
            (customer_name, product_name, status)
            VALUES ($1, $2, $3)
            RETURNING *`,
            [customer_name, product_name, status]
        ); 
        const io = req.app.get("io");

io.emit("ordersUpdated");

        res.status(201).json(result.rows[0]);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Failed to create order"
        });

    }

});

// ==========================================
// UPDATE ORDER
// PUT /orders/:id
// ==========================================
router.put("/:id", async (req, res) => {

    const { id } = req.params;

    const {
        customer_name,
        product_name,
        status
    } = req.body;

    try {

        const result = await pool.query(
            `UPDATE orders
             SET customer_name = $1,
                 product_name = $2,
                 status = $3,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $4
             RETURNING *`,
            [
                customer_name,
                product_name,
                status,
                id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

const io = req.app.get("io");
io.emit("ordersUpdated");

res.status(200).json(result.rows[0]);

        res.status(200).json(result.rows[0]);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Failed to update order"
        });

    }

});

// ==========================================
// DELETE ORDER
// DELETE /orders/:id
// ==========================================
router.delete("/:id", async (req, res) => {

    const { id } = req.params;

    try {

        const result = await pool.query(
            `DELETE FROM orders
             WHERE id = $1
             RETURNING *`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Order not found"
            });
        }
        const io = req.app.get("io");
io.emit("ordersUpdated");

res.status(200).json({
    message: "Order deleted successfully"
});


        res.status(200).json({
            message: "Order deleted successfully"
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Failed to delete order"
        });

    }

});

module.exports = router;