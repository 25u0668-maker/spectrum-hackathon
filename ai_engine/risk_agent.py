
def analyze_business_risks(context):

    risks = []

    inventory_items = context.get("inventory", [])
    suppliers = context.get("suppliers", [])

    for item in inventory_items:

        name = item["name"]
        stock = float(item["current_stock"])
        daily_usage = float(item["daily_usage"])

        if daily_usage <= 0:
            continue

        days_remaining = stock / daily_usage

        matching_suppliers = [
            s for s in suppliers
            if s.get("item", "").lower() == name.lower()
        ]

        delay_days = max(
            [float(s.get("delay_days", 0))
             for s in matching_suppliers],
            default=0
        )

        shortage = max(
            0,
            (delay_days * daily_usage) - stock
        )

        if delay_days > days_remaining:

            risks.append({
                "material": name,
                "severity": "HIGH",
                "days_remaining": round(days_remaining, 2),
                "supplier_delay": delay_days,
                "shortage": round(shortage, 2),
                "explanation": (
                    f"{name} stock will last "
                    f"{days_remaining:.2f} days, but "
                    f"supplier delivery is delayed "
                    f"by {delay_days} days."
                )
            })

    return {
        "agent": "risk_detection_agent",
        "total_risks": len(risks),
        "risk_level": (
            "HIGH" if risks else "LOW"
        ),
        "risks": risks
    }
