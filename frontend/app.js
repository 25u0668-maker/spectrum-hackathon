const API_BASE = "http://localhost:8000";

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
  } catch {
    statusBadge.textContent = "● Backend Offline (port 8000)";
    statusBadge.className = "badge offline";
  }
}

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
renderHistory();