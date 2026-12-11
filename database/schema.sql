CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    customer_name VARCHAR(100) NOT NULL,
    product_name VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (
        status IN ('pending', 'shipped', 'delivered')
    ),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Publish every change on the orders table to the "orders_changed" channel.
-- Any writer (the API, psql, a batch job) triggers a live update for clients.
CREATE OR REPLACE FUNCTION notify_orders_changed() RETURNS trigger AS $$
DECLARE
    row_id INTEGER;
BEGIN
    row_id := COALESCE(NEW.id, OLD.id);
    PERFORM pg_notify(
        'orders_changed',
        json_build_object('op', TG_OP, 'id', row_id)::text
    );
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS orders_changed ON orders;
CREATE TRIGGER orders_changed
AFTER INSERT OR UPDATE OR DELETE ON orders
FOR EACH ROW EXECUTE FUNCTION notify_orders_changed();
