// =========================================================
// GLOBAL SEARCH DROPDOWN & DIRECT NAVIGATION
// =========================================================
window.jumpToSearchMatch = (view, query) => {
  switchView(view);
  renderAll(query);
  if ($("search-dropdown")) $("search-dropdown").classList.add("hidden");
};

if ($("global-search")) {
  const searchInput = $("global-search");
  const dropdown = $("search-dropdown");

  searchInput.addEventListener("input", (e) => {
    const raw = e.target.value.trim();
    const q = raw.toLowerCase();
    renderAll(raw);

    if (!dropdown) return;
    if (!q) {
      dropdown.classList.add("hidden");
      return;
    }

    const matches = [];

    state.customers.filter(c => c.name.toLowerCase().includes(q) || c.city.toLowerCase().includes(q)).forEach(c => {
      const custInvoices = state.invoices.filter(i => i.client.toLowerCase() === c.name.toLowerCase());
      matches.push({
        view: "customers",
        badge: "Customer",
        title: c.name,
        meta: `${c.city} · ${c.phone} · Due: ₹${c.due.toLocaleString("en-IN")} (${custInvoices.length} invoices)`
      });
    });

    state.products.filter(p => p.name.toLowerCase().includes(q) || p.cat.toLowerCase().includes(q)).forEach(p => {
      matches.push({
        view: "products",
        badge: "Product",
        title: p.name,
        meta: `${p.cat} · ₹${p.price} · ${p.stock} in stock`
      });
    });

    state.invoices.filter(i => i.client.toLowerCase().includes(q) || i.id.toLowerCase().includes(q)).forEach(i => {
      matches.push({
        view: "invoices",
        badge: "Invoice",
        title: `${i.id} — ${i.client}`,
        meta: `₹${i.amount.toLocaleString("en-IN")} · ${i.status} (${i.date})`
      });
    });

    if (matches.length === 0) {
      dropdown.innerHTML = `<div style="padding:0.65rem 0.8rem; color:#9ca3af; font-size:0.84rem;">No matching customers, products, or invoices for "${raw}"</div>`;
    } else {
      dropdown.innerHTML = matches.map(m => `
        <div onclick="jumpToSearchMatch('${m.view}', '${raw.replace(/'/g, "\\'")}')" style="padding:0.6rem 0.75rem; border-radius:8px; cursor:pointer; display:flex; justify-content:space-between; align-items:center; gap:0.5rem; border-bottom:1px solid #1d2a24;" onmouseover="this.style.background='#182620'" onmouseout="this.style.background='transparent'">
          <div>
            <strong style="color:#f3f4f6; font-size:0.88rem; display:block;">${m.title}</strong>
            <span style="color:#9ca3af; font-size:0.78rem;">${m.meta}</span>
          </div>
          <span class="pill green">${m.badge} →</span>
        </div>
      `).join("");
    }
    dropdown.classList.remove("hidden");
  });

  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const q = searchInput.value.trim().toLowerCase();
      if (!q) return;
      if (state.customers.some(c => c.name.toLowerCase().includes(q))) {
        jumpToSearchMatch("customers", searchInput.value.trim());
      } else if (state.products.some(p => p.name.toLowerCase().includes(q))) {
        jumpToSearchMatch("products", searchInput.value.trim());
      } else if (state.invoices.some(i => i.client.toLowerCase().includes(q) || i.id.toLowerCase().includes(q))) {
        jumpToSearchMatch("invoices", searchInput.value.trim());
      }
    }
  });

  document.addEventListener("click", (e) => {
    if (!searchInput.contains(e.target) && dropdown && !dropdown.contains(e.target)) {
      dropdown.classList.add("hidden");
    }
  });
}