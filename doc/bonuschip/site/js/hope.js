import { formatEok } from "./ui.js";

const CURRENT_PRICE = 18.7;
const PSU_BASE_PRICE = 8.5385;
const PSU_BASE_AMOUNT = 3200;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function toFinite(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function psuMultiplier(judgePrice) {
  const ratio = judgePrice / PSU_BASE_PRICE;
  if (ratio < 1.2) return 0;
  if (ratio >= 2) return 2;
  return Math.round(((ratio - 1.2) / 0.8) * 4) / 2;
}

export function createHopePanel() {
  const state = {
    targetPrice: 67,
    mode: "receive",
    prices: [CURRENT_PRICE, CURRENT_PRICE, CURRENT_PRICE, CURRENT_PRICE, CURRENT_PRICE],
    psuOn: true,
    judgePrice: CURRENT_PRICE
  };
  let lastPlan = null;

  const targetInput = document.getElementById("target-price-input");
  const slider = document.getElementById("target-price-slider");
  const receiveBtn = document.getElementById("stock-mode-receive");
  const ownedBtn = document.getElementById("stock-mode-owned");
  const psuCheck = document.getElementById("psu-check");
  const psuInput = document.getElementById("psu-price-input");
  const tableBody = document.getElementById("stock-table-body");

  function setText(id, text) {
    const node = document.getElementById(id);
    if (node) node.textContent = text;
  }

  if (targetInput) {
    targetInput.addEventListener("input", () => {
      state.targetPrice = clamp(toFinite(targetInput.value), 0, 200);
      if (slider) slider.value = String(clamp(state.targetPrice, 0, 75));
      render(lastPlan);
    });
  }

  if (slider) {
    slider.addEventListener("input", () => {
      state.targetPrice = clamp(toFinite(slider.value), 0, 75);
      if (targetInput) targetInput.value = String(state.targetPrice);
      render(lastPlan);
    });
  }

  function setMode(mode) {
    state.mode = mode;
    if (receiveBtn) {
      receiveBtn.classList.toggle("is-active", mode === "receive");
      receiveBtn.setAttribute("aria-pressed", String(mode === "receive"));
    }
    if (ownedBtn) {
      ownedBtn.classList.toggle("is-active", mode === "owned");
      ownedBtn.setAttribute("aria-pressed", String(mode === "owned"));
    }
    render(lastPlan);
  }

  if (receiveBtn) receiveBtn.addEventListener("click", () => setMode("receive"));
  if (ownedBtn) ownedBtn.addEventListener("click", () => setMode("owned"));

  if (psuCheck) {
    psuCheck.addEventListener("change", () => {
      state.psuOn = psuCheck.checked;
      render(lastPlan);
    });
  }

  if (psuInput) {
    psuInput.addEventListener("input", () => {
      state.judgePrice = clamp(toFinite(psuInput.value, CURRENT_PRICE), 0, 500);
      render(lastPlan);
    });
  }

  if (tableBody) {
    tableBody.addEventListener("input", (event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || !input.classList.contains("stock-price-input")) return;
      const index = Number(input.dataset.index);
      if (!Number.isInteger(index) || index < 0 || index > 4) return;
      state.prices[index] = clamp(toFinite(input.value), 0, 1000);
      render(lastPlan);
    });
  }

  function render(plan) {
    if (!plan || typeof plan !== "object") return;
    lastPlan = plan;

    const focused = document.activeElement;
    const focusedIndex =
      focused && focused.classList && focused.classList.contains("stock-price-input")
        ? focused.getAttribute("data-index")
        : null;

    const yearly = Array.isArray(plan.yearly) ? plan.yearly.slice(0, 5) : [];
    const entries = yearly.map((entry, index) => {
      const stockAmount = toFinite(entry.afterTax) * 0.4;
      const price = state.prices[index] > 0 ? state.prices[index] : CURRENT_PRICE;
      const shares = Math.round(stockAmount / price);
      return { year: entry.year, stockAmount, price, shares };
    });

    const mult = state.psuOn ? psuMultiplier(state.judgePrice) : 0;
    const psuShares = Math.round((PSU_BASE_AMOUNT / Math.max(state.judgePrice, 1)) * mult);

    const visible = state.mode === "owned" ? entries.slice(0, 1) : entries;
    const totalShares = visible.reduce((sum, entry) => sum + entry.shares, 0) + psuShares;
    const targetEval = totalShares * state.targetPrice;
    const baseEval = totalShares * CURRENT_PRICE;
    const gain = targetEval - baseEval;

    if (tableBody) {
      const rows = visible.map((entry) => {
        const tr = document.createElement("tr");

        const yearCell = document.createElement("td");
        yearCell.textContent = String(entry.year);

        const amountCell = document.createElement("td");
        amountCell.className = "stock-amount";
        amountCell.textContent = formatEok(entry.stockAmount);

        const priceCell = document.createElement("td");
        const input = document.createElement("input");
        input.className = "stock-price-input";
        input.dataset.index = String(entries.indexOf(entry));
        input.type = "text";
        input.inputMode = "decimal";
        input.value = String(entry.price);
        input.setAttribute("aria-label", `${entry.year}년 지급일 주가(만원)`);
        priceCell.append(input);

        const evalCell = document.createElement("td");
        evalCell.className = "stock-eval";
        evalCell.textContent = `${formatEok(entry.shares * state.targetPrice)} `;
        const sharesSpan = document.createElement("span");
        sharesSpan.className = "stock-shares";
        sharesSpan.textContent = `${entry.shares.toLocaleString("ko-KR")}주`;
        evalCell.append(sharesSpan);

        tr.append(yearCell, amountCell, priceCell, evalCell);
        return tr;
      });

      if (psuShares > 0) {
        const psuRow = document.createElement("tr");
        psuRow.className = "stock-psu-row";
        const label = document.createElement("td");
        label.textContent = "PSU";
        const multCell = document.createElement("td");
        multCell.textContent = `${mult}배`;
        const emptyCell = document.createElement("td");
        emptyCell.textContent = `${state.judgePrice}만`;
        const evalCell = document.createElement("td");
        evalCell.className = "stock-eval";
        evalCell.textContent = `${formatEok(psuShares * state.targetPrice)} `;
        const sharesSpan = document.createElement("span");
        sharesSpan.className = "stock-shares";
        sharesSpan.textContent = `${psuShares.toLocaleString("ko-KR")}주`;
        evalCell.append(sharesSpan);
        psuRow.append(label, multCell, emptyCell, evalCell);
        rows.push(psuRow);
      }

      tableBody.replaceChildren(...rows);

      if (focusedIndex !== null) {
        const next = tableBody.querySelector(`.stock-price-input[data-index="${focusedIndex}"]`);
        if (next) {
          next.focus();
          const length = next.value.length;
          if (typeof next.setSelectionRange === "function") next.setSelectionRange(length, length);
        }
      }
    }

    setText("stock-base-value", formatEok(baseEval));
    setText("stock-target-label", `${state.targetPrice}만 원`);
    setText("stock-target-value", formatEok(targetEval));
    setText("stock-gain", `${gain >= 0 ? "+" : "-"}${formatEok(Math.abs(gain))}`);
    setText("stock-count-note", `27~31년, 약 ${totalShares.toLocaleString("ko-KR")}주`);
    setText("psu-multiplier", `${mult}배`);
    setText("psu-value", formatEok(psuShares * state.targetPrice));
  }

  return { render };
}
