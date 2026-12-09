
from ai_engine.risk_agent import analyze_business_risks
from ai_engine.analyst_agent import analyze_business
from ai_engine.simulation_agent import simulate_business_scenario

business_context = {
    "inventory": [
        {
            "name": "PVC Resin",
            "current_stock": 500,
            "daily_usage": 150
        },
        {
            "name": "HDPE Granules",
            "current_stock": 1200,
            "daily_usage": 100
        }
    ],
    "suppliers": [
        {
            "name": "ABC Raw Materials",
            "item": "PVC Resin",
            "delay_days": 5
        },
        {
            "name": "XYZ Polymers",
            "item": "HDPE Granules",
            "delay_days": 2
        }
    ]
}

result = analyze_business_risks(business_context)

print("\n===== BIZPILOT 360 RISK REPORT =====")
print(result)
analysis = analyze_business(result)

print("\n===== BIZPILOT 360 BUSINESS ANALYSIS =====")
print(analysis)

simulation = simulate_business_scenario(
    business_context,
    extra_delay=3,
    usage_increase=20
)

print("\n===== BIZPILOT 360 SIMULATION REPORT =====")
print(simulation)

from ai_engine.coordinator import run_business_analysis

print("\n===== BIZPILOT 360 COMPLETE SYSTEM =====")

final_report = run_business_analysis(
    business_context,
    extra_delay=3,
    usage_increase=20
)

print(final_report)
