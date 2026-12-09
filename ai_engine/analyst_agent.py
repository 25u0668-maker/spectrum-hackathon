
def analyze_business(risk_report):

    risks = risk_report.get("risks", [])

    if not risks:
        return {
            "agent": "business_analyst",
            "summary": "No major supply risks detected.",
            "recommendations": [
                "Continue monitoring inventory.",
                "Maintain regular supplier communication."
            ]
        }

    recommendations = []

    for risk in risks:
        material = risk.get("material", "Unknown")
        shortage = risk.get("shortage", 0)

        recommendations.append(
            f"Arrange {shortage} units of {material} "
            "or contact an alternative supplier."
        )

    return {
        "agent": "business_analyst",
        "summary": (
            f"{len(risks)} supply risk(s) detected. "
            "Immediate attention is required."
        ),
        "recommendations": recommendations
    }
