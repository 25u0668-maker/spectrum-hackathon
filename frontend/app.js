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
  const chartH = bottomY - topY;
  const stepX = (rightX - leftPad) / (d.labels.length - 1);

  const coordsS = d.sales.map((v, i) => [
    Math.round(leftPad + i * stepX),
    Math.round(bottomY - (v / d.maxVal) * chartH)
  ]);
  const coordsP = d.purch.map((v, i) => [
    Math.round(leftPad + i * stepX),
    Math.round(bottomY - (v / d.maxVal) * chartH)
  ]);

  const pathSales = buildSmoothPath(coordsS);
  const pathPurch = buildSmoothPath(coordsP);
  const areaSales = `${pathSales} L ${coordsS[coordsS.length - 1][0]} ${bottomY} L ${coordsS[0][0]} ${bottomY} Z`;

  // Horizontal Gridlines + Y-Axis Labels
  const gridHtml = d.yLabels.map((lbl, idx) => {
    const y = Math.round(bottomY - (idx / (d.yLabels.length - 1)) * chartH);
    return `
      <line x1="${leftPad}" y1="${y}" x2="${rightX}" y2="${y}" stroke="#23322c" stroke-dasharray="${idx === 0 ? "0" : "4,4"}" />
      <text x="${leftPad - 10}" y="${y + 4}" fill="#9ca3af" font-size="11" text-anchor="end">${lbl}</text>
    `;
  }).join("");

  // X-Axis Labels + Interactive Hover Columns
  const colsHtml = d.labels.map((lbl, i) => {
    const [x, yS] = coordsS[i];
    const [, yP] = coordsP[i];
    return `
      <text x="${x}" y="228" fill="#9ca3af" font-size="11" text-anchor="middle">${lbl}</text>
      <circle cx="${x}" cy="${yS}" r="4.5" fill="#10b981" stroke="#0c1310" stroke-width="2" />
      <circle cx="${x}" cy="${yP}" r="3.5" fill="#9ca3af" stroke="#0c1310" stroke-width="1.5" />
      <rect class="hover-col" data-idx="${i}" x="${x - stepX / 2}" y="${topY}" width="${stepX}" height="${chartH}" fill="transparent" style="cursor:pointer;" />
    `;
  }).join("");

  const svg = document.getElementById("sales-svg");
  svg.innerHTML = `
    <defs>
      <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#10b981" stop-opacity="0.35" />
        <stop offset="100%" stop-color="#10b981" stop-opacity="0.0" />
      </linearGradient>
    </defs>
    ${gridHtml}
    <path d="${areaSales}" fill="url(#emeraldGrad)" />
    <path d="${pathSales}" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" />
    <path d="${pathPurch}" fill="none" stroke="#9ca3af" stroke-width="2" stroke-dasharray="5,5" stroke-linecap="round" />
    <line id="hover-guide" x1="0" y1="${topY}" x2="0" y2="${bottomY}" stroke="#10b981" stroke-width="1" stroke-dasharray="3,3" opacity="0" />
    ${colsHtml}
  `;

  // Wire up interactive tooltips
  const tooltip = document.getElementById("chart-tooltip");
  const guide = document.getElementById("hover-guide");
  const container = document.getElementById("chart-container");

  svg.querySelectorAll(".hover-col").forEach(rect => {
    rect.addEventListener("mouseenter", () => {
      const i = Number(rect.dataset.idx);
      const [x, yS] = coordsS[i];
      guide.setAttribute("x1", x);
      guide.setAttribute("x2", x);
      guide.setAttribute("opacity", "1");

      const pctX = (x / 680) * container.clientWidth;
      const pctY = (yS / 240) * container.clientHeight;
      tooltip.style.left = `${pctX}px`;
      tooltip.style.top = `${pctY}px`;
      tooltip.innerHTML = `
        <strong>${d.labels[i]} Performance</strong>
        <div>● Sales: ₹${d.sales[i]}${d.unit}</div>
        <div style="color:#9ca3af;">● Purchases: ₹${d.purch[i]}${d.unit}</div>
      `;
      tooltip.classList.remove("hidden");
    });

    rect.addEventListener("mouseleave", () => {
      guide.setAttribute("opacity", "0");
      tooltip.classList.add("hidden");
    });
  });
}