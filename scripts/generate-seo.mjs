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

const learningContent = JSON.parse(await readFile(path.join(root, 'content', 'learning-content.json'), 'utf8'));
const learningEsc = esc;
const learningCategory = (slug) => learningContent.categories.find((category) => category.slug === slug)?.name ?? 'Chemistry';

const learningDiagram = (article) => {
  const diagrams = {
    'atom-balance': '<figure class="equation"><svg viewBox="0 0 620 140" role="img" aria-label="Balanced water equation. Reactants and products each contain four hydrogen atoms and two oxygen atoms."><text x="110" y="25" text-anchor="middle">REACTANTS</text><text x="310" y="25" text-anchor="middle">COEFFICIENTS</text><text x="510" y="25" text-anchor="middle">PRODUCTS</text><rect x="20" y="40" width="180" height="75" rx="8"/><rect x="220" y="40" width="180" height="75" rx="8"/><rect x="420" y="40" width="180" height="75" rx="8"/><text x="110" y="70" text-anchor="middle">2 H₂ + O₂</text><text x="310" y="70" text-anchor="middle">2 : 1 : 2</text><text x="510" y="70" text-anchor="middle">2 H₂O</text><text x="110" y="95" text-anchor="middle">H: 4 · O: 2</text><text x="310" y="95" text-anchor="middle">Atoms conserved</text><text x="510" y="95" text-anchor="middle">H: 4 · O: 2</text></svg><figcaption>' + learningEsc(article.diagramCaption) + '</figcaption></figure>',
    'molar-mass': '<figure class="equation"><svg viewBox="0 0 620 150" role="img" aria-label="Water molar-mass contributions: hydrogen 2.016 and oxygen 15.999 grams per mole, total 18.015."><text x="20" y="24">H₂O contributions (g mol⁻¹)</text><text x="20" y="62">Hydrogen</text><rect x="140" y="44" width="36" height="22" rx="4"/><text x="188" y="62">2.016</text><text x="20" y="102">Oxygen</text><rect x="140" y="84" width="280" height="22" rx="4"/><text x="432" y="102">15.999</text><text x="20" y="140">Total</text><text x="140" y="140">18.015 g mol⁻¹</text></svg><figcaption>' + learningEsc(article.diagramCaption) + '</figcaption></figure>',
    'kinetics': '<figure class="equation"><svg viewBox="0 0 620 175" role="img" aria-label="Schematic first-order exponential decay; concentration halves at each equal half-life."><path d="M58 16 V140 H570 M58 25 C135 66 185 95 260 108 S420 130 555 136 M260 108 V140 M420 130 V140 M58 86 H260 M58 117 H420"/><text x="18" y="29">1.0</text><text x="18" y="90">0.5</text><text x="18" y="121">0.25</text><text x="260" y="160" text-anchor="middle">1 half-life</text><text x="420" y="160" text-anchor="middle">2 half-lives</text><text x="65" y="14">[A]/[A]₀</text></svg><figcaption>' + learningEsc(article.diagramCaption) + '</figcaption></figure>'
  };
  return diagrams[article.diagram] ?? '';
};

const learningArticleHtml = (article) => {
  const canonical = `${SEO_SITE_URL}/learn/${article.slug}/`;
  const diagram = learningDiagram(article);
  const sections = article.sections.map((section) => {
    const paragraphs = (section.paragraphs ?? []).map((paragraph) => `<p>${learningEsc(paragraph)}</p>`).join('');
    const equation = section.equation ? `<figure class="equation"><div>${learningEsc(section.equation)}</div>${section.equationCaption ? `<figcaption>${learningEsc(section.equationCaption)}</figcaption>` : ''}</figure>` : '';
    const steps = section.steps ? `<ol>${section.steps.map((step) => `<li>${learningEsc(step)}</li>`).join('')}</ol>` : '';
    const mistakes = section.mistakes ? `<ul>${section.mistakes.map((item) => `<li>${learningEsc(item)}</li>`).join('')}</ul>` : '';
    const example = section.example ? `<aside><h3>Worked example</h3><p><strong>Given:</strong> ${learningEsc(section.example.given)}</p><p><strong>Result:</strong> ${learningEsc(section.example.result)}</p><p>${learningEsc(section.example.explanation)}</p></aside>` : '';
    return `<section><h2>${learningEsc(section.heading)}</h2>${paragraphs}${equation}${steps}${example}${mistakes}</section>`;
  }).join('');
  const references = article.references.map((reference) => `<li><a href="${learningEsc(reference.url)}" target="_blank" rel="noopener noreferrer">${learningEsc(reference.title)}</a> — ${learningEsc(reference.publisher)}</li>`).join('');
  const structured = JSON.stringify({ '@context':'https://schema.org', '@type':'Article', headline:article.title, description:article.summary, dateModified:article.updated, author:{'@type':'Organization',name:article.author}, publisher:{'@type':'Organization',name:'Hashee Lab'}, mainEntityOfPage:canonical, inLanguage:'en' }).replace(/</g,'\\u003c');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${learningEsc(article.title)} | Hashee Lab</title><meta name="description" content="${learningEsc(article.summary)}"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${canonical}"><meta property="og:type" content="article"><meta property="og:site_name" content="Hashee Lab"><meta property="og:title" content="${learningEsc(article.title)}"><meta property="og:description" content="${learningEsc(article.summary)}"><meta property="og:url" content="${canonical}"><meta name="twitter:card" content="summary"><meta name="twitter:title" content="${learningEsc(article.title)}"><meta name="twitter:description" content="${learningEsc(article.summary)}"><link rel="icon" href="/hashee-favicon.svg"><link rel="stylesheet" href="/seo.css"><script type="application/ld+json">${structured}</script></head><body><a class="skip" href="#main">Skip to content</a><header class="site-header"><a class="brand" href="/"><img src="/hashee-favicon.svg" width="32" height="32" alt=""><span>Hashee Lab</span></a><nav><a href="/">Home</a> / <a href="/learn/">Learning Centre</a> / <span>${learningEsc(learningCategory(article.category))}</span></nav></header><main id="main"><article class="article"><p class="eyebrow">SCIENTIFIC LEARNING · ${learningEsc(learningCategory(article.category).toUpperCase())}</p><h1>${learningEsc(article.title)}</h1><p class="intro">${learningEsc(article.summary)}</p><p>By ${learningEsc(article.author)} · ${learningEsc(article.readTime)} · Updated ${learningEsc(article.updated)}</p><aside><strong>Editorial status:</strong> ${learningEsc(article.reviewStatus)}</aside>${diagram}${sections}<section><h2>Apply the concept</h2><p>Use the relevant Hashee Lab workspace to apply the method to your own inputs.</p><p><a class="cta" href="${learningEsc(article.toolPath)}">${learningEsc(article.toolLabel)} →</a></p></section><section><h2>References and further reading</h2><ol>${references}</ol></section><section><h2>Authorship and review</h2><p>Author: ${learningEsc(article.author)}.</p><p>Scientific review: ${learningEsc(article.reviewer ?? 'Not yet assigned. Independent subject-matter review is pending.')}</p></section><p><a href="/learn/">Back to the Learning Centre</a></p></article></main><footer><a href="/">Hashee Lab</a><span>Interactive chemistry tools and scientific learning</span></footer></body></html>`;
};
const learningIndex = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Chemistry Learning Centre | Hashee Lab</title><meta name="description" content="Browse chemistry tutorials, scientific principles, equations, worked examples, and practical applications across nine subject areas."><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="' + SEO_SITE_URL + '/learn/"><meta property="og:type" content="website"><meta property="og:title" content="Chemistry Learning Centre | Hashee Lab"><meta property="og:description" content="Chemistry tutorials, worked examples, equations, and practical applications."><meta property="og:url" content="' + SEO_SITE_URL + '/learn/"><link rel="stylesheet" href="/seo.css"><style>.learn-controls{display:flex;gap:12px;flex-wrap:wrap;margin:22px 0}.learn-controls input,.learn-controls select{padding:12px;border:1px solid #647064;border-radius:6px;background:#171b17;color:#e7ece6;min-width:220px}.learn-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;padding:0;list-style:none}.learn-list li{padding:16px;border:1px solid #394339;border-radius:8px}.learn-list a{font-weight:700}.learn-list p{line-height:1.65;color:#aeb9ad}</style></head><body><header class="site-header"><a class="brand" href="/">Hashee Lab</a><nav><a href="/">Home</a> / Learning Centre</nav></header><main id="main"><article class="article"><p class="eyebrow">HASHEE LAB · SCIENTIFIC LEARNING</p><h1>Learn the chemistry behind the calculation.</h1><p class="intro">Evidence-led explanations, worked examples, equations, and practical workflows across nine chemistry subjects.</p><p>Every lesson is designed to explain the underlying science independently, with equations, worked examples, limitations, references, and links to relevant tools.</p><h2>Find a lesson</h2><div class="learn-controls"><label>Search lessons <input id="learn-search" type="search" placeholder="Search concepts and equations"></label><label>Subject <select id="learn-category"><option value="all">All subjects</option>' + learningContent.categories.map((category) => '<option value="' + learningEsc(category.slug) + '">' + learningEsc(category.name) + '</option>').join('') + '</select></label></div><h2>Published lessons</h2><ul class="learn-list" id="learn-list">' + learningContent.articles.map((article) => '<li data-categories="' + learningEsc(learningContent.categories.filter((category) => category.articleSlugs.includes(article.slug)).map((category) => category.slug).join(' ')) + '" data-search="' + learningEsc((article.title + ' ' + article.summary + ' ' + article.sections.map((section) => section.heading).join(' ')).toLowerCase()) + '"><a href="/learn/' + article.slug + '/">' + learningEsc(article.title) + '</a><p>' + learningEsc(article.summary) + '</p><small>' + learningEsc(learningCategory(article.category)) + ' · ' + learningEsc(article.readTime) + '</small></li>').join('') + '</ul><p id="learn-empty" hidden>No matching lessons. Try another phrase or subject.</p><h2>Subject areas</h2><ul>' + learningContent.categories.map((category) => '<li><strong>' + learningEsc(category.name) + '</strong> — ' + learningEsc(category.description) + (category.articleSlugs.length ? '' : ' (planned topic)') + '</li>').join('') + '</ul></article></main><footer><a href="/">Hashee Lab</a></footer><script>const q=document.getElementById("learn-search"),c=document.getElementById("learn-category"),items=[...document.querySelectorAll("#learn-list li")],empty=document.getElementById("learn-empty");function filterLessons(){let shown=0;for(const item of items){const ok=(c.value==="all"||item.dataset.categories.split(" ").includes(c.value))&&item.dataset.search.includes(q.value.trim().toLowerCase());item.hidden=!ok;if(ok)shown++;}empty.hidden=shown!==0;}q.addEventListener("input",filterLessons);c.addEventListener("change",filterLessons);</script></body></html>';
await mkdir(path.join(dist, 'learn'), { recursive: true });
await writeFile(path.join(dist, 'learn', 'index.html'), learningIndex, 'utf8');
for (const article of learningContent.articles) {
  const dir = path.join(dist, 'learn', article.slug);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'index.html'), learningArticleHtml(article), 'utf8');
}

const urls = [
  { loc: SEO_SITE_URL + '/', changefreq: 'weekly', priority: '1.0' },
  { loc: SEO_SITE_URL + '/learn/', changefreq: 'weekly', priority: '0.8' },
  ...learningContent.articles.map((article) => ({ loc: `${SEO_SITE_URL}/learn/${article.slug}/`, changefreq: 'monthly', priority: '0.8' })),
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
  { path: '/feedback', title: 'Private Beta Feedback | Hashee Lab', description: 'Submit feedback to the controlled Hashee Lab beta team.' },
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
