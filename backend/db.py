import sqlite3
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DB_PATH = Path(__file__).resolve().parent / "business.db"


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db():
    with get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS runs (
                run_id TEXT PRIMARY KEY,
                task TEXT NOT NULL,
                status TEXT NOT NULL,
                steps_json TEXT NOT NULL,
                result_json TEXT NOT NULL,
                created_at TEXT
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS inventory (
                sku TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                price REAL NOT NULL,
                stock INTEGER NOT NULL,
                reorder_level INTEGER NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS invoices (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer TEXT NOT NULL,
                sku TEXT NOT NULL,
                quantity INTEGER NOT NULL,
                total REAL NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sales (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                sku TEXT NOT NULL,
                quantity INTEGER NOT NULL,
                revenue REAL NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS recovery_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                sku TEXT NOT NULL,
                item_name TEXT NOT NULL,
                quantity_added INTEGER NOT NULL,
                previous_stock INTEGER NOT NULL,
                new_stock INTEGER NOT NULL,
                customer_message TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'approved',
                created_at TEXT NOT NULL
            )
            """
        )

        existing = conn.execute("SELECT COUNT(*) FROM inventory").fetchone()[0]
        if existing == 0:
            seed_items = [
                ("SKU-101", "Organic Arabica Coffee (500g)", 14.50, 25, 8),
                ("SKU-102", "Ceramic Pour-Over Dripper", 28.00, 6, 5),
                ("SKU-103", "Unbleached Paper Filters (100ct)", 6.50, 3, 10),
                ("SKU-104", "Stainless Gooseneck Kettle", 65.00, 12, 4),
                ("SKU-105", "Reusable Insulated Tumbler", 22.00, 4, 6),
            ]
            conn.executemany(
                "INSERT INTO inventory (sku, name, price, stock, reorder_level) VALUES (?, ?, ?, ?, ?)",
                seed_items,
            )
        conn.commit()


def save_run(run_id: str, task: str, status: str, steps: list[Any], result: dict[str, Any]):
    now = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO runs (run_id, task, status, steps_json, result_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (run_id, task, status, json.dumps(steps), json.dumps(result), now),
        )
        conn.commit()


def _format_run(row) -> dict[str, Any]:
    return {
        "run_id": row["run_id"],
        "task": row["task"],
        "status": row["status"],
        "steps": json.loads(row["steps_json"]),
        "result": json.loads(row["result_json"]),
    }


def get_run(run_id: str):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM runs WHERE run_id = ?", (run_id,)).fetchone()
        return _format_run(row) if row else None


def list_runs():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM runs ORDER BY rowid DESC").fetchall()
        return [_format_run(r) for r in rows]


def get_inventory():
    with get_conn() as conn:
        rows = conn.execute("SELECT sku, name, price, stock, reorder_level FROM inventory ORDER BY sku").fetchall()
        return [dict(r) for r in rows]


def get_invoices():
    with get_conn() as conn:
        rows = conn.execute("SELECT id, customer, sku, quantity, total FROM invoices ORDER BY id DESC").fetchall()
        return [dict(r) for r in rows]


def get_sales():
    with get_conn() as conn:
        rows = conn.execute("SELECT id, sku, quantity, revenue FROM sales ORDER BY id DESC").fetchall()
        return [dict(r) for r in rows]


def create_invoice(customer: str, sku: str, quantity: int):
    with get_conn() as conn:
        item = conn.execute(
            "SELECT sku, name, price, stock FROM inventory WHERE sku = ?",
            (sku,),
        ).fetchone()
        if not item:
            return None

        current_stock = int(item["stock"])
        if current_stock < quantity:
            return None

        unit_price = float(item["price"])
        total = round(unit_price * quantity, 2)
        new_stock = current_stock - quantity

        conn.execute(
            "UPDATE inventory SET stock = ? WHERE sku = ?",
            (new_stock, sku),
        )
        cur = conn.execute(
            "INSERT INTO invoices (customer, sku, quantity, total) VALUES (?, ?, ?, ?)",
            (customer, sku, quantity, total),
        )
        conn.execute(
            "INSERT INTO sales (sku, quantity, revenue) VALUES (?, ?, ?)",
            (sku, quantity, total),
        )
        new_id = cur.lastrowid
        row = conn.execute(
            "SELECT id, customer, sku, quantity, total FROM invoices WHERE id = ?",
            (new_id,),
        ).fetchone()
        conn.commit()
        return dict(row)


def record_sale(sku: str, quantity: int):
    with get_conn() as conn:
        item = conn.execute("SELECT price, stock FROM inventory WHERE sku = ?", (sku,)).fetchone()
        if not item:
            return None
        unit_price = float(item["price"])
        revenue = round(unit_price * quantity, 2)
        conn.execute(
            "INSERT INTO sales (sku, quantity, revenue) VALUES (?, ?, ?)",
            (sku, quantity, revenue),
        )
        new_stock = max(0, int(item["stock"]) - quantity)
        conn.execute("UPDATE inventory SET stock = ? WHERE sku = ?", (new_stock, sku))
        conn.commit()
        return {"sku": sku, "quantity": quantity, "revenue": revenue, "new_stock": new_stock}


def restock_item(sku: str, quantity: int):
    with get_conn() as conn:
        existing = conn.execute(
            "SELECT sku, name, price, stock, reorder_level FROM inventory WHERE sku = ?",
            (sku,),
        ).fetchone()
        if not existing:
            return None
        new_stock = int(existing["stock"]) + quantity
        conn.execute("UPDATE inventory SET stock = ? WHERE sku = ?", (new_stock, sku))
        row = conn.execute(
            "SELECT sku, name, price, stock, reorder_level FROM inventory WHERE sku = ?",
            (sku,),
        ).fetchone()
        conn.commit()
        return dict(row) if row else None


def log_recovery_action(
    sku: str,
    item_name: str,
    quantity_added: int,
    previous_stock: int,
    new_stock: int,
    customer_message: str = "",
) -> dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO recovery_logs (
                sku, item_name, quantity_added, previous_stock, new_stock, customer_message, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, 'approved', ?)
            """,
            (sku, item_name, quantity_added, previous_stock, new_stock, customer_message, now),
        )
        conn.commit()
        return {
            "id": cur.lastrowid,
            "sku": sku,
            "item_name": item_name,
            "quantity_added": quantity_added,
            "previous_stock": previous_stock,
            "new_stock": new_stock,
            "customer_message": customer_message,
            "status": "approved",
            "created_at": now,
        }


def get_recovery_logs(limit: int = 20) -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT id, sku, item_name, quantity_added, previous_stock, new_stock, customer_message, status, created_at
            FROM recovery_logs
            ORDER BY id DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
        return [dict(r) for r in rows]


def reset_demo_data():
    with get_conn() as conn:
        conn.execute("DELETE FROM recovery_logs")
        conn.execute("DELETE FROM invoices")
        conn.execute("DELETE FROM sales")
        conn.execute("DELETE FROM runs")
        conn.execute("DELETE FROM inventory")
        conn.commit()
    init_db()


def get_recent_activity(limit: int = 10):
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT run_id, task, status FROM runs ORDER BY rowid DESC LIMIT ?",
            (limit,),
        ).fetchall()
        return [dict(r) for r in rows]


def get_dashboard_summary():
    with get_conn() as conn:
        inv_count = conn.execute("SELECT COUNT(*) FROM inventory").fetchone()[0]
        low_count = conn.execute("SELECT COUNT(*) FROM inventory WHERE stock <= reorder_level").fetchone()[0]
        inv_total = conn.execute("SELECT COUNT(*) FROM invoices").fetchone()[0]
        sales = conn.execute(
            "SELECT COALESCE(SUM(revenue), 0) AS revenue, COALESCE(SUM(quantity), 0) AS units FROM sales"
        ).fetchone()
        return {
            "inventory_items": inv_count,
            "low_stock_items": low_count,
            "total_invoices": inv_total,
            "total_revenue": sales["revenue"],
            "units_sold": sales["units"],
        }


def get_low_stock_items():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT sku, name, stock, reorder_level FROM inventory WHERE stock <= reorder_level ORDER BY stock ASC"
        ).fetchall()
        return [dict(r) for r in rows]
