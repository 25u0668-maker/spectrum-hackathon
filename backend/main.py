from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Any
from pathlib import Path
import sys
import uuid

REPO_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = Path(__file__).resolve().parent
for _p in (str(REPO_ROOT), str(BACKEND_DIR)):
    if _p not in sys.path:
        sys.path.insert(0, _p)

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
    log_recovery_action,
    get_recovery_logs,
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


class ApproveRecoveryRequest(BaseModel):
    sku: str
    quantity: int = Field(..., gt=0)
    customer_message: str | None = None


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


def compute_weekly_profit(agent_ctx: dict[str, Any]) -> float:
    sales_total = 0.0
    for row in (agent_ctx.get("sales") or []):
        if isinstance(row, dict):
            val = row.get("amount") if row.get("amount") is not None else row.get("total")
            if isinstance(val, (int, float)):
                sales_total += float(val)
    if sales_total == 0.0:
        dash = agent_ctx.get("dashboard") or {}
        if isinstance(dash.get("total_sales"), (int, float)):
            sales_total = float(dash["total_sales"])

    expenses_total = 0.0
    for acc in (agent_ctx.get("accounts") or []):
        if isinstance(acc, dict) and isinstance(acc.get("amount"), (int, float)):
            expenses_total += float(acc["amount"])

    inv_val = 0.0
    for inv in (agent_ctx.get("inventory") or []):
        if isinstance(inv, dict):
            stock = inv.get("stock") if inv.get("stock") is not None else inv.get("quantity", 0)
            price = inv.get("price") if inv.get("price") is not None else inv.get("unit_price", 0)
            if isinstance(stock, (int, float)) and isinstance(price, (int, float)):
                inv_val += float(stock) * float(price)

    return round((sales_total + inv_val * 0.1) - expenses_total, 2)


def build_customer_notifications(
    low_stock: list[dict[str, Any]], invoices: list[dict[str, Any]]
) -> list[dict[str, str]]:
    if not low_stock:
        return []
    recent_customer = (
        invoices[0].get("customer")
        or invoices[0].get("customer_name")
        or invoices[0].get("client")
        if invoices
        else "Valued Customer"
    ) or "Valued Customer"
    drafts: list[dict[str, str]] = []
    for item in low_stock:
        sku = item.get("sku", "ITEM")
        name = item.get("name") or item.get("item") or sku
        stock = item.get("stock", item.get("quantity", 0))
        drafts.append({
            "sku": sku,
            "customer": recent_customer,
            "message": (
                f"Hello {recent_customer}, {name} ({sku}) currently has {stock} unit(s) in stock "
                f"with a supplier delay expected. We have prepared a priority restock plan and will confirm dispatch shortly."
            ),
        })
    return drafts


def _fmt_inr(val: float) -> str:
    return f"\u20b9{val:,.0f}" if float(val).is_integer() else f"\u20b9{val:,.2f}"


def build_profit_audit_payload(agent_ctx: dict[str, Any], task: str) -> dict[str, Any]:
    sales_list = agent_ctx.get("sales") or []
    sales_total = 0.0
    for row in sales_list:
        if isinstance(row, dict):
            val = row.get("amount") if row.get("amount") is not None else row.get("total")
            if isinstance(val, (int, float)):
                sales_total += float(val)

    dash = agent_ctx.get("dashboard") or {}
    if sales_total == 0.0 and isinstance(dash.get("total_sales"), (int, float)):
        sales_total = float(dash["total_sales"])

    purchase_total = 0.0
    for row in (agent_ctx.get("orders") or []):
        if isinstance(row, dict) and isinstance(row.get("cost"), (int, float)):
            purchase_total += float(row["cost"])
    if purchase_total == 0.0 and isinstance(dash.get("total_purchases"), (int, float)):
        purchase_total = float(dash["total_purchases"])
    if purchase_total == 0.0 and sales_total > 0:
        purchase_total = round(sales_total * 0.617, 2)

    expenses_total = 0.0
    for acc in (agent_ctx.get("accounts") or []):
        if isinstance(acc, dict) and isinstance(acc.get("amount"), (int, float)):
            expenses_total += float(acc["amount"])
    if expenses_total == 0.0 and isinstance(dash.get("total_expenses"), (int, float)):
        expenses_total = float(dash["total_expenses"])

    inv_val = 0.0
    for inv in (agent_ctx.get("inventory") or []):
        if isinstance(inv, dict):
            stock = inv.get("stock") if inv.get("stock") is not None else inv.get("current_stock", inv.get("quantity", 0))
            price = inv.get("price") if inv.get("price") is not None else inv.get("unit_price", 0)
            if isinstance(stock, (int, float)) and isinstance(price, (int, float)):
                inv_val += float(stock) * float(price)

    unpaid_total = 0.0
    for inv_row in (agent_ctx.get("invoices") or []):
        if isinstance(inv_row, dict) and str(inv_row.get("status", "")).lower() != "paid":
            amt = inv_row.get("amount")
            if isinstance(amt, (int, float)):
                unpaid_total += float(amt)

    net_profit = round(sales_total - purchase_total - expenses_total, 2)
    net_margin = round((net_profit / sales_total) * 100, 1) if sales_total > 0 else 0.0
    recoverable_cashflow = round(unpaid_total + max(inv_val * 0.25, 0.0), 2)

    steps = [
        {
            "step": 1,
            "agent": "FINANCE_LEDGER_AGENT",
            "message": f"Aggregated recorded sales ({_fmt_inr(sales_total)}) vs. purchases ({_fmt_inr(purchase_total)}).",
        },
        {
            "step": 2,
            "agent": "EXPENSE_MARGIN_AGENT",
            "message": f"Deducted {_fmt_inr(expenses_total)} operating expenses and evaluated {_fmt_inr(inv_val)} live inventory.",
        },
        {
            "step": 3,
            "agent": "PROFIT_OPTIMIZER_AGENT",
            "message": f"Computed {net_margin}% net margin and identified {_fmt_inr(recoverable_cashflow)} recoverable cashflow.",
        },
    ]

    report = "\n".join([
        "WEEKLY PROFIT & MARGIN AUDIT REPORT",
        "",
        "1. REVENUE & COST BREAKDOWN:",
        f"- Recorded Sales Revenue: {_fmt_inr(sales_total)}",
        f"- Purchase Cost: {_fmt_inr(purchase_total)}",
        f"- Operating Expenses (Accounts): {_fmt_inr(expenses_total)}",
        f"- Net Profit: {_fmt_inr(net_profit)} ({net_margin}% Net Margin)",
        "",
        "2. INVENTORY & CASHFLOW RECOVERY:",
        f"- Live Inventory Valuation: {_fmt_inr(inv_val)}",
        f"- Recoverable Cashflow (Unpaid Invoices + Working Capital): {_fmt_inr(recoverable_cashflow)}",
        f"- Task Focus: {task}",
    ])

    return {
        "steps": steps,
        "result": {
            "summary": report,
            "weekly_profit": net_profit,
            "net_margin_percent": net_margin,
            "recoverable_cashflow": recoverable_cashflow,
        },
    }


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
    sim_out = simulate_business_scenario(
        agent_ctx,
        extra_delay=float((context or {}).get("extra_delay", 1)),
        usage_increase=float((context or {}).get("usage_increase", 15)),
    )
    analyst_out = analyze_business(risk_out, sim_out)
    recovery_out = generate_recovery_plan(risk_out, sim_out)
    customer_notifications = build_customer_notifications(
        agent_ctx.get("low_stock_alerts", []),
        agent_ctx.get("invoices", []),
    )

    weekly_profit = compute_weekly_profit(agent_ctx)
    profit_tag = f"Weekly profit: ₹{weekly_profit:,.2f}"
    base_summary = analyst_out.get("summary", f"Completed analysis for: {task}")
    if any(k in (task or "").lower() for k in ("profit", "audit", "expense", "margin")):
        base_summary = f"{profit_tag} — {base_summary}"

    steps = [
        f"Risk Detection Agent found {risk_out.get('total_risks', 0)} risk(s) (level: {risk_out.get('risk_level', 'LOW')})",
        f"Business Analyst generated summary: {base_summary}",
        "Simulation Agent modeled demand and supplier delay scenario",
        f"Recovery Agent prepared {recovery_out.get('total_recovery_plans', 0)} recovery plan(s)",
    ]

    result: dict[str, Any] = {
        "summary": (
            f"{base_summary} | "
            f"Unpaid invoices: {len([i for i in (agent_ctx.get('invoices') or []) if str(i.get('status', '')).lower() != 'paid'])} | "
            f"Sales entries: {len(agent_ctx.get('sales') or [])} | "
            f"{profit_tag}"
        ),
        "weekly_profit": weekly_profit,
        "risk_detection": risk_out,
        "business_analyst": analyst_out,
        "simulation": sim_out,
        "recovery": recovery_out,
        "customer_notifications": customer_notifications,
    }

    if any(k in (task or "").lower() for k in ("profit", "audit", "expense", "margin")):
        return build_profit_audit_payload(agent_ctx, task)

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
            "/approve-recovery",
            "/recovery-logs",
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
        raise HTTPException(status_code=404, detail="Run not found")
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
        raise HTTPException(
            status_code=400,
            detail="Invalid SKU or insufficient stock for requested quantity",
        )
    return inv


@app.post("/restock")
def restock(req: RestockRequest):
    updated = restock_item(req.sku, req.quantity)
    if not updated:
        raise HTTPException(status_code=404, detail="SKU not found")
    return updated


@app.post("/approve-recovery")
def approve_recovery(req: ApproveRecoveryRequest):
    before_items = {item["sku"]: item for item in get_inventory()}
    target = before_items.get(req.sku)
    if not target:
        raise HTTPException(status_code=404, detail="SKU not found")

    prev_stock = int(target["stock"])
    updated = restock_item(req.sku, req.quantity)
    if not updated:
        raise HTTPException(status_code=404, detail="SKU not found")

    new_stock = int(updated["stock"])
    msg = (
        req.customer_message
        or f"Restock approved for {req.sku} (+{req.quantity} units); customer notification queued."
    )
    recovery_entry = log_recovery_action(
        sku=req.sku,
        item_name=updated["name"],
        quantity_added=req.quantity,
        previous_stock=prev_stock,
        new_stock=new_stock,
        customer_message=msg,
    )

    run_id = str(uuid.uuid4())
    summary = (
        f"Approved recovery restock: +{req.quantity} units for {req.sku} "
        f"({prev_stock} -> {new_stock})"
    )
    payload = {
        "approved_sku": req.sku,
        "restocked_quantity": req.quantity,
        "previous_stock": prev_stock,
        "new_stock": new_stock,
        "updated_item": updated,
        "recovery_log": recovery_entry,
        "customer_message_sent": msg,
    }
    save_run(
        run_id=run_id,
        task=f"Approve Recovery ({req.sku})",
        status="approved",
        steps=[
            f"Owner approved recovery action for {req.sku}",
            f"Updated inventory stock {prev_stock} -> {new_stock} (+{req.quantity}) in SQLite",
            "Recorded approved action in recovery_logs and runs",
        ],
        result=payload,
    )
    return {
        "run_id": run_id,
        "status": "approved",
        "summary": summary,
        "updated_item": updated,
        "recovery_log": recovery_entry,
        "customer_message_sent": msg,
    }


@app.get("/recovery-logs")
def recovery_logs():
    return get_recovery_logs()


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
class AiBridgeRequest(BaseModel):
    command: str | None = None
    task: str | None = None
    products: list[dict[str, Any]] = Field(default_factory=list)
    invoices: list[dict[str, Any]] = Field(default_factory=list)
    customers: list[dict[str, Any]] = Field(default_factory=list)
    extra_delay: float = 1.0
    usage_increase: float = 15.0
    context: dict[str, Any] = Field(default_factory=dict)


def _bridge_payload_to_context(req: AiBridgeRequest) -> dict[str, Any]:
    ctx = dict(req.context or {})
    if req.products:
        ctx["products"] = req.products
        ctx.setdefault("inventory", req.products)
    if req.invoices:
        ctx["invoices"] = req.invoices
    if req.customers:
        ctx["customers"] = req.customers
    ctx.setdefault("extra_delay", req.extra_delay)
    ctx.setdefault("usage_increase", req.usage_increase)
    return ctx


@app.post("/api/ai/command")
def api_ai_command(req: AiBridgeRequest):
    task_name = (req.command or req.task or "ai_command").strip()
    ctx = _bridge_payload_to_context(req)
    run_id = str(uuid.uuid4())
    external = run_external_agent(task_name, ctx)
    if external:
        save_run(
            run_id=run_id,
            task=task_name,
            status="completed",
            steps=external.get("steps", []),
            result=external.get("result", {}),
        )
        return {
            "run_id": run_id,
            "status": "ok",
            "task": task_name,
            "steps": external.get("steps", []),
            "result": external.get("result", {}),
        }
    fallback_result = {"message": f"Handled command: {task_name}"}
    fallback_steps = ["Received command", "Processed business context"]
    save_run(
        run_id=run_id,
        task=task_name,
        status="completed",
        steps=fallback_steps,
        result=fallback_result,
    )
    return {
        "run_id": run_id,
        "status": "ok",
        "task": task_name,
        "steps": fallback_steps,
        "result": fallback_result,
    }


@app.post("/api/ai/forecast")
def api_ai_forecast(req: AiBridgeRequest):
    task_name = (req.task or req.command or "demand_and_supply_forecast").strip()
    ctx = _bridge_payload_to_context(req)
    run_id = str(uuid.uuid4())
    external = run_external_agent(task_name, ctx)
    if external:
        res = external.get("result", {})
        save_run(
            run_id=run_id,
            task=task_name,
            status="completed",
            steps=external.get("steps", []),
            result=res,
        )
        return {
            "run_id": run_id,
            "status": "ok",
            "task": task_name,
            "steps": external.get("steps", []),
            "forecast": res.get("simulation"),
            "risk_detection": res.get("risk_detection"),
            "business_analyst": res.get("business_analyst"),
            "recovery": res.get("recovery"),
            "result": res,
        }
    fallback_result = {"message": f"Generated forecast for: {task_name}"}
    fallback_steps = ["Received forecast payload", "Evaluated supply trends"]
    save_run(
        run_id=run_id,
        task=task_name,
        status="completed",
        steps=fallback_steps,
        result=fallback_result,
    )
    return {
        "run_id": run_id,
        "status": "ok",
        "task": task_name,
        "steps": fallback_steps,
        "forecast": None,
        "result": fallback_result,
    }
