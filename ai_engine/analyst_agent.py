
import json
from ai_engine.gemini_client import ask_gemini


def fallback_analysis(risks):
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
        "summary": f"{len(risks)} supply risk(s) detected. Immediate attention is required.",
        "recommendations": recommendations
    }


def analyze_business(risk_report):
    risks = risk_report.get("risks", [])

    if not risks:
        return fallback_analysis(risks)

    try:
        prompt = f"""
        You are BizPilot 360, a business intelligence analyst.

        Analyze this business risk data:
        {json.dumps(risk_report, indent=2)}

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
            "recommendations": result["recommendations"]
        }

    except Exception as error:
        print("Gemini unavailable; using fallback:", error)
        return fallback_analysis(risks)
