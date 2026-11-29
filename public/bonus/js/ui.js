(function () {
  var companyEls = document.querySelectorAll('[data-company]');
  var operatingProfitEl = document.getElementById("operatingProfit");
  var bonusEl = document.getElementById("bonus");
  var loanToggleEl = document.getElementById("loanToggle");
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

  var currentCompany = "samsung-ds";

  function parseMoney(value) {
    if (value === null || value === undefined) return 0;
    var num = parseFloat(String(value).replace(/[^0-9.-]/g, ""));
    return Number.isFinite(num) ? num : 0;
  }

  function formatMoney(value) {
    return Math.round(value).toLocaleString("ko-KR") + "원";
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

  function applyCompanyAccent(company) {
    var root = document.documentElement;
    var accent = companyAccentMap[company] || "var(--color-accent)";
    root.style.setProperty("--company-accent", accent);
  }

  function selectCompany(company) {
    companyEls.forEach(function (el) {
      if (el.dataset.company === company) {
        el.classList.add("active");
        el.setAttribute("aria-pressed", "true");
      } else {
        el.classList.remove("active");
        el.setAttribute("aria-pressed", "false");
      }
    });
    currentCompany = company;
    applyCompanyAccent(company);
  }

  function renderResult(result) {
    var companyName = currentCompany === "samsung-ds" ? "삼성전자 DS" : "SK하이닉스";
    totalValueEl.textContent = formatMoney(result.total5);
    totalNoteEl.textContent =
      companyName + " 기준 연간 " + formatMoney(result.yearly) + "씩 5년 누적 예상치입니다. 세후 약 " + formatMoney(result.afterTax5) + "원. 영업이익 " + formatMoney(operatingProfit) + " 기반 산정.";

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
        '<td>' + formatMoney(row.cumulative) + "</td>";
      if (isLast) {
        tr.classList.add("final");
      }
      scheduleBody.appendChild(tr);
    });

    var yearlyTotals = result.rows.map(function (r) { return r.total; });
    var cumulativeTotals = result.rows.map(function (r) { return r.cumulative; });
    var years = result.rows.map(function (r) { return r.year; });
    window.BonusChart.render(years, yearlyTotals, cumulativeTotals, currentCompany);

    resultSection.hidden = false;
    resultSection.setAttribute("data-open", "true");
    resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function runCalculation(submitEvent) {
    if (submitEvent) submitEvent.preventDefault();
    clearErrors();

    var salary = parseMoney(salaryEl.value);
    var bonus = parseMoney(bonusEl.value);
    var operatingProfit = parseMoney(operatingProfitEl.value);
    var includeLoan = loanToggleEl.checked;

    if (salary <= 0) {
      return showError(salaryEl, "기본 연봉을 0보다 큰 값으로 입력해 주세요.");
    }

    var data = {
      company: currentCompany,
      operatingProfit: operatingProfit,
      salary: salary,
      bonus: bonus,
      loan: includeLoan,
    };
    window.BonusStorage.save(data);

    var result = window.BonusCalc.compute(operatingProfit, salary, bonus, includeLoan);
    renderResult(result);
  }

  function resetAll() {
    salaryEl.value = "";
    bonusEl.value = "";
    operatingProfitEl.value = "";
    loanToggleEl.checked = false;
    clearErrors();
    resultSection.hidden = true;
    resultSection.removeAttribute("data-open");
    window.BonusStorage.clear();
  }

  companyEls.forEach(function (el) {
    el.addEventListener("click", function () {
      selectCompany(el.dataset.company);
    });
  });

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

  var saved = window.BonusStorage.load();
  if (saved) {
    selectCompany(saved.company || "samsung-ds");
    salaryEl.value = saved.salary != null ? String(saved.salary) : "";
    operatingProfitEl.value = saved.operatingProfit != null ? String(saved.operatingProfit) : "";
    bonusEl.value = saved.bonus != null ? String(saved.bonus) : "";
    loanToggleEl.checked = !!saved.loan;
  } else {
    selectCompany(currentCompany);
  }
})();
