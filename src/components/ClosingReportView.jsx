import React, { useMemo } from 'react';
import { Printer, Download, Copy, Store } from 'lucide-react';
import { aggregateData, calcDayBranch, getBranches } from '../utils/store';
import { downloadCSV, formatDateDisplay, formatINR } from '../utils/format';

export default function ClosingReportView({ data, date, onDateChange, onShowCSV }) {
  const branches = getBranches(data);

  const dayAgg = useMemo(
    () => aggregateData(data, (d) => d === date),
    [data, date]
  );

  const handleExportCSV = (copyOnly = false) => {
    const rows = [
      ['Branch', 'Item', 'Rate', 'Opening', 'Additional', 'Available', 'Sold', 'Closing', 'Amount'],
    ];
    branches.forEach((b) => {
      calcDayBranch(data, date, b).rows.forEach((x) => {
        rows.push([b, x.n, x.r, x.o, x.a, x.av, x.s, x.cl, x.amt]);
      });
    });
    if (copyOnly) {
      onShowCSV(`Closing ${formatDateDisplay(date)}`, rows.map((r) => r.join(',')).join('\n'));
    } else {
      downloadCSV(`ipu-closing-${date}.csv`, rows);
    }
  };

  const T = dayAgg.T;

  return (
    <div>
      <div className="page-header no-print">
        <div>
          <h2 className="page-title">Daily Closing &amp; P&amp;L</h2>
          <p className="page-subtitle">Consolidated report for {formatDateDisplay(date)}</p>
        </div>

        <div className="toolbar">
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && onDateChange(e.target.value)}
            aria-label="Closing report date"
          />
          <button type="button" className="btn" onClick={() => window.print()}>
            <Printer size={16} /> Print / PDF
          </button>
          <button type="button" className="btn secondary" onClick={() => handleExportCSV(false)}>
            <Download size={16} /> Download CSV
          </button>
          <button type="button" className="btn ghost" onClick={() => handleExportCSV(true)}>
            <Copy size={16} /> Copy CSV
          </button>
        </div>
      </div>

      {/* Print Header */}
      <div style={{ marginBottom: 14 }}>
        <h3 style={{ fontSize: '1.15rem' }}>
          Daily Closing Report · {formatDateDisplay(date)}
        </h3>
      </div>

      {/* Branch Cards */}
      {branches.map((b) => {
        const t = calcDayBranch(data, date, b);
        const p = data.pay[`${date}|${b}`] || {};
        const cash = Number(p.cash) || 0;
        const upi = Number(p.upi) || 0;
        const oth = Number(p.oth) || 0;
        const collected = cash + upi + oth;
        const diff = collected - t.amt;

        return (
          <section className="card" key={b}>
            <div className="card-header">
              <h3 className="card-title">
                <Store size={17} style={{ color: 'var(--accent)' }} />
                {b}
              </h3>
              {!t.has && <span className="badge neutral">No register saved</span>}
            </div>

            {!t.has ? (
              <p className="muted" style={{ margin: 0 }}>
                No sales register was saved for {b} on {formatDateDisplay(date)}.
              </p>
            ) : (
              <>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th>Sold</th>
                        <th>Amount</th>
                        <th>Closing Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {t.rows
                        .filter((x) => x.s || x.cl)
                        .map((x) => (
                          <tr key={x.id}>
                            <td>{x.n}</td>
                            <td>{x.s}</td>
                            <td>{formatINR(x.amt)}</td>
                            <td>{x.cl}</td>
                          </tr>
                        ))}
                      <tr className="total-row">
                        <td>Total</td>
                        <td>{t.qty}</td>
                        <td>{formatINR(t.amt)}</td>
                        <td>{t.cl}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 14,
                    marginTop: 12,
                    paddingTop: 10,
                    borderTop: '1px solid var(--border)',
                    fontSize: '0.9rem',
                  }}
                >
                  <span>Cash: <b>{formatINR(cash)}</b></span>
                  <span>UPI: <b>{formatINR(upi)}</b></span>
                  <span>Other: <b>{formatINR(oth)}</b></span>
                  <span>·</span>
                  <span>Total Collection: <b>{formatINR(collected)}</b></span>
                  <span>Expected: <b>{formatINR(t.amt)}</b></span>
                  <span>
                    Difference:{' '}
                    <b className={diff < 0 ? 'bad' : 'ok'}>{formatINR(diff)}</b>
                  </span>
                </div>
              </>
            )}
          </section>
        );
      })}

      {/* Consolidated P&L */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Consolidated Profit &amp; Loss · {formatDateDisplay(date)}</h3>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Particulars</th>
                {branches.map((b) => (
                  <th key={b}>{b}</th>
                ))}
                <th>Common</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Total Sales</td>
                {branches.map((b) => (
                  <td key={b}>{formatINR(dayAgg[b].sales)}</td>
                ))}
                <td>–</td>
                <td><b>{formatINR(T.sales)}</b></td>
              </tr>
              <tr>
                <td>Raw Material Cost (Items Sold)</td>
                {branches.map((b) => (
                  <td key={b}>{formatINR(dayAgg[b].cogs)}</td>
                ))}
                <td>–</td>
                <td>{formatINR(T.cogs)}</td>
              </tr>
              <tr className="total-row">
                <td>Gross Profit</td>
                {branches.map((b) => (
                  <td key={b}>{formatINR(dayAgg[b].gross)}</td>
                ))}
                <td>–</td>
                <td>{formatINR(T.gross)}</td>
              </tr>
              <tr>
                <td>Other Operating Expenses</td>
                {branches.map((b) => (
                  <td key={b}>{formatINR(dayAgg[b].opex)}</td>
                ))}
                <td>{formatINR(T.common)}</td>
                <td>{formatINR(T.opex + T.common)}</td>
              </tr>
              <tr className="total-row">
                <td>Net Profit</td>
                {branches.map((b) => (
                  <td key={b} className={dayAgg[b].net < 0 ? 'bad' : 'ok'}>
                    {formatINR(dayAgg[b].net)}
                  </td>
                ))}
                <td className={T.common > 0 ? 'bad' : ''}>{formatINR(-T.common)}</td>
                <td className={T.net < 0 ? 'bad' : 'ok'}>{formatINR(T.net)}</td>
              </tr>
              <tr>
                <td>Profit Margin %</td>
                {branches.map((b) => (
                  <td key={b}>{dayAgg[b].pct.toFixed(1)}%</td>
                ))}
                <td>–</td>
                <td><b>{T.pct.toFixed(1)}%</b></td>
              </tr>
              <tr>
                <td className="muted">Purchases Made (Stock Info)</td>
                {branches.map((b) => (
                  <td key={b} className="muted">{formatINR(dayAgg[b].pur)}</td>
                ))}
                <td className="muted">–</td>
                <td className="muted">{formatINR(T.pur)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
