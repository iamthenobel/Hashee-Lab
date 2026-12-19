import { useEffect, useRef, useState } from 'react';
import { Bot, Check, Copy, FileDown, FileText, ImagePlus, Paperclip, Send, Share2, User, X, FlaskConical, Search, ChartNoAxesCombined, Scale, History, Plus, MoreVertical, Pin, Trash2, Pencil, AlertTriangle } from 'lucide-react';
import { AIResponse } from '../components/AIResponse';
import { useAuth } from '../auth/AuthProvider';
import { authenticatedApiFetch } from '../auth/api-fetch';
import { appendSavedMessages, createSavedConversation, deleteSavedConversation, listSavedConversations, loadSavedMessages, renameSavedConversation, type SavedConversation } from '../lib/neon-data';

type ChatMessage = { role: 'user' | 'assistant'; content: string; attachments?: { name: string; size: number; kind: 'document' | 'image'; preview?: string }[]; generatedAsset?: { kind: 'image' | 'document'; data: string; mimeType: string; name: string; prompt?: string; model?: string } };
type DocumentContext = { name: string; text: string };
type ChatAttachment = { file: File; extracted?: DocumentContext };
type ImageAttachment = { file: File; data: string; preview: string };
const allowedImageTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);
const maxImageBytes = 4 * 1024 * 1024;
const maxCombinedImageBytes = 6 * 1024 * 1024;
const allowedExtensions = /\.(pdf|docx|txt|md|csv|tsv|json|xml)$/i;
const maxFileBytes = 5 * 1024 * 1024;
const maxCombinedBytes = 8 * 1024 * 1024;
function isCodeFollowUp(content: string, history: ChatMessage[]): boolean {
  const recentHistory = history.slice(-8).map(message => message.content).join('\n');
  const codeContext = recentHistory.includes('```') || /\b(code|html|css|javascript|typescript|python|sql|script|program|website|webpage|component)\b/i.test(recentHistory);
  const asksToModify = /\b(make|create|build|write|generate|design|improve|refine|polish|modify|update|revise|fix|change|upgrade|add|include|replace|use)\b/i.test(content);
  const referencesCode = /\b(code|html|css|javascript|typescript|python|sql|script|program|website|webpage|component|layout|page)\b/i.test(content);
  const refersToExistingWork = /\b(it|this|that|the previous|existing|above)\b/i.test(content);
  const assetPlaceholderRequest = /\b(placeholder|unsplash|stock photo|image url|image source|photo url)\b/i.test(content);
  return asksToModify && (referencesCode || (codeContext && refersToExistingWork) || (codeContext && assetPlaceholderRequest));
}

function isExplicitImageGenerationRequest(content: string): boolean {
  return /\b(generate|create|draw|render|design)\s+(?:(?:me|an?|the)\s+)?(?:image|picture|illustration|artwork|logo|graphic)\b/i.test(content)
    || /\bmake\s+(?:me\s+)?(?:an?\s+)?(?:image|picture|illustration|artwork|logo|graphic)\b/i.test(content);
}

function isExplicitDocumentGenerationRequest(content: string): boolean {
  return /\b(generate|create|prepare|write|draft|make)\s+(?:(?:me|an?|the)\s+)?(?:document|report|essay|letter|proposal|resume|cv|pdf|docx|markdown|text file)\b/i.test(content);
}
const starters = [
  { title: 'Understand a concept', description: 'Get a clear, step-by-step chemistry explanation.', prompt: 'Explain a chemistry concept in simple terms.', icon: FlaskConical },
  { title: 'Analyze a result', description: 'Interpret observations, data and experimental outcomes.', prompt: 'Help me interpret an experimental result.', icon: ChartNoAxesCombined },
  { title: 'Identify a compound', description: 'Explore evidence and methods for unknown samples.', prompt: 'How do I identify an unknown compound?', icon: Search },
  { title: 'Explore equilibrium', description: 'Compare reaction quotient Q with equilibrium constant K.', prompt: 'Explain the difference between K and Q in equilibrium.', icon: Scale }
];

export function AIChatRoom() {
  const { user, loading: authLoading, getAccessToken } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [savedConversations, setSavedConversations] = useState<SavedConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [titleLoading, setTitleLoading] = useState(false);
  const [titleRequest, setTitleRequest] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ top: number; right: number } | null>(null);
  const [historyDialog, setHistoryDialog] = useState<{ type: 'delete' | 'rename'; item: SavedConversation } | null>(null);
  const [dialogValue, setDialogValue] = useState('');
  const [dialogBusy, setDialogBusy] = useState(false);
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('hashee.pinnedChats') || '[]'); } catch { return []; } });
  const activeConversationRef = useRef<string | null>(null);
  const persistedCountRef = useRef(0);
  const persistenceQueue = useRef<Promise<void>>(Promise.resolve());
  const [chatHydrated, setChatHydrated] = useState(false);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [images, setImages] = useState<ImageAttachment[]>([]);
  const [imageContext, setImageContext] = useState<ImageAttachment[]>([]);
  const [preparingImages, setPreparingImages] = useState(false);
  const [preparingFiles, setPreparingFiles] = useState(false);
  const [documentContext, setDocumentContext] = useState<DocumentContext[]>([]);
  const [generationLoading, setGenerationLoading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const transcriptRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);
  messagesRef.current = messages;

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    setChatHydrated(false);
    if (!user) {
      setMessages([]);
      setSavedConversations([]);
      setActiveConversationId(null);
      activeConversationRef.current = null;
      persistedCountRef.current = 0;
      setImageContext([]);
      setDocumentContext([]);
      setChatHydrated(true);
      return () => { active = false; };
    }
    void (async () => {
      try {
        const token = await getAccessToken();
        const conversations = await listSavedConversations(token);
        if (!active) return;
        setSavedConversations(conversations);
        const latest = conversations[0];
        if (latest) {
          const saved = await loadSavedMessages(token, latest.id);
          if (!active) return;
          setActiveConversationId(latest.id);
          activeConversationRef.current = latest.id;
          setMessages(saved.map(message => ({ role: message.role, content: message.content })));
          persistedCountRef.current = saved.length;
        } else {
          setActiveConversationId(null);
          activeConversationRef.current = null;
          persistedCountRef.current = 0;
          setMessages([]);
        }
      } catch (e) {
        if (active) setFeedback(e instanceof Error ? 'Chat history could not be loaded: ' + e.message : 'Chat history could not be loaded.');
      } finally {
        if (active) setChatHydrated(true);
      }
    })();
    return () => { active = false; };
  }, [authLoading, user?.id, getAccessToken]);

  useEffect(() => {
    if (!chatHydrated || !user || messages.length <= persistedCountRef.current) return;
    const start = persistedCountRef.current;
    const pending = messages.slice(start).map(message => ({ role: message.role, content: message.content }));
    persistedCountRef.current = messages.length;
    persistenceQueue.current = persistenceQueue.current.then(async () => {
      const token = await getAccessToken();
      let conversationId = activeConversationRef.current;
      if (!conversationId) {
        const created = await createSavedConversation(token, user.id, 'Generating title…');
        conversationId = created.id;
        activeConversationRef.current = conversationId;
        setActiveConversationId(conversationId);
        setSavedConversations(current => [created, ...current.filter(item => item.id !== created.id)]);
      }
      await appendSavedMessages(token, conversationId, user.id, pending);
    }).catch(e => {
      persistedCountRef.current = start;
      setFeedback(e instanceof Error ? 'Could not save chat history: ' + e.message : 'Could not save chat history.');
    });
  }, [chatHydrated, messages, user?.id, getAccessToken]);

  useEffect(() => {
    if (!titleRequest || !user) return;
    let cancelled = false;
    void (async () => {
      try {
        await persistenceQueue.current;
        const conversationId = activeConversationRef.current;
        if (!conversationId) return;
        const response = await authenticatedApiFetch('/api/chat/title', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: messagesRef.current.slice(-8).map(({ role, content }) => ({ role, content })) }) });
        const payload = await response.json();
        if (!response.ok || typeof payload.title !== 'string' || !payload.title.trim()) throw new Error(payload?.message || 'Title generation failed.');
        const title = payload.title.trim().slice(0, 120);
        const token = await getAccessToken();
        await renameSavedConversation(token, conversationId, title);
        if (!cancelled) setSavedConversations(current => current.map(item => item.id === conversationId ? { ...item, title } : item));
      } catch {
        const fallback = titleRequest.trim().split(/\s+/).slice(0, 7).join(' ').slice(0, 120) || 'New conversation';
        const conversationId = activeConversationRef.current;
        if (conversationId) {
          try {
            const token = await getAccessToken();
            await renameSavedConversation(token, conversationId, fallback);
            if (!cancelled) setSavedConversations(current => current.map(item => item.id === conversationId ? { ...item, title: fallback } : item));
          } catch { /* Keep the placeholder if persistence is unavailable. */ }
        }
      } finally {
        if (!cancelled) { setTitleLoading(false); setTitleRequest(null); }
      }
    })();
    return () => { cancelled = true; };
  }, [titleRequest, user?.id, getAccessToken]);

  useEffect(() => {
    const transcript = transcriptRef.current;
    if (transcript) transcript.scrollTo({ top: transcript.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    const toggleHistory = () => setHistoryOpen(value => !value);
    window.addEventListener('hashee:toggle-chat-history', toggleHistory);
    return () => window.removeEventListener('hashee:toggle-chat-history', toggleHistory);
  }, []);

  useEffect(() => {
    const clearConversation = () => {
      setMessages([]);
      setActiveConversationId(null);
      activeConversationRef.current = null;
      persistedCountRef.current = 0;
      setError('');
      setFeedback('');
      setAttachments([]);
      setImages([]);
      setImageContext([]);
      setDocumentContext([]);
      setUploadError('');
    };
    window.addEventListener('hashee:clear-chat', clearConversation);
    return () => window.removeEventListener('hashee:clear-chat', clearConversation);
  }, []);

  const openSavedConversation = async (conversationId: string) => {
    if (!user) return;
    if (!conversationId) {
      setMessages([]);
      setActiveConversationId(null);
      activeConversationRef.current = null;
      persistedCountRef.current = 0;
      setImageContext([]);
      setDocumentContext([]);
      return;
    }
    setHistoryLoading(true);
    try {
      const token = await getAccessToken();
      const saved = await loadSavedMessages(token, conversationId);
      setMessages(saved.map(message => ({ role: message.role, content: message.content })));
      setActiveConversationId(conversationId);
      activeConversationRef.current = conversationId;
      persistedCountRef.current = saved.length;
      setImageContext([]);
      setDocumentContext([]);
      setFeedback('Conversation restored.');
    } catch (e) { setFeedback(e instanceof Error ? e.message : 'Could not open this conversation.'); }
    finally { setHistoryLoading(false); }
  };

  const togglePinned = (id: string) => {
    setPinnedIds(current => {
      const next = current.includes(id) ? current.filter(item => item !== id) : [...current, id];
      try { localStorage.setItem('hashee.pinnedChats', JSON.stringify(next)); } catch { /* Keep the current session state. */ }
      return next;
    });
    setOpenMenuId(null);
  };

  const deleteConversation = async (item: SavedConversation) => {
    if (!user) return;
    setDialogBusy(true);
    try {
      const token = await getAccessToken();
      await deleteSavedConversation(token, item.id);
      setSavedConversations(current => current.filter(row => row.id !== item.id));
      setPinnedIds(current => current.filter(id => id !== item.id));
      if (activeConversationId === item.id) {
        setMessages([]); setActiveConversationId(null); activeConversationRef.current = null; persistedCountRef.current = 0;
      }
      setFeedback('Conversation deleted.');
    } catch (e) { setFeedback(e instanceof Error ? e.message : 'Could not delete this conversation.'); }
    finally { setOpenMenuId(null); setHistoryDialog(null); setDialogBusy(false); }
  };

  const renameConversation = async (item: SavedConversation, requestedTitle: string) => {
    const title = requestedTitle.trim();
    if (!title || title === item.title) { setOpenMenuId(null); setHistoryDialog(null); return; }
    setDialogBusy(true);
    try {
      const token = await getAccessToken();
      await renameSavedConversation(token, item.id, title);
      setSavedConversations(current => current.map(row => row.id === item.id ? { ...row, title } : row));
      setFeedback('Conversation renamed.');
    } catch (e) { setFeedback(e instanceof Error ? e.message : 'Could not rename this conversation.'); }
    finally { setOpenMenuId(null); setHistoryDialog(null); setDialogBusy(false); }
  };

  const shareConversation = async (item: SavedConversation) => {
    try {
      const token = await getAccessToken();
      const saved = await loadSavedMessages(token, item.id);
      const transcript = saved.map(message => `${message.role === 'user' ? 'You' : 'Hashee AI'}: ${message.content}`).join('\\n\\n');
      const text = `${item.title}\\n\\n${transcript}`;
      const share = (navigator as Navigator & { share?: (data: ShareData) => Promise<void> }).share;
      if (share) await share.call(navigator, { title: item.title, text });
      else { await navigator.clipboard.writeText(text); setFeedback('Conversation copied for sharing.'); }
    } catch (e) { if (!(e instanceof Error && e.name === 'AbortError')) setFeedback('Could not share this conversation.'); }
    finally { setOpenMenuId(null); }
  };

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
      const share = (navigator as Navigator & { share?: (data: ShareData) => Promise<void> }).share;
      if (typeof share === 'function') await share.call(navigator, { title: 'Hashee Lab AI response', text: content });
      else await navigator.clipboard.writeText(content);
      setFeedback(typeof share === 'function' ? 'Share sheet opened.' : 'Response copied for sharing.');
      if (typeof share !== 'function') setCopiedIndex(index);
    } catch (e) {
      if (e instanceof Error && e.name !== 'AbortError') setFeedback('Sharing is unavailable in this browser.');
    }
  };

  const encodeFile = async (file: File) => {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = '';
    for (let offset = 0; offset < bytes.length; offset += 0x8000) binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    return btoa(binary);
  };

  const addFiles = async (selected: FileList | null) => {
    if (!selected) return;
    setUploadError('');
    const incoming = Array.from(selected);
    const combined = [...attachments, ...incoming.map(file => ({ file }))];
    if (combined.length + images.length > 3) { setUploadError('Attach up to 3 files at a time.'); return; }
    if (incoming.some(file => !allowedExtensions.test(file.name))) { setUploadError('Supported files: PDF, DOCX, TXT, MD, CSV, TSV, JSON and XML.'); return; }
    if (incoming.some(file => file.size > maxFileBytes) || [...combined.map(item => item.file), ...images.map(item => item.file)].reduce((sum, file) => sum + file.size, 0) > maxCombinedBytes) { setUploadError('Each document must be 5 MB or smaller; all attachments must not exceed 8 MB.'); return; }
    setPreparingFiles(true);
    setAttachments(combined);
    try {
      const prepared = await Promise.all(incoming.map(async file => {
        const data = await encodeFile(file);
        const response = await authenticatedApiFetch('/api/chat/documents/extract', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: file.name, mimeType: file.type || 'application/octet-stream', data }) });
        const responseType = response.headers.get('content-type') ?? '';
        if (!responseType.includes('application/json')) {
          const body = await response.text();
          if (body.trimStart().startsWith('<!DOCTYPE') || body.trimStart().startsWith('<html')) {
            throw new Error('The document extraction API is not available on the deployed backend. The latest AI Chat document changes must be deployed to Render before uploads can be processed.');
          }
          throw new Error('The extraction service returned an unexpected response. Check the Render deployment logs.');
        }
        const payload = await response.json();
        if (!response.ok) throw new Error(payload?.message ?? `Could not extract text from ${file.name}.`);
        if (!payload.document || typeof payload.document.text !== 'string' || !payload.document.text.trim()) throw new Error(`No readable text could be extracted from ${file.name}.`);
        return { file, extracted: payload.document as DocumentContext };
      }));
      setAttachments(current => current.map(item => {
        const ready = prepared.find(candidate => candidate.file === item.file);
        return ready ? { ...item, extracted: ready.extracted } : item;
      }));
    } catch (e) {
      setAttachments(current => current.filter(item => !incoming.includes(item.file)));
      setUploadError(e instanceof Error ? e.message : 'A document could not be extracted. Remove it and try again.');
    } finally { setPreparingFiles(false); }
  };

  const addImages = async (selected: FileList | null) => {
    if (!selected) return;
    setUploadError('');
    const incoming = Array.from(selected);
    if (attachments.length + images.length + incoming.length > 3) { setUploadError('Attach up to 3 files at a time.'); return; }
    if (incoming.some(file => !allowedImageTypes.has(file.type))) { setUploadError('Supported images: PNG, JPEG and WEBP.'); return; }
    const totalBytes = [...attachments.map(item => item.file), ...images.map(item => item.file), ...incoming].reduce((sum, file) => sum + file.size, 0);
    if (incoming.some(file => file.size > maxImageBytes) || totalBytes > maxCombinedBytes || [...images.map(item => item.file), ...incoming].reduce((sum, file) => sum + file.size, 0) > maxCombinedImageBytes) { setUploadError('Each image must be 4 MB or smaller; images must total 6 MB or less and all attachments 8 MB or less.'); return; }
    const combined = [...images, ...incoming.map(file => ({ file, data: '', preview: '' }))];
    setPreparingImages(true);
    setImages(combined);
    try {
      const prepared = await Promise.all(incoming.map(async file => { const data = await encodeFile(file); return { file, data, preview: `data:${file.type};base64,${data}` }; }));
      setImages(current => current.map(item => prepared.find(candidate => candidate.file === item.file) ?? item));
    } catch {
      setImages(current => current.filter(item => !incoming.includes(item.file)));
      setUploadError('An image could not be read. Remove it and try again.');
    } finally { setPreparingImages(false); }
  };

  const generateImageFromDraft = async (request = draft) => {
    const prompt = request.trim();
    if (!prompt || loading || generationLoading) return;
    setGenerationLoading(true); setError('');
    try {
      const response = await authenticatedApiFetch('/api/chat/generate-image', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.message ?? 'Image generation failed.');
      if (typeof payload.data !== 'string' || !payload.data) throw new Error('The image service returned no image data.');
      setMessages(current => [...current, { role: 'assistant', content: 'Your image is ready.', generatedAsset: { kind: 'image', data: payload.data, mimeType: payload.mimeType ?? 'image/png', name: 'hashee-generated-image.png', prompt, model: payload.model ?? 'OpenAI image model' } }]);
    } catch (e) { setError(e instanceof Error ? e.message : 'Image generation failed.'); }
    finally { setGenerationLoading(false); }
  };

  const generateDocumentFromDraft = async (request = draft) => {
    const prompt = request.trim();
    if (!prompt || loading || generationLoading) return;
    setGenerationLoading(true); setError('');
    try {
      const response = await authenticatedApiFetch('/api/chat/generate-document', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.message ?? 'Document generation failed.');
      if (typeof payload.data !== 'string' || !payload.data || typeof payload.name !== 'string') throw new Error('The document service returned an invalid file.');
      setMessages(current => [...current, { role: 'assistant', content: 'Your document is ready.', generatedAsset: { kind: 'document', data: payload.data, mimeType: payload.mimeType ?? 'application/octet-stream', name: payload.name } }]);
    } catch (e) { setError(e instanceof Error ? e.message : 'Document generation failed.'); }
    finally { setGenerationLoading(false); }
  };
  const send = async (text = draft) => {
    if (!user) { setError('Sign in to use Hashee AI.'); return; }
    const hasAttachments = attachments.length > 0 || images.length > 0;
    const defaultPrompt = attachments.length && images.length ? 'Please analyze the attached documents and images.' : attachments.length ? 'Please analyze the attached document(s).' : 'Please analyze the attached image(s).';
    const content = text.trim() || (hasAttachments ? defaultPrompt : '');
    if ((!content && !hasAttachments) || !chatHydrated || authLoading || loading || generationLoading || preparingFiles || preparingImages || attachments.some(item => !item.extracted) || images.some(item => !item.data)) return;
    const shouldGenerateTitle = Boolean(user && !activeConversationRef.current && messages.length === 0);
    const codeFollowUp = isCodeFollowUp(content, messages);
    const imageRequest = !hasAttachments && !codeFollowUp && isExplicitImageGenerationRequest(content);
    const documentRequest = !hasAttachments && !codeFollowUp && isExplicitDocumentGenerationRequest(content);
    if (imageRequest || documentRequest) {
      setMessages(current => [...current, { role: 'user' as const, content }]);
      setDraft('');
      setError('');
      setFeedback('');
      if (imageRequest) await generateImageFromDraft(content);
      else await generateDocumentFromDraft(content);
      return;
    }
    const sentAttachments = attachments;
    const sentImages = images;
    const messageAttachments = [
      ...sentAttachments.map(({ file }) => ({ name: file.name, size: file.size, kind: 'document' as const })),
      ...sentImages.map(({ file, preview }) => ({ name: file.name, size: file.size, kind: 'image' as const, preview }))
    ];
    const next = [...messages, { role: 'user' as const, content, attachments: messageAttachments }];
    setMessages(next);
    if (shouldGenerateTitle) setTitleLoading(true);
    setAttachments([]);
    setImages([]);
    setDraft('');
    setError('');
    setFeedback('');
    setUploadError('');
    setLoading(true);
    try {
      const response = await authenticatedApiFetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          messages: next.slice(-20).map(({ role, content }) => ({ role, content })),
          documents: sentAttachments.map(({ extracted }) => extracted),
          images: (sentImages.length ? sentImages : imageContext).map(({ file, data }) => ({ name: file.name, mimeType: file.type, data })),
          documentContext
        })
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
      if (shouldGenerateTitle) setTitleRequest(content);
      if (Array.isArray(payload.documentContext)) setDocumentContext(payload.documentContext);
      if (sentImages.length) setImageContext(sentImages);
      setAttachments([]);
    } catch (e) {
      if (shouldGenerateTitle) setTitleLoading(false);
      if (sentAttachments.length) setAttachments(current => current.length ? current : sentAttachments);
      if (sentImages.length) setImages(current => current.length ? current : sentImages);
      setError(e instanceof Error ? e.message : 'Unable to send your message.');
    } finally {
      setLoading(false);
    }
  };

  return <section className="ai-chat-page" aria-label="Hashee Lab AI Chat Room">
    <div className="ai-chat-shell card">
      <div className="ai-chat-main">
        <div className="ai-chat-toolbar">
          <div><strong>{titleLoading ? <span className="ai-chat-title-skeleton" aria-label="Generating conversation title" /> : activeConversationId ? savedConversations.find(item => item.id === activeConversationId)?.title || 'Conversation' : 'New conversation'}</strong><span>{user ? 'Synced to your account' : 'Guest session'}</span></div>
          <button type="button" className={historyOpen ? 'is-active' : ''} onClick={() => setHistoryOpen(value => !value)} aria-expanded={historyOpen} aria-controls="ai-chat-history-panel"><History size={16}/><span>History</span></button>
        </div>
      <div className="ai-chat-transcript" ref={transcriptRef} aria-live="polite" aria-label="Conversation">
        {!messages.length && <div className="ai-chat-welcome">
          <div className="ai-chat-welcome-mark"><Bot size={27}/></div>
          <span className="ai-chat-welcome-kicker">HASHEE LAB · AI ASSISTANT</span>
          <h2>What are we exploring today?</h2>
          <p>Ask a question, work through a calculation, or choose a starting point below.</p>
          <div className="ai-chat-starters">{starters.map(({title,description,prompt,icon:Icon}) => <button className="ai-chat-starter-card" key={title} type="button" onClick={() => void send(prompt)} disabled={authLoading || !chatHydrated || loading}>
            <span className="ai-chat-starter-icon"><Icon size={18}/></span><span className="ai-chat-starter-copy"><strong>{title}</strong><small>{description}</small></span><span className="ai-chat-starter-arrow">↗</span>
          </button>)}</div>
        </div>}
        {messages.map((message, index) => <article className={`ai-chat-message ${message.role}`} key={index}>
          <div className="ai-chat-avatar">{message.role === 'assistant' ? <Bot size={17}/> : <User size={17}/>}</div>
          <div className="ai-chat-message-body">
            <div className="ai-chat-bubble"><span>{message.role === 'assistant' ? 'HASHEE AI' : 'YOU'}</span>{message.role === 'assistant' ? <><AIResponse content={message.content}/>{message.generatedAsset?.kind === 'image' && <div className="ai-chat-message-generated-asset"><img src={'data:' + message.generatedAsset.mimeType + ';base64,' + message.generatedAsset.data} alt={message.generatedAsset.prompt || 'AI-generated image'}/><div><strong>Generated image</strong>{message.generatedAsset.model && <small>{message.generatedAsset.model}</small>}<a href={'data:' + message.generatedAsset.mimeType + ';base64,' + message.generatedAsset.data} download={message.generatedAsset.name}>Download image</a></div></div>}{message.generatedAsset?.kind === 'document' && <div className="ai-chat-message-generated-asset document"><FileDown size={22}/><div><strong>{message.generatedAsset.name}</strong><small>Generated document</small><a href={'data:' + message.generatedAsset.mimeType + ';base64,' + message.generatedAsset.data} download={message.generatedAsset.name}>Download file</a></div></div>}</> : <><p className="ai-user-text">{message.content}</p>{message.attachments?.length ? <div className="ai-chat-sent-attachments" aria-label="Attached files sent with this message">{message.attachments.map((attachment, attachmentIndex) => <div className="ai-chat-sent-attachment" key={attachment.name + attachmentIndex}>{attachment.kind === 'image' && attachment.preview ? <img src={attachment.preview} alt={attachment.name}/> : <FileText size={14}/>}<span>{attachment.name}<small>{(attachment.size / 1024).toFixed(0)} KB · Sent</small></span></div>)}</div> : null}</>}</div>
            {message.role === 'assistant' && <footer className="ai-response-actions">
              <button type="button" onClick={() => void copyResponse(message.content,index)} aria-label="Copy AI response" title="Copy response">{copiedIndex === index ? <Check size={14}/> : <Copy size={14}/>}<span>{copiedIndex === index ? 'Copied' : 'Copy'}</span></button>
              <button type="button" onClick={() => void shareResponse(message.content,index)} aria-label="Share AI response" title="Share response"><Share2 size={14}/><span>Share</span></button>
            </footer>}
          </div>
        </article>)}
        {loading && <article className="ai-chat-message assistant"><div className="ai-chat-avatar"><Bot size={17}/></div><div className="ai-chat-message-body"><div className="ai-chat-bubble"><span>HASHEE AI</span><p className="ai-chat-typing">Thinking…</p></div></div></article>}
      </div>
      {error && <p className="thermo-error ai-chat-error" role="alert">{error}</p>}
      {generationLoading && <p className="ai-chat-feedback" role="status">Generating your file…</p>}
      {feedback && <p className="ai-chat-feedback" role="status">{feedback}</p>}
      {uploadError && <p className="thermo-error ai-chat-error" role="alert">{uploadError}</p>}
      {attachments.length > 0 && <div className="ai-chat-attachments" aria-label="Selected documents">{attachments.map((item, index) => <div className="ai-chat-attachment" key={item.file.name + item.file.lastModified + index}><FileText size={15}/><span>{item.file.name}<small>{!item.extracted ? 'Extracting…' : `${(item.file.size / 1024).toFixed(0)} KB · Text ready`}</small></span><button type="button" onClick={() => setAttachments(current => current.filter((_, i) => i !== index))} aria-label={'Remove ' + item.file.name} disabled={loading}><X size={14}/></button></div>)}</div>}
      {images.length > 0 && <div className="ai-chat-images" aria-label="Selected images">{images.map((item, index) => <div className="ai-chat-image-attachment" key={item.file.name + item.file.lastModified + index}><img src={item.preview} alt={item.file.name}/><span>{item.file.name}<small>{!item.data ? 'Preparing…' : `${(item.file.size / 1024).toFixed(0)} KB · Image ready`}</small></span><button type="button" onClick={() => { setImages(current => current.filter((_, i) => i !== index)); }} aria-label={'Remove ' + item.file.name} disabled={loading}><X size={14}/></button></div>)}</div>}
      {imageContext.length > 0 && <p className="ai-chat-document-context" role="status">Image context retained: {imageContext.map(item => item.file.name).join(', ')}. Attach a new image to replace it or clear the conversation to remove it.</p>}
      {documentContext.length > 0 && <p className="ai-chat-document-context" role="status">Document context retained: {documentContext.map(item => item.name).join(', ')}. Clear the conversation to remove it.</p>}
      <form className="ai-chat-composer" onSubmit={event => { event.preventDefault(); void send(); }}>
        <div className="ai-chat-composer-input">
          <textarea value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send(); } }} placeholder="Ask Hashee anything about chemistry…" rows={2} maxLength={8000} aria-label="Message Hashee AI" />
          <button type="submit" className="ai-chat-send-button" disabled={!chatHydrated || authLoading || loading || generationLoading || preparingFiles || preparingImages || attachments.some(item => !item.extracted) || images.some(item => !item.data) || (!draft.trim() && !attachments.length && !images.length)} aria-label="Send message" title="Send message"><Send size={18}/></button>
        </div>
        <div className="ai-chat-composer-bottom">
          <div className="ai-chat-composer-tools">
            <input type="file" id="ai-chat-file-input" disabled={preparingFiles || preparingImages || loading || generationLoading} className="ai-chat-file-input" accept=".pdf,.docx,.txt,.md,.csv,.tsv,.json,.xml" multiple onChange={event => { void addFiles(event.target.files); event.currentTarget.value = ''; }} aria-label="Attach documents" />
            <label htmlFor="ai-chat-file-input" className="ai-chat-attach-button" title="Attach documents"><Paperclip size={16}/><span>Files</span></label>
            <input type="file" id="ai-chat-image-input" disabled={preparingFiles || preparingImages || loading} className="ai-chat-file-input" accept="image/png,image/jpeg,image/webp" multiple onChange={event => { void addImages(event.target.files); event.currentTarget.value = ''; }} aria-label="Attach images" />
            <label htmlFor="ai-chat-image-input" className="ai-chat-attach-button" title="Attach images"><ImagePlus size={16}/><span>Images</span></label>
          </div>
          <span className="ai-chat-composer-hint">Enter to send · Shift + Enter for a new line</span>
        </div>
      </form>
      <footer className="ai-chat-footnote">AI responses can contain errors. Verify important scientific claims and calculations.</footer>
      </div>
      {user && <aside id="ai-chat-history-panel" className={`ai-chat-history-panel ${historyOpen ? 'is-open' : ''}`} aria-label="Conversation history" aria-hidden={!historyOpen}>
        <div className="ai-chat-history-heading"><div><strong>Chat history</strong><small>{savedConversations.length} saved conversations</small></div><button type="button" onClick={() => setHistoryOpen(false)} aria-label="Close chat history"><X size={17}/></button></div>
        <button type="button" className="ai-chat-new-conversation" onClick={() => { void openSavedConversation(''); setHistoryOpen(false); }}><Plus size={16}/> New conversation</button>
        <div className="ai-chat-history-list">
          {historyLoading && <p className="ai-chat-history-empty">Loading conversations…</p>}
          {!historyLoading && savedConversations.length === 0 && <p className="ai-chat-history-empty">Your saved conversations will appear here.</p>}
          {[...savedConversations].sort((a, b) => Number(pinnedIds.includes(b.id)) - Number(pinnedIds.includes(a.id))).map(item => <div className={`ai-chat-history-row ${activeConversationId === item.id ? 'is-active' : ''}`} key={item.id}>
            <button type="button" className="ai-chat-history-item" onClick={() => { void openSavedConversation(item.id); setHistoryOpen(false); setOpenMenuId(null); }}><span>{pinnedIds.includes(item.id) && <Pin size={12} aria-label="Pinned"/>}{item.title}</span><small>{new Date(item.updated_at || item.created_at).toLocaleDateString()}</small></button>
            <div className="ai-chat-history-menu-wrap"><button type="button" className="ai-chat-history-menu-trigger" aria-label={`Options for ${item.title}`} aria-expanded={openMenuId === item.id} onClick={(event) => { if (openMenuId === item.id) { setOpenMenuId(null); setMenuPosition(null); } else { const rect = event.currentTarget.getBoundingClientRect(); const menuTop = Math.max(76, Math.min(rect.bottom + 5, window.innerHeight - 170)); setMenuPosition({ top: menuTop, right: Math.max(8, window.innerWidth - rect.right) }); setOpenMenuId(item.id); } }}><MoreVertical size={17}/></button>
              {openMenuId === item.id && <div className="ai-chat-history-menu" role="menu" style={menuPosition ? { top: menuPosition.top, right: menuPosition.right } : undefined}>
                <button type="button" role="menuitem" onClick={() => togglePinned(item.id)}><Pin size={14}/>{pinnedIds.includes(item.id) ? 'Unpin' : 'Pin'}</button>
                <button type="button" role="menuitem" onClick={() => { setDialogValue(item.title); setHistoryDialog({ type: 'rename', item }); setOpenMenuId(null); }}><Pencil size={14}/>Rename</button>
                <button type="button" role="menuitem" onClick={() => void shareConversation(item)}><Share2 size={14}/>Share</button>
                <button type="button" role="menuitem" className="is-danger" onClick={() => { setHistoryDialog({ type: 'delete', item }); setOpenMenuId(null); }}><Trash2 size={14}/>Delete</button>
              </div>}
            </div>
          </div>)}
        </div>
      </aside>}
      {historyDialog && <div className="app-dialog-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !dialogBusy) setHistoryDialog(null); }}>
        <section className="app-dialog" role="dialog" aria-modal="true" aria-labelledby="history-dialog-title" aria-describedby="history-dialog-description">
          <div className={`app-dialog-icon ${historyDialog.type === 'delete' ? 'is-danger' : ''}`}>{historyDialog.type === 'delete' ? <AlertTriangle size={21}/> : <Pencil size={20}/>}</div>
          <h2 id="history-dialog-title">{historyDialog.type === 'delete' ? 'Delete conversation?' : 'Rename conversation'}</h2>
          <p id="history-dialog-description">{historyDialog.type === 'delete' ? `“${historyDialog.item.title}” will be permanently deleted. This action cannot be undone.` : 'Enter a new name for this conversation.'}</p>
          {historyDialog.type === 'rename' && <input className="app-dialog-input" autoFocus value={dialogValue} onChange={event => setDialogValue(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && dialogValue.trim() && !dialogBusy) void renameConversation(historyDialog.item, dialogValue); }} maxLength={120} aria-label="Conversation name"/>}
          <div className="app-dialog-actions">
            <button type="button" className="app-dialog-cancel" disabled={dialogBusy} onClick={() => setHistoryDialog(null)}>Cancel</button>
            <button type="button" className={`app-dialog-confirm ${historyDialog.type === 'delete' ? 'is-danger' : ''}`} disabled={dialogBusy || (historyDialog.type === 'rename' && !dialogValue.trim())} onClick={() => historyDialog.type === 'delete' ? void deleteConversation(historyDialog.item) : void renameConversation(historyDialog.item, dialogValue)}>{dialogBusy ? 'Please wait…' : historyDialog.type === 'delete' ? 'Delete' : 'Save changes'}</button>
          </div>
        </section>
      </div>}
    </div>
  </section>;
}
