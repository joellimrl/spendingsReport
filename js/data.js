const SpendingData = (() => {
  let rawData = [];
  let parsedData = [];

  const CATEGORY_COLORS = [
    '#4F6BF6', '#F97066', '#34D399', '#FBBF24', '#A78BFA',
    '#F472B6', '#60A5FA', '#FB923C', '#2DD4BF', '#E879F9',
    '#84CC16', '#F43F5E', '#06B6D4', '#8B5CF6', '#10B981',
    '#EF4444', '#6366F1', '#14B8A6', '#F59E0B', '#EC4899'
  ];

  async function load(csvPath = 'data.csv') {
    const response = await fetch(csvPath);
    const text = await response.text();
    const results = Papa.parse(text, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false
    });

    rawData = results.data;
    parsedData = rawData
      .filter(row => row.Date && row.Amount)
      .map(row => {
        const parts = row.Date.split('/');
        const date = new Date(parts[2], parts[1] - 1, parts[0]);
        const amount = parseFloat(row.Amount) || 0;
        return {
          id: parseInt(row.ID) || 0,
          note: row.Note || '',
          amount: amount,
          absAmount: Math.abs(amount),
          isExpense: amount < 0,
          category: row.Category || 'Uncategorized',
          account: row.Account || '',
          currency: row.Currency || 'SGD',
          date: date,
          dateStr: row.Date,
          year: date.getFullYear(),
          month: date.getMonth(),
          day: date.getDate(),
          dayOfWeek: date.getDay(),
          yearMonth: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
          excluded: row['Exclude Report'] === 'True'
        };
      })
      .filter(row => !isNaN(row.date.getTime()))
      .sort((a, b) => a.date - b.date);

    return parsedData;
  }

  function getAll() { return parsedData; }

  function getExpenses() {
    return parsedData.filter(t => t.isExpense && !t.excluded);
  }

  function getIncome() {
    return parsedData.filter(t => !t.isExpense && t.amount > 0 && !t.excluded);
  }

  function totalExpenses() {
    return getExpenses().reduce((sum, t) => sum + t.absAmount, 0);
  }

  function totalIncome() {
    return getIncome().reduce((sum, t) => sum + t.amount, 0);
  }

  function transactionCount() {
    return parsedData.filter(t => !t.excluded).length;
  }

  function dateRange() {
    const valid = parsedData.filter(t => !t.excluded);
    if (valid.length === 0) return { start: null, end: null };
    return { start: valid[0].date, end: valid[valid.length - 1].date };
  }

  function getYears() {
    const years = [...new Set(parsedData.map(t => t.year))];
    return years.sort();
  }

  function getCategories() {
    const cats = {};
    getExpenses().forEach(t => {
      if (!cats[t.category]) cats[t.category] = { total: 0, count: 0 };
      cats[t.category].total += t.absAmount;
      cats[t.category].count++;
    });
    return Object.entries(cats)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.total - a.total);
  }

  function getMonthlyTotals() {
    const months = {};
    getExpenses().forEach(t => {
      if (!months[t.yearMonth]) months[t.yearMonth] = 0;
      months[t.yearMonth] += t.absAmount;
    });
    const sorted = Object.entries(months).sort((a, b) => a[0].localeCompare(b[0]));
    return sorted.map(([month, total]) => ({ month, total }));
  }

  function getYearlyTotals() {
    const years = {};
    getExpenses().forEach(t => {
      if (!years[t.year]) years[t.year] = 0;
      years[t.year] += t.absAmount;
    });
    return Object.entries(years)
      .map(([year, total]) => ({ year: parseInt(year), total }))
      .sort((a, b) => a.year - b.year);
  }

  function getDailyTotals() {
    const days = {};
    getExpenses().forEach(t => {
      const key = t.date.toISOString().split('T')[0];
      if (!days[key]) days[key] = 0;
      days[key] += t.absAmount;
    });
    return days;
  }

  function getDayOfWeekAverages() {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const totals = [0, 0, 0, 0, 0, 0, 0];
    const counts = [0, 0, 0, 0, 0, 0, 0];

    getExpenses().forEach(t => {
      totals[t.dayOfWeek] += t.absAmount;
      counts[t.dayOfWeek]++;
    });

    return dayNames.map((name, i) => ({
      day: name,
      average: counts[i] > 0 ? totals[i] / counts[i] : 0,
      total: totals[i],
      count: counts[i]
    }));
  }

  function getTopExpenses(n = 20) {
    return getExpenses()
      .sort((a, b) => b.absAmount - a.absAmount)
      .slice(0, n);
  }

  function getCategoryTrends(topN = 8) {
    const topCats = getCategories().slice(0, topN).map(c => c.name);
    const months = {};

    getExpenses().forEach(t => {
      if (!months[t.yearMonth]) {
        months[t.yearMonth] = {};
        topCats.forEach(c => months[t.yearMonth][c] = 0);
        months[t.yearMonth]['Other'] = 0;
      }
      if (topCats.includes(t.category)) {
        months[t.yearMonth][t.category] += t.absAmount;
      } else {
        months[t.yearMonth]['Other'] += t.absAmount;
      }
    });

    const sorted = Object.entries(months).sort((a, b) => a[0].localeCompare(b[0]));
    return {
      labels: sorted.map(([m]) => m),
      categories: [...topCats, 'Other'],
      data: sorted.map(([, data]) => data)
    };
  }

  function getMonthlyAvgPerYear() {
    const years = {};
    getExpenses().forEach(t => {
      if (!years[t.year]) years[t.year] = { total: 0, months: new Set() };
      years[t.year].total += t.absAmount;
      years[t.year].months.add(t.yearMonth);
    });
    return Object.entries(years)
      .map(([year, d]) => ({
        year: parseInt(year),
        avg: d.total / d.months.size
      }))
      .sort((a, b) => a.year - b.year);
  }

  function getRollingAverage(windowDays = 30) {
    const daily = getDailyTotals();
    const dates = Object.keys(daily).sort();
    if (dates.length === 0) return [];

    const start = new Date(dates[0]);
    const end = new Date(dates[dates.length - 1]);
    const result = [];
    const window = [];

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const key = d.toISOString().split('T')[0];
      const val = daily[key] || 0;
      window.push(val);
      if (window.length > windowDays) window.shift();
      const avg = window.reduce((a, b) => a + b, 0) / window.length;
      result.push({ date: key, avg });
    }
    return result;
  }

  function getMonthData(yearMonth) {
    return getExpenses().filter(t => t.yearMonth === yearMonth);
  }

  // Infer trips: any day with a Travel / Accoms / Vacation transaction is a trip day.
  // All expenses on that day are counted as trip spending.
  // Days within ±5 days of each other that share a meaningful word are merged into one trip.
  function getTrips() {
    const TRIP_CATS = new Set(['Travel', 'Accoms', 'Vacation']);
    const expenses = getExpenses();

    // Use local calendar date to avoid UTC-offset shifting the day (toISOString subtracts TZ offset)
    function localKey(d) {
      return d.getFullYear() + '-' +
        String(d.getMonth() + 1).padStart(2, '0') + '-' +
        String(d.getDate()).padStart(2, '0');
    }

    const tripDates = new Set();
    expenses.forEach(t => {
      if (TRIP_CATS.has(t.category)) {
        tripDates.add(localKey(t.date));
      }
    });

    const tripMap = {};
    expenses.forEach(t => {
      const dk = localKey(t.date);
      if (!tripDates.has(dk)) return;
      if (!tripMap[dk]) tripMap[dk] = { date: t.date, dateKey: dk, total: 0, travelNotes: [], txns: [] };
      tripMap[dk].total += t.absAmount;
      tripMap[dk].txns.push(t);
      if (TRIP_CATS.has(t.category)) tripMap[dk].travelNotes.push(t.note);
    });

    // Sort days chronologically then merge nearby trips that share a keyword
    let days = Object.values(tripMap).sort((a, b) => a.date - b.date);

    function keywords(notes) {
      return new Set(
        notes.join(' ').toLowerCase()
          .split(/\W+/)
          .filter(w => w.length > 3 && !['from','with','and','the','for','klook','youtrip','cash','trip','topup'].includes(w))
      );
    }

    function sharesKeyword(a, b) {
      const ka = keywords(a.travelNotes);
      for (const w of keywords(b.travelNotes)) {
        if (ka.has(w)) return true;
      }
      return false;
    }

    const MS_PER_DAY = 86400000;
    const merged = [];
    const used = new Array(days.length).fill(false);

    for (let i = 0; i < days.length; i++) {
      if (used[i]) continue;
      let group = { ...days[i], txns: [...days[i].txns], travelNotes: [...days[i].travelNotes] };
      for (let j = i + 1; j < days.length; j++) {
        if (used[j]) continue;
        const daysDiff = Math.abs(days[j].date - group.date) / MS_PER_DAY;
        if (daysDiff > 5) break;
        if (sharesKeyword(group, days[j])) {
          group.total += days[j].total;
          group.txns = group.txns.concat(days[j].txns);
          group.travelNotes = group.travelNotes.concat(days[j].travelNotes);
          used[j] = true;
        }
      }
      merged.push(group);
    }

    return merged
      .map(trip => ({
        ...trip,
        name: trip.travelNotes.slice(0, 2).join(' / ') || 'Unknown',
      }))
      .sort((a, b) => b.date - a.date);
  }

  // Monthly totals with a 3-month rolling average overlaid
  function getRolling3MonthData() {
    const monthly = getMonthlyTotals();
    return monthly.map((m, i) => {
      const window = monthly.slice(Math.max(0, i - 2), i + 1);
      const rolling3m = window.reduce((s, w) => s + w.total, 0) / window.length;
      return { month: m.month, total: m.total, rolling3m };
    });
  }

  function getCategoryColor(index) {
    return CATEGORY_COLORS[index % CATEGORY_COLORS.length];
  }

  function formatCurrency(amount) {
    return '$' + amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function formatMonth(yearMonth) {
    const [y, m] = yearMonth.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[parseInt(m) - 1]} ${y}`;
  }

  function formatDate(date) {
    const d = date instanceof Date ? date : new Date(date);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  return {
    load, getAll, getExpenses, getIncome,
    totalExpenses, totalIncome, transactionCount, dateRange,
    getYears, getCategories, getMonthlyTotals, getYearlyTotals,
    getDailyTotals, getDayOfWeekAverages, getTopExpenses,
    getCategoryTrends, getMonthlyAvgPerYear, getRollingAverage,
    getMonthData, getTrips, getRolling3MonthData,
    getCategoryColor, formatCurrency, formatMonth, formatDate,
    CATEGORY_COLORS
  };
})();
