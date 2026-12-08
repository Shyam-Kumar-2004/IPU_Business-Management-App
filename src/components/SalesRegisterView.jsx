import React, { useEffect, useMemo, useState } from 'react';
import {
  Save,
  Search,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Minus,
  Sparkles,
} from 'lucide-react';
import { getBranches, getPreviousEntry } from '../utils/store';
import { formatDateDisplay, formatINR } from '../utils/format';

export default function SalesRegisterView({
  data,
  date,
  branch,
  onDateChange,
  onBranchChange,
  onSaveRegister,
  onToast,
}) {
  const branches = getBranches(data);
  const key = `${date}|${branch}`;
  const savedEntry = data.sales[key];
  const savedPay = data.pay[key];
  const prevInfo = useMemo(
    () => (savedEntry ? null : getPreviousEntry(data, date, branch)),
    [data, date, branch, savedEntry]
  );

  const [rows, setRows] = useState({});
  const [pay, setPay] = useState({ cash: 0, upi: 0, oth: 0 });
  const [search, setSearch] = useState('');

  useEffect(() => {
    const initialRows = {};
    data.items.forEach((item) => {
      const existing = savedEntry?.[item.id];
      const prev = prevInfo?.entry?.[item.id];
      const opening = existing
        ? Number(existing.o) || 0
        : prev
        ? Math.max(0, (Number(prev.o) || 0) + (Number(prev.a) || 0) - (Number(prev.s) || 0))
        : 0;

      initialRows[item.id] = {
        o: opening,
        a: existing ? Number(existing.a) || 0 : 0,
        s: existing ? Number(existing.s) || 0 : 0,
        r: existing ? Number(existing.r) : Number(item.rate),
        c: existing ? Number(existing.c) : Number(item.cost),
      };
    });
    setRows(initialRows);
    setPay({
      cash: Number(savedPay?.cash) || 0,
      upi: Number(savedPay?.upi) || 0,
      oth: Number(savedPay?.oth) || 0,
    });
  }, [key, data.items, savedEntry, savedPay, prevInfo]);

  const updateRow = (id, field, val) => {
    const num = Math.max(0, Number(val) || 0);
    setRows((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: num,
      },
    }));
  };

  const stepSold = (id, delta) => {
    setRows((prev) => {
      const cur = prev[id];
      if (!cur) return prev;
      const nextSold = Math.max(0, (cur.s || 0) + delta);
      return {
        ...prev,
        [id]: { ...cur, s: nextSold },
      };
    });
  };

  const totals = useMemo(() => {
    let av = 0;
    let sold = 0;
    let cl = 0;
    let amt = 0;
    let invalid = false;

    data.items.forEach((item) => {
      const r = rows[item.id];
      if (!r) return;
      const itemAv = r.o + r.a;
      const itemCl = itemAv - r.s;
      if (itemCl < 0) invalid = true;
      av += itemAv;
      sold += r.s;
      cl += itemCl;
      amt += r.s * r.r;
    });

    const collected = (Number(pay.cash) || 0) + (Number(pay.upi) || 0) + (Number(pay.oth) || 0);
    return { av, sold, cl, amt, collected, diff: collected - amt, invalid };
  }, [data.items, rows, pay]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.items;
    return data.items.filter((i) => i.name.toLowerCase().includes(q));
  }, [data.items, search]);

  const handleSave = () => {
    if (totals.invalid) {
      onToast('Sold quantity cannot exceed available stock!');
      return;
    }
    const entry = {};
    data.items.forEach((item) => {
      const r = rows[item.id] || { o: 0, a: 0, s: 0, r: item.rate, c: item.cost };
      entry[item.id] = {
        n: item.name,
        r: r.r,
        c: r.c,
        o: r.o,
        a: r.a,
        s: r.s,
      };
    });
    onSaveRegister(date, branch, entry, pay);
  };

  const matchExpectedCash = () => {
    const remainder = Math.max(0, totals.amt - (Number(pay.upi) || 0) - (Number(pay.oth) || 0));
    setPay((prev) => ({ ...prev, cash: Math.round(remainder) }));
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Daily Stock &amp; Sales Register</h2>
          <p className="page-subtitle">
            {branch} · {formatDateDisplay(date)}
            {savedEntry ? (
              <span className="badge ok" style={{ marginLeft: 8 }}>
                <CheckCircle2 size={12} /> Saved
              </span>
            ) : prevInfo ? (
              <span className="badge neutral" style={{ marginLeft: 8 }}>
                Opening carried from {formatDateDisplay(prevInfo.date)}
              </span>
            ) : null}
          </p>
        </div>

        <div className="toolbar">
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
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && onDateChange(e.target.value)}
            aria-label="Register date"
          />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320 }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: 11,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--muted)',
              }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter items..."
              style={{ width: '100%', paddingLeft: 34 }}
            />
          </div>
          <span className="muted">
            Add newly prepared stock in <b>Additional</b>. Closing auto-carries tomorrow.
          </span>
        </div>

        {/* Desktop Table */}
        <div className="table-wrap desktop-only">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Rate</th>
                <th>Opening</th>
                <th>Additional</th>
                <th>Available</th>
                <th>Sold</th>
                <th>Closing</th>
                <th>Sales</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => {
                const r = rows[item.id] || { o: 0, a: 0, s: 0, r: item.rate };
                const av = r.o + r.a;
                const cl = av - r.s;
                const isBad = cl < 0;
                return (
                  <tr key={item.id}>
                    <td>
                      <b>{item.name}</b>
                    </td>
                    <td>{formatINR(r.r)}</td>
                    <td>
                      <input
                        className="num-input"
                        type="number"
                        min="0"
                        inputMode="numeric"
                        value={r.o}
                        onChange={(e) => updateRow(item.id, 'o', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        className="num-input"
                        type="number"
                        min="0"
                        inputMode="numeric"
                        value={r.a}
                        onChange={(e) => updateRow(item.id, 'a', e.target.value)}
                      />
                    </td>
                    <td>
                      <b>{av}</b>
                    </td>
                    <td>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <button
                          type="button"
                          className="btn ghost sm"
                          onClick={() => stepSold(item.id, -1)}
                          aria-label={`Decrease sold ${item.name}`}
                        >
                          <Minus size={12} />
                        </button>
                        <input
                          className="num-input"
                          type="number"
                          min="0"
                          inputMode="numeric"
                          value={r.s}
                          onChange={(e) => updateRow(item.id, 's', e.target.value)}
                          style={isBad ? { borderColor: 'var(--bad)' } : undefined}
                        />
                        <button
                          type="button"
                          className="btn ghost sm"
                          onClick={() => stepSold(item.id, 1)}
                          aria-label={`Increase sold ${item.name}`}
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </td>
                    <td className={isBad ? 'bad' : ''}>
                      <b>{cl}</b>
                    </td>
                    <td>
                      <b>{formatINR(r.s * r.r)}</b>
                    </td>
                  </tr>
                );
              })}
              <tr className="total-row">
                <td>Total</td>
                <td />
                <td />
                <td />
                <td>{totals.av}</td>
                <td>{totals.sold}</td>
                <td className={totals.invalid ? 'bad' : ''}>{totals.cl}</td>
                <td>{formatINR(totals.amt)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="mobile-only">
          {filteredItems.map((item) => {
            const r = rows[item.id] || { o: 0, a: 0, s: 0, r: item.rate };
            const av = r.o + r.a;
            const cl = av - r.s;
            const isBad = cl < 0;
            return (
              <div
                key={item.id}
                style={{
                  border: `1px solid ${isBad ? 'var(--bad)' : 'var(--border)'}`,
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 10,
                  background: 'var(--bg)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <div>
                    <b>{item.name}</b>{' '}
                    <span className="muted">({formatINR(r.r)})</span>
                  </div>
                  <b className="ok">{formatINR(r.s * r.r)}</b>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  <label style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                    Opening
                    <input
                      type="number"
                      min="0"
                      inputMode="numeric"
                      value={r.o}
                      onChange={(e) => updateRow(item.id, 'o', e.target.value)}
                      style={{ width: '100%', marginTop: 3, textAlign: 'right' }}
                    />
                  </label>
                  <label style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                    Additional
                    <input
                      type="number"
                      min="0"
                      inputMode="numeric"
                      value={r.a}
                      onChange={(e) => updateRow(item.id, 'a', e.target.value)}
                      style={{ width: '100%', marginTop: 3, textAlign: 'right' }}
                    />
                  </label>
                  <label style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                    Sold
                    <input
                      type="number"
                      min="0"
                      inputMode="numeric"
                      value={r.s}
                      onChange={(e) => updateRow(item.id, 's', e.target.value)}
                      style={{ width: '100%', marginTop: 3, textAlign: 'right' }}
                    />
                  </label>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginTop: 8,
                    fontSize: '0.8rem',
                    color: 'var(--muted)',
                  }}
                >
                  <span>Available: <b>{av}</b></span>
                  <span className={isBad ? 'bad' : ''}>Closing: <b>{cl}</b></span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Collection Card */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Daily Collection</h3>
          <button type="button" className="btn ghost sm" onClick={matchExpectedCash}>
            <Sparkles size={14} /> Auto-fill Cash Balance
          </button>
        </div>

        <div className="grid-3">
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span className="muted" style={{ fontWeight: 600 }}>Cash (₹)</span>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={pay.cash}
              onChange={(e) => setPay((p) => ({ ...p, cash: Math.max(0, Number(e.target.value) || 0) }))}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span className="muted" style={{ fontWeight: 600 }}>UPI (₹)</span>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={pay.upi}
              onChange={(e) => setPay((p) => ({ ...p, upi: Math.max(0, Number(e.target.value) || 0) }))}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span className="muted" style={{ fontWeight: 600 }}>Other (₹)</span>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={pay.oth}
              onChange={(e) => setPay((p) => ({ ...p, oth: Math.max(0, Number(e.target.value) || 0) }))}
            />
          </label>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '12px 14px',
            borderRadius: 10,
            background: 'var(--bg-subtle)',
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: '0.94rem' }}>
            <span>Expected: <b className="num">{formatINR(totals.amt)}</b></span>
            <span>Collected: <b className="num">{formatINR(totals.collected)}</b></span>
            <span>
              Difference:{' '}
              <b className={`num ${totals.diff < 0 ? 'bad' : 'ok'}`}>
                {formatINR(totals.diff)}
              </b>
            </span>
          </div>

          {totals.invalid && (
            <span className="badge bad">
              <AlertTriangle size={13} /> Sold exceeds available stock
            </span>
          )}
        </div>

        <button
          type="button"
          className="btn"
          onClick={handleSave}
          disabled={totals.invalid}
        >
          <Save size={17} /> Save Day&apos;s Register
        </button>
      </div>
    </div>
  );
}
