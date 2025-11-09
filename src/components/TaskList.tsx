"use client";

import { TaskItem } from '@/lib/types';
import { useMemo, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';

export default function TaskList({ tasks, onChange }: { tasks: TaskItem[]; onChange: (next: TaskItem[]) => void }) {
  const [title, setTitle] = useState('');
  const sorted = useMemo(() => [...tasks].sort((a, b) => b.createdAt - a.createdAt), [tasks]);

  const add = () => {
    if (!title.trim()) return;
    const item: TaskItem = { id: uuidv4(), title: title.trim(), done: false, createdAt: Date.now() };
    onChange([item, ...tasks]);
    setTitle('');
  };

  const toggle = (id: string) => {
    onChange(tasks.map(t => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const remove = (id: string) => onChange(tasks.filter(t => t.id !== id));

  return (
    <div className="card">
      <h3 className="section-title">Daily Tasks</h3>
      <div className="row" style={{ marginBottom: 8 }}>
        <input className="input" style={{ flex: 1 }} placeholder="Add new task" value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
        <button className="button" onClick={add}>Add</button>
      </div>
      <div>
        {sorted.map(t => (
          <div key={t.id} className="row" style={{ justifyContent: 'space-between' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} />
              <span style={{ textDecoration: t.done ? 'line-through' : undefined }}>{t.title}</span>
            </label>
            <button className="button secondary" onClick={() => remove(t.id)}>Delete</button>
          </div>
        ))}
        {sorted.length === 0 && <div className="small">No tasks yet.</div>}
      </div>
    </div>
  );
}
