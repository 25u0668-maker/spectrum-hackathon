const API_BASE = "http://localhost:8000";

<<<<<<< HEAD
const statusBadge = document.getElementById("status-badge");
const domainSelect = document.getElementById("domain-select");
const taskInput = document.getElementById("task-input");
const runBtn = document.getElementById("run-btn");
const outputSection = document.getElementById("output-section");
const historyList = document.getElementById("history-list");

let runHistory = JSON.parse(localStorage.getItem("bizpilot_runs") || "[]");

// Preset Playbook Buttons
document.querySelectorAll(".chip").forEach(btn => {
  btn.addEventListener("click", () => {
    taskInput.value = btn.getAttribute("data-task");
    domainSelect.value = btn.getAttribute("data-domain");
  });
});

// Check Backend Health
async function checkHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`);
    const data = await res.json();
    if (data.status === "ok") {
      statusBadge.textContent = "● AI Engine Online";
      statusBadge.className = "badge online";
    }
=======
const mockState = {
  dashboard: {
    total_revenue: 148500,
    total_invoices: 12,
    low_stock_items: 2,
    active_alerts: 2,
  },
  inventory: [
    { sku: "SKU-101", name: "Organic Arabica Coffee (500g)", stock: 23, reorder_level: 8, price: 14.5 },
    { sku: "SKU-102", name: "Ceramic Pour-Over Dripper", stock: 6, reorder_level: 5, price: 28 },
    { sku: "SKU-103", name: "Unbleached Paper Filters (100ct)", stock: 13, reorder_level: 10, price: 6.5 },
  ],
  invoices: [
    { id: 1, customer: "Aarav Cafe", sku: "SKU-101", quantity: 2, total: 29.0 },
  ],
  alerts: [
    { sku: "SKU-105", name: "Reusable Insulated Tumbler", stock: 4, reorder_level: 6 },
  ],
  activity: [],
  recoveryLogs: [],
};

async function api(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `HTTP ${res.status}`);
  }
  return data;
}

async function safeApi(path, options = {}) {
  try {
    return await api(path, options);
>>>>>>> 243f7e2 (Persist recovery logs, enforce invoice stock checks, and wire audit log + billing UI)
  } catch {
    statusBadge.textContent = "● Backend Offline (port 8000)";
    statusBadge.className = "badge offline";
  }
}

<<<<<<< HEAD
// Render Output Data
function renderRun(task, data) {
  document.getElementById("run-id").textContent = data.run_id || "run_local";
  document.getElementById("run-status").textContent = data.status || "completed";

  const stepsList = document.getElementById("steps-list");
  stepsList.innerHTML = (data.steps || [])
    .map(s => `
      <div class="step-item">
        <div class="step-agent">Step ${s.step} • ${s.agent}</div>
        <div>${s.message}</div>
      </div>
    `).join("");

  document.getElementById("result-summary").textContent =
    data.result?.summary || JSON.stringify(data.result, null, 2);

  outputSection.classList.remove("hidden");
}

// Render Sidebar History
function renderHistory() {
  if (runHistory.length === 0) {
    historyList.innerHTML = `<li class="empty-history">No runs yet. Try a playbook!</li>`;
    return;
  }
  historyList.innerHTML = runHistory
    .map((item, idx) => `<li class="history-item" data-idx="${idx}">${item.task.slice(0, 48)}...</li>`)
    .join("");

  document.querySelectorAll(".history-item").forEach(el => {
    el.addEventListener("click", () => {
      const saved = runHistory[el.getAttribute("data-idx")];
      taskInput.value = saved.task;
      renderRun(saved.task, saved.data);
    });
  });
}

// Execute Agent Task
runBtn.addEventListener("click", async () => {
  const task = taskInput.value.trim();
  if (!task) return alert("Select a playbook or enter a business task first.");

  runBtn.disabled = true;
  runBtn.textContent = "Agents Executing...";

  try {
    const res = await fetch(`${API_BASE}/run-agent`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        task,
        context: { domain: domainSelect.value, currency: "INR" }
      })
    });
    const data = await res.json();
=======
function mockFallback(path, options = {}) {
  if (path === "/dashboard") return mockState.dashboard;
  if (path === "/alerts") return mockState.alerts;
  if (path === "/activity") return mockState.activity;
  if (path === "/recovery-logs") return mockState.recoveryLogs;
  if (path === "/inventory") return mockState.inventory;
  if (path === "/invoices" && options.method === "POST") {
    const body = JSON.parse(options.body || "{}");
    const item = mockState.inventory.find((i) => i.sku === body.sku) || { sku: "SKU-101", price: 10 };
    const qty = Number(body.quantity || 1);
    const total = Number((item.price * qty).toFixed(2));
    const inv = {
      id: mockState.invoices.length + 1,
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
    return {
      status: "completed",
      task: body.task || "Full 4-Agent BizPilot 360 Analysis",
      result: {
        customer_notifications: [
          {
            sku: "SKU-105",
            customer: "Aarav Cafe",
            message:
              "Hello Aarav Cafe, Reusable Insulated Tumbler (SKU-105) currently has 4 unit(s) in stock with a supplier delay expected. We have prepared a priority restock plan and will confirm dispatch shortly.",
          },
        ],
      },
    };
  }
  if (path === "/approve-recovery") {
    const body = JSON.parse(options.body || "{}");
    return {
      status: "approved",
      summary: `Approved recovery restock: +${body.quantity || 10} units for ${body.sku || "SKU-105"}`,
    };
  }
  if (path === "/reset-demo") {
    mockState.activity = [];
    mockState.recoveryLogs = [];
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

function renderKPIs(dash, alertsCount = 0) {
  const el = document.getElementById("kpis");
  if (!el) return;
  const stats = [
    ["Revenue", dash?.total_revenue ?? dash?.revenue ?? 0],
    ["Invoices", dash?.total_invoices ?? dash?.invoices_count ?? 0],
    ["Low Stock SKUs", dash?.low_stock_items ?? dash?.low_stock ?? alertsCount],
    ["Active Alerts", alertsCount],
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

function renderInvoices(invoices, inventory = []) {
  const el = document.getElementById("invoices");
  if (!el) return;

  const skuOptions = inventory
    .map(
      (i) =>
        `<option value="${i.sku}">${i.sku} — ${i.name} (Stock: ${i.stock}, Price: ${i.price})</option>`
    )
    .join("");

  el.innerHTML = `
    <h2>Invoices & Billing</h2>
    <form id="invoice-form" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;align-items:center;">
      <input id="inv-customer" type="text" placeholder="Customer name" required style="padding:8px;border:1px solid #d1d5db;border-radius:6px;" />
      <select id="inv-sku" style="padding:8px;border:1px solid #d1d5db;border-radius:6px;">
        ${skuOptions || '<option value="SKU-101">SKU-101</option>'}
      </select>
      <input id="inv-qty" type="number" min="1" value="1" required style="width:80px;padding:8px;border:1px solid #d1d5db;border-radius:6px;" />
      <button type="submit">Create Invoice</button>
      <span id="invoice-status" style="font-size:13px;color:#b91c1c;"></span>
    </form>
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

  document.getElementById("invoice-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const customer = document.getElementById("inv-customer")?.value.trim();
    const sku = document.getElementById("inv-sku")?.value;
    const quantity = Number(document.getElementById("inv-qty")?.value || 1);
    const statusEl = document.getElementById("invoice-status");
    if (!customer || !sku || quantity <= 0) return;

    try {
      await api("/invoices", {
        method: "POST",
        body: JSON.stringify({ customer, sku, quantity }),
      });
      await loadAll();
    } catch (err) {
      if (statusEl) statusEl.textContent = err.message || "Could not create invoice";
    }
  });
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

function renderAgentRunner(latestResult = null, activity = [], lowStockItems = [], recoveryLogs = []) {
  const el = document.getElementById("agent-runner");
  if (!el) return;

  const drafts = latestResult?.result?.customer_notifications || [];
  const targetSku = lowStockItems[0]?.sku || drafts[0]?.sku || "SKU-105";
  const defaultQty = Math.max(
    10,
    Number(lowStockItems[0]?.reorder_level || 15) - Number(lowStockItems[0]?.stock || 0)
  );
  const firstDraftMsg = drafts[0]?.message || "";

  el.innerHTML = `
    <h2>BizPilot 360 — Multi-Agent Engine</h2>
    <div style="display:flex;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
      <button id="run-agent-btn" type="button">Run Agent</button>
      <button id="approve-recovery-btn" type="button">Approve & Execute Recovery (${targetSku}, +${defaultQty})</button>
      <button id="reset-demo-btn" type="button">Reset Demo</button>
    </div>
    ${
      drafts.length
        ? `<div style="border:1px solid #d1d5db;background:#fff;padding:12px;border-radius:8px;margin-bottom:12px;">
            <strong>Drafted Customer Notification (${drafts[0].customer}):</strong>
            <p style="margin:6px 0 0 0;">${drafts[0].message}</p>
          </div>`
        : ""
    }
    <h3>Approved Recovery Audit Log (${recoveryLogs.length})</h3>
    ${
      recoveryLogs.length
        ? `<table border="1" cellpadding="8" cellspacing="0" style="border-collapse:collapse;background:#fff;width:100%;margin-bottom:12px;">
            <thead><tr><th>ID</th><th>SKU</th><th>Item</th><th>Stock Change</th><th>Customer Notification</th><th>Status</th></tr></thead>
            <tbody>
              ${recoveryLogs
                .map(
                  (log) =>
                    `<tr>
                      <td>${log.id}</td>
                      <td>${log.sku}</td>
                      <td>${log.item_name}</td>
                      <td>${log.previous_stock} &rarr; ${log.new_stock} (+${log.quantity_added})</td>
                      <td>${log.customer_message || "-"}</td>
                      <td><strong>${log.status}</strong></td>
                    </tr>`
                )
                .join("")}
            </tbody>
          </table>`
        : "<p>No approved recoveries logged yet.</p>"
    }
    <details>
      <summary style="cursor:pointer;margin-bottom:8px;font-weight:600;">Agent Execution Output (JSON)</summary>
      <pre id="agent-output" style="background:#111827;color:#f9fafb;padding:12px;border-radius:8px;overflow:auto;">${JSON.stringify(
        latestResult || { status: "Ready", activityCount: activity.length },
        null,
        2
      )}</pre>
    </details>
  `;

  document.getElementById("run-agent-btn")?.addEventListener("click", async () => {
    const result = await safeApi("/run-agent", {
      method: "POST",
      body: JSON.stringify({ task: "Detect stock risk, simulate delay, and prepare recovery plan" }),
    });
    await loadAll(result);
  });

  document.getElementById("approve-recovery-btn")?.addEventListener("click", async () => {
    const res = await safeApi("/approve-recovery", {
      method: "POST",
      body: JSON.stringify({
        sku: targetSku,
        quantity: defaultQty,
        customer_message: firstDraftMsg,
      }),
    });
    await loadAll(res);
  });

  document.getElementById("reset-demo-btn")?.addEventListener("click", async () => {
    const res = await safeApi("/reset-demo", { method: "POST" });
    await loadAll(res);
  });
}

async function loadAll(latestAgentResult = null) {
  const [dash, invRaw, invListRaw, alertsRaw, actRaw, logsRaw] = await Promise.all([
    safeApi("/dashboard"),
    safeApi("/inventory"),
    safeApi("/invoices"),
    safeApi("/alerts"),
    safeApi("/activity"),
    safeApi("/recovery-logs"),
  ]);

  const inventory = normalizeList(invRaw, ["items", "inventory", "data"]);
  const invoices = normalizeList(invListRaw, ["invoices", "items", "data"]);
  const alerts = normalizeList(alertsRaw, ["alerts", "items", "data"]);
  const activity = normalizeList(actRaw, ["activity", "items", "data"]);
  const recoveryLogs = normalizeList(logsRaw, ["logs", "items", "data"]);

  renderKPIs(dash, alerts.length);
  renderInventory(inventory);
  renderInvoices(invoices, inventory);
  renderAlerts(alerts);
  renderAgentRunner(latestAgentResult, activity, alerts, recoveryLogs);
}
>>>>>>> 243f7e2 (Persist recovery logs, enforce invoice stock checks, and wire audit log + billing UI)

    renderRun(task, data);
    runHistory.unshift({ task, data });
    runHistory = runHistory.slice(0, 10);
    localStorage.setItem("bizpilot_runs", JSON.stringify(runHistory));
    renderHistory();
  } catch {
    alert("Backend not reachable on http://localhost:8000. Make sure the server is running.");
  } finally {
    runBtn.disabled = false;
    runBtn.textContent = "Run Autonomous Agent";
  }
});

// Copy Output Button
document.getElementById("copy-btn").addEventListener("click", () => {
  const text = document.getElementById("result-summary").textContent;
  navigator.clipboard.writeText(text);
  const btn = document.getElementById("copy-btn");
  btn.textContent = "Copied!";
  setTimeout(() => (btn.textContent = "Copy Output"), 1500);
});

// Clear History Button
document.getElementById("clear-history").addEventListener("click", () => {
  runHistory = [];
  localStorage.removeItem("bizpilot_runs");
  renderHistory();
});

checkHealth();
renderHistory();const API_BASE = "http://localhost:8000";

const statusBadge = document.getElementById("status-badge");
const domainSelect = document.getElementById("domain-select");
const taskInput = document.getElementById("task-input");
const runBtn = document.getElementById("run-btn");
const outputSection = document.getElementById("output-section");
const historyList = document.getElementById("history-list");

let runHistory = JSON.parse(localStorage.getItem("bizpilot_runs") || "[]");

async function api(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `HTTP ${res.status}`);
  }
  return data;
}

function normalizeList(data, keys = []) {
  if (Array.isArray(data)) return data;
  for (const k of keys) {
    if (Array.isArray(data?.[k])) return data[k];
  }
  return [];
}

// Preset Playbook Buttons
document.querySelectorAll(".chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (taskInput) taskInput.value = btn.getAttribute("data-task") || "";
    if (domainSelect && btn.getAttribute("data-domain")) {
      domainSelect.value = btn.getAttribute("data-domain");
    }
  });
});

// Check Backend Health
async function checkHealth() {
  if (!statusBadge) return;
  try {
    const data = await api("/health");
    if (data.status === "ok") {
      statusBadge.textContent = "● AI Engine Online";
      statusBadge.className = "badge online";
    }
  } catch {
    statusBadge.textContent = "● Backend Offline (port 8000)";
    statusBadge.className = "badge offline";
  }
}

// Render Command Center Run Output
function renderRun(task, data) {
  const runIdEl = document.getElementById("run-id");
  const runStatusEl = document.getElementById("run-status");
  const stepsList = document.getElementById("steps-list");
  const summaryEl = document.getElementById("result-summary");

  if (runIdEl) runIdEl.textContent = data.run_id || "run_local";
  if (runStatusEl) runStatusEl.textContent = data.status || "completed";

  if (stepsList) {
    stepsList.innerHTML = (data.steps || [])
      .map(
        (s) => `
        <div class="step-item">
          <div class="step-agent">Step ${s.step} • ${s.agent}</div>
          <div>${s.message}</div>
        </div>
      `
      )
      .join("");
  }

  if (summaryEl) {
    summaryEl.textContent =
      data.result?.summary || JSON.stringify(data.result, null, 2);
  }

  if (outputSection) outputSection.classList.remove("hidden");
}

// Render Sidebar History
function renderHistory() {
  if (!historyList) return;
  if (runHistory.length === 0) {
    historyList.innerHTML = `<li class="empty-history">No runs yet. Try a playbook!</li>`;
    return;
  }
  historyList.innerHTML = runHistory
    .map(
      (item, idx) =>
        `<li class="history-item" data-idx="${idx}">${item.task.slice(0, 48)}...</li>`
    )
    .join("");

  document.querySelectorAll(".history-item").forEach((el) => {
    el.addEventListener("click", () => {
      const saved = runHistory[el.getAttribute("data-idx")];
      if (taskInput) taskInput.value = saved.task;
      renderRun(saved.task, saved.data);
    });
  });
}

// Ensure Live Operations Panel Exists in Command Center
function ensureOpsContainer() {
  let ops = document.getElementById("bizpilot-live-ops");
  if (!ops) {
    ops = document.createElement("section");
    ops.id = "bizpilot-live-ops";
    ops.style.marginTop = "24px";
    const anchor = outputSection?.parentElement || document.querySelector("main") || document.body;
    anchor.appendChild(ops);
  }
  return ops;
}

// Render Live ERP State: KPIs, Inventory, Invoices, Recovery Approval & Audit Log
async function refreshLiveOperations(latestAgentData = null) {
  const ops = ensureOpsContainer();
  try {
    const [dash, invRaw, invoicesRaw, alertsRaw, logsRaw] = await Promise.all([
      api("/dashboard"),
      api("/inventory"),
      api("/invoices"),
      api("/alerts"),
      api("/recovery-logs"),
    ]);

    const inventory = normalizeList(invRaw, ["items", "inventory", "data"]);
    const invoices = normalizeList(invoicesRaw, ["invoices", "items", "data"]);
    const alerts = normalizeList(alertsRaw, ["alerts", "items", "data"]);
    const recoveryLogs = normalizeList(logsRaw, ["logs", "items", "data"]);

    const drafts = latestAgentData?.result?.customer_notifications || [];
    const targetSku = alerts[0]?.sku || drafts[0]?.sku || "SKU-105";
    const restockQty = Math.max(
      10,
      Number(alerts[0]?.reorder_level || 15) - Number(alerts[0]?.stock || 0)
    );
    const draftMsg =
      drafts[0]?.message || `Priority restock approved for ${targetSku}`;

    const skuOptions = inventory
      .map(
        (i) =>
          `<option value="${i.sku}">${i.sku} — ${i.name} (Stock: ${i.stock}, Price: ${i.price})</option>`
      )
      .join("");

    ops.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:20px;">
        <div class="card" style="padding:14px;border-radius:10px;border:1px solid rgba(255,255,255,0.12);">
          <div style="font-size:12px;opacity:0.75;">Total Revenue</div>
          <div style="font-size:22px;font-weight:700;">${dash.total_revenue ?? 0}</div>
        </div>
        <div class="card" style="padding:14px;border-radius:10px;border:1px solid rgba(255,255,255,0.12);">
          <div style="font-size:12px;opacity:0.75;">Invoices</div>
          <div style="font-size:22px;font-weight:700;">${dash.total_invoices ?? invoices.length}</div>
        </div>
        <div class="card" style="padding:14px;border-radius:10px;border:1px solid rgba(255,255,255,0.12);">
          <div style="font-size:12px;opacity:0.75;">Low-Stock Alerts</div>
          <div style="font-size:22px;font-weight:700;">${alerts.length}</div>
        </div>
        <div class="card" style="padding:14px;border-radius:10px;border:1px solid rgba(255,255,255,0.12);">
          <div style="font-size:12px;opacity:0.75;">Approved Recoveries</div>
          <div style="font-size:22px;font-weight:700;">${recoveryLogs.length}</div>
        </div>
      </div>

      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:20px;">
        <button id="approve-recovery-btn" type="button" class="btn-primary" style="padding:10px 16px;border-radius:8px;cursor:pointer;">
          Approve & Execute Recovery (${targetSku}, +${restockQty})
        </button>
        <button id="reset-demo-btn" type="button" style="padding:10px 14px;border-radius:8px;cursor:pointer;">
          Reset Demo Data
        </button>
      </div>

      <h3>Approved Recovery Audit Log (${recoveryLogs.length})</h3>
      ${
        recoveryLogs.length
          ? `<table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
              <thead>
                <tr>
                  <th style="text-align:left;padding:8px;border-bottom:1px solid rgba(255,255,255,0.15);">ID</th>
                  <th style="text-align:left;padding:8px;border-bottom:1px solid rgba(255,255,255,0.15);">SKU</th>
                  <th style="text-align:left;padding:8px;border-bottom:1px solid rgba(255,255,255,0.15);">Item</th>
                  <th style="text-align:left;padding:8px;border-bottom:1px solid rgba(255,255,255,0.15);">Stock Change</th>
                  <th style="text-align:left;padding:8px;border-bottom:1px solid rgba(255,255,255,0.15);">Customer Notification</th>
                  <th style="text-align:left;padding:8px;border-bottom:1px solid rgba(255,255,255,0.15);">Status</th>
                </tr>
              </thead>
              <tbody>
                ${recoveryLogs
                  .map(
                    (log) => `
                    <tr>
                      <td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.08);">${log.id}</td>
                      <td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.08);">${log.sku}</td>
                      <td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.08);">${log.item_name}</td>
                      <td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.08);">${log.previous_stock} &rarr; ${log.new_stock} (+${log.quantity_added})</td>
                      <td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.08);">${log.customer_message || "-"}</td>
                      <td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.08);"><strong>${log.status}</strong></td>
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table>`
          : `<p style="opacity:0.75;margin-bottom:20px;">No approved recoveries logged yet.</p>`
      }

      <h3>Create Invoice & Billing</h3>
      <form id="invoice-form" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;align-items:center;">
        <input id="inv-customer" type="text" placeholder="Customer name" required style="padding:8px;border-radius:6px;" />
        <select id="inv-sku" style="padding:8px;border-radius:6px;">${skuOptions}</select>
        <input id="inv-qty" type="number" min="1" value="1" required style="width:80px;padding:8px;border-radius:6px;" />
        <button type="submit" style="padding:8px 14px;border-radius:6px;cursor:pointer;">Create Invoice</button>
        <span id="invoice-status" style="font-size:13px;color:#f87171;"></span>
      </form>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px;">
        <div>
          <h4>Live Inventory</h4>
          <table style="width:100%;border-collapse:collapse;">
            <thead>
              <tr>
                <th style="text-align:left;padding:6px;border-bottom:1px solid rgba(255,255,255,0.15);">SKU</th>
                <th style="text-align:left;padding:6px;border-bottom:1px solid rgba(255,255,255,0.15);">Item</th>
                <th style="text-align:left;padding:6px;border-bottom:1px solid rgba(255,255,255,0.15);">Stock</th>
                <th style="text-align:left;padding:6px;border-bottom:1px solid rgba(255,255,255,0.15);">Price</th>
              </tr>
            </thead>
            <tbody>
              ${inventory
                .map(
                  (i) => `
                  <tr>
                    <td style="padding:6px;border-bottom:1px solid rgba(255,255,255,0.08);">${i.sku}</td>
                    <td style="padding:6px;border-bottom:1px solid rgba(255,255,255,0.08);">${i.name}</td>
                    <td style="padding:6px;border-bottom:1px solid rgba(255,255,255,0.08);">${i.stock}</td>
                    <td style="padding:6px;border-bottom:1px solid rgba(255,255,255,0.08);">${i.price}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>

        <div>
          <h4>Recent Invoices</h4>
          <table style="width:100%;border-collapse:collapse;">
            <thead>
              <tr>
                <th style="text-align:left;padding:6px;border-bottom:1px solid rgba(255,255,255,0.15);">ID</th>
                <th style="text-align:left;padding:6px;border-bottom:1px solid rgba(255,255,255,0.15);">Customer</th>
                <th style="text-align:left;padding:6px;border-bottom:1px solid rgba(255,255,255,0.15);">SKU</th>
                <th style="text-align:left;padding:6px;border-bottom:1px solid rgba(255,255,255,0.15);">Qty</th>
                <th style="text-align:left;padding:6px;border-bottom:1px solid rgba(255,255,255,0.15);">Total</th>
              </tr>
            </thead>
            <tbody>
              ${invoices
                .map(
                  (inv) => `
                  <tr>
                    <td style="padding:6px;border-bottom:1px solid rgba(255,255,255,0.08);">${inv.id}</td>
                    <td style="padding:6px;border-bottom:1px solid rgba(255,255,255,0.08);">${inv.customer}</td>
                    <td style="padding:6px;border-bottom:1px solid rgba(255,255,255,0.08);">${inv.sku}</td>
                    <td style="padding:6px;border-bottom:1px solid rgba(255,255,255,0.08);">${inv.quantity}</td>
                    <td style="padding:6px;border-bottom:1px solid rgba(255,255,255,0.08);">${inv.total}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("invoice-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const customer = document.getElementById("inv-customer")?.value.trim();
      const sku = document.getElementById("inv-sku")?.value;
      const quantity = Number(document.getElementById("inv-qty")?.value || 1);
      const statusEl = document.getElementById("invoice-status");
      if (!customer || !sku || quantity <= 0) return;
      try {
        await api("/invoices", {
          method: "POST",
          body: JSON.stringify({ customer, sku, quantity }),
        });
        await refreshLiveOperations(latestAgentData);
      } catch (err) {
        if (statusEl) statusEl.textContent = err.message || "Invoice failed";
      }
    });

    document.getElementById("approve-recovery-btn")?.addEventListener("click", async () => {
      await api("/approve-recovery", {
        method: "POST",
        body: JSON.stringify({
          sku: targetSku,
          quantity: restockQty,
          customer_message: draftMsg,
        }),
      });
      await refreshLiveOperations(latestAgentData);
    });

    document.getElementById("reset-demo-btn")?.addEventListener("click", async () => {
      await api("/reset-demo", { method: "POST" });
      await refreshLiveOperations(null);
    });
  } catch {
    ops.innerHTML = `<p style="opacity:0.75;">Start backend on port 8000 to view live inventory, invoices, and recovery audit logs.</p>`;
  }
}

// Execute Agent Task
if (runBtn) {
  runBtn.addEventListener("click", async () => {
    const task = taskInput?.value.trim();
    if (!task) return alert("Select a playbook or enter a business task first.");

    runBtn.disabled = true;
    runBtn.textContent = "Agents Executing...";

    try {
      const data = await api("/run-agent", {
        method: "POST",
        body: JSON.stringify({
          task,
          context: { domain: domainSelect?.value || "retail", currency: "INR" },
        }),
      });

      renderRun(task, data);
      runHistory.unshift({ task, data });
      runHistory = runHistory.slice(0, 10);
      localStorage.setItem("bizpilot_runs", JSON.stringify(runHistory));
      renderHistory();
      await refreshLiveOperations(data);
    } catch {
      alert("Backend not reachable on http://localhost:8000. Make sure the server is running.");
    } finally {
      runBtn.disabled = false;
      runBtn.textContent = "Run Autonomous Agent";
    }
  });
}

// Copy Output Button
document.getElementById("copy-btn")?.addEventListener("click", () => {
  const text = document.getElementById("result-summary")?.textContent || "";
  navigator.clipboard.writeText(text);
  const btn = document.getElementById("copy-btn");
  if (btn) {
    btn.textContent = "Copied!";
    setTimeout(() => (btn.textContent = "Copy Output"), 1500);
  }
});

// Clear History Button
document.getElementById("clear-history")?.addEventListener("click", () => {
  runHistory = [];
  localStorage.removeItem("bizpilot_runs");
  renderHistory();
});

checkHealth();
renderHistory();
refreshLiveOperations();