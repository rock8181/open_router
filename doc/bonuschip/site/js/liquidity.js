import { formatEok, formatManwon } from "./ui.js";

const NET_CASH_FACTOR = 0.64;
const NET_STOCK_FACTOR = 0.45;
const PSU_AMOUNT = 23000;
const MUTED = "#a1a1aa";
const FALLBACK_ACCENT = "#0ea5e9";

function toFinite(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function createLiquidityPanel() {
  const state = { mode: "gross" };
  let lastPlan = null;
  let accent = FALLBACK_ACCENT;

  const grossTab = document.getElementById("liq-tab-gross");
  const netTab = document.getElementById("liq-tab-net");

  function setMode(mode) {
    state.mode = mode;
    if (grossTab) {
      grossTab.classList.toggle("is-active", mode === "gross");
      grossTab.setAttribute("aria-selected", String(mode === "gross"));
    }
    if (netTab) {
      netTab.classList.toggle("is-active", mode === "net");
      netTab.setAttribute("aria-selected", String(mode === "net"));
    }
    render(lastPlan);
  }

  if (grossTab) grossTab.addEventListener("click", () => setMode("gross"));
  if (netTab) netTab.addEventListener("click", () => setMode("net"));

  function buildPayouts(plan) {
    const yearly = Array.isArray(plan.yearly) ? plan.yearly.slice(0, 5) : [];
    const payouts = [];
    for (let year = 2027; year <= 2033; year += 1) {
      payouts.push({ year, cash: 0, stock: 0, psu: 0, cashParts: [], stockParts: [] });
    }
    const byYear = new Map(payouts.map((payout) => [payout.year, payout]));

    yearly.forEach((entry, index) => {
      const salary = toFinite(entry.salary);
      const cash = salary * 0.7;
      const stock = Math.max(0, toFinite(entry.total) - cash);
      const firstYear = 2027 + index;

      const cashYear = byYear.get(firstYear);
      if (cashYear) {
        cashYear.cash += cash;
        cashYear.cashParts.push({ year: entry.year, amount: cash });
      }

      for (let k = 0; k < 3; k += 1) {
        const target = byYear.get(firstYear + k);
        if (target) {
          target.stock += stock / 3;
          target.stockParts.push({ year: entry.year, amount: stock / 3 });
        }
      }
    });

    const psuYear = byYear.get(2028);
    if (psuYear) psuYear.psu += PSU_AMOUNT;

    for (const payout of payouts) {
      if (state.mode === "net") {
        payout.cash *= NET_CASH_FACTOR;
        payout.stock *= NET_STOCK_FACTOR;
        payout.psu *= NET_STOCK_FACTOR;
        payout.cashParts = payout.cashParts.map((part) => ({ ...part, amount: part.amount * NET_CASH_FACTOR }));
        payout.stockParts = payout.stockParts.map((part) => ({ ...part, amount: part.amount * NET_STOCK_FACTOR }));
      }
      payout.total = payout.cash + payout.stock + payout.psu;
    }
    return payouts;
  }

  function renderChart(payouts) {
    const container = document.getElementById("liquidity-chart");
    if (!container) return;
    const ns = "http://www.w3.org/2000/svg";
    const width = 560;
    const height = 240;
    const padX = 16;
    const padTop = 28;
    const padBottom = 34;
    const chartH = height - padTop - padBottom;
    const maxTotal = Math.max(1, ...payouts.map((payout) => payout.total));
    const slot = (width - padX * 2) / payouts.length;
    const barW = Math.min(48, slot * 0.55);

    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");

    const grid = document.createElementNS(ns, "line");
    grid.setAttribute("x1", String(padX));
    grid.setAttribute("x2", String(width - padX));
    grid.setAttribute("y1", String(height - padBottom));
    grid.setAttribute("y2", String(height - padBottom));
    grid.setAttribute("class", "chart-grid");
    svg.append(grid);

    payouts.forEach((payout, index) => {
      const x = padX + slot * index + (slot - barW) / 2;
      const baseY = height - padBottom;
      let y = baseY;
      const segments = [
        { value: payout.cash, fill: accent, opacity: 1 },
        { value: payout.stock, fill: accent, opacity: 0.55 },
        { value: payout.psu, fill: MUTED, opacity: 1 }
      ];
      for (const segment of segments) {
        const h = (segment.value / maxTotal) * chartH;
        if (h <= 0) continue;
        y -= h;
        const rect = document.createElementNS(ns, "rect");
        rect.setAttribute("x", String(x));
        rect.setAttribute("y", String(y));
        rect.setAttribute("width", String(barW));
        rect.setAttribute("height", String(h));
        rect.setAttribute("rx", "3");
        rect.setAttribute("fill", segment.fill);
        rect.setAttribute("opacity", String(segment.opacity));
        svg.append(rect);
      }

      const valueLabel = document.createElementNS(ns, "text");
      valueLabel.setAttribute("x", String(x + barW / 2));
      valueLabel.setAttribute("y", String(Math.max(12, y - 6)));
      valueLabel.setAttribute("text-anchor", "middle");
      valueLabel.setAttribute("class", "chart-label");
      valueLabel.textContent = formatEok(payout.total);
      svg.append(valueLabel);

      const yearLabel = document.createElementNS(ns, "text");
      yearLabel.setAttribute("x", String(x + barW / 2));
      yearLabel.setAttribute("y", String(height - padBottom + 18));
      yearLabel.setAttribute("text-anchor", "middle");
      yearLabel.setAttribute("class", "chart-year");
      yearLabel.textContent = String(payout.year);
      svg.append(yearLabel);
    });

    container.replaceChildren(svg);
  }

  function renderLegend() {
    const legend = document.getElementById("liquidity-legend");
    if (!legend) return;
    const items = [
      { label: "OPI, TAI 현금", cls: "legend-cash" },
      { label: "성과주식", cls: "legend-stock" },
      { label: "PSU", cls: "legend-psu" }
    ];
    legend.replaceChildren(
      ...items.map((item) => {
        const li = document.createElement("li");
        li.className = item.cls;
        li.textContent = item.label;
        return li;
      })
    );
  }

  function render(plan) {
    if (!plan || typeof plan !== "object") return;
    lastPlan = plan;
    accent = typeof plan.accent === "string" && plan.accent ? plan.accent : FALLBACK_ACCENT;

    const payouts = buildPayouts(plan);
    const peak = payouts.reduce((best, payout) => (payout.total > best.total ? payout : best), payouts[0]);

    const headline = document.getElementById("liquidity-headline");
    if (headline) headline.textContent = `${peak.year}년에 가장 많이 풀려요 · ${formatEok(peak.total)}`;

    renderLegend();
    renderChart(payouts);

    const tableBody = document.getElementById("liquidity-table-body");
    if (tableBody) {
      tableBody.replaceChildren(
        ...payouts.map((payout) => {
          const tr = document.createElement("tr");
          const yearCell = document.createElement("td");
          yearCell.textContent = String(payout.year);
          const cashCell = document.createElement("td");
          cashCell.textContent = formatManwon(payout.cash);
          const stockCell = document.createElement("td");
          stockCell.textContent = formatEok(payout.stock + payout.psu);
          tr.append(yearCell, cashCell, stockCell);
          return tr;
        })
      );
    }

    const details = document.getElementById("liquidity-details");
    if (details) {
      details.replaceChildren(
        ...payouts.map((payout) => {
          const li = document.createElement("li");
          const title = document.createElement("strong");
          title.textContent = `${payout.year}년 ${formatEok(payout.total)}`;
          const parts = [];
          if (payout.cash > 0) parts.push(`OPI 현금 ${formatEok(payout.cash)}`);
          for (const part of payout.stockParts) parts.push(`${String(part.year).slice(2)} 성과주식 ${formatEok(part.amount)}`);
          if (payout.psu > 0) parts.push(`PSU ${formatEok(payout.psu)}`);
          const copy = document.createElement("p");
          copy.textContent = parts.join(" + ");
          li.append(title, copy);
          return li;
        })
      );
    }
  }

  return { render };
}
