import React, { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Download,
  Upload,
  KeyRound,
  RotateCcw,
  Sun,
  Moon,
  Monitor,
  Store,
  Database,
} from 'lucide-react';
import { getBranches } from '../utils/store';
import { getStorageEstimate } from '../utils/db';
import { downloadJSON, formatINR, getTodayISO } from '../utils/format';

export default function SettingsView({
  data,
  theme,
  onThemeChange,
  onUpdateItem,
  onAddItem,
  onDeleteItem,
  onRenameBranch,
  onChangePin,
  onRestoreData,
  onClearAllData,
  onReseedDemo,
  onToast,
}) {
  const branches = getBranches(data);
  const [backupText, setBackupText] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [storageEst, setStorageEst] = useState(null);

  useEffect(() => {
    getStorageEstimate().then(setStorageEst);
  }, [data]);

  const handleRestoreText = () => {
    try {
      const parsed = JSON.parse(backupText);
      if (!parsed || !Array.isArray(parsed.items) || !parsed.sales) {
        throw new Error('Invalid backup');
      }
      onRestoreData(parsed);
      setBackupText('');
    } catch {
      onToast('That text is not a valid backup JSON');
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.items) || !parsed.sales) {
          throw new Error('Invalid backup');
        }
        onRestoreData(parsed);
      } catch {
        onToast('Selected file is not a valid backup JSON');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Items, Branches &amp; Backup</h2>
          <p className="page-subtitle">
            Manage menu rates, branch names, appearance, PIN security, and backups
          </p>
        </div>
      </div>

      {/* Food Items */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Food Items, Rates &amp; Cost</h3>
          <button type="button" className="btn sm" onClick={onAddItem}>
            <Plus size={15} /> Add Item
          </button>
        </div>
        <p className="muted" style={{ marginTop: 0 }}>
          Cost = purchase or production cost per piece. Changes apply to new entries; saved history keeps its original rates.
        </p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item Name</th>
                <th>Selling Rate (₹)</th>
                <th>Cost (₹)</th>
                <th>Margin</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => {
                const margin = (Number(item.rate) || 0) - (Number(item.cost) || 0);
                const pct = item.rate ? (margin / item.rate) * 100 : 0;
                return (
                  <tr key={item.id}>
                    <td>
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => onUpdateItem(item.id, 'name', e.target.value)}
                        style={{ minWidth: 150 }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        step="any"
                        className="num-input"
                        value={item.rate}
                        onChange={(e) =>
                          onUpdateItem(item.id, 'rate', Math.max(0, Number(e.target.value) || 0))
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        step="any"
                        className="num-input"
                        value={item.cost}
                        onChange={(e) =>
                          onUpdateItem(item.id, 'cost', Math.max(0, Number(e.target.value) || 0))
                        }
                      />
                    </td>
                    <td className={margin < 0 ? 'bad' : 'ok'}>
                      <b>{formatINR(margin)}</b>{' '}
                      <span className="muted">({pct.toFixed(0)}%)</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn secondary sm"
                        onClick={() => onDeleteItem(item.id)}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Branches & Appearance */}
      <div className="grid-2">
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">
              <Store size={17} /> Branch Names
            </h3>
          </div>
          <p className="muted" style={{ marginTop: 0 }}>
            Renaming a branch automatically updates all historical sales and expenses.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {branches.map((b, idx) => (
              <BranchRenameRow
                key={b}
                index={idx}
                currentName={b}
                onRename={(next) => onRenameBranch(b, next)}
              />
            ))}
          </div>
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">Appearance &amp; Owner PIN</h3>
          </div>

          <div style={{ marginBottom: 18 }}>
            <span className="muted" style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>
              Theme Preference
            </span>
            <div className="pill-group">
              <button
                type="button"
                className={`pill-btn ${theme === 'system' ? 'active' : ''}`}
                onClick={() => onThemeChange('system')}
              >
                <Monitor size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
                System
              </button>
              <button
                type="button"
                className={`pill-btn ${theme === 'light' ? 'active' : ''}`}
                onClick={() => onThemeChange('light')}
              >
                <Sun size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
                Light
              </button>
              <button
                type="button"
                className={`pill-btn ${theme === 'dark' ? 'active' : ''}`}
                onClick={() => onThemeChange('dark')}
              >
                <Moon size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
                Dark
              </button>
            </div>
          </div>

          <div>
            <span className="muted" style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>
              Change Owner PIN
            </span>
            <div className="toolbar">
              <input
                type="password"
                inputMode="numeric"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="New PIN"
              />
              <button
                type="button"
                className="btn"
                onClick={() => {
                  if (!newPin.trim()) return onToast('Enter a valid PIN');
                  onChangePin(newPin.trim());
                  setNewPin('');
                }}
              >
                <KeyRound size={15} /> Update PIN
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Backup & Restore */}
      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-header">
          <h3 className="card-title">Backup &amp; Restore</h3>
          <div className="toolbar">
            <button
              type="button"
              className="btn sm"
              onClick={() => downloadJSON(`ipu-backup-${getTodayISO()}.json`, data)}
            >
              <Download size={14} /> Download .json
            </button>
            <label className="btn ghost sm" style={{ cursor: 'pointer' }}>
              <Upload size={14} /> Upload .json
              <input
                type="file"
                accept="application/json,.json"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
            </label>
          </div>
        </div>

        <p className="muted" style={{ marginTop: 0 }}>
          Generate backup text to copy somewhere safe, or paste a saved backup below to restore.
        </p>

        <textarea
          value={backupText}
          onChange={(e) => setBackupText(e.target.value)}
          placeholder="Click 'Create backup text' or paste backup JSON here..."
          style={{ width: '100%', height: 120, fontFamily: 'monospace', fontSize: '0.8rem', marginBottom: 10 }}
        />

        <div className="toolbar">
          <button
            type="button"
            className="btn"
            onClick={() => {
              setBackupText(JSON.stringify(data));
              onToast('Backup text generated');
            }}
          >
            Create Backup Text
          </button>
          <button
            type="button"
            className="btn secondary"
            onClick={handleRestoreText}
            disabled={!backupText.trim()}
          >
            Restore from Text
          </button>
        </div>
      </div>

      {/* Database Status */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <Database size={17} style={{ color: 'var(--accent)' }} />
            Local Database (IndexedDB)
          </h3>
          <span className="badge ok">Active · ipu_business_db</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, fontSize: '0.9rem' }}>
          <span>Menu Items: <b>{data.items.length}</b></span>
          <span>Daily Registers: <b>{Object.keys(data.sales || {}).length}</b></span>
          <span>Expense Entries: <b>{(data.exp || []).length}</b></span>
          {storageEst && (
            <span>
              Storage Used:{' '}
              <b>{(storageEst.usageBytes / 1024).toFixed(1)} KB</b>
            </span>
          )}
        </div>
      </div>

      {/* Danger Zone */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Data Management</h3>
        </div>
        <p className="muted" style={{ marginTop: 0 }}>
          Clear all sales &amp; expenses for a fresh blank register, or reload the 90-day sample dataset.
        </p>
        <div className="toolbar">
          <button
            type="button"
            className={`btn ${confirmClear ? 'danger' : 'ghost'}`}
            onClick={() => {
              if (!confirmClear) {
                setConfirmClear(true);
                setTimeout(() => setConfirmClear(false), 4000);
                return;
              }
              onClearAllData();
              setConfirmClear(false);
            }}
          >
            <Trash2 size={15} />
            {confirmClear ? 'Tap again to confirm Clear All' : 'Clear All Register Data'}
          </button>

          <button type="button" className="btn ghost" onClick={onReseedDemo}>
            <RotateCcw size={15} /> Load 90-Day Sample Data
          </button>
        </div>
      </div>
    </div>
  );
}

function BranchRenameRow({ index, currentName, onRename }) {
  const [val, setVal] = useState(currentName);

  React.useEffect(() => {
    setVal(currentName);
  }, [currentName]);

  const changed = val.trim() && val.trim() !== currentName;

  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <span className="muted" style={{ width: 64 }}>Branch {index + 1}</span>
      <input
        type="text"
        value={val}
        onChange={(e) => setVal(e.target.value)}
        style={{ flex: 1 }}
      />
      <button
        type="button"
        className="btn sm"
        disabled={!changed}
        onClick={() => onRename(val.trim())}
      >
        Save
      </button>
    </div>
  );
}
