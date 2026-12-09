
def generate_recovery_plan(risk_report):

    risks = risk_report.get("risks", [])
    recovery_actions = []

    for risk in risks:

        material = risk.get("material", "Unknown")
        shortage = risk.get("shortage", 0)
        severity = risk.get("severity", "LOW")

        actions = []

        if severity == "HIGH":
            actions.append(
                "Contact alternative suppliers immediately."
            )
            actions.append(
                "Arrange emergency procurement of "
                f"{shortage} units of {material}."
            )
            actions.append(
                "Prioritize existing stock for important orders."
            )

        else:
            actions.append(
                "Monitor stock and contact the supplier."
            )

        recovery_actions.append({
            "material": material,
            "severity": severity,
            "actions": actions
        })

    return {
        "agent": "recovery_agent",
        "total_recovery_plans": len(recovery_actions),
        "recovery_plans": recovery_actions
    }
