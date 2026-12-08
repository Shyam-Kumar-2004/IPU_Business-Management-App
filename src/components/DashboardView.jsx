import React, { useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Receipt,
  Calendar,
  Store,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { aggregateData, calcDayBranch, getBranches } from '../utils/store';
import {
  MONTHS,
  formatDateDisplay,
  formatINR,
  formatMonthDisplay,
  getTodayISO,
  getYesterdayISO,
  pad2,
} from '../utils/format';
import BarChart from './BarChart';

export default function DashboardView({ data, date, onDateChange, onNavigate }) {
  const branches = getBranches(data);
  const year = date.slice(0, 4);
  const month = date.slice(0, 7);
  const todayISO = getTodayISO();
  const yesterdayISO = getYesterdayISO();

  const dayAgg = useMemo(
    () => aggregateData(data, (d) => d === date),
    [data, date]
  );

  const monthAgg = useMemo(
    () => aggregateData(data, (d) => d.startsWith(month)),
    [data, month]
  );

  const yearlyMonths = useMemo(
    () =>
      MONTHS.map((_, i) => {
        const prefix = `${year}-${pad2(i + 1)}`;
        const agg = aggregateData(data, (d) => d.startsWith(prefix));
        return {
          sales: agg.T.sales,
          exp: agg.T.exp,
          net: agg.T.net,
        };
      }),
    [data, year]
  );

  const T = dayAgg.T;
  const M = monthAgg.T;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Business Dashboard</h2>
          <p className="page-subtitle">
            Daily overview for <b>{formatDateDisplay(date)}</b> &amp; {formatMonthDisplay(month)}
          </p>
        </div>

        <div className="toolbar">
          <div className="pill-group">
            <button
              type="button"
              className={`pill-btn ${date === todayISO ? 'active' : ''}`}
              onClick={() => onDateChange(todayISO)}
            >
              Today
            </button>
            <button
              type="button"
              className={`pill-btn ${date === yesterdayISO ? 'active' : ''}`}
              onClick={() => onDateChange(yesterdayISO)}
            >
              Yesterday
            </button>
          </div>
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && onDateChange(e.target.value)}
            aria-label="Select date"
          />
        </div>
      </div>

      {/* Today's KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Day&apos;s Total Sales</span>
            <TrendingUp size={16} className="ok" />
          </div>
          <div className="kpi-value">{formatINR(T.sales)}</div>
          <div className="kpi-sub">{T.qty} items sold across {branches.length} branches</div>
        </div>

        <div className="kpi-card accent2">
          <div className="kpi-label">
            <span>Day&apos;s Total Expenses</span>
            <Receipt size={16} style={{ color: 'var(--accent2)' }} />
          </div>
          <div className="kpi-value">{formatINR(T.exp)}</div>
          <div className="kpi-sub">
            Opex {formatINR(T.opex)} · Common {formatINR(T.common)}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Day&apos;s Gross Profit</span>
            <Wallet size={16} className="ok" />
          </div>
          <div className="kpi-value">{formatINR(T.gross)}</div>
          <div className="kpi-sub">COGS {formatINR(T.cogs)}</div>
        </div>

        <div className={`kpi-card ${T.net < 0 ? 'bad-border' : ''}`}>
          <div className="kpi-label">
            <span>Day&apos;s Net Profit</span>
            {T.net < 0 ? (
              <TrendingDown size={16} className="bad" />
            ) : (
              <TrendingUp size={16} className="ok" />
            )}
          </div>
          <div className={`kpi-value ${T.net < 0 ? 'bad' : 'ok'}`}>
            {formatINR(T.net)}
          </div>
          <div className="kpi-sub">Margin: {T.pct.toFixed(1)}%</div>
        </div>
      </div>

      {/* Branch Live Cards */}
      <div className="grid-3">
        {branches.map((b) => {
          const dayBranch = calcDayBranch(data, date, b);
          const bStats = dayAgg[b];
          const diff = bStats.col - bStats.sales;
          return (
            <div className="card" key={b} style={{ marginBottom: 0 }}>
              <div className="card-header" style={{ marginBottom: 8 }}>
                <span className="card-title" style={{ fontSize: '1rem' }}>
                  <Store size={17} style={{ color: 'var(--accent)' }} />
                  {b}
                </span>
                {dayBranch.has ? (
                  <span className="badge ok">
                    <CheckCircle2 size={12} /> Saved
                  </span>
                ) : (
                  <span className="badge warn">
                    <AlertCircle size={12} /> Pending
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                <span style={{ fontSize: '1.35rem', fontWeight: 700 }} className="num">
                  {formatINR(bStats.sales)}
                </span>
                <span className="muted">{bStats.qty} pcs</span>
              </div>

              <div className="muted" style={{ fontSize: '0.8rem', marginBottom: 10 }}>
                Cash {formatINR(bStats.cash)} · UPI {formatINR(bStats.upi)} · Other {formatINR(bStats.oth)}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: 8,
                  borderTop: '1px solid var(--border)',
                  fontSize: '0.82rem',
                }}
              >
                <span>
                  Diff:{' '}
                  <b className={diff < 0 ? 'bad' : 'ok'}>{formatINR(diff)}</b>
                </span>
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => onNavigate('reg', b)}
                >
                  Register <ArrowRight size={13} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Monthly KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Monthly Sales</span>
            <Calendar size={15} />
          </div>
          <div className="kpi-value">{formatINR(M.sales)}</div>
          <div className="kpi-sub">{M.nd} trading days recorded</div>
        </div>

        <div className="kpi-card accent2">
          <div className="kpi-label">
            <span>Monthly Expenses</span>
          </div>
          <div className="kpi-value">{formatINR(M.exp)}</div>
          <div className="kpi-sub">Purchases {formatINR(M.pur)}</div>
        </div>

        <div className={`kpi-card ${M.net < 0 ? 'bad-border' : ''}`}>
          <div className="kpi-label">
            <span>Monthly Net Profit</span>
          </div>
          <div className={`kpi-value ${M.net < 0 ? 'bad' : 'ok'}`}>
            {formatINR(M.net)}
          </div>
          <div className="kpi-sub">Margin: {M.pct.toFixed(1)}%</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Average Daily Sales</span>
          </div>
          <div className="kpi-value">
            {formatINR(M.nd ? M.sales / M.nd : 0)}
          </div>
          <div className="kpi-sub">For {formatMonthDisplay(month)}</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid-2">
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">Branch Sales · {formatMonthDisplay(month)}</h3>
          </div>
          <BarChart
            labels={branches}
            values={branches.map((b) => monthAgg[b].sales)}
            secondaryValues={branches.map((b) => monthAgg[b].net)}
            primaryLabel="Sales"
            secondaryLabel="Net Profit"
            height={200}
          />
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">Monthly Sales vs Expenses · {year}</h3>
          </div>
          <BarChart
            labels={MONTHS}
            values={yearlyMonths.map((m) => m.sales)}
            secondaryValues={yearlyMonths.map((m) => m.exp)}
            primaryLabel="Sales"
            secondaryLabel="Expenses"
            height={200}
          />
        </div>
      </div>
    </div>
  );
}
