const Charts = (() => {
  const defaultFont = { family: "'Inter', sans-serif" };

  Chart.defaults.font.family = defaultFont.family;
  Chart.defaults.font.size = 12;
  Chart.defaults.color = '#64748B';
  Chart.defaults.plugins.legend.display = false;
  Chart.defaults.plugins.tooltip.backgroundColor = '#1E293B';
  Chart.defaults.plugins.tooltip.cornerRadius = 8;
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.titleFont = { size: 12, weight: '600' };
  Chart.defaults.plugins.tooltip.bodyFont = { size: 12 };
  Chart.defaults.elements.point.radius = 0;
  Chart.defaults.elements.point.hoverRadius = 5;
  Chart.defaults.elements.line.tension = 0.3;

  function monthlyTrend(canvasId, data, yMax) {
    const ctx = document.getElementById(canvasId).getContext('2d');
    return new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.map(d => SpendingData.formatMonth(d.month)),
        datasets: [{
          label: 'Monthly Spending',
          data: data.map(d => d.total),
          borderColor: '#4F6BF6',
          backgroundColor: 'rgba(79, 107, 246, 0.08)',
          fill: true,
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { intersect: false, mode: 'index' },
        scales: {
          x: {
            grid: { display: false },
            ticks: { maxTicksLimit: 12, maxRotation: 0 }
          },
          y: {
            grid: { color: '#F1F5F9' },
            max: yMax || undefined,
            ticks: {
              callback: v => '$' + (v >= 1000 ? (v/1000).toFixed(1) + 'k' : v)
            }
          }
        },
        plugins: {
          tooltip: {
            callbacks: {
              label: ctx => 'Spent: ' + SpendingData.formatCurrency(ctx.raw)
            }
          }
        }
      }
    });
  }

  function yearlyComparison(canvasId, data) {
    const ctx = document.getElementById(canvasId).getContext('2d');
    return new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.map(d => d.year),
        datasets: [{
          label: 'Yearly Total',
          data: data.map(d => d.total),
          backgroundColor: data.map((_, i) =>
            SpendingData.getCategoryColor(i)),
          borderRadius: 6,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { grid: { display: false } },
          y: {
            grid: { color: '#F1F5F9' },
            ticks: {
              callback: v => '$' + (v/1000).toFixed(0) + 'k'
            }
          }
        },
        plugins: {
          tooltip: {
            callbacks: {
              label: ctx => 'Total: ' + SpendingData.formatCurrency(ctx.raw)
            }
          }
        }
      }
    });
  }

  function categoryDoughnut(canvasId, categories, topN = 12) {
    const top = categories.slice(0, topN);
    const otherTotal = categories.slice(topN).reduce((s, c) => s + c.total, 0);
    const labels = top.map(c => c.name);
    const values = top.map(c => c.total);
    if (otherTotal > 0) {
      labels.push('Other');
      values.push(otherTotal);
    }

    const ctx = document.getElementById(canvasId).getContext('2d');
    return new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: values,
          backgroundColor: labels.map((_, i) => SpendingData.getCategoryColor(i)),
          borderWidth: 2,
          borderColor: '#fff',
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: {
            display: true,
            position: 'right',
            labels: {
              boxWidth: 12,
              boxHeight: 12,
              padding: 12,
              font: { size: 11 }
            }
          },
          tooltip: {
            callbacks: {
              label: ctx => {
                const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                const pct = ((ctx.raw / total) * 100).toFixed(1);
                return `${ctx.label}: ${SpendingData.formatCurrency(ctx.raw)} (${pct}%)`;
              }
            }
          }
        }
      }
    });
  }

  function categoryBar(canvasId, categories, maxItems = 20) {
    const items = categories.slice(0, maxItems);
    const ctx = document.getElementById(canvasId).getContext('2d');
    return new Chart(ctx, {
      type: 'bar',
      data: {
        labels: items.map(c => c.name),
        datasets: [{
          data: items.map(c => c.total),
          backgroundColor: items.map((_, i) => SpendingData.getCategoryColor(i)),
          borderRadius: 4,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        scales: {
          x: {
            grid: { color: '#F1F5F9' },
            ticks: {
              callback: v => '$' + (v >= 1000 ? (v/1000).toFixed(1) + 'k' : v)
            }
          },
          y: {
            grid: { display: false },
            ticks: { font: { size: 11 } }
          }
        },
        plugins: {
          tooltip: {
            callbacks: {
              label: ctx => SpendingData.formatCurrency(ctx.raw)
            }
          }
        }
      }
    });
  }

  function dayOfWeek(canvasId, data) {
    const ctx = document.getElementById(canvasId).getContext('2d');
    return new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.map(d => d.day),
        datasets: [{
          label: 'Daily Average',
          data: data.map(d => d.average),
          backgroundColor: 'rgba(79, 107, 246, 0.7)',
          borderRadius: 6,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { grid: { display: false } },
          y: {
            grid: { color: '#F1F5F9' },
            ticks: { callback: v => '$' + v.toFixed(0) }
          }
        },
        plugins: {
          tooltip: {
            callbacks: {
              label: ctx => 'Avg: ' + SpendingData.formatCurrency(ctx.raw)
            }
          }
        }
      }
    });
  }

  function categoryTrends(canvasId, trendData) {
    const ctx = document.getElementById(canvasId).getContext('2d');
    const datasets = trendData.categories.map((cat, i) => ({
      label: cat,
      data: trendData.data.map(d => d[cat] || 0),
      backgroundColor: SpendingData.getCategoryColor(i),
      borderColor: SpendingData.getCategoryColor(i),
      fill: true,
      borderWidth: 1
    }));

    return new Chart(ctx, {
      type: 'line',
      data: {
        labels: trendData.labels.map(l => SpendingData.formatMonth(l)),
        datasets: datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { intersect: false, mode: 'index' },
        scales: {
          x: {
            grid: { display: false },
            ticks: { maxTicksLimit: 12, maxRotation: 0 }
          },
          y: {
            stacked: true,
            grid: { color: '#F1F5F9' },
            ticks: {
              callback: v => '$' + (v >= 1000 ? (v/1000).toFixed(0) + 'k' : v)
            }
          }
        },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: { boxWidth: 12, boxHeight: 12, padding: 8, font: { size: 11 } }
          },
          tooltip: {
            callbacks: {
              label: ctx => `${ctx.dataset.label}: ${SpendingData.formatCurrency(ctx.raw)}`
            }
          }
        }
      }
    });
  }

  function rollingAverage(canvasId, data) {
    const sampled = data.filter((_, i) => i % 3 === 0);
    const ctx = document.getElementById(canvasId).getContext('2d');
    return new Chart(ctx, {
      type: 'line',
      data: {
        labels: sampled.map(d => d.date),
        datasets: [{
          label: '30-Day Rolling Average',
          data: sampled.map(d => d.avg),
          borderColor: '#F97066',
          backgroundColor: 'rgba(249, 112, 102, 0.08)',
          fill: true,
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { intersect: false, mode: 'index' },
        scales: {
          x: {
            grid: { display: false },
            ticks: { maxTicksLimit: 10, maxRotation: 0 }
          },
          y: {
            grid: { color: '#F1F5F9' },
            ticks: { callback: v => '$' + v.toFixed(0) }
          }
        },
        plugins: {
          tooltip: {
            callbacks: {
              label: ctx => 'Daily avg: ' + SpendingData.formatCurrency(ctx.raw)
            }
          }
        }
      }
    });
  }

  function monthlyDetail(canvasId, transactions) {
    const daily = {};
    transactions.forEach(t => {
      const day = t.day;
      if (!daily[day]) daily[day] = 0;
      daily[day] += t.absAmount;
    });

    const days = Array.from({ length: 31 }, (_, i) => i + 1);
    const values = days.map(d => daily[d] || 0);

    const ctx = document.getElementById(canvasId).getContext('2d');
    return new Chart(ctx, {
      type: 'bar',
      data: {
        labels: days,
        datasets: [{
          data: values,
          backgroundColor: 'rgba(79, 107, 246, 0.6)',
          borderRadius: 3,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 10 } } },
          y: {
            grid: { color: '#F1F5F9' },
            ticks: { callback: v => '$' + v.toFixed(0) }
          }
        },
        plugins: {
          tooltip: {
            callbacks: {
              label: ctx => SpendingData.formatCurrency(ctx.raw)
            }
          }
        }
      }
    });
  }

  function buildHeatmap(containerId, dailyTotals, year) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';

    const values = Object.values(dailyTotals).filter(v => v > 0);
    const p75 = values.sort((a, b) => a - b)[Math.floor(values.length * 0.75)] || 50;
    const thresholds = [p75 * 0.1, p75 * 0.3, p75 * 0.5, p75 * 0.8, p75 * 1.2, p75 * 2];

    function getLevel(amount) {
      if (!amount || amount === 0) return 0;
      for (let i = thresholds.length - 1; i >= 0; i--) {
        if (amount >= thresholds[i]) return i + 1;
      }
      return 1;
    }

    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year, 11, 31);

    const heatmap = document.createElement('div');
    heatmap.className = 'heatmap';

    let currentDate = new Date(startDate);
    while (currentDate.getDay() !== 0) {
      currentDate.setDate(currentDate.getDate() - 1);
    }

    while (currentDate <= endDate) {
      const week = document.createElement('div');
      week.className = 'heatmap-week';

      for (let d = 0; d < 7; d++) {
        const cell = document.createElement('div');
        cell.className = 'heatmap-day';
        const key = currentDate.toISOString().split('T')[0];
        const amount = dailyTotals[key] || 0;
        const level = currentDate >= startDate && currentDate <= endDate ? getLevel(amount) : 0;
        cell.setAttribute('data-level', level);
        cell.title = `${SpendingData.formatDate(currentDate)}: ${SpendingData.formatCurrency(amount)}`;

        if (currentDate < startDate || currentDate > endDate) {
          cell.style.visibility = 'hidden';
        }

        week.appendChild(cell);
        currentDate.setDate(currentDate.getDate() + 1);
      }
      heatmap.appendChild(week);
    }

    container.appendChild(heatmap);

    const legend = document.createElement('div');
    legend.className = 'heatmap-legend';
    legend.innerHTML = '<span>$0</span>';
    for (let i = 0; i <= 6; i++) {
      legend.innerHTML += `<div class="heatmap-day" data-level="${i}"></div>`;
    }
    legend.innerHTML += '<span>More</span>';
    container.appendChild(legend);
  }

  function rolling3Month(canvasId, data) {
    const sampled = data.filter((_, i) => i % 2 === 0);
    const ctx = document.getElementById(canvasId).getContext('2d');
    return new Chart(ctx, {
      type: 'bar',
      data: {
        labels: sampled.map(d => SpendingData.formatMonth(d.month)),
        datasets: [
          {
            type: 'bar',
            label: 'Monthly Spending',
            data: sampled.map(d => d.total),
            backgroundColor: 'rgba(79, 107, 246, 0.25)',
            borderColor: 'rgba(79, 107, 246, 0.5)',
            borderWidth: 1,
            borderRadius: 3,
            order: 2
          },
          {
            type: 'line',
            label: '3-Month Rolling Avg',
            data: sampled.map(d => d.rolling3m),
            borderColor: '#F97066',
            backgroundColor: 'transparent',
            borderWidth: 2,
            pointRadius: 0,
            pointHoverRadius: 5,
            tension: 0.3,
            order: 1
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { intersect: false, mode: 'index' },
        scales: {
          x: {
            grid: { display: false },
            ticks: { maxTicksLimit: 12, maxRotation: 0 }
          },
          y: {
            grid: { color: '#F1F5F9' },
            ticks: {
              callback: v => '$' + (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v)
            }
          }
        },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: { boxWidth: 12, boxHeight: 12, padding: 12, font: { size: 11 } }
          },
          tooltip: {
            callbacks: {
              label: ctx => `${ctx.dataset.label}: ${SpendingData.formatCurrency(ctx.raw)}`
            }
          }
        }
      }
    });
  }

  function tripsBar(canvasId, trips) {
    // All time, ≥$500, excluding JB day trips
    const display = trips
      .filter(t => t.total >= 300)
      .filter(t => !t.travelNotes.some(n => /\bjb\b/i.test(n)))
      .reverse();
    const ctx = document.getElementById(canvasId).getContext('2d');
    return new Chart(ctx, {
      type: 'bar',
      data: {
        labels: display.map(t => SpendingData.formatDate(t.date)),
        datasets: [{
          label: 'Trip Cost',
          data: display.map(t => t.total),
          backgroundColor: display.map((_, i) => SpendingData.getCategoryColor(i)),
          borderRadius: 5,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { grid: { display: false }, ticks: { maxRotation: 35 } },
          y: {
            grid: { color: '#F1F5F9' },
            ticks: {
              callback: v => '$' + (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v)
            }
          }
        },
        plugins: {
          tooltip: {
            callbacks: {
              title: (items) => display[items[0].dataIndex].name,
              label: ctx => 'Total: ' + SpendingData.formatCurrency(ctx.raw)
            }
          }
        }
      }
    });
  }

  return {
    monthlyTrend, yearlyComparison, categoryDoughnut, categoryBar,
    dayOfWeek, categoryTrends, rollingAverage, rolling3Month, tripsBar,
    monthlyDetail, buildHeatmap
  };
})();
