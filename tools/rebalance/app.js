const CONFIG = Object.freeze({
  parentBand: 0.05,
  stockBand: 0.05,
  etfBand: 0.05,
  // Target kecil memakai band yang lebih sempit: min(batas, rasio x target), minimal minBand.
  smallTargetRatio: 0.4,
  minBand: 0.01,
  // Selisih sisa defisit (poin) yang dianggap cukup dekat dengan target; tidak diisi pengguna.
  tolerance: 0.01,
  stockAssets: [
    { key: "bmri", name: "BMRI", color: "#0e6b5d" },
    { key: "bbri", name: "BBRI", color: "#f36d4a" },
  ],
  etfAssets: [
    { key: "etf1", name: "VOO", color: "#0e6b5d" },
    { key: "etf2", name: "VXUS", color: "#78a65a" },
    { key: "etf3", name: "SMH", color: "#ffc857" },
    { key: "etf4", name: "NVDA", color: "#f36d4a" },
  ],
});

const DEFAULT_SETTINGS = Object.freeze({
  monthlyFund: 3_000_000,
  etfGlobal: 60,
  stockGlobal: 40,
  bmri: 60,
  bbri: 40,
  etf1: 50,
  etf2: 25,
  etf3: 20,
  etf4: 5,
});

let recoveryTolerance = CONFIG.tolerance;
let bandRatio = CONFIG.smallTargetRatio;

// Batas aman (selisih dari target, dalam pecahan) per aset: maksimal `cap`, lebih sempit untuk target kecil.
function bandFor(target, cap) {
  return Math.min(cap, Math.max(CONFIG.minBand, bandRatio * target));
}
const DEFAULT_TECHNICAL = Object.freeze({
  rdnCarry: 0,
  wireFee: 250_000,
  usdRate: 0,
  stockFee: 0,
  ibkrFee: 0,
});

const INITIAL_VALUES = Object.freeze({
  bmri: 4_000_000,
  bbri: 2_600_000,
  etf1: 4_500_000,
  etf2: 2_250_000,
  etf3: 1_800_000,
  etf4: 450_000,
});

const rupiahFormatter = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0, maximumFractionDigits: 0 });
const numberFormatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
const percentNumberFormatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });
const percentFormatter = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const oneDecimalPercentFormatter = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const EPSILON = 1e-9;

const elements = {
  inputs: {
    bmri: document.querySelector("#bmri-value"),
    bbri: document.querySelector("#bbri-value"),
    etf1: document.querySelector("#etf1-value"),
    etf2: document.querySelector("#etf2-value"),
    etf3: document.querySelector("#etf3-value"),
    etf4: document.querySelector("#etf4-value"),
  },
  targetInputs: {
    etfGlobal: document.querySelector("#target-etf-global"),
    stockGlobal: document.querySelector("#target-stock-global"),
    bmri: document.querySelector("#target-bmri"),
    bbri: document.querySelector("#target-bbri"),
    etf1: document.querySelector("#target-etf1"),
    etf2: document.querySelector("#target-etf2"),
    etf3: document.querySelector("#target-etf3"),
    etf4: document.querySelector("#target-etf4"),
  },
  targetTotals: {
    global: document.querySelector("#global-target-total"),
    stock: document.querySelector("#stock-target-total"),
    etf: document.querySelector("#etf-target-total"),
  },
  monthlyFund: document.querySelector("#monthly-fund"),
  rdnCarry: document.querySelector("#rdn-carry"),
  wireFee: document.querySelector("#wire-fee"),
  usdRate: document.querySelector("#usd-rate"),
  stockFee: document.querySelector("#stock-fee"),
  ibkrFee: document.querySelector("#ibkr-fee"),
  routeLink: document.querySelector("#route-link"),
  etfCurrency: document.querySelector("#etf-currency"),
  technicalValidation: document.querySelector("#technical-validation"),
  targetValidation: document.querySelector("#target-validation"),
  metricMonthlyFund: document.querySelector("#metric-monthly-fund"),
  metricGlobalTarget: document.querySelector("#metric-global-target"),
  metricStockTarget: document.querySelector("#metric-stock-target"),
  metricEtfTarget: document.querySelector("#metric-etf-target"),
  liveShares: {
    bmri: document.querySelector("#bmri-live-share"),
    bbri: document.querySelector("#bbri-live-share"),
    etf1: document.querySelector("#etf1-live-share"),
    etf2: document.querySelector("#etf2-live-share"),
    etf3: document.querySelector("#etf3-live-share"),
    etf4: document.querySelector("#etf4-live-share"),
  },
  analyzeButton: document.querySelector("#analyze-button"),
  targetMonth: document.querySelector("#target-month"),
  resetButton: document.querySelector("#reset-button"),
  stockTotalInput: document.querySelector("#stock-total-input"),
  etfTotalInput: document.querySelector("#etf-total-input"),
  stockGlobalShare: document.querySelector("#stock-global-share"),
  etfGlobalShare: document.querySelector("#etf-global-share"),
  totalValue: document.querySelector("#total-value"),
  periodCopy: document.querySelector("#period-copy"),
  statusPanel: document.querySelector("#status-panel"),
  statusBadge: document.querySelector("#status-badge"),
  priorityPill: document.querySelector("#priority-pill"),
  statusTitle: document.querySelector("#status-title"),
  statusDescription: document.querySelector("#status-description"),
  heroEtfPercentage: document.querySelector("#hero-etf-percentage"),
  heroTargetCopy: document.querySelector("#hero-target-copy"),
  chartCenters: {
    global: document.querySelector("#global-chart-center"),
    stock: document.querySelector("#stock-chart-center"),
    etf: document.querySelector("#etf-chart-center"),
  },
  chartTargetCopies: {
    global: document.querySelector("#global-chart-target"),
    stock: document.querySelector("#stock-chart-target"),
    etf: document.querySelector("#etf-chart-target"),
  },
  miniStatuses: {
    global: document.querySelector("#global-mini-status"),
    stock: document.querySelector("#stock-mini-status"),
    etf: document.querySelector("#etf-mini-status"),
  },
  routingTitle: document.querySelector("#routing-title"),
  stockRoutePercent: document.querySelector("#stock-route-percent"),
  stockRouteValue: document.querySelector("#stock-route-value"),
  stockRouteNote: document.querySelector("#stock-route-note"),
  etfRoutePercent: document.querySelector("#etf-route-percent"),
  etfRouteValue: document.querySelector("#etf-route-value"),
  etfRouteNote: document.querySelector("#etf-route-note"),
  healthList: document.querySelector("#health-list"),
  instructionCallout: document.querySelector("#instruction-callout"),
  actionTimeline: document.querySelector("#action-timeline"),
  stockDetailKicker: document.querySelector("#stock-detail-kicker"),
  stockDetailTitle: document.querySelector("#stock-detail-title"),
  stockSplitTotal: document.querySelector("#stock-split-total"),
  stockSplitList: document.querySelector("#stock-split-list"),
  rdnExecutionSummary: document.querySelector("#rdn-execution-summary"),
  rdnRemainderNote: document.querySelector("#rdn-remainder-note"),
  etfDetailKicker: document.querySelector("#etf-detail-kicker"),
  etfDetailTitle: document.querySelector("#etf-detail-title"),
  etfSplitTotal: document.querySelector("#etf-split-total"),
  etfSplitList: document.querySelector("#etf-split-list"),
  wireFeeNote: document.querySelector("#wire-fee-note"),
  settlementKicker: document.querySelector("#settlement-kicker"),
  settlementTitle: document.querySelector("#settlement-title"),
  settlementList: document.querySelector("#settlement-list"),
  executionSteps: document.querySelector("#execution-steps"),
  projectionTitle: document.querySelector("#projection-title"),
  projectedEtfValue: document.querySelector("#projected-etf-value"),
  projectedEtfPercent: document.querySelector("#projected-etf-percent"),
  projectedEtfBar: document.querySelector("#projected-etf-bar"),
  projectedStockValue: document.querySelector("#projected-stock-value"),
  projectedStockPercent: document.querySelector("#projected-stock-percent"),
  projectedStockBar: document.querySelector("#projected-stock-bar"),
  projectionStatus: document.querySelector("#projection-status"),
  healthNote: document.querySelector("#health-note"),
  footerBand: document.querySelector("#footer-band"),
  shortfallStock: document.querySelector("#shortfall-stock"),
  shortfallEtf: document.querySelector("#shortfall-etf"),
  shortfallNote: document.querySelector("#shortfall-note"),
};

// Tautan ke tab IBKR vs Flip: tab itu menulis rute termurah ke localStorage (kunci rk-xroute) bila dicentang.
const ROUTE_KEY = "rk-xroute";
let routeLinked = false;
let currentRoute = null;
let routeBackup = null;
const charts = {};
let lastValidSettings = { ...DEFAULT_SETTINGS };
let lastValidTechnical = { ...DEFAULT_TECHNICAL };
const RDN_STORAGE_PREFIX = "aras-portfolio-rdn:";
const MAX_SETTLEMENT_CARDS = 12;
let renderFrame = null;

function sum(values) {
  return values.reduce((total, value) => total + value, 0);
}

function parseCurrency(value) {
  const digits = String(value).replace(/[^\d]/g, "");
  return digits ? Number.parseInt(digits, 10) : 0;
}

function parseDecimal(value) {
  let text = String(value).trim().replace(/[^\d.,]/g, "");
  if (!text) return 0;
  const hasDot = text.includes(".");
  const hasComma = text.includes(",");
  if (hasDot && hasComma) {
    const decimalAt = Math.max(text.lastIndexOf("."), text.lastIndexOf(","));
    text = `${text.slice(0, decimalAt).replace(/[.,]/g, "")}.${text.slice(decimalAt + 1).replace(/[.,]/g, "")}`;
  } else if (hasComma) {
    text = text.split(",").length > 2 ? text.replace(/,/g, "") : text.replace(",", ".");
  } else if (hasDot && (text.split(".").length > 2 || /^\d{1,3}\.\d{3}$/.test(text))) {
    text = text.replace(/\./g, "");
  }
  const parsed = Number.parseFloat(text);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function parseTarget(value) {
  const parsed = Number.parseFloat(String(value).replace(",", "."));
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 100 ? parsed : Number.NaN;
}

function formatCurrency(value) {
  return rupiahFormatter.format(Math.round(value)).replace(/\u00a0/g, " ");
}

function formatInputCurrency(value) {
  return numberFormatter.format(Math.round(value));
}

const usdFormatter = new Intl.NumberFormat("id-ID", { style: "currency", currency: "USD" });
const decimalInputFormatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

function formatUsd(value) {
  return usdFormatter.format(value).replace(/\u00a0/g, " ");
}

// Fee broker IBKR (% dari nilai beli) diambil dari dana yang masuk: yang dibelikan = USD masuk / (1 + fee).
function usdSplit(settlement, usdRate, fee = 0) {
  const grossCents = Math.round((settlement.amount / usdRate) * 100);
  const investCents = fee > 0 ? Math.round(grossCents / (1 + fee)) : grossCents;
  const weights = settlement.allocation.map((item) => ({ ...item, weight: settlement.amount > 0 ? item.amount / settlement.amount : 0 }));
  const cents = allocateByWeights(investCents, weights);
  return { total: grossCents / 100, invest: investCents / 100, fee: (grossCents - investCents) / 100, rows: cents.map((item) => ({ name: item.name, usd: item.amount / 100 })) };
}

function formatCompactCurrency(value) {
  if (value >= 1_000_000) return `Rp ${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(value / 1_000_000)} jt`;
  return formatCurrency(value);
}

function formatTargetNumber(value) {
  return percentNumberFormatter.format(value);
}

function formatPercent(value, digits = 2) {
  const formatter = digits === 1 ? oneDecimalPercentFormatter : percentFormatter;
  return `${formatter.format(value * 100)}%`;
}

function formatTargetList(definitions) {
  return definitions.map((item) => `${formatTargetNumber(item.weight * 100)}%`).join(" / ");
}

function allocateByWeights(total, definitions) {
  const roundedTotal = Math.round(total);
  const exactAmounts = definitions.map((item) => roundedTotal * item.weight);
  const amounts = exactAmounts.map(Math.floor);
  let remaining = roundedTotal - sum(amounts);
  const rankedIndices = definitions
    .map((item, index) => ({ index, fraction: exactAmounts[index] - amounts[index], weight: item.weight }))
    .filter((item) => item.weight > 0)
    .sort((a, b) => b.fraction - a.fraction)
    .map((item) => item.index);
  let cursor = 0;
  while (remaining > 0 && rankedIndices.length) {
    amounts[rankedIndices[cursor % rankedIndices.length]] += 1;
    remaining -= 1;
    cursor += 1;
  }
  return definitions.map((item, index) => ({ ...item, amount: amounts[index] }));
}

function sharesOrWeights(values, definitions) {
  const total = sum(values);
  return total > 0 ? values.map((value) => value / total) : definitions.map((item) => item.weight);
}

function getSettings() {
  const raw = Object.fromEntries(Object.entries(elements.targetInputs).map(([key, input]) => [key, parseTarget(input.value)]));
  raw.monthlyFund = parseCurrency(elements.monthlyFund.value);
  const groupSums = {
    global: raw.etfGlobal + raw.stockGlobal,
    stock: raw.bmri + raw.bbri,
    etf: raw.etf1 + raw.etf2 + raw.etf3 + raw.etf4,
  };
  const validGroups = Object.values(groupSums).every((total) => Number.isFinite(total) && Math.abs(total - 100) <= EPSILON);
  const validFields = Object.values(raw).every(Number.isFinite);
  const valid = validGroups && validFields && raw.monthlyFund > 0;
  if (valid) lastValidSettings = { ...raw };
  const applied = valid ? raw : lastValidSettings;

  return {
    raw,
    groupSums,
    valid,
    monthlyFund: applied.monthlyFund,
    etfGlobalTarget: applied.etfGlobal / 100,
    stockGlobalTarget: applied.stockGlobal / 100,
    stockTargets: CONFIG.stockAssets.map((item) => ({ ...item, weight: applied[item.key] / 100 })),
    etfTargets: CONFIG.etfAssets.map((item) => ({ ...item, weight: applied[item.key] / 100 })),
  };
}

function updateSettingsValidation(settings) {
  Object.entries(elements.targetTotals).forEach(([group, element]) => {
    const total = settings.groupSums[group];
    element.textContent = Number.isFinite(total) ? `Total ${formatTargetNumber(total)}%` : "Input tidak valid";
    element.classList.toggle("valid", Number.isFinite(total) && Math.abs(total - 100) <= EPSILON);
  });
  elements.targetValidation.classList.toggle("valid", settings.valid);
  elements.targetValidation.textContent = settings.valid
    ? "Target dan dana bulanan valid. Semua rekomendasi sudah memakai input manual ini."
    : "Input belum valid. Setiap kelompok target harus 100% dan dana bulanan harus lebih dari Rp0. Kalkulator sementara memakai pengaturan valid terakhir.";
}

function getTechnicalSettings() {
  const raw = {
    rdnCarry: parseCurrency(elements.rdnCarry.value),
    wireFee: parseCurrency(elements.wireFee.value),
    usdRate: parseDecimal(elements.usdRate.value),
    stockFee: Math.min(5, parseDecimal(elements.stockFee.value)) / 100,
    ibkrFee: Math.min(5, parseDecimal(elements.ibkrFee.value)) / 100,
    route: routeLinked ? currentRoute : null,
  };
  const valid = raw.rdnCarry >= 0 && raw.wireFee >= 0 && (raw.usdRate > 0 || elements.etfCurrency.value !== "usd");
  if (valid) lastValidTechnical = { ...raw };
  return { ...(valid ? raw : lastValidTechnical), valid };
}

function updateTechnicalValidation(technical) {
  elements.technicalValidation.classList.toggle("valid", technical.valid);
  elements.technicalValidation.textContent = technical.valid
    ? "Harga saham, saldo RDN, dan biaya wire sudah aktif dalam Action Plan."
    : "Saldo RDN dan biaya wire tidak boleh negatif, dan kurs USD/IDR wajib diisi bila satuan ETF US$. Kalkulator sementara memakai pengaturan teknis valid terakhir.";
}

let lastEtfUnit = "idr";
const isEtfKey = (key) => key.startsWith("etf");

function parseAssetInput(key, value, unit = elements.etfCurrency.value) {
  return isEtfKey(key) && unit === "usd" ? parseDecimal(value) : parseCurrency(value);
}

function formatAssetInput(key, value, unit = elements.etfCurrency.value) {
  return isEtfKey(key) && unit === "usd" ? decimalInputFormatter.format(value) : formatInputCurrency(value);
}

function syncEtfUnitLabels() {
  const label = elements.etfCurrency.value === "usd" ? "US$" : "Rp";
  CONFIG.etfAssets.forEach(({ key }) => { elements.inputs[key].parentElement.firstElementChild.textContent = label; });
}

// Nilai ETF bersatuan US$ dikonversi ke rupiah (kurs efektif) agar seluruh perhitungan tetap satu mata uang.
function getRawValues(technical) {
  const rate = technical ? technical.usdRate : DEFAULT_TECHNICAL.usdRate;
  return Object.fromEntries(Object.entries(elements.inputs).map(([key, input]) => {
    const value = parseAssetInput(key, input.value);
    return [key, isEtfKey(key) && elements.etfCurrency.value === "usd" ? value * rate : value];
  }));
}

function issueStatus(share, target, band) {
  if (share < target - band - EPSILON) return "low";
  if (share > target + band + EPSILON) return "high";
  return "safe";
}

// Rebalancing hanya dengan dana baru (water-filling): aset di bawah target diisi sampai
// level yang sama (proporsional target) tanpa melewati target; aset overweight dapat Rp0.
function allocateRebalance(values, total, definitions) {
  const budget = Math.round(total);
  if (budget <= 0) return allocateByWeights(0, definitions);
  let set = definitions.map((_, i) => i).filter((i) => definitions[i].weight > 0);
  let level = 0;
  while (set.length) {
    level = (budget + sum(set.map((i) => values[i]))) / sum(set.map((i) => definitions[i].weight));
    const drop = set.filter((i) => values[i] > definitions[i].weight * level + EPSILON);
    if (!drop.length) break;
    set = set.filter((i) => !drop.includes(i));
  }
  if (!set.length) return allocateByWeights(budget, definitions);
  const exact = definitions.map((item, i) => (set.includes(i) ? Math.max(0, item.weight * level - values[i]) : 0));
  const exactTotal = sum(exact);
  if (exactTotal <= EPSILON) return allocateByWeights(budget, definitions);
  const weighted = definitions.map((item, i) => ({ ...item, weight: exact[i] / exactTotal }));
  return allocateByWeights(budget, weighted).map((row, i) => ({ ...definitions[i], amount: row.amount }));
}

// Biaya beli saham = harga x 100 x lot + fee broker Stockbit (dibulatkan per order).
function buyCost(price, lots, fee) {
  const gross = price * 100 * lots;
  return gross + Math.round(gross * fee);
}

function maxLots(price, money, fee) {
  if (!(price > 0) || money <= 0) return 0;
  let n = Math.max(0, Math.floor(money / (price * 100 * (1 + fee))));
  while (n > 0 && buyCost(price, n, fee) > money) n -= 1;
  while (buyCost(price, n + 1, fee) <= money) n += 1;
  return n;
}

function calculateLotExecution(allocation, recommendedBudget, technical) {
  const fee = technical.stockFee || 0;
  const totalCapital = recommendedBudget + technical.rdnCarry;
  const active = allocation.filter((item) => item.amount > 0);
  if (recommendedBudget <= 0 || active.length === 0) {
    return {
      recommendedBudget,
      openingCarry: technical.rdnCarry,
      totalCapital,
      totalSpent: 0,
      totalFee: 0,
      remainder: totalCapital,
      trades: allocation.map((item) => ({ ...item, budget: 0, price: technical[`${item.key}Price`], lotCost: technical[`${item.key}Price`] * 100, lots: 0, shares: 0, spent: 0, fee: 0 })),
    };
  }
  const weights = allocation.map((item) => ({ ...item, weight: item.amount / recommendedBudget }));
  const budgets = allocateByWeights(totalCapital, weights);
  const trades = budgets.map((item) => {
    const price = technical[`${item.key}Price`];
    const lotCost = price * 100;
    const lots = maxLots(price, item.amount, fee);
    const spent = buyCost(price, lots, fee);
    return { ...item, budget: item.amount, price, lotCost, lots, shares: lots * 100, spent, fee: spent - lots * lotCost };
  });
  let totalSpent = sum(trades.map((item) => item.spent));
  let remainder = totalCapital - totalSpent;
  const activeTrades = trades.filter((item) => item.weight > 0);
  const room = (trade) => maxLots(trade.price, trade.spent + remainder, fee) - trade.lots;
  let safety = 0;
  while (activeTrades.some((item) => room(item) > 0) && safety < activeTrades.length * 2) {
    const affordable = activeTrades.filter((item) => room(item) > 0);
    affordable.sort((a, b) => ((b.budget - b.spent) / Math.max(b.budget, 1)) - ((a.budget - a.spent) / Math.max(a.budget, 1)));
    const selected = affordable[0];
    const newLots = selected.lots + room(selected);
    const newSpent = buyCost(selected.price, newLots, fee);
    const delta = newSpent - selected.spent;
    selected.lots = newLots;
    selected.shares = newLots * 100;
    selected.spent = newSpent;
    selected.fee = newSpent - newLots * selected.lotCost;
    totalSpent += delta;
    remainder -= delta;
    safety += 1;
  }
  return { recommendedBudget, openingCarry: technical.rdnCarry, totalCapital, totalSpent, totalFee: sum(trades.map((item) => item.fee)), remainder, trades };
}

function settlementIndices(firstIndex, lastIndex) {
  const count = Math.max(0, lastIndex - firstIndex + 1);
  if (count <= MAX_SETTLEMENT_CARDS) return Array.from({ length: count }, (_, index) => firstIndex + index);
  const edgeCount = MAX_SETTLEMENT_CARDS / 2;
  return [
    ...Array.from({ length: edgeCount }, (_, index) => firstIndex + index),
    ...Array.from({ length: edgeCount }, (_, index) => lastIndex - edgeCount + index + 1),
  ];
}

const MAX_RECOVERY_MONTHS = 1200;

// Setoran per bulan: bawaan = "Dana baru per bulan"; bulan yang dicentang memakai nominal manual.
const fundOverrides = {};

function fundForMonth(month, settings) {
  const override = fundOverrides[month];
  return override && override.amount > 0 ? override.amount : settings.monthlyFund;
}

function splitFund(fund, settings) {
  const etf = Math.round(fund * settings.etfGlobalTarget);
  return { etf, stock: fund - etf };
}

function buildSettlements(schedule, horizon) {
  const etfMonths = schedule.filter((entry) => entry.etf > 0);
  const lastIndex = Math.ceil(horizon / 3);
  const firstIndex = etfMonths.length ? Math.ceil(etfMonths[0].month / 3) : lastIndex;
  const allCount = Math.max(0, lastIndex - firstIndex + 1);
  const settlements = settlementIndices(firstIndex, lastIndex).map((quarterIndex) => {
    const endMonth = quarterIndex * 3;
    const components = schedule
      .filter((entry) => entry.month > endMonth - 3 && entry.month <= endMonth && entry.etf > 0)
      .map((entry) => ({ month: entry.month, amount: entry.etf }));
    return { sequence: quarterIndex - firstIndex + 1, month: endMonth, amount: sum(components.map((item) => item.amount)), components };
  });
  return { settlements, allCount };
}

// Pemulihan parent disimulasikan bulan demi bulan karena dana tiap bulan bisa berbeda.
// Dengan dana sama tiap bulan hasilnya identik dengan rumus lama: floor(defisit / kenaikan) bulan penuh + 1 bulan penutup.
function buildParentPlan(direction, deficit, settings, tolerance = 0, total = 0) {
  const isStock = direction === "parent-stock";
  const schedule = [];
  let remaining = deficit;
  let month = 0;
  let fullMonths = 0;
  let closing = null;
  let funded = 0;
  while (remaining >= 0.5 && month < MAX_RECOVERY_MONTHS) {
    month += 1;
    const fund = fundForMonth(month, settings);
    const normal = splitFund(fund, settings);
    const increment = isStock ? fund - normal.stock : fund - normal.etf;
    funded += fund;
    const toleranceRp = tolerance * (total + funded);
    if (increment > 0 && remaining >= increment - 0.5) {
      schedule.push({ month, stock: isStock ? fund : 0, etf: isStock ? 0 : fund, phase: "full", fund });
      remaining -= increment;
      fullMonths += 1;
    } else if (remaining <= toleranceRp) {
      // Sisa defisit sudah di dalam toleransi: tidak perlu bulan penutup, cukup lanjut normal.
      month -= 1;
      remaining = 0;
    } else if (increment > 0 && increment - remaining <= toleranceRp) {
      // Satu bulan penuh lagi hanya melewati target sedikit (di dalam toleransi): pakai bulan penuh, tanpa bulan penutup kecil.
      schedule.push({ month, stock: isStock ? fund : 0, etf: isStock ? 0 : fund, phase: "full", fund });
      remaining = 0;
      fullMonths += 1;
    } else {
      const gap = Math.round(remaining);
      const stock = isStock ? Math.min(fund, normal.stock + gap) : Math.max(0, normal.stock - gap);
      closing = { month, stock, etf: fund - stock, phase: "closing", gap, fund };
      schedule.push(closing);
      remaining = 0;
    }
  }
  const normalStart = schedule.length + 1;
  const horizon = Math.max(3, Math.ceil(normalStart / 3) * 3);
  for (let m = normalStart; m <= horizon; m += 1) {
    const fund = fundForMonth(m, settings);
    const normal = splitFund(fund, settings);
    schedule.push({ month: m, stock: normal.stock, etf: normal.etf, phase: "normal", fund });
  }
  const { settlements, allCount } = buildSettlements(schedule, horizon);
  return {
    firstMonth: schedule[0],
    schedule,
    closing,
    fullMonths,
    settlements,
    settlementCount: allCount,
    settlementsOmitted: Math.max(0, allCount - settlements.length),
    normalStartMonth: normalStart,
    settlementHorizon: horizon,
    cycleStock: sum(schedule.map((entry) => entry.stock)),
    cycleEtf: sum(schedule.map((entry) => entry.etf)),
  };
}

function buildChildrenPlan(settings) {
  const schedule = [1, 2, 3].map((month) => {
    const fund = fundForMonth(month, settings);
    const normal = splitFund(fund, settings);
    return { month, stock: normal.stock, etf: normal.etf, phase: "children", fund };
  });
  const { settlements } = buildSettlements(schedule, 3);
  return {
    firstMonth: schedule[0],
    schedule,
    closing: null,
    fullMonths: 0,
    settlements,
    settlementCount: 1,
    settlementsOmitted: 0,
    normalStartMonth: 1,
    settlementHorizon: 3,
    cycleStock: sum(schedule.map((entry) => entry.stock)),
    cycleEtf: sum(schedule.map((entry) => entry.etf)),
  };
}

function getState(values, settings, technical) {
  const stockValues = settings.stockTargets.map((item) => values[item.key]);
  const etfValues = settings.etfTargets.map((item) => values[item.key]);
  const stockTotal = sum(stockValues);
  const etfTotal = sum(etfValues);
  const total = stockTotal + etfTotal;
  const etfShare = total > 0 ? etfTotal / total : settings.etfGlobalTarget;
  const stockShare = 1 - etfShare;
  const stockShares = sharesOrWeights(stockValues, settings.stockTargets);
  const etfShares = sharesOrWeights(etfValues, settings.etfTargets);
  const parentBand = bandFor(Math.min(settings.etfGlobalTarget, settings.stockGlobalTarget), CONFIG.parentBand);
  const lowerEtfBand = Math.max(0, settings.etfGlobalTarget - parentBand);
  const upperEtfBand = Math.min(1, settings.etfGlobalTarget + parentBand);

  let parentStatus = "safe";
  if (etfShare < lowerEtfBand - EPSILON) parentStatus = "etf-low";
  else if (etfShare > upperEtfBand + EPSILON) parentStatus = "stock-low";

  const stockIssues = settings.stockTargets.map((item, index) => ({ ...item, share: stockShares[index], delta: stockShares[index] - item.weight, status: issueStatus(stockShares[index], item.weight, bandFor(item.weight, CONFIG.stockBand)) }));
  const etfIssues = settings.etfTargets.map((item, index) => ({ ...item, share: etfShares[index], delta: etfShares[index] - item.weight, status: issueStatus(etfShares[index], item.weight, bandFor(item.weight, CONFIG.etfBand)) }));
  const stockBroken = stockIssues.some((item) => item.status !== "safe");
  const etfBroken = etfIssues.some((item) => item.status !== "safe");
  const stockDeepest = stockIssues.reduce((lowest, item) => item.delta < lowest.delta ? item : lowest, stockIssues[0]);

  const normalEtf = Math.round(settings.monthlyFund * settings.etfGlobalTarget);
  const normalStock = settings.monthlyFund - normalEtf;
  const targetEtfValue = total * settings.etfGlobalTarget;
  const targetStockValue = total * settings.stockGlobalTarget;
  const etfDeficit = Math.max(0, targetEtfValue - etfTotal);
  const stockDeficit = Math.max(0, targetStockValue - stockTotal);

  const inverseActive = parentStatus === "safe" && etfBroken;

  let mode = "safe";
  if (parentStatus === "etf-low") mode = "parent-etf";
  else if (parentStatus === "stock-low") mode = "parent-stock";
  else if (stockBroken && etfBroken) mode = "double-child";
  else if (stockBroken) mode = "stock-child";
  else if (etfBroken) mode = "etf-child";

  let plan;
  let calculatedFullMonths = 0;
  let fullMonths = 0;
  if (mode === "parent-etf" || mode === "parent-stock") {
    const deficit = mode === "parent-etf" ? etfDeficit : stockDeficit;
    plan = buildParentPlan(mode, deficit, settings, recoveryTolerance, total);
    calculatedFullMonths = plan.fullMonths;
    fullMonths = plan.fullMonths;
  } else {
    plan = buildChildrenPlan(settings);
  }

  const cycleStock = plan.cycleStock;
  const cycleEtf = plan.cycleEtf;
  // Koreksi kekurangan internal: aktif saat parent perlu pemulihan ATAU children keluar band.
  const stockFix = parentStatus !== "safe" || stockBroken;
  const etfShortfallAware = parentStatus !== "safe" || etfBroken;
  const stockAllocation = allocateByWeights(cycleStock, settings.stockTargets);
  const etfAllocation = allocateByWeights(cycleEtf, settings.etfTargets);
  const firstMonth = plan.firstMonth;

  // ETF: alokasi per kuartal, berurutan (setoran berikutnya memakai posisi setelah setoran sebelumnya).
  const quarterAmounts = new Map();
  plan.schedule.forEach((entry) => {
    if (entry.etf > 0) quarterAmounts.set(Math.ceil(entry.month / 3), (quarterAmounts.get(Math.ceil(entry.month / 3)) || 0) + entry.etf);
  });
  let runningEtf = etfValues.slice();
  const quarterAllocation = new Map();
  [...quarterAmounts.keys()].sort((a, b) => a - b).forEach((quarter) => {
    const amount = quarterAmounts.get(quarter);
    const allocation = etfShortfallAware ? allocateRebalance(runningEtf, amount, settings.etfTargets) : allocateByWeights(amount, settings.etfTargets);
    runningEtf = runningEtf.map((value, index) => value + allocation[index].amount);
    quarterAllocation.set(quarter, allocation);
  });
  const etfPlanned = runningEtf.map((value, index) => value - etfValues[index]);
  plan.settlements = plan.settlements.map((settlement) => ({ ...settlement, allocation: quarterAllocation.get(settlement.month / 3) }));

  // Saham: alokasi per bulan yang memang ada belanja saham, berurutan.
  let runningStock = stockValues.slice();
  const stockPlan = [];
  plan.schedule.forEach((entry) => {
    if (entry.stock <= 0) return;
    const allocation = stockFix ? allocateRebalance(runningStock, entry.stock, settings.stockTargets) : allocateByWeights(entry.stock, settings.stockTargets);
    runningStock = runningStock.map((value, index) => value + allocation[index].amount);
    stockPlan.push({ month: entry.month, amount: entry.stock, phase: entry.phase, allocation });
  });
  const stockPlanned = runningStock.map((value, index) => value - stockValues[index]);
  const currentStockAllocation = stockPlan.length && stockPlan[0].month === firstMonth.month ? stockPlan[0].allocation : allocateByWeights(0, settings.stockTargets);

  const afterRows = (targets, values, planned, shares, cap) => {
    const afterTotal = sum(values) + sum(planned);
    return targets.map((item, index) => ({
      name: item.name, share: shares[index], target: item.weight, planned: planned[index],
      after: afterTotal > 0 ? (values[index] + planned[index]) / afterTotal : item.weight,
      band: bandFor(item.weight, cap),
    }));
  };
  const shortfall = {
    stock: afterRows(settings.stockTargets, stockValues, stockPlanned, stockShares, CONFIG.stockBand),
    etf: afterRows(settings.etfTargets, etfValues, etfPlanned, etfShares, CONFIG.etfBand),
  };

  const nextSettlement = plan.settlements[0] || {
    month: 3,
    amount: 0,
    components: [],
    allocation: allocateByWeights(0, settings.etfTargets),
  };
  const projectedStock = stockTotal + cycleStock;
  const projectedEtf = etfTotal + cycleEtf;
  const projectedTotal = projectedStock + projectedEtf;
  const projectedEtfShare = projectedTotal > 0 ? projectedEtf / projectedTotal : settings.etfGlobalTarget;

  return {
    settings,
    technical,
    values,
    stockValues,
    etfValues,
    stockTotal,
    etfTotal,
    total,
    etfShare,
    stockShare,
    stockShares,
    etfShares,
    lowerEtfBand,
    upperEtfBand,
    parentStatus,
    stockIssues,
    etfIssues,
    stockBroken,
    etfBroken,
    inverseActive,
    etfShortfallAware,
    shortfall,
    stockPlan,
    stockValues,
    stockFix,
    schedule: plan.schedule,
    closingMonth: plan.closing || null,
    stockDeepest,
    normalStock,
    normalEtf,
    targetEtfValue,
    targetStockValue,
    etfDeficit,
    stockDeficit,
    mode,
    calculatedFullMonths,
    fullMonths,
    settlements: plan.settlements,
    settlementCount: plan.settlementCount,
    settlementsOmitted: plan.settlementsOmitted,
    normalStartMonth: plan.normalStartMonth,
    settlementHorizon: plan.settlementHorizon,
    cycleStock,
    cycleEtf,
    stockAllocation,
    etfAllocation,
    currentStockAllocation,
    nextSettlement,
    firstMonth,
    projectedStock,
    projectedEtf,
    projectedEtfShare,
  };
}

function stockAllocationSentence(state, monthly = true) {
  if (state.parentStatus === "safe" && state.stockBroken) {
    const parts = state.currentStockAllocation.filter((item) => item.amount > 0);
    return parts.length === 1
      ? `Beli HANYA ${parts[0].name} sebesar ${formatCurrency(parts[0].amount)}; saham lain Rp 0`
      : `Koreksi ke target: ${parts.map((item) => `${item.name} ${formatCurrency(item.amount)}`).join(" dan ")}`;
  }
  const allocation = allocateByWeights(monthly ? state.normalStock : state.cycleStock, state.settings.stockTargets);
  return allocation.map((item) => `${item.name} ${formatCurrency(item.amount)}`).join(" dan ");
}

function etfAllocationSentence(allocation) {
  return allocation.filter((item) => item.amount > 0).map((item) => `${item.name} ${formatCurrency(item.amount)}`).join(", ");
}

function parentRecoveryContent(state) {
  const isEtf = state.mode === "parent-etf";
  const activeName = isEtf ? "ETF Global" : "Saham Lokal";
  const deficit = isEtf ? state.etfDeficit : state.stockDeficit;
  const lines = [`Parent ${activeName} berada di luar band target manual. Prioritas parent mengalahkan seluruh sinyal children.`];
  if (state.fullMonths > 0) lines.push(`- Bulan ${state.fullMonths > 1 ? `1 s.d. ${state.fullMonths}` : "1"}: alihkan ${formatCurrency(state.settings.monthlyFund)} penuh per bulan ke ${activeName}; parent lain Rp 0.`);
  if (state.closingMonth) {
    const c = state.closingMonth;
    lines.push(`- Bulan ${c.month} (Penutup): Saham ${formatCurrency(c.stock)} dan ETF ${formatCurrency(c.etf)}. Ini menutup sisa defisit ${formatCurrency(c.gap)} tepat di target tanpa melewatinya.`);
  }
  if (state.firstMonth.stock > 0) lines.push(`- Eksekusi riil bulan ini mengikuti lot BEI. ${lotExecutionSentence(state)}`);
  lines.push("- Pembagian ke tiap saham/ETF sudah dikoreksi terhadap kekurangan internalnya (lihat panel Kekurangan vs target).");
  lines.push(`- Bulan ${state.normalStartMonth} dan seterusnya: kembali ke jatah normal Saham ${formatCurrency(state.normalStock)} dan ETF ${formatCurrency(state.normalEtf)} per bulan.`);
  return {
    panelStatus: "global-broken",
    badge: `\u26A0 Parent ${activeName} underweight`,
    priority: state.fullMonths > 0 ? `${state.fullMonths} bulan penuh${state.closingMonth ? " + 1 penutup" : ""}` : "1 bulan penutup",
    title: `Pulihkan parent ${activeName} terlebih dahulu.`,
    description: `Defisit nominal ${formatCurrency(deficit)}. Pemeriksaan kamar saham dan ETF ditunda sampai parent kembali aman.`,
    instruction: lines.join("\n"),
  };
}

function lotExecutionSentence() {
  return "Jumlah lot dihitung di kartu bulanan sesuai harga saham yang Anda isi.";
}

function statusContent(state) {
  if (state.mode === "parent-etf" || state.mode === "parent-stock") return parentRecoveryContent(state);
  const stockMonthly = stockAllocationSentence(state);
  const firstSettlement = state.settlements[0];
  const etfBuy = etfAllocationSentence(firstSettlement.allocation);

  if (state.mode === "stock-child") {
    return {
      panelStatus: "children-broken",
      badge: "Targeted Vacuum saham",
      priority: `${state.stockDeepest.name} paling tertinggal`,
      title: `Kunci jatah saham hanya ke ${state.stockDeepest.name}.`,
      description: "Parent global dan kamar ETF aman. Hanya jalur internal saham yang diubah; jatah ETF tetap ditabung normal.",
      instruction: `POV Cash Flow Bulan Ini:\n- Transfer ${formatCurrency(state.normalStock)} ke RDN sebagai anggaran maksimum. ${stockMonthly}.\n- ${lotExecutionSentence(state)}\n- Saham yang overweight tidak dibeli sampai rasio internal kembali mendekati target. Sisa yang tidak cukup satu lot wajib tetap mengendap di RDN sebagai amunisi bulan depan.\n- Tabung jatah ETF ${formatCurrency(state.normalEtf)} di rekening penampung. Pada akhir bulan ke-3, setor ${formatCurrency(firstSettlement.amount)} ke IBKR menggunakan split target normal.`,
    };
  }

  if (state.mode === "etf-child") {
    return {
      panelStatus: "children-broken",
      badge: "Inverse Allocation ETF",
      priority: "Kamar global assets perlu koreksi",
      title: "Tahan kas ETF, lalu serang ETF yang paling defisit.",
      description: "Parent global dan kamar saham aman. Belanja saham tetap normal, sedangkan setoran IBKR diarahkan hanya ke ETF yang mengalami defisit internal.",
      instruction: `POV Cash Flow 3 Bulan:\n- Bulan ini beli saham normal sebesar ${formatCurrency(state.normalStock)}: ${stockMonthly}. ${lotExecutionSentence(state)}\n- Bulan 1 dan 2: simpan ${formatCurrency(state.normalEtf)}/bulan di rekening penampung lokal; jangan kirim lebih awal ke IBKR.\n- Bulan 3: tambahkan ${formatCurrency(state.normalEtf)}, lalu wire transfer total ${formatCurrency(firstSettlement.amount)} ke IBKR. Coret ETF yang surplus dan gunakan fractional shares untuk membeli hanya ETF defisit: ${etfBuy}.`,
    };
  }

  if (state.mode === "double-child") {
    return {
      panelStatus: "children-broken",
      badge: "\u26A0 Double-children error",
      priority: "Perbaikan agresif serentak",
      title: "Perbaiki dua kamar tanpa mengubah jatah parent.",
      description: "Parent global aman, tetapi internal saham dan ETF sama-sama rusak. Kedua jatah normal bekerja paralel dengan jalur korektif masing-masing.",
      instruction: `POV Cash Flow Operasional:\n- Bulan ini transfer ${formatCurrency(state.normalStock)} ke RDN. ${stockMonthly}. ${lotExecutionSentence(state)} Saham overweight Rp 0; sisa pembulatan lot tetap di RDN.\n- Bulan 1 dan 2: amankan ${formatCurrency(state.normalEtf)}/bulan di rekening penampung lokal tanpa dibelanjakan.\n- Akhir bulan 3: tambahkan ${formatCurrency(state.normalEtf)}, wire transfer total ${formatCurrency(firstSettlement.amount)} ke IBKR, lalu beli hanya ETF yang defisit menggunakan fractional shares: ${etfBuy}. ETF surplus mendapat Rp 0.`,
    };
  }

  return {
    panelStatus: "safe",
    badge: "Semua kamar aman",
    priority: "Belanja rutin",
    title: "Parent dan children sesuai target.",
    description: "Tidak ada jalur yang perlu divakum atau dibalik. Gunakan pembagian target manual secara normal.",
    instruction: `POV Cash Flow Normal:\n- Saham bulan ini ${formatCurrency(state.normalStock)}: ${stockMonthly}. ${lotExecutionSentence(state)}\n- ETF ${formatCurrency(state.normalEtf)}/bulan ditampung. Akhir bulan ke-3, setor ${formatCurrency(firstSettlement.amount)} ke IBKR: ${etfBuy}.`,
  };
}

function getStockStatusText(state) {
  return state.stockBroken ? `${state.stockDeepest.name} paling underweight` : "Aman";
}

function getEtfStatusText(state) {
  if (!state.etfBroken) return "Aman";
  const lows = state.etfIssues.filter((item) => item.status === "low").map((item) => item.name);
  return lows.length ? `${lows.join(", ")} defisit` : "Ada ETF surplus";
}

function renderSettings(state) {
  const settings = state.settings;
  elements.metricMonthlyFund.textContent = formatCompactCurrency(settings.monthlyFund);
  elements.metricGlobalTarget.textContent = `${formatTargetNumber(settings.etfGlobalTarget * 100)} / ${formatTargetNumber(settings.stockGlobalTarget * 100)}`;
  elements.metricStockTarget.textContent = settings.stockTargets.map((item) => formatTargetNumber(item.weight * 100)).join(" / ");
  elements.metricEtfTarget.textContent = settings.etfTargets.map((item) => formatTargetNumber(item.weight * 100)).join("/");
  elements.heroTargetCopy.textContent = `Target ETF ${formatPercent(settings.etfGlobalTarget, 1)} · zona ${formatPercent(state.lowerEtfBand, 1)}-${formatPercent(state.upperEtfBand, 1)}`;
  // Increment pemulihan: ETF = dana - jatah ETF normal (= jatah saham normal); saham sebaliknya.
  elements.healthNote.textContent = `Rumus durasi aktif: defisit ETF dibagi ${formatCurrency(state.normalStock)}; defisit saham dibagi ${formatCurrency(state.normalEtf)}. Bulan penuh dibulatkan ke bawah; sisa defisit ditutup di satu bulan penutup agar berhenti tepat di target.`;
  elements.footerBand.textContent = `ETF <${formatPercent(state.lowerEtfBand, 0).replace(",00","")} · aman ${formatPercent(state.lowerEtfBand, 0).replace(",00","")}-${formatPercent(state.upperEtfBand, 0).replace(",00","")} · ETF >${formatPercent(state.upperEtfBand, 0).replace(",00","")}`;
  const poin = (band) => `±${formatTargetNumber(band * 100)}`;
  const parentBandNow = bandFor(Math.min(settings.etfGlobalTarget, settings.stockGlobalTarget), CONFIG.parentBand);
  elements.chartTargetCopies.global.textContent = `Target ETF ${formatPercent(settings.etfGlobalTarget, 1)} · band ${poin(parentBandNow)} poin`;
  elements.chartTargetCopies.stock.textContent = `${settings.stockTargets[0].name} ${formatPercent(settings.stockTargets[0].weight, 1)} · ${settings.stockTargets[1].name} ${formatPercent(settings.stockTargets[1].weight, 1)} · band ±5`;
  elements.chartTargetCopies.etf.textContent = `${formatTargetList(settings.etfTargets)} · band ${settings.etfTargets.map((item) => poin(bandFor(item.weight, CONFIG.etfBand))).join(" / ")} poin`;
  renderToleranceList(settings);
}

// Tampilkan/sembunyikan tabel batas toleransi; pilihannya ikut tersimpan lewat jembatan (input tersembunyi #tol-collapsed).
function applyToleranceToggle() {
  const list = document.querySelector("#tolerance-list");
  const button = document.querySelector("#tol-toggle");
  const flag = document.querySelector("#tol-collapsed");
  if (!list || !button || !flag) return;
  const collapsed = flag.value === "1";
  list.hidden = collapsed;
  button.textContent = collapsed ? "Tampilkan batas toleransi" : "Sembunyikan batas toleransi";
  button.setAttribute("aria-expanded", String(!collapsed));
}

// Daftar batas aman (band) untuk parent dan child, mengikuti target yang sedang diisi.
function renderToleranceList(settings) {
  const box = document.querySelector("#tolerance-list");
  if (!box) return;
  const pct = (value) => formatPercent(value, 1);
  const row = (name, target, cap) => {
    const band = bandFor(target, cap);
    const low = Math.max(0, target - band);
    const high = Math.min(1, target + band);
    return `<div class="tol-row"><span class="tol-name"><strong>${name}</strong> <small>target ${pct(target)}</small></span><span class="tol-range">aman ${pct(low)} - ${pct(high)}</span><em class="tol-band">±${formatTargetNumber(band * 100)} poin</em></div>`;
  };
  const parentCap = CONFIG.parentBand;
  const group = (title, rows) => `<section class="tol-group"><div class="tol-group-head"><p class="tol-title">${title}</p></div><div class="tol-group-rows">${rows.join("")}</div></section>`;
  box.innerHTML = [
    group("Parent (porsi dari total portfolio)", [row("ETF Global", settings.etfGlobalTarget, parentCap), row("Saham Lokal", settings.stockGlobalTarget, parentCap)]),
    group("Child Saham (porsi di dalam Saham Lokal)", settings.stockTargets.map((item) => row(item.name, item.weight, CONFIG.stockBand))),
    group("Child ETF (porsi di dalam ETF Global)", settings.etfTargets.map((item) => row(item.name, item.weight, CONFIG.etfBand))),
  ].join("") + `<p class="tol-rule">Aturan: maksimal ±5 poin; untuk target kecil dibatasi 40% dari targetnya (minimal ±1 poin). Di dalam rentang ini dianggap aman dan tidak memicu koreksi.</p>`;
}

function renderInputSummary(state) {
  elements.stockTotalInput.textContent = formatCurrency(state.stockTotal);
  elements.etfTotalInput.textContent = formatCurrency(state.etfTotal);
  elements.totalValue.textContent = formatCurrency(state.total);
  elements.stockGlobalShare.textContent = `${formatPercent(state.stockShare)} portfolio`;
  elements.etfGlobalShare.textContent = state.technical.usdRate > 0 ? `${formatPercent(state.etfShare)} portfolio · ≈ ${formatUsd(state.etfTotal / state.technical.usdRate)}` : `${formatPercent(state.etfShare)} portfolio`;
  state.settings.stockTargets.forEach((item, index) => { elements.liveShares[item.key].textContent = formatPercent(state.stockShares[index]); });
  state.settings.etfTargets.forEach((item, index) => { elements.liveShares[item.key].textContent = formatPercent(state.etfShares[index]); });
}

function renderStatus(state, content) {
  elements.statusPanel.dataset.status = content.panelStatus;
  elements.statusBadge.textContent = content.badge;
  elements.priorityPill.textContent = content.priority;
  elements.statusTitle.textContent = content.title;
  elements.statusDescription.textContent = content.description;
  elements.heroEtfPercentage.textContent = formatPercent(state.etfShare);
}

function setMiniStatus(element, text, safe) {
  element.textContent = text;
  element.classList.toggle("safe", safe);
}

function renderCharts(state) {
  if (charts.global) {
    charts.global.data.datasets[0].data = [state.etfTotal, state.stockTotal];
    charts.stock.data.datasets[0].data = state.stockValues;
    charts.etf.data.datasets[0].data = state.etfValues;
    Object.values(charts).forEach((chart) => chart.update("none"));
  }
  elements.chartCenters.global.textContent = formatPercent(state.etfShare, 1);
  elements.chartCenters.stock.textContent = formatPercent(state.stockShares[0], 1);
  elements.chartCenters.etf.textContent = formatPercent(state.etfShares[0], 1);
  setMiniStatus(elements.miniStatuses.global, state.parentStatus === "safe" ? "Parent aman" : state.parentStatus === "etf-low" ? "ETF parent underweight" : "Saham parent underweight", state.parentStatus === "safe");
  setMiniStatus(elements.miniStatuses.stock, getStockStatusText(state), !state.stockBroken);
  setMiniStatus(elements.miniStatuses.etf, getEtfStatusText(state), !state.etfBroken);
}

function renderRoutes(state) {
  elements.routingTitle.textContent = state.parentStatus === "safe" ? "Jatah Parent Tetap" : "Prioritas Parent";
  elements.stockRoutePercent.textContent = formatPercent(state.firstMonth.stock / Math.max(1, state.firstMonth.stock + state.firstMonth.etf), 1);
  elements.stockRouteValue.textContent = formatCurrency(state.firstMonth.stock);
  elements.etfRoutePercent.textContent = formatPercent(state.firstMonth.etf / Math.max(1, state.firstMonth.stock + state.firstMonth.etf), 1);
  elements.etfRouteValue.textContent = formatCurrency(state.firstMonth.etf);
  elements.stockRouteNote.textContent = state.parentStatus === "safe" && state.stockBroken ? `Targeted Vacuum → ${state.stockDeepest.name}` : "Jatah parent sesuai target";
  elements.etfRouteNote.textContent = state.inverseActive ? "Ditampung untuk Inverse Allocation" : "Ditampung sesuai target";
}

function healthRow(level, name, actual, target, status, safe) {
  return `<div class="health-row"><div><span>${level}</span><strong>${name}</strong></div><div class="health-reading"><p>${actual} <small>${target}</small></p><em class="${safe ? "safe" : ""}">${status}</em></div></div>`;
}

function renderHealth(state) {
  const modeLabels = {
    safe: "AMAN",
    "stock-child": "KOREKSI SAHAM",
    "etf-child": "KOREKSI GLOBAL ASSETS",
    "double-child": "KOREKSI SERENTAK",
    "parent-etf": "RECOVERY PARENT ETF",
    "parent-stock": "RECOVERY PARENT SAHAM",
  };
  elements.healthList.innerHTML = [
    healthRow("L1", "Global Parent", `ETF ${formatPercent(state.etfShare)}`, `/ target ${formatPercent(state.settings.etfGlobalTarget, 1)}`, state.parentStatus === "safe" ? "Aman" : state.parentStatus === "etf-low" ? "ETF underweight" : "Saham underweight", state.parentStatus === "safe"),
    healthRow("L2A", "Kamar Saham", state.stockShares.map((share) => formatPercent(share, 1)).join(" / "), `/ target ${formatTargetList(state.settings.stockTargets)}`, getStockStatusText(state), !state.stockBroken),
    healthRow("L2B", "Kamar Global Assets", state.etfShares.map((share) => formatPercent(share, 1)).join(" / "), `/ target ${formatTargetList(state.settings.etfTargets)}`, getEtfStatusText(state), !state.etfBroken),
    healthRow("ACT", "Mode Operasional", modeLabels[state.mode], "", state.parentStatus !== "safe" ? "Parent diprioritaskan" : "Cash flow children aktif", state.mode === "safe"),
  ].join("");
}

const PHASE_TEXT = { full: "Full", closing: "Penutup", normal: "Normal", children: "Koreksi" };
const TIMELINE_VISIBLE_MONTHS = 6;

function phaseBadge(state, entry) {
  if (entry.phase === "full") return `Full ${state.mode === "parent-etf" ? "ETF" : "Saham"}`;
  if (entry.phase === "normal" && state.parentStatus === "safe" && (state.stockBroken || state.etfBroken)) return "Koreksi";
  return PHASE_TEXT[entry.phase] || "Normal";
}

// Harga saham per bulan (manual). Bulan berikutnya mewarisi harga terakhir yang diisi.
const stockPrices = { bmri: {}, bbri: {} };

function resolveStockPrice(key, month) {
  for (let m = month; m >= 1; m -= 1) {
    if (stockPrices[key][m] > 0) return { price: stockPrices[key][m], from: m };
  }
  return null;
}

function clearMonthlyInputs() {
  Object.keys(fundOverrides).forEach((key) => delete fundOverrides[key]);
  Object.keys(settlementRates).forEach((key) => delete settlementRates[key]);
  Object.values(stockPrices).forEach((prices) => Object.keys(prices).forEach((month) => delete prices[month]));
}

// Rantai bulan demi bulan. Saldo RDN yang terbawa adalah uang nyata yang belum terbeli, jadi ia dialokasikan
// bersama jatah bulan itu menurut kekurangan tiap saham terhadap posisi nyata (bukan posisi "virtual" rencana).
function monthlyLotPlans(state, entries) {
  let carry = state.technical.rdnCarry;
  const targets = state.settings.stockTargets;
  let held = state.stockValues.slice();
  let outside = 0; // jatah bulan lalu yang belum cukup 1 lot dan sengaja belum ditransfer ke RDN
  return entries.map((entry) => {
    const planned = state.stockPlan.find((item) => item.month === entry.month);
    const planAllocation = planned ? planned.allocation : allocateByWeights(0, targets);
    const activeKeys = planAllocation.filter((item) => item.amount > 0).map((item) => item.key);
    const prices = {};
    const missing = [];
    Object.keys(stockPrices).forEach((key) => {
      const resolved = resolveStockPrice(key, entry.month);
      prices[`${key}Price`] = resolved ? resolved.price : 1;
      if (!resolved && activeKeys.includes(key)) missing.push(key);
    });
    let execution;
    if (entry.stock > 0 && missing.length) {
      // Harga belum diisi: tampilkan alokasi rupiah, asumsikan belum ada pembelian.
      execution = {
        pending: true, missing, openingCarry: carry, remainder: carry + entry.stock,
        transfer: entry.stock + outside, outsidePrev: outside, rdnBalance: carry - outside,
        trades: planAllocation.map((item) => ({ ...item, budget: item.amount, lots: null, spent: 0 })),
      };
      outside = 0;
      held = held.map((value, index) => value + planAllocation[index].amount);
    } else if (entry.stock > 0) {
      const budget = entry.stock + carry;
      const allocation = state.stockFix ? allocateRebalance(held, budget, targets) : allocateByWeights(budget, targets);
      const result = calculateLotExecution(allocation, budget, { ...state.technical, ...prices, rdnCarry: 0 });
      const bought = result.trades.some((trade) => trade.lots > 0);
      execution = { ...result, recommendedBudget: entry.stock, openingCarry: carry, pending: false, transfer: bought ? entry.stock + outside : 0, outsidePrev: outside, rdnBalance: carry - outside };
      outside = bought ? 0 : outside + entry.stock;
      result.trades.forEach((trade) => {
        const index = targets.findIndex((item) => item.key === trade.key);
        if (index >= 0) held[index] += trade.shares * trade.price;
      });
    } else {
      execution = { ...calculateLotExecution(planAllocation, 0, { ...state.technical, ...prices, rdnCarry: carry }), pending: false, transfer: 0, outsidePrev: outside, rdnBalance: carry - outside };
    }
    carry = execution.remainder;
    return execution;
  });
}

function priceBoxes(keys, month) {
  if (!keys.length) return "";
  const boxes = keys.map((key) => {
    const own = stockPrices[key][month] > 0 ? formatInputCurrency(stockPrices[key][month]) : "";
    const inherited = resolveStockPrice(key, month - 1);
    const placeholder = inherited ? formatInputCurrency(inherited.price) : "isi harga";
    return `<label>${key.toUpperCase()} / lembar <input class="stock-price-input" data-ticker="${key}" data-month="${month}" type="text" inputmode="numeric" autocomplete="off" placeholder="${placeholder}" value="${own}"></label>`;
  });
  return `<span class="wire-rate price-row">${boxes.join("")}</span>`;
}

// Kurs hari kirim per setoran IBKR (manual). Kosong = pakai kurs saat ini (estimasi).
const settlementRates = {};

function fundControl(state, entry) {
  const override = fundOverrides[entry.month];
  const on = !!override;
  const toggle = `<label class="fund-toggle"><input type="checkbox" class="fund-check" data-month="${entry.month}"${on ? " checked" : ""}> Setoran bulan ini berbeda dari dana baru per bulan</label>`;
  if (!on) return `<div class="fund-row">${toggle}<span class="fund-note">Setoran ${formatCurrency(state.settings.monthlyFund)} (sama dengan Dana baru per bulan)</span></div>`;
  const value = override.amount > 0 ? formatInputCurrency(override.amount) : "";
  return `<div class="fund-row">${toggle}<span class="wire-rate"><label>Nominal disetor <input class="fund-input" data-month="${entry.month}" type="text" inputmode="numeric" autocomplete="off" placeholder="${formatInputCurrency(state.settings.monthlyFund)}" value="${value}"></label></span>${override.amount > 0 ? "" : '<span class="fund-note">Belum diisi: sementara memakai Dana baru per bulan.</span>'}</div>`;
}

// Kartu bulan dibuat ringkas: satu kalimat inti, baris label-nilai, dan "Rincian" yang bisa dibuka.
const openDetails = new Set();

function kvRows(rows) {
  const list = rows.filter(Boolean);
  return list.length ? `<dl class="kv">${list.map(([label, value]) => `<dt>${label}</dt><dd>${value}</dd>`).join("")}</dl>` : "";
}

function chips(parts) {
  return `<span class="chips">${parts.map(([name, value]) => `<span class="chip">${name} <b>${value}</b></span>`).join("")}</span>`;
}

function moreDetails(key, html) {
  return html ? `<details class="more" data-key="${key}"${openDetails.has(key) ? " open" : ""}><summary>Rincian</summary><div>${html}</div></details>` : "";
}

function actionCard(state, entry, execution) {
  const fee = state.technical.wireFee;
  const now = entry.month === state.firstMonth.month;
  const items = [];
  if (entry.stock > 0) {
    const notes = [];
    if (execution.rdnBalance > 0) notes.push(`saldo RDN ${formatCurrency(execution.rdnBalance)}`);
    if (execution.outsidePrev > 0) notes.push(`termasuk ${formatCurrency(execution.outsidePrev)} tertahan dari bulan sebelumnya`);
    const carry = notes.length ? ` <span class="sub">(+ ${notes.join("; ")})</span>` : "";
    const active = execution.trades.filter((trade) => trade.budget > 0);
    const boxes = priceBoxes(active.map((trade) => trade.key), entry.month);
    const alloc = active.map((trade) => `${trade.name} ${formatCurrency(trade.budget)}`).join(" · ");
    const head = `<span class="hl">Transfer <strong>${formatCurrency(execution.transfer)}</strong> ke RDN${carry}</span>`;
    const lines = active.map((trade) => `<div>${trade.name} ${formatCurrency(trade.budget)} → ${trade.lots > 0 ? `<b class="ok">${trade.lots} lot</b> (${formatCurrency(trade.spent)})` : "belum cukup 1 lot"}</div>`).join("");
    if (execution.pending) {
      items.push(`<li><b>Saham</b>${head}${kvRows([["Alokasi", alloc]])}<em>Isi harga saham di bawah untuk menghitung jumlah lot.</em>${boxes}</li>`);
    } else if (execution.trades.every((trade) => !(trade.lots > 0))) {
      const cheapest = execution.trades.filter((trade) => trade.budget > 0 && trade.price > 0).sort((a, b) => a.lotCost - b.lotCost)[0];
      const holdAmount = execution.outsidePrev + execution.rdnBalance + entry.stock;
      const need = cheapest ? `1 lot ${cheapest.name} ≈ ${formatCurrency(Math.round(buyCost(cheapest.price, 1, state.technical.stockFee)))}` : "1 lot";
      items.push(`<li class="muted-strong"><b>Saham</b><span class="hl">Belum ada pembelian bulan ini, tidak perlu transfer</span>${kvRows([["Dana", `${formatCurrency(holdAmount)} belum cukup 1 lot`], ["Butuh", need], ["Nasib dana", "simpan di rekening Anda; ditransfer bersama bulan berikutnya"]])}${boxes}</li>`);
    } else {
      const rows = [["Alokasi → beli", lines], execution.totalFee > 0 ? ["Fee Stockbit", formatCurrency(execution.totalFee) + " (sudah termasuk)"] : null, ["Sisa RDN", formatCurrency(execution.remainder)]];
      const note = now ? "" : moreDetails(`${entry.month}-stock`, "Jumlah lot dihitung ulang dengan harga hari itu; sisa mengendap di RDN.");
      items.push(`<li><b>Saham</b>${head}${kvRows(rows)}${note}${boxes}</li>`);
    }
  } else {
    const idle = execution.remainder > 0 ? ` Saldo RDN ${formatCurrency(execution.remainder)} tetap mengendap.` : "";
    items.push(`<li class="muted"><b>Saham</b>Tidak ada belanja bulan ini.${idle}</li>`);
  }
  const settlement = state.settlements.find((item) => item.month === entry.month);
  if (entry.etf > 0) items.push(`<li><b>ETF</b><span class="hl">Tabung <strong>${formatCurrency(entry.etf)}</strong> di rekening penampung${settlement ? "" : ' <span class="sub">(belum dikirim ke IBKR)</span>'}</span></li>`);
  else items.push(`<li class="muted"><b>ETF</b>Tidak ada tabungan ETF bulan ini.</li>`);
  if (settlement) {
    const manual = settlementRates[settlement.month] > 0;
    const rate = manual ? settlementRates[settlement.month] : state.technical.usdRate;
    const routeNote = state.technical.route;
    const sources = settlement.components.map((item) => `bulan ${item.month} ${formatCurrency(item.amount)}`).join(", ");
    const placeholder = state.technical.usdRate > 0 ? decimalInputFormatter.format(state.technical.usdRate) : "isi manual";
    const rateInput = `<span class="wire-rate"><label>Kurs hari kirim <input class="wire-rate-input" data-month="${settlement.month}" type="text" inputmode="decimal" autocomplete="off" placeholder="${placeholder}" value="${manual ? decimalInputFormatter.format(rate) : ""}"></label></span>`;
    const costRow = routeNote
      ? ["Biaya", `rute ${routeNote.name} ≈ ${formatCurrency(Math.round(settlement.amount * routeNote.pct))} (${formatPercent(routeNote.pct, 2)}), sudah di kurs`]
      : ["Biaya", fee > 0 ? `wire ${formatCurrency(fee)} · siapkan ${formatCurrency(settlement.amount + fee)}` : "wire Rp 0"];
    const ibkrPct = state.technical.ibkrFee;
    const detail = (extra) => moreDetails(`${entry.month}-wire`, [`Sumber dana: ${sources}.`, extra, "Estimasi: hitung ulang di hari kirim dengan kurs dan harga ETF terbaru."].filter(Boolean).join("<br>"));
    if (rate > 0) {
      const usd = usdSplit(settlement, rate, ibkrPct);
      const buys = chips(usd.rows.filter((item) => item.usd > 0).map((item) => [item.name, formatUsd(item.usd)]));
      const rateNote = manual ? "kurs hari kirim" : routeNote ? "kurs efektif rute termurah" : "kurs saat ini";
      const rows = [["Kurs", `${formatCurrency(rate)} · ${rateNote}`], costRow, ibkrPct > 0 ? ["Fee IBKR", `≈ ${formatUsd(usd.fee)} (${formatPercent(ibkrPct, 2)}), sudah dikurangkan`] : null, ["Beli (USD)", buys]];
      items.push(`<li class="wire"><b>Setor IBKR</b><span class="hl">Kirim <strong>${formatCurrency(settlement.amount)}</strong> ≈ <strong>${formatUsd(usd.total)}</strong></span>${kvRows(rows)}${detail("")}${rateInput}</li>`);
    } else {
      const scale = 1 + (ibkrPct || 0);
      const buys = chips(settlement.allocation.filter((item) => item.amount > 0).map((item) => [item.name, formatCurrency(Math.round(item.amount / scale))]));
      const rows = [costRow, ibkrPct > 0 ? ["Fee IBKR", `${formatPercent(ibkrPct, 2)}, sudah dikurangkan`] : null, ["Beli (Rp)", buys]];
      items.push(`<li class="wire"><b>Setor IBKR</b><span class="hl">Kirim <strong>${formatCurrency(settlement.amount)}</strong></span>${kvRows(rows)}<em>Isi kurs untuk melihat nominal USD.</em>${detail("")}${rateInput}</li>`);
    }
  }
  const estimate = now ? "" : '<span class="timeline-badge soft">Estimasi</span>';
  const note = now ? "" : `<p class="timeline-note">Dihitung dengan harga hari ini; hitung ulang di awal bulan ${entry.month}.</p>`;
  return `<li class="timeline-card${now ? " is-now" : ""}"><div class="timeline-head"><strong>Bulan ${entry.month}${now ? " · sekarang" : ""}</strong><span class="timeline-badges">${estimate}<span class="timeline-badge">${phaseBadge(state, entry)}</span></span></div>${note}<ul class="timeline-steps">${items.join("")}</ul>${fundControl(state, entry)}</li>`;
}

function renderActionPlan(state) {
  elements.instructionCallout.textContent = `Jika semua langkah diikuti, porsi ETF global menjadi ${formatPercent(state.projectedEtfShare, 1)} pada akhir bulan ${state.settlementHorizon} (target ${formatPercent(state.settings.etfGlobalTarget, 1)}). Setelah itu, input ulang nilai pasar terbaru.`;
  const visible = state.schedule.slice(0, TIMELINE_VISIBLE_MONTHS);
  const plans = monthlyLotPlans(state, visible);
  const cards = visible.map((entry, index) => actionCard(state, entry, plans[index]));
  const rest = state.schedule.slice(TIMELINE_VISIBLE_MONTHS);
  if (rest.length) {
    cards.push(`<li class="timeline-card"><div class="timeline-head"><strong>Bulan ${rest[0].month}–${rest[rest.length - 1].month}</strong><span class="timeline-badges"><span class="timeline-badge soft">Lanjutan</span></span></div><ul class="timeline-steps"><li>Lanjutkan pola yang sama. Total saham ${formatCurrency(sum(rest.map((item) => item.stock)))}, total tabungan ETF ${formatCurrency(sum(rest.map((item) => item.etf)))}. Setoran IBKR tetap di akhir tiap kuartal dengan pembagian yang sudah dikoreksi.</li></ul></li>`);
  }
  elements.actionTimeline.innerHTML = cards.join("");
}

function shortfallRows(rows, usdRate, actual) {
  return rows.map((row, index) => {
    const gap = (row.share - row.target) * 100;
    const size = Math.abs(gap).toFixed(1).replace(".", ",");
    const state = Math.abs(gap) < 0.05 ? "sesuai target" : gap > 0 ? `lebih ${size} poin` : `kurang ${size} poin`;
    const real = actual ? actual.rows[index] : null;
    const plan = row.planned > 0 ? (usdRate ? `${formatUsd(row.planned / usdRate)} (${formatCurrency(row.planned)})` : formatCurrency(row.planned)) : (usdRate ? "US$ 0" : "Rp 0");
    const finalShare = real ? real.after : row.after;
    const off = Math.abs(finalShare - row.target) * 100;
    const verdict = off <= row.band * 100 + 0.0005 ? `<em class="ok">aman · selisih ${off.toFixed(1).replace(".", ",")} poin</em>` : `<em class="warn">di luar band ±${row.band * 100} poin</em>`;
    const right = real
      ? `beli ${formatCurrency(Math.round(real.bought))} <small>(ideal ${formatCurrency(row.planned)})</small> → ${formatPercent(real.after, 1)} ${verdict}`
      : `tambah ${plan} → ${formatPercent(row.after, 1)} ${verdict}`;
    return `<div class="rdn-execution-row"><span>${row.name} · porsi sekarang ${formatPercent(row.share, 1)} (target ${formatPercent(row.target, 1)}, ${state})</span><strong>${right}</strong></div>`;
  }).join("");
}

// Angka nyata saham: jumlah lot yang benar-benar terbeli sepanjang rencana (butuh harga terisi semua).
function actualStockOutcome(state) {
  if (!state.stockPlan.length) return null;
  const plans = monthlyLotPlans(state, state.schedule);
  const stockMonths = plans.filter((_, index) => state.schedule[index].stock > 0);
  if (!stockMonths.length || stockMonths.some((plan) => plan.pending)) return null;
  const targets = state.settings.stockTargets;
  const bought = targets.map(() => 0);
  plans.forEach((plan) => plan.trades.forEach((trade) => {
    const index = targets.findIndex((item) => item.key === trade.key);
    if (index >= 0) bought[index] += (trade.shares || 0) * trade.price;
  }));
  const total = sum(state.stockValues) + sum(bought);
  return { rows: targets.map((_, index) => ({ bought: bought[index], after: total > 0 ? (state.stockValues[index] + bought[index]) / total : 0 })), remainder: plans[plans.length - 1].remainder };
}

function renderShortfall(state) {
  const actual = actualStockOutcome(state);
  elements.shortfallStock.innerHTML = shortfallRows(state.shortfall.stock, 0, actual);
  elements.shortfallEtf.innerHTML = shortfallRows(state.shortfall.etf, state.technical.usdRate);
  const next = state.stockPlan[0];
  const stockNote = !next
    ? "Tidak ada belanja saham dalam horizon rencana ini."
    : next.month === state.firstMonth.month
      ? `Belanja saham pertama: bulan ini, ${formatCurrency(next.amount)}.`
      : `Belanja saham pertama: bulan ${next.month}, ${formatCurrency(next.amount)} → ${next.allocation.map((item) => `${item.name} ${formatCurrency(item.amount)}`).join(" dan ")}.`;
  const fixNote = state.etfShortfallAware
    ? "Dana ETF dibagi menurut kekurangan tiap ETF terhadap targetnya, bukan persentase target mentah."
    : "Semua kamar dalam band, dana dibagi sesuai target normal.";
  const overweight = [...state.shortfall.stock, ...state.shortfall.etf].some((row) => row.share - row.target > 0.0005 && row.planned > 0);
  const overNote = overweight ? " Aset yang porsinya lebih dari target tetap bisa dapat dana karena total ikut bertambah; tidak ada yang dijual, porsinya turun sendiri." : "";
  const lotNote = actual
    ? ` Saham dibeli per lot (100 lembar), jadi kolom kanan Saham Lokal memakai jumlah lot yang benar-benar terbeli, sedikit di bawah angka ideal; sisa ${formatCurrency(Math.round(actual.remainder))} tetap di RDN.`
    : " Isi harga saham di kartu untuk melihat hasil per lot.";
  elements.shortfallNote.textContent = `${stockNote} ${fixNote}${overNote}${lotNote}`;
}

function renderProjection(state) {
  const projectedStockShare = 1 - state.projectedEtfShare;
  elements.projectionTitle.textContent = `Proyeksi akhir bulan ke-${state.settlementHorizon}`;
  elements.projectedEtfValue.textContent = formatCurrency(state.projectedEtf);
  elements.projectedEtfPercent.textContent = formatPercent(state.projectedEtfShare);
  elements.projectedEtfBar.style.width = `${state.projectedEtfShare * 100}%`;
  elements.projectedStockValue.textContent = formatCurrency(state.projectedStock);
  elements.projectedStockPercent.textContent = formatPercent(projectedStockShare);
  elements.projectedStockBar.style.width = `${projectedStockShare * 100}%`;
  const safe = state.projectedEtfShare >= state.lowerEtfBand - EPSILON && state.projectedEtfShare <= state.upperEtfBand + EPSILON;
  elements.projectionStatus.textContent = safe ? "Parent tetap/masuk aman" : "Parent mendekati target";
  elements.projectionStatus.classList.toggle("projection-warning", !safe);
}

function render() {
  const settings = getSettings();
  const technical = getTechnicalSettings();
  updateSettingsValidation(settings);
  updateTechnicalValidation(technical);
  const state = getState(getRawValues(technical), settings, technical);
  const content = statusContent(state);
  renderSettings(state);
  renderInputSummary(state);
  renderStatus(state, content);
  renderCharts(state);
  renderRoutes(state);
  renderHealth(state);
  renderAssetActionTable(state);
  renderActionPlan(state);
  renderShortfall(state);
  renderProjection(state);
  syncFundPresetChips();
  if (window.rkChanged) window.rkChanged();
}

function scheduleRender() {
  if (renderFrame !== null) return;
  renderFrame = requestAnimationFrame(() => {
    renderFrame = null;
    render();
  });
}

function chartOptions() {
  return {
    responsive: true,
    maintainAspectRatio: true,
    cutout: "72%",
    borderWidth: 0,
    animation: { duration: 450 },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#14231f",
        padding: 12,
        titleFont: { family: "Manrope", weight: "700" },
        bodyFont: { family: "DM Mono" },
        callbacks: {
          label(context) {
            const total = sum(context.dataset.data);
            return ` ${context.label}: ${formatPercent(total > 0 ? context.raw / total : 0)}`;
          },
        },
      },
    },
  };
}

function makeChart(id, labels, data, colors) {
  return new Chart(document.querySelector(id), { type: "doughnut", data: { labels, datasets: [{ data, backgroundColor: colors, hoverOffset: 3 }] }, options: chartOptions() });
}

function initializeCharts() {
  if (typeof Chart === "undefined") return;
  charts.global = makeChart("#global-chart", ["ETF Global", "Saham Lokal"], [9_000_000, 6_600_000], ["#0e6b5d", "#f36d4a"]);
  charts.stock = makeChart("#stock-chart", CONFIG.stockAssets.map((item) => item.name), CONFIG.stockAssets.map((item) => INITIAL_VALUES[item.key]), CONFIG.stockAssets.map((item) => item.color));
  charts.etf = makeChart("#etf-chart", CONFIG.etfAssets.map((item) => item.name), CONFIG.etfAssets.map((item) => INITIAL_VALUES[item.key]), CONFIG.etfAssets.map((item) => item.color));
}

function restoreInitialValues() {
  Object.entries(elements.inputs).forEach(([key, input]) => { input.value = formatInputCurrency(INITIAL_VALUES[key]); });
  render();
}

function resetSettings() {
  clearMonthlyInputs();
  elements.monthlyFund.value = formatInputCurrency(DEFAULT_SETTINGS.monthlyFund);
  Object.entries(elements.targetInputs).forEach(([key, input]) => { input.value = DEFAULT_SETTINGS[key]; });
  elements.rdnCarry.value = formatInputCurrency(DEFAULT_TECHNICAL.rdnCarry);
  elements.wireFee.value = formatInputCurrency(DEFAULT_TECHNICAL.wireFee);
  elements.usdRate.value = "";
  elements.stockFee.value = "";
  elements.ibkrFee.value = "";
  elements.etfCurrency.value = "idr";
  lastEtfUnit = "idr";
  syncEtfUnitLabels();
}

function readRoute() {
  try {
    const route = JSON.parse(localStorage.getItem(ROUTE_KEY) || "null");
    return route && route.on && route.rate > 0 ? route : null;
  } catch (error) {
    return null;
  }
}

function syncHeaderRoutePill(route) {
  const pill = document.getElementById("header-route-pill");
  if (!pill) return;
  const label = pill.querySelector("span:last-child");
  if (route) {
    pill.classList.add("is-linked");
    pill.classList.remove("is-manual");
    if (label) label.textContent = `Rute FX: ${route.name} (${formatCurrency(Math.round(route.rate))})`;
  } else {
    pill.classList.remove("is-linked");
    pill.classList.add("is-manual");
    if (label) label.textContent = "Rute FX: Manual";
  }
}

function syncRouteLink() {
  const route = readRoute();
  const box = elements.routeLink;
  if (route) {
    if (!routeLinked) routeBackup = { usd: elements.usdRate.value, fee: elements.wireFee.value };
    routeLinked = true;
    currentRoute = { name: route.name, rate: route.rate, pct: route.pct || 0, X: route.X, t: route.t };
    elements.usdRate.value = decimalInputFormatter.format(route.rate);
    elements.wireFee.value = "0";
    elements.usdRate.readOnly = true;
    elements.wireFee.readOnly = true;
    box.hidden = false;
    box.textContent = `Terhubung ke IBKR vs Flip: rute termurah ${route.name}, kurs efektif ${formatCurrency(Math.round(route.rate))} per US$, biaya rute ≈ ${formatPercent(route.pct || 0, 2)} (dihitung pada nominal ${formatCurrency(route.X)}). Kurs dan biaya wire terkunci; buka tab IBKR vs Flip untuk memperbarui, atau matikan ceklist di sana untuk mengisi manual.`;
  } else if (routeLinked) {
    routeLinked = false;
    currentRoute = null;
    elements.usdRate.readOnly = false;
    elements.wireFee.readOnly = false;
    if (routeBackup) { elements.usdRate.value = routeBackup.usd; elements.wireFee.value = routeBackup.fee; }
    routeBackup = null;
    box.hidden = true;
  } else {
    box.hidden = true;
  }
  syncHeaderRoutePill(route || null);
  scheduleRender();
}

function updatePeriodCopy() {
  if (!elements.targetMonth.value) {
    elements.periodCopy.textContent = "Snapshot aktif";
    return;
  }
  const [year, month] = elements.targetMonth.value.split("-").map(Number);
  const period = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(new Date(year, month - 1, 1));
  elements.periodCopy.textContent = `Snapshot ${period}`;
}

elements.analyzeButton.addEventListener("click", render);
Object.entries(elements.inputs).forEach(([key, input]) => {
  input.addEventListener("input", scheduleRender);
  input.addEventListener("focus", () => { input.value = String(parseAssetInput(key, input.value) || "").replace(".", ","); });
  input.addEventListener("blur", () => { input.value = formatAssetInput(key, parseAssetInput(key, input.value)); scheduleRender(); });
});
elements.actionTimeline.addEventListener("toggle", (event) => {
  const box = event.target.closest && event.target.closest("details.more");
  if (!box) return;
  if (box.open) openDetails.add(box.dataset.key);
  else openDetails.delete(box.dataset.key);
}, true);
elements.actionTimeline.addEventListener("change", (event) => {
  const fundCheck = event.target.closest(".fund-check");
  if (fundCheck) {
    const month = fundCheck.dataset.month;
    if (fundCheck.checked) fundOverrides[month] = { amount: 0 };
    else delete fundOverrides[month];
    render();
    const box = elements.actionTimeline.querySelector(`.fund-input[data-month="${month}"]`);
    if (box) box.focus();
    return;
  }
  const fundInput = event.target.closest(".fund-input");
  if (fundInput) {
    fundOverrides[fundInput.dataset.month] = { amount: parseCurrency(fundInput.value) };
    render();
    return;
  }
  const priceInput = event.target.closest(".stock-price-input");
  if (priceInput) {
    const price = parseCurrency(priceInput.value);
    if (price > 0) stockPrices[priceInput.dataset.ticker][priceInput.dataset.month] = price;
    else delete stockPrices[priceInput.dataset.ticker][priceInput.dataset.month];
    render();
    return;
  }
  const input = event.target.closest(".wire-rate-input");
  if (!input) return;
  const rate = parseDecimal(input.value);
  if (rate > 0) settlementRates[input.dataset.month] = rate;
  else delete settlementRates[input.dataset.month];
  render();
});
["stockFee", "ibkrFee"].forEach((name) => {
  const input = elements[name];
  input.addEventListener("input", scheduleRender);
  input.addEventListener("blur", () => { const fee = parseDecimal(input.value); input.value = fee > 0 ? decimalInputFormatter.format(fee) : ""; scheduleRender(); });
});
document.querySelector("#tol-toggle").addEventListener("click", () => {
  const flag = document.querySelector("#tol-collapsed");
  flag.value = flag.value === "1" ? "0" : "1";
  applyToleranceToggle();
  if (window.rkChanged) window.rkChanged();
});
elements.usdRate.addEventListener("input", scheduleRender);
elements.usdRate.addEventListener("focus", () => { elements.usdRate.value = String(parseDecimal(elements.usdRate.value) || "").replace(".", ","); });
elements.usdRate.addEventListener("blur", () => { const rate = parseDecimal(elements.usdRate.value); elements.usdRate.value = rate > 0 ? decimalInputFormatter.format(rate) : ""; scheduleRender(); });
elements.etfCurrency.addEventListener("change", () => {
  const rate = parseDecimal(elements.usdRate.value);
  const next = elements.etfCurrency.value;
  if (next === "usd" && rate <= 0) {
    elements.etfCurrency.value = "idr";
    elements.usdRate.focus();
    return;
  }
  CONFIG.etfAssets.forEach(({ key }) => {
    const input = elements.inputs[key];
    const idr = lastEtfUnit === "usd" ? parseDecimal(input.value) * rate : parseCurrency(input.value);
    input.value = next === "usd" ? decimalInputFormatter.format(idr / rate) : formatInputCurrency(idr);
  });
  lastEtfUnit = next;
  syncEtfUnitLabels();
  render();
});
elements.monthlyFund.addEventListener("input", scheduleRender);
elements.monthlyFund.addEventListener("focus", () => { elements.monthlyFund.value = String(parseCurrency(elements.monthlyFund.value) || ""); });
elements.monthlyFund.addEventListener("blur", () => { elements.monthlyFund.value = formatInputCurrency(parseCurrency(elements.monthlyFund.value)); scheduleRender(); });
Object.values(elements.targetInputs).forEach((input) => {
  input.addEventListener("input", scheduleRender);
  input.addEventListener("blur", () => {
    const value = parseTarget(input.value);
    if (Number.isFinite(value)) input.value = String(value);
    scheduleRender();
  });
});
[elements.rdnCarry, elements.wireFee].forEach((input) => {
  input.addEventListener("input", scheduleRender);
  input.addEventListener("focus", () => { input.value = String(parseCurrency(input.value) || ""); });
  input.addEventListener("blur", () => { input.value = formatInputCurrency(parseCurrency(input.value)); scheduleRender(); });
});
let activeAssetFilter = "all";

function syncFundPresetChips() {
  const current = parseCurrency(elements.monthlyFund ? elements.monthlyFund.value : "");
  document.querySelectorAll("[data-fund-preset]").forEach((btn) => {
    const val = Number(btn.getAttribute("data-fund-preset") || 0);
    btn.classList.toggle("active", current > 0 && current === val);
  });
}

function renderAssetActionTable(state) {
  const tbody = document.getElementById("asset-action-body");
  if (!tbody || !state || !state.settings) return;

  const firstMonthNum = state.firstMonth ? state.firstMonth.month : 1;
  const stockPlanEntry = Array.isArray(state.stockPlan)
    ? state.stockPlan.find((p) => p.month === firstMonthNum)
    : null;
  const stockPlanMap = new Map(
    (stockPlanEntry && Array.isArray(stockPlanEntry.allocation) ? stockPlanEntry.allocation : [])
      .map((item) => [item.key, item.amount])
  );

  const firstSettlement = Array.isArray(state.settlements)
    ? state.settlements.find((s) => s.month === firstMonthNum)
    : null;
  const etfSettlementMap = new Map(
    (firstSettlement && Array.isArray(firstSettlement.allocation) ? firstSettlement.allocation : [])
      .map((item) => [item.key, item.amount])
  );

  const monthlyEtfBudget = state.firstMonth ? state.firstMonth.etf : 0;
  const estEtfAlloc = monthlyEtfBudget > 0
    ? (state.inverseActive
      ? allocateRebalance(state.etfValues, monthlyEtfBudget, state.settings.etfTargets)
      : allocateByWeights(monthlyEtfBudget, state.settings.etfTargets))
    : [];
  const estEtfMap = new Map(estEtfAlloc.map((item) => [item.key, item.amount]));

  const rows = [];

  state.settings.stockTargets.forEach((item, index) => {
    const value = state.stockValues[index] || 0;
    const share = (state.stockShares[index] || 0) * 100;
    const target = (item.weight || 0) * 100;
    const band = bandFor(item.weight || 0, CONFIG.stockBand) * 100;
    const delta = share - target;
    const amount = stockPlanMap.get(item.key) || 0;
    const resolvedPrice = resolveStockPrice(item.key, firstMonthNum);

    let badgeClass = "is-hold";
    let badgeText = "Hold · Rp 0";
    if (amount > 0) {
      badgeClass = "is-buy";
      if (resolvedPrice && resolvedPrice.price > 0) {
        const lotCost = buyCost(resolvedPrice.price, 1, state.technical.stockFee);
        const lots = lotCost > 0 ? Math.floor(amount / lotCost) : 0;
        badgeText = lots > 0 ? `Beli ${lots} lot · ${formatCurrency(amount)}` : `Tabung RDN · ${formatCurrency(amount)}`;
      } else {
        badgeText = `Beli ${formatCurrency(amount)}`;
      }
    } else if (delta > band) {
      badgeClass = "is-over";
      badgeText = "Overweight · Tahan";
    }

    rows.push({ group: "stock", groupLabel: "Saham Lokal (IDX)", item, value, share, target, band, delta, badgeClass, badgeText });
  });

  state.settings.etfTargets.forEach((item, index) => {
    const value = state.etfValues[index] || 0;
    const share = (state.etfShares[index] || 0) * 100;
    const target = (item.weight || 0) * 100;
    const band = bandFor(item.weight || 0, CONFIG.etfBand) * 100;
    const delta = share - target;
    const settAmt = etfSettlementMap.get(item.key) || 0;
    const saveAmt = estEtfMap.get(item.key) || 0;

    let badgeClass = "is-hold";
    let badgeText = "Hold · Rp 0";
    if (settAmt > 0) {
      badgeClass = "is-buy";
      badgeText = `Kirim & Beli ${formatCurrency(settAmt)}`;
    } else if (saveAmt > 0) {
      badgeClass = "is-save";
      badgeText = `Tabung ${formatCurrency(saveAmt)}`;
    } else if (delta > band) {
      badgeClass = "is-over";
      badgeText = "Overweight · Tahan";
    }

    rows.push({ group: "etf", groupLabel: "ETF Global (IBKR)", item, value, share, target, band, delta, badgeClass, badgeText });
  });

  tbody.innerHTML = rows.map((row) => {
    const low = Math.max(0, row.target - row.band);
    const high = Math.min(100, row.target + row.band);
    const fillW = Math.min(100, Math.max(0, row.share));
    const fillState = row.delta < -row.band ? "is-under" : row.delta > row.band ? "is-over" : "";
    const driftClass = Math.abs(row.delta) < 0.05 ? "is-flat" : row.delta < 0 ? "is-neg" : "is-pos";
    const driftText = `${row.delta >= 0 ? "+" : ""}${row.delta.toFixed(1)}%`;
    const isHidden = activeAssetFilter !== "all" && activeAssetFilter !== row.group;

    return `<tr data-asset-key="${row.item.key}" data-group="${row.group}"${isHidden ? " hidden" : ""}>
      <td>
        <div class="asset-name-cell">
          <strong>${row.item.name}</strong>
          <span class="asset-group-tag">${row.groupLabel}</span>
        </div>
      </td>
      <td class="num mono">${formatCurrency(row.value)}</td>
      <td class="alloc-cell">
        <div class="alloc-nums">
          <strong class="mono">${row.share.toFixed(1)}%</strong>
          <span class="mono" style="color:var(--text-muted)">Target ${row.target.toFixed(1)}%</span>
        </div>
        <div class="alloc-bullet" title="Aktual ${row.share.toFixed(1)}% | Target ${row.target.toFixed(1)}% (±${row.band.toFixed(1)}%)">
          <span class="alloc-band" style="left:${low.toFixed(1)}%;width:${Math.max(2, high - low).toFixed(1)}%"></span>
          <div class="alloc-fill ${fillState}" style="width:${fillW.toFixed(1)}%"></div>
          <span class="alloc-target-mark" style="left:${Math.min(100, Math.max(0, row.target)).toFixed(1)}%"></span>
        </div>
      </td>
      <td class="num"><span class="drift-val ${driftClass}">${driftText}</span></td>
      <td class="num"><span class="action-badge ${row.badgeClass}">${row.badgeText}</span></td>
    </tr>`;
  }).join("");
}

function autoBalanceGroup(group) {
  const inputMap = {
    global: [elements.targetInputs.etfGlobal, elements.targetInputs.stockGlobal],
    stock: [elements.targetInputs.bmri, elements.targetInputs.bbri],
    etf: [elements.targetInputs.etf1, elements.targetInputs.etf2, elements.targetInputs.etf3, elements.targetInputs.etf4],
  };
  const inputs = (inputMap[group] || []).filter(Boolean);
  if (!inputs.length) return;
  const nums = inputs.map((el) => Math.max(0, parseDecimal(el.value)));
  const total = sum(nums);
  let scaled;
  if (total <= 0) {
    const base = Math.floor(100 / inputs.length);
    scaled = inputs.map((_, idx) => (idx === 0 ? 100 - base * (inputs.length - 1) : base));
  } else {
    scaled = nums.map((n) => Math.round((n / total) * 1000) / 10);
    const diff = Math.round((100 - sum(scaled)) * 10) / 10;
    if (Math.abs(diff) > 0) {
      let maxIdx = 0;
      scaled.forEach((v, idx) => { if (v > scaled[maxIdx]) maxIdx = idx; });
      scaled[maxIdx] = Math.round((scaled[maxIdx] + diff) * 10) / 10;
    }
  }
  inputs.forEach((el, idx) => {
    el.value = decimalInputFormatter.format(scaled[idx]);
  });
  render();
}

function initWorkspaceUi() {
  document.querySelectorAll("[data-reb-in-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-reb-in-tab");
      document.querySelectorAll("[data-reb-in-tab]").forEach((b) => {
        const active = b.getAttribute("data-reb-in-tab") === target;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });
      const rutinPane = document.getElementById("pane-input-rutin");
      const configPane = document.getElementById("pane-input-config");
      if (rutinPane) rutinPane.hidden = target !== "rutin";
      if (configPane) configPane.hidden = target !== "config";
    });
  });

  document.querySelectorAll("[data-reb-out-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-reb-out-tab");
      document.querySelectorAll("[data-reb-out-tab]").forEach((b) => {
        const active = b.getAttribute("data-reb-out-tab") === target;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });
      ["timeline", "charts", "projection"].forEach((name) => {
        const pane = document.getElementById(`pane-out-${name}`);
        if (pane) pane.hidden = target !== name;
      });
      if (target === "charts") {
        Object.values(charts).forEach((chart) => {
          if (chart && typeof chart.resize === "function") chart.resize();
        });
      }
    });
  });

  document.querySelectorAll("[data-asset-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeAssetFilter = btn.getAttribute("data-asset-filter") || "all";
      document.querySelectorAll("[data-asset-filter]").forEach((b) => {
        b.classList.toggle("active", b.getAttribute("data-asset-filter") === activeAssetFilter);
      });
      document.querySelectorAll("#asset-action-body tr[data-group]").forEach((row) => {
        const group = row.getAttribute("data-group");
        row.hidden = activeAssetFilter !== "all" && activeAssetFilter !== group;
      });
    });
  });

  document.querySelectorAll("[data-fund-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = Number(btn.getAttribute("data-fund-preset") || 0);
      if (elements.monthlyFund && val > 0) {
        elements.monthlyFund.value = formatInputCurrency(val);
        render();
      }
    });
  });

  document.querySelectorAll("[data-autobal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      autoBalanceGroup(btn.getAttribute("data-autobal"));
    });
  });
}

elements.targetMonth.addEventListener("change", () => {
  clearMonthlyInputs();
  updatePeriodCopy();
  render();
});
elements.resetButton.addEventListener("click", () => {
  resetSettings();
  elements.targetMonth.value = "2027-06";
  updatePeriodCopy();
  restoreInitialValues();
});

initWorkspaceUi();
syncEtfUnitLabels();
initializeCharts();
updatePeriodCopy();
render();


// ===== Kait penyimpanan untuk Rencana Keuangan (lihat ../bridge.js) =====
function rkGetState() {
  const fields = {};
  document.querySelectorAll("input[id], select[id]").forEach((el) => {
    fields[el.id] = el.type === "checkbox" ? el.checked : el.value;
  });
  const rdn = {};
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith(RDN_STORAGE_PREFIX)) rdn[key] = localStorage.getItem(key);
    }
  } catch (error) { /* abaikan */ }
  return { v: 1, fields, stockPrices, settlementRates, fundOverrides, lastEtfUnit, rdn };
}

function rkSetState(state) {
  if (!state || typeof state !== "object") return;
  const fields = state.fields || {};
  if (typeof fields["etf-currency"] === "string") {
    elements.etfCurrency.value = fields["etf-currency"];
    lastEtfUnit = elements.etfCurrency.value;
  }
  Object.entries(fields).forEach(([id, value]) => {
    if (id === "etf-currency") return;
    const el = document.getElementById(id);
    if (!el) return;
    if (el.type === "checkbox") el.checked = !!value;
    else if (typeof value === "string") el.value = value;
  });
  Object.keys(stockPrices).forEach((ticker) => {
    Object.keys(stockPrices[ticker]).forEach((month) => delete stockPrices[ticker][month]);
    Object.assign(stockPrices[ticker], (state.stockPrices || {})[ticker] || {});
  });
  Object.keys(settlementRates).forEach((key) => delete settlementRates[key]);
  Object.assign(settlementRates, state.settlementRates || {});
  Object.keys(fundOverrides).forEach((key) => delete fundOverrides[key]);
  Object.assign(fundOverrides, state.fundOverrides || {});
  try {
    Object.entries(state.rdn || {}).forEach(([key, value]) => {
      if (key.startsWith(RDN_STORAGE_PREFIX)) localStorage.setItem(key, String(value));
    });
  } catch (error) { /* abaikan */ }
  syncEtfUnitLabels();
  updatePeriodCopy();
  applyToleranceToggle();
  render();
}
