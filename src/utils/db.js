import { DEFAULT_BRANCHES, DEFAULT_PIN, STORAGE_KEY, createBlankData } from './store';

const DB_NAME = 'ipu_business_db';
const DB_VERSION = 2;

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser'));
      return;
    }

    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains('kv')) {
        db.createObjectStore('kv', { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains('items')) {
        db.createObjectStore('items', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('sales')) {
        const salesStore = db.createObjectStore('sales', { keyPath: 'key' });
        salesStore.createIndex('date', 'date', { unique: false });
        salesStore.createIndex('branch', 'branch', { unique: false });
      }
      if (!db.objectStoreNames.contains('pay')) {
        db.createObjectStore('pay', { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains('exp')) {
        const expStore = db.createObjectStore('exp', { keyPath: 'id' });
        expStore.createIndex('d', 'd', { unique: false });
        expStore.createIndex('b', 'b', { unique: false });
      }

      // Reset v1 demo data to clean blank register with owner PIN 2004
      if (event.oldVersion > 0 && event.oldVersion < 2) {
        const tx = event.target.transaction;
        const blank = createBlankData();
        tx.objectStore('kv').clear();
        tx.objectStore('sales').clear();
        tx.objectStore('pay').clear();
        tx.objectStore('exp').clear();
        tx.objectStore('kv').put({
          key: 'config',
          pin: blank.pin,
          branches: blank.branches,
          nid: blank.nid,
          iid: blank.iid,
        });
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          // Ignore
        }
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txPromise(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
  });
}

function getAllFromStore(store) {
  return new Promise((resolve, reject) => {
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

function getFromStore(store, key) {
  return new Promise((resolve, reject) => {
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function replaceAllInDB(data) {
  const db = await openDB();
  const tx = db.transaction(['kv', 'items', 'sales', 'pay', 'exp'], 'readwrite');

  tx.objectStore('kv').clear();
  tx.objectStore('items').clear();
  tx.objectStore('sales').clear();
  tx.objectStore('pay').clear();
  tx.objectStore('exp').clear();

  tx.objectStore('kv').put({
    key: 'config',
    pin: data.pin || DEFAULT_PIN,
    branches: data.branches?.length ? data.branches : [...DEFAULT_BRANCHES],
    nid: data.nid || 1,
    iid: data.iid || 20,
  });

  const itemsStore = tx.objectStore('items');
  (data.items || []).forEach((item) => itemsStore.put(item));

  const salesStore = tx.objectStore('sales');
  for (const key in data.sales || {}) {
    const [date, branch] = key.split('|');
    salesStore.put({ key, date, branch, entry: data.sales[key] });
  }

  const payStore = tx.objectStore('pay');
  for (const key in data.pay || {}) {
    payStore.put({ key, ...data.pay[key] });
  }

  const expStore = tx.objectStore('exp');
  (data.exp || []).forEach((e) => expStore.put(e));

  await txPromise(tx);
  db.close();
}

export async function loadAllFromDB() {
  try {
    const db = await openDB();
    const tx = db.transaction(['kv', 'items', 'sales', 'pay', 'exp'], 'readonly');

    const [config, items, salesRows, payRows, expRows] = await Promise.all([
      getFromStore(tx.objectStore('kv'), 'config'),
      getAllFromStore(tx.objectStore('items')),
      getAllFromStore(tx.objectStore('sales')),
      getAllFromStore(tx.objectStore('pay')),
      getAllFromStore(tx.objectStore('exp')),
    ]);

    await txPromise(tx);
    db.close();

    if (config) {
      const sales = {};
      salesRows.forEach((row) => {
        sales[row.key] = row.entry;
      });

      const pay = {};
      payRows.forEach((row) => {
        pay[row.key] = {
          cash: row.cash || 0,
          upi: row.upi || 0,
          oth: row.oth || 0,
        };
      });

      return {
        pin: config.pin || DEFAULT_PIN,
        branches: config.branches?.length ? config.branches : [...DEFAULT_BRANCHES],
        items,
        sales,
        pay,
        exp: expRows,
        nid: config.nid || 1,
        iid: config.iid || 20,
      };
    }

    const initial = createBlankData();
    await replaceAllInDB(initial);
    return initial;
  } catch (err) {
    console.warn('IndexedDB unavailable, falling back to blank register:', err);
    return createBlankData();
  }
}

export async function saveRegisterToDB(date, branch, entry, pay) {
  const db = await openDB();
  const key = `${date}|${branch}`;
  const tx = db.transaction(['sales', 'pay'], 'readwrite');
  tx.objectStore('sales').put({ key, date, branch, entry });
  tx.objectStore('pay').put({ key, ...pay });
  await txPromise(tx);
  db.close();
}

export async function putExpenseToDB(expense, nextNid) {
  const db = await openDB();
  const stores = nextNid !== undefined ? ['exp', 'kv'] : ['exp'];
  const tx = db.transaction(stores, 'readwrite');
  tx.objectStore('exp').put(expense);

  if (nextNid !== undefined) {
    const kvStore = tx.objectStore('kv');
    const config = await getFromStore(kvStore, 'config');
    if (config) {
      kvStore.put({ ...config, nid: nextNid });
    }
  }

  await txPromise(tx);
  db.close();
}

export async function deleteExpenseFromDB(id) {
  const db = await openDB();
  const tx = db.transaction(['exp'], 'readwrite');
  tx.objectStore('exp').delete(id);
  await txPromise(tx);
  db.close();
}

export async function putItemToDB(item, nextIid) {
  const db = await openDB();
  const stores = nextIid !== undefined ? ['items', 'kv'] : ['items'];
  const tx = db.transaction(stores, 'readwrite');
  tx.objectStore('items').put(item);

  if (nextIid !== undefined) {
    const kvStore = tx.objectStore('kv');
    const config = await getFromStore(kvStore, 'config');
    if (config) {
      kvStore.put({ ...config, iid: nextIid });
    }
  }

  await txPromise(tx);
  db.close();
}

export async function deleteItemFromDB(id) {
  const db = await openDB();
  const tx = db.transaction(['items'], 'readwrite');
  tx.objectStore('items').delete(id);
  await txPromise(tx);
  db.close();
}

export async function saveConfigToDB(partial) {
  const db = await openDB();
  const tx = db.transaction(['kv'], 'readwrite');
  const kvStore = tx.objectStore('kv');
  const existing = (await getFromStore(kvStore, 'config')) || {
    key: 'config',
    pin: DEFAULT_PIN,
    branches: [...DEFAULT_BRANCHES],
    nid: 1,
    iid: 20,
  };
  kvStore.put({ ...existing, ...partial });
  await txPromise(tx);
  db.close();
}

export async function getStorageEstimate() {
  if (navigator.storage && navigator.storage.estimate) {
    try {
      const est = await navigator.storage.estimate();
      return {
        usageBytes: est.usage || 0,
        quotaBytes: est.quota || 0,
      };
    } catch {
      return null;
    }
  }
  return null;
}
