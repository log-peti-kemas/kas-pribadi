/**
 * KasPribadi - Main Application Controller (100% Offline Mobile-First PWA)
 */
(function () {
  'use strict';

  const U = window.KasUtils;
  const DB = window.KasDB;
  const Charts = window.KasCharts;
  const Exporters = window.KasExporters;

  const ICONS = {
    utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
    car: '<path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    gift: '<polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    laptop: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="2" y1="20" x2="22" y2="20"/>',
    sparkles: '<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/>',
    'trend-up': '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/>',
    adjust: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    empty: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="15" x2="15" y2="15"/>'
  };

  const SWATCH_COLORS = [
    '#2563eb', '#0284c7', '#0ea5e9', '#0d9488', '#059669',
    '#6366f1', '#7c3aed', '#ec4899', '#e11d48', '#f97316'
  ];

  const state = {
    tab: 'beranda',
    monthKey: U.getCurrentMonthKey(),
    transactions: [],
    categories: [],
    settings: {},
    historyFilterType: 'all',
    historyFilterCat: 'all',
    historySearch: '',
    reportBreakdownType: 'expense',
    editingTxId: null,
    txType: 'expense',
    txCategoryId: null,
    mpYear: new Date().getFullYear(),
    catMgrType: 'expense',
    newCatColor: SWATCH_COLORS[0],
    deferredInstallPrompt: null,
    lastDeletedTx: null
  };

  const el = (id) => document.getElementById(id);

  function iconSvg(name, cls = 'icon icon-sm') {
    return `<svg class="${cls}" viewBox="0 0 24 24">${ICONS[name] || ICONS.tag}</svg>`;
  }

  function isDarkTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  function applyTheme(themePref) {
    let resolved = themePref;
    if (resolved === 'system' || !resolved) {
      resolved = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
    }
    document.documentElement.setAttribute('data-theme', resolved);
    const meta = el('metaThemeColor');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#070d18' : '#1d4ed8');
    const qIcon = el('themeQuickIcon');
    if (qIcon) {
      qIcon.innerHTML = resolved === 'dark'
        ? '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>'
        : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    }
  }

  function formatMoneyVisible(amount, opts = {}) {
    if (state.settings.hideBalance) return 'Rp ••••••';
    return U.formatRp(amount, opts);
  }

  function getCategory(catId, type) {
    if (type === 'adjustment') {
      return { id: 'adjustment', name: 'Penyesuaian Saldo', icon: 'adjust', color: '#6366f1' };
    }
    return state.categories.find(c => c.id === catId) || {
      id: catId || 'other',
      name: 'Lainnya',
      icon: 'tag',
      color: type === 'income' ? '#059669' : '#64748b'
    };
  }

  function showToast(message, actionLabel = null, onAction = null) {
    const container = el('toastContainer');
    const div = document.createElement('div');
    div.className = 'toast';
    div.innerHTML = `<span>${U.escapeHtml(message)}</span>`;
    if (actionLabel && typeof onAction === 'function') {
      const btn = document.createElement('button');
      btn.className = 'toast-action';
      btn.textContent = actionLabel;
      btn.addEventListener('click', () => {
        onAction();
        div.remove();
      });
      div.appendChild(btn);
    }
    container.appendChild(div);
    setTimeout(() => {
      if (div.parentNode) div.remove();
    }, actionLabel ? 5000 : 2800);
  }

  function openModal(id) {
    el(id).classList.add('open');
  }

  function closeModal(id) {
    el(id).classList.remove('open');
  }

  function confirmDialog({ title, message, buttons }) {
    el('confirmTitle').textContent = title;
    el('confirmMessage').textContent = message;
    const row = el('confirmButtons');
    row.innerHTML = '';
    buttons.forEach(b => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn ${b.cls || 'btn-secondary'}`;
      btn.textContent = b.label;
      btn.addEventListener('click', () => {
        closeModal('modalConfirm');
        if (b.onClick) b.onClick();
      });
      row.appendChild(btn);
    });
    openModal('modalConfirm');
  }

  function attachRupiahMask(inputEl) {
    inputEl.addEventListener('input', () => {
      const raw = inputEl.value.replace(/[^\d]/g, '');
      if (!raw) {
        inputEl.value = '';
        return;
      }
      const num = parseInt(raw, 10);
      inputEl.value = Number.isFinite(num) ? U.formatNumberID(num) : '';
    });
  }

  async function reloadData() {
    const data = await DB.getAllData();
    state.transactions = data.transactions;
    state.categories = data.categories;
    state.settings = data.settings;
    applyTheme(state.settings.theme);
    renderAll();
  }

  function getCurrentSummary() {
    return U.computeMonthSummary(state.transactions, state.categories, state.settings, state.monthKey);
  }

  function renderAll() {
    const summary = getCurrentSummary();
    renderHeader(summary);
    renderBeranda(summary);
    renderRiwayat(summary);
    renderLaporan(summary);
    renderSetelan();
  }

  function renderHeader(summary) {
    el('currentMonthLabel').textContent = summary.label;
    const isCurrent = state.monthKey === U.getCurrentMonthKey();
    const badge = el('currentMonthBadge');
    if (isCurrent) {
      badge.textContent = 'Bulan ini';
      badge.style.display = 'inline-block';
    } else if (state.monthKey < U.getCurrentMonthKey()) {
      badge.textContent = 'Riwayat';
      badge.style.display = 'inline-block';
    } else {
      badge.textContent = 'Mendatang';
      badge.style.display = 'inline-block';
    }

    el('monthBar').style.display = state.tab === 'setelan' ? 'none' : 'flex';
  }

  function renderTxItemHtml(tx) {
    const cat = getCategory(tx.categoryId, tx.type);
    const title = tx.note ? tx.note : cat.name;
    const meta = tx.note ? `${cat.name} • ${U.formatShortDate(tx.date)}` : U.formatShortDate(tx.date);
    let amtText = '';
    if (tx.type === 'income') amtText = `+${formatMoneyVisible(tx.amount)}`;
    else if (tx.type === 'expense') amtText = `-${formatMoneyVisible(Math.abs(tx.amount))}`;
    else amtText = formatMoneyVisible(tx.amount, { signed: true });

    return `
      <button type="button" class="tx-item" data-edit-tx="${U.escapeHtml(tx.id)}">
        <span class="tx-cat-icon" style="background:${U.escapeHtml(cat.color)};">${iconSvg(cat.icon, 'icon icon-sm')}</span>
        <span class="tx-info">
          <span class="tx-title">${U.escapeHtml(title)}</span>
          <span class="tx-meta">${U.escapeHtml(meta)}</span>
        </span>
        <span class="tx-amount num ${tx.type}">${U.escapeHtml(amtText)}</span>
      </button>
    `;
  }

  function renderEmptyHtml(title, desc) {
    return `
      <div class="empty-state">
        <div class="empty-ico">${iconSvg('empty', 'icon')}</div>
        <div class="empty-title">${U.escapeHtml(title)}</div>
        <div class="empty-desc">${U.escapeHtml(desc)}</div>
      </div>
    `;
  }

  function renderBeranda(summary) {
    const bannerSlot = el('setupBannerSlot');
    if (!state.settings.onboarded && state.settings.initialBalance === 0 && state.transactions.length === 0) {
      bannerSlot.innerHTML = `
        <div class="setup-banner">
          <div class="setup-banner-text">
            <div class="setup-banner-title">Mulai dari saldo Anda sekarang</div>
            <div class="setup-banner-desc">Atur saldo awal sekali saja — sisa tiap bulan otomatis tersambung.</div>
          </div>
          <button class="btn btn-primary btn-sm" id="btnBannerSetup">Atur</button>
        </div>
      `;
      const btn = el('btnBannerSetup');
      if (btn) btn.addEventListener('click', openInitialModal);
    } else {
      bannerSlot.innerHTML = '';
    }

    el('heroLabel').textContent = `Saldo Akhir ${summary.label}`;
    el('heroClosingBalance').textContent = formatMoneyVisible(summary.closingBalance);
    el('heroOpeningBalance').textContent = formatMoneyVisible(summary.openingBalance);

    const isHidden = Boolean(state.settings.hideBalance);
    el('eyeLabel').textContent = isHidden ? 'Sembunyi' : 'Tampil';
    el('eyeIcon').innerHTML = isHidden
      ? '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/>'
      : '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';

    const netPill = el('heroNetPill');
    const netText = isHidden
      ? 'Arus kas: •••••'
      : `Arus kas: ${summary.netCashflow >= 0 ? 'Surplus ' : 'Defisit '}${U.formatRp(Math.abs(summary.netCashflow))}`;
    netPill.textContent = netText;
    netPill.className = `hero-pill num ${summary.netCashflow >= 0 ? 'surplus' : 'deficit'}`;

    const adjPill = el('heroAdjustPill');
    if (summary.adjustment !== 0) {
      adjPill.style.display = 'inline-flex';
      adjPill.textContent = `Penyesuaian: ${formatMoneyVisible(summary.adjustment, { signed: true })}`;
    } else {
      adjPill.style.display = 'none';
    }

    el('homeIncome').textContent = formatMoneyVisible(summary.income);
    el('homeExpense').textContent = formatMoneyVisible(summary.expense);
    el('homeIncomeHint').textContent = `${summary.transactions.filter(t => t.type === 'income').length} transaksi masuk`;
    el('homeExpenseHint').textContent = `${summary.transactions.filter(t => t.type === 'expense').length} transaksi keluar`;

    const budgetCard = el('homeBudgetCard');
    if (summary.budget > 0) {
      budgetCard.classList.remove('hidden');
      const pct = Math.round(summary.budgetUsedPercent);
      el('homeBudgetText').textContent = `${pct}%`;
      const fill = el('homeBudgetFill');
      fill.style.width = `${Math.min(100, Math.max(0, summary.budgetUsedPercent))}%`;
      fill.className = 'budget-fill' + (pct >= 100 ? ' danger' : (pct >= 80 ? ' warn' : ''));
      el('homeBudgetUsed').textContent = `Terpakai ${formatMoneyVisible(summary.expense)}`;
      el('homeBudgetRemain').textContent = summary.budgetRemaining >= 0
        ? `Sisa ${formatMoneyVisible(summary.budgetRemaining)}`
        : `Lewat ${formatMoneyVisible(Math.abs(summary.budgetRemaining))}`;
    } else {
      budgetCard.classList.add('hidden');
    }

    el('homeTxCount').textContent = `${summary.transactionCount} catatan di ${summary.label}`;
    const recent = summary.transactions.slice(0, 6);
    if (recent.length === 0) {
      el('homeRecentList').innerHTML = renderEmptyHtml(
        'Belum ada catatan bulan ini',
        'Tekan tombol + di bawah untuk mencatat pemasukan atau pengeluaran pertama Anda.'
      );
    } else {
      el('homeRecentList').innerHTML = `<div class="tx-list">${recent.map(renderTxItemHtml).join('')}</div>`;
    }
  }

  function renderRiwayat(summary) {
    const catChipWrap = el('historyCatChips');
    const usedCatIds = new Set(summary.transactions.map(t => t.categoryId));
    const chips = [{ id: 'all', name: 'Semua Kategori' }];
    state.categories.forEach(c => {
      if (state.historyFilterType === 'all' || c.type === state.historyFilterType) {
        if (usedCatIds.has(c.id)) chips.push(c);
      }
    });
    if (!chips.some(c => c.id === state.historyFilterCat)) state.historyFilterCat = 'all';

    catChipWrap.innerHTML = chips.map(c =>
      `<button type="button" class="chip ${state.historyFilterCat === c.id ? 'active' : ''}" data-catfilter="${U.escapeHtml(c.id)}">${U.escapeHtml(c.name)}</button>`
    ).join('');

    const q = state.historySearch.trim().toLowerCase();
    const filtered = summary.transactions.filter(tx => {
      if (state.historyFilterType !== 'all' && tx.type !== state.historyFilterType) return false;
      if (state.historyFilterCat !== 'all' && tx.categoryId !== state.historyFilterCat) return false;
      if (q) {
        const cat = getCategory(tx.categoryId, tx.type);
        const hay = `${tx.note || ''} ${cat.name} ${tx.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const net = filtered.reduce((acc, t) => acc + U.signedImpact(t), 0);
    el('historyResultInfo').textContent = `${filtered.length} transaksi ditampilkan`;
    el('historyResultNet').textContent = formatMoneyVisible(net, { signed: true });
    el('historyResultNet').style.color = net > 0 ? 'var(--income)' : (net < 0 ? 'var(--expense)' : 'var(--text)');

    const container = el('historyGroupedList');
    if (filtered.length === 0) {
      container.innerHTML = `<div class="card">${renderEmptyHtml('Tidak ada transaksi cocok', 'Ubah kata kunci pencarian atau pilih bulan lain di bagian atas.')}</div>`;
      return;
    }

    const groups = U.groupTransactionsByDate(filtered);
    container.innerHTML = groups.map(g => `
      <div class="tx-group">
        <div class="tx-group-head">
          <span>${U.escapeHtml(g.label)}</span>
          <span class="num">${formatMoneyVisible(g.net, { signed: true })}</span>
        </div>
        <div class="tx-list">${g.items.map(renderTxItemHtml).join('')}</div>
      </div>
    `).join('');
  }

  function renderLaporan(summary) {
    el('reportPeriodLabel').textContent = summary.label;
    const statusBadge = el('reportStatusBadge');
    const isSurplus = summary.netCashflow >= 0;
    statusBadge.textContent = isSurplus ? 'Surplus' : 'Defisit';
    statusBadge.style.background = isSurplus ? 'var(--income-soft)' : 'var(--expense-soft)';
    statusBadge.style.color = isSurplus ? 'var(--income)' : 'var(--expense)';

    const rows = [
      { label: 'Saldo Awal Bulan', val: U.formatRp(summary.openingBalance), color: 'var(--text)' },
      { label: '+ Total Pemasukan', val: U.formatRp(summary.income), color: 'var(--income)' },
      { label: '− Total Pengeluaran', val: U.formatRp(summary.expense), color: 'var(--expense)' },
      { label: 'Arus Kas Bersih', val: U.formatRp(summary.netCashflow, { signed: true }), color: isSurplus ? 'var(--income)' : 'var(--expense)' }
    ];
    if (summary.adjustment !== 0) {
      rows.push({ label: 'Penyesuaian Saldo', val: U.formatRp(summary.adjustment, { signed: true }), color: 'var(--adjust)' });
    }
    el('reportWaterfall').innerHTML = rows.map(r => `
      <div class="summary-row">
        <span class="s-label">${r.label}</span>
        <span class="s-val num" style="color:${r.color};">${state.settings.hideBalance ? 'Rp ••••••' : r.val}</span>
      </div>
    `).join('') + `
      <div class="summary-row total">
        <span class="s-label">Saldo Akhir Bulan</span>
        <span class="s-val num">${formatMoneyVisible(summary.closingBalance)}</span>
      </div>
    `;

    if (state.tab === 'laporan') {
      const series = U.computeTrendMonths(state.transactions, state.categories, state.settings, state.monthKey, 6);
      Charts.renderTrendBarChart(el('trendChartCanvas'), series, isDarkTheme());

      const isExp = state.reportBreakdownType === 'expense';
      const items = isExp ? summary.expenseBreakdown : summary.incomeBreakdown;
      const total = isExp ? summary.expense : summary.income;
      el('donutSubtitle').textContent = isExp ? 'Proporsi pengeluaran bulan ini' : 'Proporsi pemasukan bulan ini';
      Charts.renderDonutChart(el('donutChartCanvas'), items, total, isExp ? 'Pengeluaran' : 'Pemasukan', isDarkTheme());

      const listEl = el('categoryBreakdownList');
      if (items.length === 0) {
        listEl.innerHTML = renderEmptyHtml(
          isExp ? 'Belum ada pengeluaran' : 'Belum ada pemasukan',
          'Grafik akan muncul otomatis setelah ada transaksi bulan ini.'
        );
      } else {
        listEl.innerHTML = items.map(it => `
          <div class="breakdown-item">
            <div class="breakdown-top">
              <span class="breakdown-name">
                <i class="color-dot" style="background:${U.escapeHtml(it.color)};"></i>
                <span>${U.escapeHtml(it.name)}</span>
                <span style="font-size:11px;color:var(--text-muted);font-weight:500;">(${it.count}x)</span>
              </span>
              <span class="num" style="font-weight:700;white-space:nowrap;">
                ${formatMoneyVisible(it.total)} <span style="color:var(--text-muted);font-size:11px;font-weight:600;">• ${it.percent.toFixed(1)}%</span>
              </span>
            </div>
            <div class="breakdown-bar">
              <div class="breakdown-fill" style="width:${it.percent.toFixed(1)}%;background:${U.escapeHtml(it.color)};"></div>
            </div>
          </div>
        `).join('');
      }
    }
  }

  function renderSetelan() {
    el('setInitialBalanceVal').textContent = formatMoneyVisible(state.settings.initialBalance);
    el('setInitialBalanceDesc').textContent = `Mulai ${U.formatMonthLabel(state.settings.initialBalanceMonth)}`;
    el('setBudgetVal').textContent = state.settings.monthlyBudget > 0
      ? formatMoneyVisible(state.settings.monthlyBudget)
      : 'Tidak diatur';
    el('setCatCountDesc').textContent = `${state.categories.length} kategori tersimpan`;
    const themeMap = { system: 'Otomatis', light: 'Terang', dark: 'Gelap' };
    el('setThemeVal').textContent = themeMap[state.settings.theme] || 'Otomatis';
    el('setStorageInfo').textContent = `${state.transactions.length} transaksi tersimpan lokal`;
  }

  function switchTab(tab) {
    state.tab = tab;
    document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
    el(`view-${tab}`).classList.add('active');
    document.querySelectorAll('.nav-item').forEach(n => {
      n.classList.toggle('active', n.dataset.tab === tab);
    });
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderTxCategoryGrid() {
    const cats = state.categories.filter(c => c.type === state.txType);
    if (!cats.some(c => c.id === state.txCategoryId)) {
      state.txCategoryId = cats[0] ? cats[0].id : null;
    }
    el('txCatGrid').innerHTML = cats.map(c => `
      <button type="button" class="cat-pick ${state.txCategoryId === c.id ? 'selected' : ''}" data-pickcat="${U.escapeHtml(c.id)}">
        <span class="cat-pick-ico" style="background:${U.escapeHtml(c.color)};">${iconSvg(c.icon, 'icon icon-sm')}</span>
        <span class="cat-pick-name">${U.escapeHtml(c.name)}</span>
      </button>
    `).join('');
  }

  function openTxModal(opts = {}) {
    const { type = 'expense', tx = null } = opts;
    state.editingTxId = tx ? tx.id : null;

    const isAdjust = tx && tx.type === 'adjustment';
    state.txType = isAdjust ? 'adjustment' : (tx ? tx.type : type);

    el('modalTxTitle').textContent = tx
      ? (isAdjust ? 'Detail Penyesuaian Saldo' : 'Edit Transaksi')
      : 'Catat Transaksi';

    el('txTypeSwitch').classList.toggle('hidden', isAdjust);
    el('txCatField').classList.toggle('hidden', isAdjust);
    el('txPresets').classList.toggle('hidden', isAdjust);
    el('txAdjustNotice').classList.toggle('hidden', !isAdjust);
    el('txAmount').readOnly = isAdjust;
    el('btnDeleteTx').classList.toggle('hidden', !tx);
    el('btnSaveTx').textContent = tx ? 'Perbarui' : 'Simpan';

    if (!isAdjust) {
      document.querySelectorAll('#txTypeSwitch .type-opt').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.txtype === state.txType);
      });
      state.txCategoryId = tx ? tx.categoryId : null;
      renderTxCategoryGrid();
    }

    el('txAmount').value = tx
      ? (isAdjust ? U.formatRp(tx.amount, { signed: true }).replace('Rp ', '') : U.formatNumberID(Math.abs(tx.amount)))
      : '';
    el('txDate').value = tx ? tx.date : U.getDefaultDateForMonth(state.monthKey);
    el('txNote').value = tx ? (tx.note || '') : '';

    openModal('modalTx');
    if (!tx) {
      setTimeout(() => el('txAmount').focus(), 200);
    }
  }

  async function handleSaveTx(e) {
    e.preventDefault();
    const existing = state.editingTxId
      ? state.transactions.find(t => t.id === state.editingTxId)
      : null;

    if (existing && existing.type === 'adjustment') {
      await DB.saveTransaction({
        ...existing,
        date: el('txDate').value || existing.date,
        note: el('txNote').value.trim()
      });
      closeModal('modalTx');
      showToast('Penyesuaian diperbarui');
      await reloadData();
      return;
    }

    const amount = U.parseRupiahInput(el('txAmount').value);
    if (amount <= 0) {
      showToast('Masukkan nominal lebih dari Rp 0');
      el('txAmount').focus();
      return;
    }

    const date = el('txDate').value || U.getTodayISO();
    const record = {
      id: existing ? existing.id : undefined,
      type: state.txType,
      amount,
      categoryId: state.txCategoryId,
      date,
      note: el('txNote').value.trim(),
      createdAt: existing ? existing.createdAt : Date.now()
    };

    await DB.saveTransaction(record);
    state.monthKey = U.monthKeyFromDate(date);
    closeModal('modalTx');
    showToast(existing ? 'Transaksi diperbarui' : 'Transaksi tersimpan');
    await reloadData();
  }

  async function handleDeleteTx() {
    if (!state.editingTxId) return;
    const tx = state.transactions.find(t => t.id === state.editingTxId);
    if (!tx) return;
    await DB.deleteTransaction(tx.id);
    state.lastDeletedTx = tx;
    closeModal('modalTx');
    await reloadData();
    showToast('Transaksi dihapus', 'Urungkan', async () => {
      if (state.lastDeletedTx) {
        await DB.saveTransaction(state.lastDeletedTx);
        state.lastDeletedTx = null;
        await reloadData();
        showToast('Transaksi dipulihkan');
      }
    });
  }

  function openAdjustModal() {
    const summary = getCurrentSummary();
    el('adjCurrentVal').textContent = U.formatRp(summary.closingBalance);
    el('adjustActualInput').value = summary.closingBalance > 0 ? U.formatNumberID(summary.closingBalance) : '';
    el('adjustNote').value = '';
    updateAdjustPreview();
    openModal('modalAdjust');
    setTimeout(() => el('adjustActualInput').focus(), 200);
  }

  function updateAdjustPreview() {
    const summary = getCurrentSummary();
    const raw = el('adjustActualInput').value;
    const actual = raw.trim() === '' ? summary.closingBalance : U.parseRupiahInput(raw);
    const diff = actual - summary.closingBalance;
    const diffEl = el('adjDiffVal');
    diffEl.textContent = U.formatRp(diff, { signed: true });
    diffEl.style.color = diff > 0 ? 'var(--income)' : (diff < 0 ? 'var(--expense)' : 'var(--text-muted)');
  }

  async function handleSaveAdjust(e) {
    e.preventDefault();
    const summary = getCurrentSummary();
    const actual = U.parseRupiahInput(el('adjustActualInput').value);
    const diff = actual - summary.closingBalance;
    if (diff === 0) {
      closeModal('modalAdjust');
      showToast('Saldo sudah sesuai, tidak ada perubahan');
      return;
    }

    await DB.saveTransaction({
      type: 'adjustment',
      amount: diff,
      categoryId: 'adjustment',
      date: U.getDefaultDateForMonth(state.monthKey),
      note: el('adjustNote').value.trim() || 'Koreksi saldo manual'
    });
    closeModal('modalAdjust');
    showToast(`Saldo disesuaikan ${U.formatRp(diff, { signed: true })}`);
    await reloadData();
  }

  function openInitialModal() {
    el('initAmountInput').value = state.settings.initialBalance > 0
      ? U.formatNumberID(state.settings.initialBalance)
      : '';
    el('initMonthInput').value = state.settings.initialBalanceMonth || U.getCurrentMonthKey();
    openModal('modalInitial');
    setTimeout(() => el('initAmountInput').focus(), 200);
  }

  async function handleSaveInitial(e) {
    e.preventDefault();
    const amount = U.parseRupiahInput(el('initAmountInput').value);
    const month = el('initMonthInput').value || U.getCurrentMonthKey();
    await DB.updateSettings({
      initialBalance: amount,
      initialBalanceMonth: month,
      onboarded: true
    });
    closeModal('modalInitial');
    showToast('Saldo awal tersimpan');
    await reloadData();
  }

  function openBudgetModal() {
    el('budgetAmountInput').value = state.settings.monthlyBudget > 0
      ? U.formatNumberID(state.settings.monthlyBudget)
      : '';
    openModal('modalBudget');
  }

  async function handleSaveBudget(e) {
    e.preventDefault();
    const amount = U.parseRupiahInput(el('budgetAmountInput').value);
    await DB.updateSettings({ monthlyBudget: amount });
    closeModal('modalBudget');
    showToast(amount > 0 ? 'Batas anggaran disimpan' : 'Batas anggaran dinonaktifkan');
    await reloadData();
  }

  function openMonthPicker() {
    state.mpYear = parseInt(state.monthKey.split('-')[0], 10);
    renderMonthPickerGrid();
    openModal('modalMonthPicker');
  }

  function renderMonthPickerGrid() {
    el('mpYearLabel').textContent = String(state.mpYear);
    const curMk = U.getCurrentMonthKey();
    el('mpGrid').innerHTML = U.MONTHS_SHORT_ID.map((mName, idx) => {
      const mk = `${state.mpYear}-${U.pad2(idx + 1)}`;
      const cls = ['mp-btn'];
      if (mk === state.monthKey) cls.push('active');
      if (mk === curMk) cls.push('current');
      return `<button type="button" class="${cls.join(' ')}" data-pickmonth="${mk}">${mName}</button>`;
    }).join('');
  }

  function openCategoryManager(defaultType = 'expense') {
    state.catMgrType = defaultType;
    document.querySelectorAll('#catMgrSwitch .type-opt').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.cmtype === state.catMgrType);
    });
    renderColorSwatches();
    renderCatMgrList();
    openModal('modalCategories');
  }

  function renderColorSwatches() {
    el('newCatColors').innerHTML = SWATCH_COLORS.map(c =>
      `<button type="button" class="swatch ${state.newCatColor === c ? 'selected' : ''}" data-swatch="${c}" style="background:${c};" aria-label="Warna ${c}"></button>`
    ).join('');
  }

  function renderCatMgrList() {
    const cats = state.categories.filter(c => c.type === state.catMgrType);
    el('catMgrList').innerHTML = cats.map(c => `
      <div class="cat-mgr-item">
        <span class="tx-cat-icon" style="width:32px;height:32px;border-radius:10px;background:${U.escapeHtml(c.color)};">
          ${iconSvg(c.icon, 'icon icon-sm')}
        </span>
        <span style="flex:1;font-size:13px;font-weight:700;">${U.escapeHtml(c.name)}</span>
        <button type="button" class="sheet-close" data-delcat="${U.escapeHtml(c.id)}" title="Hapus" style="color:var(--expense);">
          ${iconSvg('trash', 'icon icon-sm')}
        </button>
      </div>
    `).join('');
  }

  function bindEvents() {
    window.addEventListener('scroll', () => {
      el('appHeader').classList.toggle('scrolled', window.scrollY > 4);
    }, { passive: true });

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      if (state.tab !== 'laporan') return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => renderLaporan(getCurrentSummary()), 120);
    });

    attachRupiahMask(el('txAmount'));
    attachRupiahMask(el('adjustActualInput'));
    attachRupiahMask(el('initAmountInput'));
    attachRupiahMask(el('budgetAmountInput'));
    el('adjustActualInput').addEventListener('input', updateAdjustPreview);

    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    el('btnFabAdd').addEventListener('click', () => openTxModal({ type: 'expense' }));

    el('btnPrevMonth').addEventListener('click', () => {
      state.monthKey = U.shiftMonthKey(state.monthKey, -1);
      renderAll();
    });
    el('btnNextMonth').addEventListener('click', () => {
      state.monthKey = U.shiftMonthKey(state.monthKey, 1);
      renderAll();
    });
    el('btnOpenMonthPicker').addEventListener('click', openMonthPicker);
    el('mpPrevYear').addEventListener('click', () => { state.mpYear--; renderMonthPickerGrid(); });
    el('mpNextYear').addEventListener('click', () => { state.mpYear++; renderMonthPickerGrid(); });
    el('mpGoToday').addEventListener('click', () => {
      state.monthKey = U.getCurrentMonthKey();
      closeModal('modalMonthPicker');
      renderAll();
    });
    el('mpGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pickmonth]');
      if (!btn) return;
      state.monthKey = btn.dataset.pickmonth;
      closeModal('modalMonthPicker');
      renderAll();
    });

    el('btnThemeQuick').addEventListener('click', async () => {
      const next = isDarkTheme() ? 'light' : 'dark';
      await DB.updateSettings({ theme: next });
      await reloadData();
    });

    el('btnTogglePrivacy').addEventListener('click', async () => {
      await DB.updateSettings({ hideBalance: !state.settings.hideBalance });
      await reloadData();
    });

    el('btnOpenAdjustHero').addEventListener('click', openAdjustModal);
    el('btnQuickIncome').addEventListener('click', () => openTxModal({ type: 'income' }));
    el('btnQuickExpense').addEventListener('click', () => openTxModal({ type: 'expense' }));
    el('btnQuickReport').addEventListener('click', () => {
      const summary = getCurrentSummary();
      const fn = Exporters.exportPDF(summary, state.categories);
      showToast(`PDF diunduh: ${fn}`);
    });
    el('btnSeeAllTx').addEventListener('click', () => switchTab('riwayat'));

    document.body.addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-edit-tx]');
      if (editBtn) {
        const tx = state.transactions.find(t => t.id === editBtn.dataset.editTx);
        if (tx) openTxModal({ tx });
        return;
      }
      const closeBtn = e.target.closest('[data-close-modal]');
      if (closeBtn) {
        closeModal(closeBtn.dataset.closeModal);
      }
    });

    document.querySelectorAll('.modal-backdrop').forEach(bd => {
      bd.addEventListener('click', (e) => {
        if (e.target === bd) bd.classList.remove('open');
      });
    });

    el('txTypeSwitch').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-txtype]');
      if (!btn) return;
      state.txType = btn.dataset.txtype;
      document.querySelectorAll('#txTypeSwitch .type-opt').forEach(b => {
        b.classList.toggle('active', b.dataset.txtype === state.txType);
      });
      renderTxCategoryGrid();
    });
    el('txPresets').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-preset]');
      if (!chip) return;
      el('txAmount').value = U.formatNumberID(Number(chip.dataset.preset));
    });
    el('txCatGrid').addEventListener('click', (e) => {
      const pick = e.target.closest('[data-pickcat]');
      if (!pick) return;
      state.txCategoryId = pick.dataset.pickcat;
      renderTxCategoryGrid();
    });
    el('btnAddCatFromTx').addEventListener('click', () => openCategoryManager(state.txType));
    el('formTx').addEventListener('submit', handleSaveTx);
    el('btnDeleteTx').addEventListener('click', () => {
      confirmDialog({
        title: 'Hapus Transaksi?',
        message: 'Catatan ini akan dihapus dari riwayat dan saldo akan otomatis dihitung ulang.',
        buttons: [
          { label: 'Batal', cls: 'btn-secondary' },
          { label: 'Hapus', cls: 'btn-danger', onClick: handleDeleteTx }
        ]
      });
    });

    el('formAdjust').addEventListener('submit', handleSaveAdjust);
    el('formInitial').addEventListener('submit', handleSaveInitial);
    el('formBudget').addEventListener('submit', handleSaveBudget);

    el('historySearch').addEventListener('input', (e) => {
      state.historySearch = e.target.value;
      renderRiwayat(getCurrentSummary());
    });
    el('historyTypeChips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-type]');
      if (!chip) return;
      state.historyFilterType = chip.dataset.type;
      document.querySelectorAll('#historyTypeChips .chip').forEach(c => {
        c.classList.toggle('active', c.dataset.type === state.historyFilterType);
      });
      renderRiwayat(getCurrentSummary());
    });
    el('historyCatChips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-catfilter]');
      if (!chip) return;
      state.historyFilterCat = chip.dataset.catfilter;
      renderRiwayat(getCurrentSummary());
    });

    document.querySelectorAll('[data-breakdown]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.reportBreakdownType = btn.dataset.breakdown;
        document.querySelectorAll('[data-breakdown]').forEach(b => {
          b.classList.toggle('active', b.dataset.breakdown === state.reportBreakdownType);
        });
        renderLaporan(getCurrentSummary());
      });
    });

    el('btnExportCSV').addEventListener('click', () => {
      const fn = Exporters.exportCSV(getCurrentSummary(), state.categories);
      showToast(`CSV diunduh: ${fn}`);
    });
    el('btnExportXLSX').addEventListener('click', () => {
      const fn = Exporters.exportXLSX(getCurrentSummary(), state.categories);
      showToast(`Excel diunduh: ${fn}`);
    });
    el('btnExportPDF').addEventListener('click', () => {
      const fn = Exporters.exportPDF(getCurrentSummary(), state.categories);
      showToast(`PDF diunduh: ${fn}`);
    });

    el('setInitialBalanceBtn').addEventListener('click', openInitialModal);
    el('setAdjustBalanceBtn').addEventListener('click', openAdjustModal);
    el('setBudgetBtn').addEventListener('click', openBudgetModal);
    el('setCategoriesBtn').addEventListener('click', () => openCategoryManager('expense'));
    el('setThemeBtn').addEventListener('click', async () => {
      const order = ['system', 'light', 'dark'];
      const curIdx = order.indexOf(state.settings.theme || 'system');
      const next = order[(curIdx + 1) % order.length];
      await DB.updateSettings({ theme: next });
      await reloadData();
      showToast(`Tema: ${next === 'system' ? 'Otomatis' : (next === 'light' ? 'Terang' : 'Gelap')}`);
    });

    el('catMgrSwitch').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cmtype]');
      if (!btn) return;
      state.catMgrType = btn.dataset.cmtype;
      document.querySelectorAll('#catMgrSwitch .type-opt').forEach(b => {
        b.classList.toggle('active', b.dataset.cmtype === state.catMgrType);
      });
      renderCatMgrList();
    });
    el('newCatColors').addEventListener('click', (e) => {
      const sw = e.target.closest('[data-swatch]');
      if (!sw) return;
      state.newCatColor = sw.dataset.swatch;
      renderColorSwatches();
    });
    el('catMgrList').addEventListener('click', async (e) => {
      const delBtn = e.target.closest('[data-delcat]');
      if (!delBtn) return;
      const catId = delBtn.dataset.delcat;
      const sameType = state.categories.filter(c => c.type === state.catMgrType);
      if (sameType.length <= 1) {
        showToast('Minimal harus ada 1 kategori tersisa');
        return;
      }
      await DB.deleteCategory(catId);
      await reloadData();
      renderCatMgrList();
      if (el('modalTx').classList.contains('open')) renderTxCategoryGrid();
      showToast('Kategori dihapus');
    });
    el('formNewCat').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = el('newCatName').value.trim();
      if (!name) return;
      const created = await DB.saveCategory({
        name,
        type: state.catMgrType,
        icon: 'tag',
        color: state.newCatColor,
        isDefault: false
      });
      el('newCatName').value = '';
      await reloadData();
      renderCatMgrList();
      if (el('modalTx').classList.contains('open') && state.txType === created.type) {
        state.txCategoryId = created.id;
        renderTxCategoryGrid();
      }
      showToast(`Kategori "${name}" ditambahkan`);
    });

    el('setBackupBtn').addEventListener('click', async () => {
      const all = await DB.getAllData();
      const fn = Exporters.exportJSON(all);
      showToast(`Backup tersimpan: ${fn}`);
    });
    el('setRestoreBtn').addEventListener('click', () => el('restoreFileInput').click());
    el('restoreFileInput').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const text = await file.text();
        const payload = JSON.parse(text);
        const countTx = Array.isArray(payload.transactions) ? payload.transactions.length : 0;
        confirmDialog({
          title: 'Pulihkan Backup?',
          message: `File berisi ${countTx} transaksi. Pilih "Gabungkan" untuk menambah tanpa menghapus data lama, atau "Timpa" untuk mengganti seluruh data.`,
          buttons: [
            { label: 'Batal', cls: 'btn-secondary' },
            {
              label: 'Gabungkan',
              cls: 'btn-secondary',
              onClick: async () => {
                const res = await DB.importBackup(payload, 'merge');
                await reloadData();
                showToast(`Berhasil gabung (${res.transactions} transaksi)`);
              }
            },
            {
              label: 'Timpa',
              cls: 'btn-primary',
              onClick: async () => {
                const res = await DB.importBackup(payload, 'replace');
                await reloadData();
                showToast(`Backup dipulihkan (${res.transactions} transaksi)`);
              }
            }
          ]
        });
      } catch (err) {
        showToast('Gagal membaca file backup JSON');
      }
    });

    el('setResetBtn').addEventListener('click', () => {
      confirmDialog({
        title: 'Hapus Semua Data?',
        message: 'Seluruh transaksi, saldo awal, dan kategori kustom akan dihapus permanen dari perangkat ini. Pastikan Anda sudah membuat backup jika masih diperlukan.',
        buttons: [
          { label: 'Batal', cls: 'btn-secondary' },
          {
            label: 'Hapus Semua',
            cls: 'btn-danger',
            onClick: async () => {
              await DB.clearAllData();
              await reloadData();
              showToast('Semua data telah direset');
            }
          }
        ]
      });
    });

    el('setInstallGuideBtn').addEventListener('click', () => openModal('modalInstall'));
    el('btnInstallHeader').addEventListener('click', () => openModal('modalInstall'));
    el('btnTriggerNativeInstall').addEventListener('click', async () => {
      if (!state.deferredInstallPrompt) return;
      state.deferredInstallPrompt.prompt();
      await state.deferredInstallPrompt.userChoice;
      state.deferredInstallPrompt = null;
      el('btnInstallHeader').style.display = 'none';
      el('btnTriggerNativeInstall').classList.add('hidden');
      closeModal('modalInstall');
    });

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      el('btnInstallHeader').style.display = 'grid';
      el('btnTriggerNativeInstall').classList.remove('hidden');
    });

    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (state.settings.theme === 'system') {
          applyTheme('system');
          if (state.tab === 'laporan') renderLaporan(getCurrentSummary());
        }
      });
    }
  }

  async function bootstrap() {
    await DB.init();
    bindEvents();
    await reloadData();

    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'laporan') switchTab('laporan');
    if (params.get('action') === 'add') openTxModal({ type: 'expense' });

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      try {
        await navigator.serviceWorker.register('./sw.js');
      } catch (_) {}
    }
  }

  bootstrap();
})();
