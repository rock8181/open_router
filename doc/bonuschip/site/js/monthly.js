import { formatManwon } from "./ui.js";

const PENSION_CAP = 637;
const PENSION_RATE = 0.045;
const HEALTH_RATE = 0.03545;
const CARE_RATE = 0.1295;
const EMPLOYMENT_RATE = 0.009;
const INCOME_TAX_RATE = 0.15;
const PRIOR_BONUS_WEIGHT = 0.2;

function toFinite(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function createMonthlyPanel() {
  const state = { selectedYear: 2027 };
  let lastPlan = null;

  const yearButtons = [...document.querySelectorAll(".monthly-year-btn")];

  function setYear(year) {
    state.selectedYear = year;
    yearButtons.forEach((button) => {
      const active = Number(button.dataset.year) === year;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    render(lastPlan);
  }

  yearButtons.forEach((button) => {
    button.addEventListener("click", () => setYear(Number(button.dataset.year)));
  });

  function computeYears(plan) {
    const yearly = Array.isArray(plan.yearly) ? plan.yearly.slice(0, 5) : [];
    return yearly.map((entry, index) => {
      const year = 2027 + index;
      const prior = index > 0 ? yearly[index - 1] : null;
      const priorTotal = prior ? toFinite(prior.total) : 0;
      const monthlyGross = toFinite(entry.salary) / 12;
      const healthBase = (toFinite(entry.salary) + priorTotal * 0.06) / 12;
      const pension = Math.min(healthBase * PENSION_RATE, PENSION_CAP * PENSION_RATE);
      const health = healthBase * HEALTH_RATE;
      const care = health * CARE_RATE;
      const employment = monthlyGross * EMPLOYMENT_RATE;
      const incomeTax = ((toFinite(entry.salary) + priorTotal * PRIOR_BONUS_WEIGHT) * INCOME_TAX_RATE) / 12;
      const deduction = pension + health + care + employment + incomeTax;
      return {
        year,
        monthlyGross,
        pension,
        health,
        care,
        employment,
        incomeTax,
        deduction,
        net: monthlyGross - deduction
      };
    });
  }

  function render(plan) {
    if (!plan || typeof plan !== "object") return;
    lastPlan = plan;
    const years = computeYears(plan);
    if (years.length === 0) return;

    const selected = years.find((entry) => entry.year === state.selectedYear) ?? years[0];

    const tableBody = document.getElementById("monthly-table-body");
    if (tableBody) {
      const makeRow = (label, key) => {
        const tr = document.createElement("tr");
        const th = document.createElement("th");
        th.scope = "row";
        th.textContent = label;
        tr.append(th);
        for (const entry of years) {
          const td = document.createElement("td");
          td.className = `m-${key}`;
          td.dataset.year = String(entry.year);
          td.textContent = String(Math.round(key === "gross" ? entry.monthlyGross : key === "deduction" ? entry.deduction : entry.net));
          tr.append(td);
        }
        return tr;
      };
      tableBody.replaceChildren(makeRow("세전", "gross"), makeRow("공제", "deduction"), makeRow("실수령", "net"));
    }

    const setText = (id, text) => {
      const node = document.getElementById(id);
      if (node) node.textContent = text;
    };

    setText("monthly-year-label", `${selected.year}년 4월 이후 평달`);
    setText("monthly-net", formatManwon(selected.net));
    setText("monthly-deduction", `-${formatManwon(selected.deduction)}`);

    const lowestNet = years.reduce((worst, entry) => (entry.net < worst.net ? entry : worst), years[0]);
    setText("monthly-headline", `성과급 보험료로 ${String(lowestNet.year).slice(2)}년엔 ${formatManwon(lowestNet.net)}까지 줄어요`);

    const details = document.getElementById("monthly-details");
    if (details) {
      const rows = [
        ["세전 월급", selected.monthlyGross],
        ["소득·지방세", -selected.incomeTax],
        ["국민연금", -selected.pension],
        ["건강보험", -selected.health],
        ["장기요양", -selected.care],
        ["고용보험", -selected.employment],
        ["공제 합계", -selected.deduction],
        ["월 실수령", selected.net]
      ];
      details.replaceChildren(
        ...rows.map(([label, value]) => {
          const row = document.createElement("div");
          row.className = "breakdown-row";
          const dt = document.createElement("dt");
          dt.textContent = label;
          const dd = document.createElement("dd");
          dd.textContent = value < 0 ? `-${formatManwon(Math.abs(value))}` : formatManwon(value);
          row.append(dt, dd);
          return row;
        })
      );
    }
  }

  return { render };
}
