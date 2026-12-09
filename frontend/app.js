// Smart Local Preview when Backend is Offline
function simulateAgentResponse(payload) {
  const ctx = payload.context;
  let generatedDraft = "";

  if (ctx.domain === "inventory") {
    generatedDraft =
`PURCHASE ORDER — ${ctx.business_name.toUpperCase()}
To: ${ctx.supplier || "Supplier Desk"}
Subject: Urgent Restock Order: ${ctx.item}

Hi Team,
Our current stock for "${ctx.item}" has dropped to ${ctx.current_stock} units. Please dispatch ${ctx.reorder_qty} units at the earliest convenience.

• Item: ${ctx.item}
• Current Stock: ${ctx.current_stock} units
• Order Quantity: ${ctx.reorder_qty} units
• Notes: ${ctx.extra_notes || "Standard delivery terms apply."}

Regards,
${ctx.business_name} Operations`;
  } else if (ctx.domain === "invoice") {
    generatedDraft =
`WHATSAPP / EMAIL REMINDER (${ctx.tone.toUpperCase()})

Hi ${ctx.client},
Hope you're doing well! This is a ${ctx.tone.toLowerCase()} reminder from ${ctx.business_name} regarding your pending invoice of ₹${ctx.amount_inr.toLocaleString("en-IN")}, which is currently ${ctx.days_overdue} days overdue.

Please arrange payment at your earliest convenience. ${ctx.extra_notes ? `\nNote: ${ctx.extra_notes}` : ""}

Thank you,
${ctx.business_name}`;
  } else if (ctx.domain === "profit") {
    const rev = ctx.daily_revenue_inr || 0;
    const exp = ctx.daily_expenses_inr || 0;
    const net = rev - exp;
    const margin = rev > 0 ? ((net / rev) * 100).toFixed(1) : "N/A";
    generatedDraft =
`FINANCIAL AUDIT (${ctx.period.toUpperCase()}) — ${ctx.business_name}

• Revenue Recorded: ₹${rev.toLocaleString("en-IN")}
• Expenses Recorded: ₹${exp.toLocaleString("en-IN")}
• Net Profit: ₹${net.toLocaleString("en-IN")} (${margin}% margin)
• Primary Cost Driver: ${ctx.top_expense}

Recommended Action Plan for "${ctx.goal}":
1. Audit vendor rates on "${ctx.top_expense}" to trim 10–12% overhead.
2. Bundle high-margin items during peak hours to lift average order value.
3. Track daily expense caps before restocking non-essential inventory.`;
  } else if (ctx.domain === "promo") {
    generatedDraft =
`${ctx.channel.toUpperCase()} CAMPAIGN DRAFT

🔥 ${ctx.offer.toUpperCase()} at ${ctx.business_name}! 🔥
Hey ${ctx.audience || "valued customers"}, treat yourself to our ${ctx.product} and enjoy ${ctx.offer}!

⏳ Limited-time deal — reply "CLAIM" or visit us today before stock runs out!
${ctx.extra_notes ? `(${ctx.extra_notes})` : ""}`;
  } else {
    generatedDraft =
`ACTION PLAN FOR ${ctx.business_name.toUpperCase()}

Objective: ${payload.task}

1. Scope & Context Verified: Daily Revenue ₹${ctx.daily_revenue_inr || 0} | Expenses ₹${ctx.daily_expenses_inr || 0}.
2. Execution Strategy: Prioritized high-impact tasks and prepared operational checklist.
3. Next Step: Review parameters and approve automated dispatch.`;
  }

  return {
    run_id: `preview_${Date.now().toString().slice(-4)}`,
    status: "completed (smart preview)",
    steps: [
      { step: 1, agent: "planner_agent", message: `Analyzed ${ctx.domain} workflow inputs for ${ctx.business_name}.` },
      { step: 2, agent: "domain_specialist", message: `Calculated live metrics & applied business rules (${ctx.domain}).` },
      { step: 3, agent: "action_executor", message: "Drafted ready-to-send business deliverable." }
    ],
    result: {
      summary: generatedDraft
    }
  };
}