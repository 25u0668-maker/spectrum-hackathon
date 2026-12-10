
def generate_recovery_plan(risk_report, simulation_report=None):

    risks = risk_report.get("risks", [])

    # Combine original and simulated risks
    combined_risks = {}

    for risk in risks:
        material = risk.get("material", "Unknown")
        combined_risks[material] = dict(risk)

    # Check simulation results
    if simulation_report:

        for result in simulation_report.get("results", []):

            material = result.get("material", "Unknown")
            severity = result.get("risk", "LOW")
            shortage = result.get("expected_shortage", 0)

            if severity == "HIGH":

                if material in combined_risks:

                    combined_risks[material]["severity"] = "HIGH"

                    combined_risks[material]["shortage"] = max(
                        combined_risks[material].get("shortage", 0),
                        shortage
                    )

                else:

                    combined_risks[material] = {
                        "material": material,
                        "severity": "HIGH",
                        "shortage": shortage
                    }

    recovery_actions = []

    for risk in combined_risks.values():

        material = risk.get("material", "Unknown")
        shortage = risk.get("shortage", 0)
        severity = risk.get("severity", "LOW")

        actions = []

        if severity == "HIGH":

            actions.append(
                "Contact alternative suppliers immediately."
            )

            actions.append(
                f"Arrange emergency procurement of {shortage} units of {material}."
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
