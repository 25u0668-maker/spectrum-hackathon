from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Any
from pathlib import Path
import sys
import uuid

# Allow importing `ai_engine` from the repository root
REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from db import (
    init_db,
    save_run,
    get_run,
    list_runs,
    get_inventory,
    get_invoices,
    get_sales,
    create_invoice,
    record_sale,
    restock_item,
    reset_demo_data,
    get_recent_activity,
    get_dashboard_summary,
    get_low_stock_items,
)

app = FastAPI(title="SA03 Agentic AI for Small Business Management")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RunRequest(BaseModel):
    task: str
    context: dict[str, Any] = {}


class InvoiceRequest(BaseModel):
    customer: str
    sku: str
    quantity: int = Field(..., gt=0)


class RestockRequest(BaseModel):
    sku: str
    quantity: int = Field(..., gt=0)


@app.on_event("startup")
def on_startup():
    init_db()


def _normalize_inventory(raw_items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    normalized: list[dict[str, Any]] = []
    for item in raw_items or []:
        name = item.get("name") or item.get("item") or item.get("sku") or "Unknown Item"
        stock = item.get("current_stock")
        if stock is None:
            stock = item.get("stock", item.get("quantity", 0))
        daily_usage = item.get("daily_usage")
        if daily_usage is None:
            daily_usage = item.get("avg_daily_usage", item.get("usage", 2))
        normalized.append({
            **item,
            "name": name,
            "current_stock": float(stock or 0),
            "daily_usage": float(daily_usage or 0),
        })
    return normalized


def build_agent_context(req_context: dict[str, Any], task: str) -> dict[str, Any]:
    db_inventory = _normalize_inventory(get_inventory())
    ctx_inventory = _normalize_inventory(req_context.get("inventory", [])) if req_context else []
    inventory = ctx_inventory if ctx_inventory else db_inventory

    suppliers = (req_context or {}).get("suppliers") or [
        {"item": inv["name"], "delay_days": 2} for inv in inventory
    ]

    merged: dict[str, Any] = {
        "task": task,
        "dashboard": get_dashboard_summary(),
        "inventory": inventory,
        "suppliers": suppliers,
        "low_stock_alerts": get_low_stock_items(),
        "invoices": get_invoices(),
        "sales": get_sales(),
    }
    if req_context:
        merged.update(req_context)
        merged["inventory"] = inventory
        merged["suppliers"] = suppliers
    return merged


def run_external_agent(task: str, context: dict[str, Any]) -> dict[str, Any] | None:
    try:
        from ai_engine.risk_agent import analyze_business_risks
        from ai_engine.analyst_agent import analyze_business
        from ai_engine.simulation_agent import simulate_business_scenario
        from ai_engine.recovery_agent import generate_recovery_plan
    except ImportError:
        return None

    agent_ctx = build_agent_context(context, task)

    risk_out = analyze_business_risks(agent_ctx)
    analyst_out = analyze_business(risk_out)
    sim_out = simulate_business_scenario(
        agent_ctx,
        extra_delay=float((context or {}).get("extra_delay", 1)),
        usage_increase=float((context or {}).get("usage_increase", 15)),
    )
    recovery_out = generate_recovery_plan(risk_out)

    steps = [
        f"Risk Detection Agent found {risk_out.get('total_risks', 0)} risk(s) (level: {risk_out.get('risk_level', 'LOW')})",
        f"Business Analyst generated summary: {analyst_out.get('summary', 'Analysis complete')}",
        "Simulation Agent modeled demand and supplier delay scenario",
        f"Recovery Agent prepared {recovery_out.get('total_recovery_plans', 0)} recovery plan(s)",
    ]

    result: dict[str, Any] = {
        "summary": analyst_out.get("summary", f"Completed analysis for: {task}"),
        "risk_detection": risk_out,
        "business_analyst": analyst_out,
        "simulation": sim_out,
        "recovery": recovery_out,
    }

    return {"steps": steps, "result": result}


@app.get("/")
def root():
    return {
        "service": "SA03 Agentic AI for Small Business Management",
        "status": "running",
        "endpoints": [
            "/health",
            "/dashboard",
            "/inventory",
            "/alerts",
            "/invoices",
            "/sales",
            "/restock",
            "/activity",
            "/run-agent",
            "/history",
            "/runs/{run_id}",
            "/reset-demo",
        ],
    }


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/run-agent")
def run_agent(req: RunRequest):
    run_id = str(uuid.uuid4())

    external = run_external_agent(req.task, req.context)
    if external:
        save_run(
            run_id=run_id,
            task=req.task,
            status="completed",
            steps=external.get("steps", []),
            result=external.get("result", {}),
        )
        return {
            "run_id": run_id,
            "status": "completed",
            "steps": external.get("steps", []),
            "result": external.get("result", {}),
        }

    task_lower = req.task.lower()
    steps = ["Received task", "Checked business data"]
    result: dict[str, Any] = {"message": f"Handled task: {req.task}"}

    if "inventory" in task_lower or "stock" in task_lower:
        items = get_inventory()
        steps.append("Fetched inventory records")
        result = {"inventory": items}
    elif "sale" in task_lower or "report" in task_lower:
        sales = get_sales()
        steps.append("Fetched sales summary")
        result = {"sales": sales}
    elif "invoice" in task_lower or "bill" in task_lower:
        invoices = get_invoices()
        steps.append("Fetched invoices")
        result = {"invoices": invoices}
    elif "restock" in task_lower:
        sku = req.context.get("sku", "")
        qty = int(req.context.get("quantity", 10))
        if sku:
            updated = restock_item(sku, qty)
            steps.append(f"Restocked {sku} by {qty}")
            result = {"restocked": updated}
    elif "customer" in task_lower or "message" in task_lower or "comm" in task_lower:
        customer = req.context.get("customer", "Valued Customer")
        steps.append(f"Prepared customer update for {customer}")
        result = {
            "customer": customer,
            "message": f"Hello {customer}, thank you for shopping with us! Your order and invoice details are up to date.",
        }

    save_run(run_id=run_id, task=req.task, status="completed", steps=steps, result=result)
    return {"run_id": run_id, "status": "completed", "steps": steps, "result": result}


@app.get("/history")
def history():
    return list_runs()


@app.get("/runs/{run_id}")
def get_single_run(run_id: str):
    run = get_run(run_id)
    if not run:
        return {"error": "Run not found"}
    return run


@app.get("/inventory")
def inventory():
    return get_inventory()


@app.get("/invoices")
def invoices():
    return get_invoices()


@app.post("/invoices")
def add_invoice(req: InvoiceRequest):
    inv = create_invoice(req.customer, req.sku, req.quantity)
    if not inv:
        raise HTTPException(status_code=400, detail="Invalid SKU or insufficient stock")
    record_sale(req.sku, req.quantity)
    return inv


@app.post("/restock")
def restock(req: RestockRequest):
    updated = restock_item(req.sku, req.quantity)
    if not updated:
        raise HTTPException(status_code=404, detail="SKU not found")
    return updated


@app.post("/reset-demo")
def reset_demo():
    reset_demo_data()
    return {"status": "reset"}


@app.get("/activity")
def activity():
    return get_recent_activity()


@app.get("/dashboard")
def dashboard():
    return get_dashboard_summary()


@app.get("/alerts")
def alerts():
    return get_low_stock_items()


@app.get("/sales")
def sales():
    return get_sales()