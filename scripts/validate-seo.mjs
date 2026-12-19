import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEO_SITE_URL, SEO_PAGES } from './seo-pages.mjs';
import { PUBLIC_APP_ROUTES } from './app-routes.mjs';
const learningContent = JSON.parse(await readFile(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'content', 'learning-content.json'), 'utf8'));

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

const sitemap = await readFile(path.join(dist, 'sitemap.xml'), 'utf8');
const robots = await readFile(path.join(dist, 'robots.txt'), 'utf8');
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const seenTitles = new Set();
const seenDescriptions = new Set();
check(sitemap.startsWith('<?xml version="1.0"'), 'sitemap.xml must have an XML declaration');
check(sitemap.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'), 'sitemap.xml must use the standard sitemap namespace');
check(new Set(sitemapUrls).size === sitemapUrls.length, 'sitemap.xml contains duplicate canonical URLs');
check(sitemapUrls.includes(SEO_SITE_URL + '/'), 'sitemap.xml is missing the homepage');
check(robots.includes(`Sitemap: ${SEO_SITE_URL}/sitemap.xml`), 'robots.txt must reference the canonical sitemap');
check(!/Disallow:\s*\/(login|signup|profile|settings|ai-chat)/i.test(robots), 'robots.txt must allow crawlers to read noindex directives on private routes');

for (const page of SEO_PAGES) {
  const url = `${SEO_SITE_URL}/tools/${page.slug}/`;
  const file = path.join(dist, 'tools', page.slug, 'index.html');
  let html;
  try { html = await readFile(file, 'utf8'); } catch { failures.push(`Missing prerendered page: ${page.slug}`); continue; }
    const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1];
  const description = html.match(/<meta name="description" content="([^"]*)"/i)?.[1];
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/i)?.[1];
    const h1Count = (html.match(/<h1\b/gi) ?? []).length;
  const jsonLdText = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i)?.[1];
  check(Boolean(title), `${page.slug}: missing title`);
  check(!seenTitles.has(title), `${page.slug}: duplicate title`);
  seenTitles.add(title);
  check(Boolean(description), `${page.slug}: missing meta description`);
  check(!seenDescriptions.has(description), `${page.slug}: duplicate meta description`);
  seenDescriptions.add(description);
  check(canonical === url, `${page.slug}: canonical URL mismatch`);
  check(h1Count === 1, `${page.slug}: expected exactly one H1`);
  check(Boolean(html.match(/<main\b/i)) && Boolean(html.match(/<article\b/i)), `${page.slug}: missing semantic main/article landmarks`);
  check(html.includes('property="og:title"') && html.includes('property="og:description"') && html.includes('property="og:url"'), `${page.slug}: incomplete Open Graph metadata`);
  check(html.includes('name="twitter:card"'), `${page.slug}: missing Twitter card metadata`);
  check(sitemapUrls.includes(url), `${page.slug}: canonical landing page missing from sitemap`);
  try {
    const data = JSON.parse(jsonLdText ?? '');
    check(data['@context'] === 'https://schema.org', `${page.slug}: JSON-LD context invalid`);
    check(data['@graph']?.some((node) => node['@type'] === 'WebPage'), `${page.slug}: WebPage JSON-LD missing`);
    check(data['@graph']?.some((node) => node['@type'] === 'BreadcrumbList'), `${page.slug}: BreadcrumbList JSON-LD missing`);
  } catch { failures.push(`${page.slug}: JSON-LD is not valid JSON`); }
}



for (const route of PUBLIC_APP_ROUTES) {
  const url = `${SEO_SITE_URL}${route.path}`;
  const file = path.join(dist, `${route.path.slice(1)}.html`);
  try {
    const html = await readFile(file, 'utf8');
    const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1];
    const description = html.match(/<meta name="description" content="([^"]*)"/i)?.[1];
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/i)?.[1];
    const h1Count = (html.match(/<h1\b/gi) ?? []).length;
    check(title === route.title, `${route.path}: route title mismatch`);
    check(!seenTitles.has(title), `${route.path}: duplicate title`);
    seenTitles.add(title);
    check(description === route.description, `${route.path}: route description mismatch`);
    check(!seenDescriptions.has(description), `${route.path}: duplicate description`);
    seenDescriptions.add(description);
    check(canonical === url, `${route.path}: route canonical mismatch`);
    check(h1Count === 1, `${route.path}: expected exactly one H1`);
    check(/<meta name="robots" content="index,follow/i.test(html), `${route.path}: public route must be indexable`);
    check(sitemapUrls.includes(url), `${route.path}: public app route missing from sitemap`);
  } catch { failures.push(`${route.path}: missing prerendered public route shell`); }
}

for (const route of ['/login', '/signup', '/onboarding', '/auth/callback', '/profile', '/settings', '/ai-chat', '/analytics', '/feedback']) {
  const file = path.join(dist, `${route.slice(1)}.html`);
  try {
    const html = await readFile(file, 'utf8');
    check(/<meta name="robots" content="noindex,nofollow"/i.test(html), `${route}: initial HTML must carry noindex`);
  } catch { failures.push(`${route}: missing noindex route shell`); }
}

const categorySlugs = new Set(learningContent.categories.map((category) => category.slug));
check(learningContent.categories.length === 9, 'Expected all nine educational categories');
check(new Set(learningContent.articles.map((article) => article.slug)).size === learningContent.articles.length, 'Learning article slugs must be unique');
for (const article of learningContent.articles) {
  check(categorySlugs.has(article.category), article.slug + ': category is not defined');
  check(Boolean(article.toolPath && article.toolPath.startsWith('/')), article.slug + ': tool path must be internal');
  check(article.references.length > 0, article.slug + ': at least one reference is required');
}
const learningIndex = await readFile(path.join(dist, 'learn', 'index.html'), 'utf8').catch(() => '');
check(learningIndex.includes('<h1>Learn the chemistry behind the calculation.</h1>'), 'Learning Centre index is missing its H1');
check(learningIndex.includes('Published lessons'), 'Learning Centre index is missing published lessons');
const learningUrls = [SEO_SITE_URL + '/learn/', ...learningContent.articles.map((article) => `${SEO_SITE_URL}/learn/${article.slug}/`)];
for (const article of learningContent.articles) {
  const file = path.join(dist, 'learn', article.slug, 'index.html');
  const html = await readFile(file, 'utf8').catch(() => '');
  check(Boolean(html), `Missing prerendered learning article: ${article.slug}`);
  check(html.split('<h1').length - 1 === 1, `${article.slug}: expected exactly one H1`);
  check(html.includes(`<link rel="canonical" href="${SEO_SITE_URL}/learn/${article.slug}/">`), `${article.slug}: canonical mismatch`);
  check(html.includes('application/ld+json') && html.includes('"@type":"Article"'), `${article.slug}: Article structured data missing`);
  check(html.includes(article.toolPath), `${article.slug}: related tool link missing`);
  check(html.includes('References and further reading'), `${article.slug}: references section missing`);
  check(sitemapUrls.includes(`${SEO_SITE_URL}/learn/${article.slug}/`), `${article.slug}: missing from sitemap`);
}
check(sitemapUrls.includes(SEO_SITE_URL + '/learn/'), 'Learning Centre missing from sitemap');
const allowed = new Set([SEO_SITE_URL + '/', ...learningUrls, ...SEO_PAGES.map((page) => `${SEO_SITE_URL}/tools/${page.slug}/`), ...PUBLIC_APP_ROUTES.map((route) => `${SEO_SITE_URL}${route.path}`)]);
for (const url of sitemapUrls) check(allowed.has(url), `Sitemap includes a non-approved or non-canonical URL: ${url}`);
if (failures.length) {
  console.error('SEO validation failed:\n' + failures.map((failure) => `- ${failure}`).join('\n'));
  process.exitCode = 1;
} else {
  console.log(`SEO validation passed: ${SEO_PAGES.length} tool landing pages, ${learningContent.articles.length} educational articles, canonical URLs, structured data, and sitemap.`);
}
