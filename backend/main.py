elif "invoice" in task_lower or "bill" in task_lower:
        inv_id = f"INV-{uuid.uuid4().hex[:5].upper()}"
        customer = req.context.get("customer_name", "Walk-in Customer")
        item_name = req.context.get("item_name", "Basmati Rice")
        qty = int(req.context.get("quantity", 1))
        inv = create_invoice(inv_id, customer, item_name, qty)
        steps = [
            {"step": 1, "agent": "billing_agent", "message": f"Created invoice {inv_id} for {customer}", "output": inv or {}},
            {"step": 2, "agent": "inventory_agent", "message": f"Updated stock for {item_name}", "output": {}},
        ]
        result = {"summary": f"Generated {inv_id} for ₹{inv['total_amount']}" if inv else "Item not found in inventory", "invoice": inv}