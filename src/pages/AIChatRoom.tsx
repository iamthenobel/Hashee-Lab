import { useEffect, useRef, useState } from 'react';
import { Bot, Send, Trash2, User } from 'lucide-react';
import { PageHeader } from '../components/layout/AppShell';

type ChatMessage = { role: 'user' | 'assistant'; content: string };
const starters = [
  'Explain a chemistry concept in simple terms.',
  'Help me interpret an experimental result.',
  'How do I identify an unknown compound?',
  'Explain the difference between K and Q in equilibrium.'
];

export function AIChatRoom() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [provider, setProvider] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, loading]);

  const send = async (text = draft) => {
    const content = text.trim();
    if (!content || loading) return;
    const next = [...messages, { role: 'user' as const, content }];
    setMessages(next);
    setDraft('');
    setError('');
    setLoading(true);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messages: next.slice(-20) })
      });
      const type = response.headers.get('content-type') ?? '';
      if (!type.includes('application/json')) {
        const body = await response.text();
        if (body.trimStart().startsWith('<!DOCTYPE') || body.trimStart().startsWith('<html')) {
          throw new Error('The AI chat service is not available on the deployed backend yet. Deploy the current Phase 7 branch to Render, then retry.');
        }
        throw new Error('The backend returned an unexpected response. Check the Render deployment logs.');
      }
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.message ?? 'The AI assistant could not respond.');
      if (typeof payload.reply !== 'string' || !payload.reply.trim()) throw new Error('The AI service returned an empty reply.');
      setMessages(current => [...current, { role: 'assistant', content: payload.reply }]);
      setProvider(payload.provider ?? '');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to send your message.');
    } finally {
      setLoading(false);
    }
  };

  return <>
    <PageHeader eyebrow="HASHEE LAB INTELLIGENCE" title="AI Chat Room" description="A general chemistry assistant for concepts, calculations, experiments and the tools across Hashee Lab." />
    <section className="ai-chat-shell card">
      <header className="ai-chat-heading"><div><span className="card-kicker">CHEMISTRY ASSISTANT</span><h2>Ask anything about chemistry</h2><p>Ask in natural language. Include your data or describe the tool you are using when context matters.</p></div><button type="button" className="icon-button" onClick={() => { setMessages([]); setError(''); setProvider(''); }} disabled={!messages.length || loading} aria-label="Clear conversation" title="Clear conversation"><Trash2 size={16}/></button></header>
      <div className="ai-chat-transcript" aria-live="polite">
        {!messages.length && <div className="ai-chat-welcome"><div className="ai-chat-avatar"><Bot size={22}/></div><h3>How can I help?</h3><p>Explore chemistry, understand results, troubleshoot calculations or ask how to use Hashee Lab.</p><div className="ai-chat-starters">{starters.map(item => <button key={item} type="button" onClick={() => send(item)} disabled={loading}>{item}</button>)}</div></div>}
        {messages.map((message, index) => <article className={`ai-chat-message ${message.role}`} key={index}><div className="ai-chat-avatar">{message.role === 'assistant' ? <Bot size={17}/> : <User size={17}/>}</div><div className="ai-chat-bubble"><span>{message.role === 'assistant' ? 'HASHEE AI' : 'YOU'}</span><p>{message.content}</p></div></article>)}
        {loading && <article className="ai-chat-message assistant"><div className="ai-chat-avatar"><Bot size={17}/></div><div className="ai-chat-bubble"><span>HASHEE AI</span><p className="ai-chat-typing">Thinking…</p></div></article>}
        <div ref={bottomRef}/>
      </div>
      {error && <p className="thermo-error ai-chat-error" role="alert">{error}</p>}
      <form className="ai-chat-composer" onSubmit={event => { event.preventDefault(); void send(); }}>
        <textarea value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send(); } }} placeholder="Message Hashee AI…" rows={2} maxLength={4000} aria-label="Message Hashee AI" />
        <button type="submit" className="btn btn-primary" disabled={loading || !draft.trim()} aria-label="Send message"><Send size={16}/><span>{loading ? 'Sending…' : 'Send'}</span></button>
      </form>
      <footer className="ai-chat-footnote">{provider ? `Powered by ${provider} · ` : ''}AI responses can contain errors. Verify important scientific claims and calculations.</footer>
    </section>
  </>;
}
