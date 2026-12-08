import React, { useMemo } from 'react';
import { Printer, Download, Award, TrendingUp } from 'lucide-react';
import { aggregateData, getBranches } from '../utils/store';
import {
  MONTHS,
  downloadCSV,
  formatINR,
  formatMonthDisplay,
  pad2,
} from '../utils/format';
import BarChart from './BarChart';

export default function ReportsView({
  data,
  year,
  month,
  onYearChange,
  onMonthChange,
}) {
  const branches = getBranches(data);

  const monthlyAggs = useMemo(
    () =>
      MONTHS.map((_, i) =>
        aggregateData(data, (d) => d.startsWith(`${year}-${pad2(i + 1)}`))
      ),
    [data, year]
  );

  const annualAgg = useMemo(
    () => aggregateData(data, (d) => d.startsWith(String(year))),
    [data, year]
  );

  const prevYearAgg = useMemo(
    () => aggregateData(data, (d) => d.startsWith(String(year - 1))),
    [data, year]
  );

  const monthDetailAgg = useMemo(
    () => aggregateData(data, (d) => d.startsWith(month)),
    [data, month]
  );

  const bestMonthIdx = useMemo(
    () =>
      monthlyAggs.reduce(
        (best, cur, i) => (cur.T.net > monthlyAggs[best].T.net ? i : best),
        0
      ),
    [monthlyAggs]
  );

  const bestBranch = useMemo(
    () =>
      branches.reduce(
        (best, b) => (annualAgg[b].net > annualAgg[best].net ? b : best),
        branches[0]
      ),
    [annualAgg, branches]
  );

  const itemRanking = useMemo(() => {
    const counts = {};
    for (const k in data.sales) {
      if (!k.startsWith(month)) continue;
      const e = data.sales[k];
      for (const id in e) {
        counts[e[id].n] = (counts[e[id].n] || 0) + (Number(e[id].s) || 0);
      }
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [data.sales, month]);

  const pctChange = (cur, prev) => {
    if (!prev) return '–';
    const diff = ((cur - prev) / Math.abs(prev)) * 100;
    return `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}%`;
  };

  const handleExportAnnualCSV = () => {
    const rows = [['Month', 'Sales', 'Expenses', 'Gross Profit', 'Net Profit']];
    MONTHS.forEach((m, i) => {
      const T = monthlyAggs[i].T;
      rows.push([
        `${m} ${year}`,
        Math.round(T.sales),
        Math.round(T.exp),
        Math.round(T.gross),
        Math.round(T.net),
      ]);
    });
    downloadCSV(`ipu-annual-report-${year}.csv`, rows);
  };

  const A = annualAgg.T;
  const P = prevYearAgg.T;
  const MM = monthDetailAgg.T;
  const tradingDays = MM.nd || 1;

  return (
    <div>
      <div className="page-header no-print">
        <div>
          <h2 className="page-title">Annual &amp; Monthly Reports</h2>
          <p className="page-subtitle">
            Performance analytics for {year} and {formatMonthDisplay(month)}
          </p>
        </div>

        <div className="toolbar">
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span className="muted">Year</span>
            <input
              type="number"
              className="num-input"
              value={year}
              onChange={(e) => onYearChange(Number(e.target.value) || year)}
            />
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span className="muted">Month</span>
            <input
              type="month"
              value={month}
              onChange={(e) => e.target.value && onMonthChange(e.target.value)}
            />
          </label>
          <button type="button" className="btn" onClick={() => window.print()}>
            <Printer size={16} /> Print / PDF
          </button>
          <button type="button" className="btn secondary" onClick={handleExportAnnualCSV}>
            <Download size={16} /> Export CSV
          </button>
        </div>
      </div>

      {/* Annual KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Annual Sales {year}</span>
            <TrendingUp size={15} className="ok" />
          </div>
          <div className="kpi-value">{formatINR(A.sales)}</div>
          <div className="kpi-sub">{A.nd} active days</div>
        </div>
        <div className="kpi-card accent2">
          <div className="kpi-label"><span>Annual Expenses</span></div>
          <div className="kpi-value">{formatINR(A.exp)}</div>
          <div className="kpi-sub">Common: {formatINR(A.common)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label"><span>Annual Gross Profit</span></div>
          <div className="kpi-value">{formatINR(A.gross)}</div>
        </div>
        <div className={`kpi-card ${A.net < 0 ? 'bad-border' : ''}`}>
          <div className="kpi-label"><span>Annual Net Profit</span></div>
          <div className={`kpi-value ${A.net < 0 ? 'bad' : 'ok'}`}>{formatINR(A.net)}</div>
          <div className="kpi-sub">Margin: {A.pct.toFixed(1)}%</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Best Month</span>
            <Award size={15} className="ok" />
          </div>
          <div className="kpi-value">{A.sales ? MONTHS[bestMonthIdx] : '–'}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Best Branch</span>
            <Award size={15} className="ok" />
          </div>
          <div className="kpi-value">{A.sales ? bestBranch : '–'}</div>
        </div>
      </div>

      {/* Monthly Chart & Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Monthly Performance · {year}</h3>
        </div>
        <div style={{ marginBottom: 14 }}>
          <BarChart
            labels={MONTHS}
            values={monthlyAggs.map((m) => m.T.sales)}
            secondaryValues={monthlyAggs.map((m) => m.T.exp)}
            primaryLabel="Sales"
            secondaryLabel="Expenses"
            height={210}
          />
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Month</th>
                <th>Sales</th>
                <th>Expenses</th>
                <th>Net Profit</th>
                {branches.map((b) => (
                  <th key={b}>{b}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {monthlyAggs.map((m, i) => (
                <tr key={MONTHS[i]}>
                  <td><b>{MONTHS[i]}</b></td>
                  <td>{formatINR(m.T.sales)}</td>
                  <td>{formatINR(m.T.exp)}</td>
                  <td className={m.T.net < 0 ? 'bad' : 'ok'}>{formatINR(m.T.net)}</td>
                  {branches.map((b) => (
                    <td key={b}>{formatINR(m[b].sales)}</td>
                  ))}
                </tr>
              ))}
              <tr className="total-row">
                <td>Total</td>
                <td>{formatINR(A.sales)}</td>
                <td>{formatINR(A.exp)}</td>
                <td className={A.net < 0 ? 'bad' : 'ok'}>{formatINR(A.net)}</td>
                {branches.map((b) => (
                  <td key={b}>{formatINR(annualAgg[b].sales)}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Branch Annual + YoY Comparison */}
      <div className="grid-2">
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">Branch-wise Annual Performance</h3>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Branch</th>
                  <th>Sales</th>
                  <th>Expenses</th>
                  <th>Gross</th>
                  <th>Net</th>
                  <th>Profit %</th>
                </tr>
              </thead>
              <tbody>
                {branches.map((b) => (
                  <tr key={b}>
                    <td><b>{b}</b></td>
                    <td>{formatINR(annualAgg[b].sales)}</td>
                    <td>{formatINR(annualAgg[b].exp)}</td>
                    <td>{formatINR(annualAgg[b].gross)}</td>
                    <td className={annualAgg[b].net < 0 ? 'bad' : 'ok'}>
                      {formatINR(annualAgg[b].net)}
                    </td>
                    <td>{annualAgg[b].pct.toFixed(1)}%</td>
                  </tr>
                ))}
                <tr>
                  <td className="muted">Common Expenses</td>
                  <td />
                  <td>{formatINR(A.common)}</td>
                  <td />
                  <td />
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">Year-over-Year ({year} vs {year - 1})</h3>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>{year}</th>
                  <th>{year - 1}</th>
                  <th>Change</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Sales', 'sales'],
                  ['Expenses', 'exp'],
                  ['Net Profit', 'net'],
                ].map(([label, key]) => (
                  <tr key={key}>
                    <td><b>{label}</b></td>
                    <td>{formatINR(A[key])}</td>
                    <td>{formatINR(P[key])}</td>
                    <td>{pctChange(A[key], P[key])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Monthly Detail */}
      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-header">
          <h3 className="card-title">Monthly Detail · {formatMonthDisplay(month)}</h3>
          <span className="badge neutral">{MM.nd} trading days</span>
        </div>

        <p style={{ marginTop: 0 }}>
          Avg Daily Sales: <b>{formatINR(MM.sales / tradingDays)}</b> · Avg Daily Expenses:{' '}
          <b>{formatINR(MM.exp / tradingDays)}</b> · Avg Daily Net Profit:{' '}
          <b className={MM.net < 0 ? 'bad' : 'ok'}>{formatINR(MM.net / tradingDays)}</b>
        </p>

        <div className="grid-2" style={{ marginBottom: 16 }}>
          <div>
            <h4 style={{ marginBottom: 8 }}>Top 5 Best-Selling Items</h4>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qty Sold</th>
                  </tr>
                </thead>
                <tbody>
                  {itemRanking.length === 0 ? (
                    <tr><td colSpan={2} className="muted">No sales recorded</td></tr>
                  ) : (
                    itemRanking.slice(0, 5).map(([name, qty]) => (
                      <tr key={name}>
                        <td>{name}</td>
                        <td><b>{qty}</b></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h4 style={{ marginBottom: 8 }}>Lowest 5 Selling Items</h4>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qty Sold</th>
                  </tr>
                </thead>
                <tbody>
                  {itemRanking.length === 0 ? (
                    <tr><td colSpan={2} className="muted">No sales recorded</td></tr>
                  ) : (
                    itemRanking.slice(-5).reverse().map(([name, qty]) => (
                      <tr key={name}>
                        <td>{name}</td>
                        <td><b>{qty}</b></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <h4 style={{ marginBottom: 8 }}>Branch-wise Breakdown · {formatMonthDisplay(month)}</h4>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Branch</th>
                <th>Sales</th>
                <th>Expenses</th>
                <th>Net Profit</th>
              </tr>
            </thead>
            <tbody>
              {branches.map((b) => (
                <tr key={b}>
                  <td><b>{b}</b></td>
                  <td>{formatINR(monthDetailAgg[b].sales)}</td>
                  <td>{formatINR(monthDetailAgg[b].exp)}</td>
                  <td className={monthDetailAgg[b].net < 0 ? 'bad' : 'ok'}>
                    {formatINR(monthDetailAgg[b].net)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
