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

// Sales Performance Smooth Area Chart with Y-Axis & Hover Tooltips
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

function buildSmoothPath(pts) {
  if (pts.length === 0) return "";
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const cx = (x0 + x1) / 2;
    d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
  }
  return d;
}

function renderChart(range = "monthly") {
  const d = chartData[range];
  document.getElementById("chart-total").textContent = d.total;
  document.getElementById("chart-growth").textContent = d.growth;
  document.getElementById("chart-sub").textContent = d.sub;

  const leftPad = 56;
  const rightX = 650;
  const topY = 20;
  const bottomY = 205;
  const chart