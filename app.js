// ==================== BORÇ TAKİP APP ====================
const { t, getLocale } = BorcI18n;
const STORAGE_DEBTS = 'borc_takip_debts';
const STORAGE_INCOMES = 'borc_takip_incomes';
const STORAGE_ADJUST = 'borc_takip_adjustments';
const STORAGE_PAYMENTS = 'borc_takip_payments';
const STORAGE_SYNC_META = 'borc_takip_sync_meta';
const STORAGE_STATE = 'borc_takip_state_v5';
const STORAGE_HIDDEN_NAMES = 'borc_takip_hidden_names';
const STORAGE_SYNC_WELCOME = 'borc_takip_sync_welcome_seen';
const DRIVE_FILE_NAME = 'borc-takip-data.json';
let debts = [];
let incomes = [];
let adjustments = [];
let payments = [];
let hiddenNames = [];
let gold = { gram: 0, quarter: 0, prices: { gram: 0, quarter: 0 }, updatedAt: null };
let days = [];
let syncMeta = {};
let storageReadOnly = false;
let restoreLocked = false;
let syncWriteBlocked = false;
let editingDebtId = null;
let editingInstallmentIndex = null;
let selectedMonthContext = null;
let debtReturnMonth = null;
let pendingDebtSave = null;
let currentFilter = 'this-month';
let pendingPay = null;
let savedDebtId = null;
let debtSearchQuery = '';
let monthsViewYear = new Date().getFullYear();
let monthListReturnToNavigator = false;
let savedDebtReturnMonth = null;
let editingDayId = null;
let pendingDebtDirection = 'payable';
let ahlatciGoldCache = null;
let goldFormInitial = null;
let goldDebtMode = false;
let namePickerScope = 'cash';
let editingIncomeId = null;
let pendingIncomeEdit = null;
let pendingIncomeDelete = null;
let debtFormInitial = null;
let incomeFormInitial = null;
let dayFormInitial = null;
let goldPaymentRateMode = 'manual';
let goldSaleRateMode = 'manual';

const MAX_AMOUNTS = {
  TRY: 1000000000,
  USD: 25000000,
  EUR: 25000000,
  GBP: 25000000,
  CHF: 25000000,
  SAR: 100000000,
  AED: 100000000,
  GOLD_GRAM: 100000,
  GOLD_QUARTER: 50000
};
function round2(value) { return Math.round((Number(value) + Number.EPSILON) * 100) / 100; }
function hasMaxTwoDecimals(value) {
  const n = Number(value);
  return Number.isFinite(n) && Math.abs(n * 100 - Math.round(n * 100)) < 1e-7;
}
function hasMaxThreeDecimals(value) {
  const n = Number(value);
  return Number.isFinite(n) && Math.abs(n * 1000 - Math.round(n * 1000)) < 1e-7;
}
function amountLimitForCurrency(code) { return MAX_AMOUNTS[code] || 1000000000; }
function normalizeNameKey(name) { return String(name || '').trim().toLocaleLowerCase(getLocale()); }
function previousMonthKey(monthKey) { return addMonths(monthKey + '-01', -1).substring(0, 7); }

const CURRENCIES = [
  { code: 'TRY', symbol: '₺', label: 'TRY ₺' },
  { code: 'USD', symbol: '$', label: 'USD $' },
  { code: 'EUR', symbol: '€', label: 'EUR €' },
  { code: 'GBP', symbol: '£', label: 'GBP £' },
  { code: 'CHF', symbol: 'Fr', label: 'CHF' },
  { code: 'SAR', symbol: '﷼', label: 'SAR' },
  { code: 'AED', symbol: 'د.إ', label: 'AED' },
  { code: 'GOLD_GRAM', symbol: 'gr', label: 'Altın · Gram' },
  { code: 'GOLD_QUARTER', symbol: 'çeyrek', label: 'Altın · Çeyrek' }
];

const FILTER_THEMES = {
  overdue: {
    card: 'bg-rose-50 rounded-xl p-3 card-shadow text-center border border-rose-100',
    cardActive: 'bg-rose-50 rounded-xl p-3 card-shadow text-center border-2 border-rose-400',
    debt: 'bg-rose-50 rounded-xl p-4 card-shadow fade-in border border-rose-200',
    label: 'text-rose-600'
  },
  today: {
    card: 'bg-amber-50 rounded-xl p-3 card-shadow text-center border border-amber-100',
    cardActive: 'bg-amber-50 rounded-xl p-3 card-shadow text-center border-2 border-amber-400',
    debt: 'bg-amber-50 rounded-xl p-4 card-shadow fade-in border border-amber-200',
    label: 'text-amber-600'
  },
  'this-month': {
    card: 'bg-sky-50 rounded-xl p-3 card-shadow text-center border border-sky-100',
    cardActive: 'bg-sky-50 rounded-xl p-3 card-shadow text-center border-2 border-sky-400',
    debt: 'bg-sky-50 rounded-xl p-4 card-shadow fade-in border border-sky-200',
    label: 'text-sky-600'
  },
  'month-1': {
    card: 'bg-emerald-50 rounded-xl p-3 card-shadow text-center border border-emerald-100',
    cardActive: 'bg-emerald-50 rounded-xl p-3 card-shadow text-center border-2 border-emerald-400',
    debt: 'bg-emerald-50 rounded-xl p-4 card-shadow fade-in border border-emerald-200',
    label: 'text-emerald-700'
  },
  'month-2': {
    card: 'bg-violet-50 rounded-xl p-3 card-shadow text-center border border-violet-100',
    cardActive: 'bg-violet-50 rounded-xl p-3 card-shadow text-center border-2 border-violet-400',
    debt: 'bg-violet-50 rounded-xl p-4 card-shadow fade-in border border-violet-200',
    label: 'text-violet-600'
  },
  'month-3': {
    card: 'bg-fuchsia-50 rounded-xl p-3 card-shadow text-center border border-fuchsia-100',
    cardActive: 'bg-fuchsia-50 rounded-xl p-3 card-shadow text-center border-2 border-fuchsia-400',
    debt: 'bg-fuchsia-50 rounded-xl p-4 card-shadow fade-in border border-fuchsia-200',
    label: 'text-fuchsia-700'
  },
  'month-4': {
    card: 'bg-cyan-50 rounded-xl p-3 card-shadow text-center border border-cyan-100',
    cardActive: 'bg-cyan-50 rounded-xl p-3 card-shadow text-center border-2 border-cyan-400',
    debt: 'bg-cyan-50 rounded-xl p-4 card-shadow fade-in border border-cyan-200',
    label: 'text-cyan-700'
  },
  'month-5': {
    card: 'bg-orange-50 rounded-xl p-3 card-shadow text-center border border-orange-100',
    cardActive: 'bg-orange-50 rounded-xl p-3 card-shadow text-center border-2 border-orange-400',
    debt: 'bg-orange-50 rounded-xl p-4 card-shadow fade-in border border-orange-200',
    label: 'text-orange-700'
  },
  all: {
    card: 'bg-slate-50 rounded-xl p-3 card-shadow text-center border border-slate-100',
    cardActive: 'bg-slate-50 rounded-xl p-3 card-shadow text-center border-2 border-slate-400',
    debt: 'bg-slate-50 rounded-xl p-4 card-shadow fade-in border border-slate-200',
    label: 'text-slate-600'
  }
};
function getTheme(filter) {
  return FILTER_THEMES[filter] || FILTER_THEMES['this-month'];
}
function currencyMeta(code) {
  return CURRENCIES.find(function(c) { return c.code === code; }) || CURRENCIES[0];
}
function formatMoney(amount, currency) {
  currency = currency || 'TRY';
  if (currency === 'GOLD_GRAM') return (Number(amount) || 0).toLocaleString(getLocale(), { maximumFractionDigits: 2 }) + ' gr';
  if (currency === 'GOLD_QUARTER') return (Number(amount) || 0).toLocaleString(getLocale(), { maximumFractionDigits: 2 }) + ' çeyrek';
  try {
    return new Intl.NumberFormat(getLocale(), { style: 'currency', currency: currency, minimumFractionDigits: 2 }).format(amount || 0);
  } catch (e) {
    return currencyMeta(currency).symbol + ' ' + (Number(amount) || 0).toLocaleString(getLocale(), { minimumFractionDigits: 2 });
  }
}
function fillCurrencySelects() {
  ['debt-currency', 'income-currency', 'day-currency'].forEach(function(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const choices = id === 'income-currency' ? CURRENCIES.filter(function(c) { return !isGoldCurrency(c.code); }) : CURRENCIES;
    el.innerHTML = choices.map(function(c) {
      return '<option value="' + c.code + '">' + c.label + '</option>';
    }).join('');
  });
}
function isGoldCurrency(code) { return code === 'GOLD_GRAM' || code === 'GOLD_QUARTER'; }
function isWholeQuarter(value) { return Number.isInteger(Number(value)) && Number(value) >= 0; }
function goldKeyForCurrency(code) { return code === 'GOLD_QUARTER' ? 'quarter' : 'gram'; }
function goldPrice(code) {
  const key = goldKeyForCurrency(code);
  return Number(ahlatciGoldCache && ahlatciGoldCache[key]) || Number(gold.prices && gold.prices[key]) || 0;
}
function approximateTL(amount, code) {
  if (!isGoldCurrency(code) || !goldPrice(code)) return null;
  return Math.round(Number(amount || 0) * goldPrice(code) * 100) / 100;
}
function monthDiff(fromKey, toKey) {
  const a = String(fromKey).split('-').map(Number), b = String(toKey).split('-').map(Number);
  return (b[0] - a[0]) * 12 + b[1] - a[1];
}
function dateForMonthDay(monthKey, day) {
  const p = monthKey.split('-').map(Number);
  const last = new Date(p[0], p[1], 0).getDate();
  return monthKey + '-' + String(Math.min(Math.max(1, Number(day) || 1), last)).padStart(2, '0');
}
function toLocalDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}
function formatDateTR(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T12:00:00');
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(getLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}
function formatCompactDate(dateStr) {
  const date = new Date(dateStr + 'T12:00:00');
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(getLocale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}
function shiftMonth(date, months) {
  const d = new Date(date.getTime());
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return d;
}
function monthKeyFromOffset(offset) {
  const d = shiftMonth(new Date(), offset);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}
function monthNameTR(offset) {
  const d = shiftMonth(new Date(), offset);
  return new Intl.DateTimeFormat(getLocale(), { month: 'long' }).format(d);
}
function todayStr() { return toLocalDateStr(new Date()); }
function addMonths(dateStr, months) {
  const d = new Date(dateStr + 'T12:00:00');
  return toLocalDateStr(shiftMonth(d, months));
}
function isSameMonth(dateStr, ref) {
  if (!ref) ref = new Date();
  const key = ref.getFullYear() + '-' + String(ref.getMonth() + 1).padStart(2, '0');
  return String(dateStr).substring(0, 7) === key;
}
function isMonthOffset(dateStr, offset) {
  return String(dateStr).substring(0, 7) === monthKeyFromOffset(offset);
}
function isOverdue(dateStr) { return dateStr < todayStr(); }
function isToday(dateStr) { return dateStr === todayStr(); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
let toastTimer = null;
function showToast(msg, duration) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('opacity-0');
  t.classList.add('opacity-100');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function() { t.classList.remove('opacity-100'); t.classList.add('opacity-0'); }, duration || 2800);
}
let pendingConfirmation = null;
function renderConfirmation() {
  if (!pendingConfirmation) return;
  const p = pendingConfirmation;
  const income = p.options.tone === 'income';
  document.getElementById('confirm-title').textContent = t(p.options.title || 'Silme onayı');
  document.getElementById('confirm-message').textContent = t(p.source, p.values);
  document.getElementById('confirm-cancel').textContent = t(p.options.cancel || 'İptal');
  document.getElementById('confirm-accept').textContent = t(p.options.accept || 'Sil');
  document.getElementById('confirm-accept').className = 'rounded-xl text-white py-3 px-3 font-semibold ' + (income ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700');
  document.getElementById('confirm-icon').className = 'w-12 h-12 rounded-2xl flex items-center justify-center text-xl mb-4 ' + (income ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600');
  document.getElementById('confirm-panel').className = 'absolute left-5 right-5 top-1/2 -translate-y-1/2 max-w-md mx-auto bg-white rounded-3xl p-6 shadow-2xl border ' + (income ? 'border-emerald-100' : 'border-blue-100');
}
function requestConfirmation(source, values, options) {
  if (pendingConfirmation) return Promise.resolve(false);
  return new Promise(function(resolve) {
    pendingConfirmation = { source: source, values: values, options: options || {}, resolve: resolve, trigger: document.activeElement };
    renderConfirmation();
    document.getElementById('modal-confirm').classList.remove('hidden');
    document.getElementById('confirm-cancel').focus({ preventScroll: true });
  });
}
function resolveConfirmation(accepted) {
  if (!pendingConfirmation) return;
  const p = pendingConfirmation;
  pendingConfirmation = null;
  document.getElementById('modal-confirm').classList.add('hidden');
  if (p.trigger && p.trigger.isConnected && !restoreLocked) p.trigger.focus({ preventScroll: true });
  p.resolve(accepted === true);
}
function escapeHtml(str) {
  if (!str) return '';
  var s = String(str);
  s = s.split('&').join('&' + 'amp;');
  s = s.split('<').join('&' + 'lt;');
  s = s.split('>').join('&' + 'gt;');
  s = s.split('"').join('&' + 'quot;');
  return s;
}
function copyRecords(value) { return JSON.parse(JSON.stringify(value)); }
function normalizeDebtPayments(debt) {
  if (!debt.partials) debt.partials = {};
  if (!debt.installmentOverrides) debt.installmentOverrides = {};
  if (debt.paymentModel !== 1) {
    for (let i = 0; i < (debt.paidInstallments || 0); i++) {
      debt.partials[i] = Math.max(Number(debt.partials[i]) || 0, installmentFullAmount(debt, i));
    }
    debt.paymentModel = 1;
  }
  return debt;
}
function normalizeRecords(data) {
  const result = copyRecords(data);
  result.gold = Object.assign({ gram: 0, quarter: 0, prices: { gram: 0, quarter: 0 }, updatedAt: null }, result.gold || {});
  result.gold.prices = Object.assign({ gram: 0, quarter: 0 }, result.gold.prices || {});
  result.gold.gram = round2(Number(result.gold.gram) || 0);
  result.gold.quarter = Number(result.gold.quarter) || 0;
  result.days = Array.isArray(result.days) ? result.days : [];
  result.days.forEach(function(day) {
    day.paidMonths = day.paidMonths && typeof day.paidMonths === 'object' ? day.paidMonths : {};
    day.receivedMonths = day.receivedMonths && typeof day.receivedMonths === 'object' ? day.receivedMonths : {};
    Object.values(day.paidMonths).forEach(function(entry) {
      if (entry && typeof entry === 'object' && entry.currency === 'GOLD_GRAM' && entry.amount != null) entry.amount = round2(entry.amount);
    });
    Object.values(day.receivedMonths).forEach(function(entry) {
      if (entry && typeof entry === 'object' && (entry.currency === 'GOLD_GRAM' || entry.key === 'gram') && entry.amount != null) entry.amount = round2(entry.amount);
    });
    day.versions = Array.isArray(day.versions) ? day.versions : [];
    day.versions.forEach(function(version) {
      if (!version.currency) version.currency = day.currency || 'GOLD_GRAM';
      if (!version.dueDay) version.dueDay = day.dueDay || 1;
      if (version.currency === 'GOLD_GRAM' && Array.isArray(version.slots)) {
        version.slots.forEach(function(slot) { slot.amount = round2(slot.amount); });
      }
    });
  });
  result.debts.forEach(function(d) {
    if (!d.currency) d.currency = 'TRY';
    if (!d.installmentCount) d.installmentCount = 1;
    if (!d.partials) d.partials = {};
    if (!d.installmentOverrides) d.installmentOverrides = {};
    if (d.currency === 'GOLD_GRAM') {
      if (d.installmentAmount != null) d.installmentAmount = round2(d.installmentAmount);
      if (d.totalAmount != null) d.totalAmount = round2(d.totalAmount);
      Object.keys(d.partials).forEach(function(k) { d.partials[k] = round2(d.partials[k]); });
      Object.values(d.installmentOverrides).forEach(function(o) { if (o && o.amount != null) o.amount = round2(o.amount); });
      if (d.goldCollection && d.goldCollection.amount != null) d.goldCollection.amount = round2(d.goldCollection.amount);
      if (d.goldCollections) Object.values(d.goldCollections).forEach(function(c) { if (c && c.amount != null) c.amount = round2(c.amount); });
    }
    if ((d.paidInstallments || 0) > 0) normalizeDebtPayments(d);
  });
  result.incomes.forEach(function(i) {
    if (!i.currency) i.currency = 'TRY';
    if (!i.type) i.type = 'recurring';
    if (!i.startMonth) i.startMonth = (i.createdAt && String(i.createdAt).substring(0, 7)) || '2020-01';
    if (i.type === 'recurring') {
      i.excludedMonths = Array.isArray(i.excludedMonths) ? i.excludedMonths : [];
      i.versions = Array.isArray(i.versions) ? i.versions : [];
      i.versions = i.versions.filter(function(v) {
        return v && /^\d{4}-\d{2}$/.test(v.effectiveMonth || '') && Number.isFinite(Number(v.amount));
      }).map(function(v) {
        return Object.assign({}, v, { amount: round2(v.amount), currency: v.currency || i.currency || 'TRY' });
      }).sort(function(a, b) { return a.effectiveMonth.localeCompare(b.effectiveMonth); });
    }
  });
  result.payments.forEach(function(p) {
    if ((p.currency === 'GOLD_GRAM') && p.amount != null) p.amount = round2(p.amount);
    if (p.goldUsed && p.goldUsed.key === 'gram') p.goldUsed.amount = round2(p.goldUsed.amount);
  });
  return result;
}
function currentState() {
  return { version: 6, debts: debts, incomes: incomes, adjustments: adjustments, payments: payments, hiddenNames: hiddenNames, gold: gold, days: days, syncMeta: syncMeta };
}
function installState(state) {
  debts = state.debts; incomes = state.incomes; adjustments = state.adjustments;
  payments = state.payments; hiddenNames = state.hiddenNames;
  gold = state.gold || { gram: 0, quarter: 0, prices: { gram: 0, quarter: 0 }, updatedAt: null };
  days = state.days || [];
  syncMeta = state.syncMeta || {};
}
function showStorageProblem() {
  const banner = document.getElementById('storage-warning');
  if (banner) banner.classList.toggle('hidden', !storageReadOnly);
}
function loadData() {
  storageReadOnly = false;
  let snapshot = null;
  try {
    const raw = localStorage.getItem(STORAGE_STATE);
    if (raw !== null) {
      snapshot = JSON.parse(raw);
      if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) throw new Error('Invalid snapshot');
    }
  } catch (error) { storageReadOnly = true; snapshot = {}; }
  const state = {};
  const keys = { debts: STORAGE_DEBTS, incomes: STORAGE_INCOMES, adjustments: STORAGE_ADJUST, payments: STORAGE_PAYMENTS, hiddenNames: STORAGE_HIDDEN_NAMES };
  Object.keys(keys).forEach(function(name) {
    try {
      const records = snapshot ? snapshot[name] : JSON.parse(localStorage.getItem(keys[name]) || '[]');
      const input = { debts: [], incomes: [], adjustments: [], payments: [], hiddenNames: [] };
      input[name] = records;
      if (!Array.isArray(records)) throw new Error('Invalid collection');
      validateBackup(input, true);
      state[name] = records;
    } catch (error) { state[name] = []; storageReadOnly = true; }
  });
  state.gold = snapshot && snapshot.gold ? snapshot.gold : { gram: 0, quarter: 0, prices: { gram: 0, quarter: 0 }, updatedAt: null };
  state.days = snapshot && Array.isArray(snapshot.days) ? snapshot.days : [];
  try {
    state.syncMeta = (snapshot ? snapshot.syncMeta : JSON.parse(localStorage.getItem(STORAGE_SYNC_META) || '{}')) || {};
    if (typeof state.syncMeta !== 'object' || Array.isArray(state.syncMeta)) throw new Error('Invalid sync metadata');
  } catch (error) { state.syncMeta = {}; storageReadOnly = true; }
  if (!storageReadOnly) {
    try { validateBackup(state); } catch (error) { storageReadOnly = true; }
  }
  installState(normalizeRecords(state));
  showStorageProblem();
}
function canChangeRecords() {
  if (restoreLocked) { showToast(t('Kayıtların yükleniyor…')); return false; }
  if (syncWriteBlocked) { showToast(t('Eşitleme bilgisi kaydedilemedi. Şimdi eşitle ile yeniden deneyin.')); return false; }
  if (storageReadOnly) { showToast(t('Bazı kayıtlar okunamadı. Mevcut veriler korundu. Yedekten geri yükleyin.')); return false; }
  return true;
}
function persistState(state, replaceDamaged) {
  if (storageReadOnly && !replaceDamaged) { showStorageProblem(); return false; }
  try {
    // One atomic write commits debts, income, payments and sync metadata together.
    localStorage.setItem(STORAGE_STATE, JSON.stringify(state));
  } catch (error) {
    showToast(t('Kayıt alanı dolu veya kullanılamıyor. Kaydedilemedi.'), 5200);
    return false;
  }
  installState(state);
  storageReadOnly = false;
  showStorageProblem();
  // Remove legacy keys only after the replacement snapshot has been saved.
  [STORAGE_DEBTS, STORAGE_INCOMES, STORAGE_ADJUST, STORAGE_PAYMENTS, STORAGE_HIDDEN_NAMES, STORAGE_SYNC_META].forEach(function(key) {
    try { localStorage.removeItem(key); } catch (error) { /* The committed snapshot remains authoritative. */ }
  });
  updateSyncUI();
  return true;
}
function queueSync() {
  const meta = getSyncMeta();
  if (!meta.signedIn || meta.paused || storageReadOnly) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(function() { syncNow(false); }, 1200);
}
function commitData(changes, options) {
  options = options || {};
  if (!options.fromSync && !options.replaceDamaged && !canChangeRecords()) return false;
  const state = Object.assign({}, currentState(), changes);
  try { validateBackup(state); } catch (error) { showToast(t('Eksik bilgi')); return false; }
  state.syncMeta = Object.assign({}, syncMeta, options.syncMeta || {});
  if (options.dirty !== false) {
    state.syncMeta.dirty = true;
    state.syncMeta.revision = (syncMeta.revision || 0) + 1;
    state.syncMeta.updatedAt = new Date().toISOString();
  }
  if (!persistState(state, options.replaceDamaged)) return false;
  if (options.dirty !== false) queueSync();
  return true;
}
function installmentFullAmount(debt, index) {
  const override = debt.installmentOverrides && debt.installmentOverrides[index];
  return override && override.amount != null ? Number(override.amount) : Number(debt.installmentAmount ?? debt.totalAmount ?? 0);
}
function installmentRemaining(debt, index) {
  if (debt.paymentModel !== 1 && index < (debt.paidInstallments || 0)) return 0;
  const full = installmentFullAmount(debt, index);
  const paid = (debt.partials && Number(debt.partials[index])) || 0;
  return Math.max(0, Math.round((full - paid) * 100) / 100);
}
function dayVersionForMonth(day, monthKey) {
  return (day.versions || []).filter(function(v) { return v.effectiveMonth <= monthKey; })
    .sort(function(a, b) { return b.effectiveMonth.localeCompare(a.effectiveMonth); })[0] || null;
}
function dayScheduleLastMonth(day) {
  const versions = (day.versions || []).filter(function(v) {
    return v && Array.isArray(v.slots) && v.slots.length && /^\d{4}-\d{2}$/.test(v.effectiveMonth || '');
  }).slice().sort(function(a, b) { return a.effectiveMonth.localeCompare(b.effectiveMonth); });
  const latest = versions[versions.length - 1];
  return latest ? addMonths(latest.effectiveMonth + '-01', latest.slots.length - 1).substring(0, 7) : null;
}
function latestProcessedDayMonth(day) {
  const keys = Object.keys(day.paidMonths || {}).concat(Object.keys(day.receivedMonths || {})).filter(function(k) { return /^\d{4}-\d{2}$/.test(k); });
  return keys.length ? keys.sort().pop() : null;
}
function dayPaidAmount(day, monthKey, fullAmount) {
  const record = day.paidMonths && day.paidMonths[monthKey];
  if (!record) return 0;
  if (record === true) return Number(fullAmount) || 0;
  return Math.max(0, Number(record.amount) || 0);
}
function getDayMonthInfo(day, monthKey) {
  if (monthDiff(day.startMonth, monthKey) < 0) return null;
  const version = dayVersionForMonth(day, monthKey);
  if (!version || !Array.isArray(version.slots) || !version.slots.length) return null;
  const localOffset = monthDiff(version.effectiveMonth, monthKey);
  if (localOffset < 0 || localOffset >= version.slots.length) return null;
  const recipient = version.slots[localOffset];
  const mine = version.slots.filter(function(s) { return s.isMine; });
  // All "Gün bende" slots belong to the same household/cash pool.
  // Household shares pay together when somebody else has the turn, but never pay each other.
  const outgoing = recipient.isMine ? 0 : mine.reduce(function(sum, s) { return sum + Number(s.amount || 0); }, 0);
  const incoming = recipient.isMine ? version.slots.reduce(function(sum, s) { return sum + (s.isMine ? 0 : Number(s.amount || 0)); }, 0) : 0;
  return {
    offset: monthDiff(day.startMonth, monthKey),
    localOffset: localOffset,
    version: version,
    recipient: recipient,
    outgoing: Math.round(outgoing * 100) / 100,
    incoming: Math.round(incoming * 100) / 100,
    currency: version.currency || day.currency || 'GOLD_GRAM',
    dueDay: Number(version.dueDay || day.dueDay || 1)
  };
}
function getDayInstallments() {
  const result = [];
  days.forEach(function(day) {
    const lastMonth = dayScheduleLastMonth(day);
    if (!lastMonth) return;
    const totalMonths = monthDiff(day.startMonth, lastMonth) + 1;
    for (let i = 0; i < totalMonths; i++) {
      const monthKey = addMonths(day.startMonth + '-01', i).substring(0, 7);
      const info = getDayMonthInfo(day, monthKey);
      if (!info || info.outgoing <= 0) continue;
      const paid = Math.min(info.outgoing, dayPaidAmount(day, monthKey, info.outgoing));
      const remaining = Math.max(0, Math.round((info.outgoing - paid) * 100) / 100);
      if (remaining <= 0) continue;
      result.push({
        debtId: 'day_' + day.id + '_' + monthKey.replace('-', ''), dayId: day.id, isDay: true, monthKey: monthKey,
        name: day.name + ' · ' + (info.recipient.isMine ? t('Gün bende') : info.recipient.name), amount: remaining,
        fullAmount: info.outgoing, partialPaid: paid, dueDate: dateForMonthDay(monthKey, info.dueDay),
        installmentLabel: (i + 1) + '/' + totalMonths, installmentIndex: i, currency: info.currency
      });
    }
  });
  return result;
}
function getActiveInstallments() {
  const result = getDayInstallments();
  debts.forEach(function(debt) {
    if (debt.direction === 'receivable') return;
    const paidCount = debt.paidInstallments || 0;
    const count = debt.installmentCount || 1;
    const currency = debt.currency || 'TRY';
    for (let i = paidCount; i < count; i++) {
      const override = debt.installmentOverrides && debt.installmentOverrides[i];
      const remaining = installmentRemaining(debt, i);
      if (remaining <= 0) continue;
      result.push({
        debtId: debt.id,
        name: debt.name,
        amount: remaining,
        fullAmount: installmentFullAmount(debt, i),
        partialPaid: (debt.partials && Number(debt.partials[i])) || 0,
        dueDate: (override && override.dueDate) || addMonths(debt.startDate, i),
        installmentLabel: (i + 1) + '/' + count,
        installmentIndex: i,
        isRecurring: !!debt.recurring,
        currency: currency,
        totalAmount: debt.totalAmount || ((debt.installmentAmount || 0) * count),
        remaining: count - paidCount
      });
    }
  });
  return result;
}
function calcSummaries() {
  const totals = { overdue: {}, today: {}, thisMonth: {}, next1: {}, next2: {}, next3: {}, next4: {}, next5: {}, total: {} };
  getActiveInstallments().forEach(function(item) {
    const originalCurrency = item.currency;
    const goldTL = isGoldCurrency(originalCurrency) ? approximateTL(item.amount, originalCurrency) : null;
    const currency = goldTL !== null ? 'TRY' : originalCurrency;
    const amount = goldTL !== null ? goldTL : item.amount;
    const add = function(map) { map[currency] = (map[currency] || 0) + amount; };
    add(totals.total);
    if (isOverdue(item.dueDate)) add(totals.overdue);
    if (isToday(item.dueDate)) add(totals.today);
    if (isSameMonth(item.dueDate)) add(totals.thisMonth);
    for (let offset = 1; offset <= 5; offset++) {
      if (isMonthOffset(item.dueDate, offset)) add(totals['next' + offset]);
    }
  });
  return totals;
}
const RATE_SOURCE = 'https://api.frankfurter.dev/v2/rates?base=TRY&quotes=USD,EUR,GBP,CHF,SAR,AED';
const RATE_INTERVAL = 12 * 60 * 60 * 1000;
let rateCache = null;
let rateLoading = false;
let lastRateAttempt = 0;
function useTL() { return localStorage.getItem('borc_takip_convert_try') === '1'; }
function totalInTL(map) {
  if (!useTL() || !rateCache) return null;
  let total = 0;
  let converted = false;
  for (const [code, amount] of Object.entries(map)) {
    if (code === 'TRY') { total += amount; continue; }
    if (isGoldCurrency(code)) {
      const price = goldPrice(code);
      if (!price) return null;
      total += amount * price;
      converted = true;
      continue;
    }
    const rate = rateCache.rates[code];
    if (!Number.isFinite(rate) || rate <= 0) return null;
    total += amount / rate;
    converted = true;
  }
  return converted ? total : null;
}
function formatTotals(map) {
  const converted = totalInTL(map);
  if (converted !== null) return '≈ ' + formatMoney(converted, 'TRY');
  return Object.keys(map).sort().map(function(code) {
    return formatMoney(map[code], code);
  }).join(' · ') || formatMoney(0, 'TRY');
}
function updateRateInfo() {
  document.getElementById('convert-try').checked = useTL();
}
async function refreshRates() {
  const now = Date.now();
  if (!useTL() || !navigator.onLine || rateLoading || now - (rateCache?.fetchedAt || 0) < RATE_INTERVAL || now - lastRateAttempt < 60000) return;
  rateLoading = true;
  lastRateAttempt = now;
  try {
    const response = await fetch(RATE_SOURCE);
    if (!response.ok) return;
    const rows = await response.json();
    const rates = {};
    const dates = [];
    rows.forEach(function(row) {
      if (row.base === 'TRY' && Number.isFinite(row.rate) && row.rate > 0 && /^\d{4}-\d{2}-\d{2}$/.test(row.date)) {
        rates[row.quote] = row.rate;
        dates.push(row.date);
      }
    });
    if (!dates.length) return;
    rateCache = { rates: rates, date: dates.sort()[0], fetchedAt: now };
    localStorage.setItem('borc_takip_rate_cache', JSON.stringify(rateCache));
    updateRateInfo();
    renderAll();
  } catch (error) { console.log('rates', error); }
  finally { rateLoading = false; }
}
const AHLATCI_RATE_URL = 'https://ahlatcidoviz.com.tr/kr.aspx';
const GOLD_RATE_INTERVAL = 10 * 60 * 1000;
const QUARTER_PURE_GRAMS = 1.75 * 22 / 24;
async function refreshGoldRates(force) {
  if (!navigator.onLine || !force && ahlatciGoldCache && Date.now() - Number(ahlatciGoldCache.fetchedAt || 0) < GOLD_RATE_INTERVAL) return;
  try {
    let html = '';
    const nativeHttp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorHttp;
    if (nativeHttp && nativeHttp.get) {
      const response = await nativeHttp.get({ url: AHLATCI_RATE_URL, connectTimeout: 10000, readTimeout: 10000 });
      html = typeof response.data === 'string' ? response.data : JSON.stringify(response.data || '');
    } else {
      const response = await fetch(AHLATCI_RATE_URL);
      if (!response.ok) throw new Error('Ahlatcı yanıtı: ' + response.status);
      html = await response.text();
    }
    const match = html.match(/<th[^>]*>\s*XAU\s*<\/th>\s*<td>\s*([\d.]+)\s*<\/td>\s*<td>\s*([\d.]+)\s*<\/td>/i);
    if (!match) throw new Error('Ahlatcı XAU kuru bulunamadı');
    const buy = Number(match[1]), sell = Number(match[2]);
    if (!Number.isFinite(buy) || !Number.isFinite(sell) || buy <= 0 || sell <= 0) throw new Error('Ahlatcı kuru geçersiz');
    ahlatciGoldCache = { gram: sell, gramBuy: buy, quarter: sell * QUARTER_PURE_GRAMS, quarterBuy: buy * QUARTER_PURE_GRAMS, fetchedAt: Date.now(), source: 'Ahlatcı Döviz' };
    localStorage.setItem('borc_takip_ahlatci_gold_cache', JSON.stringify(ahlatciGoldCache));
    renderAll();
  } catch (error) { console.log('gold rates', error); renderGold(); }
}
function setTLConversion(enabled) {
  localStorage.setItem('borc_takip_convert_try', enabled ? '1' : '0');
  updateRateInfo();
  renderAll();
  refreshRates();
}
function getFilterMonthOffset(filter) {
  if (filter && filter.indexOf('month-') === 0) {
    const n = parseInt(filter.slice(6), 10);
    return isNaN(n) ? 0 : n;
  }
  return 0;
}
function balanceMonthName(filter) {
  return monthNameTR(getFilterMonthOffset(filter));
}
function getMonthKeyForOffset(offset) {
  return monthKeyFromOffset(offset);
}
function incomeAppliesToMonth(inc, monthKey) {
  if (!inc) return false;
  const type = inc.type || 'recurring';
  if (type === 'once') {
    const key = (inc.date || inc.startMonth || '').substring(0, 7);
    return key === monthKey;
  }
  const start = inc.startMonth || (inc.createdAt && String(inc.createdAt).substring(0, 7)) || '2020-01';
  if (start > monthKey) return false;
  if (inc.endMonth && monthKey > inc.endMonth) return false;
  if (Array.isArray(inc.excludedMonths) && inc.excludedMonths.includes(monthKey)) return false;
  return true;
}
function incomeStateForMonth(inc, monthKey) {
  let amount = Number(inc && inc.amount) || 0;
  let currency = (inc && inc.currency) || 'TRY';
  if (!inc || (inc.type || 'recurring') !== 'recurring') return { amount: round2(amount), currency: currency };
  (inc.versions || []).filter(function(v) { return v.effectiveMonth <= monthKey; })
    .sort(function(a, b) { return a.effectiveMonth.localeCompare(b.effectiveMonth); })
    .forEach(function(v) {
      amount = Number(v.amount);
      currency = v.currency || currency;
    });
  return { amount: round2(amount), currency: currency };
}
function incomeAmountForMonth(inc, monthKey) {
  return incomeStateForMonth(inc, monthKey).amount;
}
function selectedIncomeMonthKey() {
  return getMonthKeyForOffset(getFilterMonthOffset(currentFilter));
}
function getEffectiveIncomeByCurrency(monthKey) {
  const map = {};
  incomes.forEach(function(inc) {
    if (!incomeAppliesToMonth(inc, monthKey)) return;
    const state = incomeStateForMonth(inc, monthKey);
    map[state.currency] = round2((map[state.currency] || 0) + state.amount);
  });
  adjustments.forEach(function(adj) {
    if (adj.monthKey !== monthKey) return;
    const c = adj.currency || 'TRY';
    map[c] = round2((map[c] || 0) - (Number(adj.amount) || 0));
  });
  return map;
}
function getDebtByCurrencyForOffset(offset) {
  const map = {};
  getActiveInstallments().forEach(function(item) {
    let match = false;
    if (offset === 0) match = isSameMonth(item.dueDate);
    else match = isMonthOffset(item.dueDate, offset);
    if (!match) return;
    const tl = isGoldCurrency(item.currency) ? approximateTL(item.amount, item.currency) : null;
    const c = tl !== null ? 'TRY' : (item.currency || 'TRY');
    map[c] = (map[c] || 0) + (tl !== null ? tl : item.amount);
  });
  return map;
}
function renderBalance() {
  const offset = getFilterMonthOffset(currentFilter);
  const monthName = balanceMonthName(currentFilter);
  const monthKey = getMonthKeyForOffset(offset);
  let incomeMap = getEffectiveIncomeByCurrency(monthKey);
  let debtMap = getDebtByCurrencyForOffset(offset);
  const combined = Object.assign({}, incomeMap, debtMap);
  const converted = totalInTL(combined) !== null;
  if (converted) {
    incomeMap = { TRY: totalInTL(incomeMap) ?? incomeMap.TRY ?? 0 };
    debtMap = { TRY: totalInTL(debtMap) ?? debtMap.TRY ?? 0 };
  }
  const currencies = {};
  Object.keys(incomeMap).forEach(function(c) { currencies[c] = true; });
  Object.keys(debtMap).forEach(function(c) { currencies[c] = true; });
  const codes = Object.keys(currencies);
  const banner = document.getElementById('balance-banner');
  const lines = document.getElementById('balance-lines');
  const sub = document.getElementById('balance-sub');
  const icon = document.getElementById('balance-icon');
  const monthEl = document.getElementById('balance-month');
  if (codes.length === 0) codes.push('TRY');
  let anyActivity = false;
  codes.forEach(function(c) {
    if ((incomeMap[c] || 0) !== 0 || (debtMap[c] || 0) !== 0) anyActivity = true;
  });
  banner.classList.remove('hidden');
  if (monthEl) monthEl.textContent = monthName;
  lines.innerHTML = '';
  let overallPositive = true;
  codes.sort().forEach(function(c) {
    const inc = incomeMap[c] || 0;
    const deb = debtMap[c] || 0;
    if (inc === 0 && deb === 0) return;
    const bal = inc - deb;
    if (bal < 0) overallPositive = false;
    const p = document.createElement('p');
    p.className = 'text-xl font-bold mt-0.5';
    p.textContent = (converted ? '≈ ' : '') + t(bal >= 0 ? '{amount} artı' : '{amount} eksi', { amount: formatMoney(Math.abs(bal), c) });
    lines.appendChild(p);
  });
  if (overallPositive) {
    banner.className = 'balance-slide min-w-full snap-center rounded-2xl p-4 text-white fade-in bg-gradient-to-r from-emerald-500 to-green-600';
    icon.innerHTML = '<i class="fas fa-arrow-up"></i>';
  } else {
    banner.className = 'balance-slide min-w-full snap-center rounded-2xl p-4 text-white fade-in bg-gradient-to-r from-rose-500 to-red-600';
    icon.innerHTML = '<i class="fas fa-arrow-down"></i>';
  }
  const parts = codes.map(function(c) {
    const inc = incomeMap[c] || 0;
    const deb = debtMap[c] || 0;
    if (inc === 0 && deb === 0) return null;
    return t('{income} gelir / {debt} borç', { income: formatMoney(inc, c), debt: formatMoney(deb, c) });
  }).filter(Boolean);
  sub.textContent = monthName + ': ' + parts.join(' · ');
}
function renderSummaries() {
  const s = calcSummaries();
  const setTxt = function(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setTxt('sum-overdue', formatTotals(s.overdue));
  setTxt('sum-today', formatTotals(s.today));
  setTxt('lbl-this-month', monthNameTR(0));
  setTxt('sum-this-month', formatTotals(s.thisMonth));
  setTxt('lbl-month-1', monthNameTR(1));
  setTxt('sum-month-1', formatTotals(s.next1));
  setTxt('lbl-month-2', monthNameTR(2));
  setTxt('sum-month-2', formatTotals(s.next2));
  setTxt('lbl-month-3', monthNameTR(3));
  setTxt('sum-month-3', formatTotals(s.next3));
  setTxt('lbl-month-4', monthNameTR(4));
  setTxt('sum-month-4', formatTotals(s.next4));
  setTxt('lbl-month-5', monthNameTR(5));
  setTxt('sum-month-5', formatTotals(s.next5));
  setTxt('sum-total', formatTotals(s.total));
  const cards = document.querySelectorAll('#summary-grid > div');
  for (let i = 0; i < cards.length; i++) {
    const f = cards[i].getAttribute('data-filter');
    cards[i].style.cursor = 'pointer';
    const th = getTheme(f);
    cards[i].className = (f === currentFilter)
      ? th.cardActive + ' opacity-100 shadow-lg -translate-y-0.5 transition-all duration-200'
      : th.card + ' opacity-50 transition-all duration-200';
  }
}
function renderIncomes() {
  const list = document.getElementById('income-list');
  const empty = document.getElementById('income-empty');
  list.innerHTML = '';
  const monthKey = selectedIncomeMonthKey();
  const visible = incomes.filter(function(inc) { return incomeAppliesToMonth(inc, monthKey); });
  const dayReceipts = days.map(function(day) {
    return { day: day, info: getDayMonthInfo(day, monthKey) };
  }).filter(function(row) { return row.info && row.info.incoming > 0; });
  if (visible.length === 0 && dayReceipts.length === 0) { empty.classList.remove('hidden'); return; }
  empty.classList.add('hidden');
  visible.forEach(function(inc) {
    const state = incomeStateForMonth(inc, monthKey);
    const cur = state.currency;
    const type = inc.type || 'recurring';
    const effectiveAmount = state.amount;
    const isGoldSale = inc.source === 'gold_sale';
    const sub = isGoldSale
      ? t('Altın bozdurma · {gold}', { gold: formatMoney(inc.goldSale.amount, inc.goldSale.key === 'quarter' ? 'GOLD_QUARTER' : 'GOLD_GRAM') })
      : (type === 'once'
        ? t('Tek seferlik · {date}', { date: formatCompactDate(inc.date || (inc.startMonth + '-01')) })
        : t('Düzenli · her ay · {currency}', { currency: cur }));
    const el = document.createElement('div');
    el.className = 'income-card bg-white rounded-xl p-3.5 card-shadow fade-in';
    const editButton = isGoldSale ? '' : '<button type="button" onclick="editIncome(\'' + inc.id + '\')" class="text-gray-400 hover:text-blue-600" aria-label="' + t('Geliri düzenle') + '" title="' + t('Düzenle') + '"><i class="fas fa-pen text-sm" aria-hidden="true"></i></button>';
    el.innerHTML = '<div class="income-icon w-10 h-10 rounded-full ' + (isGoldSale ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-600') + ' flex items-center justify-center"><i class="fas ' + (isGoldSale ? 'fa-coins' : 'fa-wallet') + '" aria-hidden="true"></i></div><p class="income-name font-medium text-gray-900">' + escapeHtml(inc.name) + '</p><span class="income-amount font-semibold text-emerald-600">' + formatMoney(effectiveAmount, cur) + '</span><p class="income-meta text-xs text-gray-500">' + sub + '</p><div class="income-actions">' + editButton + '<button type="button" onclick="deleteIncome(\'' + inc.id + '\')" class="text-gray-400 hover:text-red-600" aria-label="' + t('Geliri sil') + '" title="' + t('Sil') + '"><i class="fas fa-trash-alt text-sm" aria-hidden="true"></i></button></div>';
    list.appendChild(el);
  });
  dayReceipts.forEach(function(row) {
    const day = row.day, info = row.info;
    const receipt = day.receivedMonths && day.receivedMonths[monthKey];
    const canReceive = monthKey <= todayStr().substring(0, 7);
    let action = '<span class="text-xs text-gray-400">' + t('{month} ayında alınacak', { month: monthTitleFromKey(monthKey) }) + '</span>';
    if (receipt) action = '<div class="text-right"><span class="text-xs font-semibold text-emerald-700"><i class="fas fa-check mr-1"></i>' + t('Altınlar alındı') + '</span><button type="button" onclick="undoDayReceipt(\'' + day.id + '\', \'' + monthKey + '\')" class="block ml-auto mt-1 text-xs text-gray-500 underline">' + t('Geri al') + '</button></div>';
    else if (canReceive) action = '<button type="button" onclick="receiveDay(\'' + day.id + '\', \'' + monthKey + '\')" class="rounded-lg bg-amber-500 text-white px-3 py-2 text-xs font-semibold">' + t('Altınları aldım') + '</button>';
    const el = document.createElement('div');
    el.className = 'bg-amber-50 rounded-xl p-3.5 card-shadow fade-in border border-amber-100';
    const receiptCurrency = (receipt && receipt.currency) || info.currency || day.currency;
    el.innerHTML = '<div class="flex items-center gap-3"><div class="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0"><i class="fas fa-people-group" aria-hidden="true"></i></div><div class="min-w-0 flex-1"><p class="font-medium text-gray-900 truncate">' + escapeHtml(day.name) + ' · ' + t('Gün bende') + '</p><p class="font-semibold text-amber-700">' + formatMoney(receipt ? receipt.amount : info.incoming, receiptCurrency) + '</p><p class="text-xs text-gray-500">' + t('Altın tahsilatı · TL toplamına eklenmez') + '</p></div><div class="shrink-0">' + action + '</div></div>';
    list.appendChild(el);
  });
}

function setupBalanceCarousel() {
  const carousel = document.getElementById('balance-carousel');
  const balanceDot = document.getElementById('balance-dot');
  const goldDot = document.getElementById('gold-dot');
  if (!carousel || !balanceDot || !goldDot) return;
  const updateDots = function() {
    const onGold = carousel.scrollLeft > ((carousel.clientWidth || 1) / 2);
    balanceDot.classList.toggle('active', !onGold);
    goldDot.classList.toggle('active', onGold);
  };
  carousel.scrollLeft = 0;
  updateDots();
  carousel.addEventListener('scroll', updateDots, { passive: true });
}
function renderGold() {
  const summary = formatMoney(gold.gram, 'GOLD_GRAM') + ' · ' + formatMoney(gold.quarter, 'GOLD_QUARTER');
  const slide = document.getElementById('gold-slide-total');
  if (slide) slide.textContent = summary;
  const hub = document.getElementById('gold-hub-total');
  if (hub) hub.textContent = summary;
  const info = document.getElementById('gold-rate-info');
  if (info) info.textContent = ahlatciGoldCache
    ? t('Ahlatcı · Gram {gram} · {time}', { gram: formatMoney(ahlatciGoldCache.gram, 'TRY'), time: new Date(ahlatciGoldCache.fetchedAt).toLocaleTimeString(getLocale(), { hour: '2-digit', minute: '2-digit' }) })
    : t('Ahlatcı kuru alınamadı; son kayıtlı değer kullanılıyor.');
  renderGoldReceivables();
}
function readGoldDraft() {
  return {
    gram: Number(document.getElementById('gold-gram').value) || 0,
    quarter: Number(document.getElementById('gold-quarter').value) || 0
  };
}
function goldDraftChanged() {
  if (!goldFormInitial) return false;
  const draft = readGoldDraft();
  return Math.abs(draft.gram - goldFormInitial.gram) > 0.005 || draft.quarter !== goldFormInitial.quarter;
}
function openGoldModal() {
  document.getElementById('gold-gram').value = gold.gram || '';
  document.getElementById('gold-quarter').value = gold.quarter || '';
  goldFormInitial = { gram: Number(gold.gram) || 0, quarter: Number(gold.quarter) || 0 };
  renderGold(); renderDays();
  document.getElementById('modal-gold').classList.remove('hidden');
  refreshGoldRates(true);
}
async function closeGoldModal(force) {
  if (!force && goldDraftChanged()) {
    const save = await requestConfirmation('Birikim miktarını değiştirdiniz. Değişiklikler kaydedilsin mi?', {}, { title: 'Kaydedilmemiş değişiklik', accept: 'Kaydet', cancel: 'Kaydetme', tone: 'income' });
    if (save) {
      if (!saveGoldDraft()) return;
    }
  }
  document.getElementById('modal-gold').classList.add('hidden');
  goldFormInitial = null;
}
function saveGoldDraft() {
  const next = { gram: Number(document.getElementById('gold-gram').value) || 0, quarter: Number(document.getElementById('gold-quarter').value) || 0, prices: { gram: goldPrice('GOLD_GRAM'), quarter: goldPrice('GOLD_QUARTER') }, updatedAt: new Date().toISOString() };
  if ([next.gram, next.quarter, next.prices.gram, next.prices.quarter].some(function(v) { return v < 0; }) || !isWholeQuarter(next.quarter)) { showToast(t('Çeyrek altın tam adet olmalı')); return false; }
  if (!hasMaxTwoDecimals(next.gram)) { showToast(t('Gram altın en fazla 2 ondalık basamak içerebilir')); return false; }
  if (next.gram > MAX_AMOUNTS.GOLD_GRAM || next.quarter > MAX_AMOUNTS.GOLD_QUARTER) { showToast(t('Altın miktarı izin verilen sınırı aşıyor')); return false; }
  next.gram = round2(next.gram);
  if (!commitData({ gold: next })) return false;
  goldFormInitial = { gram: next.gram, quarter: next.quarter };
  renderAll();
  showToast(t('Altınlarım güncellendi'));
  return true;
}
function saveGold(event) {
  event.preventDefault();
  if (!saveGoldDraft()) return;
  closeGoldModal(true);
}
function updateGoldDebtForm() {
  if (!goldDebtMode) return;
  const select = document.getElementById('debt-currency');
  const isQuarter = select.value === 'GOLD_QUARTER';
  const amount = document.getElementById('debt-total');
  const label = document.getElementById('debt-amount-label');
  const hint = document.getElementById('debt-amount-hint');
  const icon = document.getElementById('gold-debt-type-icon');
  const typeText = document.getElementById('gold-debt-type-text');
  if (label) label.textContent = isQuarter ? t('Miktar (çeyrek)') : t('Miktar (gram)');
  if (hint) hint.textContent = t('— her taksit');
  amount.placeholder = isQuarter ? 'Örn: 3' : 'Örn: 2,50';
  amount.step = isQuarter ? '1' : '0.01';
  amount.min = isQuarter ? '1' : '0.01';
  amount.max = String(amountLimitForCurrency(select.value));
  if (icon) icon.className = isQuarter ? 'fas fa-coins text-2xl' : 'fas fa-cube text-2xl';
  if (typeText) typeText.textContent = isQuarter ? t('Çeyrek altın') : t('Gram altın');
}
async function openGoldDebt(direction) {
  await closeGoldModal();
  pendingDebtDirection = direction === 'receivable' ? 'receivable' : 'payable';
  openDebtModal(null, null, selectedFilterMonthKey());
  goldDebtMode = true;
  namePickerScope = 'gold';
  document.getElementById('debt-modal-title').textContent = t(pendingDebtDirection === 'receivable' ? 'Altın Alacağı Ekle' : 'Altın Borcu Ekle');
  document.getElementById('debt-panel').classList.remove('bg-[#f6f9ff]');
  document.getElementById('debt-panel').classList.add('bg-[#fffaf0]');
  document.getElementById('debt-header').classList.remove('bg-[#f6f9ff]', 'border-blue-100');
  document.getElementById('debt-header').classList.add('bg-[#fffaf0]', 'border-amber-100');
  document.getElementById('gold-debt-visual').classList.remove('hidden');
  const select = document.getElementById('debt-currency');
  select.innerHTML = CURRENCIES.filter(function(c) { return isGoldCurrency(c.code); }).map(function(c) { return '<option value="' + c.code + '">' + c.label + '</option>'; }).join('');
  select.value = 'GOLD_GRAM';
  select.onchange = updateGoldDebtForm;
  document.getElementById('debt-name').placeholder = pendingDebtDirection === 'receivable' ? 'Örn: Ayşe, Mehmet...' : 'Örn: Kuyumcu, Ali...';
  updateGoldDebtForm();
  debtFormInitial = readDebtFormSnapshot();
}
async function openDayFromGold() {
  await closeGoldModal();
  openDayModal();
}
function renderGoldReceivables() {
  const list = document.getElementById('gold-receivables'), wrap = document.getElementById('gold-receivables-wrap');
  if (!list || !wrap) return;
  const rows = [];
  debts.filter(function(d) { return d.direction === 'receivable' && isGoldCurrency(d.currency); }).forEach(function(debt) {
    if (debt.goldCollection) {
      rows.push({ debt: debt, legacy: true, collection: debt.goldCollection, index: -1 });
      return;
    }
    const count = debt.installmentCount || 1;
    for (let i = 0; i < count; i++) {
      const dueDate = (debt.installmentOverrides && debt.installmentOverrides[i] && debt.installmentOverrides[i].dueDate) || addMonths(debt.startDate, i);
      const collection = debt.goldCollections && debt.goldCollections[i];
      const remaining = installmentRemaining(debt, i);
      if (remaining > 0 || collection) rows.push({ debt: debt, index: i, dueDate: dueDate, remaining: remaining, collection: collection || null });
    }
  });
  wrap.classList.toggle('hidden', !rows.length);
  list.innerHTML = '';
  rows.forEach(function(rowData) {
    const debt = rowData.debt;
    const row = document.createElement('div');
    const dueText = rowData.dueDate ? monthTitleFromKey(rowData.dueDate.substring(0, 7)) : '';
    if (rowData.legacy) {
      row.className = 'rounded-xl bg-emerald-50 border border-emerald-100 p-3 flex items-center justify-between gap-2';
      row.innerHTML = '<div class="min-w-0"><p class="font-semibold truncate">' + escapeHtml(debt.name) + '</p><p class="text-xs text-emerald-700"><i class="fas fa-check mr-1"></i>' + t('Tahsil edildi: {amount}', { amount: formatMoney(rowData.collection.amount, debt.currency) }) + '</p></div><button onclick="undoGoldReceivable(\'' + debt.id + '\', -1)" class="text-xs text-gray-500 underline px-2 py-2">' + t('Geri al') + '</button>';
      list.appendChild(row);
      return;
    }
    if (rowData.collection) {
      row.className = 'rounded-xl bg-emerald-50 border border-emerald-100 p-3 flex items-center justify-between gap-2';
      const cc = rowData.collection.currency || debt.currency;
      row.innerHTML = '<div class="min-w-0"><p class="font-semibold truncate">' + escapeHtml(debt.name) + '</p><p class="text-xs text-gray-500">' + escapeHtml(dueText) + '</p><p class="text-xs text-emerald-700"><i class="fas fa-check mr-1"></i>' + t('Tahsil edildi: {amount}', { amount: formatMoney(rowData.collection.amount, cc) }) + '</p></div><button onclick="undoGoldReceivable(\'' + debt.id + '\', ' + rowData.index + ')" class="text-xs text-gray-500 underline px-2 py-2">' + t('Geri al') + '</button>';
    } else {
      row.className = 'rounded-xl bg-white border border-emerald-100 p-3 flex items-center justify-between gap-2';
      row.innerHTML = '<div class="min-w-0"><p class="font-semibold truncate">' + escapeHtml(debt.name) + '</p><p class="text-xs text-gray-500">' + escapeHtml(dueText) + ' · ' + formatMoney(rowData.remaining, debt.currency) + '</p></div><button onclick="collectGoldReceivable(\'' + debt.id + '\', ' + rowData.index + ')" class="text-xs bg-emerald-100 text-emerald-700 rounded-lg px-3 py-2 font-semibold">' + t('Tahsil et') + '</button>';
    }
    list.appendChild(row);
  });
}
async function collectGoldReceivable(id, installmentIndex) {
  if (!canChangeRecords()) return;
  const original = debts.find(function(d) { return d.id === id && d.direction === 'receivable'; });
  if (!original || !isGoldCurrency(original.currency)) return;
  const debt = normalizeDebtPayments(copyRecords(original));
  const idx = Number.isInteger(installmentIndex) ? installmentIndex : 0;
  if (idx < 0 || idx >= (debt.installmentCount || 1)) return;
  const amount = installmentRemaining(debt, idx);
  if (!(amount > 0)) return;
  const dueDate = (debt.installmentOverrides && debt.installmentOverrides[idx] && debt.installmentOverrides[idx].dueDate) || addMonths(debt.startDate, idx);
  if (!(await requestConfirmation('“{name}” için {amount} altınlarına eklensin mi?', { name: debt.name, amount: formatMoney(amount, debt.currency) }, { title: 'Altın alacağını tahsil et', accept: 'Altınları aldım', tone: 'income' })) || !canChangeRecords()) return;
  debt.goldCollections = debt.goldCollections || {};
  const previousPartial = Number(debt.partials && debt.partials[idx]) || 0;
  debt.partials[idx] = installmentFullAmount(debt, idx);
  recomputePaidInstallments(debt);
  const key = goldKeyForCurrency(debt.currency);
  debt.goldCollections[idx] = { amount: amount, key: key, currency: debt.currency, dueDate: dueDate, receivedAt: new Date().toISOString(), previousPartial: previousPartial };
  const nextGold = copyRecords(gold);
  nextGold[key] = Math.round((Number(nextGold[key]) + amount) * 100) / 100;
  if (!commitData({ debts: debts.map(function(d) { return d.id === id ? debt : d; }), gold: nextGold })) return;
  renderAll(); showToast(t('Altın alacağı birikime eklendi'));
}
async function undoGoldReceivable(id, installmentIndex) {
  if (!canChangeRecords()) return;
  const original = debts.find(function(d) { return d.id === id && d.direction === 'receivable'; });
  if (!original) return;
  if (installmentIndex === -1 && original.goldCollection) {
    const collection = original.goldCollection;
    if (Number(gold[collection.key] || 0) < Number(collection.amount || 0)) { showToast(t('Geri almak için Altınlarımda yeterli miktar yok')); return; }
    if (!(await requestConfirmation('“{name}” tahsilatı geri alınsın mı? Eklenen {amount} Altınlarım bölümünden düşer.', { name: original.name, amount: formatMoney(collection.amount, collection.currency || original.currency) }, { title: 'Tahsilatı geri al', accept: 'Geri al' })) || !canChangeRecords()) return;
    const debt = copyRecords(original);
    debt.paidInstallments = collection.previousPaidInstallments || 0;
    debt.partials = copyRecords(collection.previousPartials || {});
    delete debt.goldCollection;
    const nextGold = copyRecords(gold);
    nextGold[collection.key] = Math.round((Number(nextGold[collection.key]) - Number(collection.amount)) * 100) / 100;
    if (!commitData({ debts: debts.map(function(d) { return d.id === id ? debt : d; }), gold: nextGold })) return;
    renderAll(); showToast(t('Tahsilat geri alındı')); return;
  }
  const idx = Number.isInteger(installmentIndex) ? installmentIndex : 0;
  const collection = original.goldCollections && original.goldCollections[idx];
  if (!collection) return;
  if (Number(gold[collection.key] || 0) < Number(collection.amount || 0)) { showToast(t('Geri almak için Altınlarımda yeterli miktar yok')); return; }
  if (!(await requestConfirmation('“{name}” tahsilatı geri alınsın mı? Eklenen {amount} Altınlarım bölümünden düşer.', { name: original.name, amount: formatMoney(collection.amount, collection.currency || original.currency) }, { title: 'Tahsilatı geri al', accept: 'Geri al' })) || !canChangeRecords()) return;
  const debt = copyRecords(original);
  debt.partials = debt.partials || {};
  if (Number(collection.previousPartial || 0) > 0) debt.partials[idx] = Number(collection.previousPartial);
  else delete debt.partials[idx];
  debt.goldCollections = debt.goldCollections || {};
  delete debt.goldCollections[idx];
  recomputePaidInstallments(debt);
  const nextGold = copyRecords(gold);
  nextGold[collection.key] = Math.round((Number(nextGold[collection.key]) - Number(collection.amount)) * 100) / 100;
  if (!commitData({ debts: debts.map(function(d) { return d.id === id ? debt : d; }), gold: nextGold })) return;
  renderAll(); showToast(t('Tahsilat geri alındı'));
}
function renderDays() {
  const list = document.getElementById('gold-days-list'), wrap = document.getElementById('gold-days-wrap');
  if (!list) return;
  list.innerHTML = '';
  wrap.classList.toggle('hidden', !days.length);
  if (!days.length) return;
  const selectedKey = getMonthKeyForOffset(getFilterMonthOffset(currentFilter));
  const ordered = days.slice().sort(function(a, b) {
    const ad = dayScheduleLastMonth(a), bd = dayScheduleLastMonth(b);
    const ac = ad && selectedKey > ad, bc = bd && selectedKey > bd;
    return Number(ac) - Number(bc) || String(a.name).localeCompare(String(b.name), getLocale());
  });
  ordered.forEach(function(day) {
    const info = getDayMonthInfo(day, selectedKey);
    const lastMonth = dayScheduleLastMonth(day);
    const completed = !!lastMonth && selectedKey > lastMonth;
    const card = document.createElement('div');
    card.className = 'rounded-xl bg-white p-3 border border-orange-100' + (completed ? ' opacity-70' : '');
    let body = '';
    if (completed) {
      body = '<p class="text-xs text-emerald-700 mt-1"><i class="fas fa-check mr-1"></i>' + t('Tamamlandı') + '</p>';
    } else if (!info) {
      body = '<p class="text-xs text-gray-500 mt-1">' + t('Bu ay için sıra yok') + '</p>';
    } else {
      const received = day.receivedMonths && day.receivedMonths[selectedKey];
      const receiptStatus = info.incoming > 0 ? '<p class="text-sm text-emerald-700">' + t('Alınacak: {amount}', { amount: formatMoney(info.incoming, info.currency) }) + (received ? ' · ' + t('Alındı') : '') + '</p>' : '';
      const paid = dayPaidAmount(day, selectedKey, info.outgoing);
      body = '<p class="text-xs text-gray-500 mt-1">' + t('Sıra: {name}', { name: info.recipient.isMine ? t('Gün bende') : info.recipient.name }) + '</p><p class="text-sm text-amber-700 mt-2">' + t('Bu ay ödenecek: {amount}', { amount: formatMoney(Math.max(0, info.outgoing - paid), info.currency) }) + '</p>' + receiptStatus;
    }
    card.innerHTML = '<div class="flex justify-between gap-3"><div class="min-w-0"><p class="font-semibold truncate">' + escapeHtml(day.name) + '</p>' + body + '</div><div class="flex items-start gap-2 shrink-0"><button onclick="openDayModal(\'' + day.id + '\')" class="text-xs text-amber-700">' + t('Günü düzenle') + '</button><button onclick="deleteDay(\'' + day.id + '\')" class="text-xs text-gray-400 hover:text-red-500" aria-label="' + t('Sil') + '"><i class="fas fa-trash-alt"></i></button></div></div>';
    list.appendChild(card);
  });
}
function setDaySlotCount() {
  const wrap = document.getElementById('day-slots');
  const count = Math.max(2, Math.min(24, Number(document.getElementById('day-count').value) || 2));
  const existing = Array.from(wrap.querySelectorAll ? wrap.querySelectorAll('[data-day-slot]') : []);
  const values = existing.map(function(row) { return { name: row.querySelector('.day-slot-name').value, amount: row.querySelector('.day-slot-amount').value, mine: row.querySelector('.day-slot-mine').checked }; });
  wrap.innerHTML = '';
  for (let i = 0; i < count; i++) addDaySlotRow(values[i] || { name: '', amount: '', mine: false }, i);
}
function addDaySlotRow(value, index) {
  const row = document.createElement('div');
  row.dataset.daySlot = '1'; row.className = 'rounded-xl border border-amber-100 bg-amber-50 p-3';
  row.innerHTML = '<p class="text-xs font-semibold text-amber-700 mb-2">' + t('{number}. sıra', { number: index + 1 }) + '</p><div class="grid grid-cols-[1fr_110px] gap-2"><input class="day-slot-name border rounded-lg px-3 py-2" placeholder="' + t('Kişi adı') + '"><input class="day-slot-amount border rounded-lg px-3 py-2" type="number" min="0.01" step="0.01" placeholder="' + t('Miktar') + '"></div><label class="flex items-center gap-2 mt-2 text-sm"><input class="day-slot-mine" type="checkbox"> ' + t('Bu sıra benim (Gün bende)') + '</label>';
  row.querySelector('.day-slot-name').value = value.name || '';
  row.querySelector('.day-slot-amount').value = value.amount || '';
  row.querySelector('.day-slot-mine').checked = !!value.mine;
  document.getElementById('day-slots').appendChild(row);
}
function daySlotsForEffectiveMonth(day, effective) {
  if (!day) return [{}, {}];
  const info = getDayMonthInfo(day, effective);
  const version = info ? info.version : (dayVersionForMonth(day, effective) || day.versions[day.versions.length - 1]);
  if (!version || !Array.isArray(version.slots) || !version.slots.length) return [{}, {}];
  const shift = info ? info.localOffset : 0;
  return version.slots.slice(shift).concat(version.slots.slice(0, shift));
}
function loadDaySlotsForEffectiveMonth(day, effective) {
  const slots = daySlotsForEffectiveMonth(day, effective);
  document.getElementById('day-count').value = slots.length;
  const wrap = document.getElementById('day-slots');
  wrap.innerHTML = '';
  slots.forEach(function(s, i) { addDaySlotRow({ name: s.name, amount: s.amount, mine: s.isMine }, i); });
}
function openDayModal(id) {
  editingDayId = id || null;
  fillCurrencySelects();
  const day = id && days.find(function(d) { return d.id === id; });
  const currencySelect = document.getElementById('day-currency');
  currencySelect.innerHTML = CURRENCIES.filter(function(c) { return isGoldCurrency(c.code); }).map(function(c) { return '<option value="' + c.code + '">' + c.label + '</option>'; }).join('');
  document.getElementById('day-modal-title').textContent = t(day ? 'Günü düzenle' : 'Yeni Gün Ekle');
  document.getElementById('day-name').value = day ? day.name : '';
  const startInput = document.getElementById('day-start');
  startInput.value = day ? day.startMonth : todayStr().substring(0, 7);
  startInput.disabled = !!day;
  startInput.title = day ? t('Başlangıç ayı geçmiş sıraları korumak için değiştirilemez') : '';
  document.getElementById('day-due-day').value = day ? day.dueDay : new Date().getDate();
  document.getElementById('day-effective-wrap').classList.toggle('hidden', !day);
  const effectiveInput = document.getElementById('day-effective');
  let effective = todayStr().substring(0, 7);
  if (day) {
    const latest = latestProcessedDayMonth(day);
    if (latest && effective <= latest) effective = addMonths(latest + '-01', 1).substring(0, 7);
    if (effective < day.startMonth) effective = day.startMonth;
    effectiveInput.value = effective;
    effectiveInput.min = latest ? addMonths(latest + '-01', 1).substring(0, 7) : day.startMonth;
    const version = dayVersionForMonth(day, effective) || day.versions[day.versions.length - 1];
    currencySelect.value = (version && version.currency) || day.currency || 'GOLD_GRAM';
    document.getElementById('day-due-day').value = (version && version.dueDay) || day.dueDay;
    loadDaySlotsForEffectiveMonth(day, effective);
    effectiveInput.onchange = function() {
      const key = this.value;
      if (!/^\d{4}-\d{2}$/.test(key)) return;
      const v = dayVersionForMonth(day, key);
      if (v) {
        currencySelect.value = v.currency || day.currency || 'GOLD_GRAM';
        document.getElementById('day-due-day').value = v.dueDay || day.dueDay;
      }
      loadDaySlotsForEffectiveMonth(day, key);
    };
  } else {
    currencySelect.value = 'GOLD_GRAM';
    effectiveInput.value = '';
    effectiveInput.min = '';
    effectiveInput.onchange = null;
    document.getElementById('day-count').value = 2;
    const wrap = document.getElementById('day-slots'); wrap.innerHTML = '';
    addDaySlotRow({}, 0); addDaySlotRow({}, 1);
  }
  document.getElementById('modal-day').classList.remove('hidden');
  dayFormInitial = readDayFormSnapshot();
}
function readDayFormSnapshot() {
  return JSON.stringify({
    name: document.getElementById('day-name').value,
    start: document.getElementById('day-start').value,
    due: document.getElementById('day-due-day').value,
    currency: document.getElementById('day-currency').value,
    count: document.getElementById('day-count').value,
    effective: document.getElementById('day-effective').value,
    slots: Array.from(document.querySelectorAll('#day-slots [data-day-slot]')).map(function(row) {
      return { name: row.querySelector('.day-slot-name').value, amount: row.querySelector('.day-slot-amount').value, mine: row.querySelector('.day-slot-mine').checked };
    })
  });
}
async function closeDayModal(force) {
  if (!force && dayFormInitial !== null && readDayFormSnapshot() !== dayFormInitial) {
    const save = await requestConfirmation('Gün bilgilerinde kaydedilmemiş değişiklikler var. Kaydetmek istiyor musunuz?', {}, { title: 'Kaydedilmemiş değişiklik', accept: 'Kaydet', cancel: 'Kaydetme' });
    if (save) { saveDay({ preventDefault: function() {} }); return false; }
  }
  document.getElementById('modal-day').classList.add('hidden');
  document.getElementById('day-start').disabled = false;
  editingDayId = null;
  dayFormInitial = null;
  return true;
}
function saveDay(event) {
  event.preventDefault();
  if (!canChangeRecords()) return;
  const rows = Array.from(document.getElementById('day-slots').querySelectorAll('[data-day-slot]'));
  const slots = rows.map(function(row) {
    const mine = row.querySelector('.day-slot-mine').checked;
    return { id: uid(), name: row.querySelector('.day-slot-name').value.trim() || (mine ? t('Gün bende') : ''), amount: Number(row.querySelector('.day-slot-amount').value), isMine: mine };
  });
  const name = document.getElementById('day-name').value.trim();
  const startMonth = document.getElementById('day-start').value;
  const dueDay = Number(document.getElementById('day-due-day').value);
  const currency = document.getElementById('day-currency').value;
  const badQuarter = currency === 'GOLD_QUARTER' && slots.some(function(s) { return !isWholeQuarter(s.amount) || s.amount < 1; });
  const badPrecision = currency === 'GOLD_GRAM' && slots.some(function(s) { return !hasMaxTwoDecimals(s.amount); });
  const badLimit = slots.some(function(s) { return Number(s.amount) > amountLimitForCurrency(currency); });
  if (!name || !/^\d{4}-\d{2}$/.test(startMonth) || dueDay < 1 || dueDay > 31 || !isGoldCurrency(currency) || slots.length < 2
    || slots.some(function(s) { return !s.name || !Number.isFinite(s.amount) || s.amount <= 0; }) || badQuarter || badPrecision || badLimit || !slots.some(function(s) { return s.isMine; })) {
    showToast(t(badQuarter ? 'Çeyrek altın miktarı tam adet olmalı' : (badPrecision ? 'Gram altın en fazla 2 ondalık basamak içerebilir' : (badLimit ? 'Altın miktarı izin verilen sınırı aşıyor' : 'Tüm sıraları doldurun ve en az bir "Gün bende" seçin')))); return;
  }
  slots.forEach(function(slot) { if (currency === 'GOLD_GRAM') slot.amount = round2(slot.amount); });
  const next = copyRecords(days);
  const wasEditing = !!editingDayId;
  if (editingDayId) {
    const day = next.find(function(d) { return d.id === editingDayId; });
    const effective = document.getElementById('day-effective').value;
    if (!day || !/^\d{4}-\d{2}$/.test(effective)) return;
    const latest = latestProcessedDayMonth(day);
    if (latest && effective <= latest) {
      showToast(t('Ödeme veya tahsilat yapılan aylar değiştirilemez. Değişikliği sonraki aydan başlatın.')); return;
    }
    if (effective < day.startMonth) { showToast(t('Değişiklik başlangıç ayından önce olamaz')); return; }
    day.name = name;
    day.versions = day.versions.filter(function(v) { return v.effectiveMonth !== effective; });
    day.versions.push({ effectiveMonth: effective, slots: slots, currency: currency, dueDay: dueDay });
    day.versions.sort(function(a, b) { return a.effectiveMonth.localeCompare(b.effectiveMonth); });
    const first = day.versions[0];
    day.currency = first.currency || day.currency;
    day.dueDay = Number(first.dueDay || day.dueDay);
  } else {
    next.push({ id: uid(), name: name, startMonth: startMonth, dueDay: dueDay, currency: currency, versions: [{ effectiveMonth: startMonth, slots: slots, currency: currency, dueDay: dueDay }], paidMonths: {}, receivedMonths: {}, createdAt: new Date().toISOString() });
  }
  if (!commitData({ days: next })) return;
  closeDayModal(true); renderAll(); scheduleDueNotifications(); showToast(t(wasEditing ? 'Gün güncellendi' : 'Gün eklendi'));
}
async function deleteDay(dayId) {
  if (!canChangeRecords()) return;
  const day = days.find(function(d) { return d.id === dayId; });
  if (!day) return;
  const hasTransactions = Object.keys(day.paidMonths || {}).length || Object.keys(day.receivedMonths || {}).length || payments.some(function(p) { return p.dayId === dayId; });
  if (hasTransactions) { showToast(t('Bu günde ödeme veya tahsilat var. Önce işlemleri geri alın.')); return; }
  if (!(await requestConfirmation('“{name}” günü silinsin mi?', { name: day.name }, { title: 'Günü sil', accept: 'Sil' })) || !canChangeRecords()) return;
  if (!commitData({ days: days.filter(function(d) { return d.id !== dayId; }) })) return;
  renderAll(); showToast(t('Gün silindi'));
}
async function receiveDay(dayId, monthKey) {
  const day = days.find(function(d) { return d.id === dayId; }), info = day && getDayMonthInfo(day, monthKey);
  if (!day || !info || info.incoming <= 0 || (day.receivedMonths && day.receivedMonths[monthKey])) return;
  if (!(await requestConfirmation('“{name}” için {amount} Altınlarım bölümüne eklensin mi? TL toplamına eklenmez.', { name: day.name, amount: formatMoney(info.incoming, info.currency) }, { title: 'Altınları aldım', accept: 'Evet, ekle', tone: 'income' })) || !canChangeRecords()) return;
  const nextDays = copyRecords(days), nextDay = nextDays.find(function(d) { return d.id === dayId; });
  const key = goldKeyForCurrency(info.currency);
  nextDay.receivedMonths = nextDay.receivedMonths || {};
  nextDay.receivedMonths[monthKey] = { receivedAt: new Date().toISOString(), amount: info.incoming, currency: info.currency, key: key };
  const nextGold = copyRecords(gold);
  nextGold[key] = Math.round((Number(nextGold[key]) + info.incoming) * 100) / 100;
  if (!commitData({ days: nextDays, gold: nextGold })) return;
  renderAll(); showToast(t('Gün tahsilatı kaydedildi'));
}
async function undoDayReceipt(dayId, monthKey) {
  if (!canChangeRecords()) return;
  const day = days.find(function(d) { return d.id === dayId; });
  const receipt = day && day.receivedMonths && day.receivedMonths[monthKey];
  if (!day || !receipt) return;
  const receiptCurrency = receipt.currency || (getDayMonthInfo(day, monthKey) || {}).currency || day.currency;
  if (!isGoldCurrency(receiptCurrency)) return;
  const key = receipt.key || goldKeyForCurrency(receiptCurrency), amount = Number(receipt.amount || 0);
  if (Number(gold[key] || 0) < amount) { showToast(t('Geri almak için Altınlarımda yeterli miktar yok')); return; }
  if (!(await requestConfirmation('“{name}” tahsilatı geri alınsın mı? {amount} Altınlarım bölümünden düşer.', { name: day.name, amount: formatMoney(amount, receiptCurrency) }, { title: 'Tahsilatı geri al', accept: 'Geri al' })) || !canChangeRecords()) return;
  const nextDays = copyRecords(days), nextDay = nextDays.find(function(d) { return d.id === dayId; });
  delete nextDay.receivedMonths[monthKey];
  const nextGold = copyRecords(gold); nextGold[key] = Math.round((Number(nextGold[key]) - amount) * 100) / 100;
  if (!commitData({ days: nextDays, gold: nextGold })) return;
  renderAll(); showToast(t('Tahsilat geri alındı'));
}
function approximateDebtLine(item) {
  const tl = approximateTL(item.amount, item.currency);
  return tl === null ? (isGoldCurrency(item.currency) ? '<p class="text-[11px] text-gray-400">' + t('Ahlatcı kuru bekleniyor') + '</p>' : '')
    : '<p class="text-[11px] text-gray-500">' + formatMoney(item.amount, item.currency) + '</p>';
}
function primaryDebtAmount(item) {
  const tl = approximateTL(item.amount, item.currency);
  return tl === null ? formatMoney(item.amount, item.currency) : '≈ ' + formatMoney(tl, 'TRY');
}
function renderDebts() {
  const filter = currentFilter;
  const list = document.getElementById('debt-list');
  const empty = document.getElementById('debt-empty');
  const label = document.getElementById('debt-list-label');
  list.innerHTML = '';
  let items = getActiveInstallments();
  if (filter === 'overdue') items = items.filter(function(i) { return isOverdue(i.dueDate); });
  else if (filter === 'today') items = items.filter(function(i) { return isToday(i.dueDate); });
  else if (filter === 'this-month') items = items.filter(function(i) { return isSameMonth(i.dueDate); });
  else if (filter && filter.indexOf('month-') === 0) {
    const off = getFilterMonthOffset(filter);
    items = items.filter(function(i) { return isMonthOffset(i.dueDate, off); });
  } else if (filter === 'all') {
  } else items = items.filter(function(i) { return isSameMonth(i.dueDate); });
  if (debtSearchQuery) {
    const query = debtSearchQuery.toLocaleLowerCase(getLocale());
    items = items.filter(function(i) { return String(i.name || '').toLocaleLowerCase(getLocale()).includes(query); });
  }
  if (label) label.textContent = filterLabel(filter);
  if (items.length === 0) {
    empty.classList.remove('hidden');
    const text = empty.querySelector('p');
    if (text) text.textContent = t(debtSearchQuery ? 'Bu ay aradığın borç bulunamadı.' : 'Bu dönemde borç bulunmuyor.');
    return;
  }
  empty.classList.add('hidden');
  items.sort(function(a, b) { return a.dueDate.localeCompare(b.dueDate); });
  items.forEach(function(item) {
    const th = getTheme(filter);
    const el = document.createElement('div');
    el.className = th.debt;
    const remainingTxt = item.partialPaid > 0 ? t(' (kısmi ödendi: {amount})', { amount: formatMoney(item.partialPaid, item.currency) }) : '';
    const actions = item.isDay
      ? '<button onclick="startPay(\'' + item.debtId + '\', ' + item.installmentIndex + ', \'full\')" class="text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded-lg font-medium">' + t('Öde') + '</button><button onclick="startPay(\'' + item.debtId + '\', ' + item.installmentIndex + ', \'partial\')" class="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-lg font-medium">' + t('Kısmi') + '</button>'
      : '<button onclick="startPay(\'' + item.debtId + '\', ' + item.installmentIndex + ', \'full\')" class="text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded-lg font-medium">' + t('Öde') + '</button><button onclick="startPay(\'' + item.debtId + '\', ' + item.installmentIndex + ', \'partial\')" class="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-lg font-medium">' + t('Kısmi') + '</button><button onclick="editDebt(\'' + item.debtId + '\', ' + item.installmentIndex + ')" class="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-lg" aria-label="' + t('Borcu düzenle') + '" title="' + t('Düzenle') + '"><i class="fas fa-pen"></i></button><button onclick="deleteDebt(\'' + item.debtId + '\')" class="text-[11px] text-gray-300 hover:text-red-500 px-1.5 py-1 rounded-lg" aria-label="' + t('Borcu sil') + '" title="' + t('Sil') + '"><i class="fas fa-trash-alt"></i></button>';
    el.innerHTML = '<div class="flex items-start justify-between gap-3"><div class="min-w-0 flex-1"><p class="font-semibold text-gray-900 truncate">' + escapeHtml(item.name) + '</p><p class="text-xs text-gray-500 mt-0.5">' + formatDateTR(item.dueDate) + (item.installmentLabel ? ' · ' + item.installmentLabel : '') + remainingTxt + '</p></div><div class="text-right shrink-0"><p class="font-bold ' + th.label + '">' + primaryDebtAmount(item) + '</p>' + approximateDebtLine(item) + '<div class="flex gap-1 mt-1 justify-end">' + actions + '</div></div></div>';
    list.appendChild(el);
  });
}
function toggleDebtSearch() {
  const wrap = document.getElementById('debt-search-wrap');
  const input = document.getElementById('debt-search');
  const opening = wrap.classList.contains('hidden');
  wrap.classList.toggle('hidden', !opening);
  if (opening) setTimeout(function() { input.focus(); }, 0);
  else {
    input.value = '';
    debtSearchQuery = '';
    renderDebts();
  }
}
function updateDebtSearch(value) {
  debtSearchQuery = String(value || '').trim();
  renderDebts();
}
function filterLabel(f) {
  if (f === 'overdue') return t('Gecikmiş');
  if (f === 'today') return t('Bugün');
  if (f === 'this-month') return t('Bu Ay');
  if (f && f.indexOf('month-') === 0) return monthNameTR(getFilterMonthOffset(f));
  if (f === 'all') return t('Tümü');
  return t('Bu Ay');
}
function renderAll() {
  renderGold();
  renderDays();
  renderIncomes();
  renderBalance();
  renderSummaries();
  renderDebts();
  if (selectedMonthContext && !document.getElementById('modal-month-debts').classList.contains('hidden')) {
    openMonthDebts(selectedMonthContext, monthTitleFromKey(selectedMonthContext));
  }
}
function startPay(debtId, installmentIndex, mode) {
  if (!canChangeRecords()) return;
  const dayItem = getDayInstallments().find(function(i) { return i.debtId === debtId; });
  const debt = debts.find(function(d) { return d.id === debtId; });
  if (!debt && !dayItem) return;
  if (dayItem) {
    pendingPay = { debtId: debtId, dayId: dayItem.dayId, monthKey: dayItem.monthKey, installmentIndex: installmentIndex, amount: dayItem.amount, maxAmount: dayItem.amount, mode: mode, currency: dayItem.currency, name: dayItem.name, dueDate: dayItem.dueDate };
    if (mode === 'partial') {
      document.getElementById('partial-info').textContent = t('{name} — kalan: {amount}', { name: dayItem.name, amount: formatMoney(dayItem.amount, dayItem.currency) });
      document.getElementById('partial-amount').value = '';
      document.getElementById('partial-amount').max = dayItem.amount;
      document.getElementById('modal-partial').classList.remove('hidden');
    } else {
      document.getElementById('pay-source-info').textContent = dayItem.name + ' — ' + formatMoney(dayItem.amount, dayItem.currency);
      document.getElementById('modal-pay-source').classList.remove('hidden');
    }
    return;
  }
  if (!Number.isInteger(installmentIndex) || installmentIndex < 0 || installmentIndex >= (debt.installmentCount || 1)) return;
  const remaining = installmentRemaining(debt, installmentIndex);
  if (remaining <= 0) return;
  pendingPay = { debtId: debtId, installmentIndex: installmentIndex, amount: remaining, mode: mode };
  if (mode === 'partial') {
    document.getElementById('partial-info').textContent = t('{name} — kalan: {amount}', { name: debt.name, amount: formatMoney(remaining, debt.currency || 'TRY') });
    document.getElementById('partial-amount').value = '';
    document.getElementById('partial-amount').max = remaining;
    document.getElementById('modal-partial').classList.remove('hidden');
  } else {
    document.getElementById('pay-source-info').textContent = debt.name + ' — ' + formatMoney(remaining, debt.currency || 'TRY');
    document.getElementById('modal-pay-source').classList.remove('hidden');
  }
}
function closePartialModal() {
  document.getElementById('modal-partial').classList.add('hidden');
  pendingPay = null;
}
function submitPartialAmount() {
  if (!canChangeRecords()) return;
  const val = parseFloat(document.getElementById('partial-amount').value);
  if (!pendingPay || isNaN(val) || val <= 0 || !hasMaxTwoDecimals(val)) { showToast(t('Geçerli bir tutar girin · en fazla 2 ondalık')); return; }
  if (pendingPay.dayId) {
    if (val > Number(pendingPay.maxAmount || pendingPay.amount)) { showToast(t('Kalan tutardan fazla olamaz')); return; }
    if (pendingPay.currency === 'GOLD_QUARTER' && !isWholeQuarter(val)) { showToast(t('Çeyrek altın miktarı tam adet olmalı')); return; }
    pendingPay.amount = round2(val);
    document.getElementById('modal-partial').classList.add('hidden');
    document.getElementById('pay-source-info').textContent = pendingPay.name + ' — ' + formatMoney(pendingPay.amount, pendingPay.currency);
    document.getElementById('modal-pay-source').classList.remove('hidden');
    return;
  }
  const debt = debts.find(function(d) { return d.id === pendingPay.debtId; });
  if (!debt) return;
  const remaining = installmentRemaining(debt, pendingPay.installmentIndex);
  if (val > remaining) { showToast(t('Kalan tutardan fazla olamaz')); return; }
  if (debt.currency === 'GOLD_QUARTER' && !isWholeQuarter(val)) { showToast(t('Çeyrek altın miktarı tam adet olmalı')); return; }
  pendingPay.amount = round2(val);
  document.getElementById('modal-partial').classList.add('hidden');
  document.getElementById('pay-source-info').textContent = debt.name + ' — ' + formatMoney(pendingPay.amount, debt.currency || 'TRY');
  document.getElementById('modal-pay-source').classList.remove('hidden');
}
function closePaySourceModal() {
  document.getElementById('modal-pay-source').classList.add('hidden');
  pendingPay = null;
}
function confirmPaySource(source, actualCashAmount) {
  if (!pendingPay || !canChangeRecords() || !['salary', 'extra', 'gold_holdings'].includes(source)) return;
  if (source === 'gold_holdings') { openGoldPaymentModal(); return; }
  const pendingDebt = debts.find(function(d) { return d.id === pendingPay.debtId; });
  const pendingCurrency = pendingPay.currency || (pendingDebt && pendingDebt.currency) || 'TRY';
  if (source === 'salary' && pendingCurrency !== 'TRY' && actualCashAmount == null) {
    document.getElementById('modal-pay-source').classList.add('hidden');
    document.getElementById('cash-payment-amount').value = approximateTL(pendingPay.amount, pendingCurrency) || '';
    document.getElementById('modal-cash-payment').classList.remove('hidden');
    return;
  }
  const original = debts.find(function(d) { return d.id === pendingPay.debtId; });
  if (!original && !pendingPay.dayId) return;
  if (pendingPay.dayId) { completeDayPayment(source, null, actualCashAmount); return; }
  const debt = normalizeDebtPayments(copyRecords(original));
  const amount = pendingPay.amount;
  const idx = pendingPay.installmentIndex;
  if (!Number.isFinite(amount) || amount <= 0 || amount > installmentRemaining(debt, idx)) return;
  const paymentOverride = debt.installmentOverrides && debt.installmentOverrides[idx];
  const due = (paymentOverride && paymentOverride.dueDate) || addMonths(debt.startDate, idx);
  const paymentMonth = todayStr().substring(0, 7);
  if (!debt.partials) debt.partials = {};
  debt.partials[idx] = round2((Number(debt.partials[idx]) || 0) + amount);
  recomputePaidInstallments(debt);
  let adjustmentId = null;
  const nextAdjustments = adjustments.slice();
  if (source === 'salary') {
    const debtCurrency = debt.currency || 'TRY';
    const cashAmount = debtCurrency === 'TRY' ? amount : Number(actualCashAmount);
    if (!(cashAmount > 0)) { showToast(t('Maaştan ödeme için gerçek TL tutarını girin')); return; }
    adjustmentId = uid();
    nextAdjustments.push({ id: adjustmentId, monthKey: paymentMonth, amount: round2(cashAmount), currency: 'TRY', note: t('Maaştan ödeme: {name}', { name: debt.name }), createdAt: new Date().toISOString() });
  }
  const payment = {
    id: uid(), debtId: debt.id, debtName: debt.name, installmentIndex: idx,
    installmentLabel: (idx + 1) + '/' + (debt.installmentCount || 1), amount: amount,
    currency: debt.currency || 'TRY', source: source, dueDate: due, paymentMonth: paymentMonth,
    paidAt: new Date().toISOString(), adjustmentId: adjustmentId,
    cashAmount: (debt.currency || 'TRY') === 'TRY' ? amount : Number(actualCashAmount),
    cashCurrency: 'TRY'
  };
  if (!commitData({ debts: debts.map(function(d) { return d.id === debt.id ? debt : d; }), adjustments: nextAdjustments, payments: [payment].concat(payments) })) return;
  closePaySourceModal();
  showToast(t(source === 'salary' ? 'Maaştan ödendi' : 'Ekstra ile ödendi'));
  renderAll();
  scheduleDueNotifications();
}
function completeDayPayment(source, goldUsed, actualCashAmount) {
  const day = days.find(function(d) { return d.id === pendingPay.dayId; });
  const info = day && getDayMonthInfo(day, pendingPay.monthKey);
  if (!day || !info) return;
  const alreadyPaid = dayPaidAmount(day, pendingPay.monthKey, info.outgoing);
  const remaining = Math.max(0, round2(info.outgoing - alreadyPaid));
  const payAmount = Math.min(Number(pendingPay.amount || 0), remaining);
  if (!(payAmount > 0)) return;
  const paymentMonth = todayStr().substring(0, 7);
  const nextDays = copyRecords(days);
  const nextDay = nextDays.find(function(d) { return d.id === day.id; });
  nextDay.paidMonths = nextDay.paidMonths || {};
  nextDay.paidMonths[pendingPay.monthKey] = {
    paidAt: new Date().toISOString(), source: source,
    amount: round2(alreadyPaid + payAmount),
    fullAmount: info.outgoing, currency: info.currency
  };
  const nextGold = copyRecords(gold);
  if (goldUsed) nextGold[goldUsed.key] = round2(nextGold[goldUsed.key] - goldUsed.amount);
  let adjustmentId = null;
  const nextAdjustments = adjustments.slice();
  if (source === 'salary') {
    const cash = Number(actualCashAmount);
    if (!(cash > 0)) { showToast(t('Maaştan ödeme için gerçek TL tutarını girin')); return; }
    adjustmentId = uid();
    nextAdjustments.push({ id: adjustmentId, monthKey: paymentMonth, amount: round2(cash), currency: 'TRY', note: t('Maaştan ödeme: {name}', { name: day.name }), createdAt: new Date().toISOString() });
  }
  const payment = { id: uid(), debtId: pendingPay.debtId, dayId: day.id, debtName: pendingPay.name, installmentIndex: pendingPay.installmentIndex, installmentLabel: '', amount: payAmount, currency: info.currency, source: source, dueDate: pendingPay.dueDate, paymentMonth: paymentMonth, paidAt: new Date().toISOString(), adjustmentId: adjustmentId, goldUsed: goldUsed || null, cashAmount: source === 'salary' ? Number(actualCashAmount) : null, cashCurrency: source === 'salary' ? 'TRY' : null };
  if (!commitData({ days: nextDays, gold: nextGold, adjustments: nextAdjustments, payments: [payment].concat(payments) })) return;
  closePaySourceModal(); renderAll(); scheduleDueNotifications(); showToast(t('Ödeme kaydedildi'));
}
function closeCashPaymentModal() { document.getElementById('modal-cash-payment').classList.add('hidden'); pendingPay = null; }
function submitCashPayment() {
  const amount = Number(document.getElementById('cash-payment-amount').value);
  if (!Number.isFinite(amount) || amount <= 0 || !hasMaxTwoDecimals(amount) || amount > MAX_AMOUNTS.TRY) {
    showToast(t('Geçerli bir TL tutarı girin · en fazla 2 ondalık')); return;
  }
  document.getElementById('modal-cash-payment').classList.add('hidden');
  confirmPaySource('salary', round2(amount));
}
function amountToTRY(amount, currency) {
  if (currency === 'TRY') return round2(amount);
  if (isGoldCurrency(currency)) {
    const price = goldPrice(currency);
    return price > 0 ? round2(Number(amount) * price) : null;
  }
  const rate = rateCache && rateCache.rates && Number(rateCache.rates[currency]);
  return rate > 0 ? round2(Number(amount) / rate) : null;
}
function openGoldPaymentModal() {
  document.getElementById('modal-pay-source').classList.add('hidden');
  const debt = debts.find(function(d) { return d.id === pendingPay.debtId; });
  const code = pendingPay.currency || (debt && debt.currency) || 'TRY';
  const select = document.getElementById('gold-payment-type');
  const amount = document.getElementById('gold-payment-amount');
  const rateWrap = document.getElementById('gold-payment-rate-wrap');
  const info = document.getElementById('gold-payment-info');
  goldPaymentRateMode = 'manual';
  if (isGoldCurrency(code)) {
    select.value = code === 'GOLD_QUARTER' ? 'quarter' : 'gram';
    select.disabled = true;
    amount.value = pendingPay.amount;
    amount.readOnly = true;
    rateWrap.classList.add('hidden');
    info.textContent = t('Altın borcu aynı tür altınla, seçilen ödeme miktarı kadar kapatılır.');
  } else {
    select.value = 'gram';
    select.disabled = true;
    amount.value = '';
    amount.readOnly = true;
    rateWrap.classList.remove('hidden');
    document.getElementById('gold-payment-unit-price').value = '';
    info.textContent = t('Borç tutarı, gram fiyatına göre kaç gram altın kullanıldığı hesaplanarak kapatılır.');
    setGoldPaymentRateMode('manual');
  }
  document.getElementById('modal-gold-payment').classList.remove('hidden');
  updateGoldPaymentPreview();
}
function setGoldPaymentRateMode(mode) {
  goldPaymentRateMode = mode === 'market' ? 'market' : 'manual';
  const manual = goldPaymentRateMode === 'manual';
  const manualBtn = document.getElementById('gold-rate-manual-btn');
  const marketBtn = document.getElementById('gold-rate-market-btn');
  const wrap = document.getElementById('gold-rate-manual-wrap');
  manualBtn.className = 'rounded-xl border-2 bg-white p-3 text-left ' + (manual ? 'border-amber-500' : 'border-gray-200');
  marketBtn.className = 'rounded-xl border-2 bg-white p-3 text-left ' + (!manual ? 'border-amber-500' : 'border-gray-200');
  wrap.classList.toggle('hidden', !manual);
  updateGoldPaymentPreview();
}
function updateGoldPaymentPreview() {
  if (!pendingPay) return;
  const debt = debts.find(function(d) { return d.id === pendingPay.debtId; });
  const code = pendingPay.currency || (debt && debt.currency) || 'TRY';
  const preview = document.getElementById('gold-payment-preview');
  const amountEl = document.getElementById('gold-payment-amount');
  if (isGoldCurrency(code)) { preview.textContent = ''; return; }
  const targetTL = amountToTRY(pendingPay.amount, code);
  if (!(targetTL > 0)) {
    amountEl.value = '';
    preview.textContent = t('Borcu TL karşılığına çevirmek için güncel döviz kuru alınamadı.');
    return;
  }
  const unitPrice = goldPaymentRateMode === 'market' ? round2(goldPrice('GOLD_GRAM')) : Number(document.getElementById('gold-payment-unit-price').value);
  if (!(unitPrice > 0)) {
    amountEl.value = '';
    preview.textContent = goldPaymentRateMode === 'market' ? t('Ahlatcı gram fiyatı alınamadı.') : t('Bozdurduğun gram fiyatını gir.');
    return;
  }
  const used = Math.ceil((targetTL / unitPrice) * 100 - 1e-9) / 100;
  amountEl.value = used.toFixed(2);
  preview.textContent = t('{value} borç için {amount} kullanılacak · gram fiyatı {price}', {
    value: formatMoney(targetTL, 'TRY'),
    amount: formatMoney(used, 'GOLD_GRAM'),
    price: formatMoney(unitPrice, 'TRY')
  });
}
async function openGoldSaleModal() {
  if (!canChangeRecords()) return;
  if (goldDraftChanged()) {
    const save = await requestConfirmation('Birikim miktarını değiştirdiniz. Bozdurma işleminden önce değişiklikler kaydedilsin mi?', {}, { title: 'Kaydedilmemiş değişiklik', accept: 'Kaydet', cancel: 'Kaydetme', tone: 'income' });
    if (save) {
      if (!saveGoldDraft()) return;
    } else {
      document.getElementById('gold-gram').value = gold.gram || '';
      document.getElementById('gold-quarter').value = gold.quarter || '';
      goldFormInitial = { gram: Number(gold.gram) || 0, quarter: Number(gold.quarter) || 0 };
    }
  }
  document.getElementById('gold-sale-type').value = 'gram';
  document.getElementById('gold-sale-amount').value = '';
  document.getElementById('gold-sale-unit-price').value = '';
  document.getElementById('gold-sale-month').textContent = monthTitleFromKey(selectedIncomeMonthKey());
  goldSaleRateMode = 'manual';
  setGoldSaleRateMode('manual');
  updateGoldSalePreview();
  document.getElementById('modal-gold-sale').classList.remove('hidden');
}
function closeGoldSaleModal() {
  document.getElementById('modal-gold-sale').classList.add('hidden');
}
function setGoldSaleRateMode(mode) {
  goldSaleRateMode = mode === 'market' ? 'market' : 'manual';
  const manual = goldSaleRateMode === 'manual';
  document.getElementById('gold-sale-manual-btn').className = 'rounded-xl border-2 bg-white p-3 text-left ' + (manual ? 'border-amber-500' : 'border-gray-200');
  document.getElementById('gold-sale-market-btn').className = 'rounded-xl border-2 bg-white p-3 text-left ' + (!manual ? 'border-amber-500' : 'border-gray-200');
  document.getElementById('gold-sale-manual-wrap').classList.toggle('hidden', !manual);
  updateGoldSalePreview();
}
function updateGoldSalePreview() {
  const key = document.getElementById('gold-sale-type').value;
  const amount = Number(document.getElementById('gold-sale-amount').value);
  const currency = key === 'quarter' ? 'GOLD_QUARTER' : 'GOLD_GRAM';
  const price = goldSaleRateMode === 'market' ? round2(goldPrice(currency)) : Number(document.getElementById('gold-sale-unit-price').value);
  const label = document.getElementById('gold-sale-price-label');
  label.textContent = key === 'quarter' ? t('Bozdurduğun çeyrek fiyatı') : t('Bozdurduğun gram fiyatı');
  const preview = document.getElementById('gold-sale-preview');
  if (!(amount > 0)) { preview.textContent = ''; return; }
  if (!(price > 0)) {
    preview.textContent = goldSaleRateMode === 'market' ? t('Ahlatcı fiyatı alınamadı.') : t('Bozdurma birim fiyatını gir.');
    return;
  }
  preview.textContent = t('{gold} × {price} = {total}', { gold: formatMoney(amount, currency), price: formatMoney(price, 'TRY'), total: formatMoney(round2(amount * price), 'TRY') });
}
function submitGoldSale() {
  if (!canChangeRecords()) return;
  const key = document.getElementById('gold-sale-type').value;
  const amount = Number(document.getElementById('gold-sale-amount').value);
  const currency = key === 'quarter' ? 'GOLD_QUARTER' : 'GOLD_GRAM';
  if (!['gram', 'quarter'].includes(key) || !(amount > 0) || !hasMaxTwoDecimals(amount) || (key === 'quarter' && !isWholeQuarter(amount))) {
    showToast(t(key === 'quarter' ? 'Çeyrek altın miktarı tam adet olmalı' : 'Altın miktarı en fazla 2 ondalık basamak içerebilir')); return;
  }
  if (amount > Number(gold[key] || 0)) { showToast(t('Eldeki altın miktarı yetersiz')); return; }
  const marketSalePrice = key === 'quarter'
    ? round2(Number(ahlatciGoldCache && ahlatciGoldCache.quarterBuy) || Number(gold.prices && gold.prices.quarter) || 0)
    : round2(Number(ahlatciGoldCache && ahlatciGoldCache.gramBuy) || Number(gold.prices && gold.prices.gram) || 0);
  const unitPrice = goldSaleRateMode === 'market' ? marketSalePrice : Number(document.getElementById('gold-sale-unit-price').value);
  if (!(unitPrice > 0) || !hasMaxTwoDecimals(unitPrice) || unitPrice > 10000000) {
    showToast(t('Geçerli bozdurma fiyatı girin veya Ahlatcı yaklaşık fiyatını kullanın')); return;
  }
  const total = round2(amount * unitPrice);
  if (!(total > 0) || total > MAX_AMOUNTS.TRY) { showToast(t('Bozdurma toplamı geçersiz veya sınırı aşıyor')); return; }
  const monthKey = selectedIncomeMonthKey();
  const nextGold = copyRecords(gold);
  nextGold[key] = round2(Number(nextGold[key] || 0) - amount);
  const income = {
    id: uid(), name: t('Bozdurulan altın'), amount: total, currency: 'TRY', type: 'once',
    date: dateForMonthDay(monthKey, Number(todayStr().substring(8, 10))), startMonth: monthKey,
    source: 'gold_sale',
    goldSale: { key: key, amount: round2(amount), unitPrice: round2(unitPrice), rateSource: goldSaleRateMode },
    createdAt: new Date().toISOString()
  };
  if (!commitData({ gold: nextGold, incomes: incomes.concat([income]) })) return;
  closeGoldSaleModal();
  goldFormInitial = { gram: nextGold.gram, quarter: nextGold.quarter };
  document.getElementById('gold-gram').value = nextGold.gram || '';
  document.getElementById('gold-quarter').value = nextGold.quarter || '';
  renderAll(); renderGold();
  showToast(t('Altın bozdurma gelire eklendi'));
}
function closeGoldPaymentModal() { document.getElementById('modal-gold-payment').classList.add('hidden'); pendingPay = null; }
function submitGoldPayment() {
  if (!pendingPay || !canChangeRecords()) return;
  const key = document.getElementById('gold-payment-type').value;
  let amount = Number(document.getElementById('gold-payment-amount').value);
  if (!['gram', 'quarter'].includes(key) || !Number.isFinite(amount) || amount <= 0 || !hasMaxTwoDecimals(amount)) {
    showToast(t('Altın miktarı en fazla 2 ondalık basamak içerebilir')); return;
  }
  if (key === 'quarter' && !isWholeQuarter(amount)) { showToast(t('Çeyrek altın miktarı tam adet olmalı')); return; }
  const pendingDebt = debts.find(function(d) { return d.id === pendingPay.debtId; });
  const pendingCurrency = pendingPay.currency || (pendingDebt && pendingDebt.currency) || 'TRY';
  let unitPrice = null;
  let rateSource = null;
  if (isGoldCurrency(pendingCurrency)) {
    const requiredKey = goldKeyForCurrency(pendingCurrency);
    if (key !== requiredKey || Math.abs(amount - Number(pendingPay.amount || 0)) > 0.005) {
      showToast(t('Altın borcu, seçilen ödeme miktarı kadar aynı tür altınla ödenmeli')); return;
    }
  } else {
    const targetTL = amountToTRY(pendingPay.amount, pendingCurrency);
    unitPrice = goldPaymentRateMode === 'market' ? round2(goldPrice('GOLD_GRAM')) : Number(document.getElementById('gold-payment-unit-price').value);
    if (!(targetTL > 0) || !(unitPrice > 0) || !hasMaxTwoDecimals(unitPrice) || unitPrice > 10000000) {
      showToast(t('Geçerli gram fiyatı girin veya Ahlatcı yaklaşık fiyatını kullanın')); return;
    }
    amount = Math.ceil((targetTL / unitPrice) * 100 - 1e-9) / 100;
    rateSource = goldPaymentRateMode;
  }
  amount = round2(amount);
  if (amount > Number(gold[key] || 0)) { showToast(t('Eldeki altın miktarı yetersiz')); return; }
  const used = { key: key, amount: amount };
  if (pendingPay.dayId) {
    document.getElementById('modal-gold-payment').classList.add('hidden');
    completeDayPayment('gold_holdings', used);
    return;
  }
  const original = debts.find(function(d) { return d.id === pendingPay.debtId; });
  if (!original) return;
  const debt = normalizeDebtPayments(copyRecords(original));
  const idx = pendingPay.installmentIndex;
  debt.partials[idx] = round2((Number(debt.partials[idx]) || 0) + Number(pendingPay.amount));
  recomputePaidInstallments(debt);
  const due = (debt.installmentOverrides && debt.installmentOverrides[idx] && debt.installmentOverrides[idx].dueDate) || addMonths(debt.startDate, idx);
  const nextGold = copyRecords(gold);
  nextGold[key] = round2(nextGold[key] - used.amount);
  const payment = {
    id: uid(), debtId: debt.id, debtName: debt.name, installmentIndex: idx,
    installmentLabel: (idx + 1) + '/' + debt.installmentCount, amount: pendingPay.amount,
    currency: debt.currency, source: 'gold_holdings', dueDate: due, paidAt: new Date().toISOString(),
    adjustmentId: null, goldUsed: used, goldUnitPrice: unitPrice, goldRateSource: rateSource
  };
  if (!commitData({ debts: debts.map(function(d) { return d.id === debt.id ? debt : d; }), gold: nextGold, payments: [payment].concat(payments) })) return;
  document.getElementById('modal-gold-payment').classList.add('hidden');
  pendingPay = null;
  renderAll();
  scheduleDueNotifications();
  showToast(t('Eldeki altınla ödendi'));
}
function renderPaymentHistory() {
  const list = document.getElementById('payment-history-list');
  const empty = document.getElementById('payment-history-empty');
  if (!list || !empty) return;
  list.innerHTML = '';
  if (!payments.length) { empty.classList.remove('hidden'); return; }
  empty.classList.add('hidden');
  const sorted = payments.slice().sort(function(a, b) { return String(b.paidAt).localeCompare(String(a.paidAt)); });
  const groups = new Map();
  sorted.forEach(function(payment) {
    const d = new Date(payment.paidAt);
    const key = Number.isNaN(d.getTime()) ? 'unknown' : d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(payment);
  });
  groups.forEach(function(rows, monthKey) {
    const section = document.createElement('section');
    section.className = 'history-month';
    const rawTitle = monthKey === 'unknown'
      ? t('Tarihi bilinmeyen')
      : new Intl.DateTimeFormat(getLocale(), { month: 'long', year: 'numeric' }).format(new Date(monthKey + '-01T12:00:00'));
    const title = rawTitle.charAt(0).toLocaleUpperCase(getLocale()) + rawTitle.slice(1);
    const header = document.createElement('div');
    header.className = 'history-month-title flex items-center justify-between gap-3';
    header.innerHTML = '<span>' + escapeHtml(title) + '</span><span class="text-xs font-semibold text-gray-400">' + rows.length + ' ' + t('ödeme') + '</span>';
    section.appendChild(header);
    rows.forEach(function(payment) {
      const debtExists = payment.dayId ? days.some(function(d) { return d.id === payment.dayId; }) : debts.some(function(d) { return d.id === payment.debtId; });
      const row = document.createElement('div');
      row.className = 'history-row p-4';
      const paidDate = new Date(payment.paidAt);
      const dateText = Number.isNaN(paidDate.getTime()) ? '' : paidDate.toLocaleString(getLocale(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
      const dueText = payment.dueDate ? formatCompactDate(payment.dueDate) : '';
      const sourceLabel = payment.source === 'salary' ? 'Maaştan' : (payment.source === 'gold_holdings' ? 'Eldeki altından' : 'Ekstra');
      const goldDetail = payment.goldUsed ? formatMoney(payment.goldUsed.amount, payment.goldUsed.key === 'quarter' ? 'GOLD_QUARTER' : 'GOLD_GRAM') : '';
      const priceDetail = payment.goldUnitPrice ? ' · ' + t('birim fiyat {price}', { price: formatMoney(payment.goldUnitPrice, 'TRY') }) : '';
      row.innerHTML = '<div class="flex items-start justify-between gap-3"><div class="min-w-0 flex-1"><div class="flex items-center gap-2"><div class="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0"><i class="fas fa-check"></i></div><div class="min-w-0"><p class="font-semibold text-gray-900 truncate">' + escapeHtml(payment.debtName || '') + '</p><p class="text-xs text-gray-500 mt-0.5">' + escapeHtml(payment.installmentLabel || '') + (dueText ? ' · ' + t('Vade') + ': ' + dueText : '') + '</p></div></div><div class="mt-2 flex flex-wrap gap-1.5"><span class="rounded-lg bg-gray-100 px-2 py-1 text-[11px] text-gray-600">' + t(sourceLabel) + '</span>' + (goldDetail ? '<span class="rounded-lg bg-amber-50 px-2 py-1 text-[11px] text-amber-700">' + goldDetail + priceDetail + '</span>' : '') + (dateText ? '<span class="rounded-lg bg-blue-50 px-2 py-1 text-[11px] text-blue-700">' + dateText + '</span>' : '') + '</div></div><div class="text-right shrink-0"><p class="font-bold text-emerald-700">' + formatMoney(payment.amount, payment.currency) + '</p>' + (debtExists ? '<button type="button" onclick="undoPayment(\'' + payment.id + '\')" class="mt-2 rounded-lg bg-gray-100 px-2.5 py-1.5 text-xs font-semibold text-gray-600">' + t('Geri al') + '</button>' : '') + '</div></div>';
      section.appendChild(row);
    });
    list.appendChild(section);
  });
}
function openPaymentHistory() {
  closeSettings();
  renderPaymentHistory();
  document.getElementById('modal-payment-history').classList.remove('hidden');
}
function closePaymentHistory() { document.getElementById('modal-payment-history').classList.add('hidden'); }
function recomputePaidInstallments(debt) {
  normalizeDebtPayments(debt);
  debt.paidInstallments = 0;
  while (debt.paidInstallments < (debt.installmentCount || 1) && installmentRemaining(debt, debt.paidInstallments) <= 0) {
    debt.paidInstallments += 1;
  }
}
async function undoPayment(paymentId) {
  if (!canChangeRecords()) return;
  let payment = payments.find(function(p) { return p.id === paymentId; });
  if (!payment) return;
  let original = payment.dayId ? days.find(function(d) { return d.id === payment.dayId; }) : debts.find(function(d) { return d.id === payment.debtId; });
  if (!original) { showToast(t('Borç silindiği için ödeme geri alınamaz')); return; }
  if (!(await requestConfirmation('{amount} tutarındaki ödeme geri alınsın mı?', { amount: formatMoney(payment.amount, payment.currency) }, { title: 'Ödemeyi geri al', accept: 'Geri al' })) || !canChangeRecords()) return;
  payment = payments.find(function(p) { return p.id === paymentId; });
  original = payment && (payment.dayId ? days.find(function(d) { return d.id === payment.dayId; }) : debts.find(function(d) { return d.id === payment.debtId; }));
  if (!payment || !original) return;
  const restoredGold = copyRecords(gold);
  if (payment.goldUsed) restoredGold[payment.goldUsed.key] = Math.round((Number(restoredGold[payment.goldUsed.key]) + Number(payment.goldUsed.amount)) * 100) / 100;
  if (payment.dayId) {
    const nextDays = copyRecords(days);
    const day = nextDays.find(function(d) { return d.id === payment.dayId; });
    const monthKey = payment.dueDate.substring(0, 7);
    if (day && day.paidMonths) {
      const info = getDayMonthInfo(day, monthKey);
      const current = dayPaidAmount(day, monthKey, info ? info.outgoing : 0);
      const nextAmount = Math.max(0, Math.round((current - Number(payment.amount || 0)) * 100) / 100);
      if (nextAmount > 0) {
        const old = day.paidMonths[monthKey];
        day.paidMonths[monthKey] = Object.assign({}, old && typeof old === 'object' ? old : {}, { amount: nextAmount, fullAmount: info ? info.outgoing : (old && old.fullAmount), currency: payment.currency });
      } else delete day.paidMonths[monthKey];
    }
    if (!commitData({ days: nextDays, gold: restoredGold, adjustments: adjustments.filter(function(a) { return !payment.adjustmentId || a.id !== payment.adjustmentId; }), payments: payments.filter(function(p) { return p.id !== paymentId; }) })) return;
    renderPaymentHistory(); renderAll(); scheduleDueNotifications(); showToast(t('Ödeme geri alındı')); return;
  }
  const debt = normalizeDebtPayments(copyRecords(original));
  const idx = payment.installmentIndex || 0;
  const nextPaid = Math.max(0, Math.round(((Number(debt.partials && debt.partials[idx]) || 0) - Number(payment.amount || 0)) * 100) / 100);
  if (!debt.partials) debt.partials = {};
  if (nextPaid > 0) debt.partials[idx] = nextPaid;
  else delete debt.partials[idx];
  recomputePaidInstallments(debt);
  if (!commitData({
    debts: debts.map(function(d) { return d.id === debt.id ? debt : d; }),
    adjustments: adjustments.filter(function(a) { return !payment.adjustmentId || a.id !== payment.adjustmentId; }),
    gold: restoredGold,
    payments: payments.filter(function(p) { return p.id !== paymentId; })
  })) return;
  renderPaymentHistory();
  renderAll();
  scheduleDueNotifications();
  showToast(t('Ödeme geri alındı'));
}
function defaultDateForMonth(monthKey) {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return todayStr();
  if (monthKey === todayStr().substring(0, 7)) return todayStr();
  return monthKey + '-15';
}
function selectedFilterMonthKey() {
  if (currentFilter === 'this-month') return getMonthKeyForOffset(0);
  if (currentFilter && currentFilter.indexOf('month-') === 0) {
    return getMonthKeyForOffset(getFilterMonthOffset(currentFilter));
  }
  return null;
}
function openDebtModal(editId, installmentIndex, monthKey, returnToMonth) {
  if (!canChangeRecords()) return;
  goldDebtMode = false;
  namePickerScope = 'cash';
  const debtPanel = document.getElementById('debt-panel');
  const debtHeader = document.getElementById('debt-header');
  if (debtPanel) { debtPanel.classList.remove('bg-[#fffaf0]'); debtPanel.classList.add('bg-[#f6f9ff]'); }
  if (debtHeader) { debtHeader.classList.remove('bg-[#fffaf0]', 'border-amber-100'); debtHeader.classList.add('bg-[#f6f9ff]', 'border-blue-100'); }
  const goldVisual = document.getElementById('gold-debt-visual'); if (goldVisual) goldVisual.classList.add('hidden');
  const debtNameInput = document.getElementById('debt-name'); if (debtNameInput) debtNameInput.placeholder = 'Örn: Axess, Troy...';
  const debtAmount = document.getElementById('debt-total'); if (debtAmount) { debtAmount.placeholder = '2000'; debtAmount.step = '0.01'; debtAmount.min = '0.01'; debtAmount.max = String(MAX_AMOUNTS.TRY); }
  const amountLabel = document.getElementById('debt-amount-label'); if (amountLabel) amountLabel.textContent = t('Tutar');
  const original = editId && debts.find(function(d) { return d.id === editId; });
  if (original && original.installmentCount > 1 && !Number.isInteger(installmentIndex)) installmentIndex = original.paidInstallments || 0;
  editingDebtId = editId || null;
  editingInstallmentIndex = Number.isInteger(installmentIndex) ? installmentIndex : null;
  const installmentEdit = editingInstallmentIndex !== null;
  debtReturnMonth = returnToMonth ? monthKey : null;
  document.getElementById('modal-months').classList.add('hidden');
  document.getElementById('modal-month-debts').classList.add('hidden');
  document.getElementById('debt-modal-title').textContent = t(installmentEdit ? 'Taksiti Düzenle' : (editId ? 'Borcu Düzenle' : 'Yeni Borç Ekle'));
  document.getElementById('debt-name-field').classList.remove('hidden');
  document.getElementById('debt-currency-field').classList.remove('hidden');
  document.getElementById('debt-recurring-field').classList.remove('hidden');
  document.getElementById('debt-amount-grid').className = 'grid grid-cols-2 gap-3';
  document.getElementById('debt-id').value = editId || '';
  document.getElementById('debt-name').value = '';
  document.getElementById('debt-total').value = '';
  document.getElementById('debt-due').value = defaultDateForMonth(monthKey || selectedMonthContext);
  document.getElementById('debt-recurring').checked = false;
  document.getElementById('debt-installments').value = '2';
  document.getElementById('installment-fields').classList.add('hidden');
  document.getElementById('installment-preview').classList.add('hidden');
  fillCurrencySelects();
  document.getElementById('debt-currency').value = 'TRY';
  document.getElementById('debt-currency').onchange = function() {
    document.getElementById('debt-total').max = String(amountLimitForCurrency(this.value));
  };
  ['debt-name', 'debt-currency', 'debt-recurring', 'debt-installments', 'btn-pick-name'].forEach(function(id) {
    document.getElementById(id).disabled = false;
  });
  if (editId) {
    const d = debts.find(function(x) { return x.id === editId; });
    if (d) {
      const override = editingInstallmentIndex !== null && d.installmentOverrides && d.installmentOverrides[editingInstallmentIndex];
      document.getElementById('debt-name').value = d.name;
      document.getElementById('debt-total').value = (override && override.amount) || d.installmentAmount || d.totalAmount || '';
      document.getElementById('debt-due').value = (override && override.dueDate) || addMonths(d.startDate, editingInstallmentIndex || 0);
      document.getElementById('debt-recurring').checked = !!d.recurring;
      document.getElementById('debt-installments').value = d.installmentCount || 1;
      document.getElementById('debt-currency').value = d.currency || 'TRY';
      if (d.recurring || (d.installmentCount || 1) > 1) {
        document.getElementById('installment-fields').classList.remove('hidden');
        updateInstallmentPreview();
      }
      if (editingInstallmentIndex !== null && d.installmentCount > 1) {
        document.getElementById('debt-name-field').classList.add('hidden');
        document.getElementById('debt-currency-field').classList.add('hidden');
        document.getElementById('debt-recurring-field').classList.add('hidden');
        document.getElementById('installment-fields').classList.add('hidden');
        document.getElementById('debt-amount-grid').className = 'grid grid-cols-1 gap-3';
        ['debt-name', 'debt-currency', 'debt-recurring', 'debt-installments', 'btn-pick-name'].forEach(function(id) {
          document.getElementById(id).disabled = true;
        });
      }
    }
  }
  document.getElementById('modal-debt').classList.remove('hidden');
  debtFormInitial = readDebtFormSnapshot();
}
function readDebtFormSnapshot() {
  return JSON.stringify({
    name: document.getElementById('debt-name').value,
    amount: document.getElementById('debt-total').value,
    due: document.getElementById('debt-due').value,
    recurring: document.getElementById('debt-recurring').checked,
    count: document.getElementById('debt-installments').value,
    currency: document.getElementById('debt-currency').value
  });
}
async function closeDebtModal(returnToMonth, force) {
  if (!force && debtFormInitial !== null && readDebtFormSnapshot() !== debtFormInitial) {
    const save = await requestConfirmation('Borç bilgilerinde kaydedilmemiş değişiklikler var. Kaydetmek istiyor musunuz?', {}, { title: 'Kaydedilmemiş değişiklik', accept: 'Kaydet', cancel: 'Kaydetme' });
    if (save) { saveDebt({ preventDefault: function() {} }); return false; }
  }
  const monthKey = debtReturnMonth;
  const returnToGold = goldDebtMode;
  document.getElementById('modal-debt').classList.add('hidden');
  editingDebtId = null;
  editingInstallmentIndex = null;
  pendingDebtSave = null;
  debtReturnMonth = null;
  pendingDebtDirection = 'payable';
  goldDebtMode = false;
  namePickerScope = 'cash';
  debtFormInitial = null;
  if (returnToGold) { openGoldModal(); return true; }
  if (returnToMonth !== false && monthKey) openMonthDebts(monthKey, monthTitleFromKey(monthKey));
  return true;
}
function updateInstallmentPreview() {
  const total = parseFloat(document.getElementById('debt-total').value) || 0;
  const count = parseInt(document.getElementById('debt-installments').value, 10) || 1;
  const prev = document.getElementById('installment-preview');
  const info = document.getElementById('installment-info');
  if (count > 1 && total > 0) {
    prev.classList.remove('hidden');
    info.textContent = t('{count} taksit × {amount} = {total}', { count: count, amount: formatMoney(total, document.getElementById('debt-currency').value), total: formatMoney(total * count, document.getElementById('debt-currency').value) });
  } else {
    prev.classList.add('hidden');
  }
}
function saveDebt(e) {
  e.preventDefault();
  if (!canChangeRecords()) return;
  const name = document.getElementById('debt-name').value.trim();
  const amount = parseFloat(document.getElementById('debt-total').value);
  const due = document.getElementById('debt-due').value;
  const recurring = document.getElementById('debt-recurring').checked;
  const count = recurring ? (parseInt(document.getElementById('debt-installments').value, 10) || 1) : 1;
  const currency = document.getElementById('debt-currency').value || 'TRY';
  if (!name || name.length > 100 || !Number.isFinite(amount) || amount <= 0 || !due || !Number.isInteger(count) || count < 1 || count > 120) { showToast(t('Eksik veya geçersiz bilgi')); return; }
  if (currency === 'GOLD_QUARTER' && !isWholeQuarter(amount)) { showToast(t('Çeyrek altın miktarı tam adet olmalı')); return; }
  if (currency !== 'GOLD_QUARTER' && !hasMaxTwoDecimals(amount)) { showToast(t('Tutar en fazla 2 ondalık basamak içerebilir')); return; }
  const amountLimit = amountLimitForCurrency(currency);
  if (amount > amountLimit || amount * count > amountLimit) { showToast(t('Bu para birimi için izin verilen en yüksek tutar aşıldı')); return; }
  let paidInstallments = 0;
  let partials = {};
  let installmentOverrides = {};
  let originalCreatedAt = null;
  if (editingDebtId) {
    const old = debts.find(function(d) { return d.id === editingDebtId; });
    if (old) {
      paidInstallments = old.paidInstallments || 0;
      partials = old.partials || {};
      installmentOverrides = old.installmentOverrides || {};
      originalCreatedAt = old.createdAt;
    }
  }
  const debt = {
    id: editingDebtId || uid(),
    name: name,
    installmentAmount: amount,
    totalAmount: amount * count,
    startDate: due,
    recurring: recurring || count > 1,
    installmentCount: count,
    paidInstallments: paidInstallments,
    partials: partials,
    installmentOverrides: installmentOverrides,
    currency: currency,
    direction: editingDebtId ? ((debts.find(function(d) { return d.id === editingDebtId; }) || {}).direction || 'payable') : pendingDebtDirection,
    createdAt: originalCreatedAt || new Date().toISOString()
  };
  const original = debts.find(function(d) { return d.id === editingDebtId; });
  if (original && amount < (Number(original.partials && original.partials[editingInstallmentIndex || 0]) || 0)) {
    showToast(t('Tutar, ödenmiş tutardan az olamaz.')); return;
  }
  if (original && editingInstallmentIndex !== null && original.installmentCount > 1) {
    pendingDebtSave = { debt: debt, installmentIndex: editingInstallmentIndex };
    const scopeInfo = document.getElementById('edit-scope-info');
    scopeInfo.textContent = t('{label} taksit · {amount} · {date}', { label: (editingInstallmentIndex + 1) + '/' + original.installmentCount, amount: formatMoney(amount, original.currency), date: formatDateTR(due) });
    document.getElementById('modal-edit-scope').classList.remove('hidden');
    return;
  }
  persistDebt(debt, false);
}
function persistDebt(debt, wasEdited, editedInstallment) {
  if (!canChangeRecords()) return false;
  const editId = editingDebtId;
  const returnMonth = debtReturnMonth;
  const nextDebts = debts.slice();
  if (editingDebtId) {
    const idx = nextDebts.findIndex(function(d) { return d.id === editingDebtId; });
    if (idx < 0) return false;
    nextDebts[idx] = debt;
  } else {
    nextDebts.push(debt);
  }
  const savedScope = debtNameScope(debt);
  const savedKey = normalizeNameKey(debt.name);
  if (!commitData({ debts: nextDebts, hiddenNames: hiddenNames.filter(function(x) {
    const raw = String(x || ''), colon = raw.indexOf(':');
    if (colon >= 0) return !(raw.substring(0, colon) === savedScope && normalizeNameKey(raw.substring(colon + 1)) === savedKey);
    return normalizeNameKey(raw) !== savedKey;
  }) })) return false;
  const date = editedInstallment?.dueDate || debt.startDate;
  const amount = editedInstallment?.amount ?? debt.installmentAmount;
  const detail = debt.name + ' · ' + formatDateTR(date) + ' · ' + formatMoney(amount, debt.currency) + ((debt.installmentCount || 1) > 1 ? t(' · {count} taksit', { count: debt.installmentCount }) : '');
  document.getElementById('modal-edit-scope').classList.add('hidden');
  closeDebtModal(false, true);
  renderAll();
  if (editId || wasEdited) {
    if (isGoldCurrency(debt.currency)) openGoldModal();
    else if (returnMonth) openMonthDebts(returnMonth, monthTitleFromKey(returnMonth));
    showToast(t('{detail} olarak güncellendi', { detail: detail }), 5200);
  } else if (isGoldCurrency(debt.currency)) {
    openGoldModal();
    showToast(t(debt.direction === 'receivable' ? 'Altın alacağı eklendi' : 'Altın borcu eklendi'));
  } else showDebtSavedModal(debt, returnMonth);
  scheduleDueNotifications();
  return true;
}
function showDebtSavedModal(debt, returnMonth) {
  savedDebtId = debt.id;
  if (returnMonth !== undefined) savedDebtReturnMonth = returnMonth;
  document.getElementById('modal-month-debts').classList.add('hidden');
  document.getElementById('saved-debt-name').textContent = debt.name;
  document.getElementById('saved-debt-date').textContent = formatDateTR(debt.startDate);
  document.getElementById('saved-debt-amount').textContent = formatMoney(debt.installmentAmount, debt.currency);
  const count = debt.installmentCount || 1;
  const row = document.getElementById('saved-debt-installments-row');
  if (count > 1) {
    document.getElementById('saved-debt-installments').textContent = t('{count} taksit · Her taksit {amount}', { count: count, amount: formatMoney(debt.installmentAmount, debt.currency) });
    row.classList.remove('hidden');
  } else row.classList.add('hidden');
  document.getElementById('modal-debt-saved').classList.remove('hidden');
}
function closeDebtSavedModal(returnToMonth) {
  const monthKey = savedDebtReturnMonth;
  document.getElementById('modal-debt-saved').classList.add('hidden');
  savedDebtId = null;
  savedDebtReturnMonth = null;
  if (returnToMonth !== false && monthKey) openMonthDebts(monthKey, monthTitleFromKey(monthKey));
}
function editSavedDebt() {
  const id = savedDebtId;
  const monthKey = savedDebtReturnMonth;
  closeDebtSavedModal(false);
  if (id) openDebtModal(id, null, monthKey, !!monthKey);
}
function cancelDebtScope() {
  document.getElementById('modal-edit-scope').classList.add('hidden');
  pendingDebtSave = null;
}
function applyDebtEdit(scope) {
  if (!pendingDebtSave || !canChangeRecords()) return;
  const draft = pendingDebtSave.debt;
  const installmentIndex = pendingDebtSave.installmentIndex;
  const original = debts.find(function(d) { return d.id === draft.id; });
  if (!original) { cancelDebtScope(); return; }
  const old = normalizeDebtPayments(copyRecords(original));
  if (installmentRemaining(old, installmentIndex) <= 0) { cancelDebtScope(); return; }
  const change = { amount: draft.installmentAmount, dueDate: draft.startDate };
  const overrides = { ...old.installmentOverrides };
  const updated = { ...old, installmentOverrides: overrides };
  const changedIndices = scope === 'all'
    ? Array.from({ length: old.installmentCount }, function(_, i) { return i; }).filter(function(i) { return installmentRemaining(old, i) > 0; })
    : [installmentIndex];
  if (changedIndices.some(function(i) { return change.amount < (Number(old.partials[i]) || 0); })) {
    showToast(t('Tutar, ödenmiş tutardan az olamaz.')); return;
  }
  if (scope === 'all') {
    for (let i = 0; i < old.installmentCount; i++) {
      const existing = old.installmentOverrides && old.installmentOverrides[i];
      const completed = installmentRemaining(old, i) <= 0;
      if (!completed) {
        overrides[i] = Object.assign({}, existing || {}, { amount: change.amount });
      }
    }
  }
  overrides[installmentIndex] = Object.assign({}, overrides[installmentIndex] || {}, change);
  updated.totalAmount = round2(Array.from({ length: old.installmentCount }, function(_, i) { return installmentFullAmount(updated, i); }).reduce(function(sum, amount) { return sum + amount; }, 0));
  if (updated.totalAmount > amountLimitForCurrency(updated.currency || 'TRY')) { showToast(t('Bu para birimi için izin verilen en yüksek toplam tutar aşıldı')); return; }
  recomputePaidInstallments(updated);
  persistDebt(updated, true, change);
}
function editDebt(id, installmentIndex) { openDebtModal(id, installmentIndex); }
async function deleteDebt(id) {
  if (!canChangeRecords()) return;
  const debt = debts.find(function(d) { return d.id === id; });
  if (!debt) return;
  const deleteText = debt.direction === 'receivable' ? '“{name}” alacağı silinsin mi?' : '“{name}” borcu silinsin mi?';
  if (!(await requestConfirmation(deleteText, { name: debt.name })) || !canChangeRecords()) return;
  if (!debts.some(function(d) { return d.id === id; })) return;
  const removedPayments = payments.filter(function(p) { return !p.dayId && p.debtId === id; });
  const adjustmentIds = new Set(removedPayments.map(function(p) { return p.adjustmentId; }).filter(Boolean));
  const nextGold = copyRecords(gold);
  removedPayments.forEach(function(p) {
    if (p.goldUsed && ['gram', 'quarter'].includes(p.goldUsed.key)) {
      nextGold[p.goldUsed.key] = round2(Number(nextGold[p.goldUsed.key] || 0) + Number(p.goldUsed.amount || 0));
    }
  });
  if (debt.direction === 'receivable' && isGoldCurrency(debt.currency)) {
    const collected = [];
    if (debt.goldCollection) collected.push(debt.goldCollection);
    if (debt.goldCollections) Object.values(debt.goldCollections).forEach(function(c) { if (c) collected.push(c); });
    const byKey = { gram: 0, quarter: 0 };
    collected.forEach(function(c) {
      const key = c.key || goldKeyForCurrency(c.currency || debt.currency);
      byKey[key] = round2(byKey[key] + Number(c.amount || 0));
    });
    for (const key of ['gram', 'quarter']) {
      if (byKey[key] > Number(nextGold[key] || 0)) {
        showToast(t('Bu alacaktan eklenen altın artık elde olmadığı için kayıt silinemiyor')); return;
      }
      nextGold[key] = round2(Number(nextGold[key] || 0) - byKey[key]);
    }
  }
  if (!commitData({
    debts: debts.filter(function(d) { return d.id !== id; }),
    payments: payments.filter(function(p) { return p.dayId || p.debtId !== id; }),
    adjustments: adjustments.filter(function(a) { return !adjustmentIds.has(a.id); }),
    gold: nextGold
  })) return;
  showToast(t(debt.direction === 'receivable' ? 'Alacak silindi' : 'Borç silindi'));
  renderAll();
  scheduleDueNotifications();
}
let incomeType = 'recurring';
function setIncomeType(type) {
  incomeType = type === 'once' ? 'once' : 'recurring';
  const rec = document.getElementById('income-type-recurring');
  const once = document.getElementById('income-type-once');
  const wrap = document.getElementById('income-date-wrap');
  const hint = document.getElementById('income-type-hint');
  const amtLbl = document.getElementById('income-amount-label');
  const dateEl = document.getElementById('income-date');
  if (rec && once) {
    if (incomeType === 'recurring') {
      rec.className = 'py-3 px-2 rounded-xl border-2 border-emerald-500 bg-emerald-50 text-emerald-700 text-sm font-semibold';
      once.className = 'py-3 px-2 rounded-xl border-2 border-gray-200 bg-white text-gray-600 text-sm font-medium';
    } else {
      once.className = 'py-3 px-2 rounded-xl border-2 border-emerald-500 bg-emerald-50 text-emerald-700 text-sm font-semibold';
      rec.className = 'py-3 px-2 rounded-xl border-2 border-gray-200 bg-white text-gray-600 text-sm font-medium';
    }
  }
  if (wrap) wrap.classList.toggle('hidden', incomeType !== 'once');
  if (hint) {
    hint.textContent = t(incomeType === 'once'
      ? 'Sadece seçtiğin ayda görünür, diğer aylara yansımaz.'
      : 'Maaş, kira gibi. Girdiğin aydan itibaren her aya yansır.');
  }
  if (amtLbl) amtLbl.textContent = t(incomeType === 'once' ? 'Tutar' : 'Aylık Tutar');
  if (dateEl && !dateEl.value) dateEl.value = todayStr();
}
function readIncomeFormSnapshot() {
  return JSON.stringify({
    name: document.getElementById('income-name').value,
    amount: document.getElementById('income-amount').value,
    currency: document.getElementById('income-currency').value,
    type: incomeType,
    date: document.getElementById('income-date').value
  });
}
function openIncomeModal(id) {
  if (!canChangeRecords()) return;
  editingIncomeId = typeof id === 'string' ? id : null;
  const existing = editingIncomeId && incomes.find(function(i) { return i.id === editingIncomeId; });
  const monthKey = selectedIncomeMonthKey();
  const effective = existing ? incomeStateForMonth(existing, monthKey) : null;
  document.getElementById('income-name').value = existing ? existing.name : '';
  document.getElementById('income-amount').value = existing ? effective.amount : '';
  fillCurrencySelects();
  document.getElementById('income-currency').value = existing ? effective.currency : 'TRY';
  const dateEl = document.getElementById('income-date');
  if (dateEl) dateEl.value = existing && existing.type === 'once' ? existing.date : dateForMonthDay(monthKey, Number(todayStr().substring(8, 10)));
  setIncomeType(existing ? (existing.type || 'recurring') : 'recurring');
  const lockType = !!existing;
  document.getElementById('income-type-recurring').disabled = lockType;
  document.getElementById('income-type-once').disabled = lockType;
  const title = document.getElementById('income-modal-title');
  if (title) title.textContent = t(existing ? 'Geliri Düzenle' : 'Gelir Ekle');
  document.getElementById('modal-income').classList.remove('hidden');
  incomeFormInitial = readIncomeFormSnapshot();
}
async function closeIncomeModal(force) {
  if (!force && incomeFormInitial !== null && readIncomeFormSnapshot() !== incomeFormInitial) {
    const save = await requestConfirmation('Gelir bilgilerinde kaydedilmemiş değişiklikler var. Kaydetmek istiyor musunuz?', {}, { title: 'Kaydedilmemiş değişiklik', accept: 'Kaydet', cancel: 'Kaydetme', tone: 'income' });
    if (save) { saveIncome({ preventDefault: function() {} }); return false; }
  }
  document.getElementById('modal-income').classList.add('hidden');
  editingIncomeId = null;
  pendingIncomeEdit = null;
  incomeFormInitial = null;
  document.getElementById('income-type-recurring').disabled = false;
  document.getElementById('income-type-once').disabled = false;
  return true;
}
function editIncome(id) { openIncomeModal(id); }
function closeIncomeModal() {
  document.getElementById('modal-income').classList.add('hidden');
}
function saveIncome(e) {
  e.preventDefault();
  if (!canChangeRecords()) return;
  const name = document.getElementById('income-name').value.trim();
  const amount = parseFloat(document.getElementById('income-amount').value);
  const currency = document.getElementById('income-currency').value || 'TRY';
  const type = incomeType === 'once' ? 'once' : 'recurring';
  const selectedMonth = selectedIncomeMonthKey();
  const dateVal = (document.getElementById('income-date') && document.getElementById('income-date').value) || dateForMonthDay(selectedMonth, Number(todayStr().substring(8, 10)));
  if (!name || name.length > 100 || !Number.isFinite(amount) || amount <= 0 || !hasMaxTwoDecimals(amount)) {
    showToast(t('Eksik veya geçersiz bilgi · tutar en fazla 2 ondalık olabilir')); return;
  }
  if (amount > amountLimitForCurrency(currency)) { showToast(t('Bu para birimi için izin verilen en yüksek tutar aşıldı')); return; }
  if (type === 'once' && !dateVal) { showToast(t('Tarih seçin')); return; }
  const existing = editingIncomeId && incomes.find(function(i) { return i.id === editingIncomeId; });
  if (existing) {
    if (existing.source === 'gold_sale') { showToast(t('Bozdurulan altın geliri doğrudan düzenlenemez')); return; }
    const candidate = Object.assign({}, copyRecords(existing), { name: name });
    if ((existing.type || 'recurring') === 'once') {
      candidate.amount = round2(amount);
      candidate.currency = currency;
      candidate.date = dateVal;
      candidate.startMonth = dateVal.substring(0, 7);
      if (!commitData({ incomes: incomes.map(function(i) { return i.id === candidate.id ? candidate : i; }) })) return;
      closeIncomeModal(true); renderAll(); showToast(t('Gelir güncellendi')); return;
    }
    const monthKey = selectedIncomeMonthKey();
    const currentState = incomeStateForMonth(existing, monthKey);
    if (Math.abs(currentState.amount - amount) > 0.000001 || currentState.currency !== currency) {
      pendingIncomeEdit = { candidate: candidate, amount: round2(amount), currency: currency, monthKey: monthKey };
      document.getElementById('income-edit-scope-info').textContent = t('{name} · yeni değer {amount}', { name: name, amount: formatMoney(amount, currency) });
      document.getElementById('modal-income-edit-scope').classList.remove('hidden');
      return;
    }
    if (!commitData({ incomes: incomes.map(function(i) { return i.id === candidate.id ? candidate : i; }) })) return;
    closeIncomeModal(true); renderAll(); showToast(t('Gelir güncellendi')); return;
  }
  const startMonth = type === 'once' ? dateVal.substring(0, 7) : selectedMonth;
  const income = {
    id: uid(), name: name, amount: round2(amount), currency: currency, type: type,
    date: type === 'once' ? dateVal : null, startMonth: startMonth,
    excludedMonths: type === 'recurring' ? [] : undefined,
    versions: type === 'recurring' ? [] : undefined,
    createdAt: new Date().toISOString()
  };
  if (!commitData({ incomes: incomes.concat([income]) })) return;
  closeIncomeModal(true);
  showToast(t(type === 'once' ? 'Tek seferlik gelir eklendi' : 'Düzenli gelir eklendi'));
  renderAll();
}
function applyIncomeEdit(scope) {
  if (!pendingIncomeEdit || !canChangeRecords()) return;
  const candidate = copyRecords(pendingIncomeEdit.candidate);
  const monthKey = pendingIncomeEdit.monthKey;
  const current = incomes.find(function(i) { return i.id === candidate.id; });
  if (!current) { cancelIncomeEditScope(); return; }
  const newAmount = round2(pendingIncomeEdit.amount);
  const newCurrency = pendingIncomeEdit.currency;
  if (scope === 'all') {
    candidate.amount = newAmount;
    candidate.currency = newCurrency;
    candidate.versions = [];
  } else {
    candidate.amount = Number(current.amount) || 0;
    candidate.currency = current.currency || 'TRY';
    candidate.versions = (current.versions || []).filter(function(v) { return v.effectiveMonth < monthKey; });
    if (monthKey <= candidate.startMonth) {
      candidate.amount = newAmount;
      candidate.currency = newCurrency;
    } else {
      candidate.versions.push({ effectiveMonth: monthKey, amount: newAmount, currency: newCurrency });
    }
  }
  if (!commitData({ incomes: incomes.map(function(i) { return i.id === candidate.id ? candidate : i; }) })) return;
  document.getElementById('modal-income-edit-scope').classList.add('hidden');
  pendingIncomeEdit = null;
  closeIncomeModal(true);
  renderAll();
  showToast(t('Gelir güncellendi'));
}
function cancelIncomeEditScope() {
  document.getElementById('modal-income-edit-scope').classList.add('hidden');
  pendingIncomeEdit = null;
}
async function deleteIncome(id) {
  if (!canChangeRecords()) return;
  const income = incomes.find(function(i) { return i.id === id; });
  if (!income) return;
  if ((income.type || 'recurring') === 'recurring') {
    pendingIncomeDelete = { id: id, monthKey: selectedIncomeMonthKey() };
    document.getElementById('income-delete-scope-info').textContent = t('{name} · {month}', { name: income.name, month: monthTitleFromKey(pendingIncomeDelete.monthKey) });
    document.getElementById('modal-income-delete-scope').classList.remove('hidden');
    return;
  }
  if (!(await requestConfirmation('“{name}” tek seferlik geliri silinsin mi?', { name: income.name }, { tone: 'income' })) || !canChangeRecords()) return;
  const changes = { incomes: incomes.filter(function(i) { return i.id !== id; }) };
  if (income.source === 'gold_sale' && income.goldSale) {
    const nextGold = copyRecords(gold);
    const key = income.goldSale.key;
    nextGold[key] = round2(Number(nextGold[key] || 0) + Number(income.goldSale.amount || 0));
    changes.gold = nextGold;
  }
  if (!commitData(changes)) return;
  showToast(t('Gelir silindi')); renderAll();
}
function closeIncomeDeleteScope() {
  document.getElementById('modal-income-delete-scope').classList.add('hidden');
  pendingIncomeDelete = null;
}
function applyIncomeDelete(scope) {
  if (!pendingIncomeDelete || !canChangeRecords()) return;
  const target = incomes.find(function(i) { return i.id === pendingIncomeDelete.id; });
  if (!target) { closeIncomeDeleteScope(); return; }
  const monthKey = pendingIncomeDelete.monthKey;
  let next = incomes.slice();
  if (scope === 'all' || (scope === 'from-month' && monthKey <= target.startMonth)) {
    next = next.filter(function(i) { return i.id !== target.id; });
  } else {
    const updated = copyRecords(target);
    if (scope === 'from-month') updated.endMonth = previousMonthKey(monthKey);
    else updated.excludedMonths = Array.from(new Set((updated.excludedMonths || []).concat([monthKey]))).sort();
    next = next.map(function(i) { return i.id === updated.id ? updated : i; });
  }
  if (!commitData({ incomes: next })) return;
  closeIncomeDeleteScope(); renderAll(); showToast(t('Gelir güncellendi'));
}
function openSettings() {
  document.getElementById('modal-settings').classList.remove('hidden');
  notificationGuide?.next();
}
function closeSettings() { document.getElementById('modal-settings').classList.add('hidden'); }
function updateAccessibleActions() {
  const labels = {
    'closeDebtModal()': 'Geri', 'closeIncomeModal()': 'Geri', 'closeMonthDebtsModal()': 'Geri',
    'closeNamePicker()': 'Kapat', 'openNamePicker()': 'Kayıtlı borç adlarını aç'
  };
  document.querySelectorAll('button').forEach(function(button) {
    const action = button.getAttribute('onclick') || '';
    const label = labels[action] || (button.id === 'btn-pick-name' ? labels['openNamePicker()'] : null);
    if (label && !button.textContent.trim()) button.setAttribute('aria-label', t(label));
  });
}
function updateBottomActionsHeight() {
  const footer = document.getElementById('bottom-actions');
  if (footer) document.documentElement.style.setProperty('--bottom-actions-height', footer.getBoundingClientRect().height + 'px');
}
function changeAppLanguage(language) {
  if (!BorcI18n.setLanguage(language)) {
    document.getElementById('app-language').value = BorcI18n.getLanguage();
    showToast(t('Dil tercihi kaydedilemedi'));
    return;
  }
  // Refresh displayed text, never reset forms, records, selected month or the payment queue.
  document.getElementById('debt-modal-title').textContent = t(editingInstallmentIndex !== null ? 'Taksiti Düzenle' : (editingDebtId ? 'Borcu Düzenle' : 'Yeni Borç Ekle'));
  updateAccessibleActions();
  renderConfirmation();
  updateSyncUI();
  renderAll();
  renderMonthsNavigator();
  renderPaymentHistory();
  setIncomeType(incomeType);
  updateInstallmentPreview();
  if (savedDebtId && !document.getElementById('modal-debt-saved').classList.contains('hidden')) {
    const saved = debts.find(function(debt) { return debt.id === savedDebtId; });
    if (saved) showDebtSavedModal(saved);
  }
  if (pendingDebtSave) {
    const draft = pendingDebtSave.debt;
    const old = debts.find(function(debt) { return debt.id === draft.id; });
    if (old) document.getElementById('edit-scope-info').textContent = t('{label} taksit · {amount} · {date}', { label: (pendingDebtSave.installmentIndex + 1) + '/' + old.installmentCount, amount: formatMoney(draft.installmentAmount, old.currency), date: formatDateTR(draft.startDate) });
  }
  if (pendingPay) {
    const debt = debts.find(function(item) { return item.id === pendingPay.debtId; });
    if (debt) {
      document.getElementById('partial-info').textContent = t('{name} — kalan: {amount}', { name: debt.name, amount: formatMoney(installmentRemaining(debt, pendingPay.installmentIndex), debt.currency) });
      document.getElementById('pay-source-info').textContent = debt.name + ' — ' + formatMoney(pendingPay.amount, debt.currency);
    }
  }
  const toast = document.getElementById('toast');
  toast.classList.remove('opacity-100');
  toast.classList.add('opacity-0');
  updateBottomActionsHeight();
}
function openLegalInfo() {
  closeSettings();
  document.getElementById('modal-legal').classList.remove('hidden');
}
function closeLegalInfo() { document.getElementById('modal-legal').classList.add('hidden'); }
function openMonthsModal(year) {
  closeSettings();
  monthsViewYear = Number.isInteger(year) ? year : monthsViewYear;
  monthListReturnToNavigator = false;
  renderMonthsNavigator();
  document.getElementById('modal-months').classList.remove('hidden');
}
function changeMonthsYear(delta) {
  monthsViewYear += delta;
  renderMonthsNavigator();
}
function jumpMonthsYear() {
  monthsViewYear = new Date().getFullYear();
  renderMonthsNavigator();
}
function renderMonthsNavigator() {
  const list = document.getElementById('months-list');
  list.innerHTML = '';
  document.getElementById('months-year-label').textContent = monthsViewYear;
  const months = Array.from({ length: 12 }, function(_, index) {
    const key = monthsViewYear + '-' + String(index + 1).padStart(2, '0');
    return { key: key, name: monthTitleFromKey(key) };
  });
  months.forEach(function(m) {
    const items = getActiveInstallments().filter(function(it) { return it.dueDate.substring(0, 7) === m.key; });
    const totalByCur = {};
    items.forEach(function(it) {
      const tl = isGoldCurrency(it.currency) ? approximateTL(it.amount, it.currency) : null;
      const c = tl !== null ? 'TRY' : (it.currency || 'TRY');
      totalByCur[c] = (totalByCur[c] || 0) + (tl !== null ? tl : it.amount);
    });
    const totalStr = Object.keys(totalByCur).map(function(c) { return formatMoney(totalByCur[c], c); }).join(' · ') || '—';
    const el = document.createElement('button');
    el.className = 'w-full flex items-center justify-between p-3.5 rounded-xl bg-gray-50 hover:bg-blue-50 text-left';
    el.innerHTML = '<span class="font-medium text-gray-900">' + m.name + '</span><span class="text-sm text-gray-600">' + totalStr + '</span>';
    el.onclick = function() { openMonthDebts(m.key, m.name); };
    list.appendChild(el);
  });
}
function closeMonthsModal() { document.getElementById('modal-months').classList.add('hidden'); }
function openMonthDebts(monthKey, title) {
  if (!document.getElementById('modal-months').classList.contains('hidden')) monthListReturnToNavigator = true;
  closeMonthsModal();
  selectedMonthContext = monthKey;
  document.getElementById('month-debts-title').textContent = title;
  const list = document.getElementById('month-debts-list');
  const empty = document.getElementById('month-debts-empty');
  const totalEl = document.getElementById('month-debts-total');
  list.innerHTML = '';
  const items = getActiveInstallments().filter(function(it) { return it.dueDate.substring(0, 7) === monthKey; });
  if (items.length === 0) {
    empty.classList.remove('hidden');
    totalEl.textContent = '';
    document.getElementById('modal-month-debts').classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');
  const byCur = {};
  items.forEach(function(item) {
    const tl = isGoldCurrency(item.currency) ? approximateTL(item.amount, item.currency) : null;
    const c = tl !== null ? 'TRY' : (item.currency || 'TRY');
    byCur[c] = (byCur[c] || 0) + (tl !== null ? tl : item.amount);
    const el = document.createElement('div');
    el.className = 'bg-white rounded-xl p-3.5 card-shadow flex items-center justify-between';
    const editAction = item.isDay
      ? '<button type="button" onclick="closeMonthDebtsModal();openDayModal(\'' + item.dayId + '\')" class="px-2 h-9 rounded-lg bg-amber-100 text-amber-700 text-xs">' + t('Günü düzenle') + '</button>'
      : '<button type="button" onclick="editDebtFromMonth(\'' + item.debtId + '\', ' + item.installmentIndex + ', \'' + monthKey + '\')" class="w-9 h-9 rounded-lg bg-gray-100 text-gray-600" aria-label="' + t('Borcu düzenle') + '" title="' + t('Düzenle') + '"><i class="fas fa-pen"></i></button><button type="button" onclick="deleteDebtFromMonth(\'' + item.debtId + '\', \'' + monthKey + '\')" class="w-7 h-7 text-gray-300 hover:text-red-500" aria-label="' + t('Borcu sil') + '" title="' + t('Sil') + '"><i class="fas fa-trash-alt"></i></button>';
    el.innerHTML = '<div class="min-w-0"><p class="font-medium text-gray-900 truncate">' + escapeHtml(item.name) + '</p><p class="text-xs text-gray-500">' + formatDateTR(item.dueDate) + (item.installmentLabel ? ' · ' + item.installmentLabel : '') + '</p></div><div class="flex items-center gap-1.5 shrink-0"><p class="font-semibold text-gray-800">' + primaryDebtAmount(item) + '</p>' + editAction + '</div>';
    list.appendChild(el);
  });
  totalEl.textContent = t('Toplam: {total}', { total: formatTotals(byCur) });
  document.getElementById('modal-month-debts').classList.remove('hidden');
}
async function deleteDebtFromMonth(id, monthKey) {
  await deleteDebt(id);
  if (!document.getElementById('modal-month-debts').classList.contains('hidden')) {
    openMonthDebts(monthKey, monthTitleFromKey(monthKey));
  }
}
function monthTitleFromKey(monthKey) {
  return new Intl.DateTimeFormat(getLocale(), { month: 'long', year: 'numeric' }).format(new Date(monthKey + '-15T12:00:00'));
}
function editDebtFromMonth(id, installmentIndex, monthKey) {
  document.getElementById('modal-month-debts').classList.add('hidden');
  openDebtModal(id, installmentIndex, monthKey, true);
}
function closeMonthDebtsModal() {
  document.getElementById('modal-month-debts').classList.add('hidden');
  selectedMonthContext = null;
  if (monthListReturnToNavigator) document.getElementById('modal-months').classList.remove('hidden');
}
function exportData(data) {
  data = data || { version: 6, debts: debts, incomes: incomes, adjustments: adjustments, payments: payments, hiddenNames: hiddenNames, gold: gold, days: days, exportedAt: new Date().toISOString() };
  const json = JSON.stringify(data, null, 2);
  const stamp = new Date();
  const fileName = 'borc-takip-' + todayStr() + '-' + String(stamp.getHours()).padStart(2, '0') + String(stamp.getMinutes()).padStart(2, '0') + '.json';
  closeSettings();
  const cap = window.Capacitor;
  const FS = cap && cap.Plugins && cap.Plugins.Filesystem;
  const Share = cap && cap.Plugins && cap.Plugins.Share;
  if (!FS) { downloadFallback(json, fileName); return; }
  const writeTo = function(dir) {
    return FS.writeFile({ path: fileName, data: json, directory: dir, encoding: 'utf8', recursive: true }).then(function() {
      return FS.getUri({ path: fileName, directory: dir }).then(function(u) {
        return { dir: dir, uri: u && u.uri };
      }).catch(function() { return { dir: dir, uri: null }; });
    });
  };
  const afterSaved = function(res) {
    const labels = { DOCUMENTS: 'Documents', EXTERNAL_STORAGE: t('Harici depolama'), DATA: t('Uygulama klasörü'), CACHE: t('Geçici uygulama klasörü') };
    showToast(t('Kaydedildi: {path}', { path: (labels[res.dir] || res.dir) + ' / ' + fileName }));
    if (Share && res.uri) {
      return Share.share({ title: t('Borç Takip yedek'), text: fileName, url: res.uri, dialogTitle: t('Dosyayı kaydet veya paylaş') }).catch(function() {});
    }
  };
  const tryDirs = function(dirs, i) {
    if (i >= dirs.length) { downloadFallback(json, fileName); return; }
    writeTo(dirs[i]).then(afterSaved).catch(function() { tryDirs(dirs, i + 1); });
  };
  const start = function() { tryDirs(['DOCUMENTS', 'EXTERNAL_STORAGE', 'DATA', 'CACHE'], 0); };
  if (FS.requestPermissions) FS.requestPermissions().then(start).catch(start);
  else start();
}
function downloadFallback(json, fileName) {
  fileName = fileName || ('borc-takip-' + todayStr() + '.json');
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast(t('İndirildi: {file}', { file: fileName }));
}
function validateBackup(data, skipRelations) {
  const validRecord = function(record) {
    return record && typeof record === 'object' && !Array.isArray(record) && validId(record.id);
  };
  const validId = function(value) { return typeof value === 'string' && /^[a-zA-Z0-9_-]+$/.test(value); };
  const uniqueRecords = function(records) {
    return Array.isArray(records) && records.every(validRecord) && new Set(records.map(function(r) { return r.id; })).size === records.length;
  };
  const validDate = function(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parts = value.split('-').map(Number);
    const check = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    return check.getUTCFullYear() === parts[0] && check.getUTCMonth() === parts[1] - 1 && check.getUTCDate() === parts[2];
  };
  const validMonth = function(value) { return typeof value === 'string' && /^\d{4}-\d{2}$/.test(value) && validDate(value + '-01'); };
  const validCurrency = function(record) { return !record.currency || CURRENCIES.some(function(c) { return c.code === record.currency; }); };
  const validAmount = function(value) { return typeof value === 'number' && Number.isFinite(value) && value >= 0; };
  const validMap = function(map, count, validate) {
    return map == null || map && typeof map === 'object' && !Array.isArray(map)
      && Object.entries(map).every(function(entry) {
        return /^(0|[1-9]\d*)$/.test(entry[0]) && Number(entry[0]) < count && validate(entry[1], Number(entry[0]));
      });
  };
  const validGold = function(g) {
    return g === undefined || g && typeof g === 'object' && !Array.isArray(g)
      && validAmount(Number(g.gram || 0)) && hasMaxThreeDecimals(Number(g.gram || 0)) && Number(g.gram || 0) <= MAX_AMOUNTS.GOLD_GRAM
      && isWholeQuarter(Number(g.quarter || 0)) && Number(g.quarter || 0) <= MAX_AMOUNTS.GOLD_QUARTER
      && g.prices && validAmount(Number(g.prices.gram || 0)) && validAmount(Number(g.prices.quarter || 0));
  };
  const validDayActionMap = function(map, type) {
    if (map == null) return true;
    if (!map || typeof map !== 'object' || Array.isArray(map)) return false;
    return Object.entries(map).every(function(entry) {
      if (!validMonth(entry[0])) return false;
      const r = entry[1];
      if (r === true && type === 'paid') return true;
      if (!r || typeof r !== 'object' || Array.isArray(r) || !validAmount(Number(r.amount || 0))) return false;
      if (r.currency != null && !isGoldCurrency(r.currency)) return false;
      if (r.key != null && !['gram', 'quarter'].includes(r.key)) return false;
      return true;
    });
  };
  const validDays = function(rows) { return rows === undefined || uniqueRecords(rows) && rows.every(function(day) {
    if (!(typeof day.name === 'string' && validMonth(day.startMonth) && Number.isInteger(day.dueDay) && day.dueDay >= 1 && day.dueDay <= 31 && isGoldCurrency(day.currency)
      && validDayActionMap(day.paidMonths, 'paid') && validDayActionMap(day.receivedMonths, 'received')
      && Array.isArray(day.versions) && day.versions.length > 0)) return false;
    const versionMonths = day.versions.map(function(v) { return v && v.effectiveMonth; });
    if (new Set(versionMonths).size !== versionMonths.length || versionMonths.some(function(m) { return !validMonth(m) || m < day.startMonth; })) return false;
    if (!versionMonths.includes(day.startMonth)) return false;
    return day.versions.every(function(v) {
      const vc = v.currency || day.currency;
      const vd = Number(v.dueDay || day.dueDay);
      return isGoldCurrency(vc) && Number.isInteger(vd) && vd >= 1 && vd <= 31
        && uniqueRecords(v.slots) && v.slots.length >= 2
        && v.slots.some(function(s) { return !!s.isMine; })
        && v.slots.every(function(s) {
          return typeof s.name === 'string' && validAmount(s.amount) && s.amount > 0 && s.amount <= amountLimitForCurrency(vc)
            && typeof s.isMine === 'boolean' && (vc === 'GOLD_QUARTER' ? isWholeQuarter(s.amount) : hasMaxThreeDecimals(s.amount));
        });
    });
  }); };
  if (!data || !uniqueRecords(data.debts) || !data.debts.every(function(d) {
    const count = d.installmentCount ?? 1;
    return validRecord(d) && validCurrency(d) && typeof d.name === 'string' && d.name.length <= 100 && validDate(d.startDate)
      && (d.direction === undefined || d.direction === 'payable' || d.direction === 'receivable')
      && validAmount(d.installmentAmount ?? d.totalAmount)
      && ((d.currency || 'TRY') === 'GOLD_QUARTER' ? isWholeQuarter(d.installmentAmount ?? d.totalAmount) : ((d.currency || 'TRY') === 'GOLD_GRAM' ? hasMaxThreeDecimals(d.installmentAmount ?? d.totalAmount) : hasMaxTwoDecimals(d.installmentAmount ?? d.totalAmount)))
      && Number(d.installmentAmount ?? d.totalAmount) <= amountLimitForCurrency(d.currency || 'TRY')
      && (d.totalAmount === undefined || validAmount(d.totalAmount) && d.totalAmount <= amountLimitForCurrency(d.currency || 'TRY'))
      && Number.isInteger(count) && count >= 1 && count <= 120
      && Number.isInteger(d.paidInstallments ?? 0) && (d.paidInstallments ?? 0) >= 0 && (d.paidInstallments ?? 0) <= count
      && (d.paymentModel === undefined || d.paymentModel === 1)
      && validMap(d.installmentOverrides, count, function(o) {
        return o && typeof o === 'object' && !Array.isArray(o) && (o.amount == null || validAmount(o.amount) && ((d.currency || 'TRY') === 'GOLD_GRAM' ? hasMaxThreeDecimals(o.amount) : ((d.currency || 'TRY') === 'GOLD_QUARTER' ? isWholeQuarter(o.amount) : hasMaxTwoDecimals(o.amount)))) && (o.dueDate == null || validDate(o.dueDate));
      })
      && validMap(d.partials, count, function(value, index) {
        const dc = d.currency || 'TRY';
        const precisionOk = dc === 'GOLD_GRAM' ? hasMaxThreeDecimals(value) : (dc === 'GOLD_QUARTER' ? isWholeQuarter(value) : hasMaxTwoDecimals(value));
        return validAmount(value) && precisionOk && value <= installmentFullAmount(d, index);
      });
  })) throw new Error(t('Geçersiz borç kayıtları'));
  if (!(data.incomes === undefined || uniqueRecords(data.incomes) && data.incomes.every(function(i) {
    return validRecord(i) && validCurrency(i) && typeof i.name === 'string' && i.name.length <= 100
      && validAmount(i.amount) && hasMaxTwoDecimals(i.amount) && i.amount <= amountLimitForCurrency(i.currency || 'TRY')
      && (i.type === undefined || i.type === 'once' || i.type === 'recurring')
      && (!i.startMonth || validMonth(i.startMonth)) && (!i.endMonth || validMonth(i.endMonth))
      && (i.excludedMonths === undefined || Array.isArray(i.excludedMonths) && i.excludedMonths.every(validMonth))
      && (i.versions === undefined || Array.isArray(i.versions) && i.versions.every(function(v) {
        const vc = v && (v.currency || i.currency || 'TRY');
        return v && validMonth(v.effectiveMonth) && validAmount(Number(v.amount)) && hasMaxTwoDecimals(v.amount)
          && CURRENCIES.some(function(c) { return c.code === vc; }) && !isGoldCurrency(vc)
          && Number(v.amount) <= amountLimitForCurrency(vc);
      }))
      && (i.source === undefined || i.source === 'gold_sale')
      && (i.goldSale === undefined || i.source === 'gold_sale' && i.goldSale && ['gram','quarter'].includes(i.goldSale.key)
        && validAmount(Number(i.goldSale.amount)) && Number(i.goldSale.amount) > 0 && hasMaxTwoDecimals(i.goldSale.amount)
        && (i.goldSale.key !== 'quarter' || isWholeQuarter(i.goldSale.amount))
        && validAmount(Number(i.goldSale.unitPrice)) && Number(i.goldSale.unitPrice) > 0 && hasMaxTwoDecimals(i.goldSale.unitPrice)
        && ['manual','market'].includes(i.goldSale.rateSource))
      && (i.type !== 'once' || validDate(i.date || i.startMonth + '-01'));
  })) || !(data.adjustments === undefined || uniqueRecords(data.adjustments) && data.adjustments.every(function(a) {
    return validRecord(a) && validCurrency(a) && validAmount(a.amount) && validMonth(a.monthKey);
  })) || !(data.payments === undefined || uniqueRecords(data.payments) && data.payments.every(function(p) {
    return validRecord(p) && validCurrency(p) && validId(p.debtId) && typeof p.debtName === 'string'
      && Number.isInteger(p.installmentIndex) && p.installmentIndex >= 0 && p.installmentIndex < 120 && validAmount(p.amount) && p.amount > 0
      && (p.source === undefined || p.source === 'salary' || p.source === 'extra' || p.source === 'gold_holdings') && (p.adjustmentId == null || validId(p.adjustmentId))
      && (p.dayId == null || validId(p.dayId)) && (p.goldUsed == null || ['gram', 'quarter'].includes(p.goldUsed.key) && validAmount(p.goldUsed.amount) && p.goldUsed.amount > 0 && (p.goldUsed.key === 'gram' ? hasMaxThreeDecimals(p.goldUsed.amount) : isWholeQuarter(p.goldUsed.amount)))
      && (p.goldUnitPrice == null || validAmount(p.goldUnitPrice) && p.goldUnitPrice > 0 && hasMaxTwoDecimals(p.goldUnitPrice))
      && (p.goldRateSource == null || ['manual', 'market'].includes(p.goldRateSource))
      && ((p.currency || 'TRY') === 'GOLD_QUARTER' ? isWholeQuarter(p.amount) : ((p.currency || 'TRY') === 'GOLD_GRAM' ? hasMaxThreeDecimals(p.amount) : hasMaxTwoDecimals(p.amount)))
      && (p.paymentMonth == null || validMonth(p.paymentMonth))
      && validDate(p.dueDate) && typeof p.paidAt === 'string' && Number.isFinite(Date.parse(p.paidAt));
  })) || !(data.hiddenNames === undefined || Array.isArray(data.hiddenNames) && data.hiddenNames.every(function(n) { return typeof n === 'string'; })) || !validGold(data.gold) || !validDays(data.days)) {
    throw new Error(t('Geçersiz yedek kayıtları'));
  }
  if (!skipRelations) {
    const debtMap = new Map(data.debts.map(function(d) { return [d.id, d]; }));
    const adjustmentMap = new Map((data.adjustments || []).map(function(a) { return [a.id, a]; }));
    const usedAdjustments = new Set();
    (data.payments || []).forEach(function(p) {
      const debt = debtMap.get(p.debtId);
      if (debt && (p.installmentIndex >= (debt.installmentCount || 1) || (p.currency || 'TRY') !== (debt.currency || 'TRY'))) throw new Error(t('Geçersiz yedek kayıtları'));
      if (p.adjustmentId) {
        const adjustment = adjustmentMap.get(p.adjustmentId);
        const expectedAmount = p.cashAmount == null ? p.amount : p.cashAmount;
        const expectedCurrency = p.cashCurrency || p.currency || 'TRY';
        if (!adjustment || usedAdjustments.has(p.adjustmentId) || p.source !== 'salary' || adjustment.amount !== expectedAmount
          || (adjustment.currency || 'TRY') !== expectedCurrency || adjustment.monthKey !== (p.paymentMonth || p.dueDate.substring(0, 7))) throw new Error(t('Geçersiz yedek kayıtları'));
        usedAdjustments.add(p.adjustmentId);
      }
    });
  }
  return { ...data, incomes: data.incomes || [], adjustments: data.adjustments || [], payments: data.payments || [], hiddenNames: data.hiddenNames || [], gold: data.gold || { gram: 0, quarter: 0, prices: { gram: 0, quarter: 0 }, updatedAt: null }, days: data.days || [] };
}
function importData(event) {
  if (restoreLocked) { showToast(t('Kayıtların yükleniyor…')); event.target.value = ''; return; }
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async function(e) {
    if (restoreLocked) { showToast(t('Kayıtların yükleniyor…')); return; }
    try {
      const data = validateBackup(JSON.parse(e.target.result));
      if (hasLocalSyncData() || storageReadOnly) {
        if (!(await requestConfirmation('Dosyadaki {debts} borç ve {incomes} gelir kaydı telefondaki mevcut kayıtların yerini alacak. Devam edilsin mi?', { debts: data.debts.length, incomes: data.incomes.length }, { title: 'Verileri İçe Aktar', accept: 'Devam' }))) return;
      }
      if (restoreLocked || syncWriteBlocked) { canChangeRecords(); return; }
      if (!applySyncPayload(data, { dirty: true, replaceDamaged: true })) return;
      updateSyncUI();
      showToast(t('Veriler yüklendi'));
      renderAll();
    } catch (err) { showToast(t('Geçersiz dosya')); }
  };
  reader.readAsText(file);
  event.target.value = '';
  closeSettings();
}
async function clearAllData() {
  if (restoreLocked || syncWriteBlocked) { canChangeRecords(); return; }
  if (syncRunning) { showToast(t('Eşitlemenin bitmesini bekle')); return; }
  if (!(await requestConfirmation('Telefondaki kayıtlar silinecek, Drive yedeği korunacak. Otomatik eşitleme duraklatılacak. Devam edilsin mi?'))) return;
  if (restoreLocked || syncWriteBlocked || syncRunning) { showToast(t('Eşitlemenin bitmesini bekle')); return; }
  if (!applySyncPayload({ debts: [], incomes: [], adjustments: [], payments: [], hiddenNames: [], gold: { gram: 0, quarter: 0, prices: { gram: 0, quarter: 0 } }, days: [] }, { replaceDamaged: storageReadOnly, syncMeta: { paused: true, dirty: false, baseline: null, lastSync: null } })) return;
  updateSyncUI();
  showToast(t('Telefon kayıtları silindi'));
}
const GUIDE_SEEN = 'borc_takip_notification_guide_seen';
let notificationGuide = null;
let welcomeGoogleChoice = false;

async function startNotificationGuide() {
  const plugin = window.Capacitor?.Plugins?.LocalNotifications;
  if (!plugin?.checkPermissions || notificationGuide) return;
  try {
    if (localStorage.getItem(GUIDE_SEEN)) return;
    const permission = await plugin.checkPermissions();
    if (!['prompt', 'prompt-with-rationale'].includes(permission.display)) return;
    if (notificationGuide || localStorage.getItem(GUIDE_SEEN)) return;
    const settings = document.getElementById('btn-settings');
    const permissionButton = document.querySelector('button[onclick="requestNotifPermission()"]');
    if (!settings || !permissionButton) return;
    const frame = document.createElement('div');
    const bubble = document.createElement('div');
    bubble.id = 'notification-guide-tip';
    bubble.setAttribute('role', 'status');
    frame.style.cssText = 'position:fixed;z-index:110;pointer-events:none;border-radius:12px;box-shadow:0 0 0 3px #93c5fd,0 0 0 200vmax rgba(4,14,32,.76)';
    bubble.style.cssText = 'position:fixed;z-index:111;pointer-events:none;background:white;color:#152e52;padding:12px 16px;border-radius:14px;max-width:min(260px,calc(100vw - 32px));font-size:14px;font-weight:600;line-height:1.4;box-shadow:0 4px 18px #07152b55';
    document.body.append(frame, bubble);
    let target = settings;
    function position() {
      const r = target.getBoundingClientRect();
      Object.assign(frame.style, {left:r.left+'px', top:r.top+'px', width:r.width+'px', height:r.height+'px'});
      bubble.style.left = Math.max(12, Math.min(r.right-bubble.offsetWidth, window.innerWidth-bubble.offsetWidth-12))+'px';
      bubble.style.top = (r.bottom + bubble.offsetHeight + 20 < window.innerHeight ? r.bottom+12 : Math.max(8,r.top-bubble.offsetHeight-12))+'px';
    }
    function highlight(message) {
      bubble.textContent = t(message);
      target.setAttribute('aria-describedby', bubble.id);
      target.scrollIntoView({block:'nearest'});
      target.focus({preventScroll:true});
      position();
    }
    function guard(event) {
      if (!target.contains(event.target)) { event.preventDefault(); event.stopImmediatePropagation(); }
    }
    function keepFocus(event) {
      if (event.key === 'Tab') { event.preventDefault(); target.focus(); }
    }
    notificationGuide = {
      next() {
        target.removeAttribute('aria-describedby');
        target = permissionButton;
        target.closest('.slide-up')?.getAnimations().forEach(animation => animation.finish());
        highlight('Bildirim iznini vermek için buraya dokun.');
      },
      finish() {
        target.removeAttribute('aria-describedby');
        document.removeEventListener('click', guard, true);
        document.removeEventListener('keydown', keepFocus, true);
        document.removeEventListener('scroll', position, true);
        window.removeEventListener('resize', position);
        frame.remove(); bubble.remove(); notificationGuide = null;
      }
    };
    document.addEventListener('click', guard, true);
    document.addEventListener('keydown', keepFocus, true);
    document.addEventListener('scroll', position, true);
    window.addEventListener('resize', position);
    highlight('Ödeme günlerinde hatırlatma almak için Ayarlar’a dokun.');
    localStorage.setItem(GUIDE_SEEN, '1');
  } catch (error) { notificationGuide?.finish(); }
}

function requestNotifPermission() {
  notificationGuide?.finish();
  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications) {
    window.Capacitor.Plugins.LocalNotifications.requestPermissions().then(function(res) {
      if (res.display === 'granted') { showToast(t('Bildirim izni verildi')); scheduleDueNotifications(true); }
      else showToast(t('İzin reddedildi'));
    }).catch(function() { showToast(t('Bildirim desteklenmiyor')); });
  } else {
    showToast(t('Sadece Android APK\'da çalışır'));
  }
  closeSettings();
}
const STORAGE_NOTIFICATION_PLAN = 'borc_takip_notification_plan';
let notificationQueue = Promise.resolve();
function scheduleDueNotifications(forceToday) {
  notificationQueue = notificationQueue.then(async function() {
    const plugin = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
    if (!plugin || storageReadOnly) return false;
    if (plugin.checkPermissions && (await plugin.checkPermissions()).display !== 'granted') return false;
    const pending = plugin.getPending ? (await plugin.getPending()).notifications || [] : [];
    let history;
    try { history = JSON.parse(localStorage.getItem(STORAGE_NOTIFICATION_PLAN) || '{}'); } catch (error) { history = {}; }
    if (!history || typeof history !== 'object' || Array.isArray(history)) history = {};
    const today = todayStr();
    const groups = new Map();
    getActiveInstallments().forEach(function(item) {
      if (item.dueDate < today) return;
      if (!groups.has(item.dueDate)) groups.set(item.dueDate, []);
      groups.get(item.dueDate).push(item);
    });
    const desired = new Map();
    const nextHistory = {};
    Array.from(groups.keys()).sort().forEach(function(date) {
      const id = Number(date.replace(/-/g, ''));
      const existing = pending.find(function(n) { return n.id === id; });
      const morning = new Date(date + 'T09:00:00');
      let at = morning;
      if (at.getTime() <= Date.now()) {
        // A previously planned date that is no longer pending has already elapsed.
        if (!forceToday && !existing && Number(history[date]) > 0 && Number(history[date]) <= Date.now()) {
          nextHistory[date] = history[date]; return;
        }
        at = existing && Number(history[date]) > Date.now() ? new Date(Number(history[date])) : new Date(Date.now() + 5000);
      }
      const title = t('Bugün ödenecek borçlar');
      const body = groups.get(date).map(function(item) { return item.name + ': ' + formatMoney(item.amount, item.currency); }).join(', ');
      const fingerprint = JSON.stringify([date, title, body, morning.getTime()]);
      nextHistory[date] = at.getTime();
      desired.set(id, { id: id, title: title, body: body, schedule: { at: at, allowWhileIdle: true }, extra: { owner: 'borc-takip', dueDate: date, fingerprint: fingerprint } });
    });
    const obsolete = pending.filter(function(n) {
      return (n.extra && n.extra.owner === 'borc-takip' || [1, 2, 3].includes(n.id))
        && (!desired.has(n.id) || !n.extra || n.extra.fingerprint !== desired.get(n.id).extra.fingerprint);
    });
    if (obsolete.length) await plugin.cancel({ notifications: obsolete.map(function(n) { return { id: n.id }; }) });
    const fresh = Array.from(desired.values()).filter(function(n) {
      return !pending.some(function(p) { return p.id === n.id && p.extra && p.extra.fingerprint === n.extra.fingerprint; });
    });
    if (fresh.length) await plugin.schedule({ notifications: fresh });
    try { localStorage.setItem(STORAGE_NOTIFICATION_PLAN, JSON.stringify(nextHistory)); } catch (error) { /* Notification delivery does not depend on this duplicate guard. */ }
    return true;
  }).catch(function(error) {
    console.log('notif', error);
    showToast(t('Bildirimler planlanamadı. Bildirim iznini kontrol edin.'));
    return false;
  });
  return notificationQueue;
}

// ==================== GOOGLE DRIVE EŞİTLEME ====================
let syncTimer = null;
let syncRunning = false;
let syncAgain = false;
function getSyncMeta() {
  return Object.assign({}, syncMeta);
}
function setSyncMeta(patch) {
  const meta = Object.assign({}, getSyncMeta(), patch || {});
  return persistState(Object.assign({}, currentState(), { syncMeta: meta })) ? meta : false;
}
function markSyncDirty() {
  return commitData({});
}
function googleAuthPlugin() {
  return window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.GoogleDriveAuth;
}
function updateSyncUI() {
  const status = document.getElementById('google-sync-status');
  if (!status) return;
  const meta = getSyncMeta();
  const signIn = document.getElementById('btn-google-signin');
  const sync = document.getElementById('btn-google-sync');
  const signOut = document.getElementById('btn-google-signout');
  document.getElementById('btn-drive-delete')?.classList.toggle('hidden', !meta.signedIn);
  if (!meta.signedIn) {
    status.textContent = t('Giriş yapılmadı · Kayıtlar bu telefonda');
    signIn.classList.remove('hidden'); sync.classList.add('hidden'); signOut.classList.add('hidden');
    return;
  }
  signIn.classList.add('hidden'); sync.classList.remove('hidden'); signOut.classList.remove('hidden');
  sync.textContent = t(meta.paused ? 'Eşitlemeyi başlat' : 'Şimdi eşitle');
  if (restoreLocked) status.textContent = t('Kayıtların yükleniyor…');
  else if (meta.paused) status.textContent = t('Otomatik eşitleme duraklatıldı');
  else if (meta.error) status.textContent = t('Eşitleme başarısız · Yeniden dene');
  else if (!navigator.onLine || meta.dirty) status.textContent = t('Eşitleme bekliyor');
  else if (meta.hasBackup === false) status.textContent = t('Google Drive bağlı · Yeni kayıtlar bu hesaba kaydedilecek');
  else if (meta.lastSync) status.textContent = t('Eşitlendi · {date}', { date: new Date(meta.lastSync).toLocaleString(getLocale()) });
  else status.textContent = t('Google Drive bağlı');
}
function buildSyncPayload() {
  const meta = getSyncMeta();
  return {
    version: 6,
    updatedAt: meta.updatedAt || new Date().toISOString(),
    debts: debts,
    incomes: incomes,
    adjustments: adjustments,
    payments: payments,
    hiddenNames: hiddenNames,
    gold: gold,
    days: days
  };
}
function hasLocalSyncData() {
  return debts.length > 0 || incomes.length > 0 || adjustments.length > 0 || payments.length > 0 || hiddenNames.length > 0 || days.length > 0 || gold.gram > 0 || gold.quarter > 0;
}
function applySyncPayload(data, options) {
  options = Object.assign({ dirty: false, fromSync: true }, options || {});
  const normalized = normalizeRecords(validateBackup(data));
  if (!commitData({ debts: normalized.debts, incomes: normalized.incomes, adjustments: normalized.adjustments, payments: normalized.payments, hiddenNames: normalized.hiddenNames, gold: normalized.gold, days: normalized.days }, options)) return false;
  renderAll();
  scheduleDueNotifications();
  return true;
}
async function driveRequest(url, options, token) {
  options = options || {};
  options.headers = Object.assign({}, options.headers || {}, { Authorization: 'Bearer ' + token });
  const controller = new AbortController();
  const timer = setTimeout(function() { controller.abort(); }, 20000);
  try {
    const response = await fetch(url, Object.assign({}, options, { signal: controller.signal }));
    if (!response.ok) throw new Error('Drive yanıtı: ' + response.status);
    const payload = response.status === 204 ? null : await response.json();
    return { json: async function() { return payload; } };
  } finally { clearTimeout(timer); }
}
async function findDriveFiles(token, all) {
  const q = "name='" + DRIVE_FILE_NAME + "'";
  const url = 'https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&orderBy=modifiedTime%20desc&fields=nextPageToken,files(id,version)&q=' + encodeURIComponent(q);
  const files = [];
  let page;
  do {
    const response = await driveRequest(url + (page ? '&pageToken=' + encodeURIComponent(page) : ''), {}, token);
    const data = await response.json();
    if (!Array.isArray(data.files)) throw new Error('Drive yedek listesi okunamadı');
    files.push(...data.files);
    page = data.nextPageToken;
  } while (page && (all || !files.length));
  return files;
}
async function downloadDrivePayload(token, fileId) {
  const response = await driveRequest('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(fileId) + '?alt=media', {}, token);
  return response.json();
}
async function uploadDrivePayload(token, fileId, payload) {
  const boundary = 'borctakip_' + Date.now();
  const metadata = fileId ? { name: DRIVE_FILE_NAME } : { name: DRIVE_FILE_NAME, parents: ['appDataFolder'] };
  const body = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(metadata) +
    '\r\n--' + boundary + '\r\nContent-Type: application/json\r\n\r\n' + JSON.stringify(payload) + '\r\n--' + boundary + '--';
  const url = fileId
    ? 'https://www.googleapis.com/upload/drive/v3/files/' + encodeURIComponent(fileId) + '?uploadType=multipart'
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
  const response = await driveRequest(url + '&fields=id,version', { method: fileId ? 'PATCH' : 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + boundary }, body: body }, token);
  return response.json();
}
function openDrivePermission() {
  document.getElementById('modal-drive-permission').classList.remove('hidden');
}
function closeDrivePermission() {
  welcomeGoogleChoice = false;
  document.getElementById('modal-drive-permission').classList.add('hidden');
}
function acceptSyncWelcome() {
  welcomeGoogleChoice = true;
  localStorage.setItem(STORAGE_SYNC_WELCOME, '1');
  document.getElementById('modal-sync-welcome').classList.add('hidden');
  openDrivePermission();
}
function dismissSyncWelcome() {
  localStorage.setItem(STORAGE_SYNC_WELCOME, '1');
  document.getElementById('modal-sync-welcome').classList.add('hidden');
  startNotificationGuide();
}
function showSyncWelcomeIfNeeded() {
  if (!getSyncMeta().signedIn && !localStorage.getItem(STORAGE_SYNC_WELCOME)) {
    document.getElementById('modal-sync-welcome').classList.remove('hidden');
  }
}
function googleSignIn() {
  openDrivePermission();
}
async function continueGoogleSignIn() {
  const guideAfterLogin = welcomeGoogleChoice;
  closeDrivePermission();
  const plugin = googleAuthPlugin();
  if (!plugin || syncRunning || !canChangeRecords()) { showToast(t('Google girişi şu anda kullanılamıyor')); return; }
  syncRunning = true;
  setRestoreLock(true);
  let connected = false;
  try {
    showToast(t('Google hesabı açılıyor…'));
    const auth = await plugin.signIn();
    const meta = getSyncMeta();
    if (!auth.email) throw new Error('Google hesabı belirlenemedi');
    if (!setSyncMeta({ signedIn: true, account: auth.email, paused: false, error: false, baseline: null, hasBackup: undefined, lastSync: meta.account === auth.email ? meta.lastSync : null })) return;
    connected = true;
  } catch (e) { showToast(t('Google girişi tamamlanamadı')); }
  finally { syncRunning = false; if (!connected) setRestoreLock(false); }
  try { if (connected) await syncNow(true); } finally { setRestoreLock(false); }
  if (connected && guideAfterLogin) startNotificationGuide();
}
async function googleSignOut() {
  const plugin = googleAuthPlugin();
  if (syncRunning) { showToast(t('Eşitlemenin bitmesini bekle')); return; }
  syncRunning = true;
  try {
    if (plugin) await plugin.signOut();
    if (!setSyncMeta({ signedIn: false, paused: true, baseline: null })) return;
    syncWriteBlocked = false;
    showToast(t('Google hesabından çıkış yapıldı'));
  } catch (e) { showToast(t('Google hesabından çıkış yapılamadı')); }
  finally { syncRunning = false; }
}
function backupContents(data) {
  return JSON.stringify([data.debts, data.incomes, data.adjustments, data.payments || [], data.hiddenNames, data.gold || {}, data.days || []]);
}
function driveVersion(file) {
  if (!file?.id || !file.version) throw new Error('Drive yedek sürümü okunamadı');
  return file.id + ':' + file.version;
}
async function deleteDuplicateDriveFiles(token, files, keepId) {
  for (const file of files) {
    if (file.id !== keepId) {
      await driveRequest('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(file.id), { method: 'DELETE' }, token);
    }
  }
}
async function syncNow(manual) {
  let meta = getSyncMeta();
  const plugin = googleAuthPlugin();
  if (!meta.signedIn || !plugin || storageReadOnly || (meta.paused && !manual)) return;
  if (syncRunning) { syncAgain = true; return; }
  if (!navigator.onLine) { if (manual) showToast(t('Eşitlemek için internet bağlantısı gerekiyor')); return; }
  syncRunning = true;
  if (!meta.baseline || meta.paused) setRestoreLock(true);
  try {
    if (meta.paused && !setSyncMeta({ paused: false, baseline: null })) return;
    const auth = await plugin.getToken();
    if (!auth.email || !auth.accessToken || (meta.account && meta.account !== auth.email)) {
      throw new Error('Google hesabını yeniden bağla');
    }
    const token = auth.accessToken;
    const files = await findDriveFiles(token, true);
    const file = files[0];
    const remote = file ? validateBackup(await downloadDrivePayload(token, file.id)) : null;
    const version = file ? driveVersion(file) : null;
    meta = getSyncMeta();
    const local = buildSyncPayload();
    const same = remote && backupContents(remote) === backupContents(local);
    const firstConnection = !meta.baseline;
    const remoteChanged = !!meta.baseline && version !== meta.baseline;
    const localExists = hasLocalSyncData();
    let baseline = version;
    let restored = false;
    if (remote && !same && (firstConnection || (!meta.dirty && remoteChanged))) {
      const remoteHasData = [remote.debts, remote.incomes, remote.payments, remote.adjustments, remote.hiddenNames, remote.days].some(function(rows) { return rows && rows.length > 0; }) || Number(remote.gold && remote.gold.gram) > 0 || Number(remote.gold && remote.gold.quarter) > 0;
      if (!applySyncPayload(remote, { syncMeta: { account: auth.email, baseline: version, hasBackup: remoteHasData, dirty: false, error: false, lastSync: new Date().toISOString() } })) throw new Error('Restore could not be saved');
      restored = true;
    } else if (!same && (meta.dirty || (!remote && localExists))) {
      baseline = driveVersion(await uploadDrivePayload(token, file?.id, local));
    }
    if (files.length > 1) await deleteDuplicateDriveFiles(token, files, file && file.id);
    const editedWhileUploading = meta.revision !== getSyncMeta().revision;
    if (!restored && !setSyncMeta({ account: auth.email, baseline: baseline, hasBackup: !!baseline && hasLocalSyncData(), dirty: editedWhileUploading, error: false, lastSync: new Date().toISOString() })) {
      syncWriteBlocked = true;
      throw new Error('Sync metadata could not be saved');
    }
    syncWriteBlocked = false;
    syncAgain = syncAgain || editedWhileUploading;
    if (manual || restored) showToast(t(!hasLocalSyncData() ? 'Google Drive bağlı. Yeni kayıtların bu hesaba kaydedilecek.' : (restored ? 'Drive yedeği geri yüklendi' : 'Google Drive ile eşitlendi')));
  } catch (e) {
    console.log('sync', e);
    setSyncMeta({ error: true });
    if (manual) showToast(t('Eşitleme yapılamadı · Bağlantıyı ve Drive iznini kontrol et'));
  } finally {
    syncRunning = false;
    setRestoreLock(false);
    if (syncAgain) {
      syncAgain = false;
      syncNow(false);
    }
  }
}
async function deleteDriveBackup() {
  const meta = getSyncMeta();
  const plugin = googleAuthPlugin();
  if (!meta.signedIn || !plugin || syncRunning || !canChangeRecords()) { showToast(t('Eşitlemenin bitmesini bekle')); return; }
  if (!navigator.onLine) { showToast(t('Drive yedeğini silmek için internete bağlan')); return; }
  if (!(await requestConfirmation('Bağlı Google hesabındaki Borç Takip yedeği kalıcı olarak silinecek. Telefonda bulunan kayıtlar korunacak ve otomatik eşitleme duraklatılacak. Devam edilsin mi?'))) return;
  if (syncRunning || !canChangeRecords() || !getSyncMeta().signedIn || getSyncMeta().account !== meta.account) return;
  if (!setSyncMeta({ paused: true, baseline: null, hasBackup: false, lastSync: null })) return;
  syncRunning = true;
  try {
    const auth = await plugin.getToken();
    if (!auth.email || (meta.account && meta.account !== auth.email)) throw new Error('Google hesabını yeniden bağla');
    const files = await findDriveFiles(auth.accessToken, true);
    for (const file of files) {
      await driveRequest('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(file.id), { method: 'DELETE' }, auth.accessToken);
    }
    showToast(t(files.length ? 'Drive yedeği silindi' : 'Drive yedeği bulunamadı'));
  } catch (e) {
    showToast(t('Drive yedeğinin silindiği doğrulanamadı'));
  } finally { syncRunning = false; }
}
function restoreGoogleSession() {
  showSyncWelcomeIfNeeded();
  syncNow(false);
}
function isNameHidden(name, scope) {
  const key = normalizeNameKey(name);
  return hiddenNames.some(function(entry) {
    const raw = String(entry || '');
    const colon = raw.indexOf(':');
    if (colon >= 0) {
      const entryScope = raw.substring(0, colon);
      const entryName = raw.substring(colon + 1);
      return entryScope === (scope || 'cash') && normalizeNameKey(entryName) === key;
    }
    return normalizeNameKey(raw) === key;
  });
}
function debtNameScope(debt) { return isGoldCurrency(debt && debt.currency) ? 'gold' : 'cash'; }
function getSavedNames(scope) {
  scope = scope || namePickerScope || 'cash';
  const names = [];
  const seen = new Set();
  debts.forEach(function(d) {
    if (debtNameScope(d) !== scope) return;
    const key = normalizeNameKey(d.name);
    if (d.name && !seen.has(key) && !isNameHidden(d.name, scope)) {
      seen.add(key);
      names.push(d.name);
    }
  });
  names.sort(function(a, b) { return a.localeCompare(b, getLocale(), { sensitivity: 'base' }); });
  return names;
}
function lastSavedDayForName(name, scope) {
  scope = scope || namePickerScope || 'cash';
  const key = normalizeNameKey(name);
  const record = debts.slice().reverse().find(function(d) {
    return debtNameScope(d) === scope && normalizeNameKey(d.name) === key && /^\d{4}-\d{2}-\d{2}$/.test(d.startDate);
  });
  return record ? Number(record.startDate.substring(8, 10)) : null;
}
function dateWithSavedDay(monthKey, day) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey) || !Number.isInteger(day) || day < 1 || day > 31) return null;
  const year = Number(monthKey.substring(0, 4));
  const month = Number(monthKey.substring(5, 7));
  const lastDay = new Date(year, month, 0).getDate();
  return monthKey + '-' + String(Math.min(day, lastDay)).padStart(2, '0');
}
function removeSavedName(name) {
  if (!name || !canChangeRecords()) return;
  const key = (namePickerScope || 'cash') + ':' + name;
  if (hiddenNames.indexOf(key) < 0 && !commitData({ hiddenNames: hiddenNames.concat([key]) })) return;
  showToast(t('İsim listeden kaldırıldı'));
  openNamePicker();
}
function openNamePicker() {
  if (!canChangeRecords()) return;
  const list = document.getElementById('name-picker-list');
  const empty = document.getElementById('name-picker-empty');
  list.innerHTML = '';
  const names = getSavedNames(namePickerScope);
  const title = document.getElementById('name-picker-title');
  if (title) title.textContent = t(namePickerScope === 'gold' ? 'Kayıtlı Altın İsimleri' : 'Kayıtlı İsimler');
  if (names.length === 0) empty.classList.remove('hidden');
  else {
    empty.classList.add('hidden');
    names.forEach(function(n) {
      const row = document.createElement('div');
      row.className = 'flex items-center gap-2';
      const pick = document.createElement('button');
      pick.type = 'button';
      pick.className = 'flex-1 text-left p-3 rounded-xl bg-gray-50 hover:bg-blue-50 font-medium text-gray-900';
      pick.textContent = n;
      pick.onclick = function() {
        document.getElementById('debt-name').value = n;
        if (!editingDebtId) {
          const dueInput = document.getElementById('debt-due');
          const day = lastSavedDayForName(n, namePickerScope);
          const selectedMonth = (dueInput.value || defaultDateForMonth(selectedMonthContext)).substring(0, 7);
          const suggestedDate = dateWithSavedDay(selectedMonth, day);
          if (suggestedDate) dueInput.value = suggestedDate;
        }
        closeNamePicker();
      };
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'w-11 h-11 shrink-0 rounded-xl bg-red-50 text-red-500 hover:bg-red-100';
      del.innerHTML = '<i class="fas fa-times"></i>';
      del.setAttribute('aria-label', t('Kaldır'));
      del.onclick = async function(ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (await requestConfirmation('Bu yalnızca kayıtlı isim listesinden kaldırılır. Mevcut borçların silinmez. “{name}” listeden kaldırılsın mı?', { name: n }, { title: 'Kayıtlı ismi kaldır', accept: 'Kaldır' })) {
          removeSavedName(n);
        }
      };
      row.appendChild(pick);
      row.appendChild(del);
      list.appendChild(row);
    });
  }
  document.getElementById('modal-name-picker').classList.remove('hidden');
}
function closeNamePicker() { document.getElementById('modal-name-picker').classList.add('hidden'); }
let pageScrollLocked = false;
let pageScrollTop = 0;
function updatePageScrollLock() {
  const open = Array.from(document.querySelectorAll('[id^="modal-"]')).some(function(modal) { return !modal.classList.contains('hidden'); });
  if (open === pageScrollLocked) return;
  pageScrollLocked = open;
  if (open) {
    pageScrollTop = window.scrollY || 0;
    document.body.style.setProperty('--locked-scroll-top', -pageScrollTop + 'px');
    document.documentElement.classList.add('page-locked');
    document.body.classList.add('page-locked');
  } else {
    document.documentElement.classList.remove('page-locked');
    document.body.classList.remove('page-locked');
    window.scrollTo(0, pageScrollTop);
  }
}
function initializeModalScrollLock() {
  const observer = new MutationObserver(updatePageScrollLock);
  document.querySelectorAll('[id^="modal-"]').forEach(function(modal) { observer.observe(modal, { attributes: true, attributeFilter: ['class'] }); });
  updatePageScrollLock();
}
function setRestoreLock(locked) {
  restoreLocked = locked;
  document.getElementById('modal-sync-progress').classList.toggle('hidden', !locked);
  updateSyncUI();
}
function closeTopModal() {
  if (notificationGuide) { notificationGuide.finish(); return true; }
  if (restoreLocked) return true;
  const handlers = [
    ['modal-confirm', function() { resolveConfirmation(false); }],
    ['modal-drive-permission', closeDrivePermission], ['modal-debt-saved', closeDebtSavedModal],
    ['modal-sync-welcome', dismissSyncWelcome], ['modal-edit-scope', cancelDebtScope],
    ['modal-income-edit-scope', cancelIncomeEditScope], ['modal-income-delete-scope', closeIncomeDeleteScope],
    ['modal-pay-source', closePaySourceModal], ['modal-name-picker', closeNamePicker],
    ['modal-cash-payment', closeCashPaymentModal], ['modal-gold-payment', closeGoldPaymentModal], ['modal-gold-sale', closeGoldSaleModal], ['modal-gold', closeGoldModal], ['modal-day', closeDayModal],
    ['modal-partial', closePartialModal], ['modal-payment-history', closePaymentHistory],
    ['modal-legal', closeLegalInfo], ['modal-debt', closeDebtModal], ['modal-income', closeIncomeModal],
    ['modal-month-debts', closeMonthDebtsModal], ['modal-months', closeMonthsModal], ['modal-settings', closeSettings]
  ];
  for (const entry of handlers) {
    if (!document.getElementById(entry[0]).classList.contains('hidden')) { entry[1](); return true; }
  }
  return false;
}
if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
  window.Capacitor.Plugins.App.addListener('appStateChange', function(state) {
    if (state && state.isActive) { syncNow(false); refreshRates(); refreshGoldRates(); scheduleDueNotifications(); }
  });
  window.Capacitor.Plugins.App.addListener('backButton', function(e) {
    if (closeTopModal()) e.canGoBack = false;
  });
}
document.addEventListener('DOMContentLoaded', function() {
  BorcI18n.init();
  initializeModalScrollLock();
  loadData();
  document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape' && closeTopModal()) event.preventDefault();
    if (event.key === 'Tab' && pendingConfirmation) {
      const cancel = document.getElementById('confirm-cancel');
      const accept = document.getElementById('confirm-accept');
      if (event.shiftKey && document.activeElement !== accept) { event.preventDefault(); accept.focus(); }
      else if (!event.shiftKey && document.activeElement !== cancel) { event.preventDefault(); cancel.focus(); }
    }
  });
  try { rateCache = JSON.parse(localStorage.getItem('borc_takip_rate_cache')); } catch (e) { rateCache = null; }
  try { ahlatciGoldCache = JSON.parse(localStorage.getItem('borc_takip_ahlatci_gold_cache')); } catch (e) { ahlatciGoldCache = null; }
  updateRateInfo();
  refreshRates();
  refreshGoldRates();
  updateSyncUI();
  restoreGoogleSession();
  window.addEventListener('online', function() { updateSyncUI(); syncNow(false); refreshRates(); refreshGoldRates(true); });
  window.addEventListener('offline', updateSyncUI);
  fillCurrencySelects();
  renderAll();
  setupBalanceCarousel();
  scheduleDueNotifications();
  updateAccessibleActions();
  updateBottomActionsHeight();
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(updateBottomActionsHeight).observe(document.getElementById('bottom-actions'));
  }
  window.addEventListener('resize', updateBottomActionsHeight);
  document.getElementById('btn-add-debt').addEventListener('click', function() {
    pendingDebtDirection = 'payable';
    openDebtModal(null, null, selectedFilterMonthKey());
  });
  document.getElementById('btn-add-month-debt').addEventListener('click', function() {
    const monthKey = selectedMonthContext;
    document.getElementById('modal-month-debts').classList.add('hidden');
    openDebtModal(null, null, monthKey, true);
  });
  document.getElementById('btn-add-income').addEventListener('click', function() { openIncomeModal(); });
  document.getElementById('btn-settings').addEventListener('click', openSettings);
  document.getElementById('form-debt').addEventListener('submit', saveDebt);
  document.getElementById('form-income').addEventListener('submit', saveIncome);
  document.getElementById('form-gold').addEventListener('submit', saveGold);
  document.getElementById('form-day').addEventListener('submit', saveDay);
  document.getElementById('debt-recurring').addEventListener('change', function() {
    const fields = document.getElementById('installment-fields');
    if (this.checked) fields.classList.remove('hidden');
    else fields.classList.add('hidden');
    updateInstallmentPreview();
  });
  document.getElementById('debt-installments').addEventListener('input', updateInstallmentPreview);
  document.getElementById('debt-total').addEventListener('input', updateInstallmentPreview);
  const grid = document.getElementById('summary-grid');
  if (grid) {
    grid.addEventListener('click', function(e) {
      let t = e.target;
      while (t && t !== grid) {
        if (t.dataset && t.dataset.filter) {
          currentFilter = t.dataset.filter;
          renderIncomes();
          renderBalance();
          renderSummaries();
          renderDebts();
          return;
        }
        t = t.parentElement;
      }
    });
  }
  const pickBtn = document.getElementById('btn-pick-name');
  if (pickBtn) pickBtn.addEventListener('click', openNamePicker);

});
