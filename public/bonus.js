(function () {
  var STORAGE_KEY = "bonuschip:inputs";
  var VERSION = 1;
  var MAX_AGE_MS = 2592000000;

  var companyEl = document.getElementById("company");
  var salaryEl = document.getElementById("salary");
  var bonusEl = document.getElementById("bonus");
  var loanToggleEl = document.getElementById("loan");
  var calcBtn = document.getElementById("calcBtn");
  var resetBtn = document.getElementById("resetBtn");
  var formReset = document.getElementById("formReset");
  var calcForm = document.getElementById("calcForm");
  var resultSection = document.getElementById("result");

  var totalValueEl = document.getElementById("totalValue");
  var totalNoteEl = document.getElementById("totalNote");
  var loanValueEl = document.getElementById("loanValue");
  var loanNoteEl = document.getElementById("loanNote");
  var scheduleBody = document.getElementById("scheduleBody");

  var toneToggle = document.getElementById("toneToggle");
  var htmlEl = document.documentElement;

  var companyAccentMap = {
    "samsung-ds": "var(--color-company-samsung)",
    "sk-hynix": "var(--color-company-sk)",
  };

  function parseMoney(value) {
    if (value === null || value === undefined) return 0;
    var num = parseFloat(String(value).replace(/[^0-9.-]/g, ""));
    return Number.isFinite(num) ? num : 0;
  }

  function formatMoney(value) {
    return Math.round(value).toLocaleString("ko-KR") + "원";
  }

  function loadSaved() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (
        data &&
        data.version === VERSION &&
        typeof data.savedAt === "number" &&
        Date.now() - data.savedAt <= MAX_AGE_MS
      ) {
        return data;
      }
    } catch {}
    return null;
  }

  function saveData(data) {
    try {
      data.version = VERSION;
      data.savedAt = Date.now();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {}
  }

  function restore(inputs) {
    if (!inputs) return;
    companyEl.value = inputs.company || "samsung-ds";
    salaryEl.value = inputs.salary != null ? String(inputs.salary) : "";
    bonusEl.value = inputs.bonus != null ? String(inputs.bonus) : "";
    loanToggleEl.checked = !!inputs.loan;
    applyCompanyAccent(companyEl.value);
  }

  function applyCompanyAccent(company) {
    var root = document.documentElement;
    var accent = companyAccentMap[company] || "var(--color-accent)";
    root.style.setProperty("--company-accent", accent);
  }

  function clearErrors() {
    [salaryEl, bonusEl].forEach(function (el) {
      el.setAttribute("aria-invalid", "false");
    });
  }

  function showError(el, message) {
    el.setAttribute("aria-invalid", "true");
    el.focus();
    throw new Error(message);
  }

  function compute(company, salary, bonus, years, includeLoan) {
    var yearly = salary + bonus;
    var rows = [];
    var cumulative = 0;
    for (var i = 1; i <= years; i++) {
      cumulative += yearly;
      rows.push({
        year: i,
        salary: salary,
        bonus: bonus,
        total: yearly,
        cumulative: cumulative,
      });
    }
    var total5 = cumulative;
    var loan = includeLoan ? Math.round(total5 * 0.5) : null;
    return { total5: total5, rows: rows, loan: loan, yearly: yearly };
  }

  function renderChart(years, yearlyTotals, cumulativeTotals, company) {
    var canvas = document.getElementById("bonusChart");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (window.bonusChartInstance) {
      window.bonusChartInstance.destroy();
    }
    var accent = getComputedStyle(document.documentElement)
      .getPropertyValue("--company-accent")
      .trim();
    window.bonusChartInstance = new Chart(ctx, {
      type: "bar",
      data: {
        labels: years.map(function (y) { return y + "년"; }),
        datasets: [
          {
            label: "연도 합계",
            data: yearlyTotals,
            backgroundColor: accent,
            borderRadius: 6,
            barPercentage: 0.6,
          },
          {
            label: "누적 합계",
            data: cumulativeTotals,
            type: "line",
            borderColor: "rgb(var(--color-foreground))",
            backgroundColor: "rgb(var(--color-foreground))",
            borderWidth: 2,
            pointRadius: 4,
            pointBackgroundColor: accent,
            fill: false,
            tension: 0.3,
            yAxisID: "y",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              color: "rgb(var(--color-muted-foreground))",
              font: { family: "var(--font-sans)" },
            },
          },
          tooltip: {
            mode: "index",
            intersect: false,
            callbacks: {
              label: function (context) {
                return context.dataset.label + ": " + context.parsed.y.toLocaleString("ko-KR") + "원";
              },
            },
          },
        },
        scales: {
          x: {
            ticks: { color: "rgb(var(--color-muted-foreground))", font: { family: "var(--font-sans)" } },
            grid: { color: "rgb(var(--color-border))" },
          },
          y: {
            beginAtZero: true,
            ticks: {
              color: "rgb(var(--color-muted-foreground))",
              font: { family: "var(--font-sans)" },
              callback: function (value) {
                return value.toLocaleString("ko-KR") + "원";
              },
            },
            grid: { color: "rgb(var(--color-border))" },
          },
        },
        animation: { duration: 600 },
      },
    });
  }

  function renderResult(result, company) {
    var companyName = company === "samsung-ds" ? "삼성전자 DS" : "SK하이닉스";
    totalValueEl.textContent = formatMoney(result.total5);
    totalNoteEl.textContent =
      companyName + " 기준 연간 " + formatMoney(result.yearly) + "씩 5년 누적 예상치입니다.";

    var loanIncluded = loanToggleEl.checked;
    if (loanIncluded && result.loan != null) {
      loanValueEl.textContent = formatMoney(result.loan);
      loanNoteEl.textContent = "5년 총보상의 약 50% 수준으로 추정한 성과급 반영 대출 한도입니다.";
    } else {
      loanValueEl.textContent = "-원";
      loanNoteEl.textContent = "대출 계산 항목을 켜면 표시됩니다.";
    }

    scheduleBody.innerHTML = "";
    result.rows.forEach(function (row) {
      var tr = document.createElement("tr");
      var isLast = row.year === result.rows.length;
      tr.innerHTML =
        '<td>' + row.year + "년</td>" +
        '<td>' + formatMoney(row.salary) + "</td>" +
        '<td>' + formatMoney(row.bonus) + "</td>" +
        '<td>' + formatMoney(row.total) + "</td>" +
        '<td class="' + (isLast ? "" : "") + '">' + formatMoney(row.cumulative) + "</td>";
      if (isLast) {
        tr.classList.add("final");
      }
      scheduleBody.appendChild(tr);
    });

    var yearlyTotals = result.rows.map(function (r) { return r.total; });
    var cumulativeTotals = result.rows.map(function (r) { return r.cumulative; });
    var years = result.rows.map(function (r) { return r.year; });
    renderChart(years, yearlyTotals, cumulativeTotals, company);

    resultSection.hidden = false;
    resultSection.setAttribute("data-open", "true");
    resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function runCalculation(submitEvent) {
    if (submitEvent) submitEvent.preventDefault();
    clearErrors();

    var company = companyEl.value;
    var salary = parseMoney(salaryEl.value);
    var bonus = parseMoney(bonusEl.value);
    var includeLoan = loanToggleEl.checked;

    if (salary <= 0) {
      return showError(salaryEl, "기본 연봉을 0보다 큰 값으로 입력해 주세요.");
    }

    saveData({ company: company, salary: salary, bonus: bonus, loan: includeLoan });
    applyCompanyAccent(company);

    var result = compute(company, salary, bonus, 5, includeLoan);
    renderResult(result, company);
    window.dispatchEvent(new CustomEvent("bonus:calculated", {
      detail: {
        totalText: formatMoney(result.total5),
        yearlyText: formatMoney(result.yearly),
        loanText: result.loan != null ? formatMoney(result.loan) : null,
      },
    }));
  }

  function resetAll() {
    companyEl.value = "samsung-ds";
    salaryEl.value = "";
    bonusEl.value = "";
    loanToggleEl.checked = false;
    clearErrors();
    applyCompanyAccent("samsung-ds");
    resultSection.hidden = true;
    window.dispatchEvent(new CustomEvent("bonus:reset"));
    resultSection.removeAttribute("data-open");
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  }

  toneToggle.addEventListener("click", function () {
    var next = htmlEl.getAttribute("data-tone") === "dark" ? "light" : "dark";
    htmlEl.setAttribute("data-tone", next);
    toneToggle.setAttribute("aria-pressed", next === "light");
  });

  calcBtn.addEventListener("click", function (e) {
    e.preventDefault();
    runCalculation();
  });

  resetBtn.addEventListener("click", function (e) {
    e.preventDefault();
    resetAll();
  });

  formReset.addEventListener("click", function (e) {
    e.preventDefault();
    resetAll();
  });

  calcForm.addEventListener("submit", runCalculation);

  var saved = loadSaved();
  if (saved) {
    restore(saved);
  } else {
    applyCompanyAccent(companyEl.value);
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch(function () {});
  }
})();
