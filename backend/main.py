elif "restock" in task_lower or "add stock" in task_lower or "reorder" in task_lower:
        item_name = req.context.get("item_name", "Sunflower Oil")
        add_qty = int(req.context.get("quantity", 10))
        updated = restock_item(item_name, add_qty)
        steps = [
            {"step": 1, "agent": "supplier_agent", "message": f"Restocked {add_qty} units of {item_name}", "output": updated or {}},
            {"step": 2, "agent": "inventory_agent", "message": "Updated inventory table in SQLite", "output": {}},
        ]
        result = {"summary": f"Restocked {updated['item']} -> new stock: {updated['new_stock']}" if updated else "Item not found in inventory", "restock": updated}