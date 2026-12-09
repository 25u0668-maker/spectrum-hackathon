const API_BASE = "http://localhost:8000";

const defaultState = {
  customers: [
    { name: "Aarav Retail", phone: "+91 98450 11223", city: "Tumakuru", due: 0 },
    { name: "Meera Stores", phone: "+91 98450 44556", city: "Bengaluru", due: 18600 },
    { name: "Sharma Supermart", phone: "+91 98450 33221", city: "Hubballi", due: 0 },
    { name: "Patel Provision", phone: "+91 98450 77889", city: "Mysuru", due: 27200 }
  ],
  suppliers: [
    { name: "Annapurna Agro", cat: "Pantry staples", contact: "+91 99001 22334", days: 2 },
    { name: "Coorg Roasters", cat: "Beverages", contact: "orders@coorg.in", days: 3 }
  ],
  products: [
    { name: "Rock Salt · 1 kg", cat: "Pantry staples", price: 45, stock: 64, min: 20 },
    { name: "Basmati Rice · 5 kg", cat: "Pantry staples", price: 480, stock: 18, min: 35 },
    { name: "Sunflower Oil · 1 L", cat: "Pantry staples", price: 145, stock: 9, min: 25 },
    { name: "Assam Tea · 250 g", cat: "Beverages", price: 120, stock: 11, min: 24 },
    { name: "Toor Dal · 1 kg", cat: "Pantry staples", price: 160, stock: 14, min: 22 },
    { name: "Instant Coffee · 100 g", cat: "Beverages", price: 210, stock: 0, min: 15 }
  ],
  movements: [
    { date: "9 Dec", product: "Rock Salt · 1 kg", type: "IN", qty: 30, note: "PO-201 Restock" }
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
  ],
  audit: [
    { time: "9 Dec, 10:30 PM", actor: "John Doe", module: "Workspace", details: "Initialized Stockify Business Overview" }
  ]
};

let state = JSON.parse(localStorage.getItem("stockify_v2")) || defaultState;

function logAudit(module, details, actor = "John Doe") {
  const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  state.audit.unshift({ time: `9 Dec, ${time}`, actor, module, details });
}

function saveState() {
  localStorage.setItem("stockify_v2", JSON.stringify(state));
  renderAll();
}

// Sidebar Collapse & Navigation
document.getElementById("collapse-sidebar").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("collapsed");
});

function switchView(viewName) {
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.view === viewName));
  document.querySelectorAll(".view-section").forEach(sec => sec.classList.add("hidden"));
  document.getElementById(`view-${viewName}`).classList.remove("hidden");
}

document.querySelectorAll(".nav-item").forEach(btn => btn.addEventListener("click", () => switchView(btn.dataset.view)));
document.querySelectorAll("[data-jump]").forEach(btn => btn.addEventListener("click", () => switchView(btn.dataset.jump)));
document.getElementById("notif-btn").addEventListener("click", () => switchView("products"));

// Backend Health Check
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
    badge.textContent = "● Local Workspace";
    badge.className = "status-pill offline";
  }
}

// Sales Performance Area Chart (Exact values from your video: Daily ₹1,62,600, Weekly ₹8,46,900, Monthly ₹28,50,000)
const chartData = {
  daily: {
    total: "₹1,62,600",
    growth: "↗ 8.4%",
    sub: "Latest day vs. previous",
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    sales: [22, 25, 24, 29, 28, 34.6],
    purch: [14, 15, 14.5, 17, 16, 19]
  },
  weekly: {
    total: "₹8,46,900",
    growth: "↗ 11.2%",
    sub: "Latest week vs. previous",
    labels: ["W1", "W2", "W3", "W4", "W5", "W6"],
    sales: [120, 132, 138, 135, 152, 169.9],
    purch: [78, 82, 85, 84, 92, 102]
  },
  monthly: {
    total: "₹28,50,000",
    growth: "↗ 14.9%",
    sub: "Latest month vs. previous",
    labels: ["Jun", "Jul", "Aug", "Sept", "Oct", "Nov"],
    sales: [4.2, 3.9, 4.8, 4.55, 5.1, 5.95],
    purch: [2.8, 2.8, 2.95, 3.15, 3.25, 3.85]
  }
};

function renderChart(range = "monthly") {
  const d = chartData[range];
  document.getElementById("chart-total").textContent = d.total;
  document.getElementById("chart-growth").textContent = d.growth;
  document.getElementById("chart-sub").textContent = d.sub;

  const max = Math.max(...d.sales) * 1.12;
  const coordsS = d.sales.map((v, i) => [45 + i * 112, 185 - (v / max) * 160]);
  const coordsP = d.purch.map((v, i) => [45 + i * 112, 185 - (v / max) * 160]);

  const ptsSales = coordsS.map(p => p.join(",")).join(" ");
  const ptsPurch = coordsP.map(p => p.join(",")).join(" ");
  const areaSales = `45,185 ${ptsSales} ${coordsS[coordsS.length - 1][0]},185`;

  document.getElementById("sales-svg").innerHTML = `
    <defs>
      <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#10b981" stop-opacity="0.32" />
        <stop offset="100%" stop-color="#10b981" stop-opacity="0.0" />
      </linearGradient>
    </defs>
    <line x1="40" y1="45" x2="615" y2="45" stroke="#23322c" stroke-dasharray="4,4" />
    <line x1="40" y1="95" x2="615" y2="95" stroke="#23322c" stroke-dasharray="4,4" />
    <line x1="40" y1="140" x2="615" y2="140" stroke="#23322c" stroke-dasharray="4,4" />
    <line x1="40" y1="185" x2="615" y2="185" stroke="#23322c" />
    <polygon fill="url(#emeraldGrad)" points="${areaSales}" />
    <polyline fill="none" stroke="#10b981" stroke-width="3" points="${ptsSales}" />
    <polyline fill="none" stroke="#9ca3af" stroke-width="2" stroke-dasharray="5,5" points="${ptsPurch}" />
    ${d.labels.map((lbl, i) => `<text x="${35 + i * 112}" y="206" fill="#9ca3af" font-size="11">${lbl}</text>`).join("")}
  `;
}

document.querySelectorAll("#chart-range .seg-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#chart-range .seg-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    renderChart(btn.dataset.range);
  });
});

// Render All KPIs, Dashboard Panels & Feature Tables
function renderAll(filter = "") {
  const q = filter.toLowerCase();
  const lowItems = state.products.filter(p => p.stock <= p.min);
  const addedInvVal = state.products.reduce((acc, p) => acc + p.price * p.stock, 0);
  const paidInvoices = state.invoices.filter(i => i.status === "Paid").reduce((a, b) => a + b.amount, 0);

  document.getElementById("kpi-sales").textContent = `₹${(2829130 + paidInvoices).toLocaleString("en-IN")}`;
  document.getElementById("kpi-inv-val").textContent = `₹${(1262810 + addedInvVal).toLocaleString("en-IN")}`;
  document.getElementById("donut-val").textContent = `₹${(1262810 + addedInvVal).toLocaleString("en-IN")}`;
  document.getElementById("kpi-low-stock").textContent = String(lowItems.length).padStart(2, "0");
  document.getElementById("low-badge").textContent = `! ${lowItems.length} items`;
  document.getElementById("alert-count").textContent = lowItems.length;
  document.getElementById("kpi-total-prod").textContent = String(242 + state.products.length);

  if (lowItems.length > 0) {
    document.getElementById("insight-stock").textContent = `${lowItems[0].name} stock (${lowItems[0].stock} left) may run low in 3 days.`;
  }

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

  // Quick Stock Status under Donut
  document.getElementById("quick-stock-list").innerHTML = state.products.slice(0, 3).map(p => {
    const badge = p.stock === 0 ? `<span class="pill red">Out of stock</span>` : p.stock <= p.min ? `<span class="pill amber">Low stock</span>` : `<span class="pill green">Available</span>`;
    return `<div class="list-row"><span>${p.name} · ${p.stock} units</span>${badge}</div>`;
  }).join("");

  // Low Stock Alerts Card
  document.getElementById("low-stock-list").innerHTML = lowItems.slice(0, 4).map(p => `
    <div class="list-row">
      <div><strong>${p.name}</strong><div class="muted">${p.stock} available · ${p.min} minimum · Reorder ${Math.max(p.min * 2 - p.stock, 10)}</div></div>
      <span class="pill ${p.stock === 0 ? "red" : "amber"}">${p.stock === 0 ? "Out of stock" : "Low stock"}</span>
    </div>
  `).join("");

  // Recent Transactions Card
  document.getElementById("dash-tx-list").innerHTML = state.invoices.slice(0, 4).map(tx => {
    const cls = tx.status === "Paid" ? "green" : tx.status === "Pending" ? "amber" : "red";
    return `<div class="list-row"><div><strong>${tx.client}</strong><div class="muted">${tx.id} · ${tx.date}</div></div><div><strong>₹${tx.amount.toLocaleString("en-IN")}</strong> <span class="pill ${cls}">${tx.status}</span></div></div>`;
  }).join("");

  // Feature Tables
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

  document.getElementById("tbody-audit").innerHTML = state.audit.map(a =>
    `<tr><td>${a.time}</td><td>${a.actor}</td><td><span class="pill green">${a.module}</span></td><td>${a.details}</td></tr>`
  ).join("");
}

window.markPaid = (idx) => {
  const inv = state.invoices[idx];
  inv.status = "Paid";
  logAudit("Invoices", `Marked ${inv.id} (${inv.client} - ₹${inv.amount}) as Paid`);
  saveState();
};

// Form Input Handlers (Every Feature Takes Input & Logs to Audit Trail)
document.getElementById("form-customers").addEventListener("submit", e => {
  e.preventDefault();
  const name = document.getElementById("cust-name").value;
  state.customers.unshift({ name, phone: document.getElementById("cust-phone").value, city: document.getElementById("cust-city").value || "Local", due: Number(document.getElementById("cust-due").value || 0) });
  logAudit("Customers", `Added customer: ${name}`);
  e.target.reset(); saveState();
});

document.getElementById("form-suppliers").addEventListener("submit", e => {
  e.preventDefault();
  const name = document.getElementById("sup-name").value;
  state.suppliers.unshift({ name, cat: document.getElementById("sup-cat").value, contact: document.getElementById("sup-contact").value, days: Number(document.getElementById("sup-days").value || 2) });
  logAudit("Suppliers", `Added supplier: ${name}`);
  e.target.reset(); saveState();
});

document.getElementById("form-products").addEventListener("submit", e => {
  e.preventDefault();
  const name = document.getElementById("prod-name").value;
  const stock = Number(document.getElementById("prod-stock").value);
  state.products.unshift({ name, cat: document.getElementById("prod-cat").value, price: Number(document.getElementById("prod-price").value), stock, min: Number(document.getElementById("prod-min").value) });
  logAudit("Products", `Added SKU: ${name} (${stock} units)`);
  e.target.reset(); saveState();
});

document.getElementById("form-movements").addEventListener("submit", e => {
  e.preventDefault();
  const idx = Number(document.getElementById("mov-product").value);
  const type = document.getElementById("mov-type").value;
  const qty = Number(document.getElementById("mov-qty").value);
  state.products[idx].stock = type === "IN" ? state.products[idx].stock + qty : Math.max(0, state.products[idx].stock - qty);
  state.movements.unshift({ date: "9 Dec", product: state.products[idx].name, type, qty, note: document.getElementById("mov-note").value || "Manual entry" });
  logAudit("Stock Movements", `${type} ${qty} units of ${state.products[idx].name}`);
  e.target.reset(); saveState();
});

document.getElementById("form-invoices").addEventListener("submit", e => {
  e.preventDefault();
  const client = document.getElementById("inv-client").value;
  const amount = Number(document.getElementById("inv-amount").value);
  const id = `TXN-${1049 + state.invoices.length}`;
  state.invoices.unshift({ id, client, amount, status: document.getElementById("inv-status").value, date: "9 Dec" });
  logAudit("Invoices", `Created ${id} for ${client} (₹${amount})`);
  e.target.reset(); saveState();
});

document.getElementById("form-orders").addEventListener("submit", e => {
  e.preventDefault();
  const id = `PO-${202 + state.orders.length}`;
  const item = document.getElementById("po-item").value;
  state.orders.unshift({ id, supplier: document.getElementById("po-supplier").value, item, cost: Number(document.getElementById("po-cost").value), status: "Dispatched" });
  logAudit("Purchase Orders", `Issued ${id} (${item})`);
  e.target.reset(); saveState();
});

document.getElementById("form-payments").addEventListener("submit", e => {
  e.preventDefault();
  const party = document.getElementById("pay-party").value;
  const amount = Number(document.getElementById("pay-amount").value);
  state.payments.unshift({ party, mode: document.getElementById("pay-mode").value, dir: document.getElementById("pay-dir").value, amount });
  logAudit("Payments", `Logged ₹${amount} payment (${party})`);
  e.target.reset(); saveState();
});

document.getElementById("form-accounts").addEventListener("submit", e => {
  e.preventDefault();
  const title = document.getElementById("acc-title").value;
  const amount = Number(document.getElementById("acc-amount").value);
  state.accounts.unshift({ title, cat: document.getElementById("acc-cat").value, amount });
  logAudit("Accounts", `Recorded expense: ${title} (₹${amount})`);
  e.target.reset(); saveState();
});

document.getElementById("form-recovery").addEventListener("submit", e => {
  e.preventDefault();
  const target = document.getElementById("rec-target").value;
  const value = Number(document.getElementById("rec-value").value);
  state.recovery.unshift({ type: document.getElementById("rec-type").value, target, value, action: "AI Recovery Triggered" });
  logAudit("Recovery Centre", `Started recovery for ${target} (₹${value})`);
  e.target.reset(); saveState();
});

document.getElementById("form-network").addEventListener("submit", e => {
  e.preventDefault();
  const store = document.getElementById("net-store").value;
  const item = document.getElementById("net-item").value;
  state.network.unshift({ store, action: document.getElementById("net-action").value, item, status: "Broadcast Sent" });
  logAudit("Neighbourhood Network", `Sent stock request to ${store} (${item})`);
  e.target.reset(); saveState();
});

document.getElementById("form-audit").addEventListener("submit", e => {
  e.preventDefault();
  logAudit("Compliance", document.getElementById("aud-note").value);
  e.target.reset(); saveState();
});

// AI Intelligence Forecast
document.getElementById("form-intelligence").addEventListener("submit", e => {
  e.preventDefault();
  const type = document.getElementById("intel-type").value;
  const param = document.getElementById("intel-param").value;
  const lowNames = state.products.filter(p => p.stock <= p.min).map(p => p.name).join(", ");
  document.getElementById("intel-result").textContent =
`[${type.toUpperCase()} — TARGET: ${param}]
• Low-Stock Risk Items: ${lowNames || "None"}
• Unpaid Receivables: ₹${state.invoices.filter(i => i.status !== "Paid").reduce((a, b) => a + b.amount, 0).toLocaleString("en-IN")}
• Recommendation: Reorder flagged SKUs within 48 hours and send automated payment links to pending accounts.`;
  document.getElementById("intel-output").classList.remove("hidden");
  logAudit("AI Intelligence", `Ran ${type} on "${param}"`, "AI Engine");
  saveState();
});

// Autonomous AI Agents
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
  logAudit("AI Agents", `Executed task: ${task.slice(0, 45)}...`, "Autonomous Agent");
  saveState();
});

document.getElementById("copy-agent-btn").addEventListener("click", () => {
  navigator.clipboard.writeText(document.getElementById("agent-summary").value);
});

document.getElementById("approve-agent-btn").addEventListener("click", () => {
  document.getElementById("approval-badge").textContent = "✅ Approved & Dispatched";
  document.getElementById("approval-badge").className = "pill green";
  document.getElementById("approve-agent-btn").disabled = true;
  logAudit("AI Agents", "Owner approved and dispatched agent output");
  saveState();
});

document.getElementById("global-search").addEventListener("input", e => renderAll(e.target.value));

checkBackend();
renderChart("monthly");
renderAll();