(function () {
  var TAX_RATE = 0.46;
  var LOAN_RATIO = 0.5;
  var YEARS = 5;

  function compute(operatingProfit, salary, bonus, includeLoan) {
    // Operating profit basis bonus calculation
    // bonuschip.app: bonus = operatingProfit * coefficient + salary * 5
    // 단순화: operatingProfit을 기반으로 연간 보상 산정
    var opiRatio = operatingProfit > 0 ? 0.25 : 0; // OPI 비율 (분기별 비율 적용 예시)
    var yearlyBonus = Math.round(operatingProfit * opiRatio);
    var yearlyTotal = salary + bonus + yearlyBonus;
    var rows = [];
    var cumulative = 0;
    for (var i = 1; i <= YEARS; i++) {
      cumulative += yearlyTotal;
      rows.push({
        year: i,
        salary: salary,
        bonus: bonus,
        opiBonus: yearlyBonus,
        total: yearlyTotal,
        cumulative: cumulative,
      });
    }
    var total5 = cumulative;
    var afterTax5 = Math.round(total5 * (1 - TAX_RATE));
    var loan = includeLoan ? Math.round(total5 * LOAN_RATIO) : null;
    return {
      total5: total5,
      afterTax5: afterTax5,
      yearly: yearlyTotal,
      rows: rows,
      loan: loan,
    };
  }

  window.BonusCalc = { compute: compute };
})();
