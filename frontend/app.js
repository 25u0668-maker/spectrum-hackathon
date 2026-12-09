async function api(path, options = {}) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    return mockFallback(path, options);
  }
}

function mockFallback(path, options = {}) {
  if (path === "/dashboard") return mockState.dashboard;
  if (path === "/alerts") return mockState.alerts;
  if (path === "/activity") return mockState.activity;
  if (path === "/inventory") return mockState.inventory;
  if (path === "/invoices" && options.method === "POST") {
    const body = JSON.parse(options.body || "{}");
    const item = mockState.inventory.find((i) => i.sku === body.sku) || mockState.inventory[0];
    const qty = Number(body.quantity || 1);
    const total = (item ? item.price : 100) * qty;
    const inv = {
      id: mockState.invoices.length + 1,
      customer: body.customer || "Walk-in Customer",
      sku: item ? item.sku : "SKU-101",
      quantity: qty,
      total,
    };
    mockState.invoices.unshift(inv);
    mockState.dashboard.total_invoices += 1;
    mockState.dashboard.total_revenue += total;
    mockState.dashboard.units_sold += qty;
    return inv;
  }
  if (path === "/invoices") return mockState.invoices;
  if (path === "/run-agent") {
    const body = JSON.parse(options.body || "{}");
    const entry = { status: "preview", task: body.task || "Agent run" };
    mockState.activity.unshift(entry);
    return { mode: "local-preview", ...entry, context: body.context || {} };
  }
  if (path === "/reset-demo") {
    return { status: "reset (local preview)" };
  }
  return {};
}