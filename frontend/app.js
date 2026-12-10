
// =========================================================
// 6. BIZPILOT 360 — FOUR AI AGENT INTEGRATION
// =========================================================

// Preset task buttons
document.querySelectorAll(".chip").forEach(chip => {
  chip.addEventListener("click", () => {
    const taskInput = $("agent-task");
    if (taskInput) {
      taskInput.value = chip.dataset.task || "";
      taskInput.focus();
    }
  });
});

if ($("form-agents")) {
  $("form-agents").addEventListener("submit", async (e) => {
    e.preventDefault();
    e.stopPropagation();

    const task = $("agent-task").value.trim();
    const btn = $("agent-run-btn");
    const pipeline = $("agent-pipeline");

    if (!task) {
      alert("Please select or enter an agent task.");
      return;
    }

    // Keep the user on the AI Agents page
    switchView("agents");

    btn.disabled = true;
    btn.textContent = "Agents Executing...";

    pipeline.classList.remove("hidden");

    $("run-id").textContent = "Starting...";
    $("agent-steps").innerHTML = `
      <div class="step-card">
        <strong>EXECUTING BIZPILOT 360</strong>
        <div>AI agents are analysing your business data. Please wait...</div>
      </div>
    `;

    $("agent-summary").value = "BizPilot 360 is processing your request...";

    $("approval-badge").textContent = "⏳ Processing";
    $("approval-badge").className = "pill amber";
    $("approve-agent-btn").disabled = true;

    const context = {
      low_stock_items: state.products.filter(p => p.stock <= p.min),
      unpaid_invoices: state.invoices.filter(i => i.status !== "Paid"),
      products: state.products,
      invoices: state.invoices,
      extra_delay: 1,
      usage_increase: 15
    };

    try {
      const res = await fetch(`${API_BASE}/run-agent`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ task, context })
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Backend error ${res.status}: ${errorText}`);
      }

      const data = await res.json();

      if (data.status && data.status !== "completed") {
        throw new Error(`Agent execution status: ${data.status}`);
      }

      $("run-id").textContent = data.run_id || "Completed";

      const agentNames = [
        "RISK DETECTION AGENT",
        "BUSINESS ANALYST",
        "SIMULATION AGENT",
        "RECOVERY AGENT"
      ];

      const steps = Array.isArray(data.steps) ? data.steps : [];

      $("agent-steps").innerHTML = steps.map((step, index) => {
        const message = typeof step === "string"
          ? step
          : step.message || JSON.stringify(step);

        const agent = typeof step === "string"
          ? agentNames[index] || `AI AGENT ${index + 1}`
          : (step.agent || agentNames[index] || "AI AGENT").toUpperCase();

        return `
          <div class="step-card">
            <strong>STEP ${index + 1} • ${agent}</strong>
            <div>${escapeHTML(message)}</div>
          </div>
        `;
      }).join("");

      // Read backend results
      const result = data.result || {};

      const riskData = result.risk_detection || {};
      const simulationData = result.simulation || {};
      const recoveryData = result.recovery || {};

      const riskItems = Array.isArray(riskData.risks)
        ? riskData.risks : [];

      const simulationItems = Array.isArray(simulationData.results)
        ? simulationData.results : [];

      const recoveryItems = Array.isArray(recoveryData.recovery_plans)
        ? recoveryData.recovery_plans : [];

      // Generate readable report
      let output = "";

      output += "BIZPILOT 360 — BUSINESS INTELLIGENCE REPORT\n";
      output += "============================================\n\n";

      output += "BUSINESS TASK\n";
      output += "--------------------------------------------\n";
      output += task + "\n\n";

      output += "1. BUSINESS ANALYSIS\n";
      output += "--------------------------------------------\n";

      output += (
        result.summary ||
        result.business_analyst?.summary ||
        "Business analysis completed."
      ) + "\n\n";

      output += "2. RISK ANALYSIS\n";
      output += "--------------------------------------------\n";
      output += `Total High-Risk Materials: ${riskItems.length}\n\n`;

      if (riskItems.length) {
        riskItems.forEach((item, index) => {
          output += `${index + 1}. ${item.material || "Unknown Material"}\n`;
          output += `   Risk Level: ${item.severity || "Not specified"}\n`;
          output += `   Stock Remaining: ${item.days_remaining ?? "N/A"} days\n`;
          output += `   Supplier Delay: ${item.supplier_delay ?? "N/A"} days\n`;
          output += `   Expected Shortage: ${item.shortage ?? "N/A"} units\n`;
          output += "   Recommendation: Immediate attention required.\n\n";
        });
      } else {
        output += "No high-risk materials detected or no risk details returned.\n\n";
      }

      output += "3. SIMULATION FORECAST\n";
      output += "--------------------------------------------\n";

      const scenario = simulationData.scenario || {};

      output += `Demand Increase: ${scenario.usage_increase_percent ?? 15}%\n`;
      output += `Additional Supplier Delay: ${scenario.extra_supplier_delay ?? 1} day(s)\n\n`;

      if (simulationItems.length) {
        simulationItems.forEach(item => {
          output += `Product: ${item.material || "Unknown"}\n`;
          output += `   Predicted Stock Duration: ${item.days_remaining ?? "N/A"} days\n`;
          output += `   Expected Shortage: ${item.expected_shortage ?? "N/A"} units\n`;
          output += `   Risk Level: ${item.risk || "Not specified"}\n\n`;
        });
      } else {
        output += "No simulation details available.\n\n";
      }

      output += "4. RECOVERY RECOMMENDATIONS\n";
      output += "--------------------------------------------\n";

      if (recoveryItems.length) {
        recoveryItems.forEach((plan, index) => {
          output += `${index + 1}. ${plan.material || "Unknown Material"} (${plan.severity || "Review"})\n`;

          const actions = Array.isArray(plan.actions)
            ? plan.actions : [];

          actions.forEach(action => {
            output += `   - ${action}\n`;
          });

          output += "\n";
        });
      } else {
        output += "No recovery plans available.\n";
      }

      output += "\n============================================\n";
      output += "END OF BIZPILOT 360 REPORT";

      $("agent-summary").value = output;

      $("approval-badge").textContent = "⏳ Awaiting Owner Approval";
      $("approval-badge").className = "pill amber";

      $("approve-agent-btn").disabled = false;

      logAudit(
        "AI Agents",
        `Executed BizPilot 360 task: ${task.slice(0, 70)}`,
        "AI Engine"
      );

      saveState();

      // Explicitly stay on AI Agents after rendering
      switchView("agents");

      // Scroll to the generated report
      pipeline.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

    } catch (error) {
      console.error("BizPilot 360 Error:", error);

      $("run-id").textContent = "Execution Failed";

      $("agent-steps").innerHTML = `
        <div class="step-card">
          <strong>AI AGENT CONNECTION ERROR</strong>
          <div>${escapeHTML(error.message)}</div>
          <div>Check that the backend is running at localhost:8000.</div>
        </div>
      `;

      $("agent-summary").value =
        "BizPilot 360 could not complete this task.\n\n" +
        error.message +
        "\n\nPlease check the backend terminal and try again.";

      $("approval-badge").textContent = "❌ Execution Failed";
      $("approval-badge").className = "pill red";

      $("approve-agent-btn").disabled = true;

      // Stay on AI Agents even if execution fails
      switchView("agents");

    } finally {
      btn.disabled = false;
      btn.textContent = "Run Autonomous Agent";
    }
  });
}

// Escape backend-provided text before inserting it into HTML
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}
