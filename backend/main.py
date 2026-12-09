from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Any
import uuid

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


def run_external_agent(task: str, context: dict):
    try:
        from agents.runner import execute_agent  # type: ignore
        return execute_agent(task, context)
    except ImportError:
        return None


@app.get("/health")
def health():
    return {"status": "ok"}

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