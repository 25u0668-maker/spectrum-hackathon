const API_BASE = "http://localhost:8000";

const statusBadge = document.getElementById("status-badge");
const agentForm = document.getElementById("agent-form");
const runBtn = document.getElementById("run-btn");
const outputSection = document.getElementById("output-section");
const historyList = document.getElementById("history-list");

let activeMode = "inventory";
let backendOnline = false;
let runHistory = JSON.parse(localStorage.getItem("bizpilot_runs") || "[]");

// Switch Feature Tabs & Show Matching Input Form
document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    tab.classList.add("active");

    activeMode = tab.getAttribute("data-mode");
    document.querySelectorAll(".mode-fields").forEach(box => box.classList.add("hidden"));
    document.getElementById(`fields-${activeMode}`).classList.remove("hidden");
  });
});

// Check Backend Health
async function checkHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`);
    const data = await res.json();
    if (data.status === "ok") {
      backendOnline = true;
      statusBadge.textContent = "● AI Engine Online";
      statusBadge.className = "badge online";
    }
  } catch {
    backendOnline = false;
    statusBadge.textContent = "● Backend Offline (Preview Active)";
    statusBadge.className = "badge offline";
  }
}

// Collect Structured Inputs from Active Feature Form
function buildTaskPayload() {
  const businessName = document.getElementById("kpi-business-name").value.trim() || "My Small Business";
  const revenue = document.getElementById("kpi-revenue").value.trim();
  const expenses = document.getElementById("kpi-expenses").value.trim();
  const extraNotes = document.getElementById("extra-notes").value.trim();

  const baseContext = {
    domain: activeMode,
    business_name: businessName,
    daily_revenue_inr: revenue ? Number(revenue) : null,
    daily_expenses_inr: expenses ? Number(expenses) : null,
    extra_notes: extraNotes || null
  };

  if (activeMode === "inventory") {
    const item = document.getElementById("inv-item").value.trim();
    const qty = document.getElementById("inv-qty").value.trim();
    const reorder = document.getElementById("inv-reorder").value.trim();
    const supplier = document.getElementById("inv-supplier").value.trim();
    if (!item || !qty || !reorder) throw new Error("Please enter Item Name, Current Stock, and Reorder Quantity.");

    return {
      label: `Restock: ${item} (${reorder} units)`,
      task: `Draft a supplier purchase order for ${businessName} to restock ${reorder} units of "${item}" (only ${qty} left in stock)${supplier ? ` from ${supplier}` : ""}. ${extraNotes}`,
      context: { ...baseContext, item, current_stock: Number(qty), reorder_qty: Number(reorder), supplier }
    };
  }

  if (activeMode === "invoice") {
    const client = document.getElementById("bill-client").value.trim();
    const amount = document.getElementById("bill-amount").value.trim();
    const days = document.getElementById("bill-days").value.trim();
    const tone = document.getElementById("bill-tone").value;
    if (!client || !amount || !days) throw new Error("Please enter Client Name, Pending Amount, and Days Overdue.");

    return {
      label: `Invoice: ${client} (₹${amount})`,
      task: `Write a ${tone.toLowerCase()} payment reminder from ${businessName} to ${client} for overdue invoice of ₹${amount} (${days} days past due). ${extraNotes}`,
      context: { ...baseContext, client, amount_inr: Number(amount), days_overdue: Number(days), tone }
    };
  }

  if (activeMode === "profit") {
    const period = document.getElementById("prof-period").value;
    const topExpense = document.getElementById("prof-top-expense").value.trim();
    const goal = document.getElementById("prof-goal").value.trim();
    if (!topExpense || !goal) throw new Error("Please enter Biggest Expense Category and Financial Goal.");

    return {
      label: `Profit Audit (${period})`,
      task: `Audit ${period.toLowerCase()} finances for ${businessName} (Revenue: ₹${revenue || "N/A"}, Expenses: ₹${expenses || "N/A"}, Top Expense: ${topExpense}) to achieve: ${goal}. ${extraNotes}`,
      context: { ...baseContext, period, top_expense: topExpense, goal }
    };
  }

  if (activeMode === "promo") {
    const product = document.getElementById("promo-product").value.trim();
    const offer = document.getElementById("promo-offer").value.trim();
    const channel = document.getElementById("promo-channel").value;
    const audience = document.getElementById("promo-audience").value.trim();
    if (!product || !offer) throw new Error("Please enter Product/Service and Offer Details.");

    return {
      label: `Promo: ${product}`,
      task: `Create a high-converting ${channel} promotion for ${businessName} advertising "${product}" with offer "${offer}"${audience ? ` targeting ${audience}` : ""}. ${extraNotes}`,
      context: { ...baseContext, product, offer, channel, audience }
    };
  }

  const customTask = document.getElementById("custom-task").value.trim();
  if (!customTask) throw new Error("Please enter your custom business instruction.");
  return {
    label: customTask.slice(0, 42),
    task: `${customTask} ${extraNotes}`.trim(),
    context: baseContext
  };
}

// Local Simulation Fallback when Backend is Offline
function simulateAgentResponse(payload) {
  return {
    run_id: `preview_${Date.now().toString().slice(-4)}`,
    status: "completed (local preview)",
    steps: [
      { step: 1, agent: "planner_agent", message: `Parsed ${payload.context.domain} inputs for ${payload.context.business_name}.` },
      { step: 2, agent: "domain_specialist", message: `Validated metrics and structured execution parameters: ${JSON.stringify(payload.context)}` },
      { step: 3, agent: "action_executor", message: "Generated ready-to-send business output." }
    ],
    result: {
      summary: `[Preview Output — Start backend on port 8000 for live LLM execution]\n\nTask Submitted:\n${payload.task}`
    }
  };
}

// Render Execution Pipeline & Output
function renderRun(data) {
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
  outputSection.scrollIntoView({ behavior: "smooth" });
}

// Render Sidebar History
function renderHistory() {
  if (runHistory.length === 0) {
    historyList.innerHTML = `<li class="empty-history">No runs yet. Fill a workflow & run!</li>`;
    return;
  }
  historyList.innerHTML = runHistory
    .map((item, idx) => `<li class="history-item" data-idx="${idx}">${item.label}</li>`)
    .join("");

  document.querySelectorAll(".history-item").forEach(el => {
    el.addEventListener("click", () => {
      const saved = runHistory[el.getAttribute("data-idx")];
      renderRun(saved.data);
    });
  });
}

// Handle Form Submission
agentForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  let payload;
  try {
    payload = buildTaskPayload();
  } catch (err) {
    return alert(err.message);
  }

  runBtn.disabled = true;
  runBtn.textContent = "Agents Executing...";

  let data;
  try {
    const res = await fetch(`${API_BASE}/run-agent`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task: payload.task, context: payload.context })
    });
    if (!res.ok) throw new Error("Backend error");
    data = await res.json();
  } catch {
    data = simulateAgentResponse(payload);
  } finally {
    runBtn.disabled = false;
    runBtn.textContent = "Run Autonomous Agent";
  }

  renderRun(data);
  runHistory.unshift({ label: payload.label, data });
  runHistory = runHistory.slice(0, 10);
  localStorage.setItem("bizpilot_runs", JSON.stringify(runHistory));
  renderHistory();
});

// Copy Output
document.getElementById("copy-btn").addEventListener("click", () => {
  const text = document.getElementById("result-summary").textContent;
  navigator.clipboard.writeText(text);
  const btn = document.getElementById("copy-btn");
  btn.textContent = "Copied!";
  setTimeout(() => (btn.textContent = "Copy Output"), 1500);
});

// Clear History
document.getElementById("clear-history").addEventListener("click", () => {
  runHistory = [];
  localStorage.removeItem("bizpilot_runs");
  renderHistory();
});

checkHealth();
renderHistory();