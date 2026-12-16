const API = "http://localhost:4000/orders";

// Connect to Socket.IO
const socket = io("http://localhost:4000");

// Debug
socket.on("connect", () => {
    console.log("Connected:", socket.id);
});

socket.on("disconnect", () => {
    console.log("Disconnected");
});

socket.on("connect_error", (err) => {
    console.error("Connection Error:", err.message);
});

// Load Orders
async function loadOrders() {

    try {

        const response = await fetch(API);

        if (!response.ok) {
            throw new Error(`GET /orders failed with ${response.status}`);
        }

        const orders = await response.json();

        const tbody = document.querySelector("#ordersTable tbody");

        tbody.innerHTML = "";

        orders.forEach(order => {

            // Build cells with textContent so order data can never inject HTML.
            const row = document.createElement("tr");
            [
                order.id,
                order.customer_name,
                order.product_name,
                order.status,
                new Date(order.updated_at).toLocaleString()
            ].forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });
            tbody.appendChild(row);

        });

    } catch (err) {

        console.error(err);

    }

}

// Initial Load
loadOrders();

// Listen for updates
socket.on("ordersUpdated", () => {

    console.log("Orders updated");

    loadOrders();

});