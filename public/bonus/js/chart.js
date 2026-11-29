(function () {
  var chartInstance = null;

  function renderChart(years, yearlyTotals, cumulativeTotals, company) {
    var canvas = document.getElementById("bonusChart");
    if (!canvas || typeof Chart === "undefined") return;
    var ctx = canvas.getContext("2d");
    if (chartInstance) {
      chartInstance.destroy();
    }
    var accent = getComputedStyle(document.documentElement)
      .getPropertyValue("--company-accent")
      .trim();
    chartInstance = new Chart(ctx, {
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

  window.BonusChart = { render: renderChart };
})();
