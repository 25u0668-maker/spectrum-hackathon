import uuid
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from db import (
    init_db,
    save_run,
    get_run,
    list_runs,
    get_inventory,
    get_low_stock,
    get_invoices,
    get_sales_summary,
    create_invoice,
)

app = FastAPI(title="Spectrum Hackathon Backend - SA03")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()


class RunRequest(BaseModel):
    task: str
    context: dict = {}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/run-agent")
def run_agent(req: RunRequest):
    run_id = f"run_{uuid.uuid4().hex[:6]}"
    task_lower = req.task.lower()

    if "stock" in task_lower or "inventory" in task_lower:
        low_items = get_low_stock()
        steps = [
            {"step": 1, "agent": "inventory_agent", "message": "Scanned SQLite inventory table", "output": {}},
            {"step": 2, "agent": "reorder_planner", "message": f"Found {len(low_items)} low-stock items", "output": {"low_stock": low_items}},
        ]
        result = {
            "summary": f"{len(low_items)} items are at or below reorder threshold.",
            "low_stock_items": low_items,
        }
    elif "sales" in task_lower or "report" in task_lower:
        summary = get_sales_summary()
        steps = [
            {"step": 1, "agent": "analytics_agent", "message": "Aggregated sales & revenue records", "output": summary},
        ]
        result = {
            "summary": f"Total Revenue: ₹{summary['total_revenue']} across {summary['units_sold']} units sold.",
            "metrics": summary,
        }
    elif "invoice" in task_lower or "bill" in task_lower:
        inv_id = f"INV-{uuid.uuid4().hex[:5].upper()}"
        customer = req.context.get("customer_name", "Walk-in Customer")
        item_name = req.context.get("item_name", "Basmati Rice")
        qty = int(req.context.get("quantity", 1))
        inv = create_invoice(inv_id, customer, item_name, qty)
        steps = [
            {"step": 1, "agent": "billing_agent", "message": f"Created invoice {inv_id} for {customer}", "output": inv or {}},
            {"step": 2, "agent": "inventory_agent", "message": f"Updated stock for {item_name}", "output": {}},
        ]
        result = {"summary": f"Generated {inv_id} for ₹{inv['total_amount']}" if inv else "Item not found in inventory", "invoice": inv}
    elif "reminder" in task_lower or "message" in task_lower or "customer" in task_lower:
        customer = req.context.get("customer_name", "Customer")
        amount = req.context.get("amount", 0)
        msg_text = f"Hello {customer}, friendly reminder regarding your order/balance of ₹{amount} with our store. Thank you!"
        steps = [
            {"step": 1, "agent": "comms_agent", "message": f"Prepared customer message for {customer}", "output": {"customer": customer}},
            {"step": 2, "agent": "draft_reviewer", "message": "Formatted WhatsApp/SMS message draft", "output": {}},
        ]
        result = {"summary": msg_text, "recipient": customer}
    else:
        steps = [
            {"step": 1, "agent": "planner", "message": f"Analyzed business task: {req.task}", "output": {}},
            {"step": 2, "agent": "executor", "message": "Executed small-business workflow", "output": {}},
        ]
        result = {"summary": f"Completed task: {req.task}"}

    save_run(run_id=run_id, task=req.task, status="completed", steps=steps, result=result)
    return {
        "run_id": run_id,
        "status": "completed",
        "steps": steps,
        "result": result,
    }


@app.get("/history")
def history():
    return list_runs()


@app.get("/runs/{run_id}")
def single_run(run_id: str):
    data = get_run(run_id)
    if not data:
        raise HTTPException(status_code=404, detail="Run not found")
    return data


@app.get("/inventory")
def inventory():
    return get_inventory()


@app.get("/invoices")
def invoices():
    return get_invoices()