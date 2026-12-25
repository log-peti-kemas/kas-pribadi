/**
 * KasPribadi - Offline Local Database (IndexedDB + localStorage fallback)
 * 100% private on device, zero server required.
 */
(function (global) {
  'use strict';

  const DB_NAME = 'kas_pribadi_db';
  const DB_VERSION = 1;
  const FALLBACK_KEY = 'kas_pribadi_fallback_v1';

  const DEFAULT_CATEGORIES = [
    { id: 'exp_food', name: 'Makan & Minum', type: 'expense', icon: 'utensils', color: '#f97316', isDefault: true },
    { id: 'exp_transport', name: 'Transportasi', type: 'expense', icon: 'car', color: '#0ea5e9', isDefault: true },
    { id: 'exp_shopping', name: 'Belanja', type: 'expense', icon: 'bag', color: '#ec4899', isDefault: true },
    { id: 'exp_bills', name: 'Tagihan & Utilitas', type: 'expense', icon: 'bolt', color: '#eab308', isDefault: true },
    { id: 'exp_health', name: 'Kesehatan', type: 'expense', icon: 'heart', color: '#ef4444', isDefault: true },
    { id: 'exp_fun', name: 'Hiburan', type: 'expense', icon: 'smile', color: '#8b5cf6', isDefault: true },
    { id: 'exp_edu', name: 'Pendidikan', type: 'expense', icon: 'book', color: '#06b6d4', isDefault: true },
    { id: 'exp_family', name: 'Keluarga & Hadiah', type: 'expense', icon: 'gift', color: '#14b8a6', isDefault: true },
    { id: 'exp_other', name: 'Lainnya', type: 'expense', icon: 'tag', color: '#64748b', isDefault: true },

    { id: 'inc_salary', name: 'Gaji', type: 'income', icon: 'briefcase', color: '#059669', isDefault: true },
    { id: 'inc_freelance', name: 'Usaha & Freelance', type: 'income', icon: 'laptop', color: '#0d9488', isDefault: true },
    { id: 'inc_bonus', name: 'Bonus & THR', type: 'income', icon: 'sparkles', color: '#f59e0b', isDefault: true },
    { id: 'inc_invest', name: 'Investasi', type: 'income', icon: 'trend-up', color: '#2563eb', isDefault: true },
    { id: 'inc_refund', name: 'Pengembalian', type: 'income', icon: 'refresh', color: '#7c3aed', isDefault: true },
    { id: 'inc_other', name: 'Pemasukan Lain', type: 'income', icon: 'coins', color: '#10b981', isDefault: true }
  ];

  function getDefaultSettings() {
    return {
      initialBalance: 0,
      initialBalanceMonth: global.KasUtils.getCurrentMonthKey(),
      monthlyBudget: 0,
      theme: 'system',
      onboarded: false,
      hideBalance: false
    };
  }

  let dbInstance = null;
  let useFallback = false;

  function openDB() {
    if (dbInstance) return Promise.resolve(dbInstance);
    if (useFallback) return Promise.resolve(null);

    if (typeof indexedDB === 'undefined') {
      useFallback = true;
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      let settled = false;
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('transactions')) {
            const txStore = db.createObjectStore('transactions', { keyPath: 'id' });
            txStore.createIndex('month', 'month', { unique: false });
            txStore.createIndex('date', 'date', { unique: false });
            txStore.createIndex('type', 'type', { unique: false });
          }
          if (!db.objectStoreNames.contains('categories')) {
            db.createObjectStore('categories', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('settings')) {
            db.createObjectStore('settings', { keyPath: 'key' });
          }
        };
        req.onsuccess = (e) => {
          if (settled) return;
          settled = true;
          dbInstance = e.target.result;
          resolve(dbInstance);
        };
        req.onerror = () => {
          if (settled) return;
          settled = true;
          useFallback = true;
          resolve(null);
        };
      } catch (err) {
        useFallback = true;
        resolve(null);
      }
    });
  }

  function readFallback() {
    try {
      const raw = localStorage.getItem(FALLBACK_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      transactions: [],
      categories: DEFAULT_CATEGORIES.slice(),
      settings: getDefaultSettings()
    };
  }

  function writeFallback(data) {
    try {
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  function reqToPromise(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function init() {
    const db = await openDB();
    if (!db) {
      const data = readFallback();
      if (!data.categories || data.categories.length === 0) {
        data.categories = DEFAULT_CATEGORIES.slice();
      }
      data.settings = { ...getDefaultSettings(), ...(data.settings || {}) };
      writeFallback(data);
      return;
    }

    const tx = db.transaction(['categories', 'settings'], 'readwrite');
    const catStore = tx.objectStore('categories');
    const existingCats = await reqToPromise(catStore.getAll());
    if (!existingCats || existingCats.length === 0) {
      for (const c of DEFAULT_CATEGORIES) {
        catStore.put(c);
      }
    }

    const setStore = tx.objectStore('settings');
    const existingSettings = await reqToPromise(setStore.getAll());
    const defaults = getDefaultSettings();
    const existingKeys = new Set((existingSettings || []).map(r => r.key));
    for (const [key, value] of Object.entries(defaults)) {
      if (!existingKeys.has(key)) {
        setStore.put({ key, value });
      }
    }

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getAllData() {
    const db = await openDB();
    if (!db) {
      const data = readFallback();
      return {
        transactions: Array.isArray(data.transactions) ? data.transactions : [],
        categories: Array.isArray(data.categories) && data.categories.length ? data.categories : DEFAULT_CATEGORIES.slice(),
        settings: { ...getDefaultSettings(), ...(data.settings || {}) }
      };
    }

    const tx = db.transaction(['transactions', 'categories', 'settings'], 'readonly');
    const [transactions, categories, settingsRows] = await Promise.all([
      reqToPromise(tx.objectStore('transactions').getAll()),
      reqToPromise(tx.objectStore('categories').getAll()),
      reqToPromise(tx.objectStore('settings').getAll())
    ]);

    const settings = getDefaultSettings();
    for (const row of (settingsRows || [])) {
      settings[row.key] = row.value;
    }

    return {
      transactions: transactions || [],
      categories: (categories && categories.length) ? categories : DEFAULT_CATEGORIES.slice(),
      settings
    };
  }

  async function saveTransaction(record) {
    const clean = {
      id: record.id || global.KasUtils.generateId('tx'),
      type: record.type,
      amount: Math.round(Number(record.amount) || 0),
      categoryId: record.categoryId || (record.type === 'adjustment' ? 'adjustment' : (record.type === 'income' ? 'inc_other' : 'exp_other')),
      date: record.date || global.KasUtils.getTodayISO(),
      month: global.KasUtils.monthKeyFromDate(record.date || global.KasUtils.getTodayISO()),
      note: String(record.note || '').trim(),
      createdAt: record.createdAt || Date.now(),
      updatedAt: Date.now()
    };

    const db = await openDB();
    if (!db) {
      const data = readFallback();
      const idx = data.transactions.findIndex(t => t.id === clean.id);
      if (idx >= 0) data.transactions[idx] = clean;
      else data.transactions.push(clean);
      writeFallback(data);
      return clean;
    }

    const tx = db.transaction(['transactions'], 'readwrite');
    tx.objectStore('transactions').put(clean);
    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return clean;
  }

  async function deleteTransaction(id) {
    const db = await openDB();
    if (!db) {
      const data = readFallback();
      data.transactions = data.transactions.filter(t => t.id !== id);
      writeFallback(data);
      return;
    }
    const tx = db.transaction(['transactions'], 'readwrite');
    tx.objectStore('transactions').delete(id);
    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function saveCategory(cat) {
    const clean = {
      id: cat.id || global.KasUtils.generateId('cat'),
      name: String(cat.name || '').trim().slice(0, 40),
      type: cat.type === 'income' ? 'income' : 'expense',
      icon: cat.icon || 'tag',
      color: cat.color || '#2563eb',
      isDefault: Boolean(cat.isDefault)
    };
    const db = await openDB();
    if (!db) {
      const data = readFallback();
      const idx = data.categories.findIndex(c => c.id === clean.id);
      if (idx >= 0) data.categories[idx] = clean;
      else data.categories.push(clean);
      writeFallback(data);
      return clean;
    }
    const tx = db.transaction(['categories'], 'readwrite');
    tx.objectStore('categories').put(clean);
    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return clean;
  }

  async function deleteCategory(id) {
    const db = await openDB();
    if (!db) {
      const data = readFallback();
      data.categories = data.categories.filter(c => c.id !== id);
      writeFallback(data);
      return;
    }
    const tx = db.transaction(['categories'], 'readwrite');
    tx.objectStore('categories').delete(id);
    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function updateSettings(partial) {
    const db = await openDB();
    if (!db) {
      const data = readFallback();
      data.settings = { ...getDefaultSettings(), ...(data.settings || {}), ...partial };
      writeFallback(data);
      return data.settings;
    }
    const tx = db.transaction(['settings'], 'readwrite');
    const store = tx.objectStore('settings');
    for (const [key, value] of Object.entries(partial)) {
      store.put({ key, value });
    }
    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    const all = await getAllData();
    return all.settings;
  }

  async function importBackup(payload, mode = 'replace') {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Format file backup tidak valid.');
    }
    const incomingTxs = Array.isArray(payload.transactions) ? payload.transactions : [];
    const incomingCats = Array.isArray(payload.categories) ? payload.categories : [];
    const incomingSettings = (payload.settings && typeof payload.settings === 'object') ? payload.settings : null;

    const current = await getAllData();
    let finalTxs = [];
    let finalCats = [];
    let finalSettings = { ...current.settings };

    if (mode === 'merge') {
      const txMap = new Map(current.transactions.map(t => [t.id, t]));
      for (const t of incomingTxs) {
        if (t && t.id && t.type && t.date) {
          txMap.set(t.id, { ...t, month: global.KasUtils.monthKeyFromDate(t.date) });
        }
      }
      finalTxs = Array.from(txMap.values());

      const catMap = new Map(current.categories.map(c => [c.id, c]));
      for (const c of incomingCats) {
        if (c && c.id && c.name) catMap.set(c.id, c);
      }
      finalCats = Array.from(catMap.values());
      if (incomingSettings) {
        finalSettings = { ...finalSettings, ...incomingSettings };
      }
    } else {
      finalTxs = incomingTxs
        .filter(t => t && t.type && t.date)
        .map(t => ({
          ...t,
          id: t.id || global.KasUtils.generateId('tx'),
          month: global.KasUtils.monthKeyFromDate(t.date)
        }));
      finalCats = incomingCats.length > 0 ? incomingCats : DEFAULT_CATEGORIES.slice();
      finalSettings = { ...getDefaultSettings(), ...(incomingSettings || {}), onboarded: true };
    }

    const db = await openDB();
    if (!db) {
      writeFallback({ transactions: finalTxs, categories: finalCats, settings: finalSettings });
      return { transactions: finalTxs.length, categories: finalCats.length };
    }

    const tx = db.transaction(['transactions', 'categories', 'settings'], 'readwrite');
    const txStore = tx.objectStore('transactions');
    const catStore = tx.objectStore('categories');
    const setStore = tx.objectStore('settings');

    txStore.clear();
    catStore.clear();
    setStore.clear();

    for (const item of finalTxs) txStore.put(item);
    for (const cat of finalCats) catStore.put(cat);
    for (const [key, value] of Object.entries(finalSettings)) setStore.put({ key, value });

    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    return { transactions: finalTxs.length, categories: finalCats.length };
  }

  async function clearAllData() {
    const defaults = getDefaultSettings();
    const db = await openDB();
    if (!db) {
      writeFallback({
        transactions: [],
        categories: DEFAULT_CATEGORIES.slice(),
        settings: defaults
      });
      return;
    }

    const tx = db.transaction(['transactions', 'categories', 'settings'], 'readwrite');
    tx.objectStore('transactions').clear();
    tx.objectStore('categories').clear();
    tx.objectStore('settings').clear();

    for (const c of DEFAULT_CATEGORIES) tx.objectStore('categories').put(c);
    for (const [key, value] of Object.entries(defaults)) tx.objectStore('settings').put({ key, value });

    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  global.KasDB = {
    DEFAULT_CATEGORIES,
    getDefaultSettings,
    init,
    getAllData,
    saveTransaction,
    deleteTransaction,
    saveCategory,
    deleteCategory,
    updateSettings,
    importBackup,
    clearAllData
  };
})(typeof window !== 'undefined' ? window : globalThis);
