# 🚚 Real-Time Orders System

A real-time order tracking system built with **Node.js, Express.js, PostgreSQL, and Socket.IO**. The system demonstrates event-driven communication between the database, backend, and client to deliver live order status updates without requiring continuous page refreshes.

## 📌 Overview

The Real-Time Orders System simulates an order management workflow where users can create and track orders while receiving live updates whenever an order's status changes.

Instead of repeatedly polling the server for changes, the application uses **PostgreSQL LISTEN/NOTIFY** to detect database events and **Socket.IO** to push updates to connected clients in real time.

## ✨ Features

- 📦 Create and manage orders
- 🔄 Real-time order status updates
- ⚡ Event-driven backend architecture
- 🔌 WebSocket communication using Socket.IO
- 🗄️ PostgreSQL database integration
- 📡 PostgreSQL LISTEN/NOTIFY for database events
- 🌐 REST API for order operations
- 💻 Simple client interface for tracking orders

## 🏗️ Architecture

```text
┌──────────────┐
│    Client    │
│ HTML/CSS/JS  │
└──────┬───────┘
       │
       │ REST API / Socket.IO
       ▼
┌────────────────────┐
│  Node.js + Express │
│      Backend       │
└─────────┬──────────┘
          │
          │ SQL
          ▼
┌────────────────────┐
│     PostgreSQL     │
│      Database      │
└─────────┬──────────┘
          │
          │ LISTEN / NOTIFY
          ▼
┌────────────────────┐
│  Event Processing  │
│     Backend        │
└─────────┬──────────┘
          │
          │ Socket.IO
          ▼
┌────────────────────┐
│ Connected Clients   │
│ Live Order Updates  │
└────────────────────┘
