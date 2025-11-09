"use client";

import { Marketplace } from '@/lib/types';
import { MARKETPLACE_SCHEMAS } from '@/lib/marketplaces';

export default function MappingEditor({
  marketplace,
  rawHeaders,
  mapping,
  onChange,
}: {
  marketplace: Marketplace;
  rawHeaders: string[];
  mapping: Record<string, string | null>;
  onChange: (next: Record<string, string | null>) => void;
}) {
  const schema = MARKETPLACE_SCHEMAS[marketplace];

  const setMap = (target: string, source: string | null) => {
    onChange({ ...mapping, [target]: source });
  };

  const autoMap = () => {
    const next: Record<string, string | null> = { ...mapping };
    for (const col of schema.columns) {
      const lower = col.toLowerCase();
      const found = rawHeaders.find(h => h.toLowerCase() === lower) || rawHeaders.find(h => lower.includes(h.toLowerCase()) || h.toLowerCase().includes(lower)) || null;
      next[col] = next[col] ?? found;
    }
    onChange(next);
  };

  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h3 className="section-title">Mapping for {schema.label}</h3>
        <button className="button secondary" onClick={autoMap}>Auto-map</button>
      </div>
      <div className="grid">
        {schema.columns.map(col => (
          <div key={col}>
            <div className="small">Target: {col}</div>
            <select className="input" value={mapping[col] ?? ''} onChange={e => setMap(col, e.target.value || null)}>
              <option value="">-- Not Mapped --</option>
              {rawHeaders.map(h => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}
