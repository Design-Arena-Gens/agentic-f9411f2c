"use client";

import { useEffect, useMemo, useState } from 'react';
import VoiceConsole from '@/components/VoiceConsole';
import TaskList from '@/components/TaskList';
import FileUploader, { ParsedSheet } from '@/components/FileUploader';
import MappingEditor from '@/components/MappingEditor';
import { MARKETPLACE_SCHEMAS } from '@/lib/marketplaces';
import { AgentAction, AgentContext, AgentResponse, Marketplace, MappingConfig, TaskItem } from '@/lib/types';
import { v4 as uuidv4 } from 'uuid';
import * as XLSX from 'xlsx';

export default function Page() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [selectedMarketplace, setSelectedMarketplace] = useState<Marketplace>('amazon');
  const [raw, setRaw] = useState<ParsedSheet | null>(null);
  const [mappings, setMappings] = useState<Partial<Record<Marketplace, MappingConfig>>>({});

  // Load/save local storage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('jarvis_state');
      if (saved) {
        const parsed = JSON.parse(saved);
        setTasks(parsed.tasks ?? []);
        setSelectedMarketplace(parsed.selectedMarketplace ?? 'amazon');
        setMappings(parsed.mappings ?? {});
      }
    } catch {}
  }, []);

  useEffect(() => {
    const state = { tasks, selectedMarketplace, mappings };
    localStorage.setItem('jarvis_state', JSON.stringify(state));
  }, [tasks, selectedMarketplace, mappings]);

  const context: AgentContext = useMemo(
    () => ({ tasks, selectedMarketplace, rawHeaders: raw?.headers ?? [], mappings }),
    [tasks, selectedMarketplace, raw?.headers, mappings]
  );

  const applyActions = (resp: AgentResponse) => {
    for (const a of resp.actions) {
      handleAction(a);
    }
  };

  const handleAction = (action: AgentAction) => {
    switch (action.type) {
      case 'add_task': {
        const item: TaskItem = { id: uuidv4(), title: action.title, done: false, createdAt: Date.now() };
        setTasks(prev => [item, ...prev]);
        break;
      }
      case 'complete_task': {
        setTasks(prev => {
          if (action.titleOrIndex === 'last') {
            const idx = prev.findIndex(p => !p.done);
            if (idx >= 0) {
              const copy = [...prev];
              copy[idx] = { ...copy[idx], done: true };
              return copy;
            }
            return prev;
          }
          const titleLower = action.titleOrIndex.toLowerCase();
          return prev.map(p => (p.title.toLowerCase().includes(titleLower) ? { ...p, done: true } : p));
        });
        break;
      }
      case 'set_marketplace': {
        setSelectedMarketplace(action.marketplace);
        break;
      }
      case 'suggest_mapping': {
        const schema = MARKETPLACE_SCHEMAS[action.marketplace];
        const rawHeaders = raw?.headers ?? [];
        const next: MappingConfig = { ...(mappings[action.marketplace] ?? {}) };
        for (const col of schema.columns) {
          const lower = col.toLowerCase();
          const found = rawHeaders.find(h => h.toLowerCase() === lower) || rawHeaders.find(h => lower.includes(h.toLowerCase()) || h.toLowerCase().includes(lower)) || null;
          if (!next[col]) next[col] = found;
        }
        setMappings(prev => ({ ...prev, [action.marketplace]: next }));
        setSelectedMarketplace(action.marketplace);
        break;
      }
      case 'generate_catalog': {
        exportCatalog(action.marketplace);
        break;
      }
      case 'help': {
        break;
      }
    }
  };

  const exportCatalog = (marketplace: Marketplace) => {
    if (!raw) return alert('Upload your raw catalog sheet first.');
    const schema = MARKETPLACE_SCHEMAS[marketplace];
    const mapping = mappings[marketplace] ?? {};

    const outputRows = raw.rows.map(src => {
      const out: Record<string, any> = {};
      for (const target of schema.columns) {
        const source = mapping[target];
        out[target] = source ? src[source] ?? '' : '';
      }
      return out;
    });

    const ws = XLSX.utils.json_to_sheet(outputRows, { header: schema.columns });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, schema.label);
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${schema.label}-catalog.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const mappingForSelected: MappingConfig = useMemo(() => ({ ...(mappings[selectedMarketplace] ?? {}) }), [mappings, selectedMarketplace]);

  return (
    <div className="container">
      <h1 style={{ marginTop: 0 }}>Jarvis ? Voice Agent for Catalogs & Tasks</h1>

      <VoiceConsole context={context} onAgent={applyActions} />

      <div className="grid">
        <div>
          <div className="card">
            <h3 className="section-title">Marketplace</h3>
            <select className="input" value={selectedMarketplace} onChange={e => setSelectedMarketplace(e.target.value as Marketplace)}>
              <option value="amazon">Amazon</option>
              <option value="flipkart">Flipkart</option>
              <option value="meesho">Meesho</option>
              <option value="myntra">Myntra</option>
            </select>
          </div>

          <div className="card">
            <h3 className="section-title">Upload Raw Catalog Sheet</h3>
            <FileUploader label="Upload .xlsx/.csv of your product data" onParsed={setRaw} />
            {raw && (
              <div className="small" style={{ marginTop: 8 }}>
                Parsed {raw.rows.length} rows. Headers: {raw.headers.join(', ')}
              </div>
            )}
          </div>

          {raw && (
            <MappingEditor
              marketplace={selectedMarketplace}
              rawHeaders={raw.headers}
              mapping={mappingForSelected}
              onChange={next => setMappings(prev => ({ ...prev, [selectedMarketplace]: next }))}
            />
          )}

          {raw && (
            <div className="card">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h3 className="section-title">Export</h3>
                <button className="button" onClick={() => exportCatalog(selectedMarketplace)}>Export {MARKETPLACE_SCHEMAS[selectedMarketplace].label} XLSX</button>
              </div>
              <div className="small">Ensure required fields are mapped before export.</div>
            </div>
          )}
        </div>

        <div>
          <TaskList tasks={tasks} onChange={setTasks} />
          <div className="card">
            <h3 className="section-title">Preview (first 5 rows)</h3>
            {!raw && <div className="small">Upload raw data to see a preview.</div>}
            {raw && (
              <table className="table">
                <thead>
                  <tr>
                    {MARKETPLACE_SCHEMAS[selectedMarketplace].columns.map(h => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {raw.rows.slice(0, 5).map((src, idx) => (
                    <tr key={idx}>
                      {MARKETPLACE_SCHEMAS[selectedMarketplace].columns.map(h => {
                        const source = mappingForSelected[h];
                        const val = source ? src[source] ?? '' : '';
                        return <td key={h}>{String(val)}</td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      <div className="small">Tip: Use voice commands like "add task prepare product images", "set marketplace amazon", "suggest mapping for flipkart", or "generate catalog for meesho".</div>
    </div>
  );
}
