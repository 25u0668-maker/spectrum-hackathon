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
// 1. SALES PERFORMANCE GRAPH (HTML5 CANVAS - 100% VISIBLE)
// =========================================================
const chartData = {
  daily: {
    total: "₹1,62,600",
    growth: "↗ 8.4%",
    sub: "Latest day vs. previous",
    yLabels: ["₹0", "₹10K", "₹20K", "₹30K", "₹40K"],
    maxVal: 40,
    unit: "K",
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    sales: [22.0, 25.5, 24.0, 29.5, 28.0, 33.6],
    purch: [14.0, 15.2, 14.8, 17.0, 16.2, 19.0]
  },
  weekly: {
    total: "₹8,46,900",
    growth: "↗ 11.2%",
    sub: "Latest week vs. previous",
    yLabels: ["₹0", "₹50K", "₹1L", "₹1.5L", "₹2L"],
    maxVal: 200,
    unit: "K",
    labels: ["W1", "W2", "W3", "W4", "W5", "W6"],
    sales: [120, 132, 138, 135, 152, 169.9],
    purch: [78, 82, 85, 84, 92, 102]
  },
  monthly: {
    total: "₹28,50,000",
    growth: "↗ 14.9%",
    sub: "Latest month vs. previous",
    yLabels: ["₹0", "₹1.5L", "₹3L", "₹4.5L", "₹6L"],
    maxVal: 6.0,
    unit: "L",
    labels: ["Jun", "Jul", "Aug", "Sept", "Oct", "Nov"],
    sales: [4.2, 3.9, 4.8, 4.55, 5.1, 5.95],
    purch: [2.8, 2.8, 2.95, 3.15, 3.25, 3.85]
  }
};

let currentRange = "monthly";

function drawSalesChart(range = currentRange, hoverIdx = -1) {
  currentRange = range;
  const d = chartData[range];
  if ($("chart-total")) $("chart-total").textContent = d.total;
  if ($("chart-growth")) $("chart-growth").textContent = d.growth;
  if ($("chart-sub")) $("chart-sub").textContent = d.sub;

  // Find or create the canvas inside the Sales Performance panel
  const legendEl = document.querySelector("#view-dashboard .legend");
  if (!legendEl) return;

  let container = $("sales-canvas-box");
  if (!container) {
    // Remove old SVG if present
    const oldSvg = $("sales-svg");
    if (oldSvg) oldSvg.remove();

    container = document.createElement("div");
    container.id = "sales-canvas-box";
    container.style.cssText = "position:relative;width:100%;height:240px;margin-top:8px;";
    container.innerHTML = `
      <canvas id="sales-canvas" style="width:100%;height:240px;display:block;"></canvas>
      <div id="sales-tip" style="display:none;position:absolute;pointer-events:none;background:#0e1613;border:1px solid #10b981;border-radius:8px;padding:8px 11px;font-size:12px;color:#f3f4f6;box-shadow:0 8px 20px rgba(0,0,0,0.5);transform:translate(-50%,-115%);white-space:nowrap;z-index:20;"></div>
    `;
    legendEl.parentElement.appendChild(container);
  }

  const canvas = $("sales-canvas");
  const dpr = window.devicePixelRatio || 1;
  const W = container.clientWidth || 640;
  const H = 240;
  canvas.width = W * dpr;
  canvas.height = H * dpr;

  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);

  const padL = 54, padR = 24, padT = 18, padB = 32;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const baseY = padT + plotH;

  // 1. Horizontal Gridlines + Y-Axis INR Labels
  ctx.font = "11px Inter, Segoe UI, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  d.yLabels.forEach((lbl, i) => {
    const y = baseY - (i / (d.yLabels.length - 1)) * plotH;
    ctx.beginPath();
    ctx.setLineDash(i === 0 ? [] : [4, 4]);
    ctx.strokeStyle = "#23322c";
    ctx.lineWidth = 1;
    ctx.moveTo(padL, y);
    ctx.lineTo(W - padR, y);
    ctx.stroke();

    ctx.fillStyle = "#9ca3af";
    ctx.fillText(lbl, padL - 10, y);
  });
  ctx.setLineDash([]);

  // Compute point coordinates
  const ptsS = d.sales.map((v, i) => ({
    x: padL + (i / (d.labels.length - 1)) * plotW,
    y: baseY - (v / d.maxVal) * plotH
  }));
  const ptsP = d.purch.map((v, i) => ({
    x: padL + (i / (d.labels.length - 1)) * plotW,
    y: baseY - (v / d.maxVal) * plotH
  }));

  function traceSmoothCurve(pts) {
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < pts.length - 1; i++) {
      const cx = (pts[i].x + pts[i + 1].x) / 2;
      ctx.bezierCurveTo(cx, pts[i].y, cx, pts[i + 1].y, pts[i + 1].x, pts[i + 1].y);
    }
  }

  // 2. Shaded Emerald Area under Sales Curve
  const grad = ctx.createLinearGradient(0, padT, 0, baseY);
  grad.addColorStop(0, "rgba(16, 185, 129, 0.34)");
  grad.addColorStop(1, "rgba(16, 185, 129, 0.0)");

  ctx.beginPath();
  traceSmoothCurve(ptsS);
  ctx.lineTo(ptsS[ptsS.length - 1].x, baseY);
  ctx.lineTo(ptsS[0].x, baseY);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // 3. Purchases Dashed Gray Line
  ctx.beginPath();
  ctx.setLineDash([5, 5]);
  traceSmoothCurve(ptsP);
  ctx.strokeStyle = "#9ca3af";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);

  // 4. Sales Solid Emerald Line
  ctx.beginPath();
  traceSmoothCurve(ptsS);
  ctx.strokeStyle = "#10b981";
  ctx.lineWidth = 3;
  ctx.stroke();

  // 5. Hover Vertical Guide Line
  if (hoverIdx >= 0 && ptsS[hoverIdx]) {
    ctx.beginPath();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 1;
    ctx.moveTo(ptsS[hoverIdx].x, padT);
    ctx.lineTo(ptsS[hoverIdx].x, baseY);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 6. X-Axis Labels & Data Dots
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  d.labels.forEach((lbl, i) => {
    ctx.fillStyle = i === hoverIdx ? "#10b981" : "#9ca3af";
    ctx.fillText(lbl, ptsS[i].x, baseY + 10);

    // Purchase dot
    ctx.beginPath();
    ctx.arc(ptsP[i].x, ptsP[i].y, i === hoverIdx ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fillStyle = "#9ca3af";
    ctx.fill();

    // Sales dot
    ctx.beginPath();
    ctx.arc(ptsS[i].x, ptsS[i].y, i === hoverIdx ? 6.5 : 4.5, 0, Math.PI * 2);
    ctx.fillStyle = "#10b981";
    ctx.fill();
    ctx.strokeStyle = "#0c1310";
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // Attach hover listener once
  if (!canvas.dataset.bound) {
    canvas.dataset.bound = "1";
    canvas.addEventListener("mousemove", (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const curD = chartData[currentRange];
      const step = (rect.width - padL - padR) / (curD.labels.length - 1);
      const idx = Math.max(0, Math.min(curD.labels.length - 1, Math.round((mx - padL) / step)));

      drawSalesChart(currentRange, idx);
      const tip = $("sales-tip");
      const px = padL + idx * step;
      const py = padT + (rect.height - padT - padB) * (1 - curD.sales[idx] / curD.maxVal);
      tip.style.left = `${px}px`;
      tip.style.top = `${py}px`;
      tip.style.display = "block";
      tip.innerHTML = `<strong style="color:#10b981;display:block;margin-bottom:2px;">${curD.labels[idx]} Performance</strong>
        <div>● Sales: ₹${curD.sales[idx]}${curD.unit}</div>
        <div style="color:#9ca3af;">● Purchases: ₹${curD.purch[idx]}${curD.unit}</div>`;
    });