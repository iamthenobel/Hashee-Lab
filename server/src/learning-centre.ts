import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const router = express.Router();
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
function dataApiUrl() { return (process.env.VITE_NEON_DATA_API_URL || '').replace(/\/$/, ''); }
function serviceToken() { return process.env.CHEMISTRY_DATA_API_TOKEN || ''; }
const compoundLookupWindows = new Map<string,{count:number;expiresAt:number}>();
let importRunning = false;

type Row = Record<string, any>;
async function db<T = Row[]>(table: string, query = '', init: RequestInit = {}, token?: string): Promise<T> {
  const endpoint = dataApiUrl();
  const bearer = token || serviceToken();
  if (!endpoint || !bearer) throw new Error('Chemistry Learning Centre database access is not configured. Set the server-only CHEMISTRY_DATA_API_TOKEN and VITE_NEON_DATA_API_URL.');
  const response = await fetch(endpoint + '/' + table + query, {
    ...init, cache: 'no-store',
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + bearer, ...(init.headers || {}) },
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw new Error('Neon Data API returned HTTP ' + response.status + ' for ' + table + '.');
  const body = await response.text();
  return (body ? JSON.parse(body) : undefined) as T;
}
function userToken(req: express.Request) {
  const value = req.header('authorization') || '';
  return value.startsWith('Bearer ') ? value.slice(7) : '';
}
async function fetchWithRetry(url: string, init: RequestInit = {}, attempts = 3) {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(12000) });
      if (response.ok || (response.status < 500 && response.status !== 429) || attempt === attempts - 1) return response;
      const retryAfter = Number(response.headers.get('retry-after') || 0);
      await new Promise(resolve => setTimeout(resolve, Math.min(5000, retryAfter > 0 ? retryAfter * 1000 : 500 * (2 ** attempt))));
    } catch (error) {
      lastError = error;
      if (attempt === attempts - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 500 * (2 ** attempt)));
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Source request failed after retries.');
}
function safeSlug(value: string) { return value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100); }
function markdownFromHtml(html: string) {
  return html
    .replace(/<(script|style|nav|header|footer|aside|form)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(h[1-6])[^>]*>([\s\S]*?)<\/\1>/gi, (_, tag, text) => '\n\n' + '#'.repeat(Number(tag[1])) + ' ' + text.replace(/<[^>]+>/g, ' ').trim() + '\n\n')
    .replace(/<sub[^>]*>([\s\S]*?)<\/sub>/gi, (_m, value) => value.replace(/0/g,'₀').replace(/1/g,'₁').replace(/2/g,'₂').replace(/3/g,'₃').replace(/4/g,'₄').replace(/5/g,'₅').replace(/6/g,'₆').replace(/7/g,'₇').replace(/8/g,'₈').replace(/9/g,'₉'))
    .replace(/<sup[^>]*>([\s\S]*?)<\/sup>/gi, (_m, value) => value.replace(/0/g,'⁰').replace(/1/g,'¹').replace(/2/g,'²').replace(/3/g,'³').replace(/4/g,'⁴').replace(/5/g,'⁵').replace(/6/g,'⁶').replace(/7/g,'⁷').replace(/8/g,'⁸').replace(/9/g,'⁹').replace(/\+/g,'⁺').replace(/-/g,'⁻'))
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '\n- $1\n')
    .replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, '\n\n$1\n\n')
    .replace(/<br\s*\/?\s*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(Number(n)))
    .replace(/[ \t]+/g, ' ').replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
const categories = [
  ['general-chemistry','General Chemistry','Core principles, atomic structure, bonding, stoichiometry and reactions.'],
  ['organic-chemistry','Organic Chemistry','Carbon compounds, functional groups, mechanisms and synthesis.'],
  ['inorganic-chemistry','Inorganic Chemistry','Main-group, transition-metal, coordination and solid-state chemistry.'],
  ['physical-chemistry','Physical Chemistry','Thermodynamics, kinetics, equilibrium, quantum and molecular behaviour.'],
  ['analytical-chemistry','Analytical Chemistry','Measurement, calibration, separation and quantitative analysis.'],
  ['biochemistry','Biochemistry','Biomolecules, enzymes, metabolism and molecular biology.'],
  ['environmental-chemistry','Environmental Chemistry','Atmospheric, aquatic, soil and pollution chemistry.'],
  ['industrial-chemistry','Industrial Chemistry','Chemical processes, catalysis, materials and process chemistry.'],
  ['nuclear-chemistry','Nuclear Chemistry','Radioactivity, nuclear reactions, isotopes and applications.'],
  ['computational-chemistry','Computational Chemistry','Molecular modelling, quantum calculations and chemical informatics.']
] as const;
const chapters = [
  ['1-1-chemistry-in-context','Chemistry in Context','general-chemistry'],
  ['1-2-phases-and-classification-of-matter','Phases and Classification of Matter','general-chemistry'],
  ['1-3-properties-of-matter','Properties of Matter','general-chemistry'],
  ['1-4-measurements','Measurements','analytical-chemistry'],
  ['1-5-measurement-uncertainty-accuracy-and-precision','Measurement Uncertainty, Accuracy and Precision','analytical-chemistry'],
  ['2-1-electrons-and-the-structure-of-atoms','Electrons and the Structure of Atoms','general-chemistry'],
  ['2-2-evolution-of-atomic-theory','Evolution of Atomic Theory','general-chemistry'],
  ['2-3-atomic-structure-and-symbolism','Atomic Structure and Symbolism','general-chemistry'],
  ['3-1-periodic-variations-in-element-properties','Periodic Variations in Element Properties','inorganic-chemistry'],
  ['4-1-writing-and-balancing-chemical-equations','Writing and Balancing Chemical Equations','general-chemistry'],
  ['4-2-classifying-chemical-reactions','Classifying Chemical Reactions','general-chemistry'],
  ['4-3-reaction-stoichiometry','Reaction Stoichiometry','general-chemistry'],
  ['5-1-energy-basics','Energy Basics','physical-chemistry'],
  ['5-2-calorimetry','Calorimetry','physical-chemistry'],
  ['6-1-molarity','Molarity','analytical-chemistry'],
  ['7-1-chemical-equilibrium','Chemical Equilibrium','physical-chemistry'],
  ['8-1-acid-base-equilibria','Acid-Base Equilibria','general-chemistry'],
  ['10-1-gas-properties','Gas Properties','physical-chemistry']
] as const;

async function writeLog(jobId: string, level: string, message: string, sourceKey?: string) {
  await db('chemistry_import_logs', '', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ job_id: jobId, level, message, source_key: sourceKey || null }) });
}
async function upsertTopic(categoryId: string, title: string) {
  const slug = safeSlug(title);
  const rows = await db<Row[]>('chemistry_topics', '?slug=eq.' + encodeURIComponent(slug) + '&select=id&limit=1');
  if (rows[0]) return rows[0].id as string;
  const inserted = await db<Row[]>('chemistry_topics', '', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ category_id: categoryId, slug, title, description: 'Imported learning topic.' }) });
  if (!inserted[0]) throw new Error('Topic insert did not return an identifier.');
  return inserted[0].id as string;
}

export async function runChemistryImport() {
  if (importRunning) throw new Error('A chemistry content import is already running.');
  importRunning = true;
  let job: Row | undefined;
  let discovered = 0, imported = 0, skipped = 0, errors = 0;
  try {
    job = (await db<Row[]>('chemistry_import_jobs', '', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ source_name: 'OpenStax + Europe PMC + LibreTexts', status: 'running', started_at: new Date().toISOString() }) }))[0];
    if (!job?.id) throw new Error('Could not create an import job.');
    const categoryIds: Record<string, string> = {};
    for (const [slug, name, description] of categories) {
      const existing = await db<Row[]>('chemistry_categories', '?slug=eq.' + slug + '&select=id&limit=1');
      const row = existing[0] || (await db<Row[]>('chemistry_categories', '', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ slug, name, description }) }))[0];
      if (!row?.id) throw new Error('Could not seed category ' + name);
      categoryIds[slug] = row.id;
    }

    const starterTopics: Array<[string,string]> = [
      ['organic-chemistry','Hydrocarbons'],['organic-chemistry','Functional Groups'],['organic-chemistry','Reaction Mechanisms'],
      ['inorganic-chemistry','Coordination Chemistry'],['inorganic-chemistry','Transition-Metal Chemistry'],
      ['analytical-chemistry','Quantitative Analysis'],['analytical-chemistry','Spectroscopic Methods'],
      ['biochemistry','Proteins and Enzymes'],['biochemistry','Metabolism'],
      ['environmental-chemistry','Atmospheric Chemistry'],['environmental-chemistry','Aquatic Chemistry'],
      ['industrial-chemistry','Chemical Process Engineering'],['industrial-chemistry','Industrial Catalysis'],
      ['nuclear-chemistry','Radioactivity and Nuclear Decay'],['nuclear-chemistry','Nuclear Reactions'],
      ['computational-chemistry','Molecular Modelling'],['computational-chemistry','Quantum Chemistry']
    ];
    for (const [categorySlug, topicTitle] of starterTopics) await upsertTopic(categoryIds[categorySlug], topicTitle);

    // Preserve the project's existing reviewed editorial lessons as first-party catalogue entries.
    const learningContent = JSON.parse(await fs.readFile(path.join(projectRoot, 'content/learning-content.json'), 'utf8')) as any;
    const editorialCategory: Record<string,string> = { thermodynamics: 'physical-chemistry', 'chemical-kinetics': 'physical-chemistry', spectroscopy: 'analytical-chemistry', 'molecular-chemistry': 'general-chemistry' };
    for (const article of learningContent.articles as Array<any>) {
      discovered++;
      try {
        const categorySlug = editorialCategory[article.category] || article.category;
        if (!categoryIds[categorySlug]) { skipped++; continue; }
        const topicId = await upsertTopic(categoryIds[categorySlug], article.category.replace(/-/g,' ').replace(/\b\w/g,(c:string)=>c.toUpperCase()));
        const sourceKey = 'hashee-editorial:' + article.slug;
        const existing = await db<Row[]>('chemistry_lessons','?source_key=eq.'+encodeURIComponent(sourceKey)+'&select=id&limit=1');
        const parts: string[] = [];
        for (const section of article.sections || []) {
          parts.push('## ' + section.heading);
          for (const paragraph of section.paragraphs || []) parts.push(paragraph);
          if (section.equation) parts.push('$' + section.equation + '$');
          if (section.steps?.length) parts.push(section.steps.map((step:string,index:number)=>(index+1)+'. '+step).join('\n'));
          if (section.example) parts.push('**Worked example**\n\nGiven: '+section.example.given+'\n\nResult: '+section.example.result+'\n\n'+section.example.explanation);
          if (section.mistakes?.length) parts.push('Common mistakes:\n'+section.mistakes.map((x:string)=>'- '+x).join('\n'));
        }
        const markdown = parts.join('\n\n').slice(0,90000);
        const editorialHash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(markdown)).then(bytes=>[...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join(''));
        const lesson = { topic_id:topicId, slug:'editorial-'+safeSlug(article.slug), title:article.title, summary:article.summary, content_markdown:markdown, author:article.author || 'Hashee Lab Editorial Team', reading_minutes:Math.max(1,Number.parseInt(article.readTime,10)||5), status:'published', source_key:sourceKey, source_url:article.references?.[0]?.url || null, license:'Hashee Lab editorial content; third-party references are linked, not republished.', attribution:'Hashee Lab Editorial Team. Consult the cited primary sources for original material.', content_hash:editorialHash, updated_at:new Date().toISOString() };
        if (existing[0]) await db('chemistry_lessons','?id=eq.'+existing[0].id,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify(lesson)});
        else await db('chemistry_lessons','',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify(lesson)});
        for (let i=0;i<(article.references||[]).length;i++) {
          const ref = article.references[i];
          await db('chemistry_learning_resources','?on_conflict=source_name,source_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({topic_id:topicId,source_name:ref.publisher,source_id:sourceKey+':'+i,title:ref.title,url:ref.url,license:'See publisher terms',attribution:ref.publisher,reuse_allowed:false})});
        }
        imported++;
      } catch(error) { errors++; await writeLog(job.id,'error',error instanceof Error?error.message:'Editorial lesson import failed.','hashee-editorial:'+String(article.slug)); }
    }

    for (const [page, title, category] of chapters) {
      const sourceKey = 'openstax:chemistry-2e:' + page;
      discovered++;
      try {
        const topicId = await upsertTopic(categoryIds[category], title);
        const url = 'https://openstax.org/books/chemistry-2e/pages/' + page;
        const existing = await db<Row[]>('chemistry_lessons', '?source_key=eq.' + encodeURIComponent(sourceKey) + '&select=id,content_hash&limit=1');
        const response = await fetchWithRetry(url, { headers: { 'user-agent': 'HasheeLab-LearningCentre/1.0 (educational index; contact support@hashee.space)' } });
        if (!response.ok) { skipped++; await writeLog(job.id, 'warning', 'OpenStax page not available (HTTP ' + response.status + '); external reference retained.', sourceKey); continue; }
        const html = await response.text();
        const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        const pageTitle = titleMatch ? titleMatch[1].replace(/\s*\|\s*OpenStax.*$/i, '').replace(/<[^>]+>/g, '').trim() : title;
        const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i) || html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
        const markdown = mainMatch ? markdownFromHtml(mainMatch[1]) : '';
        const license = 'CC BY 4.0';
        if (markdown.length < 1200) { skipped++; await writeLog(job.id, 'warning', 'No sufficiently complete chapter body was exposed; saved external reading link only.', sourceKey); await db('chemistry_learning_resources', '?on_conflict=source_name,source_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ topic_id: topicId, source_name: 'OpenStax', source_id: sourceKey, title: pageTitle, url, license, attribution: 'OpenStax Chemistry 2e, Rice University. Licensed CC BY 4.0.', reuse_allowed: true }) }); continue; }
        const contentHash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(markdown)).then(bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2,'0')).join(''));
        if (existing[0]?.content_hash === contentHash) { skipped++; continue; }
        const lesson = { topic_id: topicId, slug: 'openstax-' + page, title: pageTitle || title, summary: 'OpenStax Chemistry 2e chapter. Open the source citation for the original chapter and complete illustrations.', content_markdown: markdown.slice(0, 90000), author: 'OpenStax authors', reading_minutes: Math.max(5, Math.ceil(markdown.split(/\s+/).length / 220)), status: 'published', source_key: sourceKey, source_url: url, license, attribution: 'Adapted from OpenStax Chemistry 2e, Rice University. Licensed under Creative Commons Attribution 4.0 International (CC BY 4.0).', content_hash: contentHash, source_updated_at: new Date().toISOString(), updated_at: new Date().toISOString() };
        if (existing[0]) await db('chemistry_lessons', '?id=eq.' + existing[0].id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(lesson) });
        else await db('chemistry_lessons', '', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(lesson) });
        await db('chemistry_learning_resources', '?on_conflict=source_name,source_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ topic_id: topicId, source_name: 'OpenStax', source_id: sourceKey, title: pageTitle || title, url, license, attribution: lesson.attribution, reuse_allowed: true }) });
        imported++;
      } catch (error) { errors++; await writeLog(job.id, 'error', error instanceof Error ? error.message.slice(0, 500) : 'OpenStax import failed.', sourceKey); }
    }

    // Europe PMC is queried for open-access chemistry education/review papers. Full text is reused
    // only when the API explicitly reports CC BY or CC0; otherwise only metadata and a link are stored.
    const epmcUrl = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=' + encodeURIComponent('(CHEMISTRY OR BIOCHEMISTRY) AND OPEN_ACCESS:Y AND FIRST_PDATE:[2015-01-01 TO 2035-12-31]') + '&format=json&pageSize=25&resultType=core';
    try {
      const response = await fetchWithRetry(epmcUrl);
      if (!response.ok) throw new Error('Europe PMC search returned HTTP ' + response.status);
      const payload = await response.json() as { resultList?: { result?: Array<Record<string, any>> } };
      for (const item of payload.resultList?.result || []) {
        discovered++;
        const sourceKey = 'europepmc:' + String(item.id || item.pmid || item.pmcid || '');
        if (sourceKey === 'europepmc:') continue;
        const title = String(item.title || 'Chemistry research article').slice(0, 500);
        const license = String(item.license || '').toUpperCase();
        const reusable = license.includes('CC BY') || license.includes('CC0');
        const url = item.pmcid ? 'https://europepmc.org/articles/' + item.pmcid : 'https://europepmc.org/article/MED/' + encodeURIComponent(String(item.pmid || item.id));
        const topic = await upsertTopic(categoryIds.biochemistry, 'Biochemistry and molecular science');
        const resource = { topic_id: topic, source_name: 'Europe PMC', source_id: sourceKey, title, url, author: String(item.authorString || ''), license: license || 'Not established', attribution: String(item.authorString || 'Article authors'), reuse_allowed: reusable, metadata: { abstract: String(item.abstractText || '').slice(0, 12000), pmcid: item.pmcid || null, doi: item.doi || null, firstPublicationDate: item.firstPublicationDate || null } };
        await db('chemistry_learning_resources', '?on_conflict=source_name,source_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(resource) });
        if (!reusable) skipped++; else imported++;
      }
    } catch (error) { errors++; await writeLog(job.id, 'warning', error instanceof Error ? error.message : 'Europe PMC discovery failed.'); }

    // LibreTexts is indexed as an external learning resource only. The importer deliberately does
    // not republish pages without a machine-verifiable page-level reuse license.
    for (const [title, url, topicTitle, category] of [
      ['Chemistry LibreTexts — General Chemistry','https://chem.libretexts.org/Bookshelves/General_Chemistry','General Chemistry resources','general-chemistry'],
      ['Chemistry LibreTexts — Organic Chemistry','https://chem.libretexts.org/Bookshelves/Organic_Chemistry','Organic Chemistry resources','organic-chemistry'],
      ['Chemistry LibreTexts — Inorganic Chemistry','https://chem.libretexts.org/Bookshelves/Inorganic_Chemistry','Inorganic Chemistry resources','inorganic-chemistry'],
      ['Chemistry LibreTexts — Physical Chemistry','https://chem.libretexts.org/Bookshelves/Physical_and_Theoretical_Chemistry_Textbook_Maps','Physical Chemistry resources','physical-chemistry'],
      ['Chemistry LibreTexts — Analytical Chemistry','https://chem.libretexts.org/Bookshelves/Analytical_Chemistry','Analytical Chemistry resources','analytical-chemistry'],
      ['Chemistry LibreTexts — Biochemistry','https://chem.libretexts.org/Bookshelves/Biological_Chemistry','Biochemistry resources','biochemistry']
    ] as const) {
      discovered++;
      try {
        const topic = await upsertTopic(categoryIds[category], topicTitle);
        await db('chemistry_learning_resources', '?on_conflict=source_name,source_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ topic_id: topic, source_name: 'Chemistry LibreTexts', source_id: url, title, url, license: 'See page-level license', attribution: 'Chemistry LibreTexts; consult the individual page for author and license.', reuse_allowed: false }) });
        skipped++;
      } catch (error) { errors++; await writeLog(job.id, 'error', error instanceof Error ? error.message : 'LibreTexts indexing failed.', url); }
    }
    const status = errors ? (imported ? 'partial' : 'failed') : 'completed';
    await db('chemistry_import_jobs', '?id=eq.' + job.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status, discovered_count: discovered, imported_count: imported, skipped_count: skipped, error_count: errors, finished_at: new Date().toISOString() }) });
    return { jobId: job.id, status, discovered, imported, skipped, errors };
  } catch (error) {
    if (job?.id) await db('chemistry_import_jobs', '?id=eq.' + job.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: 'failed', discovered_count: discovered, imported_count: imported, skipped_count: skipped, error_count: errors + 1, finished_at: new Date().toISOString() }) }).catch(() => undefined);
    throw error;
  } finally { importRunning = false; }
}

router.get('/categories', async (_req, res) => {
  try { res.set('Cache-Control','public, max-age=120').json(await db('chemistry_categories','?select=id,slug,name,description,parent_id,sort_order&order=sort_order.asc,name.asc')); }
  catch { res.status(503).json({ message: 'The learning catalogue is temporarily unavailable.' }); }
});
router.get('/lessons', async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 120).replace(/[(),.*]/g, ' ').trim();
  const category = String(req.query.category || '').trim().slice(0, 100);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const offset = Math.max(0, Number(req.query.offset) || 0);
  try {
    let topicFilter = '';
    if (category) {
      const cats = await db<Row[]>('chemistry_categories', '?slug=eq.' + encodeURIComponent(category) + '&select=id&limit=1');
      const topics = cats[0] ? await db<Row[]>('chemistry_topics', '?category_id=eq.' + cats[0].id + '&select=id') : [];
      if (!topics.length) return res.json({ items: [], limit, offset, hasMore: false });
      topicFilter = '&topic_id=in.(' + topics.map(row => row.id).join(',') + ')';
    }
    const searchFilter = q ? '&search_document=fts.english.' + encodeURIComponent(q) : '';
    const rows = await db<Row[]>('chemistry_lessons', '?select=id,slug,title,summary,topic_id,reading_minutes,updated_at&status=eq.published' + topicFilter + searchFilter + '&order=updated_at.desc&limit=' + limit + '&offset=' + offset);
    const topicIds = [...new Set(rows.map(row => row.topic_id))];
    const topics = topicIds.length ? await db<Row[]>('chemistry_topics', '?id=in.(' + topicIds.join(',') + ')&select=id,title,slug,category_id') : [];
    const categoryIds = [...new Set(topics.map(row => row.category_id))];
    const cats = categoryIds.length ? await db<Row[]>('chemistry_categories', '?id=in.(' + categoryIds.join(',') + ')&select=id,name,slug') : [];
    const topicMap = new Map(topics.map(row => [row.id,row]));
    const catMap = new Map(cats.map(row => [row.id,row]));
    res.set('Cache-Control','public, max-age=60').json({ items: rows.map(row => ({ ...row, topic: topicMap.get(row.topic_id) || null, category: catMap.get(topicMap.get(row.topic_id)?.category_id) || null })), limit, offset, hasMore: rows.length === limit });
  } catch { res.status(503).json({ message: 'Lesson search is temporarily unavailable.' }); }
});
router.get('/lessons/:slug', async (req, res) => {
  try {
    const rows = await db<Row[]>('chemistry_lessons','?slug=eq.' + encodeURIComponent(req.params.slug) + '&status=eq.published&select=*&limit=1');
    if (!rows[0]) return res.status(404).json({ message: 'Lesson not found.' });
    const lesson = rows[0];
    const [sections, resources, compounds, topics] = await Promise.all([
      db('chemistry_lesson_sections','?lesson_id=eq.' + lesson.id + '&select=*&order=sort_order.asc'),
      db('chemistry_learning_resources','?or=(lesson_id.eq.' + lesson.id + ',topic_id.eq.' + lesson.topic_id + ')&select=*'),
      db('chemistry_lesson_compounds','?lesson_id=eq.' + lesson.id + '&select=cid,chemistry_compounds(*)'),
      db<Row[]>('chemistry_topics','?id=eq.' + lesson.topic_id + '&select=id,title,slug,category_id&limit=1')
    ]);
    const category = topics[0] ? (await db<Row[]>('chemistry_categories','?id=eq.' + topics[0].category_id + '&select=id,name,slug&limit=1'))[0] : null;
    res.set('Cache-Control','public, max-age=120').json({ ...lesson, sections, resources, compounds, topic: topics[0] || null, category });
  } catch { res.status(503).json({ message: 'This lesson is temporarily unavailable.' }); }
});
router.get('/me/bookmarks', async (req, res) => {
  const token = userToken(req); if (!token) return res.status(401).json({ message: 'Sign in to view bookmarks.' });
  try { res.json(await db('chemistry_bookmarks','?select=lesson_id,created_at,chemistry_lessons(id,slug,title,summary,reading_minutes)&order=created_at.desc',{},token)); }
  catch { res.status(403).json({ message: 'Bookmarks are unavailable for this account.' }); }
});
router.post('/me/bookmarks/:lessonId', async (req, res) => {
  const token = userToken(req); if (!token) return res.status(401).json({ message: 'Sign in to bookmark lessons.' });
  try { await db('chemistry_bookmarks','?on_conflict=user_id,lesson_id',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify({lesson_id:req.params.lessonId})},token); res.status(204).end(); }
  catch { res.status(400).json({ message: 'The bookmark could not be saved.' }); }
});
router.delete('/me/bookmarks/:lessonId', async (req, res) => {
  const token = userToken(req); if (!token) return res.status(401).json({ message: 'Sign in to manage bookmarks.' });
  try { await db('chemistry_bookmarks','?lesson_id=eq.' + encodeURIComponent(req.params.lessonId),{method:'DELETE'},token); res.status(204).end(); }
  catch { res.status(400).json({ message: 'The bookmark could not be removed.' }); }
});
router.get('/me/progress', async (req, res) => {
  const token = userToken(req); if (!token) return res.status(401).json({ message: 'Sign in to view reading progress.' });
  try { res.json(await db('chemistry_reading_progress','?select=lesson_id,progress_percent,completed_at,last_read_at,chemistry_lessons(id,slug,title,summary,reading_minutes)&order=last_read_at.desc&limit=200',{},token)); }
  catch { res.status(403).json({ message: 'Reading progress is unavailable for this account.' }); }
});
router.post('/me/progress/:lessonId', async (req, res) => {
  const token = userToken(req); if (!token) return res.status(401).json({ message: 'Sign in to save reading progress.' });
  const percent = Number(req.body?.progressPercent);
  if (!Number.isInteger(percent) || percent < 0 || percent > 100) return res.status(400).json({ message: 'Progress must be an integer from 0 to 100.' });
  try {
    await db('chemistry_reading_progress','?on_conflict=user_id,lesson_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({lesson_id:req.params.lessonId,progress_percent:percent,completed_at:percent === 100 ? new Date().toISOString() : null,last_read_at:new Date().toISOString()})},token);
    res.status(204).end();
  } catch { res.status(400).json({ message: 'Reading progress could not be saved.' }); }
});
router.get('/compounds/:cid', async (req, res) => {
  const cid = Number(req.params.cid);
  if (!Number.isSafeInteger(cid) || cid < 1) return res.status(400).json({ message: 'Invalid PubChem CID.' });
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const window = compoundLookupWindows.get(key);
  if (window && window.expiresAt > now && window.count >= 40) { res.set('Retry-After','60'); return res.status(429).json({ message: 'Compound lookup limit reached. Try again shortly.' }); }
  if (!window || window.expiresAt <= now) compoundLookupWindows.set(key,{count:1,expiresAt:now+60000}); else window.count++;
  if (compoundLookupWindows.size > 10000) for (const [ip,item] of compoundLookupWindows) if(item.expiresAt<=now) compoundLookupWindows.delete(ip);
  try {
    let rows: Row[] = [];
    try { rows = await db<Row[]>('chemistry_compounds','?cid=eq.' + cid + '&select=*&limit=1'); } catch { /* PubChem remains available when the persistent cache is offline. */ }
    if (rows[0] && Date.now() - new Date(rows[0].fetched_at).getTime() < 30 * 86400000) return res.json(rows[0]);
    const response = await fetch('https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/' + cid + '/property/IUPACName,MolecularFormula,MolecularWeight,ConnectivitySMILES,InChI,InChIKey/JSON',{signal:AbortSignal.timeout(9000)});
    if (!response.ok) { if(response.status===429)res.set('Retry-After',response.headers.get('retry-after')||'5'); return res.status(response.status===404?404:503).json({message:'PubChem compound properties are unavailable.'}); }
    const payload = await response.json() as any;
    const p = payload?.PropertyTable?.Properties?.[0]; if (!p) return res.status(404).json({message:'PubChem returned no compound record.'});
    const record = { cid, preferred_name:String(p.IUPACName||''), molecular_formula:String(p.MolecularFormula||''), molecular_weight:Number(p.MolecularWeight||0)||null, iupac_name:String(p.IUPACName||''), canonical_smiles:String(p.ConnectivitySMILES||''), inchi:String(p.InChI||''), inchikey:String(p.InChIKey||''), fetched_at:new Date().toISOString(), raw_properties:p };
    await db('chemistry_compounds','?on_conflict=cid',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(record)}).catch(()=>undefined);
    res.set('Cache-Control','public, max-age=3600').json(record);
  } catch { res.status(503).json({message:'PubChem lookup is temporarily unavailable.'}); }
});

async function isAdminRequest(req: express.Request) {
  const token = userToken(req);
  if (!token) return false;
  try { const result = await db<boolean>('rpc/is_chemistry_learning_admin', '', { method: 'POST', body: '{}' }, token); return result === true; }
  catch { return false; }
}
router.get('/admin/lessons', async (req, res) => {
  if (!await isAdminRequest(req)) return res.status(403).json({ message: 'Verified administrator access required.' });
  try { res.json(await db('chemistry_lessons','?select=id,slug,title,summary,content_markdown,status,license,attribution,topic_id,updated_at&order=updated_at.desc&limit=30')); }
  catch { res.status(503).json({ message: 'Lesson review queue is unavailable.' }); }
});
router.patch('/admin/lessons/:id', async (req, res) => {
  if (!await isAdminRequest(req)) return res.status(403).json({ message: 'Verified administrator access required.' });
  const body = req.body;
  const allowed = ['title','summary','content_markdown','status','license','attribution','topic_id','reading_minutes'];
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(key => !allowed.includes(key))) return res.status(400).json({ message: 'Lesson update schema rejected.' });
  const update: Row = {};
  for (const key of ['title','summary','content_markdown','license','attribution','topic_id']) if (body[key] !== undefined) {
    if (typeof body[key] !== 'string' || body[key].length > (key === 'content_markdown' ? 90000 : 4000)) return res.status(400).json({ message: 'Invalid lesson field: ' + key });
    update[key] = body[key];
  }
  if (body.status !== undefined) {
    if (!['draft','review','published','archived'].includes(body.status)) return res.status(400).json({ message: 'Invalid publication status.' });
    update.status = body.status;
  }
  if (body.reading_minutes !== undefined) {
    if (!Number.isInteger(body.reading_minutes) || body.reading_minutes < 1 || body.reading_minutes > 240) return res.status(400).json({ message: 'Reading time must be between 1 and 240 minutes.' });
    update.reading_minutes = body.reading_minutes;
  }
  if (!Object.keys(update).length) return res.status(400).json({ message: 'No editable fields supplied.' });
  update.updated_at = new Date().toISOString();
  try {
    const rows = await db<Row[]>('chemistry_lessons','?id=eq.' + encodeURIComponent(req.params.id) + '&select=id,slug,title,summary,status,license,attribution,topic_id,updated_at',{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(update)});
    if (!rows[0]) return res.status(404).json({ message: 'Lesson not found.' });
    res.json(rows[0]);
  } catch { res.status(400).json({ message: 'Lesson update failed. Check the topic and field values.' }); }
});
router.post('/admin/import', async (req, res) => {
  if (!await isAdminRequest(req)) return res.status(403).json({ message: 'Verified administrator access required.' });
  if (importRunning) return res.status(409).json({ message: 'A chemistry content import is already running.' });
  res.status(202).json({ accepted: true, message: 'Import job accepted. Check import history for completion.' });
  void runChemistryImport().catch(error => console.error(JSON.stringify({ level: 'error', event: 'chemistry_import_failed', reason: error instanceof Error ? error.message : 'unknown' })));
});
router.get('/admin/imports', async (req, res) => {
  if (!await isAdminRequest(req)) return res.status(403).json({ message: 'Verified administrator access required.' });
  try { res.json(await db('chemistry_import_jobs','?select=*&order=created_at.desc&limit=50')); }
  catch { res.status(503).json({ message: 'Import history is unavailable.' }); }
});
export const chemistryLearningRouter = router;
