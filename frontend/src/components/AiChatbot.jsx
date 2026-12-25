import React, { useEffect, useRef, useState } from 'react';
import { Bot, MessageSquare, Send, Sparkles, X } from 'lucide-react';
import { api } from '../services/api';

function renderBold(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return <span key={i}>{part}</span>;
  });
}

export default function AiChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Hello! I am the **NER-LogiAI Assistant** covering all 8 North Eastern states. Ask me about safest routes, blocked roads, landslide risk, shipments, or nearby hospitals.',
    },
  ]);
  const [suggestions, setSuggestions] = useState([
    'Safest route Guwahati to Silchar',
    'Show blocked roads',
    'Which villages are most isolated?',
    'Find hospitals in Assam',
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  async function sendQuery(text) {
    const q = (text ?? input).trim();
    if (!q || sending) return;
    setInput('');
    setMessages((m) => [...m, { role: 'user', text: q }]);
    setSending(true);
    try {
      const res = await api.chat(q);
      setMessages((m) => [...m, { role: 'bot', text: res.reply }]);
      if (res.suggestions?.length) setSuggestions(res.suggestions);
    } catch (err) {
      setMessages((m) => [...m, { role: 'bot', text: `Sorry, could not reach AI assistant: ${err.message}` }]);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {open && (
        <div className="chat-drawer" role="dialog" aria-label="AI Logistics Assistant">
          <div className="chat-header">
            <div className="flex items-center gap-2">
              <div style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(20,184,166,0.22)', display: 'grid', placeItems: 'center' }}>
                <Sparkles size={16} color="#5eead4" />
              </div>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>NER-LogiAI Chatbot</div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>Live GIS, Risk & Logistics Intelligence</div>
              </div>
            </div>
            <button className="btn btn-icon btn-ghost" style={{ color: '#cbd5e1' }} onClick={() => setOpen(false)}>
              <X size={18} />
            </button>
          </div>

          <div className="chat-body">
            {messages.map((m, i) => (
              <div key={i} className={`chat-msg ${m.role}`}>
                {renderBold(m.text)}
              </div>
            ))}
            {sending && (
              <div className="chat-msg bot muted">Analyzing NER road graph & live risk telemetry…</div>
            )}
            <div ref={endRef} />
          </div>

          <div className="chat-chips">
            {suggestions.map((s) => (
              <button key={s} className="chat-chip" onClick={() => sendQuery(s)}>
                {s}
              </button>
            ))}
          </div>

          <form
            className="chat-input-row"
            onSubmit={(e) => {
              e.preventDefault();
              sendQuery();
            }}
          >
            <input
              className="input"
              placeholder="Ask about routes, risks, shipments…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button className="btn btn-primary btn-icon" type="submit" disabled={sending || !input.trim()}>
              <Send size={16} />
            </button>
          </form>
        </div>
      )}

      <button className="chat-fab" onClick={() => setOpen((o) => !o)} title="Open AI Chatbot">
        {open ? <X size={22} /> : <MessageSquare size={22} />}
      </button>
    </>
  );
}
