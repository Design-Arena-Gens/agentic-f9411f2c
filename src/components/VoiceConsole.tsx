"use client";

import { useEffect, useRef, useState } from 'react';
import { AgentContext, AgentResponse } from '@/lib/types';

function useSpeechRecognition() {
  const recognitionRef = useRef<any>(null);
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    const SpeechRecognition: any = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (SpeechRecognition) {
      setSupported(true);
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.lang = 'en-US';
      rec.interimResults = false;
      recognitionRef.current = rec;
    }
  }, []);

  const start = (onResult: (text: string) => void, onEnd?: () => void) => {
    const rec = recognitionRef.current;
    if (!rec) return;
    rec.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((r: any) => r[0].transcript)
        .join(' ');
      onResult(transcript);
    };
    rec.onend = () => {
      setListening(false);
      onEnd && onEnd();
    };
    setListening(true);
    rec.start();
  };

  const stop = () => {
    recognitionRef.current?.stop?.();
    setListening(false);
  };

  return { start, stop, listening, supported };
}

function speak(text: string) {
  if (typeof window === 'undefined') return;
  const synth = window.speechSynthesis;
  if (!synth) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 1.0;
  utter.pitch = 1.0;
  synth.speak(utter);
}

export default function VoiceConsole({ context, onAgent }: { context: AgentContext; onAgent: (resp: AgentResponse) => void }) {
  const { start, stop, listening, supported } = useSpeechRecognition();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<{ role: 'user' | 'agent'; text: string }[]>([]);

  const send = async (message: string) => {
    if (!message.trim()) return;
    setBusy(true);
    setLog(l => [...l, { role: 'user', text: message }]);
    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, context }),
      });
      const json = (await res.json()) as AgentResponse;
      setLog(l => [...l, { role: 'agent', text: json.reply }]);
      onAgent(json);
      speak(json.reply);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <h3 className="section-title">Jarvis Voice Console</h3>
      <div style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid #2a2f55', borderRadius: 8, padding: 8, marginBottom: 8 }}>
        {log.map((m, i) => (
          <div key={i} className="row" style={{ justifyContent: 'space-between' }}>
            <span className="badge">{m.role}</span>
            <div style={{ flex: 1, marginLeft: 8 }}>{m.text}</div>
          </div>
        ))}
      </div>
      <div className="row">
        <input className="input" style={{ flex: 1 }} placeholder="Type a command (e.g., add task prepare images)" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && send(input)} />
        <button className="button" onClick={() => send(input)} disabled={busy}>Send</button>
        <button className="button secondary" onClick={() => { if (!supported) return; listening ? stop() : start((text) => { setInput(text); send(text); }); }} disabled={!supported}>{listening ? 'Stop' : 'Speak'}</button>
      </div>
      {!supported && <div className="small">Speech recognition not supported in this browser. You can still type commands.</div>}
    </div>
  );
}
