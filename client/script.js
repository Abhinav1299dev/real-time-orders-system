const API = "http://localhost:4000/orders";

// Connect to Socket.IO
const socket = io("http://localhost:4000");

// Debug
socket.on("connect", () => {
    console.log("✅ Connected:", socket.id);
});

socket.on("disconnect", () => {
    console.log("❌ Disconnected");
});

socket.on("connect_error", (err) => {
    console.error("Connection Error:", err.message);
});

// Load Orders
async function loadOrders() {

    try {

        const response = await fetch(API);

        const orders = await response.json();

        const tbody = document.querySelector("#ordersTable tbody");

        tbody.innerHTML = "";

        orders.forEach(order => {

            tbody.innerHTML += `
                <tr>
                    <td>${order.id}</td>
                    <td>${order.customer_name}</td>
                    <td>${order.product_name}</td>
                    <td>${order.status}</td>
                    <td>${new Date(order.updated_at).toLocaleString()}</td>
                </tr>
            `;

        });

    } catch (err) {

        console.error(err);

    }

}

// Initial Load
loadOrders();

// Listen for updates
socket.on("ordersUpdated", () => {

    console.log("📢 Orders Updated");

    loadOrders();

});