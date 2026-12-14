import { COMPANIES, DEFAULT_OPS, DIVISION_MODIFIER, computePlan } from "./calc.js";
import { clearInputs, loadInputs, loadTheme, saveInputs, saveTheme } from "./storage.js";
import { setCompanyAccent, updateFiveYearSummary, updateHero, updateYearlyTable } from "./ui.js";
import { createHopePanel } from "./hope.js";
import { createLiquidityPanel } from "./liquidity.js";
import { createMonthlyPanel } from "./monthly.js";

const SALARY_MIN = 0;
const SALARY_MAX = 100000;
const OP_MIN = 0;
const OP_MAX = 1000;
const SAVE_DELAY = 300;
const SHARE_TRIGGER_IDS = ["share-btn", "share-annual-btn", "share-five-btn"];
const DEFAULTS = {
  company: "samsung-ds",
  division: "memory",
  salary: 8000,
  includeLoan: false
};

const state = {
  company: DEFAULTS.company,
  division: DEFAULTS.division,
  salary: DEFAULTS.salary,
  includeLoan: DEFAULTS.includeLoan,
  opsByCompany: {
    "samsung-ds": [...DEFAULT_OPS["samsung-ds"]],
    "sk-hynix": [...DEFAULT_OPS["sk-hynix"]]
  }
};

let saveTimer = null;
let theme = "light";

const hopePanel = createHopePanel();
const liquidityPanel = createLiquidityPanel();
const monthlyPanel = createMonthlyPanel();

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function readNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function currentOps() {
  return state.opsByCompany[state.company] || [];
}

function sanitizeOps(value) {
  if (!Array.isArray(value) || value.length !== 5) return null;
  const result = [];
  for (const entry of value) {
    const number = Number(entry);
    if (!Number.isFinite(number)) return null;
    result.push(clamp(number, OP_MIN, OP_MAX));
  }
  return result;
}

function parseOpsParam(value) {
  if (typeof value !== "string" || value.trim() === "") return null;
  return sanitizeOps(value.split(","));
}

function setInputValue(input, value) {
  if (!input) return;
  const text = String(value);
  if (input.value !== text) input.value = text;
}

function initState() {
  const params = new URLSearchParams(window.location.search);
  const stored = loadInputs() || {};

  const companyParam = params.get("company");
  const companyStored = typeof stored.company === "string" ? stored.company : null;
  state.company = COMPANIES[companyParam]
    ? companyParam
    : COMPANIES[companyStored]
      ? companyStored
      : DEFAULTS.company;

  const divisionParam = params.get("division");
  const divisionStored = typeof stored.division === "string" ? stored.division : null;
  state.division =
    DIVISION_MODIFIER[divisionParam] !== undefined
      ? divisionParam
      : DIVISION_MODIFIER[divisionStored] !== undefined
        ? divisionStored
        : DEFAULTS.division;

  state.salary = clamp(
    readNumber(params.get("salary")) ?? readNumber(stored.salary) ?? DEFAULTS.salary,
    SALARY_MIN,
    SALARY_MAX
  );

  const loanParam = params.get("loan");
  const storedLoan = stored.includeLoan ?? stored.loan;
  if (loanParam === "1" || loanParam === "true") {
    state.includeLoan = true;
  } else if (loanParam === "0" || loanParam === "false") {
    state.includeLoan = false;
  } else if (typeof storedLoan === "boolean") {
    state.includeLoan = storedLoan;
  } else if (storedLoan === "1" || storedLoan === "true") {
    state.includeLoan = true;
  }

  const storedOps = stored.opsByCompany && typeof stored.opsByCompany === "object" ? stored.opsByCompany : {};
  Object.keys(DEFAULT_OPS).forEach((company) => {
    state.opsByCompany[company] = sanitizeOps(storedOps[company]) || [...DEFAULT_OPS[company]];
  });

  const urlOps = parseOpsParam(params.get("ops"));
  if (urlOps) state.opsByCompany[state.company] = urlOps;
}

function applyTheme(next) {
  theme = next === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", theme);
  const toggle = document.getElementById("theme-toggle");
  if (toggle) toggle.setAttribute("aria-pressed", String(theme === "light"));
}

function syncTabs() {
  document.querySelectorAll(".company-tab").forEach((tab) => {
    const active = tab.dataset.company === state.company;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  });

  const activeTab = document.querySelector(".company-tab.is-active");
  const panel = document.getElementById("calc-panel");
  if (panel && activeTab && activeTab.id) panel.setAttribute("aria-labelledby", activeTab.id);

  const picker = document.getElementById("division-picker");
  if (picker) picker.style.display = state.company === "sk-hynix" ? "none" : "";
}

function syncDivision() {
  document.querySelectorAll(".division-btn").forEach((button) => {
    const active = button.dataset.division === state.division;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function syncChips() {
  document.querySelectorAll("[data-preset]").forEach((chip) => {
    chip.classList.toggle("is-active", readNumber(chip.dataset.preset) === state.salary);
  });
}

function syncControls() {
  setInputValue(document.getElementById("salary-input"), state.salary);
  setInputValue(document.getElementById("op-input"), currentOps()[0] ?? 0);
  const loanToggle = document.getElementById("loan-toggle");
  if (loanToggle) loanToggle.checked = state.includeLoan;
  syncTabs();
  syncDivision();
  syncChips();
}

function recompute() {
  const plan = computePlan({
    company: state.company,
    division: state.division,
    salary: state.salary,
    ops: currentOps(),
    includeLoan: state.includeLoan
  });

  const company = COMPANIES[state.company] || COMPANIES["samsung-ds"];
  setCompanyAccent(company.accent);
  updateHero({ ...plan.hero, salary: state.salary });
  updateYearlyTable(plan.yearly, currentOps());
  updateFiveYearSummary(plan);

  if (hopePanel && typeof hopePanel.render === "function") hopePanel.render(plan);
  if (liquidityPanel && typeof liquidityPanel.render === "function") liquidityPanel.render(plan);
  if (monthlyPanel && typeof monthlyPanel.render === "function") monthlyPanel.render(plan);

  window.__bonuschipPlan = plan;
  return plan;
}

function persist() {
  saveInputs({
    company: state.company,
    division: state.division,
    salary: state.salary,
    opsByCompany: state.opsByCompany,
    includeLoan: state.includeLoan
  });
}

function syncUrl() {
  try {
    window.history.replaceState(null, "", buildShareUrl());
  } catch {}
}

function scheduleSave() {
  syncUrl();
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    persist();
  }, SAVE_DELAY);
}

function flushSave() {
  if (saveTimer === null) return;
  window.clearTimeout(saveTimer);
  saveTimer = null;
  persist();
}

function buildShareUrl() {
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set("company", state.company);
  url.searchParams.set("division", state.division);
  url.searchParams.set("salary", String(state.salary));
  url.searchParams.set("ops", currentOps().join(","));
  url.searchParams.set("loan", state.includeLoan ? "1" : "0");
  return url.toString().replace(/%2C/g, ",");
}

function setShareExpanded(value) {
  SHARE_TRIGGER_IDS.forEach((id) => {
    const button = document.getElementById(id);
    if (button) button.setAttribute("aria-expanded", String(value));
  });
}

function openShareDialog() {
  const dialog = document.getElementById("share-dialog");
  if (!dialog) return;
  const urlInput = document.getElementById("share-url");
  if (urlInput) urlInput.value = buildShareUrl();
  if (!dialog.open) {
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }
  setShareExpanded(true);
}

function closeShareDialog() {
  const dialog = document.getElementById("share-dialog");
  if (dialog) {
    if (typeof dialog.close === "function" && dialog.open) dialog.close();
    else dialog.removeAttribute("open");
  }
  setShareExpanded(false);
}

async function copyShareUrl() {
  const urlInput = document.getElementById("share-url");
  if (!urlInput || !urlInput.value) return;
  const value = urlInput.value;
  try {
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
      throw new Error("clipboard unavailable");
    }
    await navigator.clipboard.writeText(value);
    return;
  } catch {
    urlInput.focus();
    urlInput.select();
    try {
      document.execCommand("copy");
    } catch {
      return;
    }
  }
}

function bindEvents() {
  const salaryInput = document.getElementById("salary-input");
  if (salaryInput) {
    salaryInput.addEventListener("input", () => {
      state.salary = clamp(readNumber(salaryInput.value) ?? 0, SALARY_MIN, SALARY_MAX);
      syncChips();
      recompute();
      scheduleSave();
    });
  }

  const opInput = document.getElementById("op-input");
  if (opInput) {
    opInput.addEventListener("input", () => {
      const ops = currentOps();
      ops[0] = clamp(readNumber(opInput.value) ?? 0, OP_MIN, OP_MAX);
      recompute();
      scheduleSave();
    });
  }

  const yearlyBody = document.getElementById("yearly-table-body");
  if (yearlyBody) {
    yearlyBody.addEventListener("input", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement) || !target.classList.contains("yearly-op-input")) return;
      const index = Number(target.dataset.index);
      if (!Number.isInteger(index) || index < 0 || index >= 5) return;
      const ops = currentOps();
      ops[index] = clamp(readNumber(target.value) ?? 0, OP_MIN, OP_MAX);
      if (index === 0) {
        const opInputEl = document.getElementById("op-input");
        if (opInputEl && document.activeElement !== opInputEl) setInputValue(opInputEl, ops[0]);
      }
      recompute();
      scheduleSave();
    });

    yearlyBody.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const toggle = target.closest(".year-breakdown-toggle");
      if (!toggle || !yearlyBody.contains(toggle)) return;
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      const nextExpanded = !expanded;
      toggle.setAttribute("aria-expanded", String(nextExpanded));
      const id = toggle.getAttribute("aria-controls");
      const row = id ? document.getElementById(id) : null;
      if (row) row.hidden = !nextExpanded;
      const year = id ? id.replace("year-breakdown-", "") : "";
      if (year) {
        toggle.setAttribute(
          "aria-label",
          `${year}년 성과 보상 구성 ${nextExpanded ? "위로 접기" : "아래로 펼치기"}`
        );
      }
    });
  }

  document.querySelectorAll(".company-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const company = tab.dataset.company;
      if (!COMPANIES[company] || company === state.company) return;
      state.company = company;
      syncTabs();
      setInputValue(document.getElementById("op-input"), currentOps()[0] ?? 0);
      recompute();
      scheduleSave();
    });
  });

  document.querySelectorAll(".division-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const division = button.dataset.division;
      if (DIVISION_MODIFIER[division] === undefined) return;
      state.division = division;
      syncDivision();
      recompute();
      scheduleSave();
    });
  });

  document.querySelectorAll("[data-preset]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const preset = readNumber(chip.dataset.preset);
      if (preset === null) return;
      state.salary = clamp(preset, SALARY_MIN, SALARY_MAX);
      setInputValue(document.getElementById("salary-input"), state.salary);
      syncChips();
      recompute();
      scheduleSave();
    });
  });

  const loanToggle = document.getElementById("loan-toggle");
  if (loanToggle) {
    loanToggle.addEventListener("change", () => {
      state.includeLoan = Boolean(loanToggle.checked);
      recompute();
      scheduleSave();
    });
  }

  const themeToggle = document.getElementById("theme-toggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      applyTheme(theme === "dark" ? "light" : "dark");
      saveTheme(theme);
    });
  }

  const noticeClose = document.getElementById("notice-close-btn");
  if (noticeClose) {
    noticeClose.addEventListener("click", () => {
      const notice = document.getElementById("update-notice");
      if (notice) notice.hidden = true;
    });
  }

  SHARE_TRIGGER_IDS.forEach((id) => {
    const button = document.getElementById(id);
    if (button) button.addEventListener("click", openShareDialog);
  });

  const shareDialog = document.getElementById("share-dialog");
  if (shareDialog) {
    shareDialog.addEventListener("close", () => setShareExpanded(false));
  }

  const closeShareBtn = document.getElementById("close-share-btn");
  if (closeShareBtn) closeShareBtn.addEventListener("click", closeShareDialog);

  const copyShareBtn = document.getElementById("copy-share-btn");
  if (copyShareBtn) copyShareBtn.addEventListener("click", copyShareUrl);

  const resetBtn = document.getElementById("reset-btn");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      window.clearTimeout(saveTimer);
      saveTimer = null;
      clearInputs();
      state.company = DEFAULTS.company;
      state.division = DEFAULTS.division;
      state.salary = DEFAULTS.salary;
      state.includeLoan = DEFAULTS.includeLoan;
      state.opsByCompany = {
        "samsung-ds": [...DEFAULT_OPS["samsung-ds"]],
        "sk-hynix": [...DEFAULT_OPS["sk-hynix"]]
      };
      syncControls();
      recompute();
      syncUrl();
    });
  }

  window.addEventListener("pagehide", flushSave);
}

initState();
applyTheme(loadTheme() || "light");
syncControls();
bindEvents();
recompute();
