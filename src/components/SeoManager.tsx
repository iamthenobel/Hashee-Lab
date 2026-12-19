import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import learningContent from '../../content/learning-content.json';

const SITE_URL = 'https://lab.hashee.space';

const routes: Record<string, { title: string; description: string; indexable?: boolean }> = {
  '/learn': { title: 'Chemistry Learning Centre | Hashee Lab', description: 'Browse chemistry tutorials, scientific principles, equations, worked examples, and practical applications across nine subject areas.' },
  '/': { title: 'Hashee Lab | Interactive Chemistry Tools & Calculators', description: 'Explore chemistry tools, molecular formula calculations, reaction analysis, thermodynamics, spectroscopy, and molecular visualization.' },
  '/periodic-table': { title: 'Interactive Periodic Table | Hashee Lab', description: 'Explore the chemical elements, atomic numbers, periodic groups, and selected physical and chemical properties.' },
  '/compounds': { title: 'Compound Explorer | Hashee Lab', description: 'Search chemical compounds and inspect formulas, identifiers, and available reference information.' },
  '/visualizer': { title: 'Molecular Visualizer Workspace | Hashee Lab', description: 'Explore molecular connectivity and available two-dimensional and three-dimensional structure representations.' },
  '/formula': { title: 'Chemical Formula Calculator | Hashee Lab', description: 'Inspect chemical formula composition and calculate molar mass from elemental atomic weights.' },
  '/analytical-calculator': { title: 'Analytical Chemistry Calculator | Hashee Lab', description: 'Work with analytical chemistry quantities, measurements, units, and calculation workflows.' },
  '/symmetry': { title: 'Molecular Symmetry Calculator | Hashee Lab', description: 'Explore symmetry concepts and molecular point-group analysis in the Hashee Lab workspace.' },
  '/spectroscopy': { title: 'Spectroscopy Studio | Hashee Lab', description: 'Inspect spectroscopy data and explore FTIR, UV-Vis, NMR, and mass-spectrometry interpretation workflows.' },
  '/thermodynamics': { title: 'Thermodynamics Studio | Hashee Lab', description: 'Explore thermodynamic quantities, energy relationships, and physical chemistry calculations.' },
  '/reactions': { title: 'Reaction Laboratory | Hashee Lab', description: 'Explore chemical reactions, stoichiometry, equation balancing, and reaction analysis.' },
  '/documentation': { title: 'Chemistry Tool Documentation | Hashee Lab', description: 'Read documentation for Hashee Lab chemistry tools, scientific workflows, and calculation assumptions.' },
  '/privacy': { title: 'Privacy Policy | Hashee Lab', description: 'Read how Hashee Lab handles account information, application data, and privacy choices.' },
  '/terms': { title: 'Terms and Conditions | Hashee Lab', description: 'Review the terms governing access to and use of Hashee Lab.' },
  '/login': { title: 'Sign In | Hashee Lab', description: 'Sign in to your Hashee Lab account.', indexable: false },
  '/signup': { title: 'Create Account | Hashee Lab', description: 'Create a Hashee Lab account.', indexable: false },
  '/onboarding': { title: 'Account Setup | Hashee Lab', description: 'Complete your Hashee Lab account setup.', indexable: false },
  '/auth/callback': { title: 'Authentication | Hashee Lab', description: 'Complete account authentication.', indexable: false },
  '/profile': { title: 'Your Profile | Hashee Lab', description: 'Manage your Hashee Lab profile.', indexable: false },
  '/settings': { title: 'Account Settings | Hashee Lab', description: 'Manage your Hashee Lab account settings.', indexable: false },
  '/analytics': { title: 'Private Analytics Dashboard | Hashee Lab', description: 'Restricted product analytics and operational monitoring dashboard.', indexable: false },
  '/feedback': { title: 'Private Beta Feedback | Hashee Lab', description: 'Submit feedback to the controlled Hashee Lab beta team.', indexable: false },
  '/ai-chat': { title: 'AI Chat Room | Hashee Lab', description: 'Private AI-assisted chemistry conversations in Hashee Lab.', indexable: false }
};

function setMeta(selector: string, attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = content;
}

export function SeoManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    const path = pathname.replace(/\/+$/, '') || '/';
    const article = learningContent.articles.find((item) => `/learn/${item.slug}` === path);
    const page = article ? { title: `${article.title} | Hashee Lab`, description: article.summary } : routes[path];
    const title = page?.title ?? 'Page Not Found | Hashee Lab';
    const description = page?.description ?? 'The requested Hashee Lab page could not be found.';
    const indexable = Boolean(page?.indexable !== false && page);
    const canonical = `${SITE_URL}${path === '/' ? '/' : path === '/learn' ? '/learn/' : path.startsWith('/learn/') ? path + '/' : path}`;

    document.title = title;
    setMeta('meta[name="description"]', 'name', 'description', description);
    setMeta('meta[name="robots"]', 'name', 'robots', indexable ? 'index,follow,max-image-preview:large' : 'noindex,nofollow');
    setMeta('meta[property="og:type"]', 'property', 'og:type', 'website');
    setMeta('meta[property="og:site_name"]', 'property', 'og:site_name', 'Hashee Lab');
    setMeta('meta[property="og:title"]', 'property', 'og:title', title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', description);
    setMeta('meta[property="og:url"]', 'property', 'og:url', canonical);
    setMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary');
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);

    let canonicalLink = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonical;

    document.head.querySelector('#hashee-route-jsonld')?.remove();
    if (indexable) {
      const structuredData = {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: title,
        description,
        url: canonical,
        isPartOf: { '@type': 'WebSite', name: 'Hashee Lab', url: SITE_URL }
      };
      const script = document.createElement('script');
      script.id = 'hashee-route-jsonld';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(structuredData);
      document.head.appendChild(script);
    }
  }, [pathname]);

  return null;
}
