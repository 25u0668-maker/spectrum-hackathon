
from ai_engine.risk_agent import analyze_business_risks
from ai_engine.analyst_agent import analyze_business
from ai_engine.simulation_agent import simulate_business_scenario
from ai_engine.recovery_agent import generate_recovery_plan
from ai_engine.coordinator import run_business_analysis


# ==========================================
# TEST 1: COMPLETE BIZPILOT 360 SYSTEM
# ==========================================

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

print("\n===== BIZPILOT 360 COMPLETE SYSTEM =====")

final_report = run_business_analysis(
    business_context,
    extra_delay=3,
    usage_increase=20
)

print(final_report)


# ==========================================
# TEST 2: INDIVIDUAL AGENT SCENARIOS
# ==========================================

test_cases = [
    {
        "name": "NORMAL BUSINESS",
        "context": {
            "inventory": [
                {
                    "name": "PVC Resin",
                    "current_stock": 2000,
                    "daily_usage": 100
                }
            ],
            "suppliers": [
                {
                    "item": "PVC Resin",
                    "delay_days": 2
                }
            ]
        },
        "extra_delay": 0,
        "usage_increase": 0
    },

    {
        "name": "CRITICAL SHORTAGE",
        "context": {
            "inventory": [
                {
                    "name": "PVC Resin",
                    "current_stock": 100,
                    "daily_usage": 100
                }
            ],
            "suppliers": [
                {
                    "item": "PVC Resin",
                    "delay_days": 7
                }
            ]
        },
        "extra_delay": 2,
        "usage_increase": 20
    },

    {
        "name": "SUDDEN DEMAND INCREASE",
        "context": {
            "inventory": [
                {
                    "name": "HDPE Granules",
                    "current_stock": 500,
                    "daily_usage": 100
                }
            ],
            "suppliers": [
                {
                    "item": "HDPE Granules",
                    "delay_days": 3
                }
            ]
        },
        "extra_delay": 2,
        "usage_increase": 80
    }
]


# ==========================================
# RUN ALL THREE SCENARIOS
# ==========================================

for case in test_cases:

    print("\n====================================")
    print("SCENARIO:", case["name"])
    print("====================================")

    risk = analyze_business_risks(case["context"])

    simulation = simulate_business_scenario(
        case["context"],
        extra_delay=case["extra_delay"],
        usage_increase=case["usage_increase"]
    )

    analysis = analyze_business(risk, simulation)

    recovery = generate_recovery_plan(risk, simulation)

    print("\nRisk:", risk)
    print("\nSimulation:", simulation)
    print("\nBusiness Analysis:", analysis)
    print("\nRecovery:", recovery)


print("\n====================================")
print("ALL BIZPILOT 360 TESTS COMPLETED")
print("====================================")
