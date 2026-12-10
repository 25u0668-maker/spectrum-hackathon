
import json
from ai_engine.gemini_client import ask_gemini


def fallback_analysis(risks):

    if not risks:
        return {
            "agent": "business_analyst",
            "summary": "Business operations are stable. No major supply risks detected.",
            "overall_priority": "LOW",
            "total_risks": 0,
            "high_risks": 0,
            "medium_risks": 0,
            "recommendations": [
                "Continue regular inventory monitoring.",
                "Maintain communication with suppliers.",
                "Keep sufficient safety stock for important materials."
            ]
        }

    recommendations = []
    high_risks = 0
    medium_risks = 0

    for risk in risks:
        material = risk.get("material", "Unknown")
        shortage = risk.get("shortage", 0)
        severity = risk.get("severity", "LOW")
        days_remaining = risk.get("days_remaining", 0)
        supplier_delay = risk.get("supplier_delay", 0)

        if severity == "HIGH":
            high_risks += 1

            recommendations.append({
                "material": material,
                "priority": "HIGH",
                "business_impact": (
                    f"Potential shortage of {shortage} units of {material}. "
                    f"Stock duration: {days_remaining} days; "
                    f"supplier delay: {supplier_delay} days."
                ),
                "action": [
                    f"Arrange emergency procurement of {shortage} units.",
                    "Contact alternative suppliers immediately.",
                    "Prioritize existing stock for important orders."
                ]
            })

        else:
            medium_risks += 1

            recommendations.append({
                "material": material,
                "priority": "MEDIUM",
                "business_impact": "Potential supply disruption detected.",
                "action": [
                    "Monitor inventory regularly.",
                    "Confirm delivery schedules with suppliers.",
                    "Plan additional stock if demand increases."
                ]
            })

    overall_priority = "HIGH" if high_risks else "MEDIUM"

    summary = (
        f"{len(risks)} supply risk(s) detected. "
        "Immediate business attention is required."
        if high_risks
        else f"{len(risks)} potential supply risk(s) detected."
    )

    return {
        "agent": "business_analyst",
        "summary": summary,
        "overall_priority": overall_priority,
        "total_risks": len(risks),
        "high_risks": high_risks,
        "medium_risks": medium_risks,
        "recommendations": recommendations
    }


def analyze_business(risk_report, simulation_report=None):

    combined_risks = {}

    # Collect current risks
    for risk in risk_report.get("risks", []):
        material = risk.get("material", "Unknown")
        combined_risks[material] = dict(risk)

    # Include future risks from simulation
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
                        "shortage": shortage,
                        "days_remaining": result.get("days_remaining", 0),
                        "supplier_delay": result.get(
                            "simulated_supplier_delay", 0
                        )
                    }

    risks = list(combined_risks.values())

    if not risks:
        return fallback_analysis([])

    combined_report = {
        "risks": risks,
        "simulation": simulation_report
    }

    try:
        prompt = f"""
        You are BizPilot 360, a business intelligence analyst.

        Analyze this business risk and simulation data:
        {json.dumps(combined_report, indent=2)}

        Give practical recommendations to help the business.

        Return only valid JSON:
        {{
            "summary": "Short business summary",
            "recommendations": [
                "Action 1",
                "Action 2"
            ]
        }}

        Do not invent facts or quantities.
        """

        response = ask_gemini(prompt)
        result = json.loads(response.strip())

        if not isinstance(result.get("summary"), str):
            raise ValueError("Invalid summary")

        if not isinstance(result.get("recommendations"), list):
            raise ValueError("Invalid recommendations")

        return {
            "agent": "gemini_business_analyst",
            "summary": result["summary"],
            "overall_priority": (
                "HIGH" if any(
                    r.get("severity") == "HIGH" for r in risks
                ) else "MEDIUM"
            ),
            "total_risks": len(risks),
            "high_risks": sum(
                1 for r in risks if r.get("severity") == "HIGH"
            ),
            "medium_risks": sum(
                1 for r in risks if r.get("severity") != "HIGH"
            ),
            "recommendations": result["recommendations"]
        }

    except Exception as error:
        print("Gemini unavailable; using fallback:", error)
        return fallback_analysis(risks)
