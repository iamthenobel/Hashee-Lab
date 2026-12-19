import { publicConfig } from './public-config';
const dataApiUrl = publicConfig.neonDataApiUrl.replace(/\/$/, '');
async function dataRequest<T>(table: string, token: string, query: string, init: RequestInit = {}): Promise<T> {
  if (!dataApiUrl) throw new Error('Neon Data API is not configured. Set VITE_NEON_DATA_API_URL in the build environment or expose it through /runtime-config.js.');
  const method = (init.method || 'GET').toUpperCase();
  const headers = new Headers(init.headers); headers.set('content-type', 'application/json'); headers.set('authorization', 'Bearer ' + token);
  const requestUrl = dataApiUrl + '/' + table + query;
  const response = await fetch(requestUrl, { ...init, headers });
  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    let detail = '';
    if (bodyText) { try { const body = JSON.parse(bodyText) as Record<string, unknown>; detail = [body.message,body.details,body.hint,body.code].filter((v): v is string|number => typeof v === 'string' || typeof v === 'number').join(' · '); } catch { detail = bodyText.replace(/\s+/g, ' ').slice(0,240); } }
    let endpoint = '/' + table; try { endpoint = new URL(requestUrl).origin + '/' + table; } catch { /* Keep path. */ }
    throw new Error('Neon Data API request failed: ' + method + ' ' + endpoint + ' · HTTP ' + response.status + (detail ? ' · ' + detail : ' · No error details returned.'));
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
