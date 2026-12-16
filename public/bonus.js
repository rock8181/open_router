(function () {
  var STORAGE_KEY = "bonuschip:inputs";
  var VERSION = 2; /* v2부터 금액을 만원 단위로 저장 */
  var MAX_AGE_MS = 2592000000;
  var MANWON = 10000;

  var salaryEl = document.getElementById("salary");
  var bonusEl = document.getElementById("bonus");
  var loanToggleEl = document.getElementById("loan");
  var formReset = document.getElementById("formReset");
  var calcForm = document.getElementById("calcForm");
  var resultSection = document.getElementById("result");
  var diagram = document.querySelector(".diagram");

  var summaryYearly = document.getElementById("summaryYearly");
  var summaryTotal = document.getElementById("summaryTotal");
  var summaryLoanRow = document.getElementById("summaryLoanRow");
  var summaryLoan = document.getElementById("summaryLoan");

  var totalValueEl = document.getElementById("totalValue");
  var totalNoteEl = document.getElementById("totalNote");
  var loanValueEl = document.getElementById("loanValue");
  var loanNoteEl = document.getElementById("loanNote");
  var scheduleBody = document.getElementById("scheduleBody");

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function company() {
    var checked = document.querySelector('input[name="company"]:checked');
    return checked ? checked.value : "samsung-ds";
  }
  function setCompany(value) {
    document.querySelectorAll('input[name="company"]').forEach(function (radio) {
      radio.checked = radio.value === value;
    });
  }

  /* 입력값은 만원 단위 숫자 */
  function parseManwon(value) {
    var num = parseFloat(String(value == null ? "" : value).replace(/[^0-9.]/g, ""));
    return Number.isFinite(num) ? num : 0;
  }
  function formatManwonInput(manwon) {
    return manwon > 0 ? Math.round(manwon).toLocaleString("ko-KR") : "";
  }
  function formatMoney(won) {
    return Math.round(won).toLocaleString("ko-KR") + "원";
  }
  /* 1억 이상은 억 단위로 짧게 */
  function formatMoneyShort(won) {
    if (won >= 100000000) {
      var eok = won / 100000000;
      return (Math.round(eok * 100) / 100).toLocaleString("ko-KR") + "억원";
    }
    return formatMoney(won);
  }

  function loadSaved() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || typeof data.savedAt !== "number" || Date.now() - data.savedAt > MAX_AGE_MS) return null;
      if (data.version === VERSION) return data;
      if (data.version === 1) {
        /* v1은 원 단위 저장 → 만원으로 변환 */
        return {
          company: data.company,
          salary: data.salary ? data.salary / MANWON : 0,
          bonus: data.bonus ? data.bonus / MANWON : 0,
          loan: data.loan,
        };
      }
    } catch (e) {}
    return null;
  }
  function saveData(data) {
    try {
      data.version = VERSION;
      data.savedAt = Date.now();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function compute(salaryWon, bonusWon, years, includeLoan) {
    var yearly = salaryWon + bonusWon;
    var rows = [];
    var cumulative = 0;
    for (var i = 1; i <= years; i++) {
      cumulative += yearly;
      rows.push({ year: i, salary: salaryWon, bonus: bonusWon, total: yearly, cumulative: cumulative });
    }
    return { total5: cumulative, rows: rows, loan: includeLoan ? Math.round(cumulative * 0.5) : null, yearly: yearly };
  }

  function currentInputs() {
    return {
      company: company(),
      salaryManwon: parseManwon(salaryEl.value),
      bonusManwon: parseManwon(bonusEl.value),
      loan: loanToggleEl.checked,
    };
  }

  /* 다이어그램 블록 비율을 입력값에 맞춘다 (전면 너비 180) */
  function updateDiagram(salaryManwon, bonusManwon) {
    var total = salaryManwon + bonusManwon;
    var share = total > 0 ? salaryManwon / total : 0.7;
    var salaryWidth = Math.round(180 * share);
    document.querySelectorAll(".slab-salary").forEach(function (rect) {
      rect.setAttribute("width", salaryWidth);
    });
    document.querySelectorAll(".slab-bonus").forEach(function (rect) {
      rect.setAttribute("x", 190 + salaryWidth);
      rect.setAttribute("width", 180 - salaryWidth);
    });
  }

  /* 입력 즉시 요약 갱신 */
  function updateSummary() {
    var input = currentInputs();
    updateDiagram(input.salaryManwon, input.bonusManwon);
    if (input.salaryManwon <= 0) {
      summaryYearly.textContent = "연봉을 입력하세요";
      summaryTotal.textContent = "—";
      summaryLoanRow.hidden = true;
      return null;
    }
    var result = compute(input.salaryManwon * MANWON, input.bonusManwon * MANWON, 5, input.loan);
    summaryYearly.textContent = formatMoneyShort(result.yearly);
    summaryTotal.textContent = formatMoneyShort(result.total5);
    summaryLoanRow.hidden = !input.loan;
    if (input.loan) summaryLoan.textContent = formatMoneyShort(result.loan);
    return result;
  }

  function token(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function renderChart(result) {
    var canvas = document.getElementById("bonusChart");
    if (!canvas || typeof Chart === "undefined") return;
    if (window.bonusChartInstance) window.bonusChartInstance.destroy();
    window.bonusChartInstance = new Chart(canvas.getContext("2d"), {
      type: "bar",
      data: {
        labels: result.rows.map(function (r) { return r.year + "년"; }),
        datasets: [
          {
            label: "연도 합계",
            data: result.rows.map(function (r) { return r.total; }),
            backgroundColor: token("--accent"),
            borderRadius: 6,
            barPercentage: 0.6,
          },
          {
            label: "누적 합계",
            data: result.rows.map(function (r) { return r.cumulative; }),
            type: "line",
            borderColor: token("--success"),
            backgroundColor: token("--success"),
            borderWidth: 2,
            pointRadius: 4,
            fill: false,
            tension: 0.3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { position: "bottom", labels: { color: token("--muted") } },
          tooltip: {
            callbacks: {
              label: function (context) {
                return context.dataset.label + ": " + formatMoney(context.parsed.y);
              },
            },
          },
        },
        scales: {
          x: { ticks: { color: token("--muted") }, grid: { color: token("--border") } },
          y: {
            beginAtZero: true,
            ticks: {
              color: token("--muted"),
              callback: function (value) { return formatMoneyShort(value); },
            },
            grid: { color: token("--border") },
          },
        },
        animation: { duration: reduced ? 0 : 600 },
      },
    });
  }

  function renderResult(result, companyValue) {
    var companyName = companyValue === "samsung-ds" ? "삼성전자 DS" : "SK하이닉스";
    totalValueEl.textContent = formatMoney(result.total5);
    totalNoteEl.textContent =
      companyName + " 기준 연간 " + formatMoney(result.yearly) + "씩 5년 누적 예상치입니다.";
    if (result.loan != null) {
      loanValueEl.textContent = formatMoney(result.loan);
      loanNoteEl.textContent = "5년 총보상의 약 50% 수준으로 추정한 성과급 반영 대출 한도입니다.";
    } else {
      loanValueEl.textContent = "-원";
      loanNoteEl.textContent = "대출 계산 항목을 켜면 표시됩니다.";
    }
    scheduleBody.innerHTML = "";
    result.rows.forEach(function (row) {
      var tr = document.createElement("tr");
      tr.innerHTML =
        "<td>" + row.year + "년</td>" +
        "<td>" + formatMoney(row.salary) + "</td>" +
        "<td>" + formatMoney(row.bonus) + "</td>" +
        "<td>" + formatMoney(row.total) + "</td>" +
        "<td>" + formatMoney(row.cumulative) + "</td>";
      scheduleBody.appendChild(tr);
    });
    renderChart(result);
    resultSection.hidden = false;
  }

  function runCalculation(event) {
    if (event) event.preventDefault();
    var input = currentInputs();
    if (input.salaryManwon <= 0) {
      salaryEl.setAttribute("aria-invalid", "true");
      salaryEl.focus();
      return;
    }
    salaryEl.removeAttribute("aria-invalid");
    saveData({ company: input.company, salary: input.salaryManwon, bonus: input.bonusManwon, loan: input.loan });
    var result = compute(input.salaryManwon * MANWON, input.bonusManwon * MANWON, 5, input.loan);
    renderResult(result, input.company);
    if (diagram) {
      diagram.classList.remove("is-calculated");
      void diagram.offsetWidth;
      diagram.classList.add("is-calculated");
    }
    resultSection.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }

  function resetAll() {
    setCompany("samsung-ds");
    salaryEl.value = "";
    bonusEl.value = "";
    loanToggleEl.checked = false;
    salaryEl.removeAttribute("aria-invalid");
    resultSection.hidden = true;
    if (diagram) diagram.classList.remove("is-calculated");
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    updateSummary();
    salaryEl.focus();
  }

  [salaryEl, bonusEl].forEach(function (el) {
    el.addEventListener("input", function () {
      el.removeAttribute("aria-invalid");
      updateSummary();
    });
    el.addEventListener("blur", function () {
      el.value = formatManwonInput(parseManwon(el.value));
    });
  });
  document.querySelectorAll('input[name="company"]').forEach(function (radio) {
    radio.addEventListener("change", updateSummary);
  });
  loanToggleEl.addEventListener("change", updateSummary);

  /* 빠른 선택 칩 */
  document.querySelectorAll(".chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      var target = document.getElementById(chip.getAttribute("data-target"));
      if (!target) return;
      target.value = formatManwonInput(parseFloat(chip.getAttribute("data-value")));
      target.removeAttribute("aria-invalid");
      updateSummary();
    });
  });

  calcForm.addEventListener("submit", runCalculation);
  formReset.addEventListener("click", resetAll);

  var saved = loadSaved();
  if (saved) {
    setCompany(saved.company || "samsung-ds");
    salaryEl.value = formatManwonInput(saved.salary || 0);
    bonusEl.value = formatManwonInput(saved.bonus || 0);
    loanToggleEl.checked = !!saved.loan;
  }
  updateSummary();
})();
