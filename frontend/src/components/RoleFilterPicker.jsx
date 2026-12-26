import React, { useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';

export const REGISTER_ROLE_OPTIONS = [
  {
    value: 'citizen',
    label: 'Citizen / Customer',
    cat: 'public',
    catLabel: 'Public',
    access: 'instant',
    color: '#2563eb',
    desc: 'Track parcels, check road status & alerts',
  },
  {
    value: 'driver',
    label: 'Transporter / Driver',
    cat: 'ops',
    catLabel: 'Field & Ops',
    access: 'instant',
    color: '#d97706',
    desc: 'Assigned trips, GPS sharing & blockage reports',
  },
  {
    value: 'logistics_manager',
    label: 'Logistics Manager',
    cat: 'ops',
    catLabel: 'Field & Ops',
    access: 'approval',
    color: '#0f766e',
    desc: 'Shipments, fleet dispatch & route planning',
  },
  {
    value: 'warehouse_manager',
    label: 'Warehouse Manager',
    cat: 'ops',
    catLabel: 'Field & Ops',
    access: 'approval',
    color: '#7c3aed',
    desc: 'Depot inventory, inward & outward stock',
  },
  {
    value: 'emergency_team',
    label: 'Emergency Response',
    cat: 'gov',
    catLabel: 'Gov & Planning',
    access: 'approval',
    color: '#dc2626',
    desc: 'Disaster alerts, safe routes & relief convoys',
  },
  {
    value: 'accessibility_officer',
    label: 'Accessibility Officer',
    cat: 'gov',
    catLabel: 'Gov & Planning',
    access: 'approval',
    color: '#059669',
    desc: 'Connectivity scores & underserved hubs',
  },
  {
    value: 'gov_authority',
    label: 'Government Authority',
    cat: 'gov',
    catLabel: 'Gov & Planning',
    access: 'approval',
    color: '#0284c7',
    desc: 'State/district monitoring & infra review',
  },
  {
    value: 'other',
    label: 'Other',
    cat: 'other',
    catLabel: 'Other',
    access: 'instant',
    color: '#475569',
    desc: 'NGO, researcher, vendor, or custom role',
  },
];

const ROLE_FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'public', label: 'Public' },
  { key: 'ops', label: 'Field & Ops' },
  { key: 'gov', label: 'Gov & Planning' },
  { key: 'other', label: 'Other' },
];

export default function RoleFilterPicker({
  value,
  onChange,
  customRole,
  onCustomRoleChange,
  compact = false,
}) {
  const [catFilter, setCatFilter] = useState('all');
  const [query, setQuery] = useState('');

  const selectedMeta = REGISTER_ROLE_OPTIONS.find((r) => r.value === value) || REGISTER_ROLE_OPTIONS[0];

  const filteredRoles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return REGISTER_ROLE_OPTIONS.filter((r) => {
      const catOk = catFilter === 'all' || r.cat === catFilter;
      const qOk =
        !q ||
        r.label.toLowerCase().includes(q) ||
        r.desc.toLowerCase().includes(q) ||
        r.catLabel.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [catFilter, query]);

  return (
    <div className={`rf-wrap ${compact ? 'rf-compact' : ''}`}>
      <div className="rf-top-row">
        <span className="rf-label">Role</span>
        <span className="rf-selected-chip" style={{ '--rf-col': selectedMeta.color }}>
          <span className="rf-dot" />
          {selectedMeta.label}
        </span>
      </div>

      {/* Category Filter Pills */}
      <div className="rf-filter-row" role="tablist" aria-label="Filter account roles">
        {ROLE_FILTER_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={catFilter === t.key}
            className={`rf-pill ${catFilter === t.key ? 'is-active' : ''}`}
            onClick={() => setCatFilter(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Search Box */}
      <label className="rf-search">
        <Search size={13} />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter roles (e.g. driver, warehouse, gov)…"
          aria-label="Filter roles"
        />
        {query && (
          <button type="button" className="rf-clear" onClick={() => setQuery('')} aria-label="Clear role search">
            <X size={13} />
          </button>
        )}
      </label>

      {/* Filtered Role Options */}
      <div className="rf-list" role="radiogroup" aria-label="Select account role">
        {filteredRoles.length === 0 ? (
          <div className="rf-empty">
            No roles match &ldquo;{query}&rdquo;.{' '}
            <button
              type="button"
              className="rf-reset-link"
              onClick={() => {
                setQuery('');
                setCatFilter('all');
              }}
            >
              Reset filter
            </button>
          </div>
        ) : (
          filteredRoles.map((r) => {
            const isSelected = value === r.value;
            return (
              <button
                key={r.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                className={`rf-option ${isSelected ? 'is-selected' : ''}`}
                style={{ '--rf-col': r.color }}
                onClick={() => onChange(r.value)}
              >
                <span className="rf-dot" />
                <span className="rf-option-body">
                  <span className="rf-option-head">
                    <strong>{r.label}</strong>
                    <span className={`rf-badge ${r.access === 'approval' ? 'is-approval' : ''}`}>
                      {r.access === 'approval' ? 'Approval' : r.catLabel}
                    </span>
                  </span>
                  {!compact && <span className="rf-option-desc">{r.desc}</span>}
                </span>
                {isSelected && <Check size={14} className="rf-check" />}
              </button>
            );
          })
        )}
      </div>

      {selectedMeta.access === 'approval' && (
        <div className="rf-note">
          Starts with standard Citizen access. <strong>{selectedMeta.label}</strong> permissions activate after admin approval.
        </div>
      )}

      {value === 'other' && (
        <div className="field" style={{ marginTop: 4 }}>
          <label>Specify Role / Occupation</label>
          <input
            className="input"
            required
            maxLength={60}
            value={customRole}
            onChange={(e) => onCustomRoleChange(e.target.value)}
            placeholder="e.g. Researcher, NGO Coordinator, Business Owner"
          />
        </div>
      )}
    </div>
  );
}
