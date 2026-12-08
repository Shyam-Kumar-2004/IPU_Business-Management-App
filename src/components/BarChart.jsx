import React, { useState } from 'react';
import { formatINR, formatINRCompact } from '../utils/format';

export default function BarChart({
  labels = [],
  values = [],
  secondaryValues = null,
  height = 190,
  primaryLabel = 'Sales',
  secondaryLabel = 'Expenses',
  primaryColor = 'var(--p8)',
  secondaryColor = 'var(--p2)',
}) {
  const [hoverIdx, setHoverIdx] = useState(null);

  const rawMax = Math.max(
    ...values,
    ...(secondaryValues || [0]),
    1
  );
  const maxVal = rawMax * 1.08;

  const svgWidth = 520;
  const padTop = 26;
  const padBottom = 28;
  const chartH = height - padTop - padBottom;
  const colW = svgWidth / Math.max(labels.length, 1);
  const hasSecondary = Array.isArray(secondaryValues) && secondaryValues.length === labels.length;

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      {hoverIdx !== null && (
        <div
          style={{
            position: 'absolute',
            top: 4,
            right: 8,
            background: 'var(--text)',
            color: 'var(--bg)',
            padding: '5px 10px',
            borderRadius: 8,
            fontSize: '0.78rem',
            fontWeight: 600,
            pointerEvents: 'none',
            zIndex: 5,
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <span>{labels[hoverIdx]}: </span>
          <span>{formatINR(values[hoverIdx])}</span>
          {hasSecondary && (
            <span style={{ opacity: 0.85 }}>
              {' '}
              · {secondaryLabel}: {formatINR(secondaryValues[hoverIdx])}
            </span>
          )}
        </div>
      )}

      <svg
        viewBox={`0 0 ${svgWidth} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
      >
        {[0.25, 0.5, 0.75, 1].map((tick) => {
          const y = padTop + chartH * (1 - tick);
          return (
            <line
              key={tick}
              x1={0}
              x2={svgWidth}
              y1={y}
              y2={y}
              stroke="var(--border)"
              strokeDasharray="3 3"
              strokeWidth="0.8"
            />
          );
        })}

        {labels.map((label, i) => {
          const val = Math.max(0, values[i] || 0);
          const barH = (val / maxVal) * chartH;
          const isHovered = hoverIdx === i;

          if (hasSecondary) {
            const val2 = Math.max(0, secondaryValues[i] || 0);
            const barH2 = (val2 / maxVal) * chartH;
            const groupW = Math.min(colW * 0.72, 36);
            const singleW = groupW / 2 - 1.5;
            const x1 = i * colW + (colW - groupW) / 2;
            const x2 = x1 + singleW + 3;

            return (
              <g
                key={label + i}
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={i * colW}
                  y={0}
                  width={colW}
                  height={height}
                  fill="transparent"
                />
                <rect
                  x={x1}
                  y={padTop + chartH - barH}
                  width={singleW}
                  height={Math.max(barH, 2)}
                  rx={3}
                  fill={primaryColor}
                  opacity={hoverIdx === null || isHovered ? 1 : 0.45}
                />
                <rect
                  x={x2}
                  y={padTop + chartH - barH2}
                  width={singleW}
                  height={Math.max(barH2, 2)}
                  rx={3}
                  fill={secondaryColor}
                  opacity={hoverIdx === null || isHovered ? 1 : 0.45}
                />
                <text
                  x={i * colW + colW / 2}
                  y={height - 8}
                  fontSize="10.5"
                  fontWeight={isHovered ? '700' : '500'}
                  textAnchor="middle"
                  fill={isHovered ? 'var(--text)' : 'var(--muted)'}
                >
                  {label}
                </text>
              </g>
            );
          }

          const bw = Math.min(colW * 0.62, 42);
          const x = i * colW + (colW - bw) / 2;
          const y = padTop + chartH - barH;

          return (
            <g
              key={label + i}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={i * colW}
                y={0}
                width={colW}
                height={height}
                fill="transparent"
              />
              <rect
                x={x}
                y={y}
                width={bw}
                height={Math.max(barH, 2)}
                rx={4}
                fill={primaryColor}
                opacity={hoverIdx === null || isHovered ? 1 : 0.45}
              />
              <text
                x={i * colW + colW / 2}
                y={Math.max(y - 5, 11)}
                fontSize="9.5"
                fontWeight="600"
                textAnchor="middle"
                fill="var(--text)"
                opacity={isHovered || labels.length <= 6 ? 1 : 0.78}
              >
                {val > 0 ? formatINRCompact(val).replace('₹', '') : '0'}
              </text>
              <text
                x={i * colW + colW / 2}
                y={height - 8}
                fontSize="10.5"
                fontWeight={isHovered ? '700' : '500'}
                textAnchor="middle"
                fill={isHovered ? 'var(--text)' : 'var(--muted)'}
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>

      {hasSecondary && (
        <div
          style={{
            display: 'flex',
            gap: 16,
            justifyContent: 'center',
            marginTop: 4,
            fontSize: '0.78rem',
            color: 'var(--muted)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: primaryColor }} />
            {primaryLabel}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: secondaryColor }} />
            {secondaryLabel}
          </span>
        </div>
      )}
    </div>
  );
}
