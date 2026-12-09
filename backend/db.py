def reset_demo_data():
    with get_conn() as conn:
        conn.execute("DELETE FROM invoices")
        conn.execute("DELETE FROM sales")
        conn.execute("DELETE FROM runs")
        conn.execute("DELETE FROM inventory")
        init_db()