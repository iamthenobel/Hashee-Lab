import { useEffect, useRef, useState } from 'react';
import { Bot, Check, Copy, Send, Share2, Trash2, User } from 'lucide-react';
import { AIResponse } from '../components/AIResponse';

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
  const [feedback, setFeedback] = useState('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const transcript = transcriptRef.current;
    if (transcript) transcript.scrollTo({ top: transcript.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const copyResponse = async (content: string, index: number) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIndex(index);
      setFeedback('Response copied.');
      window.setTimeout(() => setCopiedIndex(current => current === index ? null : current), 1800);
    } catch {
      setFeedback('Clipboard access is unavailable in this browser.');
    }
  };

  const shareResponse = async (content: string, index: number) => {
    try {
      if (navigator.share) await navigator.share({ title: 'Hashee Lab AI response', text: content });
      else await navigator.clipboard.writeText(content);
      setFeedback(navigator.share ? 'Share sheet opened.' : 'Response copied for sharing.');
      if (!navigator.share) setCopiedIndex(index);
    } catch (e) {
      if (e instanceof Error && e.name !== 'AbortError') setFeedback('Sharing is unavailable in this browser.');
    }
  };

  const send = async (text = draft) => {
    const content = text.trim();
    if (!content || loading) return;
    const next = [...messages, { role: 'user' as const, content }];
    setMessages(next);
    setDraft('');
    setError('');
    setFeedback('');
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
          throw new Error('The AI chat service is not available on the deployed backend yet. Deploy the current chat branch to Render, then retry.');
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

  return <section className="ai-chat-page" aria-label="Hashee Lab AI Chat Room">
    <div className="ai-chat-shell card">
      <header className="ai-chat-heading">
        <div className="ai-chat-heading-copy"><span className="card-kicker">HASHEE LAB INTELLIGENCE</span><h1>AI Chat Room</h1><p>Ask about chemistry, experiments, calculations and the tools across Hashee Lab.</p></div>
        <button type="button" className="icon-button" onClick={() => { setMessages([]); setError(''); setProvider(''); setFeedback(''); }} disabled={!messages.length || loading} aria-label="Clear conversation" title="Clear conversation"><Trash2 size={16}/></button>
      </header>
      <div className="ai-chat-transcript" ref={transcriptRef} aria-live="polite" aria-label="Conversation">
        {!messages.length && <div className="ai-chat-welcome"><div className="ai-chat-avatar"><Bot size={22}/></div><h2>How can I help?</h2><p>Explore chemistry, understand results, troubleshoot calculations or ask how to use Hashee Lab.</p><div className="ai-chat-starters">{starters.map(item => <button key={item} type="button" onClick={() => void send(item)} disabled={loading}>{item}</button>)}</div></div>}
        {messages.map((message, index) => <article className={`ai-chat-message ${message.role}`} key={index}>
          <div className="ai-chat-avatar">{message.role === 'assistant' ? <Bot size={17}/> : <User size={17}/>}</div>
          <div className="ai-chat-message-body">
            <div className="ai-chat-bubble"><span>{message.role === 'assistant' ? 'HASHEE AI' : 'YOU'}</span>{message.role === 'assistant' ? <AIResponse content={message.content}/> : <p className="ai-user-text">{message.content}</p>}</div>
            {message.role === 'assistant' && <footer className="ai-response-actions">
              <button type="button" onClick={() => void copyResponse(message.content,index)} aria-label="Copy AI response" title="Copy response">{copiedIndex === index ? <Check size={14}/> : <Copy size={14}/>}<span>{copiedIndex === index ? 'Copied' : 'Copy'}</span></button>
              <button type="button" onClick={() => void shareResponse(message.content,index)} aria-label="Share AI response" title="Share response"><Share2 size={14}/><span>Share</span></button>
            </footer>}
          </div>
        </article>)}
        {loading && <article className="ai-chat-message assistant"><div className="ai-chat-avatar"><Bot size={17}/></div><div className="ai-chat-message-body"><div className="ai-chat-bubble"><span>HASHEE AI</span><p className="ai-chat-typing">Thinking…</p></div></div></article>}
      </div>
      {error && <p className="thermo-error ai-chat-error" role="alert">{error}</p>}
      {feedback && <p className="ai-chat-feedback" role="status">{feedback}</p>}
      <form className="ai-chat-composer" onSubmit={event => { event.preventDefault(); void send(); }}>
        <textarea value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send(); } }} placeholder="Message Hashee AI…" rows={2} maxLength={4000} aria-label="Message Hashee AI" />
        <button type="submit" className="btn btn-primary" disabled={loading || !draft.trim()} aria-label="Send message"><Send size={16}/><span>{loading ? 'Sending…' : 'Send'}</span></button>
      </form>
      <footer className="ai-chat-footnote">{provider ? `Powered by ${provider} · ` : ''}AI responses can contain errors. Verify important scientific claims and calculations.</footer>
    </div>
  </section>;
}
