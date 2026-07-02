// Manual trip display overrides — names and extra merges for the Trips tab only.
// Keys are dateKeys (YYYY-MM-DD) of the primary/anchor trip day after auto-merging.
// `also` lists additional dateKeys to fold into this entry (for gaps >5 days the auto-merger misses).
const TRIP_DISPLAY_OVERRIDES = {
  '2019-02-22': { name: 'HK (Army)' },
  '2019-09-25': { name: 'Taiwan (Army)' },
  '2020-01-01': { name: 'Japan (NUSH)' },
  '2022-04-01': { name: 'Korea (Solo)', also: ['2022-04-16'] },
  '2022-12-13': { name: 'Bintan 1 (HW)' },
  '2023-03-12': { name: 'Bintan 2 (HW)' },
  '2023-06-11': { name: 'Bintan 3 (HW & Friends)' },
  '2023-08-09': { name: 'Thailand (NUSH)' },
  '2023-09-02': { name: 'Taiwan (HW)', also: ['2023-09-03'] },
  '2023-11-11': { name: 'Korea (Sia)', also: ['2023-11-18'] },
  '2023-12-15': { name: 'Langkawi (HW)' },
  '2024-06-02': { name: 'Cebu (HW)', also: ['2024-06-09'] },
  '2024-07-30': { name: 'Vietnam (NUSH)' },
  '2024-08-30': { name: 'Penang (HW)' },
  '2024-12-18': { name: 'Bali (HW)' },
  '2025-03-28': { name: 'Batam (HW)' },
  '2025-05-30': { name: 'Cruise (HW)' },
  '2025-09-13': { name: 'NZ (HW)' },
  '2026-01-01': { name: 'Taiwan (HW)' },
  '2026-04-25': { name: 'Japan (HW)' },
  '2026-06-25': { name: 'Penang (NUSH)' },
  '2026-11-07': { name: 'Korea (HW)' },
};

function applyTripOverrides(trips) {
  const dateMap = {};
  trips.forEach(t => { dateMap[t.dateKey] = t; });

  // Pre-mark all `also` entries so they're skipped regardless of iteration order
  const absorbed = new Set();
  Object.values(TRIP_DISPLAY_OVERRIDES).forEach(override => {
    (override.also || []).forEach(dk => absorbed.add(dk));
  });

  const result = [];

  for (const trip of trips) {
    if (absorbed.has(trip.dateKey)) continue;
    const override = TRIP_DISPLAY_OVERRIDES[trip.dateKey];
    if (override) {
      const merged = { ...trip, name: override.name, txns: [...trip.txns] };
      (override.also || []).forEach(dk => {
        const other = dateMap[dk];
        if (other) {
          merged.total += other.total;
          merged.txns = merged.txns.concat(other.txns);
        }
      });
      result.push(merged);
    } else {
      result.push(trip);
    }
  }

  return result;
}

document.addEventListener('DOMContentLoaded', async () => {
  await SpendingData.load();

  document.getElementById('loading').style.display = 'none';
  document.getElementById('content').style.display = 'block';

  initTabs();
  renderOverview();
});

let activeCharts = {};

function destroyChart(key) {
  if (activeCharts[key]) {
    activeCharts[key].destroy();
    delete activeCharts[key];
  }
}

function initTabs() {
  const tabs = document.querySelectorAll('.tab');
  const contents = document.querySelectorAll('.tab-content');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      contents.forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('tab-' + tab.dataset.tab).classList.add('active');

      const name = tab.dataset.tab;
      if (name === 'overview') renderOverview();
      else if (name === 'transactions') renderTransactions();
      else if (name === 'categories') renderCategories();
      else if (name === 'trends') renderTrends();
      else if (name === 'trips') renderTrips();
      else if (name === 'heatmap') renderHeatmapTab();
    });
  });
}

// --- Overview Tab ---

function renderOverview() {
  const total = SpendingData.totalExpenses();
  const income = SpendingData.totalIncome();
  const count = SpendingData.transactionCount();
  const months = SpendingData.getMonthlyTotals();
  const avgMonthly = months.length > 0 ? total / months.length : 0;

  document.getElementById('overview-stats').innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Total Spent</div>
      <div class="stat-value expense">${SpendingData.formatCurrency(total)}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Monthly Average</div>
      <div class="stat-value">${SpendingData.formatCurrency(avgMonthly)}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Total Income</div>
      <div class="stat-value income">${SpendingData.formatCurrency(income)}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Transactions</div>
      <div class="stat-value">${count.toLocaleString()}</div>
    </div>
  `;

  destroyChart('overview-monthly');
  destroyChart('overview-yearly');
  destroyChart('overview-category');

  activeCharts['overview-monthly'] = Charts.monthlyTrend('overview-monthly-chart', SpendingData.getMonthlyTotals());
  activeCharts['overview-yearly'] = Charts.yearlyComparison('overview-yearly-chart', SpendingData.getYearlyTotals());
  activeCharts['overview-category'] = Charts.categoryDoughnut('overview-category-chart', SpendingData.getCategories());
}

// --- Transactions Tab ---

let transactionsInitialized = false;

function renderTransactions() {
  if (transactionsInitialized) return;
  transactionsInitialized = true;

  const PAGE_SIZE = 50;
  let filteredData = [];
  let currentPage = 1;
  let sortField = 'date';
  let sortDir = 'desc';

  const categories = SpendingData.getCategories();
  const categorySelect = document.getElementById('filter-category');
  categories.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.name;
    opt.textContent = `${Categories.getDisplayName(c.name)} (${c.count})`;
    categorySelect.appendChild(opt);
  });

  const searchInput = document.getElementById('filter-search');
  const dateStart = document.getElementById('filter-date-start');
  const dateEnd = document.getElementById('filter-date-end');
  const presetSelect = document.getElementById('filter-preset');

  presetSelect.addEventListener('change', () => {
    const val = presetSelect.value;
    const now = new Date();
    let start = '', end = '';

    if (val === 'all') {
      start = '';
      end = '';
    } else if (val === 'this-year') {
      start = `${now.getFullYear()}-01-01`;
    } else if (val === 'last-year') {
      start = `${now.getFullYear() - 1}-01-01`;
      end = `${now.getFullYear() - 1}-12-31`;
    } else if (val === 'last-6') {
      const d = new Date(now);
      d.setMonth(d.getMonth() - 6);
      start = d.toISOString().split('T')[0];
    } else if (val === 'last-3') {
      const d = new Date(now);
      d.setMonth(d.getMonth() - 3);
      start = d.toISOString().split('T')[0];
    } else if (val === 'this-month') {
      start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    }

    dateStart.value = start;
    dateEnd.value = end;
    applyFilters();
  });

  function applyFilters() {
    const search = searchInput.value.toLowerCase();
    const cat = categorySelect.value;
    const startVal = dateStart.value;
    const endVal = dateEnd.value;

    let data = SpendingData.getAll().filter(t => !t.excluded);

    if (search) {
      data = data.filter(t => t.note.toLowerCase().includes(search));
    }
    if (cat) {
      data = data.filter(t => t.category === cat);
    }
    if (startVal) {
      const s = new Date(startVal);
      data = data.filter(t => t.date >= s);
    }
    if (endVal) {
      const e = new Date(endVal);
      e.setHours(23, 59, 59);
      data = data.filter(t => t.date <= e);
    }

    data.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'date') cmp = a.date - b.date;
      else if (sortField === 'amount') cmp = a.amount - b.amount;
      else if (sortField === 'note') cmp = a.note.localeCompare(b.note);
      else if (sortField === 'category') cmp = a.category.localeCompare(b.category);
      return sortDir === 'desc' ? -cmp : cmp;
    });

    filteredData = data;
    currentPage = 1;
    renderTable();
    renderTransactionStats();
  }

  function renderTransactionStats() {
    const expenses = filteredData.filter(t => t.isExpense);
    const total = expenses.reduce((s, t) => s + t.absAmount, 0);
    const avg = expenses.length > 0 ? total / expenses.length : 0;
    const biggest = expenses.length > 0 ? Math.max(...expenses.map(t => t.absAmount)) : 0;

    document.getElementById('transactions-stats').innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Filtered Total</div>
        <div class="stat-value expense">${SpendingData.formatCurrency(total)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Transactions</div>
        <div class="stat-value">${filteredData.length.toLocaleString()}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Avg per Transaction</div>
        <div class="stat-value">${SpendingData.formatCurrency(avg)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Biggest Expense</div>
        <div class="stat-value expense">${SpendingData.formatCurrency(biggest)}</div>
      </div>
    `;
  }

  function renderTable() {
    const start = (currentPage - 1) * PAGE_SIZE;
    const end = start + PAGE_SIZE;
    const page = filteredData.slice(start, end);

    const resultsEl = document.getElementById('filter-results');
    resultsEl.textContent = `${filteredData.length.toLocaleString()} results`;

    const tbody = document.querySelector('#transactions-table tbody');
    tbody.innerHTML = page.map(t => `
      <tr>
        <td>${SpendingData.formatDate(t.date)}</td>
        <td>${t.note}</td>
        <td><span class="category-badge">${Categories.getDisplayName(t.category)}</span></td>
        <td class="amount ${t.isExpense ? 'negative' : 'positive'}">
          ${t.isExpense ? '-' : '+'}${SpendingData.formatCurrency(t.absAmount)}
        </td>
      </tr>
    `).join('');

    renderPagination(filteredData.length);
    updateSortHeaders();
  }

  function renderPagination(total) {
    const totalPages = Math.ceil(total / PAGE_SIZE);
    const pag = document.getElementById('pagination');

    if (totalPages <= 1) { pag.innerHTML = ''; return; }

    let html = `<button ${currentPage === 1 ? 'disabled' : ''} data-page="${currentPage - 1}">&laquo; Prev</button>`;
    html += `<span class="page-info">Page ${currentPage} of ${totalPages}</span>`;
    html += `<button ${currentPage === totalPages ? 'disabled' : ''} data-page="${currentPage + 1}">Next &raquo;</button>`;
    pag.innerHTML = html;
  }

  function updateSortHeaders() {
    document.querySelectorAll('#transactions-table th').forEach(th => {
      th.classList.remove('sorted-asc', 'sorted-desc');
      if (th.dataset.sort === sortField) {
        th.classList.add(sortDir === 'asc' ? 'sorted-asc' : 'sorted-desc');
      }
    });
  }

  searchInput.addEventListener('input', debounce(applyFilters, 200));
  categorySelect.addEventListener('change', applyFilters);
  dateStart.addEventListener('change', applyFilters);
  dateEnd.addEventListener('change', applyFilters);

  document.querySelectorAll('#transactions-table th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
      const field = th.dataset.sort;
      if (sortField === field) {
        sortDir = sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        sortField = field;
        sortDir = field === 'date' ? 'desc' : 'asc';
      }
      applyFilters();
    });
  });

  document.getElementById('pagination').addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (btn && !btn.disabled) {
      currentPage = parseInt(btn.dataset.page);
      renderTable();
    }
  });

  applyFilters();
}

// --- Categories Tab ---

let categoriesInitialized = false;
let categoryScale = 'local';
let currentCategory = null;

function renderCategories() {
  if (categoriesInitialized) return;
  categoriesInitialized = true;

  const categories = SpendingData.getCategories();
  const list = document.getElementById('categories-list');

  list.innerHTML = categories.map((c, i) => `
    <li class="category-item ${i === 0 ? 'active' : ''}" data-category="${c.name}">
      <div class="cat-color" style="background:${SpendingData.getCategoryColor(i)}"></div>
      <div class="cat-name">${Categories.getDisplayName(c.name)}</div>
      <div class="cat-amount">${SpendingData.formatCurrency(c.total)}</div>
      <div class="cat-count">${c.count}x</div>
    </li>
  `).join('');

  list.addEventListener('click', e => {
    const item = e.target.closest('.category-item');
    if (item) {
      list.querySelectorAll('.category-item').forEach(el => el.classList.remove('active'));
      item.classList.add('active');
      showCategoryDetail(item.dataset.category);
    }
  });

  document.getElementById('category-scale-toggle').addEventListener('click', e => {
    const btn = e.target.closest('.toggle-btn');
    if (!btn) return;
    document.querySelectorAll('#category-scale-toggle .toggle-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    categoryScale = btn.dataset.scale;
    if (currentCategory) showCategoryDetail(currentCategory);
  });

  if (categories.length > 0) {
    showCategoryDetail(categories[0].name);
  }
}

function showCategoryDetail(categoryName) {
  currentCategory = categoryName;
  document.getElementById('category-detail-title').textContent = Categories.getDisplayName(categoryName);
  document.getElementById('category-detail-chart-container').style.display = 'block';

  const expenses = SpendingData.getExpenses().filter(t => t.category === categoryName);
  const monthlyTotals = {};
  expenses.forEach(t => {
    if (!monthlyTotals[t.yearMonth]) monthlyTotals[t.yearMonth] = 0;
    monthlyTotals[t.yearMonth] += t.absAmount;
  });

  let chartData;
  let yMax = undefined;

  if (categoryScale === 'global') {
    const allMonthly = SpendingData.getMonthlyTotals();
    const allMonthKeys = allMonthly.map(m => m.month);
    chartData = allMonthKeys.map(m => ({ month: m, total: monthlyTotals[m] || 0 }));
    const globalMax = Math.max(...allMonthly.map(m => m.total));
    yMax = globalMax;
  } else if (categoryScale === 'global-local') {
    const allMonthly = SpendingData.getMonthlyTotals();
    const allMonthKeys = allMonthly.map(m => m.month);
    chartData = allMonthKeys.map(m => ({ month: m, total: monthlyTotals[m] || 0 }));
  } else {
    chartData = Object.entries(monthlyTotals)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, total]) => ({ month, total }));
  }

  destroyChart('category-detail');
  activeCharts['category-detail'] = Charts.monthlyTrend('category-detail-chart', chartData, yMax);

  const total = expenses.reduce((s, t) => s + t.absAmount, 0);
  const sorted = Object.entries(monthlyTotals).sort((a, b) => a[0].localeCompare(b[0]));
  const avg = sorted.length > 0 ? total / sorted.length : 0;

  document.getElementById('category-detail-stats').innerHTML = `
    <div class="stats-grid" style="grid-template-columns: repeat(3, 1fr);">
      <div class="stat-card">
        <div class="stat-label">Total</div>
        <div class="stat-value expense" style="font-size:20px;">${SpendingData.formatCurrency(total)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Monthly Avg</div>
        <div class="stat-value" style="font-size:20px;">${SpendingData.formatCurrency(avg)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Transactions</div>
        <div class="stat-value" style="font-size:20px;">${expenses.length}</div>
      </div>
    </div>
  `;
}

// --- Trends Tab ---

let trendsInitialized = false;

function renderTrends() {
  if (trendsInitialized) return;
  trendsInitialized = true;

  const avgData = SpendingData.getMonthlyAvgPerYear();
  const ctx = document.getElementById('trends-avg-chart').getContext('2d');
  activeCharts['trends-avg'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: avgData.map(d => d.year),
      datasets: [{
        label: 'Monthly Average',
        data: avgData.map(d => d.avg),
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
          ticks: { callback: v => '$' + (v/1000).toFixed(1) + 'k' }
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

  activeCharts['trends-dow'] = Charts.dayOfWeek('trends-dow-chart', SpendingData.getDayOfWeekAverages());
  activeCharts['trends-rolling'] = Charts.rollingAverage('trends-rolling-chart', SpendingData.getRollingAverage());
  activeCharts['trends-rolling3m'] = Charts.rolling3Month('trends-rolling3m-chart', SpendingData.getRolling3MonthData());
  activeCharts['trends-category'] = Charts.categoryTrends('trends-category-chart', SpendingData.getCategoryTrends(8));
}

// --- Trips Tab ---

let tripsInitialized = false;

function renderTrips() {
  if (tripsInitialized) return;
  tripsInitialized = true;

  const trips = applyTripOverrides(SpendingData.getTrips());
  const tableTrips = trips
    .filter(t => t.total >= 300)
    .filter(t => !t.travelNotes.some(n => /\bjb\b/i.test(n)));

  activeCharts['trips-bar'] = Charts.tripsBar('trips-chart', trips);

  const tbody = document.querySelector('#trips-table tbody');
  tbody.innerHTML = tableTrips.map(t => `
    <tr>
      <td>${SpendingData.formatDate(t.date)}</td>
      <td>${t.name}</td>
      <td>${t.txns.length}</td>
      <td class="amount negative">-${SpendingData.formatCurrency(t.total)}</td>
    </tr>
  `).join('');
}

// --- Heatmap Tab ---

let heatmapInitialized = false;

function renderHeatmapTab() {
  if (heatmapInitialized) return;
  heatmapInitialized = true;

  const years = SpendingData.getYears();
  const daily = SpendingData.getDailyTotals();
  const selector = document.getElementById('heatmap-year-selector');
  const currentYear = new Date().getFullYear();
  const defaultYear = years.includes(currentYear) ? currentYear : years[years.length - 1];

  selector.innerHTML = years.map(y =>
    `<button class="year-btn ${y === defaultYear ? 'active' : ''}" data-year="${y}">${y}</button>`
  ).join('');

  Charts.buildHeatmap('heatmap-container', daily, defaultYear);

  selector.addEventListener('click', e => {
    if (e.target.classList.contains('year-btn')) {
      selector.querySelectorAll('.year-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      Charts.buildHeatmap('heatmap-container', daily, parseInt(e.target.dataset.year));
    }
  });
}

// --- Utils ---

function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}
