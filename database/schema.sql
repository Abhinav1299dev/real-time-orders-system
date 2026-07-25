CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    customer_name VARCHAR(100) NOT NULL,
    product_name VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (
        status IN ('pending', 'shipped', 'delivered')
    ),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
