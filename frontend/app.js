const API_BASE = "http://localhost:8000";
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
  if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
  return data;
}

function normalizeList(data, keys = []) {
  if (Array.isArray(data)) return data;
  for (const k of keys) if (Array.isArray(data?.[k])) return data[k];
  return [];
}

document.querySelectorAll(".chip").forEach(btn => {
  btn.addEventListener("click", () => {
    if (taskInput) taskInput.value = btn.getAttribute("data-task") || "";
    if (domainSelect && btn.getAttribute("data-domain")) domainSelect.value = btn.getAttribute("data-domain");
  });
});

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

function renderRun(task, data) {
  const runIdEl = document.getElementById("run-id");
  const runStatusEl = document.getElementById("run-status");
  const stepsList = document.getElementById("steps-list");
  const summaryEl = document.getElementById("result-summary");
  if (runIdEl) runIdEl.textContent = data.run_id || "run_local";
  if (runStatusEl) runStatusEl.textContent = data.status || "completed";
  if (stepsList) {
    stepsList.innerHTML = (data.steps || []).map((s, i) => {
      const label = typeof s === "string"
        ? s
        : `Step ${s.step || i + 1} • ${s.agent || "Agent"}: ${s.message || ""}`;
      return `<div class="step-item">${label}</div>`;
    }).join("");
  }
  if (summaryEl) summaryEl.textContent = data.result?.summary || JSON.stringify(data.result, null, 2);
  if (outputSection) outputSection.classList.remove("hidden");
}

function renderHistory() {
  if (!historyList) return;
  if (!runHistory.length) {
    historyList.innerHTML = `<li class="empty-history">No runs yet. Try a playbook!</li>`;
    return;
  }
  historyList.innerHTML = runHistory.map((item, idx) => `<li class="history-item" data-idx="${idx}">${item.task.slice(0, 48)}...</li>`).join("");
  document.querySelectorAll(".history-item").forEach(el => {
    el.addEventListener("click", () => {
      const saved = runHistory[el.getAttribute("data-idx")];
      if (taskInput) taskInput.value = saved.task;
      renderRun(saved.task, saved.data);
    });
  });
}

function ensureOpsContainer() {
  let ops = document.getElementById("bizpilot-live-ops");
  if (!ops) {
    ops = document.createElement("section");
    ops.id = "bizpilot-live-ops";
    ops.style.marginTop = "24px";
    (outputSection?.parentElement || document.querySelector("main") || document.body).appendChild(ops);
  }
  return ops;
}

async function refreshLiveOperations(latestAgentData = null) {
  const ops = ensureOpsContainer();
  try {
    const [dash, invRaw, invoicesRaw, alertsRaw, logsRaw] = await Promise.all([
      api("/dashboard"), api("/inventory"), api("/invoices"), api("/alerts"), api("/recovery-logs")
    ]);
    const inventory = normalizeList(invRaw, ["items", "inventory", "data"]);
    const invoices = normalizeList(invoicesRaw, ["invoices", "items", "data"]);
    const alerts = normalizeList(alertsRaw, ["alerts", "items", "data"]);
    const recoveryLogs = normalizeList(logsRaw, ["logs", "items", "data"]);
    const drafts = latestAgentData?.result?.customer_notifications || [];
    const defaultSku = alerts[0]?.sku || drafts[0]?.sku || inventory[0]?.sku || "SKU-105";
    const defaultQty = Math.max(10, Number(alerts[0]?.reorder_level || 15) - Number(alerts[0]?.stock || 0));
    const defaultMsg = drafts[0]?.message || `Priority restock approved for ${defaultSku}`;

    const skuOptions = inventory.map(i =>
      `<option value="${i.sku}" ${i.sku === defaultSku ? "selected" : ""}>${i.sku} — ${i.name} (Stock: ${i.stock}, Price: ${i.price})</option>`
    ).join("");

    ops.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:20px;">
        <div class="card" style="padding:14px;border-radius:10px;"><div>Total Revenue</div><div style="font-size:22px;font-weight:700;">${dash.total_revenue ?? 0}</div></div>
        <div class="card" style="padding:14px;border-radius:10px;"><div>Invoices</div><div style="font-size:22px;font-weight:700;">${dash.total_invoices ?? invoices.length}</div></div>
        <div class="card" style="padding:14px;border-radius:10px;"><div>Low-Stock Alerts</div><div style="font-size:22px;font-weight:700;">${alerts.length}</div></div>
        <div class="card" style="padding:14px;border-radius:10px;"><div>Approved Recoveries</div><div style="font-size:22px;font-weight:700;">${recoveryLogs.length}</div></div>
      </div>

      <h3>Approve & Execute Recovery (Custom Inputs)</h3>
      <form id="recovery-form" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:20px;">
        <select id="rec-sku">${skuOptions}</select>
        <input id="rec-qty" type="number" min="1" value="${defaultQty}" required style="width:90px;" />
        <input id="rec-msg" type="text" value="${defaultMsg.replace(/"/g, "&quot;")}" placeholder="Customer notification message" style="min-width:260px;flex:1;" />
        <button id="approve-recovery-btn" type="submit">Approve & Execute Recovery</button>
        <button id="reset-demo-btn" type="button">Reset Demo Data</button>
        <span id="recovery-status" style="color:#f87171;"></span>
      </form>

      <h3>Approved Recovery Audit Log (${recoveryLogs.length})</h3>
      ${recoveryLogs.length ? `<table style="width:100%;border-collapse:collapse;margin-bottom:20px;"><thead><tr><th>ID</th><th>SKU</th><th>Item</th><th>Stock Change</th><th>Customer Notification</th><th>Status</th></tr></thead><tbody>${recoveryLogs.map(log => `<tr><td>${log.id}</td><td>${log.sku}</td><td>${log.item_name}</td><td>${log.previous_stock} -> ${log.new_stock} (+${log.quantity_added})</td><td>${log.customer_message || "-"}</td><td><strong>${log.status}</strong></td></tr>`).join("")}</tbody></table>` : `<p>No approved recoveries logged yet.</p>`}

      <h3>Create Invoice & Billing</h3>
      <form id="invoice-form" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        <input id="inv-customer" type="text" placeholder="Customer name" required />
        <select id="inv-sku">${skuOptions}</select>
        <input id="inv-qty" type="number" min="1" value="1" required style="width:80px;" />
        <button type="submit">Create Invoice</button>
        <span id="invoice-status" style="color:#f87171;"></span>
      </form>

      <h4>Live Inventory</h4>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;"><thead><tr><th>SKU</th><th>Item</th><th>Stock</th><th>Price</th></tr></thead><tbody>${inventory.map(i => `<tr><td>${i.sku}</td><td>${i.name}</td><td>${i.stock}</td><td>${i.price}</td></tr>`).join("")}</tbody></table>

      <h4>Recent Invoices</h4>
      <table style="width:100%;border-collapse:collapse;"><thead><tr><th>ID</th><th>Customer</th><th>SKU</th><th>Qty</th><th>Total</th></tr></thead><tbody>${invoices.map(inv => `<tr><td>${inv.id}</td><td>${inv.customer}</td><td>${inv.sku}</td><td>${inv.quantity}</td><td>${inv.total}</td></tr>`).join("")}</tbody></table>
    `;

    document.getElementById("recovery-form")?.addEventListener("submit", async e => {
      e.preventDefault();
      const sku = document.getElementById("rec-sku")?.value;
      const quantity = Number(document.getElementById("rec-qty")?.value || 0);
      const customer_message = document.getElementById("rec-msg")?.value.trim() || "";
      const statusEl = document.getElementById("recovery-status");
      if (!sku || quantity <= 0) return;
      try {
        await api("/approve-recovery", {
          method: "POST",
          body: JSON.stringify({ sku, quantity, customer_message }),
        });
        await refreshLiveOperations(latestAgentData);
      } catch (err) {
        if (statusEl) statusEl.textContent = err.message || "Recovery failed";
      }
    });

    document.getElementById("invoice-form")?.addEventListener("submit", async e => {
      e.preventDefault();
      const customer = document.getElementById("inv-customer")?.value.trim();
      const sku = document.getElementById("inv-sku")?.value;
      const quantity = Number(document.getElementById("inv-qty")?.value || 1);
      const statusEl = document.getElementById("invoice-status");
      if (!customer || !sku || quantity <= 0) return;
      try {
        await api("/invoices", { method: "POST", body: JSON.stringify({ customer, sku, quantity }) });
        await refreshLiveOperations(latestAgentData);
      } catch (err) {
        if (statusEl) statusEl.textContent = err.message || "Invoice failed";
      }
    });

    document.getElementById("reset-demo-btn")?.addEventListener("click", async () => {
      await api("/reset-demo", { method: "POST" });
      await refreshLiveOperations(null);
    });
  } catch {
    ops.innerHTML = `<p>Start backend on port 8000 to view live inventory, invoices, and recovery audit logs.</p>`;
  }
}

if (runBtn) {
  runBtn.addEventListener("click", async () => {
    const task = taskInput?.value.trim();
    if (!task) return alert("Select a playbook or enter a business task first.");
    runBtn.disabled = true;
    runBtn.textContent = "Agents Executing...";
    try {
      const data = await api("/run-agent", {
        method: "POST",
        body: JSON.stringify({ task, context: { domain: domainSelect?.value || "retail", currency: "INR" } }),
      });
      renderRun(task, data);
      runHistory.unshift({ task, data });
      runHistory = runHistory.slice(0, 10);
      localStorage.setItem("bizpilot_runs", JSON.stringify(runHistory));
      renderHistory();
      await refreshLiveOperations(data);
    } catch (err) {
      alert(err.message || "Backend not reachable on http://localhost:8000.");
    } finally {
      runBtn.disabled = false;
      runBtn.textContent = "Run Autonomous Agent";
    }
  });
}

document.getElementById("copy-btn")?.addEventListener("click", () => {
  const text = document.getElementById("result-summary")?.textContent || "";
  navigator.clipboard.writeText(text);
  const btn = document.getElementById("copy-btn");
  if (btn) { btn.textContent = "Copied!"; setTimeout(() => (btn.textContent = "Copy Output"), 1500); }
});

document.getElementById("clear-history")?.addEventListener("click", () => {
  runHistory = [];
  localStorage.removeItem("bizpilot_runs");
  renderHistory();
});

checkHealth();
renderHistory();
refreshLiveOperations();