const API_BASE = "http://127.0.0.1:8000";

async function api(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  return res.json();
}

async function refreshAll() {
  const [dash, alerts, activity, inventory, invoices] = await Promise.all([
    api("/dashboard"),
    api("/alerts"),
    api("/activity"),
    api("/inventory"),
    api("/invoices"),
  ]);

  document.getElementById("kpi-items").textContent = dash.inventory_items ?? 0;
  document.getElementById("kpi-low").textContent = dash.low_stock_items ?? 0;
  document.getElementById("kpi-invoices").textContent = dash.total_invoices ?? 0;
  document.getElementById("kpi-revenue").textContent = dash.total_revenue ?? 0;
  document.getElementById("kpi-units").textContent = dash.units_sold ?? 0;

  const alertsEl = document.getElementById("alerts-list");
  alertsEl.innerHTML = alerts.length
    ? alerts.map((a) => `<li><strong>${a.sku}</strong> — ${a.name}: ${a.stock} left (reorder at ${a.reorder_level})</li>`).join("")
    : "<li>No low-stock items.</li>";

  const actEl = document.getElementById("activity-list");
  actEl.innerHTML = activity.length
    ? activity.map((r) => `<li><strong>${r.status}</strong>: ${r.task}</li>`).join("")
    : "<li>No recent runs yet.</li>";

  const invBody = document.getElementById("inventory-body");
  invBody.innerHTML = inventory
    .map((i) => `<tr><td>${i.sku}</td><td>${i.name}</td><td>${i.price}</td><td>${i.stock}</td><td>${i.reorder_level}</td></tr>`)
    .join("");

  const invList = document.getElementById("invoices-list");
  invList.innerHTML = invoices.length
    ? invoices.map((v) => `<li>#${v.id} — ${v.customer} (${v.sku} × ${v.quantity}) = ${v.total}</li>`).join("")
    : "<li>No invoices yet.</li>";
}

document.getElementById("run-agent-btn").addEventListener("click", async () => {
  const task = document.getElementById("agent-task").value.trim() || "Check inventory";
  const sku = document.getElementById("agent-sku").value.trim();
  const quantity = Number(document.getElementById("agent-qty").value || 10);
  const context = sku ? { sku, quantity } : {};

  const out = await api("/run-agent", {
    method: "POST",
    body: JSON.stringify({ task, context }),
  });
  document.getElementById("agent-output").textContent = JSON.stringify(out, null, 2);
  await refreshAll();
});

document.getElementById("create-inv-btn").addEventListener("click", async () => {
  const customer = document.getElementById("inv-customer").value.trim() || "Walk-in Customer";
  const sku = document.getElementById("inv-sku").value.trim() || "SKU-101";
  const quantity = Number(document.getElementById("inv-qty").value || 1);

  await api("/invoices", {
    method: "POST",
    body: JSON.stringify({ customer, sku, quantity }),
  });
  await refreshAll();
});

document.getElementById("reset-btn").addEventListener("click", async () => {
  await api("/reset-demo", { method: "POST" });
  document.getElementById("agent-output").textContent = "Demo reset.";
  await refreshAll();
});

refreshAll().catch((err) => {
  document.getElementById("agent-output").textContent = `Backend offline or CORS check needed: ${err.message}`;
});