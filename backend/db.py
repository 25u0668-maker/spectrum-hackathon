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