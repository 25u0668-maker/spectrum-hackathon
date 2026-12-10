const API_BASE = "http://127.0.0.1:8002";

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
const $ = (id) => document.getElementById(id);

function logAudit(module, details, actor = "John Doe") {
  const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  state.audit.unshift({ time: `9 Dec, ${time}`, actor, module, details });
}

function saveState() {
  localStorage.setItem("stockify_v2", JSON.stringify(state));
  renderAll();
}

// =========================================================
// 1. INTERACTIVE USER-INPUT SALES PERFORMANCE GRAPH
// =========================================================
const defaultChartData = {
  daily: {
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    sales: [22000, 25500, 24000, 29500, 28000, 33600],
    purch: [14000, 15200, 14800, 17000, 16200, 19000]
  },
  weekly: {
    labels: ["W1", "W2", "W3", "W4", "W5", "W6"],
    sales: [120000, 132000, 138000, 135000, 152000, 169900],
    purch: [78000, 82000, 85000, 84000, 92000, 102000]
  },
  monthly: {
    labels: ["Jun", "Jul", "Aug", "Sept", "Oct", "Nov"],
    sales: [420000, 390000, 480000, 455000, 510000, 595000],
    purch: [280000, 280000, 295000, 315000, 325000, 385000]
  }
};

let chartData = JSON.parse(localStorage.getItem("stockify_chart_v1")) || JSON.parse(JSON.stringify(defaultChartData));
let currentRange = "monthly";

function formatINRShort(num) {
  if (num >= 100000) return `₹${(num / 100000).toFixed(num % 100000 === 0 ? 0 : 1)}L`;
  if (num >= 1000) return `₹${Math.round(num / 1000)}K`;
  return `₹${num}`;
}

function drawSalesChart(range = currentRange, hoverIdx = -1) {
  currentRange = range;
  const d = chartData[range];
  const totalSales = d.sales.reduce((a, b) => a + b, 0);
  const last = d.sales[d.sales.length - 1] || 0;
  const prev = d.sales[d.sales.length - 2] || last || 1;
  const pct = (((last - prev) / prev) * 100).toFixed(1);

  if ($("chart-total")) $("chart-total").textContent = `₹${totalSales.toLocaleString("en-IN")}`;
  if ($("chart-growth")) {
    $("chart-growth").textContent = `${pct >= 0 ? "↗" : "↘"} ${Math.abs(pct)}%`;
    $("chart-growth").className = `pill ${pct >= 0 ? "green" : "amber"}`;
  }

  const canvas = $("sales-canvas");
  const container = $("sales-canvas-box");
  if (!canvas || !container) return;

  const dpr = window.devicePixelRatio || 1;
  const W = container.clientWidth || 640;
  const H = 235;
  canvas.width = W * dpr;
  canvas.height = H * dpr;

  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);

  const maxRaw = Math.max(...d.sales, ...d.purch, 1000);
  const maxVal = Math.ceil((maxRaw * 1.15) / 1000) * 1000;

  const padL = 56, padR = 24, padT = 18, padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const baseY = padT + plotH;

  // Gridlines + Y-Axis INR Labels
  ctx.font = "11px Inter, Segoe UI, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let i = 0; i <= 4; i++) {
    const val = (maxVal / 4) * i;
    const y = baseY - (i / 4) * plotH;
    ctx.beginPath();
    ctx.setLineDash(i === 0 ? [] : [4, 4]);
    ctx.strokeStyle = "#23322c";
    ctx.lineWidth = 1;
    ctx.moveTo(padL, y);
    ctx.lineTo(W - padR, y);
    ctx.stroke();

    ctx.fillStyle = "#9ca3af";
    ctx.fillText(i === 0 ? "₹0" : formatINRShort(val), padL - 10, y);
  }
  ctx.setLineDash([]);

  const count = d.labels.length;
  const getX = (i) => (count === 1 ? padL + plotW / 2 : padL + (i / (count - 1)) * plotW);

  const ptsS = d.sales.map((v, i) => ({ x: getX(i), y: baseY - (v / maxVal) * plotH }));
  const ptsP = d.purch.map((v, i) => ({ x: getX(i), y: baseY - (v / maxVal) * plotH }));

  function traceSmoothCurve(pts) {
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < pts.length - 1; i++) {
      const cx = (pts[i].x + pts[i + 1].x) / 2;
      ctx.bezierCurveTo(cx, pts[i].y, cx, pts[i + 1].y, pts[i + 1].x, pts[i + 1].y);
    }
  }

  // Shaded Emerald Area
  const grad = ctx.createLinearGradient(0, padT, 0, baseY);
  grad.addColorStop(0, "rgba(16, 185, 129, 0.35)");
  grad.addColorStop(1, "rgba(16, 185, 129, 0.0)");
  ctx.beginPath();
  traceSmoothCurve(ptsS);
  ctx.lineTo(ptsS[ptsS.length - 1].x, baseY);
  ctx.lineTo(ptsS[0].x, baseY);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Purchases Dashed Line
  ctx.beginPath();
  ctx.setLineDash([5, 5]);
  traceSmoothCurve(ptsP);
  ctx.strokeStyle = "#9ca3af";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);

  // Sales Solid Emerald Line
  ctx.beginPath();
  traceSmoothCurve(ptsS);
  ctx.strokeStyle = "#10b981";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Hover Guide
  if (hoverIdx >= 0 && ptsS[hoverIdx]) {
    ctx.beginPath();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = "#10b981";
    ctx.moveTo(ptsS[hoverIdx].x, padT);
    ctx.lineTo(ptsS[hoverIdx].x, baseY);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // X-Axis Labels & Points
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  d.labels.forEach((lbl, i) => {
    ctx.fillStyle = i === hoverIdx ? "#10b981" : "#9ca3af";
    ctx.fillText(lbl, ptsS[i].x, baseY + 10);

    ctx.beginPath();
    ctx.arc(ptsP[i].x, ptsP[i].y, i === hoverIdx ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fillStyle = "#9ca3af";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(ptsS[i].x, ptsS[i].y, i === hoverIdx ? 6.5 : 4.5, 0, Math.PI * 2);
    ctx.fillStyle = "#10b981";
    ctx.fill();
    ctx.strokeStyle = "#0c1310";
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  if (!canvas.dataset.bound) {
    canvas.dataset.bound = "1";
    canvas.addEventListener("mousemove", (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const curD = chartData[currentRange];
      const step = curD.labels.length > 1 ? (rect.width - padL - padR) / (curD.labels.length - 1) : 1;
      const idx = Math.max(0, Math.min(curD.labels.length - 1, Math.round((mx - padL) / step)));

      drawSalesChart(currentRange, idx);
      const tip = $("sales-tip");
      const px = padL + idx * step;
      const curMax = Math.ceil((Math.max(...curD.sales, ...curD.purch, 1000) * 1.15) / 1000) * 1000;
      const py = padT + (rect.height - padT - padB) * (1 - curD.sales[idx] / curMax);
      tip.style.left = `${px}px`;
      tip.style.top = `${py}px`;
      tip.style.display = "block";
      tip.innerHTML = `<strong style="color:#10b981;display:block;margin-bottom:2px;">${curD.labels[idx]}</strong>
        <div>● Sales: ₹${curD.sales[idx].toLocaleString("en-IN")}</div>
        <div style="color:#9ca3af;">● Purchases: ₹${curD.purch[idx].toLocaleString("en-IN")}</div>`;
    });

    canvas.addEventListener("mouseleave", () => {
      if ($("sales-tip")) $("sales-tip").style.display = "none";
      drawSalesChart(currentRange, -1);
    });
  }
}

// Handle User Input on Sales Performance Graph
if ($("sales-graph-form")) {
  $("sales-graph-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const lbl = $("sg-label").value.trim();
    const sVal = Number($("sg-sales").value);
    const pVal = Number($("sg-purch").value);

    const existingIdx = chartData[currentRange].labels.findIndex(l => l.toLowerCase() === lbl.toLowerCase());
    if (existingIdx >= 0) {
      chartData[currentRange].sales[existingIdx] = sVal;
      chartData[currentRange].purch[existingIdx] = pVal;
    } else {
      chartData[currentRange].labels.push(lbl);
      chartData[currentRange].sales.push(sVal);
      chartData[currentRange].purch.push(pVal);
    }

    localStorage.setItem("stockify_chart_v1", JSON.stringify(chartData));
    logAudit("Sales Performance", `Plotted ${lbl}: Sales ₹${sVal.toLocaleString("en-IN")}, Purchases ₹${pVal.toLocaleString("en-IN")}`);
    e.target.reset();
    saveState();
    drawSalesChart(currentRange);
  });
}

if ($("sg-reset")) {
  $("sg-reset").addEventListener("click", () => {
    chartData = JSON.parse(JSON.stringify(defaultChartData));
    localStorage.setItem("stockify_chart_v1", JSON.stringify(chartData));
    saveState();
    drawSalesChart(currentRange);
  });
}

window.addEventListener("resize", () => drawSalesChart(currentRange));

// =========================================================
// 2. NAVIGATION & SIDEBAR CONTROLS
// =========================================================
if ($("collapse-sidebar")) {
  $("collapse-sidebar").addEventListener("click", () => $("sidebar").classList.toggle("collapsed"));
}

function switchView(viewName) {
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.view === viewName));
  document.querySelectorAll(".view-section").forEach(sec => sec.classList.add("hidden"));
  if ($(`view-${viewName}`)) $(`view-${viewName}`).classList.remove("hidden");
  if (viewName === "dashboard") drawSalesChart(currentRange);
}

document.querySelectorAll(".nav-item").forEach(btn => btn.addEventListener("click", () => switchView(btn.dataset.view)));
document.querySelectorAll("[data-jump]").forEach(btn => btn.addEventListener("click", () => switchView(btn.dataset.jump)));
if ($("notif-btn")) $("notif-btn").addEventListener("click", () => switchView("products"));

document.querySelectorAll("#chart-range .seg-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#chart-range .seg-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    drawSalesChart(btn.dataset.range);
  });
});

// =========================================================
// 3. BACKEND HEALTH CHECK & RENDER ALL TABLES/KPIS
// =========================================================
async function checkBackend() {
  const badge = $("backend-badge");
  if (!badge) return;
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

function renderAll(filter = "") {
  const q = filter.toLowerCase();
  const lowItems = state.products.filter(p => p.stock <= p.min);
  const addedInvVal = state.products.reduce((acc, p) => acc + p.price * p.stock, 0);
  const paidInvoices = state.invoices.filter(i => i.status === "Paid").reduce((a, b) => a + b.amount, 0);
  const monthlyPlotSum = chartData.monthly.sales.reduce((a, b) => a + b, 0);
  const baseDiff = monthlyPlotSum - 2850000;

  if ($("kpi-sales")) $("kpi-sales").textContent = `₹${(2829130 + paidInvoices + baseDiff).toLocaleString("en-IN")}`;
  if ($("kpi-inv-val")) $("kpi-inv-val").textContent = `₹${(1262810 + addedInvVal).toLocaleString("en-IN")}`;
  if ($("donut-val")) $("donut-val").textContent = `₹${(1262810 + addedInvVal).toLocaleString("en-IN")}`;
  if ($("kpi-low-stock")) $("kpi-low-stock").textContent = String(lowItems.length).padStart(2, "0");
  if ($("low-badge")) $("low-badge").textContent = `! ${lowItems.length} items`;
  if ($("alert-count")) $("alert-count").textContent = lowItems.length;
  if ($("kpi-total-prod")) $("kpi-total-prod").textContent = String(242 + state.products.length);

  if (lowItems.length > 0 && $("insight-stock")) {
    $("insight-stock").textContent = `${lowItems[0].name} stock (${lowItems[0].stock} left) may run low in 3 days.`;
  }

  const cats = [
    { name: "Pantry staples", pct: "35%", color: "#10b981" },
    { name: "Household", pct: "25%", color: "#34d399" },
    { name: "Beverages", pct: "20%", color: "#6ee7b7" },
    { name: "Fresh & dairy", pct: "15%", color: "#d4b483" },
    { name: "Other", pct: "5%", color: "#6b7280" }
  ];
  if ($("cat-list")) {
    $("cat-list").innerHTML = cats.map(c =>
      `<li><span><i class="dot" style="background:${c.color}"></i>${c.name}</span><strong>${c.pct}</strong></li>`
    ).join("");
  }

  if ($("quick-stock-list")) {
    $("quick-stock-list").innerHTML = state.products.slice(0, 3).map(p => {
      const badge = p.stock === 0 ? `<span class="pill red">Out of stock</span>` : p.stock <= p.min ? `<span class="pill amber">Low stock</span>` : `<span class="pill green">Available</span>`;
      return `<div class="list-row"><span>${p.name} · ${p.stock} units</span>${badge}</div>`;
    }).join("");
  }

  if ($("low-stock-list")) {
    $("low-stock-list").innerHTML = lowItems.slice(0, 4).map(p => `
      <div class="list-row">
        <div><strong>${p.name}</strong><div class="muted">${p.stock} available · ${p.min} minimum · Reorder ${Math.max(p.min * 2 - p.stock, 10)}</div></div>
        <span class="pill ${p.stock === 0 ? "red" : "amber"}">${p.stock === 0 ? "Out of stock" : "Low stock"}</span>
      </div>
    `).join("");
  }

  if ($("dash-tx-list")) {
    $("dash-tx-list").innerHTML = state.invoices.slice(0, 4).map(tx => {
      const cls = tx.status === "Paid" ? "green" : tx.status === "Pending" ? "amber" : "red";
      return `<div class="list-row"><div><strong>${tx.client}</strong><div class="muted">${tx.id} · ${tx.date}</div></div><div><strong>₹${tx.amount.toLocaleString("en-IN")}</strong> <span class="pill ${cls}">${tx.status}</span></div></div>`;
    }).join("");
  }

  if ($("tbody-customers")) $("tbody-customers").innerHTML = state.customers.filter(c => c.name.toLowerCase().includes(q)).map(c => `<tr><td>${c.name}</td><td>${c.phone}</td><td>${c.city}</td><td>₹${c.due.toLocaleString("en-IN")}</td></tr>`).join("");
  if ($("tbody-suppliers")) $("tbody-suppliers").innerHTML = state.suppliers.map(s => `<tr><td>${s.name}</td><td>${s.cat}</td><td>${s.contact}</td><td>${s.days} days</td></tr>`).join("");
  if ($("tbody-products")) $("tbody-products").innerHTML = state.products.filter(p => p.name.toLowerCase().includes(q)).map(p => {
    const badge = p.stock === 0 ? `<span class="pill red">Out of stock</span>` : p.stock <= p.min ? `<span class="pill amber">Low stock</span>` : `<span class="pill green">Available</span>`;
    return `<tr><td>${p.name}</td><td>${p.cat}</td><td>₹${p.price}</td><td>${p.stock} / ${p.min}</td><td>${badge}</td></tr>`;
  }).join("");

  if ($("mov-product")) $("mov-product").innerHTML = state.products.map((p, i) => `<option value="${i}">${p.name} (${p.stock} in stock)</option>`).join("");
  if ($("tbody-movements")) $("tbody-movements").innerHTML = state.movements.map(m => `<tr><td>${m.date}</td><td>${m.product}</td><td><span class="pill ${m.type === "IN" ? "green" : "amber"}">${m.type}</span></td><td>${m.qty}</td><td>${m.note}</td></tr>`).join("");

  if ($("tbody-invoices")) $("tbody-invoices").innerHTML = state.invoices.filter(i => i.client.toLowerCase().includes(q)).map((inv, idx) => {
    const cls = inv.status === "Paid" ? "green" : inv.status === "Pending" ? "amber" : "red";
    return `<tr><td>${inv.id}</td><td>${inv.client}</td><td>₹${inv.amount.toLocaleString("en-IN")}</td><td><span class="pill ${cls}">${inv.status}</span></td><td>${inv.status !== "Paid" ? `<button class="link-btn" onclick="markPaid(${idx})">Mark Paid</button>` : "✓"}</td></tr>`;
  }).join("");

  if ($("tbody-orders")) $("tbody-orders").innerHTML = state.orders.map(o => `<tr><td>${o.id}</td><td>${o.supplier}</td><td>${o.item}</td><td>₹${o.cost.toLocaleString("en-IN")}</td><td><span class="pill amber">${o.status}</span></td></tr>`).join("");
  if ($("tbody-payments")) $("tbody-payments").innerHTML = state.payments.map(p => `<tr><td>${p.party}</td><td>${p.mode}</td><td><span class="pill ${p.dir === "Received" ? "green" : "amber"}">${p.dir}</span></td><td>₹${p.amount.toLocaleString("en-IN")}</td></tr>`).join("");
  if ($("tbody-accounts")) $("tbody-accounts").innerHTML = state.accounts.map(a => `<tr><td>${a.title}</td><td>${a.cat}</td><td>₹${a.amount.toLocaleString("en-IN")}</td></tr>`).join("");
  if ($("tbody-recovery")) $("tbody-recovery").innerHTML = state.recovery.map(r => `<tr><td>${r.type}</td><td>${r.target}</td><td>₹${r.value.toLocaleString("en-IN")}</td><td><span class="pill green">${r.action}</span></td></tr>`).join("");
  if ($("tbody-network")) $("tbody-network").innerHTML = state.network.map(n => `<tr><td>${n.store}</td><td>${n.action}</td><td>${n.item}</td><td><span class="pill green">${n.status}</span></td></tr>`).join("");
  if ($("tbody-audit")) $("tbody-audit").innerHTML = state.audit.map(a => `<tr><td>${a.time}</td><td>${a.actor}</td><td><span class="pill green">${a.module}</span></td><td>${a.details}</td></tr>`).join("");
}

window.markPaid = (idx) => {
  const inv = state.invoices[idx];
  inv.status = "Paid";
  logAudit("Invoices", `Marked ${inv.id} (${inv.client} - ₹${inv.amount}) as Paid`);
  saveState();
};

// =========================================================
// 4. FORM HANDLERS FOR ALL 13 INPUT MODULES
// =========================================================
const bindForm = (id, fn) => { if ($(id)) $(id).addEventListener("submit", e => { e.preventDefault(); fn(e); e.target.reset(); saveState(); }); };

bindForm("form-customers", () => {
  const name = $("cust-name").value;
  state.customers.unshift({ name, phone: $("cust-phone").value, city: $("cust-city").value || "Local", due: Number($("cust-due").value || 0) });
  logAudit("Customers", `Added customer: ${name}`);
});

bindForm("form-suppliers", () => {
  const name = $("sup-name").value;
  state.suppliers.unshift({ name, cat: $("sup-cat").value, contact: $("sup-contact").value, days: Number($("sup-days").value || 2) });
  logAudit("Suppliers", `Added supplier: ${name}`);
});

bindForm("form-products", () => {
  const name = $("prod-name").value;
  const stock = Number($("prod-stock").value);
  state.products.unshift({ name, cat: $("prod-cat").value, price: Number($("prod-price").value), stock, min: Number($("prod-min").value) });
  logAudit("Products", `Added SKU: ${name} (${stock} units)`);
});

bindForm("form-movements", () => {
  const idx = Number($("mov-product").value);
  const type = $("mov-type").value;
  const qty = Number($("mov-qty").value);
  state.products[idx].stock = type === "IN" ? state.products[idx].stock + qty : Math.max(0, state.products[idx].stock - qty);
  state.movements.unshift({ date: "9 Dec", product: state.products[idx].name, type, qty, note: $("mov-note").value || "Manual entry" });
  logAudit("Stock Movements", `${type} ${qty} units of ${state.products[idx].name}`);
});

bindForm("form-invoices", () => {
  const client = $("inv-client").value;
  const amount = Number($("inv-amount").value);
  const id = `TXN-${1049 + state.invoices.length}`;
  state.invoices.unshift({ id, client, amount, status: $("inv-status").value, date: "9 Dec" });
  logAudit("Invoices", `Created ${id} for ${client} (₹${amount})`);
});

bindForm("form-orders", () => {
  const id = `PO-${202 + state.orders.length}`;
  const item = $("po-item").value;
  state.orders.unshift({ id, supplier: $("po-supplier").value, item, cost: Number($("po-cost").value), status: "Dispatched" });
  logAudit("Purchase Orders", `Issued ${id} (${item})`);
});

bindForm("form-payments", () => {
  const party = $("pay-party").value;
  const amount = Number($("pay-amount").value);
  state.payments.unshift({ party, mode: $("pay-mode").value, dir: $("pay-dir").value, amount });
  logAudit("Payments", `Logged ₹${amount} payment (${party})`);
});

bindForm("form-accounts", () => {
  const title = $("acc-title").value;
  const amount = Number($("acc-amount").value);
  state.accounts.unshift({ title, cat: $("acc-cat").value, amount });
  logAudit("Accounts", `Recorded expense: ${title} (₹${amount})`);
});

bindForm("form-recovery", () => {
  const target = $("rec-target").value;
  const value = Number($("rec-value").value);
  state.recovery.unshift({ type: $("rec-type").value, target, value, action: "AI Recovery Triggered" });
  logAudit("Recovery Centre", `Started recovery for ${target} (₹${value})`);
});

bindForm("form-network", () => {
  const store = $("net-store").value;
  const item = $("net-item").value;
  state.network.unshift({ store, action: $("net-action").value, item, status: "Broadcast Sent" });
  logAudit("Neighbourhood Network", `Sent stock request to ${store} (${item})`);
});

bindForm("form-audit", () => logAudit("Compliance", $("aud-note").value));

if ($("form-intelligence")) {
  $("form-intelligence").addEventListener("submit", e => {
    e.preventDefault();
    const type = $("intel-type").value;
    const param = $("intel-param").value;
    const lowNames = state.products.filter(p => p.stock <= p.min).map(p => p.name).join(", ");
    $("intel-result").textContent =
`[${type.toUpperCase()} — TARGET: ${param}]
• Low-Stock Risk Items: ${lowNames || "None"}
• Unpaid Receivables: ₹${state.invoices.filter(i => i.status !== "Paid").reduce((a, b) => a + b.amount, 0).toLocaleString("en-IN")}
• Recommendation: Reorder flagged SKUs within 48 hours and send automated payment links to pending accounts.`;
    $("intel-output").classList.remove("hidden");
    logAudit("AI Intelligence", `Ran ${type} on "${param}"`, "AI Engine");
    saveState();
  });
}

document.querySelectorAll(".chip").forEach(c => c.addEventListener("click", () => { if ($("agent-task")) $("agent-task").value = c.dataset.task; }));

if ($("form-agents")) {
  $("form-agents").addEventListener("submit", async e => {
    e.preventDefault();
    const task = $("agent-task").value.trim();
    const btn = $("agent-run-btn");
    btn.disabled = true; btn.textContent = "Agents Executing...";

    const maxSupplierDays = Math.max(5, ...(state.suppliers || []).map(sp => Number(sp.days || 0)));
    const lowStockItems = state.products.filter(p => p.stock <= p.min);
    const riskInventory = (lowStockItems.length > 0 ? lowStockItems : state.products.slice(0, 2)).map(item => ({
      name: item.name,
      current_stock: Math.min(Number(item.stock ?? 2), 2),
      daily_usage: 2
    }));
    const activeInvoices = (Array.isArray(state.invoices) && state.invoices.length > 0) ? state.invoices : defaultState.invoices;
    const derivedSales = (Array.isArray(state.sales) && state.sales.length > 0)
      ? state.sales
      : ((Array.isArray(state.payments) && state.payments.length > 0)
          ? state.payments.map(pm => ({ party: pm.party, amount: pm.amount, mode: pm.mode }))
          : (salesData?.monthly?.sales || []).map((amt, idx) => ({ month: (salesData?.monthly?.labels || [])[idx] || `M${idx + 1}`, amount: amt })));
    const context = {
      inventory: riskInventory,
      low_stock_items: lowStockItems,
      invoices: activeInvoices,
      sales: derivedSales,
      unpaid_invoices: activeInvoices.filter(i => i.status !== "Paid"),
      suppliers: riskInventory.map(inv => ({
        item: inv.name,
        delay_days: maxSupplierDays
      }))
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

    $("run-id").textContent = data.run_id;
    $("agent-steps").innerHTML = (data.steps || []).map((s, idx) => typeof s === "string" ? `<div class="step-card"><strong>STEP ${idx + 1} &bull; AGENT</strong><div>${s}</div></div>` : `<div class="step-card"><strong>STEP ${s.step ?? idx + 1} ? ${(s.agent || "AGENT").toUpperCase()}</strong><div>${s.message ?? ""}</div></div>`).join("");
    $("agent-summary").value = data.result?.summary || JSON.stringify(data.result);
    $("approval-badge").textContent = "⏳ Awaiting Owner Approval";
    $("approval-badge").className = "pill amber";
    $("approve-agent-btn").disabled = false;
    $("agent-pipeline").classList.remove("hidden");
    logAudit("AI Agents", `Executed task: ${task.slice(0, 45)}...`, "Autonomous Agent");
    saveState();
  });
}

if ($("copy-agent-btn")) $("copy-agent-btn").addEventListener("click", () => navigator.clipboard.writeText($("agent-summary").value));
if ($("approve-agent-btn")) {
  $("approve-agent-btn").addEventListener("click", () => {
    $("approval-badge").textContent = "✅ Approved & Dispatched";
    $("approval-badge").className = "pill green";
    $("approve-agent-btn").disabled = true;
    logAudit("AI Agents", "Owner approved and dispatched agent output");
    saveState();
  });
}

if ($("global-search")) $("global-search").addEventListener("input", e => renderAll(e.target.value));

// Boot immediately
checkBackend();
renderAll();
drawSalesChart("monthly");