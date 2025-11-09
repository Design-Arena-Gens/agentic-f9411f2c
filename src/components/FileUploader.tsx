"use client";

import * as XLSX from 'xlsx';
import { useRef } from 'react';

export type ParsedSheet = {
  headers: string[];
  rows: Record<string, any>[];
};

export default function FileUploader({ label, onParsed }: { label: string; onParsed: (parsed: ParsedSheet) => void }) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = async (file: File) => {
    const data = await file.arrayBuffer();
    const wb = XLSX.read(data, { type: 'array' });
    const sheetName = wb.SheetNames[0];
    const ws = wb.Sheets[sheetName];
    const json = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: '' });
    const headers = Array.from(new Set(json.flatMap(Object.keys)));
    onParsed({ headers, rows: json });
  };

  return (
    <div className="row">
      <input ref={inputRef} className="input" type="file" accept=".xlsx,.xls,.csv" onChange={e => {
        const f = e.target.files?.[0];
        if (f) handleFile(f);
        if (inputRef.current) inputRef.current.value = '';
      }} />
      <span className="small">{label}</span>
    </div>
  );
}
