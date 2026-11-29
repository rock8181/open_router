(function () {
  var ctx = document.getElementById('docGraph');
  if (!ctx) return;

  var legendEl = document.getElementById('graphLegend');
  var totalEl = document.getElementById('graphTotal');

  /* Color-blind-friendly palette (Okabe-Ito inspired) */
  var colors = [
    { main: '#E69F00', dark: '#B57B00' },  // orange
    { main: '#56B4E9', dark: '#3A8AB5' },  // sky blue
    { main: '#009E73', dark: '#00735A' },  // bluish green
    { main: '#F0E442', dark: '#B3A600' },  // yellow
    { main: '#0072B2', dark: '#00537E' },  // blue
    { main: '#D55E00', dark: '#9D4400' },  // vermillion
    { main: '#CC79A7', dark: '#945774' },  // reddish purple
  ];

  var chart = null;

  function hslVar(name) {
    return 'rgb(' + getComputedStyle(document.documentElement).getPropertyValue(name).trim() + ')';
  }

  function fmt(n) {
    return n.toLocaleString('ko-KR');
  }

  function render(data) {
    var labels = data.labels;
    var values = data.values;
    var total = data.total;

    if (totalEl) {
      totalEl.innerHTML = '<span class="num">' + fmt(total) + '</span>';
    }

    if (chart) {
      chart.destroy();
    }

    chart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: values,
          backgroundColor: labels.map(function (_, i) { return colors[i % colors.length].main; }),
          borderColor: labels.map(function (_, i) { return colors[i % colors.length].dark; }),
          borderWidth: 14,
          hoverBorderWidth: 0,
          hoverOffset: 10,
          radius: '85%',
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        rotation: -90,
        animation: {
          duration: 1200,
          easing: 'easeOutCubic',
          animateRotate: true,
          animateScale: true,
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: true,
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            titleColor: hslVar('--color-foreground'),
            bodyColor: hslVar('--color-muted-foreground'),
            borderColor: hslVar('--color-border'),
            borderWidth: 1,
            padding: 12,
            cornerRadius: 8,
            displayColors: false,
            titleFont: { family: varFont('--font-sans'), size: 13, weight: 600 },
            bodyFont: { family: varFont('--font-sans'), size: 13 },
            callbacks: {
              label: function (ctx) {
                var label = ctx.label || '';
                var value = ctx.parsed || 0;
                var pct = total > 0 ? ((value / total) * 100).toFixed(1) : '0';
                return label + ': ' + fmt(value) + '개 (' + pct + '%)';
              }
            }
          }
        },
        layout: {
          padding: 16
        }
      },
      plugins: [{
        id: 'centerLabel',
        beforeDraw: function (chart) {
          var c = chart.ctx;
          c.save();
          c.globalCompositeOperation = 'destination-out';
          c.fillStyle = 'rgba(0,0,0,0.7)';
          c.beginPath();
          c.arc(
            chart.chartArea.left + (chart.chartArea.right - chart.chartArea.left) / 2,
            chart.chartArea.top + (chart.chartArea.bottom - chart.chartArea.top) / 2,
            (chart.chartArea.right - chart.chartArea.left) * 0.35,
            0, 2 * Math.PI
          );
          c.fill();
          c.restore();
        }
      }]
    });

    renderLegend(labels, values, total);
  }

  function varFont(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || 'system-ui';
  }

  function renderLegend(labels, values, total) {
    legendEl.innerHTML = '';
    labels.forEach(function (label, i) {
      var value = values[i] || 0;
      var pct = total > 0 ? ((value / total) * 100).toFixed(1) : '0';
      var color = colors[i % colors.length].main;
      var item = document.createElement('div');
      item.className = 'legend-item';
      item.setAttribute('role', 'button');
      item.setAttribute('tabindex', '0');
      item.setAttribute('aria-label', label + ' ' + fmt(value) + '개');
      item.innerHTML =
        '<span class="legend-dot" style="background:' + color + ';" aria-hidden="true"></span>' +
        '<span>' + label + ' <span style="opacity:0.7">' + fmt(value) + '개 (' + pct + '%)</span></span>';
      item.addEventListener('click', function () {
        window.location.href = '/index.html?root=' + encodeURIComponent(label);
      });
      item.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          window.location.href = '/index.html?root=' + encodeURIComponent(label);
        }
      });
      legendEl.appendChild(item);
    });
  }

  function fetchData() {
    Promise.all([
      fetch('/api/documents?root=study&dir=').then(function (r) { return r.json(); }),
      fetch('/api/documents?root=open_router&dir=').then(function (r) { return r.json(); })
    ]).then(function (results) {
      var study = results[0] && results[0].items ? results[0].items : [];
      var router = results[1] && results[1].items ? results[1].items : [];

      var labels = [];
      var values = [];

      if (study.length) {
        labels.push('study');
        values.push(study.length);
      }
      if (router.length) {
        labels.push('open_router');
        values.push(router.length);
      }

      if (labels.length === 0) {
        labels = ['문서 없음'];
        values = [1];
      }

      var total = values.reduce(function (a, b) { return a + b; }, 0);

      render({ labels: labels, values: values, total: total });
    }).catch(function (err) {
      fetch('/graph-data.json').then(function (r) { return r.json(); }).then(function (data) {
        var labels = [];
        var values = [];
        for (var key in data) {
          if (key === 'total' || key === 'updatedAt') continue;
          labels.push(key);
          values.push(data[key]);
        }
        if (labels.length === 0) {
          labels = ['문서 없음'];
          values = [1];
        }
        render({ labels: labels, values: values, total: data.total || 1 });
      }).catch(function (err2) {
        console.error('그래프 데이터 로드 실패', err2);
        render({ labels: ['오류'], values: [1], total: 1 });
      });
    });
  }

  fetchData();
})();
