import { publicConfig } from './public-config';
const dataApiUrl = publicConfig.neonDataApiUrl.replace(/\/$/, '');
async function dataRequest<T>(table: string, token: string, query: string, init: RequestInit = {}): Promise<T> {
  if (!dataApiUrl) throw new Error('Neon Data API is not configured. Set VITE_NEON_DATA_API_URL in the build environment or expose it through /runtime-config.js.');
  const method = (init.method || 'GET').toUpperCase();
  const headers = new Headers(init.headers); headers.set('content-type', 'application/json'); headers.set('authorization', 'Bearer ' + token);
  const requestUrl = dataApiUrl + '/' + table + query;
  const response = await fetch(requestUrl, { ...init, headers, cache: init.cache ?? 'no-store' });
  if (!response.ok) {
    let endpoint = '/' + table;
    try { endpoint = new URL(requestUrl).pathname; } catch { /* Keep the table path. */ }
    throw new Error('Neon Data API request failed: ' + method + ' ' + endpoint + ' · HTTP ' + response.status);
  }
  const text = await response.text(); return text ? JSON.parse(text) as T : undefined as T;
}
export type UserProfile = { user_id: string; full_name: string; age: number | null; primary_use: string; discovery_source: string; occupation?: string; education_level?: string; country?: string; marketing_consent: boolean; };
export type UserSettings = { theme: 'dark' | 'light'; show_source_badges: boolean; compact_readouts: boolean; save_chat_history: boolean; };
export type SavedConversation = { id: string; title: string; created_at: string; updated_at: string };
export type SavedMessage = { role: 'user' | 'assistant'; content: string; created_at: string };
export async function getUserProfile(token: string): Promise<UserProfile | null> { const rows = await dataRequest<UserProfile[]>('user_profiles',token,'?select=*&limit=1'); return rows[0] || null; }
export async function saveUserProfile(token: string, profile: UserProfile): Promise<void> { await dataRequest('user_profiles',token,'?on_conflict=user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(profile)}); }
export async function getUserSettings(token: string): Promise<UserSettings | null> { const rows = await dataRequest<UserSettings[]>('user_settings',token,'?select=theme,show_source_badges,compact_readouts,save_chat_history&limit=1'); return rows[0] || null; }
export async function saveUserSettings(token: string, userId: string, settings: UserSettings): Promise<void> { await dataRequest('user_settings',token,'?on_conflict=user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({user_id:userId,...settings,updated_at:new Date().toISOString()})}); }
export async function listSavedConversations(token: string): Promise<SavedConversation[]> { return dataRequest<SavedConversation[]>('chat_conversations',token,'?select=id,title,created_at,updated_at&order=updated_at.desc&limit=30'); }
export async function loadSavedMessages(token: string, conversationId: string): Promise<SavedMessage[]> { return dataRequest<SavedMessage[]>('chat_messages',token,'?select=role,content,created_at&conversation_id=eq.'+encodeURIComponent(conversationId)+'&order=created_at.asc&limit=500'); }
export async function createSavedConversation(token: string, userId: string, title: string): Promise<SavedConversation> { const rows=await dataRequest<SavedConversation[]>('chat_conversations',token,'',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({user_id:userId,title:title.slice(0,120)||'New conversation'})}); if(!rows[0]) throw new Error('The conversation could not be created.'); return rows[0]; }
export async function deleteSavedConversation(token: string, conversationId: string): Promise<void> { await dataRequest('chat_conversations',token,'?id=eq.'+encodeURIComponent(conversationId),{method:'DELETE',headers:{Prefer:'return=minimal'}}); }
export async function renameSavedConversation(token: string, conversationId: string, title: string): Promise<void> { await dataRequest('chat_conversations',token,'?id=eq.'+encodeURIComponent(conversationId),{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({title:title.slice(0,120)})}); }
export async function appendSavedMessages(token: string, conversationId: string, userId: string, messages: Array<{role:'user'|'assistant';content:string}>): Promise<void> {
  if(!messages.length) return;
  await dataRequest('chat_messages',token,'',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify(messages.map(message=>({conversation_id:conversationId,user_id:userId,role:message.role,content:message.content})))});
  await dataRequest('chat_conversations',token,'?id=eq.'+encodeURIComponent(conversationId),{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({updated_at:new Date().toISOString()})});
}


export type PrivacyRequestType = 'access' | 'rectification' | 'erasure' | 'restriction' | 'objection' | 'portability' | 'consent_withdrawal' | 'other';
export type PrivacyRequest = {
  id: string;
  request_type: PrivacyRequestType;
  details: string;
  status: 'pending' | 'in_review' | 'completed' | 'partially_completed' | 'rejected';
  created_at: string;
  updated_at: string;
  closed_at: string | null;
};

export async function listPrivacyRequests(token: string): Promise<PrivacyRequest[]> {
  return dataRequest<PrivacyRequest[]>('privacy_requests', token,
    '?select=id,request_type,details,status,created_at,updated_at,closed_at&order=created_at.desc&limit=100');
}

export async function submitPrivacyRequest(token: string, userId: string, requestType: PrivacyRequestType, details: string): Promise<PrivacyRequest> {
  const rows = await dataRequest<PrivacyRequest[]>('privacy_requests', token, '',
    { method: 'POST', headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ user_id: userId, request_type: requestType, details: details.trim().slice(0, 4000) }) });
  if (!rows[0]) throw new Error('The privacy request was not recorded. Please retry.');
  return rows[0];
}

export async function recordPrivacyConsent(token: string, userId: string, consentType: 'analytics' | 'marketing', granted: boolean): Promise<void> {
  await dataRequest('privacy_consent_events', token, '',
    { method: 'POST', headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ user_id: userId, consent_type: consentType, granted, notice_version: '2026-12-22-v1' }) });
}

async function readAllRows<T>(table: string, token: string, select: string, order: string): Promise<T[]> {
  const pageSize = 1000;
  const all: T[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const rows = await dataRequest<T[]>(table, token,
      '?select=' + select + '&order=' + order + '&limit=' + pageSize + '&offset=' + offset);
    all.push(...rows);
    if (rows.length < pageSize) return all;
    if (offset >= 100_000) throw new Error('Export exceeds the safety limit. Contact the privacy team for assisted export.');
  }
}

export async function exportAccountData(token: string, account: { id: string; name: string; email: string }) {
  const [profiles, settings, conversations, messages, privacyRequests, consentEvents] = await Promise.all([
    dataRequest<UserProfile[]>('user_profiles', token, '?select=*&limit=1'),
    dataRequest<UserSettings[]>('user_settings', token, '?select=*&limit=1'),
    readAllRows<SavedConversation>('chat_conversations', token, 'id,title,created_at,updated_at', 'created_at.asc'),
    readAllRows<SavedMessage & { id: string; conversation_id: string }>('chat_messages', token, 'id,conversation_id,role,content,created_at', 'created_at.asc'),
    readAllRows<PrivacyRequest>('privacy_requests', token, 'id,request_type,details,status,created_at,updated_at,closed_at', 'created_at.asc'),
    readAllRows<PrivacyConsentEvent>('privacy_consent_events', token, 'id,consent_type,granted,notice_version,recorded_at', 'recorded_at.asc')
  ]);
  return {
    exportVersion: 1,
    exportedAt: new Date().toISOString(),
    account: { id: account.id, name: account.name, email: account.email },
    profile: profiles[0] ?? null,
    workspaceSettings: settings[0] ?? null,
    conversations,
    messages,
    privacyRequests,
    consentHistory: consentEvents,
    excluded: ['Passwords and password hashes', 'Session tokens and authentication secrets', 'Server security logs and provider-internal records']
  };
}

export type PrivacyConsentEvent = {
  id: string;
  consent_type: 'analytics' | 'marketing';
  granted: boolean;
  notice_version: string;
  recorded_at: string;
};

export async function listPrivacyConsentEvents(token: string): Promise<PrivacyConsentEvent[]> {
  return dataRequest<PrivacyConsentEvent[]>('privacy_consent_events', token,
    '?select=id,consent_type,granted,notice_version,recorded_at&order=recorded_at.desc&limit=100');
}
