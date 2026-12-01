import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, FileText, Loader2 } from 'lucide-react';

const SUGGESTIONS = [
  'Why do transfers over $1,000 need verification?',
  'What happens on a prompt injection attempt?',
  'How does the audit hash chain detect tampering?',
  'Which policies are currently enabled?'
];

export default function SecurityCopilot({ currentUser }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, loading]);

  const ask = async (q) => {
    const question = (q ?? input).trim();
    if (!question || loading) return;
    setInput('');
    setMessages(m => [...m, { role: 'user', text: question }]);
    setLoading(true);
    try {
      const res = await fetch('/api/copilot/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-User-Id': currentUser.id },
        body: JSON.stringify({ question })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || `Request failed (${res.status}).`);
      setMessages(m => [...m, { role: 'ai', ...data }]);
    } catch (err) {
      setMessages(m => [...m, { role: 'ai', answer: `Error: ${err.message}`, citations: [], mode: 'error' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card copilot">
      <div className="card-title">
        <span><Sparkles size={16} color="#00c2a8" style={{ verticalAlign: -3, marginRight: 8 }} />Security Copilot</span>
        <span className="badge badge-subtle">RAG · docs + policies + your audit log</span>
      </div>
      <div className="copilot-feed">
        {messages.length === 0 && (
          <div className="copilot-empty">
            <p>Ask how AgentShield decides, or why a request was allowed, verified or denied. Answers cite their sources.</p>
            <div className="chip-row">
              {SUGGESTIONS.map(s => <button key={s} className="chip" onClick={() => ask(s)}>{s}</button>)}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            <div style={{ whiteSpace: 'pre-wrap' }}>{m.role === 'user' ? m.text : m.answer}</div>
            {m.citations?.length > 0 && (
              <div className="citations">
                <span className="badge badge-subtle">{m.mode === 'llm' ? 'LLM-generated' : 'Extractive (offline)'}</span>
                {m.citations.map(c => (
                  <details key={c.n} className="citation">
                    <summary><FileText size={12} /> [{c.n}] {c.title} <code>{c.source}</code></summary>
                    <p>{c.snippet}…</p>
                  </details>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && <div className="bubble ai"><Loader2 size={14} className="spin" /> Searching knowledge base…</div>}
        <div ref={endRef} />
      </div>
      <form className="copilot-form" onSubmit={e => { e.preventDefault(); ask(); }}>
        <input className="input" value={input} maxLength={500} onChange={e => setInput(e.target.value)} placeholder="Ask about policies, decisions, or the audit trail…" />
        <button className="btn btn-primary" disabled={loading || !input.trim()}><Send size={15} /> Ask</button>
      </form>
    </div>
  );
}
