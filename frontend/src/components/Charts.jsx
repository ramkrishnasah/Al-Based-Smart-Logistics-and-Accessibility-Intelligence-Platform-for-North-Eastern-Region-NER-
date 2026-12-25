import React from 'react';

export function BarChart({
  data = [],
  labelKey = 'label',
  valueKey = 'value',
  color = '#0f766e',
  maxVal = 100,
  height = 210,
  onBarClick = null,
  activeLabel = null,
}) {
  const padL = 32;
  const padB = 38;
  const padT = 16;
  const padR = 12;
  const width = 560;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const barW = data.length ? Math.min(38, (innerW / data.length) * 0.62) : 20;
  const step = data.length ? innerW / data.length : 1;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
        const y = padT + innerH * (1 - t);
        return (
          <g key={t}>
            <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#e2e8f0" strokeDasharray={t === 0 ? '' : '3 3'} />
            <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#64748b">
              {Math.round(maxVal * t)}
            </text>
          </g>
        );
      })}
      {data.map((d, i) => {
        const val = Number(d[valueKey]) || 0;
        const h = Math.max(2, (val / maxVal) * innerH);
        const x = padL + step * i + (step - barW) / 2;
        const y = padT + innerH - h;
        const fill = typeof color === 'function' ? color(d, i) : color;
        const isActive = activeLabel && activeLabel === d[labelKey];
        const isDimmed = activeLabel && activeLabel !== d[labelKey];
        return (
          <g
            key={d[labelKey] + i}
            onClick={onBarClick ? () => onBarClick(d) : undefined}
            style={{ cursor: onBarClick ? 'pointer' : 'default' }}
          >
            <rect
              x={x}
              y={y}
              width={barW}
              height={h}
              rx="5"
              fill={fill}
              opacity={isDimmed ? 0.35 : 0.94}
              stroke={isActive ? '#0f172a' : 'none'}
              strokeWidth={isActive ? 2 : 0}
            >
              <title>{`${d[labelKey]}: ${val}${onBarClick ? ' (Click to filter)' : ''}`}</title>
            </rect>
            <text x={x + barW / 2} y={y - 4} textAnchor="middle" fontSize="10" fontWeight="700" fill={isDimmed ? '#94a3b8' : '#334155'}>
              {val}
            </text>
            <text x={x + barW / 2} y={height - 18} textAnchor="middle" fontSize="10" fontWeight={isActive ? 800 : 500} fill={isActive ? '#0f172a' : '#475569'}>
              {String(d[labelKey]).slice(0, 9)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function MultiLineChart({ series = [], lines = [], height = 220 }) {
  const width = 620;
  const padL = 40;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const allVals = series.flatMap((d) => lines.map((l) => Number(d[l.key]) || 0));
  const maxVal = Math.max(50, Math.ceil((Math.max(...allVals, 10) * 1.15) / 10) * 10);

  const xPos = (idx) => (series.length <= 1 ? padL : padL + (idx / (series.length - 1)) * innerW);
  const yPos = (val) => padT + innerH - (val / maxVal) * innerH;

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + innerH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#e2e8f0" strokeDasharray={t === 0 ? '' : '3 3'} />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748b">
                {Math.round(maxVal * t)}
              </text>
            </g>
          );
        })}
        {series.map((d, i) => (
          <text key={i} x={xPos(i)} y={height - 12} textAnchor="middle" fontSize="10.5" fill="#475569">
            {d.day}
          </text>
        ))}
        {lines.map((l) => {
          const pts = series.map((d, i) => `${xPos(i)},${yPos(d[l.key] || 0)}`).join(' ');
          return (
            <g key={l.key}>
              <polyline fill="none" stroke={l.color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" points={pts} />
              {series.map((d, i) => (
                <circle key={i} cx={xPos(i)} cy={yPos(d[l.key] || 0)} r="3.6" fill="#fff" stroke={l.color} strokeWidth="2">
                  <title>{`${d.day} · ${l.label}: ${d[l.key]}`}</title>
                </circle>
              ))}
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap gap-4" style={{ justifyContent: 'center', marginTop: 6 }}>
        {lines.map((l) => (
          <span key={l.key} className="legend-item text-xs">
            <span className="legend-line" style={{ background: l.color }} />
            {l.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ScoreRing({ score = 0, size = 72, stroke = 8, label }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, score));
  const color = pct >= 75 ? '#16a34a' : pct >= 55 ? '#0284c7' : pct >= 40 ? '#d97706' : '#dc2626';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - pct / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <text x="50%" y="54%" textAnchor="middle" fontSize={size * 0.24} fontWeight="800" fill="#0f172a">
          {pct}
        </text>
      </svg>
      {label && <span className="text-xs muted">{label}</span>}
    </div>
  );
}
