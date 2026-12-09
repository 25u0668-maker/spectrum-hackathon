// Copy Output (reads from textarea .value)
document.getElementById("copy-btn").addEventListener("click", () => {
  const text = document.getElementById("result-summary").value;
  navigator.clipboard.writeText(text);
  const btn = document.getElementById("copy-btn");
  btn.textContent = "Copied!";
  setTimeout(() => (btn.textContent = "Copy Output"), 1500);
});

// Human-in-the-Loop Approval Action
document.getElementById("approve-btn").addEventListener("click", () => {
  const approvalStatus = document.getElementById("approval-status");
  const approveBtn = document.getElementById("approve-btn");
  const stepsList = document.getElementById("steps-list");

  approvalStatus.textContent = "✅ Approved & Dispatched by Owner";
  approvalStatus.className = "approval-badge approved";
  approveBtn.disabled = true;
  approveBtn.textContent = "Dispatched";

  stepsList.insertAdjacentHTML("beforeend", `
    <div class="step-item" style="border-left-color: #34d399;">
      <div class="step-agent" style="color: #34d399;">Step 4 • human_in_the_loop</div>
      <div>Owner reviewed, approved, and dispatched the final business action.</div>
    </div>
  `);
});