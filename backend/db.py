def reset_demo_data():
    with get_conn() as conn:
        conn.execute("DELETE FROM invoices")
        conn.execute("DELETE FROM sales")
        conn.execute("DELETE FROM runs")
        conn.execute("DELETE FROM inventory")
        init_db()
        def get_recent_activity(limit: int = 10):
    with get_conn() as conn:
        rows = conn.execute("SELECT run_id, task, status FROM runs ORDER BY rowid DESC LIMIT ?", (limit,)).fetchall()
        return [dict(r) for r in rows]
        def get_dashboard_summary():
    with get_conn() as conn:
        inv_count = conn.execute("SELECT COUNT(*) FROM inventory").fetchone()[0]
        low_count = conn.execute("SELECT COUNT(*) FROM inventory WHERE stock <= reorder_level").fetchone()[0]
        inv_total = conn.execute("SELECT COUNT(*) FROM invoices").fetchone()[0]
        sales = conn.execute("SELECT COALESCE(SUM(revenue), 0) AS revenue, COALESCE(SUM(quantity), 0) AS units FROM sales").fetchone()
        return {"inventory_items": inv_count, "low_stock_items": low_count, "total_invoices": inv_total, "total_revenue": sales["revenue"], "units_sold": sales["units"]}