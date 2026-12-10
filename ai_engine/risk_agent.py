
def analyze_business_risks(context):

    risks = []

    inventory_items = context.get("inventory", [])
    suppliers = context.get("suppliers", [])

    # Simulation scenario settings
    extra_delay = float(context.get("extra_delay", 1))
    usage_increase = float(context.get("usage_increase", 15))

    for item in inventory_items:

        name = item["name"]
        stock = float(item["current_stock"])
        daily_usage = float(item["daily_usage"])

        if daily_usage <= 0:
            continue

        # Apply simulated demand increase
        simulated_usage = daily_usage * (1 + usage_increase / 100)

        days_remaining = stock / simulated_usage

        matching_suppliers = [
            s for s in suppliers
            if s.get("item", "").lower() == name.lower()
        ]

        delay_days = max(
            [
                float(s.get("delay_days", 0))
                for s in matching_suppliers
            ],
            default=0
        )

        # Apply additional supplier delay
        simulated_delay = delay_days + extra_delay

        shortage = max(
            0,
            (simulated_delay * simulated_usage) - stock
        )

        if simulated_delay > days_remaining:

            risks.append({
                "material": name,
                "severity": "HIGH",
                "days_remaining": round(days_remaining, 2),
                "supplier_delay": round(simulated_delay, 2),
                "shortage": round(shortage, 2),
                "explanation": (
                    f"{name} stock will last "
                    f"{days_remaining:.2f} days under "
                    f"simulated demand, but supplier "
                    f"delivery may take "
                    f"{simulated_delay:.2f} days."
                )
            })

    return {
        "agent": "risk_detection_agent",
        "total_risks": len(risks),
        "risk_level": "HIGH" if risks else "LOW",
        "risks": risks
    }
