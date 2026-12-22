import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/AuthProvider';
import { Atom, Beaker, BookOpen, Calculator, LayoutDashboard, Moon, Settings, Sun, Table2, Workflow, PanelLeftClose, PanelLeftOpen, X, ChartNoAxesCombined, Sigma, Activity, Thermometer, MessageCircle, LogIn, UserRound } from 'lucide-react';

const navGroups = [
  { label: 'WORKSPACE', short: 'WORK', items: [{ to: '/ai-chat', label: 'AI Chat Room', icon: MessageCircle }, { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  { label: 'LEARNING', short: 'LEARN', items: [{ to: '/learn', label: 'Learning Centre', icon: BookOpen }] },
  { label: 'CHEMISTRY', short: 'CHEM', items: [{ to: '/periodic-table', label: 'Periodic Table', icon: Table2 }, { to: '/compounds', label: 'Compound Explorer', icon: Beaker }, { to: '/visualizer', label: 'Molecular Visualizer', icon: Atom }] },
  { label: 'CALCULATORS', short: 'CALC', items: [{ to: '/formula', label: 'Formula Calculator', icon: Calculator }, { to: '/analytical-calculator', label: 'Analytical Calculator', icon: ChartNoAxesCombined }, { to: '/symmetry', label: 'Symmetry Calculator', icon: Sigma }] },
  { label: 'ANALYSIS', short: 'ANALYSIS', items: [{ to: '/reactions', label: 'Reaction Laboratory', icon: Workflow }, { to: '/spectroscopy', label: 'Spectroscopy Studio', icon: Activity }] },
  { label: 'PHYSICAL CHEMISTRY', short: 'PHYS', items: [{ to: '/thermodynamics', label: 'Thermodynamics Studio', icon: Thermometer }] }
];
const navItems = navGroups.flatMap(group => group.items);
const utilityItems = [{ to: '/feedback', label: 'Beta Feedback', icon: MessageCircle }, { to: '/documentation', label: 'Documentation', icon: BookOpen }, { to: '/profile', label: 'Profile', icon: UserRound }, { to: '/settings', label: 'Settings', icon: Settings }];

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [verificationBusy, setVerificationBusy] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState('');
  const [betaFeedbackEnabled, setBetaFeedbackEnabled] = useState(false);
  const { user, signOut, sendVerificationEmail } = useAuth();
  const [dark, setDark] = useState(() => { try { return localStorage.getItem('hashee.theme') !== 'light'; } catch { return true; } });
  const location = useLocation();
  const pageLabel = [...navItems, ...utilityItems.filter((item) => item.to !== '/feedback' || betaFeedbackEnabled), { to: '/privacy', label: 'Privacy Policy' }, { to: '/terms', label: 'Terms and Conditions' }].find((item) => item.to === location.pathname)?.label ?? 'Workbench';
  useEffect(() => { fetch('/api/beta/status').then((response) => response.ok ? response.json() : null).then((status) => setBetaFeedbackEnabled(status?.enabled === true)).catch(() => setBetaFeedbackEnabled(false)); }, []);
  useEffect(() => { if (window.matchMedia('(max-width: 720px)').matches) setCollapsed(false); }, [location.pathname]);
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape" && collapsed) setCollapsed(false); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [collapsed]);
  useEffect(() => {
    const syncTheme = (event: Event) => { const theme = (event as CustomEvent<'dark' | 'light'>).detail; if (theme === 'dark' || theme === 'light') setDark(theme === 'dark'); };
    window.addEventListener('hashee:theme-change', syncTheme);
    return () => window.removeEventListener('hashee:theme-change', syncTheme);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try { localStorage.setItem('hashee.theme', dark ? 'dark' : 'light'); } catch { /* Storage can be disabled. */ }
    for (const key of ['provenance', 'compact']) {
      try { document.documentElement.dataset[key] = localStorage.getItem('hashee.' + key) === 'false' ? 'off' : localStorage.getItem('hashee.' + key) === 'true' ? 'on' : (key === 'provenance' ? 'on' : 'off'); } catch { /* Keep the default. */ }
    }
  }, [dark]);
  if (user?.emailVerified === false) return <main className="auth-page">
    <section className="auth-card">
      <div className="auth-heading"><span>ACCOUNT SECURITY</span><h1>Verify your email address</h1>
        <p>Hashee Lab requires a verified email for registered-account features. Check your inbox and spam folder for the verification message.</p></div>
      {verificationMessage && <p className="account-feedback is-success" role="status">{verificationMessage}</p>}
      <button className="auth-submit" type="button" disabled={verificationBusy} onClick={async () => {
        setVerificationBusy(true); setVerificationMessage('');
        try { await sendVerificationEmail(user.email); setVerificationMessage('A verification message has been sent if the address can receive it.'); }
        catch { setVerificationMessage('The verification message could not be sent. Check the authentication email configuration or contact the platform operator.'); }
        finally { setVerificationBusy(false); }
      }}>{verificationBusy ? 'Sending…' : 'Resend verification email'}</button>
      <p className="auth-privacy"><Link to={'/verify-email?email=' + encodeURIComponent(user.email)}>Enter verification code</Link></p>
      <button className="auth-text-button" type="button" onClick={() => void signOut()}>Sign out</button>
      <p className="auth-privacy"><Link to="/privacy">Privacy Policy</Link> · <Link to="/contact-legal">Contact / Legal Notice</Link></p>
    </section>
  </main>;
  return <div className={'app-shell ' + (collapsed ? 'is-collapsed' : '')}>
    {collapsed && <button className="mobile-nav-backdrop" onClick={() => setCollapsed(false)} aria-label="Close navigation" tabIndex={-1} />}
    <aside className="sidebar" id="primary-sidebar" aria-label="Main sidebar navigation">
      <button className="mobile-close" onClick={() => setCollapsed(false)} aria-label="Close navigation"><X size={17} /></button>
      <div className="brand-lockup"><img className="brand-logo" src="/hashee-favicon.svg?v=2" alt="Hashee Lab logo" width={32} height={32} decoding="async" /><div className="brand-copy"><div className="brand-name">Hashee <em>Lab</em></div><div className="brand-subtitle">CHEMISTRY WORKBENCH</div></div></div>
      <nav aria-label="Primary navigation">
        {navGroups.map(group => <section className="nav-group" key={group.label}><div className="rail-label nav-group-label"><span className="rail-label-full">{group.label}</span><span className="rail-label-short">{group.short}</span></div><div className="nav-list">{group.items.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className="nav-item" aria-label={collapsed ? label : undefined} title={collapsed ? label : undefined}><Icon size={17} strokeWidth={1.8} aria-hidden="true" /><span>{label}</span></NavLink>)}</div></section>)}
      </nav>
      <div className="rail-spacer" /><div className="rail-label"><><span className="rail-label-full">SYSTEM</span><span className="rail-label-short">SYS</span></></div>
      <nav className="nav-list" aria-label="System navigation">{utilityItems.filter((item) => item.to !== '/feedback' || betaFeedbackEnabled).map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className="nav-item" aria-label={collapsed ? label : undefined} title={collapsed ? label : undefined}><Icon size={17} strokeWidth={1.8} aria-hidden="true" /><span>{label}</span></NavLink>)}</nav>
    </aside>
    <a className="skip-link" href="#main-content">Skip to main content</a>
    <main className="main-canvas" id="main-content" tabIndex={-1}>
      <header className="topbar">
        <button className="icon-button mobile-toggle" onClick={() => setCollapsed(value => !value)} aria-label={collapsed ? 'Close navigation' : 'Open navigation'} aria-controls="primary-sidebar" aria-expanded={collapsed}><PanelLeftOpen size={17} /></button>
        <div className="breadcrumb" aria-label={'Current page: ' + pageLabel}><span>HASHEE LAB</span><i aria-hidden="true">/</i><strong>{pageLabel.toUpperCase()}</strong></div>
        <div className="topbar-actions">
          {location.pathname === '/ai-chat' && <button className="icon-button ai-chat-history-toggle" onClick={() => window.dispatchEvent(new Event('hashee:toggle-chat-history'))} aria-label="Toggle chat history" title="Chat history"><MessageCircle size={16} /></button>}
          {!user && <Link to="/login" className="topbar-sign-in"><LogIn size={15}/><span>Sign in</span></Link>}
          {user && <details className="topbar-profile"><summary aria-label="Open profile menu">{user.image ? <img src={user.image} alt="" width={32} height={32} loading="lazy" decoding="async"/> : <span aria-hidden="true">{(user.name || user.email || 'U').trim().charAt(0).toUpperCase()}</span>}<span className="topbar-profile-name">{user.name || user.email}</span></summary><div className="topbar-profile-menu"><div className="topbar-profile-identity"><strong>{user.name || 'Account'}</strong><small>{user.email}</small></div><Link to="/profile">View profile</Link><Link to="/settings">Account settings</Link><button type="button" onClick={() => void signOut()}>Sign out</button></div></details>}
          <button className="icon-button" onClick={() => setDark(value => !value)} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}>{dark ? <Sun size={16} /> : <Moon size={16} />}</button>
          <button className="icon-button desktop-toggle" onClick={() => setCollapsed(value => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-controls="primary-sidebar" aria-expanded={!collapsed}>{collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}</button>
        </div>
      </header>
      <div className="page-content"><Outlet /></div>
      <footer className="legal-footer" aria-label="Legal and privacy links">
        <Link to="/privacy">Privacy Policy</Link>
        <Link to="/terms">Terms of Service</Link>
        <Link to="/cookies">Cookie Policy</Link>
        <Link to="/scientific-disclaimer">Scientific Disclaimer</Link>
        <Link to="/copyright">Copyright Policy</Link>
        <Link to="/privacy-requests">Data Protection / Privacy Requests</Link>
        <Link to="/contact-legal">Contact / Legal Notice</Link>
      </footer>
      <style>{`.legal-footer{display:flex;flex-wrap:wrap;gap:10px 18px;padding:20px 28px 28px;border-top:1px solid var(--border);margin-top:28px}.legal-footer a{font-size:11px;color:var(--muted);text-decoration:none}.legal-footer a:hover{color:var(--text);text-decoration:underline}@media(max-width:720px){.legal-footer{padding:18px 16px;gap:12px}}`}</style>
    </main>
  </div>;
}
export function SectionEyebrow({ children }: { children: React.ReactNode }) { return <div className="section-eyebrow"><span className="eyebrow-rule" />{children}</div>; }
export function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) { return <div className="page-header"><div><SectionEyebrow>{eyebrow}</SectionEyebrow><h1>{title}</h1><p>{description}</p></div>{action && <div className="page-header-action">{action}</div>}</div>; }
export function MetricCard({ label, value, note, tone = 'default' }: { label: string; value: string; note?: string; tone?: 'default' | 'accent' | 'amber' }) { return <div className={'metric-card tone-' + tone}><div className="metric-label">{label}</div><div className="metric-value">{value}</div>{note && <div className="metric-note">{note}</div>}</div>; }
