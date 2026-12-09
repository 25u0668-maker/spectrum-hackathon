// =========================================================
// 8. GLOBAL SEARCH DROPDOWN & DIRECT NAVIGATION (BODY FIXED)
// =========================================================
window.jumpToSearchMatch = (view, query) => {
  switchView(view);
  renderAll(query);
  const dd = document.getElementById("stockify-search-dd");
  if (dd) dd.style.display = "none";
};

(function initGlobalSearch() {
  const searchInput = document.getElementById("global-search");
  if (!searchInput) return;

  // Remove any old nested dropdown so there are no duplicate IDs
  const oldDd = document.getElementById("search-dropdown");
  if (oldDd) oldDd.remove();

  // Mount directly on document.body so NO parent overflow:hidden can ever clip it
  const dropdown = document.createElement("div");
  dropdown.id = "stockify-search-dd";
  dropdown.style.cssText = "display:none; position:fixed; background:#121b17; border:1px solid #10b981; border-radius:10px; box-shadow:0 14px 32px rgba(0,0,0,0.85); z-index:999999; max-height:340px; overflow-y:auto; padding:0.45rem;";
  document.body.appendChild(dropdown);

  function positionDropdown() {
    const rect = searchInput.getBoundingClientRect();
    dropdown.style.top = `${rect.bottom + 8}px`;
    dropdown.style.left = `${rect.left}px`;
    dropdown.style.width = `${Math.max(rect.width, 360)}px`;
  }

  function runSearchDropdown() {
    const raw = searchInput.value.trim();
    const q = raw.toLowerCase();
    renderAll(raw);

    if (!q) {
      dropdown.style.display = "none";
      return;
    }

    positionDropdown();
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
        <div onclick="jumpToSearchMatch('${m.view}', '${raw.replace(/'/g, "\\'")}')" style="padding:0.65rem 0.8rem; border-radius:8px; cursor:pointer; display:flex; justify-content:space-between; align-items:center; gap:0.75rem; border-bottom:1px solid #1d2a24;" onmouseover="this.style.background='#182620'" onmouseout="this.style.background='transparent'">
          <div>
            <strong style="color:#f3f4f6; font-size:0.9rem; display:block;">${m.title}</strong>
            <span style="color:#9ca3af; font-size:0.78rem;">${m.meta}</span>
          </div>
          <span class="pill green">${m.badge} →</span>
        </div>
      `).join("");
    }
    dropdown.style.display = "block";
  }

  searchInput.addEventListener("input", runSearchDropdown);
  searchInput.addEventListener("focus", runSearchDropdown);
  window.addEventListener("resize", () => { if (dropdown.style.display === "block") positionDropdown(); });

  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const raw = searchInput.value.trim();
      const q = raw.toLowerCase();
      if (!q) return;
      if (state.customers.some(c => c.name.toLowerCase().includes(q) || c.city.toLowerCase().includes(q))) {
        jumpToSearchMatch("customers", raw);
      } else if (state.products.some(p => p.name.toLowerCase().includes(q))) {
        jumpToSearchMatch("products", raw);
      } else if (state.invoices.some(i => i.client.toLowerCase().includes(q) || i.id.toLowerCase().includes(q))) {
        jumpToSearchMatch("invoices", raw);
      }
    }
  });

  document.addEventListener("click", (e) => {
    if (!searchInput.contains(e.target) && !dropdown.contains(e.target)) {
      dropdown.style.display = "none";
    }
  });
})();