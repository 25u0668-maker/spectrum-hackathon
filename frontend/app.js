const API_BASE = "http://127.0.0.1:8000";

const mockState = {
  dashboard: {
    total_revenue: 148500,
    total_invoices: 12,
    low_stock_items: 2,
    active_alerts: 2,
  },
  inventory: [
    { sku: "SKU-101", name: "Cotton Kurta", stock: 6, reorder_level: 15, price: 850 },
    { sku: "SKU-102", name: "Linen Shirt", stock: 28, reorder_level: 10, price: 1200 },
    { sku: "SKU-103", name: "Denim Jacket", stock: 4, reorder_level: 8, price: 2100 },
  ],
  invoices: [
    { id: 101, customer: "Rohan Stores", sku: "SKU-101", quantity: 5, total: 4250 },
    { id: 102, customer: "Meera Boutique", sku: "SKU-102", quantity: 4, total: 4800 },
  ],
  alerts: [
    { severity: "HIGH", message: "SKU-101 (Cotton Kurta) is below reorder level (6 left)." },
    { severity: "MEDIUM", message: "SKU-103 (Denim Jacket) stock is running low (4 left)." },
  ],
  activity: [],
};

async function api(path, options = {}) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    return mockFallback(path, options);
  }
}

function mockFallback(path, options = {}) {
  if (path === "/dashboard") return mockState.dashboard;
  if (path === "/alerts") return mockState.alerts;
  if (path === "/activity") return mockState.activity;
  if (path === "/inventory") return mockState.inventory;
  if (path === "/invoices" && options.method === "POST") {
    const body = JSON.parse(options.body || "{}");
    const item = mockState.inventory.find((i) => i.sku === body.sku) || { sku: "SKU-101", price: 100 };
    const qty = Number(body.quantity || 1);
    const total = item.price * qty;
    const inv = {
      id: mockState.invoices.length + 101,
      customer: body.customer || "Walk-in Customer",
      sku: item.sku,
      quantity: qty,
      total,
    };
    mockState.invoices.unshift(inv);
    mockState.dashboard.total_invoices += 1;
    mockState.dashboard.total_revenue += total;
    return inv;
  }
  if (path === "/invoices") return mockState.invoices;
  if (path === "/run-agent") {
    const body = JSON.parse(options.body || "{}");
    const entry = {
      status: "completed",
      task: body.task || "Full 4-Agent Stockify Analysis",
      agents: ["risk_agent", "analyst_agent", "simulation_agent", "recovery_agent"],
      recommendation: "Reorder SKU-101 (30 units) and SKU-103 (20 units) from backup supplier.",
    };
    mockState.activity.unshift(entry);
    return entry;
  }
  if (path === "/reset-demo") {
    mockState.activity = [];
    return { status: "reset" };
  }
  return {};
}

function normalizeList(data, keys = []) {
  if (Array.isArray(data)) return data;
  for (const k of keys) {
    if (Array.isArray(data?.[k])) return data[k];
  }
  return [];
}

function renderKPIs(dash) {
  const el = document.getElementById("kpis");
  if (!el) return;
  const stats = [
    ["Revenue", dash?.total_revenue ?? dash?.revenue ?? 0],
    ["Invoices", dash?.total_invoices ?? dash?.invoices_count ?? 0],
    ["Low Stock SKUs", dash?.low_stock_items ?? dash?.low_stock ?? 0],
    ["Active Alerts", dash?.active_alerts ?? dash?.alerts_count ?? 0],
  ];
  el.innerHTML = `
    <h2>Overview</h2>
    <div style="display:flex;gap:16px;flex-wrap:wrap;">
      ${stats
        .map(
          ([label, val]) =>
            `<div style="border:1px solid #d1d5db;background:#fff;padding:12px 16px;border-radius:8px;min-width:140px;">
              <div style="font-size:12px;color:#6b7280;">${label}</div>
              <div style="font-size:20px;font-weight:700;">${val}</div>
            </div>`
        )
        .join("")}
    </div>
  `;
}

function renderInventory(items) {
  const el = document.getElementById("inventory");
  if (!el) return;
  el.innerHTML = `
    <h2>Inventory</h2>
    ${
      items.length
        ? `<table border="1" cellpadding="8" cellspacing="0" style="border-collapse:collapse;background:#fff;width:100%;">
            <thead><tr><th>SKU</th><th>Item</th><th>Stock</th><th>Reorder Level</th><th>Price</th></tr></thead>
            <tbody>
              ${items
                .map(
                  (i) =>
                    `<tr>
                      <td>${i.sku ?? ""}</td>
                      <td>${i.name ?? i.item ?? ""}</td>
                      <td>${i.stock ?? i.quantity ?? 0}</td>
                      <td>${i.reorder_level ?? "-"}</td>
                      <td>${i.price ?? "-"}</td>
                    </tr>`
                )
                .join("")}
            </tbody>
          </table>`
        : "<p>No inventory items found.</p>"
    }
  `;
}

function renderInvoices(invoices) {
  const el = document.getElementById("invoices");
  if (!el) return;
  el.innerHTML = `
    <h2>Invoices</h2>
    ${
      invoices.length
        ? `<table border="1" cellpadding="8" cellspacing="0" style="border-collapse:collapse;background:#fff;width:100%;">
            <thead><tr><th>ID</th><th>Customer</th><th>SKU</th><th>Qty</th><th>Total</th></tr></thead>
            <tbody>
              ${invoices
                .map(
                  (inv) =>
                    `<tr>
                      <td>${inv.id ?? ""}</td>
                      <td>${inv.customer ?? inv.customer_name ?? ""}</td>
                      <td>${inv.sku ?? ""}</td>
                      <td>${inv.quantity ?? inv.qty ?? ""}</td>
                      <td>${inv.total ?? inv.amount ?? ""}</td>
                    </tr>`
                )
                .join("")}
            </tbody>
          </table>`
        : "<p>No invoices yet.</p>"
    }
  `;
}

function renderAlerts(alerts) {
  const el = document.getElementById("alerts");
  if (!el) return;
  el.innerHTML = `
    <h2>Alerts</h2>
    ${
      alerts.length
        ? `<ul>${alerts
            .map((a) => {
              if (typeof a === "string") return `<li>${a}</li>`;
              if (a.message) return `<li><strong>[${a.severity || "ALERT"}]</strong> ${a.message}</li>`;
              return `<li><strong>[LOW STOCK]</strong> ${a.sku ?? ""} — ${a.name ?? ""} (Stock: ${a.stock ?? 0} / Reorder: ${a.reorder_level ?? 0})</li>`;
            })
            .join("")}</ul>`
        : "<p>No active alerts.</p>"
    }
  `;
}

function renderAgentRunner(latestResult = null, activity = []) {
  const el = document.getElementById("agent-runner");
  if (!el) return;
  el.innerHTML = `
    <h2>Multi-Agent Engine</h2>
    <div style="display:flex;gap:10px;margin-bottom:12px;">
      <button id="run-agent-btn" type="button">Run Agent</button>
      <button id="reset-demo-btn" type="button">Reset Demo</button>
    </div>
    <pre id="agent-output" style="background:#111827;color:#f9fafb;padding:12px;border-radius:8px;overflow:auto;">${JSON.stringify(
      latestResult || { status: "Ready", activityCount: activity.length },
      null,
      2
    )}</pre>
  `;

  document.getElementById("run-agent-btn")?.addEventListener("click", async () => {
    const out = document.getElementById("agent-output");
    if (out) out.textContent = "Running agents...";
    const result = await api("/run-agent", {
      method: "POST",
      body: JSON.stringify({ task: "Analyze inventory risks and recommend recovery actions" }),
    });
    await loadAll(result);
  });

  document.getElementById("reset-demo-btn")?.addEventListener("click", async () => {
    const res = await api("/reset-demo", { method: "POST" });
    await loadAll(res);
  });
}

async function loadAll(latestAgentResult = null) {
  const [dash, invRaw, invListRaw, alertsRaw, actRaw] = await Promise.all([
    api("/dashboard"),
    api("/inventory"),
    api("/invoices"),
    api("/alerts"),
    api("/activity"),
  ]);

  const inventory = normalizeList(invRaw, ["items", "inventory", "data"]);
  const invoices = normalizeList(invListRaw, ["invoices", "items", "data"]);
  const alerts = normalizeList(alertsRaw, ["alerts", "items", "data"]);
  const activity = normalizeList(actRaw, ["activity", "items", "data"]);

  renderKPIs(dash);
  renderInventory(inventory);
  renderInvoices(invoices);
  renderAlerts(alerts);
  renderAgentRunner(latestAgentResult, activity);
}

document.addEventListener("DOMContentLoaded", () => {
  loadAll();
});