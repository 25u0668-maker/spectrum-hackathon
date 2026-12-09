const API_BASE = "http://localhost:8000";

// Initial Business State (Persisted in localStorage so all user inputs save live)
const defaultState = {
  customers: [
    { name: "Aarav Retail", phone: "+91 98450 11223", city: "Tumakuru", due: 0 },
    { name: "Meera Stores", phone: "+91 98450 44556", city: "Bengaluru", due: 18600 },
    { name: "Patel Provision", phone: "+91 98450 77889", city: "Mysuru", due: 27200 }
  ],
  suppliers: [
    { name: "Coorg Roasters", cat: "Beverages", contact: "orders@coorg.in", days: 2 },
    { name: "Annapurna Agro", cat: "Pantry staples", contact: "+91 99001 22334", days: 3 }
  ],
  products: [
    { name: "Rock Salt · 1 kg", cat: "Pantry staples", price: 45, stock: 64, min: 20 },
    { name: "Basmati Rice · 5 kg", cat: "Pantry staples", price: 480, stock: 18, min: 35 },
    { name: "Sunflower Oil · 1 L", cat: "Pantry staples", price: 145, stock: 9, min: 25 },
    { name: "Assam Tea · 250 g", cat: "Beverages", price: 120, stock: 11, min: 24 },
    { name: "Toor Dal · 1 kg", cat: "Pantry staples", price: 160, stock: 14, min: 22 },
    { name: "Instant Coffee · 100 g", cat: "Beverages", price: 210, stock: 0, min: 15 },
    { name: "Dishwash Gel · 750 ml", cat: "Household", price: 110, stock: 42, min: 15 }
  ],
  movements: [
    { date: "9 Dec", product: "Rock Salt · 1 kg", type: "IN", qty: 30, note: "PO-101 Restock" }
  ],
  invoices: [
    { id: "TXN-1048", client: "Aarav Retail", amount: 12450, status: "Paid", date: "9 Dec" },
    { id: "TXN-1047", client: "Meera Stores", amount: 18600, status: "Pending", date: "9 Dec" },
    { id: "TXN-1046", client: "Sharma Supermart", amount: 8420, status: "Paid", date: "8 Dec" },
    { id: "TXN-1045", client: "Patel Provision", amount: 27200, status: "Overdue", date: "6 Dec" }
  ],
  orders: [
    { id: "PO-201", supplier: "Annapurna Agro", item: "Basmati Rice · 5 kg x 52", cost: 24960, status: "Pending" }
  ],
  payments: [
    { party: "Aarav Retail", mode: "UPI", dir: "Received", amount: 12450 }
  ],
  accounts: [
    { title: "Warehouse Electricity", cat: "Rent & Utilities", amount: 4200 }
  ],
  recovery: [
    { type: "Overdue Invoice Recovery", target: "Patel Provision", value: 27200, action: "WhatsApp Reminder Queued" }
  ],
  network: [
    { store: "Sri Lakshmi Mart", action: "Request Stock", item: "Basmati Rice · 5 kg x 10", status: "Active" }
  ]
};

let state = JSON.parse(localStorage.getItem("stockify_state")) || defaultState;
function saveState() {
  localStorage.setItem("stockify_state", JSON.stringify(state));
  renderAll();
}

// 1. Navigation Switching
function switchView(viewName) {
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.view === viewName));
  document.querySelectorAll(".view-section").forEach(sec => sec.classList.add("hidden"));
  document.getElementById(`view-${viewName}`).classList.remove("hidden");
}

document.querySelectorAll(".nav-item").forEach(btn => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});
document.querySelectorAll("[data-jump]").forEach(btn => {
  btn.addEventListener("click", () => switchView(btn.dataset.jump));
});
document.getElementById("notif-btn").addEventListener("click", () => switchView("products"));

// 2. Backend Health Check
async function checkBackend() {
  const badge = document.getElementById("backend-badge");
  try {
    const res = await fetch(`${API_BASE}/health`);
    const data = await res.json();
    if (data.status === "ok") {
      badge.textContent = "● AI Engine Online";
      badge.className = "status-pill online";
    }
  } catch {
    badge.textContent = "● Local Workspace Mode";
    badge.className = "status-pill offline";
  }
}

// 3. Render Sales Performance SVG Chart
const chartData = {
  daily: { total: "₹94,500", labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], sales: [12, 15, 14, 18, 16, 19.5], purch: [8, 9, 8.5, 10, 9.5, 11] },
  weekly: { total: "₹6,85,000", labels: ["W1", "W2", "W3", "W4", "W5", "W6"], sales: [95, 105, 112, 108, 125, 140], purch: [60, 65, 70, 68, 74, 82] },
  monthly: { total: "₹28,50,000", labels: ["Jun", "Jul", "Aug", "Sept", "Oct", "Nov"], sales: [4.2, 3.9, 4.8, 4.55, 5.1, 5.95], purch: [2.8, 2.8, 2.95, 3.15, 3.25, 3.85] }
};

function renderChart(range = "monthly") {
  const d = chartData[range];
  document.getElementById("chart-total").textContent = d.total;
  const max = Math.max(...d.sales) * 1.1;
  const ptsSales = d.sales.map((v, i) => `${60 + i * 130},${190 - (v / max) * 165}`).join(" ");
  const ptsPurch = d.purch.map((v, i) => `${60 + i * 130},${190 - (v / max) * 165}`).join(" ");

  document.getElementById("sales-svg").innerHTML = `
    <polyline fill="none" stroke="#10b981" stroke-width="3" points="${ptsSales}" />
    <polyline fill="none" stroke="#9ca3af" stroke-width="2" stroke-dasharray="5,5" points="${ptsPurch}" />
    ${d.labels.map((lbl, i) => `<text x="${50 + i * 130}" y="212" fill="#9ca3af" font-size="12">${lbl}</text>`).join("")}
  `;
}

document.querySelectorAll("#chart-range .seg-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#chart-range .seg-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    renderChart(btn.dataset.range);
  });
});

// 4. Render All Tables, KPIs & Dashboard Lists
function renderAll(filter = "") {
  const q = filter.toLowerCase();

  // KPIs
  const lowItems = state.products.filter(p => p.stock <= p.min);
  const invValue = state.products.reduce((acc, p) => acc + p.price * p.stock, 0);
  const totalSales = 2850000 + state.invoices.filter(i => i.status === "Paid").reduce((a, b) => a + b.amount, 0);

  document.getElementById("kpi-sales").textContent = `₹${totalSales.toLocaleString("en-IN")}`;
  document.getElementById("kpi-inv-val").textContent = `₹${(1280000 + invValue).toLocaleString("en-IN")}`;
  document.getElementById("donut-val").textContent = `₹${(1280000 + invValue).toLocaleString("en-IN")}`;
  document.getElementById("kpi-low-stock").textContent = String(lowItems.length).padStart(2, "0");
  document.getElementById("low-badge").textContent = `! ${lowItems.length} items`;
  document.getElementById("alert-count").textContent = lowItems.length;
  document.getElementById("kpi-total-prod").textContent = String(state.products.length).padStart(2, "0");

  // Category Breakdown
  const cats = [
    { name: "Pantry staples", pct: "35%", color: "#10b981" },
    { name: "Household", pct: "25%", color: "#34d399" },
    { name: "Beverages", pct: "20%", color: "#6ee7b7" },
    { name: "Fresh & dairy", pct: "15%", color: "#d4b483" },
    { name: "Other", pct: "5%", color: "#6b7280" }
  ];
  document.getElementById("cat-list").innerHTML = cats.map(c =>
    `<li><span><i class="dot" style="background:${c.color}"></i>${c.name}</span><strong>${c.pct}</strong></li>`
  ).join("");

  // Quick Stock Status on Dashboard
  document.getElementById("quick-stock-list").innerHTML = state.products.slice(0, 3).map(p => {
    const badge = p.stock === 0 ? `<span class="pill red">Out of stock</span>` : p.stock <= p.min ? `<span class="pill amber">Low stock</span>` : `<span class="pill green">Available</span>`;
    return `<div class="list-row"><span>${p.name} · ${p.stock} units</span>${badge}</div>`;
  }).join("");

  // Low Stock Alerts Card
  document.getElementById("low-stock-list").innerHTML = lowItems.map(p => `
    <div class="list-row">
      <div><strong>${p.name}</strong><div class="muted">${p.stock} available · ${p.min} minimum · Reorder ${Math.max(p.min * 2 - p.stock, 10)}</div></div>
      <span class="pill ${p.stock === 0 ? "red" : "amber"}">${p.stock === 0 ? "Out of stock" : "Low stock"}</span>
    </div>
  `).join("");

  // Recent Transactions on Dashboard
  document.getElementById("dash-tx-list").innerHTML = state.invoices.slice(0, 4).map(tx => {
    const cls = tx.status === "Paid" ? "green" : tx.status === "Pending" ? "amber" : "red";
    return `<div class="list-row"><div><strong>${tx.client}</strong><div class="muted">${tx.id} · ${tx.date}</div></div><div><strong>₹${tx.amount.toLocaleString("en-IN")}</strong> <span class="pill ${cls}">${tx.status}</span></div></div>`;
  }).join("");

  // Tables for Each Feature Page
  document.getElementById("tbody-customers").innerHTML = state.customers.filter(c => c.name.toLowerCase().includes(q)).map(c =>
    `<tr><td>${c.name}</td><td>${c.phone}</td><td>${c.city}</td><td>₹${c.due.toLocaleString("en-IN")}</td></tr>`
  ).join("");

  document.getElementById("tbody-suppliers").innerHTML = state.suppliers.map(s =>
    `<tr><td>${s.name}</td><td>${s.cat}</td><td>${s.contact}</td><td>${s.days} days</td></tr>`
  ).join("");

  document.getElementById("tbody-products").innerHTML = state.products.filter(p => p.name.toLowerCase().includes(q)).map(p => {
    const badge = p.stock === 0 ? `<span class="pill red">Out of stock</span>` : p.stock <= p.min ? `<span class="pill amber">Low stock</span>` : `<span class="pill green">Available</span>`;
    return `<tr><td>${p.name}</td><td>${p.cat}</td><td>₹${p.price}</td><td>${p.stock} / ${p.min}</td><td>${badge}</td></tr>`;
  }).join("");

  document.getElementById("mov-product").innerHTML = state.products.map((p, i) => `<option value="${i}">${p.name} (${p.stock} in stock)</option>`).join("");
  document.getElementById("tbody-movements").innerHTML = state.movements.map(m =>
    `<tr><td>${m.date}</td><td>${m.product}</td><td><span class="pill ${m.type === "IN" ? "green" : "amber"}">${m.type}</span></td><td>${m.qty}</td><td>${m.note}</td></tr>`
  ).join("");

  document.getElementById("tbody-invoices").innerHTML = state.invoices.filter(i => i.client.toLowerCase().includes(q)).map((inv, idx) => {
    const cls = inv.status === "Paid" ? "green" : inv.status === "Pending" ? "amber" : "red";
    return `<tr><td>${inv.id}</td><td>${inv.client}</td><td>₹${inv.amount.toLocaleString("en-IN")}</td><td><span class="pill ${cls}">${inv.status}</span></td><td>${inv.status !== "Paid" ? `<button class="link-btn" onclick="markPaid(${idx})">Mark Paid</button>` : "✓"}</td></tr>`;
  }).join("");

  document.getElementById("tbody-orders").innerHTML = state.orders.map(o =>
    `<tr><td>${o.id}</td><td>${o.supplier}</td><td>${o.item}</td><td>₹${o.cost.toLocaleString("en-IN")}</td><td><span class="pill amber">${o.status}</span></td></tr>`
  ).join("");

  document.getElementById("tbody-payments").innerHTML = state.payments.map(p =>
    `<tr><td>${p.party}</td><td>${p.mode}</td><td><span class="pill ${p.dir === "Received" ? "green" : "amber"}">${p.dir}</span></td><td>₹${p.amount.toLocaleString("en-IN")}</td></tr>`
  ).join("");

  document.getElementById("tbody-accounts").innerHTML = state.accounts.map(a =>
    `<tr><td>${a.title}</td><td>${a.cat}</td><td>₹${a.amount.toLocaleString("en-IN")}</td></tr>`
  ).join("");

  document.getElementById("tbody-recovery").innerHTML = state.recovery.map(r =>
    `<tr><td>${r.type}</td><td>${r.target}</td><td>₹${r.value.toLocaleString("en-IN")}</td><td><span class="pill green">${r.action}</span></td></tr>`
  ).join("");

  document.getElementById("tbody-network").innerHTML = state.network.map(n =>
    `<tr><td>${n.store}</td><td>${n.action}</td><td>${n.item}</td><td><span class="pill green">${n.status}</span></td></tr>`
  ).join("");
}

window.markPaid = (idx) => { state.invoices[idx].status = "Paid"; saveState(); };

// 5. Form Submissions for Every Feature
document.getElementById("form-customers").addEventListener("submit", e => {
  e.preventDefault();
  state.customers.unshift({ name: document.getElementById("cust-name").value, phone: document.getElementById("cust-phone").value, city: document.getElementById("cust-city").value || "Local", due: Number(document.getElementById("cust-due").value || 0) });
  e.target.reset(); saveState();
});

document.getElementById("form-suppliers").addEventListener("submit", e => {
  e.preventDefault();
  state.suppliers.unshift({ name: document.getElementById("sup-name").value, cat: document.getElementById("sup-cat").value, contact: document.getElementById("sup-contact").value, days: Number(document.getElementById("sup-days").value || 2) });
  e.target.reset(); saveState();
});

document.getElementById("form-products").addEventListener("submit", e => {
  e.preventDefault();
  state.products.unshift({ name: document.getElementById("prod-name").value, cat: document.getElementById("prod-cat").value, price: Number(document.getElementById("prod-price").value), stock: Number(document.getElementById("prod-stock").value), min: Number(document.getElementById("prod-min").value) });
  e.target.reset(); saveState();
});

document.getElementById("form-movements").addEventListener("submit", e => {
  e.preventDefault();
  const idx = Number(document.getElementById("mov-product").value);
  const type = document.getElementById("mov-type").value;
  const qty = Number(document.getElementById("mov-qty").value);
  state.products[idx].stock = type === "IN" ? state.products[idx].stock + qty : Math.max(0, state.products[idx].stock - qty);
  state.movements.unshift({ date: "9 Dec", product: state.products[idx].name, type, qty, note: document.getElementById("mov-note").value || "Manual entry" });
  e.target.reset(); saveState();
});

document.getElementById("form-invoices").addEventListener("submit", e => {
  e.preventDefault();
  state.invoices.unshift({ id: `TXN-${1049 + state.invoices.length}`, client: document.getElementById("inv-client").value, amount: Number(document.getElementById("inv-amount").value), status: document.getElementById("inv-status").value, date: "9 Dec" });
  e.target.reset(); saveState();
});

document.getElementById("form-orders").addEventListener("submit", e => {
  e.preventDefault();
  state.orders.unshift({ id: `PO-${202 + state.orders.length}`, supplier: document.getElementById("po-supplier").value, item: document.getElementById("po-item").value, cost: Number(document.getElementById("po-cost").value), status: "Dispatched" });
  e.target.reset(); saveState();
});

document.getElementById("form-payments").addEventListener("submit", e => {
  e.preventDefault();
  state.payments.unshift({ party: document.getElementById("pay-party").value, mode: document.getElementById("pay-mode").value, dir: document.getElementById("pay-dir").value, amount: Number(document.getElementById("pay-amount").value) });
  e.target.reset(); saveState();
});

document.getElementById("form-accounts").addEventListener("submit", e => {
  e.preventDefault();
  state.accounts.unshift({ title: document.getElementById("acc-title").value, cat: document.getElementById("acc-cat").value, amount: Number(document.getElementById("acc-amount").value) });
  e.target.reset(); saveState();
});

document.getElementById("form-recovery").addEventListener("submit", e => {
  e.preventDefault();
  state.recovery.unshift({ type: document.getElementById("rec-type").value, target: document.getElementById("rec-target").value, value: Number(document.getElementById("rec-value").value), action: "AI Recovery Triggered" });
  e.target.reset(); saveState();
});

document.getElementById("form-network").addEventListener("submit", e => {
  e.preventDefault();
  state.network.unshift({ store: document.getElementById("net-store").value, action: document.getElementById("net-action").value, item: document.getElementById("net-item").value, status: "Broadcast Sent" });
  e.target.reset(); saveState();
});

// 6. AI Intelligence Forecast
document.getElementById("form-intelligence").addEventListener("submit", e => {
  e.preventDefault();
  const type = document.getElementById("intel-type").value;
  const param = document.getElementById("intel-param").value;
  const lowNames = state.products.filter(p => p.stock <= p.min).map(p => p.name).join(", ");
  document.getElementById("intel-result").textContent =
`[${type.toUpperCase()} — TARGET: ${param}]
• Current Low-Stock Risk Items: ${lowNames || "None"}
• Overdue Receivables: ₹${state.invoices.filter(i => i.status !== "Paid").reduce((a, b) => a + b.amount, 0).toLocaleString("en-IN")}
• AI Recommendation: Reorder flagged SKUs within 48 hours and send automated payment links to pending accounts.`;
  document.getElementById("intel-output").classList.remove("hidden");
});

// 7. Autonomous AI Agents (Wired to localhost:8000/run-agent + Smart Fallback)
document.querySelectorAll(".chip").forEach(c => c.addEventListener("click", () => {
  document.getElementById("agent-task").value = c.dataset.task;
}));

document.getElementById("form-agents").addEventListener("submit", async e => {
  e.preventDefault();
  const task = document.getElementById("agent-task").value.trim();
  const btn = document.getElementById("agent-run-btn");
  btn.disabled = true; btn.textContent = "Agents Executing...";

  const context = {
    low_stock_items: state.products.filter(p => p.stock <= p.min),
    unpaid_invoices: state.invoices.filter(i => i.status !== "Paid")
  };

  let data;
  try {
    const res = await fetch(`${API_BASE}/run-agent`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task, context })
    });
    if (!res.ok) throw new Error();
    data = await res.json();
  } catch {
    const lowList = context.low_stock_items.map(p => `- ${p.name}: ${p.stock} left (Reorder ${p.min * 2})`).join("\n");
    const dueList = context.unpaid_invoices.map(i => `- ${i.client}: ₹${i.amount} (${i.status})`).join("\n");
    data = {
      run_id: `stk_${Date.now().toString().slice(-4)}`,
      steps: [
        { step: 1, agent: "planner_agent", message: `Scanned ${state.products.length} products and ${state.invoices.length} invoices.` },
        { step: 2, agent: "inventory_finance_agent", message: `Detected ${context.low_stock_items.length} low-stock SKUs and ${context.unpaid_invoices.length} unpaid invoices.` },
        { step: 3, agent: "action_executor", message: "Drafted ready-to-approve operational actions." }
      ],
      result: {
        summary: `TASK: ${task}\n\nLOW STOCK REPLENISHMENT:\n${lowList || "All stock healthy"}\n\nPENDING / OVERDUE INVOICES:\n${dueList || "All invoices settled"}`
      }
    };
  } finally {
    btn.disabled = false; btn.textContent = "Run Autonomous Agent";
  }

  document.getElementById("run-id").textContent = data.run_id;
  document.getElementById("agent-steps").innerHTML = (data.steps || []).map(s =>
    `<div class="step-card"><strong>STEP ${s.step} • ${s.agent.toUpperCase()}</strong><div>${s.message}</div></div>`
  ).join("");
  document.getElementById("agent-summary").value = data.result?.summary || JSON.stringify(data.result);
  document.getElementById("approval-badge").textContent = "⏳ Awaiting Owner Approval";
  document.getElementById("approval-badge").className = "pill amber";
  document.getElementById("approve-agent-btn").disabled = false;
  document.getElementById("agent-pipeline").classList.remove("hidden");
});

document.getElementById("copy-agent-btn").addEventListener("click", () => {
  navigator.clipboard.writeText(document.getElementById("agent-summary").value);
});

document.getElementById("approve-agent-btn").addEventListener("click", () => {
  document.getElementById("approval-badge").textContent = "✅ Approved & Dispatched";
  document.getElementById("approval-badge").className = "pill green";
  document.getElementById("approve-agent-btn").disabled = true;
});

document.getElementById("global-search").addEventListener("input", e => renderAll(e.target.value));

checkBackend();
renderChart("monthly");
renderAll();