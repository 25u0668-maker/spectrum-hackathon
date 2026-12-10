
from ai_engine.risk_agent import analyze_business_risks
from ai_engine.analyst_agent import analyze_business
from ai_engine.simulation_agent import simulate_business_scenario
from ai_engine.recovery_agent import generate_recovery_plan


def run_business_analysis(
    context,
    extra_delay=0,
    usage_increase=0
):

    # Step 1: Detect current business risks
    risk_report = analyze_business_risks(context)

    # Step 2: Simulate future business conditions
    simulation_report = simulate_business_scenario(
        context,
        extra_delay=extra_delay,
        usage_increase=usage_increase
    )

    # Step 3: Generate business insights using current + simulated risks
    analyst_report = analyze_business(risk_report, simulation_report)

    # Step 4: Generate recovery actions using current + simulated risks
    recovery_report = generate_recovery_plan(risk_report, simulation_report)

    # Combine all agent outputs
    return {
        "project": "BizPilot 360",
        "risk_analysis": risk_report,
        "business_analysis": analyst_report,
        "simulation": simulation_report,
        "recovery_plan": recovery_report
    }
