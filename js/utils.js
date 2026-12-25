/**
 * KasPribadi - Utilities & Accounting Engine (100% Offline)
 * Model: Rollover Saldo Awal Otomatis + Reset Arus Kas Bulanan
 */
(function (global) {
  'use strict';

  const MONTHS_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const MONTHS_SHORT_ID = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
  ];

  const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function getTodayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function getCurrentMonthKey() {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  }

  function monthKeyFromDate(dateStr) {
    if (!dateStr || dateStr.length < 7) return getCurrentMonthKey();
    return dateStr.slice(0, 7);
  }

  function shiftMonthKey(monthKey, delta) {
    const [y, m] = monthKey.split('-').map(Number);
    const d = new Date(y, (m - 1) + delta, 1);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  }

  function formatMonthLabel(monthKey, short = false) {
    if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return monthKey || '';
    const [y, m] = monthKey.split('-').map(Number);
    const names = short ? MONTHS_SHORT_ID : MONTHS_ID;
    return `${names[m - 1]} ${y}`;
  }

  function formatDateHeading(dateStr) {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '';
    const today = getTodayISO();
    const t = new Date();
    t.setDate(t.getDate() - 1);
    const yesterday = `${t.getFullYear()}-${pad2(t.getMonth() + 1)}-${pad2(t.getDate())}`;

    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const readable = `${d} ${MONTHS_SHORT_ID[m - 1]} ${y}`;

    if (dateStr === today) return `Hari ini • ${readable}`;
    if (dateStr === yesterday) return `Kemarin • ${readable}`;
    return `${DAYS_ID[dt.getDay()]}, ${readable}`;
  }

  function formatShortDate(dateStr) {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '';
    const [y, m, d] = dateStr.split('-').map(Number);
    return `${pad2(d)} ${MONTHS_SHORT_ID[m - 1]} ${y}`;
  }

  function formatNumberID(num) {
    const n = Math.round(Number(num) || 0);
    const abs = Math.abs(n);
    const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return n < 0 ? `-${formatted}` : formatted;
  }

  function formatRp(amount, opts = {}) {
    const { signed = false, compact = false, space = true } = opts;
    const n = Math.round(Number(amount) || 0);
    const prefix = space ? 'Rp ' : 'Rp';

    if (compact) {
      const abs = Math.abs(n);
      let label = '';
      if (abs >= 1_000_000_000) {
        label = (abs / 1_000_000_000).toFixed(abs % 1_000_000_000 === 0 ? 0 : 1).replace('.', ',') + ' M';
      } else if (abs >= 1_000_000) {
        label = (abs / 1_000_000).toFixed(abs % 1_000_000 === 0 ? 0 : 1).replace('.', ',') + ' jt';
      } else if (abs >= 1_000) {
        label = Math.round(abs / 1_000) + ' rb';
      } else {
        label = String(abs);
      }
      if (n < 0) return `-${prefix}${label}`;
      if (signed && n > 0) return `+${prefix}${label}`;
      return `${prefix}${label}`;
    }

    const abs = Math.abs(n);
    const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    if (n < 0) return `-${prefix}${formatted}`;
    if (signed && n > 0) return `+${prefix}${formatted}`;
    return `${prefix}${formatted}`;
  }

  function parseRupiahInput(raw) {
    if (typeof raw === 'number') return Math.round(raw);
    const digits = String(raw || '').replace(/[^\d]/g, '');
    if (!digits) return 0;
    const val = parseInt(digits, 10);
    return Number.isFinite(val) ? val : 0;
  }

  function parseSignedRupiahInput(raw) {
    const str = String(raw || '').trim();
    const isNeg = str.startsWith('-');
    const val = parseRupiahInput(str);
    return isNeg ? -val : val;
  }

  function generateId(prefix = 'tx') {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}_${crypto.randomUUID()}`;
    }
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function signedImpact(tx) {
    const amt = Math.round(Number(tx.amount) || 0);
    if (tx.type === 'income') return Math.abs(amt);
    if (tx.type === 'expense') return -Math.abs(amt);
    if (tx.type === 'adjustment') return amt;
    return 0;
  }

  function computeMonthSummary(transactions, categories, settings, monthKey) {
    const initialBalance = Math.round(Number(settings?.initialBalance) || 0);
    const initialMonth = settings?.initialBalanceMonth || monthKey;
    const budget = Math.round(Number(settings?.monthlyBudget) || 0);

    const catMap = new Map();
    for (const c of (categories || [])) {
      catMap.set(c.id, c);
    }

    let priorNet = 0;
    let income = 0;
    let expense = 0;
    let adjustment = 0;
    const monthTxs = [];
    const expenseByCat = new Map();
    const incomeByCat = new Map();

    for (const tx of (transactions || [])) {
      const txMonth = tx.month || monthKeyFromDate(tx.date);
      if (txMonth < monthKey) {
        priorNet += signedImpact(tx);
      } else if (txMonth === monthKey) {
        monthTxs.push(tx);
        const amt = Math.round(Number(tx.amount) || 0);
        if (tx.type === 'income') {
          const val = Math.abs(amt);
          income += val;
          const prev = expenseOrIncomeAccum(incomeByCat, tx.categoryId, val);
          incomeByCat.set(tx.categoryId, prev);
        } else if (tx.type === 'expense') {
          const val = Math.abs(amt);
          expense += val;
          const prev = expenseOrIncomeAccum(expenseByCat, tx.categoryId, val);
          expenseByCat.set(tx.categoryId, prev);
        } else if (tx.type === 'adjustment') {
          adjustment += amt;
        }
      }
    }

    monthTxs.sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    const appliesInitial = monthKey >= initialMonth;
    const openingBalance = (appliesInitial ? initialBalance : 0) + priorNet;
    const netCashflow = income - expense;
    const closingBalance = openingBalance + income - expense + adjustment;

    const buildBreakdown = (map, total, fallbackColor) => {
      const items = [];
      for (const [catId, stat] of map.entries()) {
        const cat = catMap.get(catId) || {
          id: catId || 'other',
          name: catId === 'other' ? 'Lainnya' : 'Kategori Dihapus',
          color: fallbackColor,
          icon: 'tag'
        };
        items.push({
          categoryId: cat.id,
          name: cat.name,
          color: cat.color || fallbackColor,
          icon: cat.icon || 'tag',
          total: stat.total,
          count: stat.count,
          percent: total > 0 ? (stat.total / total) * 100 : 0
        });
      }
      items.sort((a, b) => b.total - a.total);
      return items;
    };

    const budgetUsedPercent = budget > 0 ? (expense / budget) * 100 : 0;

    return {
      monthKey,
      label: formatMonthLabel(monthKey),
      openingBalance,
      income,
      expense,
      adjustment,
      netCashflow,
      closingBalance,
      initialBalanceApplied: appliesInitial,
      budget,
      budgetRemaining: budget > 0 ? budget - expense : 0,
      budgetUsedPercent,
      transactions: monthTxs,
      transactionCount: monthTxs.length,
      expenseBreakdown: buildBreakdown(expenseByCat, expense, '#64748b'),
      incomeBreakdown: buildBreakdown(incomeByCat, income, '#059669')
    };
  }

  function expenseOrIncomeAccum(map, key, val) {
    const k = key || 'other';
    const cur = map.get(k) || { total: 0, count: 0 };
    cur.total += val;
    cur.count += 1;
    return cur;
  }

  function computeTrendMonths(transactions, categories, settings, endMonthKey, count = 6) {
    const series = [];
    for (let i = count - 1; i >= 0; i--) {
      const mk = shiftMonthKey(endMonthKey, -i);
      const s = computeMonthSummary(transactions, categories, settings, mk);
      const [y, m] = mk.split('-').map(Number);
      series.push({
        monthKey: mk,
        shortLabel: MONTHS_SHORT_ID[m - 1],
        label: formatMonthLabel(mk),
        year: y,
        income: s.income,
        expense: s.expense,
        netCashflow: s.netCashflow,
        closingBalance: s.closingBalance
      });
    }
    return series;
  }

  function groupTransactionsByDate(transactions) {
    const groups = [];
    const map = new Map();
    for (const tx of transactions) {
      let g = map.get(tx.date);
      if (!g) {
        g = { date: tx.date, label: formatDateHeading(tx.date), items: [], net: 0 };
        map.set(tx.date, g);
        groups.push(g);
      }
      g.items.push(tx);
      g.net += signedImpact(tx);
    }
    groups.sort((a, b) => b.date.localeCompare(a.date));
    return groups;
  }

  function getDefaultDateForMonth(monthKey) {
    const currentMonth = getCurrentMonthKey();
    if (monthKey === currentMonth) return getTodayISO();
    const [y, m] = monthKey.split('-').map(Number);
    const lastDay = new Date(y, m, 0).getDate();
    return `${y}-${pad2(m)}-${pad2(Math.min(lastDay, new Date().getDate()))}`;
  }

  global.KasUtils = {
    MONTHS_ID,
    MONTHS_SHORT_ID,
    DAYS_ID,
    escapeHtml,
    pad2,
    getTodayISO,
    getCurrentMonthKey,
    monthKeyFromDate,
    shiftMonthKey,
    formatMonthLabel,
    formatDateHeading,
    formatShortDate,
    formatNumberID,
    formatRp,
    parseRupiahInput,
    parseSignedRupiahInput,
    generateId,
    signedImpact,
    computeMonthSummary,
    computeTrendMonths,
    groupTransactionsByDate,
    getDefaultDateForMonth
  };
})(typeof window !== 'undefined' ? window : globalThis);
