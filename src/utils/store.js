import { getTodayISO, toISODate } from './format';

export const STORAGE_KEY = 'ipu_v1';
export const THEME_KEY = 'ipu_theme';

export const DEFAULT_BRANCHES = ['Branch 1', 'Branch 2', 'Branch 3'];

export const PURCHASE_CATS = ['Raw Materials', 'Vegetables', 'Groceries'];

export const BRANCH_EXPENSE_CATS = [
  'Raw Materials',
  'Vegetables',
  'Groceries',
  'Gas',
  'Electricity',
  'Staff Salary',
  'Transportation',
  'Packing Materials',
  'Maintenance',
  'Other Expenses',
];

export const COMMON_EXPENSE_CATS = [
  'Head office expenses',
  'Common staff salary',
  'Transportation',
  'Marketing',
  'Other shared expenses',
];

export const PAYMENT_MODES = ['Cash', 'UPI', 'Other'];

const SEED_ITEMS = [
  ['Idiyappam', 10, 5, 1],
  ['Puttu', 15, 7, 1],
  ['Appam', 12, 6, 0.8],
  ['Kal Dosai', 10, 4.5, 0.9],
  ['Idli', 8, 3.5, 1],
  ['Vada', 8, 4, 0.7],
  ['Pongal', 40, 20, 0.4],
  ['Kurma', 20, 9, 0.5],
];

export const DEFAULT_PIN = '2004';

export function createBlankData() {
  return {
    pin: DEFAULT_PIN,
    branches: [...DEFAULT_BRANCHES],
    items: SEED_ITEMS.map((x, i) => ({
      id: `i${i}`,
      name: x[0],
      rate: x[1],
      cost: x[2],
      sc: x[3],
    })),
    sales: {},
    pay: {},
    exp: [],
    nid: 1,
    iid: 20,
  };
}

export function createSeedData() {
  let s = 7;
  const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const today = getTodayISO();

  const data = {
    pin: DEFAULT_PIN,
    branches: [...DEFAULT_BRANCHES],
    items: [],
    sales: {},
    pay: {},
    exp: [],
    nid: 1,
    iid: 20,
  };

  SEED_ITEMS.forEach((x, i) => {
    data.items.push({
      id: `i${i}`,
      name: x[0],
      rate: x[1],
      cost: x[2],
      sc: x[3],
    });
  });

  const prev = {};
  const t0 = new Date(`${today}T00:00:00`);

  for (let n = 89; n >= 0; n--) {
    const dt = new Date(t0);
    dt.setDate(dt.getDate() - n);
    const d = toISODate(dt);

    data.branches.forEach((b, bi) => {
      const bf = [1, 0.85, 0.7][bi] ?? 0.75;
      const e = {};
      let amt = 0;

      data.items.forEach((item) => {
        const o = prev[b + item.id] || 0;
        const a = Math.round((120 + rn() * 100) * bf * (item.sc || 1));
        const sold = Math.floor((o + a) * (0.6 + rn() * 0.35));
        e[item.id] = {
          n: item.name,
          r: item.rate,
          c: item.cost,
          o,
          a,
          s: sold,
        };
        prev[b + item.id] = o + a - sold;
        amt += sold * item.rate;
      });

      data.sales[`${d}|${b}`] = e;
      const dif = rn() < 0.2 ? Math.round(rn() * 60) : 0;
      data.pay[`${d}|${b}`] = {
        cash: Math.max(0, Math.round(amt * 0.62) - dif),
        upi: Math.round(amt * 0.36),
        oth: Math.round(amt * 0.02),
      };

      const dailyExp = [
        ['Raw Materials', 'Rice', Math.round((6 + rn() * 4) * bf), 58],
        ['Raw Materials', 'Coconut', Math.round(12 * bf), 30],
        ['Vegetables', 'Vegetables', 3, 40],
        ['Gas', 'Gas cylinder use', 1, 120],
        ['Staff Salary', 'Daily wages', 2, 450],
        ['Packing Materials', 'Packing covers', 1, 90],
      ];

      dailyExp.forEach((x) => {
        data.exp.push({
          id: data.nid++,
          d,
          b,
          c: x[0],
          i: x[1],
          q: x[2],
          r: x[3],
          p: 'Cash',
          m: '',
        });
      });
    });

    if (n % 7 === 0) {
      data.exp.push({
        id: data.nid++,
        d,
        b: 'ALL',
        c: 'Head office expenses',
        i: 'Office and accounts',
        q: 1,
        r: 800,
        p: 'UPI',
        m: '',
      });
    }
    if (n % 15 === 0) {
      data.exp.push({
        id: data.nid++,
        d,
        b: 'ALL',
        c: 'Marketing',
        i: 'Flex banner and flyers',
        q: 1,
        r: 600,
        p: 'Cash',
        m: '',
      });
    }
  }

  return data;
}

export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items)) {
        if (!Array.isArray(parsed.branches) || parsed.branches.length === 0) {
          parsed.branches = [...DEFAULT_BRANCHES];
        }
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to load stored data', e);
  }
  const seeded = createSeedData();
  saveData(seeded);
  return seeded;
}

export function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save data', e);
  }
}

export function getBranches(data) {
  return data?.branches?.length ? data.branches : DEFAULT_BRANCHES;
}

export function calcDayBranch(data, date, branch) {
  const key = `${date}|${branch}`;
  const entry = data.sales[key] || {};
  const result = {
    amt: 0,
    cogs: 0,
    qty: 0,
    av: 0,
    cl: 0,
    rows: [],
    has: !!data.sales[key],
  };

  for (const id in entry) {
    const x = entry[id];
    const av = (Number(x.o) || 0) + (Number(x.a) || 0);
    const sold = Number(x.s) || 0;
    const cl = av - sold;
    const rate = Number(x.r) || 0;
    const cost = Number(x.c) || 0;

    result.av += av;
    result.cl += cl;
    result.qty += sold;
    result.amt += sold * rate;
    result.cogs += sold * cost;
    result.rows.push({
      id,
      n: x.n,
      r: rate,
      c: cost,
      o: Number(x.o) || 0,
      a: Number(x.a) || 0,
      av,
      s: sold,
      cl,
      amt: sold * rate,
    });
  }

  return result;
}

export function aggregateData(data, dateFilter) {
  const branches = getBranches(data);
  const res = {};
  [...branches, 'ALL'].forEach((b) => {
    res[b] = {
      sales: 0,
      cogs: 0,
      qty: 0,
      opex: 0,
      pur: 0,
      col: 0,
      cash: 0,
      upi: 0,
      oth: 0,
      days: new Set(),
    };
  });

  for (const k in data.sales) {
    const [d, b] = k.split('|');
    if (!dateFilter(d) || !res[b]) continue;
    const t = calcDayBranch(data, d, b);
    const o = res[b];
    const p = data.pay[k] || {};
    const cash = Number(p.cash) || 0;
    const upi = Number(p.upi) || 0;
    const oth = Number(p.oth) || 0;

    o.sales += t.amt;
    o.cogs += t.cogs;
    o.qty += t.qty;
    o.days.add(d);
    o.cash += cash;
    o.upi += upi;
    o.oth += oth;
    o.col += cash + upi + oth;
  }

  data.exp.forEach((e) => {
    if (!dateFilter(e.d) || !res[e.b]) return;
    const total = (Number(e.q) || 0) * (Number(e.r) || 0);
    const isPurchase = PURCHASE_CATS.includes(e.c) && e.b !== 'ALL';
    res[e.b][isPurchase ? 'pur' : 'opex'] += total;
  });

  const T = {
    sales: 0,
    cogs: 0,
    opex: 0,
    pur: 0,
    col: 0,
    cash: 0,
    upi: 0,
    oth: 0,
    qty: 0,
    common: res.ALL.opex,
    days: new Set(),
  };

  branches.forEach((b) => {
    const o = res[b];
    o.gross = o.sales - o.cogs;
    o.net = o.gross - o.opex;
    o.pct = o.sales ? (o.net / o.sales) * 100 : 0;
    o.exp = o.opex + o.pur;
    ['sales', 'cogs', 'opex', 'pur', 'col', 'cash', 'upi', 'oth', 'qty'].forEach((k) => {
      T[k] += o[k];
    });
    o.days.forEach((x) => T.days.add(x));
  });

  T.gross = T.sales - T.cogs;
  T.net = T.gross - T.opex - T.common;
  T.pct = T.sales ? (T.net / T.sales) * 100 : 0;
  T.exp = T.opex + T.pur + T.common;
  T.nd = T.days.size;
  res.T = T;

  return res;
}

export function getPreviousEntry(data, date, branch) {
  let maxDate = '';
  for (const k in data.sales) {
    const [d, b] = k.split('|');
    if (b === branch && d < date && d > maxDate) {
      maxDate = d;
    }
  }
  return maxDate ? { date: maxDate, entry: data.sales[`${maxDate}|${branch}`] } : null;
}
