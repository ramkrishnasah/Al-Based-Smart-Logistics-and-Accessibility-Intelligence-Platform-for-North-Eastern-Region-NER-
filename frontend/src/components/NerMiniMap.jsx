import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

// Bounding box tightly framed around the 8 North Eastern states
const MIN_LAT = 21.85;
const MAX_LAT = 29.45;
const MIN_LNG = 87.90;
const MAX_LNG = 97.50;
const W = 520;
const H = 410;

function project(lat, lng) {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * W;
  const y = H - ((lat - MIN_LAT) / (MAX_LAT - MIN_LAT)) * H;
  return [x, y];
}

const COLOR_MAP = {
  Sikkim: { fill: '#7e22ce', labelX: 48, labelY: 118 },
  'Arunachal Pradesh': { fill: '#22a043', labelX: 356, labelY: 88 },
  Assam: { fill: '#f59e0b', labelX: 256, labelY: 185 },
  Meghalaya: { fill: '#65a30d', labelX: 168, labelY: 226 },
  Nagaland: { fill: '#2563eb', labelX: 378, labelY: 210 },
  Manipur: { fill: '#db2777', labelX: 344, labelY: 268 },
  Tripura: { fill: '#eab308', labelX: 192, labelY: 298 },
  Mizoram: { fill: '#7c3aed', labelX: 274, labelY: 332 },
};

// Detailed multi-point stylized shapes matching the real NER silhouette
const FALLBACK_SHAPES = [
  { name: 'Sikkim', coords: [[28.12,88.10],[28.08,88.85],[27.55,88.95],[27.10,88.82],[27.08,88.08],[27.55,88.00]] },
  { name: 'Arunachal Pradesh', coords: [[27.45,91.55],[27.95,92.15],[28.35,93.25],[29.15,94.60],[29.32,95.85],[28.85,96.75],[28.05,97.35],[27.18,96.88],[26.75,95.35],[27.15,94.65],[26.95,93.30],[26.86,92.05],[27.10,91.60]] },
  { name: 'Assam', coords: [[26.75,89.70],[26.86,92.05],[26.95,93.30],[27.15,94.65],[27.68,95.95],[27.25,96.15],[26.72,94.95],[26.15,93.92],[25.55,93.45],[25.00,93.32],[24.22,92.65],[24.55,92.18],[25.12,92.38],[25.88,92.55],[26.05,90.00],[26.25,89.72]] },
  { name: 'Meghalaya', coords: [[25.95,89.82],[26.06,91.70],[25.85,92.68],[25.12,92.48],[25.15,90.95],[25.35,89.85]] },
  { name: 'Nagaland', coords: [[26.70,94.90],[27.05,95.30],[26.40,95.18],[25.55,94.82],[25.22,93.82],[25.75,93.55],[26.15,93.90]] },
  { name: 'Manipur', coords: [[25.55,93.82],[25.52,94.76],[24.28,94.55],[23.82,93.75],[24.25,93.08],[25.02,93.32]] },
  { name: 'Mizoram', coords: [[24.25,92.42],[24.34,93.15],[23.58,93.42],[22.08,93.25],[21.96,92.75],[22.85,92.30],[23.85,92.22]] },
  { name: 'Tripura', coords: [[24.48,92.28],[24.08,92.25],[23.02,91.85],[22.95,91.22],[23.75,91.15],[24.18,91.42]] },
];

export default function NerMiniMap({ statePolygons, stateSummary = [], onSelectState }) {
  const [hovered, setHovered] = useState(null);

  const shapes = useMemo(() => {
    const src = statePolygons && statePolygons.length ? statePolygons : FALLBACK_SHAPES;
    return src.map((st) => {
      const pts = st.coords.map(([la, ln]) => project(la, ln));
      const d = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') + ' Z';
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
      const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      const cfg = COLOR_MAP[st.name] || { fill: '#0284c7', labelX: cx, labelY: cy };
      return { name: st.name, d, fill: cfg.fill, cx, cy, lx: cfg.labelX ?? cx, ly: cfg.labelY ?? cy };
    });
  }, [statePolygons]);

  const activeInfo = hovered ? stateSummary.find((s) => s.state === hovered) : null;

  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: 500, marginLeft: 'auto' }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: '100%', height: 'auto', display: 'block', filter: 'drop-shadow(0 16px 26px rgba(10, 26, 44, 0.34))' }}
        role="img"
        aria-label="Interactive 8-State Map of North Eastern Region"
      >
        {/* Soft white glow border around whole silhouette */}
        {shapes.map((s) => (
          <path
            key={`${s.name}-bg`}
            d={s.d}
            fill="#ffffff"
            stroke="#ffffff"
            strokeWidth="7"
            strokeLinejoin="round"
          />
        ))}
        {/* Colored interactive states */}
        {shapes.map((s) => {
          const isHov = hovered === s.name;
          return (
            <g
              key={s.name}
              style={{
                cursor: 'pointer',
                transform: isHov ? 'translateY(-3px)' : 'none',
                transition: 'transform 0.16s ease, opacity 0.16s ease',
                transformOrigin: `${s.cx}px ${s.cy}px`,
              }}
              onMouseEnter={() => setHovered(s.name)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onSelectState && onSelectState(s.name)}
            >
              <path
                d={s.d}
                fill={s.fill}
                stroke="#ffffff"
                strokeWidth={isHov ? 3.5 : 2.6}
                strokeLinejoin="round"
                opacity={hovered && !isHov ? 0.85 : 1}
              />
              {s.name === 'Arunachal Pradesh' ? (
                <text x={s.cx} y={s.cy - 4} textAnchor="middle" fill="#ffffff" fontSize="14.5" fontWeight="800" style={{ paintOrder: 'stroke', stroke: 'rgba(0,0,0,0.28)', strokeWidth: 3, pointerEvents: 'none' }}>
                  <tspan x={s.cx} dy="0">Arunachal</tspan>
                  <tspan x={s.cx} dy="15">Pradesh</tspan>
                </text>
              ) : (
                <text x={s.cx} y={s.cy + 4} textAnchor="middle" fill="#ffffff" fontSize={s.name === 'Sikkim' || s.name === 'Tripura' ? 12.5 : 14.5} fontWeight="800" style={{ paintOrder: 'stroke', stroke: 'rgba(0,0,0,0.28)', strokeWidth: 3, pointerEvents: 'none' }}>
                  {s.name}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {hovered && activeInfo && (
        <div
          style={{
            position: 'absolute',
            left: 12,
            bottom: 12,
            background: 'rgba(255,255,255,0.97)',
            border: '1px solid #cbd5e1',
            borderRadius: 12,
            padding: '10px 13px',
            boxShadow: '0 14px 30px rgba(15,23,42,0.18)',
            fontSize: 12,
            minWidth: 190,
            pointerEvents: 'none',
          }}
        >
          <div style={{ fontWeight: 800, color: '#0f172a', marginBottom: 3 }}>{hovered}</div>
          <div style={{ color: '#475569' }}>
            Access: <strong style={{ color: '#0f766e' }}>{activeInfo.avgAccessibility}/100</strong> · Risk: <strong style={{ color: activeInfo.avgRisk >= 60 ? '#dc2626' : '#d97706' }}>{activeInfo.avgRisk}</strong>
          </div>
          <div style={{ color: '#64748b', fontSize: 11, marginTop: 2 }}>
            {activeInfo.shipments} shipments · {activeInfo.blockedRoads > 0 ? `${activeInfo.blockedRoads} blocked road` : 'Corridors clear'}
          </div>
        </div>
      )}

      {!hovered && (
        <Link
          to="/map"
          style={{
            position: 'absolute',
            right: 12,
            bottom: 12,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            background: 'rgba(15, 23, 42, 0.72)',
            backdropFilter: 'blur(8px)',
            color: '#fff',
            padding: '5px 11px',
            borderRadius: 999,
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          Hover or click a state <ArrowRight size={12} />
        </Link>
      )}
    </div>
  );
}
