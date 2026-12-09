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