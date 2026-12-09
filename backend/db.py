def restock_item(item_name: str, add_qty: int):
    with get_conn() as conn:
        item = conn.execute("SELECT * FROM inventory WHERE LOWER(name) LIKE LOWER(?)", (f"%{item_name}%",)).fetchone()
        if not item:
            return None
        new_stock = item["stock"] + add_qty
        conn.execute("UPDATE inventory SET stock = ? WHERE item_id = ?", (new_stock, item["item_id"]))
        return {"item": item["name"], "added": add_qty, "new_stock": new_stock}