
def simulate_business_scenario(context, extra_delay=0, usage_increase=0):

    results = []

    inventory = context.get("inventory", [])
    suppliers = context.get("suppliers", [])

    for item in inventory:

        name = item["name"]
        stock = float(item["current_stock"])
        daily_usage = float(item["daily_usage"])

        if daily_usage <= 0:
            continue

        # Simulate increased material consumption
        new_daily_usage = daily_usage * (1 + usage_increase / 100)

        # Find matching supplier
        matching_suppliers = [
            supplier for supplier in suppliers
            if supplier.get("item", "").lower() == name.lower()
        ]

        delay = max(
            [float(s.get("delay_days", 0)) for s in matching_suppliers],
            default=0
        )

        # Simulate additional supplier delay
        simulated_delay = delay + extra_delay

        days_remaining = stock / new_daily_usage

        shortage = max(
            0,
            (simulated_delay * new_daily_usage) - stock
        )

        results.append({
            "material": name,
            "simulated_daily_usage": round(new_daily_usage, 2),
            "simulated_supplier_delay": simulated_delay,
            "days_remaining": round(days_remaining, 2),
            "expected_shortage": round(shortage, 2),
            "risk": "HIGH" if simulated_delay > days_remaining else "LOW"
        })

    return {
        "agent": "simulation_agent",
        "scenario": {
            "extra_supplier_delay": extra_delay,
            "usage_increase_percent": usage_increase
        },
        "results": results
    }
