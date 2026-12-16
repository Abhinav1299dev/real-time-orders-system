# Real-Time Orders System

[![CI](https://github.com/Abhinav1299dev/real-time-orders-system/actions/workflows/ci.yml/badge.svg)](https://github.com/Abhinav1299dev/real-time-orders-system/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?logo=socketdotio)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Live order tracking with **no polling**. Every change to the `orders` table, whether it comes from the API, `psql` or a batch job, is published by a **Postgres trigger** with `NOTIFY`, picked up by the backend with `LISTEN`, and pushed to every browser over **Socket.IO**.

## Why it's built this way

Most "real-time" demos emit a WebSocket event from the API handler. That misses any write that doesn't go through that handler. Here the **database is the source of truth for change events**:

- **One trigger covers every writer.** Inserts, updates and deletes from any client reach the UI.
- **No polling.** Clients refetch only when something actually changed.
- **Small payloads.** NOTIFY carries just `{ op, id }`, well under Postgres's 8 KB limit.

## Architecture

```mermaid
flowchart LR
    B[Browser<br/>HTML/CSS/JS] -- REST --> A[Express API]
    A -- SQL --> P[(PostgreSQL)]
    X[psql / jobs] -- SQL --> P
    P -- "trigger → pg_notify('orders_changed')" --> L[Listener<br/>dedicated pg connection]
    L -- "ordersUpdated {op, id}" --> S[Socket.IO]
    S -- push --> B
```

| Part | File | Role |
|---|---|---|
| Trigger | [`database/schema.sql`](database/schema.sql) | `AFTER INSERT/UPDATE/DELETE` trigger calls `pg_notify` |
| Listener | [`backend/listener.js`](backend/listener.js) | Holds one `LISTEN orders_changed` connection, reconnects on failure |
| API | [`backend/routes/orders.js`](backend/routes/orders.js) | CRUD with input validation and parameterised SQL |
| Client | [`client/`](client) | Table that refreshes on each `ordersUpdated` event |

## Run it

**With Docker (one command):**

```bash
docker compose up --build
```

Then open http://localhost:8080. The API runs on http://localhost:4000.

To watch a live update, change a row from outside the API and the open page refreshes on its own:

```bash
docker compose exec db psql -U postgres -d realtime_orders \
  -c "UPDATE orders SET status = 'shipped' WHERE id = 1;"
```

**Without Docker:**

```bash
psql -U postgres -c "CREATE DATABASE realtime_orders;"
psql -U postgres -d realtime_orders -f database/schema.sql
cd backend
cp .env.example .env   # then set your DB password
npm install
npm start
```

Open `client/index.html` in the browser.

## API

| Method | Path | Body | Responses |
|---|---|---|---|
| `GET` | `/orders` | | `200` list |
| `GET` | `/orders/:id` | | `200`, `400` bad id, `404` |
| `POST` | `/orders` | `customer_name`, `product_name`, `status` | `201`, `400` invalid |
| `PUT` | `/orders/:id` | same as POST | `200`, `400`, `404` |
| `DELETE` | `/orders/:id` | | `200`, `400`, `404` |
| `GET` | `/health` | | `200`, `503` if the database is down |

`status` is one of `pending`, `shipped`, `delivered`.

## Tests

```bash
cd backend
npm test                    # 14 unit tests; database and pg client mocked
npm run test:integration    # needs Postgres; proves API and psql writes reach clients
```

CI runs both on every push, with a real Postgres 16 service for the integration suite. The `test:integration` script sets `RUN_DB_TESTS=1` with POSIX shell syntax, which `cmd.exe` does not understand; on Windows, set that variable yourself and run `npx jest --runInBand tests/realtime.int.test.js`.

## Limitations

- No authentication or authorization on the API or the socket.
- The client hard-codes `http://localhost:4000` for the API and Socket.IO.
- Every event triggers a full `GET /orders` refetch. That is fine for a small table but would need paging or row-level patching for a large one.
- Postgres does not queue `NOTIFY` for a listener that is disconnected, so changes made while the listener is reconnecting are not pushed. Clients catch up on the next change or a page reload.

## License

[MIT](LICENSE)
