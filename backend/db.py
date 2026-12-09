import json
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent / "hackathon.db"


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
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
                result_json TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS inventory (
                item_id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE NOT NULL,
                stock INTEGER NOT NULL,
                unit_price REAL NOT NULL,
                reorder_level INTEGER NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS invoices (
                invoice_id TEXT PRIMARY KEY,
                customer_name TEXT NOT NULL,
                items_json TEXT NOT NULL,
                total_amount REAL NOT NULL,
                status TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sales (
                sale_id INTEGER PRIMARY KEY AUTOINCREMENT,
                item_name TEXT NOT NULL,
                quantity INTEGER NOT NULL,
                revenue REAL NOT NULL
            )
            """
        )

        count = conn.execute("SELECT COUNT(*) FROM inventory").fetchone()[0]
        if count == 0:
            seed_items = [
                ("Basmati Rice (25kg)", 12, 1450.0, 5),
                ("Sunflower Oil (1L)", 4, 145.0, 10),
                ("Toor Dal (1kg)", 28, 160.0, 8),
                ("Sugar (5kg)", 3, 230.0, 6),
                ("Tea Powder (500g)", 19, 210.0, 5),
            ]
            conn.executemany(
                "INSERT INTO inventory (name, stock, unit_price, reorder_level) VALUES (?, ?, ?, ?)",
                seed_items,
            )


def save_run(run_id: str, task: str, status: str, steps: list, result: dict):
    with get_conn() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO runs (run_id, task, status, steps_json, result_json)
            VALUES (?, ?, ?, ?, ?)
            """,
            (run_id, task, status, json.dumps(steps), json.dumps(result)),
        )


def get_run(run_id: str):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM runs WHERE run_id = ?", (run_id,)).fetchone()
        if not row:
            return None
        return {
            "run_id": row["run_id"],
            "task": row["task"],
            "status": row["status"],
            "steps": json.loads(row["steps_json"]),
            "result": json.loads(row["result_json"]),
        }


def list_runs():
    with get_conn() as conn:
        rows = conn.execute("SELECT run_id, task, status FROM runs ORDER BY rowid DESC").fetchall()
        return [dict(r) for r in rows]


def get_inventory():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM inventory ORDER BY item_id").fetchall()
        return [dict(r) for r in rows]


def get_low_stock():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM inventory WHERE stock <= reorder_level").fetchall()
        return [dict(r) for r in rows]


def get_invoices():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM invoices ORDER BY rowid DESC").fetchall()
        result = []
        for r in rows:
            item = dict(r)
            item["items"] = json.loads(item.pop("items_json"))
            result.append(item)
        return result


def get_sales_summary():
    with get_conn() as conn:
        row = conn.execute(
            "SELECT COALESCE(SUM(revenue), 0) AS total_revenue, COALESCE(SUM(quantity), 0) AS units_sold FROM sales"
        ).fetchone()
        return dict(row)


def create_invoice(invoice_id: str, customer_name: str, item_name: str, quantity: int):
    with get_conn() as conn:
        item = conn.execute("SELECT * FROM inventory WHERE LOWER(name) LIKE LOWER(?)", (f"%{item_name}%",)).fetchone()
        if not item:
            return None
        total_amount = item["unit_price"] * quantity
        new_stock = max(0, item["stock"] - quantity)
        conn.execute("UPDATE inventory SET stock = ? WHERE item_id = ?", (new_stock, item["item_id"]))
        conn.execute("INSERT INTO sales (item_name, quantity, revenue) VALUES (?, ?, ?)", (item["name"], quantity, total_amount))
        items = [{"name": item["name"], "qty": quantity, "price": item["unit_price"]}]
        conn.execute("INSERT INTO invoices (invoice_id, customer_name, items_json, total_amount, status) VALUES (?, ?, ?, ?, ?)", (invoice_id, customer_name, json.dumps(items), total_amount, "paid"))
        return {"invoice_id": invoice_id, "customer_name": customer_name, "item": item["name"], "quantity": quantity, "total_amount": total_amount, "remaining_stock": new_stock}


def get_pending_invoice_summary():
    with get_conn() as conn:
        rows = conn.execute("SELECT invoice_id, customer_name, total_amount, status FROM invoices").fetchall()
        return [dict(r) for r in rows]