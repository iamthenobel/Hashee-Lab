import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEO_SITE_URL, SEO_PAGES } from './seo-pages.mjs';
import { PUBLIC_APP_ROUTES } from './app-routes.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const appShell = await readFile(path.join(dist, 'index.html'), 'utf8');
const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const jsonLd = (page) => ({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebPage', '@id': `${SEO_SITE_URL}/tools/${page.slug}/#webpage`, url: `${SEO_SITE_URL}/tools/${page.slug}/`, name: page.title, description: page.description, isPartOf: { '@id': `${SEO_SITE_URL}/#website` }, breadcrumb: { '@id': `${SEO_SITE_URL}/tools/${page.slug}/#breadcrumb` }, inLanguage: 'en' },
    { '@type': 'BreadcrumbList', '@id': `${SEO_SITE_URL}/tools/${page.slug}/#breadcrumb`, itemListElement: [ { '@type': 'ListItem', position: 1, name: 'Home', item: SEO_SITE_URL + '/' }, { '@type': 'ListItem', position: 2, name: 'Tools', item: SEO_SITE_URL + '/#tools' }, { '@type': 'ListItem', position: 3, name: page.h1, item: `${SEO_SITE_URL}/tools/${page.slug}/` } ] }
  ]
});
const html = (page) => {
  const canonical = `${SEO_SITE_URL}/tools/${page.slug}/`;
  const structured = JSON.stringify(jsonLd(page)).replace(/</g, '\\u003c');
  const sections = page.sections.map(([heading, body]) => `<section><h2>${esc(heading)}</h2><p>${esc(body)}</p></section>`).join('');
  const steps = page.steps.map((step) => `<li>${esc(step)}</li>`).join('');
  const faq = page.faq.map(([question, answer]) => `<details><summary>${esc(question)}</summary><p>${esc(answer)}</p></details>`).join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#111411"><title>${esc(page.title)}</title><meta name="description" content="${esc(page.description)}"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${canonical}"><meta property="og:type" content="article"><meta property="og:site_name" content="Hashee Lab"><meta property="og:title" content="${esc(page.title)}"><meta property="og:description" content="${esc(page.description)}"><meta property="og:url" content="${canonical}"><meta name="twitter:card" content="summary"><meta name="twitter:title" content="${esc(page.title)}"><meta name="twitter:description" content="${esc(page.description)}"><link rel="icon" type="image/svg+xml" href="/hashee-favicon.svg"><link rel="stylesheet" href="/seo.css"><script type="application/ld+json">${structured}</script></head>
<body><a class="skip" href="#main">Skip to content</a><header class="site-header"><a class="brand" href="/" aria-label="Hashee Lab home"><img src="/hashee-favicon.svg" width="32" height="32" alt="Hashee Lab logo"><span>Hashee Lab</span></a><nav aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/#tools">Tools</a><span aria-hidden="true">/</span><span aria-current="page">${esc(page.h1)}</span></nav></header><main id="main"><article class="article"><p class="eyebrow">CHEMISTRY WORKBENCH · LEARNING GUIDE</p><h1>${esc(page.h1)}</h1><p class="intro">${esc(page.intro)}</p><div class="callout"><p>Use this guide to understand the underlying chemistry, assumptions, and interpretation limits before applying a calculation or analysis.</p><a class="cta" href="${esc(page.tool)}">${esc(page.cta)} <span aria-hidden="true">→</span></a></div>${sections}<section><h2>A reliable workflow</h2><ol>${steps}</ol></section><section><h2>Frequently asked questions</h2>${faq}</section><p class="disclaimer">Scientific note: results depend on correct inputs, applicable models, and stated experimental conditions. This educational guide does not replace validation against primary data or authoritative references.</p><p><a href="/#tools">Explore all Hashee Lab tools</a></p></article></main><footer><a href="/">Hashee Lab</a><span>Interactive chemistry tools and scientific references</span><a href="/privacy">Privacy</a><a href="/terms">Terms</a></footer></body></html>`;
};
for (const page of SEO_PAGES) {
  const dir = path.join(dist, 'tools', page.slug);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'index.html'), html(page), 'utf8');
}
const urls = [
  { loc: SEO_SITE_URL + '/', changefreq: 'weekly', priority: '1.0' },
  ...SEO_PAGES.map((page) => ({ loc: `${SEO_SITE_URL}/tools/${page.slug}/`, changefreq: 'monthly', priority: '0.8' })),
  ...PUBLIC_APP_ROUTES.map((route) => ({ loc: `${SEO_SITE_URL}${route.path}`, changefreq: 'monthly', priority: '0.6' }))
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((url) => `  <url><loc>${url.loc}</loc><changefreq>${url.changefreq}</changefreq><priority>${url.priority}</priority></url>`).join('\n')}\n</urlset>\n`;
await writeFile(path.join(dist, 'sitemap.xml'), sitemap, 'utf8');


for (const route of PUBLIC_APP_ROUTES) {
  const canonical = `${SEO_SITE_URL}${route.path}`;
  const structured = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: route.title,
    description: route.description,
    url: canonical,
    isPartOf: { '@type': 'WebSite', name: 'Hashee Lab', url: SEO_SITE_URL }
  }).replace(/</g, '\\u003c');
  const related = route.guide
    ? `<p class="route-guide"><a href="${esc(route.guide)}">Read the related chemistry guide</a></p>`
    : '';
  const routeMain = `<main id="main-content" class="seo-home-fallback"><p class="eyebrow">HASHEE LAB · CHEMISTRY WORKSPACE</p><h1>${esc(route.heading)}</h1><p>${esc(route.intro)}</p>${related}<p><a href="/">Return to Hashee Lab home</a></p></main>`;
  const routeHtml = appShell
    .replace(/<title>.*?<\/title>/i, `<title>${esc(route.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"/i, `<meta name="description" content="${esc(route.description)}"`)
    .replace(/<meta name="robots" content="[^"]*"/i, '<meta name="robots" content="index,follow,max-image-preview:large"')
    .replace(/<link rel="canonical" href="[^"]*"/i, `<link rel="canonical" href="${canonical}"`)
    .replace(/<meta property="og:title" content="[^"]*"/i, `<meta property="og:title" content="${esc(route.title)}"`)
    .replace(/<meta property="og:description" content="[^"]*"/i, `<meta property="og:description" content="${esc(route.description)}"`)
    .replace(/<meta property="og:url" content="[^"]*"/i, `<meta property="og:url" content="${canonical}"`)
    .replace(/<meta name="twitter:title" content="[^"]*"/i, `<meta name="twitter:title" content="${esc(route.title)}"`)
    .replace(/<meta name="twitter:description" content="[^"]*"/i, `<meta name="twitter:description" content="${esc(route.description)}"`)
    .replace(/<main id="main-content" class="seo-home-fallback">[\s\S]*?<\/main>/i, routeMain)
    .replace('</head>', `<script type="application/ld+json">${structured}</script></head>`);
  const file = path.join(dist, `${route.path.slice(1)}.html`);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, routeHtml, 'utf8');
}

const privateRoutes = [
  { path: '/login', title: 'Sign In | Hashee Lab', description: 'Sign in to your Hashee Lab account.' },
  { path: '/signup', title: 'Create Account | Hashee Lab', description: 'Create a Hashee Lab account.' },
  { path: '/onboarding', title: 'Account Setup | Hashee Lab', description: 'Complete your Hashee Lab account setup.' },
  { path: '/auth/callback', title: 'Authentication | Hashee Lab', description: 'Complete account authentication.' },
  { path: '/profile', title: 'Your Profile | Hashee Lab', description: 'Manage your Hashee Lab profile.' },
  { path: '/settings', title: 'Account Settings | Hashee Lab', description: 'Manage your Hashee Lab account settings.' },
  { path: '/analytics', title: 'Private Analytics Dashboard | Hashee Lab', description: 'Restricted product analytics and operational monitoring dashboard.' },
  { path: '/ai-chat', title: 'AI Chat Room | Hashee Lab', description: 'Private AI-assisted chemistry conversations in Hashee Lab.' }
];
for (const route of privateRoutes) {
  const canonical = `${SEO_SITE_URL}${route.path}`;
  const privateHtml = appShell
    .replace(/<title>.*?<\/title>/i, `<title>${esc(route.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"/i, `<meta name="description" content="${esc(route.description)}"`)
    .replace(/<meta name="robots" content="[^"]*"/i, '<meta name="robots" content="noindex,nofollow"')
    .replace(/<link rel="canonical" href="[^"]*"/i, `<link rel="canonical" href="${canonical}"`)
    .replace(/<meta property="og:title" content="[^"]*"/i, `<meta property="og:title" content="${esc(route.title)}"`)
    .replace(/<meta property="og:description" content="[^"]*"/i, `<meta property="og:description" content="${esc(route.description)}"`)
    .replace(/<meta property="og:url" content="[^"]*"/i, `<meta property="og:url" content="${canonical}"`)
    .replace(/<meta name="twitter:title" content="[^"]*"/i, `<meta name="twitter:title" content="${esc(route.title)}"`)
    .replace(/<meta name="twitter:description" content="[^"]*"/i, `<meta name="twitter:description" content="${esc(route.description)}"`);
  const file = path.join(dist, `${route.path.slice(1)}.html`);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, privateHtml, 'utf8');
}

console.log(`Generated ${SEO_PAGES.length} SEO landing pages, ${PUBLIC_APP_ROUTES.length} public app route shells, ${privateRoutes.length} noindex route shells, and sitemap.xml`);
