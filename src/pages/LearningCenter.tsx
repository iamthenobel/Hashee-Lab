import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock3, Search, FlaskConical } from 'lucide-react';
import learningContent from '../../content/learning-content.json';

type Category = { slug: string; name: string; description: string; articleSlugs: string[] };
type Section = { heading: string; paragraphs?: string[]; steps?: string[]; equation?: string; equationCaption?: string; example?: { given: string; result: string; explanation: string }; mistakes?: string[] };
type Article = { diagram: string; diagramCaption: string; slug: string; title: string; category: string; summary: string; readTime: string; author: string; reviewStatus: string; reviewer: string | null; updated: string; toolPath: string; toolLabel: string; sections: Section[]; references: Array<{ title: string; publisher: string; url: string }> };


function LearningDiagram({ kind, caption }: { kind: string; caption: string }) {
  return <figure className="learning-diagram">
    {kind === 'atom-balance' && <svg viewBox="0 0 620 150" role="img" aria-label="Balanced water formation equation. Reactants and products each contain four hydrogen atoms and two oxygen atoms."><text x="110" y="28" textAnchor="middle">REACTANTS</text><text x="310" y="28" textAnchor="middle">BALANCED</text><text x="510" y="28" textAnchor="middle">PRODUCTS</text><rect x="20" y="42" width="180" height="72" rx="8"/><rect x="220" y="42" width="180" height="72" rx="8"/><rect x="420" y="42" width="180" height="72" rx="8"/><text x="110" y="72" textAnchor="middle">2 H₂ + O₂</text><text x="310" y="72" textAnchor="middle">2 : 1 : 2</text><text x="510" y="72" textAnchor="middle">2 H₂O</text><text x="110" y="96" textAnchor="middle">H: 4 · O: 2</text><text x="310" y="96" textAnchor="middle">Atoms conserved</text><text x="510" y="96" textAnchor="middle">H: 4 · O: 2</text></svg>}
    {kind === 'molar-mass' && <svg viewBox="0 0 620 170" role="img" aria-label="Molar mass contributions for water: hydrogen contributes 2.016 grams per mole and oxygen contributes 15.999 grams per mole, total 18.015 grams per mole."><text x="24" y="24">H₂O molar-mass contributions (g mol⁻¹)</text><text x="24" y="62">Hydrogen</text><rect x="145" y="44" width="35" height="24" rx="4"/><text x="190" y="62">2.016</text><text x="24" y="104">Oxygen</text><rect x="145" y="86" width="280" height="24" rx="4"/><text x="435" y="104">15.999</text><path d="M145 126 H510" /><text x="24" y="153">Total</text><text x="145" y="153">18.015 g mol⁻¹</text></svg>}
    {kind === 'kinetics' && <svg viewBox="0 0 620 190" role="img" aria-label="Schematic exponential concentration decay with half-life intervals marked at one and two half-lives."><path d="M58 18 V148 H570" /><path d="M58 25 C135 66 185 95 260 108 S420 136 555 143" /><path d="M260 108 V148 M420 136 V148" /><path d="M58 86 H260 M58 117 H420" /><text x="18" y="29">1.0</text><text x="18" y="90">0.5</text><text x="18" y="121">0.25</text><text x="260" y="169" textAnchor="middle">1 half-life</text><text x="420" y="169" textAnchor="middle">2 half-lives</text><text x="314" y="188" textAnchor="middle">Elapsed time (schematic)</text><text x="65" y="15">[A]/[A]₀</text></svg>}
    <figcaption>{caption}</figcaption>
  </figure>;
}

export function LearningCenter() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const articles = learningContent.articles as Article[];
  const categories = learningContent.categories as Category[];
  const filtered = useMemo(() => articles.filter((article) => {
    const matchesCategory = category === 'all' || Boolean(categories.find((item) => item.slug === category)?.articleSlugs.includes(article.slug));
    const haystack = [article.title, article.summary, article.category, ...article.sections.map((section) => section.heading)].join(' ').toLowerCase();
    return matchesCategory && haystack.includes(query.trim().toLowerCase());
  }), [articles, category, query]);
  return <div className="learning-page">
    <header className="learning-hero"><p className="learning-eyebrow">HASHEE LAB · SCIENTIFIC LEARNING</p><h1>Learn the chemistry behind the calculation.</h1><p>Evidence-led explanations, worked examples, equations, and practical workflows. Each lesson stands on its own and links to a relevant scientific tool when useful.</p>
      <label className="learning-search"><Search size={18}/><span className="sr-only">Search educational articles</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search topics, equations, and concepts…" /></label>
    </header>
    <section className="learning-section"><div className="learning-section-heading"><div><span className="learning-eyebrow">BROWSE BY SUBJECT</span><h2>Knowledge areas</h2></div></div>
      <div className="learning-category-grid">
        <button className={category === 'all' ? 'learning-category active' : 'learning-category'} onClick={() => setCategory('all')}><span>All subjects</span><small>{articles.length} published lessons</small></button>
        {categories.map((item) => <button key={item.slug} className={category === item.slug ? 'learning-category active' : 'learning-category'} onClick={() => setCategory(item.slug)}><span>{item.name}</span><small>{item.articleSlugs.length ? `${item.articleSlugs.length} lesson${item.articleSlugs.length === 1 ? '' : 's'}` : 'Planned topic'}</small></button>)}
      </div>
    </section>
    <section className="learning-section"><div className="learning-section-heading"><div><span className="learning-eyebrow">EDITORIALLY CURATED</span><h2>{category === 'all' ? 'Latest lessons' : categories.find((item) => item.slug === category)?.name}</h2></div><span className="learning-count">{filtered.length} {filtered.length === 1 ? 'lesson' : 'lessons'}</span></div>
      {filtered.length ? <div className="learning-article-grid">{filtered.map((article) => <article className="learning-card" key={article.slug}><div className="learning-card-meta"><span>{categories.find((item) => item.slug === article.category)?.name}</span><span><Clock3 size={13}/> {article.readTime}</span></div><h3><Link to={`/learn/${article.slug}`}>{article.title}</Link></h3><p>{article.summary}</p><Link className="learning-read-link" to={`/learn/${article.slug}`}>Read lesson <ArrowRight size={15}/></Link></article>)}</div> : <div className="learning-empty"><BookOpen size={22}/><h3>{query ? 'No matching lessons' : 'Content is being developed'}</h3><p>{query ? 'Try another search phrase or select a different subject.' : 'This subject is part of the editorial roadmap. Lessons will be published after scientific and source review.'}</p><button className="learning-reset" onClick={() => {setCategory('all');setQuery('');}}>Show all lessons</button></div>}
    </section>
    <footer className="learning-footer"><FlaskConical size={16}/><span>Scientific content is educational. Check source data, model assumptions, units, and experimental context before applying results.</span></footer>
  </div>;
}

export function LearningArticle() {
  const { slug } = useParams();
  const article = (learningContent.articles as Article[]).find((item) => item.slug === slug);
  const categories = learningContent.categories as Category[];
  if (!article) return <main className="learning-article-page"><h1>Lesson not found</h1><p>This educational resource may have moved.</p><Link to="/learn">Browse the learning centre</Link></main>;
  const categoryName = categories.find((item) => item.slug === article.category)?.name ?? 'Chemistry';
  return <main className="learning-article-page">
    <nav className="learning-breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/learn">Learning Centre</Link><span>/</span><span>{categoryName}</span></nav>
    <article className="learning-prose">
      <header className="learning-article-header"><span className="learning-eyebrow">{categoryName.toUpperCase()}</span><h1>{article.title}</h1><p className="learning-article-summary">{article.summary}</p><div className="learning-byline"><span>By {article.author}</span><span><Clock3 size={14}/> {article.readTime}</span><span>Updated {article.updated}</span></div></header>
      <div className="learning-review-note"><strong>Editorial status</strong><span>{article.reviewStatus}</span></div><LearningDiagram kind={article.diagram} caption={article.diagramCaption} />
      {article.sections.map((section, index) => <section className="learning-content-section" key={section.heading}><h2>{section.heading}</h2>{section.paragraphs?.map((paragraph, i) => <p key={i}>{paragraph}</p>)}{section.equation && <figure className="learning-equation"><div>{section.equation}</div>{section.equationCaption && <figcaption>{section.equationCaption}</figcaption>}</figure>}{section.steps && <ol className="learning-steps">{section.steps.map((step, i) => <li key={i}>{step}</li>)}</ol>}{section.example && <aside className="learning-example"><span className="learning-eyebrow">WORKED EXAMPLE</span><dl><dt>Given</dt><dd>{section.example.given}</dd><dt>Result</dt><dd>{section.example.result}</dd><dt>Why it works</dt><dd>{section.example.explanation}</dd></dl></aside>}{section.mistakes && <ul className="learning-mistakes">{section.mistakes.map((mistake, i) => <li key={i}>{mistake}</li>)}</ul>}</section>)}
      <section className="learning-tool-callout"><div><span className="learning-eyebrow">APPLY THE CONCEPT</span><h2>Continue with the interactive tool</h2><p>The lesson explains the underlying method; the workspace lets you apply it to your own inputs.</p></div><Link to={article.toolPath}>{article.toolLabel} <ArrowRight size={16}/></Link></section>
      <section className="learning-references"><h2>References and further reading</h2><ol>{article.references.map((reference, i) => <li key={i}><a href={reference.url} target="_blank" rel="noopener noreferrer">{reference.title}</a><span>{reference.publisher}</span></li>)}</ol></section>
      <section className="learning-author"><h2>Authorship and review</h2><p><strong>Author:</strong> {article.author}</p><p><strong>Scientific review:</strong> {article.reviewer ?? 'Not yet assigned. Independent subject-matter review is pending.'}</p><p><strong>Last editorial update:</strong> {article.updated}</p></section>
      <Link className="learning-back-link" to="/learn">← Back to the Learning Centre</Link>
    </article>
  </main>;
}
