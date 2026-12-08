import React, { useState } from 'react';
import { Delete, Lock, Unlock } from 'lucide-react';

export default function PinLock({ expectedPin, onUnlock }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const triggerError = () => {
    setError(true);
    setPin('');
    setTimeout(() => setError(false), 400);
  };

  const handleSubmit = (val = pin) => {
    if (val === expectedPin) {
      onUnlock();
    } else {
      triggerError();
    }
  };

  const handleDigit = (d) => {
    if (pin.length >= 8) return;
    const next = pin + d;
    setPin(next);
    if (next === expectedPin && next.length === expectedPin.length) {
      onUnlock();
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
  };

  return (
    <div className="pin-screen">
      <div className={`pin-card ${error ? 'shake' : ''}`}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            background: 'linear-gradient(135deg, var(--p2), var(--p9))',
            color: '#fff',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 14,
            boxShadow: '0 6px 16px rgba(10, 98, 84, 0.22)',
          }}
        >
          <Lock size={24} />
        </div>
        <h2 style={{ fontSize: '1.35rem', marginBottom: 4 }}>
          Idiyappam Parambariya Unavagam
        </h2>
        <p className="muted" style={{ margin: '0 0 18px' }}>
          Owner Business Register · Enter PIN to unlock
        </p>

        <input
          type="password"
          inputMode="numeric"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSubmit();
          }}
          placeholder="Enter PIN (default: 1234)"
          autoFocus
          style={{
            width: '100%',
            textAlign: 'center',
            fontSize: pin ? '1.25rem' : '0.95rem',
            letterSpacing: pin ? '0.28em' : 'normal',
            fontWeight: pin ? 700 : 500,
          }}
        />

        {error && (
          <p className="bad" style={{ fontSize: '0.84rem', fontWeight: 600, margin: '8px 0 0' }}>
            Incorrect PIN. Please try again.
          </p>
        )}

        <div className="pin-keypad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              className="pin-key"
              onClick={() => handleDigit(d)}
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            className="pin-key"
            onClick={handleBackspace}
            aria-label="Backspace"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <Delete size={19} />
          </button>
          <button
            type="button"
            className="pin-key"
            onClick={() => handleDigit('0')}
          >
            0
          </button>
          <button
            type="button"
            className="pin-key"
            onClick={() => handleSubmit()}
            aria-label="Unlock"
            style={{
              background: 'var(--accent)',
              color: '#fff',
              borderColor: 'var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Unlock size={19} />
          </button>
        </div>

        <p className="muted" style={{ marginTop: 16, fontSize: '0.78rem' }}>
          First-time PIN is <b>1234</b>. Change it anytime in Items &amp; Backup.
        </p>
      </div>
    </div>
  );
}
