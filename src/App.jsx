import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  Receipt,
  Building2,
  FileSpreadsheet,
  BarChart3,
  Settings,
  Lock,
  Sun,
  Moon,
  Leaf,
  Copy,
  X,
} from 'lucide-react';
import {
  THEME_KEY,
  createSeedData,
  getBranches,
  loadData,
  saveData,
} from './utils/store';
import { formatDateDisplay, getTodayISO } from './utils/format';
import PinLock from './components/PinLock';
import DashboardView from './components/DashboardView';
import SalesRegisterView from './components/SalesRegisterView';
import ExpensesView from './components/ExpensesView';
import ClosingReportView from './components/ClosingReportView';
import ReportsView from './components/ReportsView';
import SettingsView from './components/SettingsView';

const TABS = [
  { id: 'dash', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
  { id: 'reg', label: 'Sales Register', short: 'Sales', icon: ClipboardList },
  { id: 'exp', label: 'Expenses', short: 'Expenses', icon: Receipt },
  { id: 'com', label: 'Common Expenses', short: 'Common', icon: Building2 },
  { id: 'cls', label: 'Closing & P&L', short: 'Closing', icon: FileSpreadsheet },
  { id: 'rep', label: 'Reports', short: 'Reports', icon: BarChart3 },
  { id: 'set', label: 'Items & Backup', short: 'Settings', icon: Settings },
];

export default function App() {
  const today = getTodayISO();
  const [data, setData] = useState(() => loadData());
  const [unlocked, setUnlocked] = useState(false);
  const [tab, setTab] = useState('dash');
  const [date, setDate] = useState(today);
  const [branch, setBranch] = useState(() => getBranches(loadData())[0]);
  const [year, setYear] = useState(() => Number(today.slice(0, 4)));
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || 'system');
  const [toastMsg, setToastMsg] = useState('');
  const [csvModal, setCsvModal] = useState(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', theme);
    }
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const showToast = (msg) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(''), 2600);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const commitData = (updater) => {
    setData((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveData(next);
      return next;
    });
  };

  const handleSaveRegister = (d, b, entry, pay) => {
    const key = `${d}|${b}`;
    commitData((prev) => ({
      ...prev,
      sales: { ...prev.sales, [key]: entry },
      pay: { ...prev.pay, [key]: pay },
    }));
    showToast(`Saved for ${b} – ${formatDateDisplay(d)}`);
  };

  const handleAddExpense = (payload) => {
    commitData((prev) => ({
      ...prev,
      nid: (prev.nid || 1) + 1,
      exp: [...prev.exp, { id: prev.nid || 1, ...payload }],
    }));
    showToast('Expense saved');
  };

  const handleUpdateExpense = (id, payload) => {
    commitData((prev) => ({
      ...prev,
      exp: prev.exp.map((e) => (e.id === id ? { ...e, ...payload } : e)),
    }));
    showToast('Expense updated');
  };

  const handleDeleteExpense = (id) => {
    commitData((prev) => ({
      ...prev,
      exp: prev.exp.filter((e) => e.id !== id),
    }));
    showToast('Expense deleted');
  };

  const handleUpdateItem = (id, field, value) => {
    commitData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));
    showToast('Item updated');
  };

  const handleAddItem = () => {
    commitData((prev) => {
      const nextIid = (prev.iid || 20) + 1;
      return {
        ...prev,
        iid: nextIid,
        items: [
          ...prev.items,
          { id: `i${prev.iid || 20}`, name: 'New item', rate: 10, cost: 5 },
        ],
      };
    });
    showToast('New item added');
  };

  const handleDeleteItem = (id) => {
    commitData((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== id),
    }));
    showToast('Item removed');
  };

  const handleRenameBranch = (oldName, newName) => {
    if (!newName || oldName === newName) return;
    const branches = getBranches(data);
    if (branches.includes(newName)) {
      showToast('A branch with that name already exists');
      return;
    }

    commitData((prev) => {
      const nextBranches = getBranches(prev).map((b) => (b === oldName ? newName : b));
      const nextSales = {};
      for (const k in prev.sales) {
        const [d, b] = k.split('|');
        nextSales[`${d}|${b === oldName ? newName : b}`] = prev.sales[k];
      }
      const nextPay = {};
      for (const k in prev.pay) {
        const [d, b] = k.split('|');
        nextPay[`${d}|${b === oldName ? newName : b}`] = prev.pay[k];
      }
      const nextExp = prev.exp.map((e) =>
        e.b === oldName ? { ...e, b: newName } : e
      );
      return {
        ...prev,
        branches: nextBranches,
        sales: nextSales,
        pay: nextPay,
        exp: nextExp,
      };
    });

    if (branch === oldName) setBranch(newName);
    showToast(`Renamed ${oldName} to ${newName}`);
  };

  const handleChangePin = (pin) => {
    commitData((prev) => ({ ...prev, pin }));
    showToast('Owner PIN updated');
  };

  const handleRestoreData = (restored) => {
    if (!Array.isArray(restored.branches) || restored.branches.length === 0) {
      restored.branches = getBranches(data);
    }
    commitData(restored);
    setBranch(restored.branches[0]);
    showToast('Backup restored successfully');
  };

  const handleClearAllData = () => {
    commitData((prev) => ({
      pin: prev.pin,
      branches: getBranches(prev),
      items: prev.items,
      sales: {},
      pay: {},
      exp: [],
      nid: 1,
      iid: prev.iid || 20,
    }));
    showToast('All register data cleared');
  };

  const handleReseedDemo = () => {
    const seeded = createSeedData();
    seeded.pin = data.pin;
    commitData(seeded);
    setBranch(seeded.branches[0]);
    showToast('90-day sample dataset loaded');
  };

  const cycleTheme = () => {
    const next = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';
    setTheme(next);
    showToast(`Theme: ${next}`);
  };

  const handleNavigate = (targetTab, targetBranch) => {
    if (targetBranch) setBranch(targetBranch);
    setTab(targetTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!unlocked) {
    return (
      <PinLock
        expectedPin={data.pin || '1234'}
        onUnlock={() => setUnlocked(true)}
      />
    );
  }

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-title">
            <Leaf size={20} style={{ color: '#96e6b3', flexShrink: 0 }} />
            <span>Idiyappam Parambariya Unavagam</span>
          </div>
          <div className="brand-sub">Business Register</div>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                className={`nav-item ${tab === t.id ? 'active' : ''}`}
                onClick={() => handleNavigate(t.id)}
              >
                <Icon size={18} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="icon-btn-dark"
            onClick={cycleTheme}
            title={`Theme: ${theme}`}
          >
            {theme === 'dark' ? <Moon size={15} /> : <Sun size={15} />}
            <span style={{ textTransform: 'capitalize' }}>{theme}</span>
          </button>
          <button
            type="button"
            className="icon-btn-dark"
            onClick={() => setUnlocked(false)}
            title="Lock register"
          >
            <Lock size={15} />
            <span>Lock</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-area">
        {/* Mobile Header */}
        <header className="mobile-header">
          <h1>
            <Leaf size={18} style={{ color: '#96e6b3' }} />
            <span>Idiyappam Unavagam</span>
          </h1>
          <div className="mobile-actions">
            <button
              type="button"
              className="icon-btn-dark"
              onClick={cycleTheme}
              aria-label="Toggle theme"
              style={{ padding: '6px 9px' }}
            >
              {theme === 'dark' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
            <button
              type="button"
              className="icon-btn-dark"
              onClick={() => setUnlocked(false)}
              aria-label="Lock app"
              style={{ padding: '6px 9px' }}
            >
              <Lock size={15} />
            </button>
          </div>
        </header>

        <main className="page-content" key={tab}>
          {tab === 'dash' && (
            <DashboardView
              data={data}
              date={date}
              onDateChange={setDate}
              onNavigate={handleNavigate}
            />
          )}

          {tab === 'reg' && (
            <SalesRegisterView
              data={data}
              date={date}
              branch={branch}
              onDateChange={setDate}
              onBranchChange={setBranch}
              onSaveRegister={handleSaveRegister}
              onToast={showToast}
            />
          )}

          {(tab === 'exp' || tab === 'com') && (
            <ExpensesView
              data={data}
              isCommon={tab === 'com'}
              date={date}
              branch={branch}
              onDateChange={setDate}
              onBranchChange={setBranch}
              onAddExpense={handleAddExpense}
              onUpdateExpense={handleUpdateExpense}
              onDeleteExpense={handleDeleteExpense}
              onToast={showToast}
            />
          )}

          {tab === 'cls' && (
            <ClosingReportView
              data={data}
              date={date}
              onDateChange={setDate}
              onShowCSV={(title, text) => setCsvModal({ title, text })}
            />
          )}

          {tab === 'rep' && (
            <ReportsView
              data={data}
              year={year}
              month={month}
              onYearChange={setYear}
              onMonthChange={setMonth}
            />
          )}

          {tab === 'set' && (
            <SettingsView
              data={data}
              theme={theme}
              onThemeChange={setTheme}
              onUpdateItem={handleUpdateItem}
              onAddItem={handleAddItem}
              onDeleteItem={handleDeleteItem}
              onRenameBranch={handleRenameBranch}
              onChangePin={handleChangePin}
              onRestoreData={handleRestoreData}
              onClearAllData={handleClearAllData}
              onReseedDemo={handleReseedDemo}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              className={`bottom-nav-btn ${tab === t.id ? 'active' : ''}`}
              onClick={() => handleNavigate(t.id)}
            >
              <Icon size={18} />
              <span>{t.short}</span>
            </button>
          );
        })}
      </nav>

      {/* CSV Modal */}
      {csvModal && (
        <div className="modal-backdrop" onClick={() => setCsvModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3 className="card-title">{csvModal.title}</h3>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => setCsvModal(null)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
            <textarea
              readOnly
              value={csvModal.text}
              style={{ width: '100%', height: 180, fontFamily: 'monospace', fontSize: '0.78rem', marginBottom: 10 }}
            />
            <div className="toolbar">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  navigator.clipboard?.writeText(csvModal.text);
                  showToast('CSV copied to clipboard');
                }}
              >
                <Copy size={15} /> Copy CSV
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => setCsvModal(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </div>
  );
}
