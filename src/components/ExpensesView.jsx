import React, { useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  Search,
  Info,
} from 'lucide-react';
import {
  BRANCH_EXPENSE_CATS,
  COMMON_EXPENSE_CATS,
  PAYMENT_MODES,
  getBranches,
} from '../utils/store';
import { formatDateDisplay, formatINR } from '../utils/format';

export default function ExpensesView({
  data,
  isCommon,
  date,
  branch,
  onDateChange,
  onBranchChange,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
  onToast,
}) {
  const branches = getBranches(data);
  const categories = isCommon ? COMMON_EXPENSE_CATS : BRANCH_EXPENSE_CATS;

  const [editingId, setEditingId] = useState(null);
  const [cat, setCat] = useState(categories[0]);
  const [item, setItem] = useState('');
  const [qty, setQty] = useState('');
  const [rate, setRate] = useState('');
  const [payMode, setPayMode] = useState('Cash');
  const [remarks, setRemarks] = useState('');
  const [search, setSearch] = useState('');

  // Reset category when switching between branch and common expenses
  React.useEffect(() => {
    setCat(isCommon ? COMMON_EXPENSE_CATS[0] : BRANCH_EXPENSE_CATS[0]);
    setEditingId(null);
    setItem('');
    setQty('');
    setRate('');
    setRemarks('');
  }, [isCommon]);

  const entries = useMemo(() => {
    const targetBranch = isCommon ? 'ALL' : branch;
    const q = search.trim().toLowerCase();
    return data.exp
      .filter((e) => e.d === date && e.b === targetBranch)
      .filter((e) =>
        !q
          ? true
          : e.i.toLowerCase().includes(q) ||
            e.c.toLowerCase().includes(q) ||
            (e.m || '').toLowerCase().includes(q)
      );
  }, [data.exp, date, branch, isCommon, search]);

  const totalAmount = useMemo(
    () => entries.reduce((sum, e) => sum + (Number(e.q) || 0) * (Number(e.r) || 0), 0),
    [entries]
  );

  // Quick-pick suggestions from recent items
  const quickItems = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (let i = data.exp.length - 1; i >= 0 && list.length < 8; i--) {
      const e = data.exp[i];
      if ((isCommon ? e.b === 'ALL' : e.b !== 'ALL') && !seen.has(e.i)) {
        seen.add(e.i);
        list.push({ i: e.i, c: e.c, r: e.r });
      }
    }
    return list;
  }, [data.exp, isCommon]);

  const resetForm = () => {
    setEditingId(null);
    setItem('');
    setQty('');
    setRate('');
    setRemarks('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = item.trim();
    const qNum = Number(qty);
    const rNum = Number(rate);

    if (!trimmed || !(qNum > 0) || rate === '' || !(rNum >= 0)) {
      onToast('Please enter item name, positive quantity, and rate');
      return;
    }

    const targetBranch = isCommon ? 'ALL' : branch;
    const payload = {
      d: date,
      b: targetBranch,
      c: cat,
      i: trimmed,
      q: qNum,
      r: rNum,
      p: payMode,
      m: remarks.trim(),
    };

    if (editingId !== null) {
      onUpdateExpense(editingId, payload);
      resetForm();
      return;
    }

    const isDup = data.exp.some(
      (x) =>
        x.d === payload.d &&
        x.b === payload.b &&
        x.c === payload.c &&
        x.i.toLowerCase() === trimmed.toLowerCase() &&
        Number(x.q) === qNum &&
        Number(x.r) === rNum
    );
    if (isDup) {
      onToast('Duplicate blocked: same item, quantity and rate already entered');
      return;
    }

    onAddExpense(payload);
    resetForm();
  };

  const startEdit = (entry) => {
    setEditingId(entry.id);
    setCat(entry.c);
    setItem(entry.i);
    setQty(String(entry.q));
    setRate(String(entry.r));
    setPayMode(entry.p || 'Cash');
    setRemarks(entry.m || '');
  };

  const liveTotal = (Number(qty) || 0) * (Number(rate) || 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">
            {isCommon ? 'Common Expenses (All Branches)' : `Daily Expenses · ${branch}`}
          </h2>
          <p className="page-subtitle">
            {formatDateDisplay(date)} · Total: <b className="num">{formatINR(totalAmount)}</b>
          </p>
        </div>

        <div className="toolbar">
          {!isCommon && (
            <div className="pill-group">
              {branches.map((b) => (
                <button
                  key={b}
                  type="button"
                  className={`pill-btn ${b === branch ? 'active' : ''}`}
                  onClick={() => onBranchChange(b)}
                >
                  {b}
                </button>
              ))}
            </div>
          )}
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && onDateChange(e.target.value)}
            aria-label="Expense date"
          />
        </div>
      </div>

      {/* Add / Edit Form */}
      <form className="card" onSubmit={handleSubmit}>
        <div className="card-header">
          <h3 className="card-title">
            {editingId !== null ? 'Edit Expense Entry' : 'Add New Expense'}
          </h3>
          <span style={{ fontSize: '0.95rem' }}>
            Line Total: <b className="num ok">{formatINR(liveTotal)}</b>
          </span>
        </div>

        {quickItems.length > 0 && editingId === null && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            <span className="muted" style={{ alignSelf: 'center', marginRight: 4 }}>
              Quick fill:
            </span>
            {quickItems.map((q) => (
              <button
                key={q.i}
                type="button"
                className="pill-btn"
                style={{
                  border: '1px solid var(--border)',
                  background: 'var(--bg-subtle)',
                  fontSize: '0.78rem',
                  padding: '4px 9px',
                }}
                onClick={() => {
                  setItem(q.i);
                  if (categories.includes(q.c)) setCat(q.c);
                  setRate(String(q.r));
                  if (!qty) setQty('1');
                }}
              >
                {q.i} ({formatINR(q.r)})
              </button>
            ))}
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={item}
            onChange={(e) => setItem(e.target.value)}
            placeholder="Item name (e.g. Rice)"
          />

          <input
            type="number"
            min="0"
            step="any"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            placeholder="Qty"
          />

          <input
            type="number"
            min="0"
            step="any"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            placeholder="Rate (₹)"
          />

          <select value={payMode} onChange={(e) => setPayMode(e.target.value)} aria-label="Payment mode">
            {PAYMENT_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Remarks (optional)"
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <button type="submit" className="btn">
            {editingId !== null ? <Check size={16} /> : <Plus size={16} />}
            {editingId !== null ? 'Save Changes' : 'Add Expense'}
          </button>
          {editingId !== null && (
            <button type="button" className="btn ghost" onClick={resetForm}>
              <X size={16} /> Cancel
            </button>
          )}
        </div>

        <p
          className="muted"
          style={{
            marginTop: 12,
            marginBottom: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.82rem',
          }}
        >
          <Info size={14} style={{ flexShrink: 0 }} />
          {isCommon
            ? 'Common entries are counted once for the whole business and deducted in consolidated profit.'
            : 'Raw Materials, Vegetables, and Groceries are tracked as stock purchases; profit uses item COGS so unsold stock is not charged.'}
        </p>
      </form>

      {/* Entries Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Entries on {formatDateDisplay(date)}</h3>
          <div style={{ position: 'relative', width: 220 }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--muted)',
              }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search entries..."
              style={{ width: '100%', paddingLeft: 32, paddingTop: 6, paddingBottom: 6 }}
            />
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Category</th>
                <th>Qty</th>
                <th>Rate</th>
                <th>Total</th>
                <th>Pay</th>
                <th>Remarks</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 24 }} className="muted">
                    No expense entries for this date.
                  </td>
                </tr>
              ) : (
                entries.map((e) => (
                  <tr key={e.id}>
                    <td><b>{e.i}</b></td>
                    <td>
                      <span className="badge neutral">{e.c}</span>
                    </td>
                    <td>{e.q}</td>
                    <td>{formatINR(e.r)}</td>
                    <td><b>{formatINR(e.q * e.r)}</b></td>
                    <td>{e.p}</td>
                    <td className="muted">{e.m || '–'}</td>
                    <td>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn ghost sm"
                          onClick={() => startEdit(e)}
                          title="Edit"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn secondary sm"
                          onClick={() => onDeleteExpense(e.id)}
                          title="Delete"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
              {entries.length > 0 && (
                <tr className="total-row">
                  <td>Total ({entries.length})</td>
                  <td />
                  <td />
                  <td />
                  <td>{formatINR(totalAmount)}</td>
                  <td />
                  <td />
                  <td />
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
