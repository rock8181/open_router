function toFinite(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function setText(id, text) {
  const node = document.getElementById(id);
  if (node) node.textContent = text;
}

function formatEokNumber(absManwon) {
  const tenths = Math.round(absManwon / 1000);
  const eok = tenths / 10;
  return tenths % 10 === 0 ? String(eok) : eok.toFixed(1);
}

export function formatManwon(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "0원";
  const amount = Math.round(number);
  if (amount === 0) return "0원";
  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);
  if (abs < 10000) return `${sign}${abs.toLocaleString("ko-KR")}만 원`;
  return `${sign}${formatEokNumber(abs)}억 원`;
}

export function formatEok(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "0억";
  const sign = number < 0 ? "-" : "";
  return `${sign}${formatEokNumber(Math.abs(number))}억`;
}

export function setCompanyAccent(accent) {
  if (typeof accent !== "string" || accent === "") return;
  document.documentElement.style.setProperty("--company-accent", accent);
}

export function updateHero(hero) {
  if (!hero || typeof hero !== "object") return;
  setText("bd-salary", formatManwon(hero.salary));
  setText("bd-opi", formatManwon(hero.opi));
  setText("bd-tai", formatManwon(hero.tai));
  setText("bd-special", formatManwon(hero.special));
  setText("bd-gross", formatManwon(hero.gross));
  setText("bd-tax", formatManwon(hero.tax));
  setText("bd-net", formatManwon(hero.net));
  setText("result-annual", formatManwon(hero.gross));
  setText("result-multiple", `${toFinite(hero.multiple).toFixed(1)}배`);
  setText("result-after-tax", formatManwon(hero.net));
}

export function updateYearlyTable(yearly, ops) {
  const body = document.getElementById("yearly-table-body");
  if (!body || !Array.isArray(yearly)) return;

  const opList = Array.isArray(ops) ? ops : [];
  const expanded = new Set();
  body.querySelectorAll(".year-breakdown-toggle").forEach((toggle) => {
    if (toggle.getAttribute("aria-expanded") !== "true") return;
    const id = toggle.getAttribute("aria-controls");
    if (id) expanded.add(id);
  });

  const focused = document.activeElement;
  const focusedIndex =
    focused && focused.classList && focused.classList.contains("yearly-op-input")
      ? focused.getAttribute("data-index")
      : null;

  const rows = [];
  yearly.slice(0, 5).forEach((entry, index) => {
    if (!entry) return;
    const year = toFinite(entry.year);
    const op = toFinite(opList[index] ?? entry.op);
    const salary = toFinite(entry.salary);
    const total = toFinite(entry.total);
    const afterTax = toFinite(entry.afterTax);
    const breakdownId = `year-breakdown-${year}`;
    const isOpen = expanded.has(breakdownId);

    const row = document.createElement("tr");

    const yearCell = document.createElement("td");
    yearCell.textContent = String(year);

    const opCell = document.createElement("td");
    const input = document.createElement("input");
    input.className = "yearly-op-input";
    input.dataset.index = String(index);
    input.type = "number";
    input.min = "0";
    input.max = "1000";
    input.step = "1";
    input.value = String(op);
    input.setAttribute("aria-label", `${year}년 영업이익 (조 원)`);
    opCell.append(input);

    const totalCell = document.createElement("td");
    totalCell.className = "year-total";
    totalCell.textContent = formatEok(total);

    const afterTaxCell = document.createElement("td");
    afterTaxCell.className = "year-after-tax";
    afterTaxCell.textContent = formatEok(afterTax);

    const toggleCell = document.createElement("td");
    const toggle = document.createElement("button");
    toggle.className = "year-breakdown-toggle";
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-controls", breakdownId);
    toggle.setAttribute(
      "aria-label",
      `${year}년 성과 보상 구성 ${isOpen ? "위로 접기" : "아래로 펼치기"}`
    );
    toggle.textContent = "▾";
    toggleCell.append(toggle);

    row.append(yearCell, opCell, totalCell, afterTaxCell, toggleCell);

    const breakdown = document.createElement("tr");
    breakdown.className = "year-breakdown";
    breakdown.id = breakdownId;
    breakdown.hidden = !isOpen;

    const breakdownCell = document.createElement("td");
    breakdownCell.colSpan = 5;

    const content = document.createElement("div");
    content.className = "year-breakdown-content";
    content.textContent = `기본 연봉 ${formatManwon(salary)} · 성과급 ${formatManwon(total - salary)} · 세전 ${formatManwon(total)} · 세후 ${formatManwon(afterTax)}`;
    breakdownCell.append(content);
    breakdown.append(breakdownCell);

    rows.push(row, breakdown);
  });

  body.replaceChildren(...rows);

  if (focusedIndex !== null) {
    const next = body.querySelector(`.yearly-op-input[data-index="${focusedIndex}"]`);
    if (next) next.focus();
  }
}

export function updateFiveYearSummary(plan) {
  if (!plan || typeof plan !== "object") return;
  setText("result-five-year", formatManwon(plan.fiveYearTotal));
  setText("result-average", formatManwon(plan.average));
  setText("result-five-year-after-tax", formatManwon(plan.fiveYearAfterTax));
  if (typeof plan.psuNote === "string") setText("psu-note", plan.psuNote);

  const spark = document.getElementById("spark-line");
  if (spark && Array.isArray(plan.yearly) && plan.yearly.length > 1) {
    const values = plan.yearly.map((entry) => toFinite(entry && entry.total));
    const max = Math.max(...values);
    const min = Math.min(...values);
    const span = max - min || 1;
    const step = 280 / (values.length - 1);
    spark.setAttribute(
      "points",
      values
        .map((value, index) => {
          const x = Math.round(index * step);
          const y = Math.round(52 - ((value - min) / span) * 40);
          return `${x},${y}`;
        })
        .join(" ")
    );
  }
}
