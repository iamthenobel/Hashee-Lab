import { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthProvider';
import { SeoManager } from './components/SeoManager';
import { AppShell } from './components/layout/AppShell';
import { AnalyticsTracker } from './components/AnalyticsTracker';
import { CookieConsent } from './components/CookieConsent';
import { PageLoadingSkeleton } from './components/shared/Loading';
const LearningCenter = lazy(() => import('./pages/LearningCenter').then((module) => ({ default: module.LearningCenter })));
const LearningArticle = lazy(() => import('./pages/LearningCenter').then((module) => ({ default: module.LearningArticle })));
const AnalyticsDashboard = lazy(() => import('./pages/AnalyticsDashboard').then((module) => ({ default: module.AnalyticsDashboard })));
const BetaFeedbackPage = lazy(() => import('./pages/BetaFeedbackPage').then((module) => ({ default: module.BetaFeedbackPage })));

const AuthPage = lazy(() => import('./pages/AuthPage').then((module) => ({ default: module.AuthPage })));
const AuthRecoveryPage = lazy(() => import('./pages/AuthRecoveryPage').then((module) => ({ default: module.AuthRecoveryPage })));
const EmailVerificationPage = lazy(() => import('./pages/EmailVerificationPage').then((module) => ({ default: module.EmailVerificationPage })));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage').then((module) => ({ default: module.OnboardingPage })));
const AuthCallbackPage = lazy(() => import('./pages/AuthCallbackPage').then((module) => ({ default: module.AuthCallbackPage })));
const Dashboard = lazy(() => import('./pages/Dashboard').then((module) => ({ default: module.Dashboard })));
const PeriodicTable = lazy(() => import('./pages/PeriodicTable').then((module) => ({ default: module.PeriodicTable })));
const CompoundExplorer = lazy(() => import('./pages/CompoundExplorer').then((module) => ({ default: module.CompoundExplorer })));
const MolecularVisualizer = lazy(() => import('./pages/MolecularVisualizer').then((module) => ({ default: module.MolecularVisualizer })));
const FormulaCalculator = lazy(() => import('./pages/FormulaCalculator').then((module) => ({ default: module.FormulaCalculator })));
const ReactionLaboratory = lazy(() => import('./pages/ReactionLaboratory').then((module) => ({ default: module.ReactionLaboratory })));
const Documentation = lazy(() => import('./pages/Documentation').then((module) => ({ default: module.Documentation })));
const Settings = lazy(() => import('./pages/Settings').then((module) => ({ default: module.Settings })));
const Profile = lazy(() => import('./pages/Profile').then((module) => ({ default: module.Profile })));
const PrivacyPolicy = lazy(() => import('./pages/LegalPages').then((module) => ({ default: module.PrivacyPolicy })));
const TermsAndConditions = lazy(() => import('./pages/LegalPages').then((module) => ({ default: module.TermsAndConditions })));
const ScientificDisclaimer = lazy(() => import('./pages/LegalPages').then((module) => ({ default: module.ScientificDisclaimer })));
const CookiePolicy = lazy(() => import('./pages/LegalPages').then((module) => ({ default: module.CookiePolicy })));
const CopyrightPolicy = lazy(() => import('./pages/LegalPages').then((module) => ({ default: module.CopyrightPolicy })));
const ContactLegalNotice = lazy(() => import('./pages/LegalPages').then((module) => ({ default: module.ContactLegalNotice })));
const PrivacyRequestsPage = lazy(() => import('./pages/PrivacyRequestsPage').then((module) => ({ default: module.PrivacyRequestsPage })));
const AnalyticalCalculator = lazy(() => import('./pages/AnalyticalCalculator').then((module) => ({ default: module.AnalyticalCalculator })));
const SymmetryCalculator = lazy(() => import('./pages/SymmetryCalculator').then((module) => ({ default: module.SymmetryCalculator })));
const SpectroscopyStudio = lazy(() => import('./pages/SpectroscopyStudio').then((module) => ({ default: module.SpectroscopyStudio })));
const ThermodynamicsStudio = lazy(() => import('./pages/ThermodynamicsStudio').then((module) => ({ default: module.ThermodynamicsStudio })));
const AIChatRoom = lazy(() => import('./pages/AIChatRoom').then((module) => ({ default: module.AIChatRoom })));

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: 1 } } });

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <CookieConsent />
          <SeoManager />
          <AnalyticsTracker />
          <Suspense fallback={<PageLoadingSkeleton />}>
            <Routes>
              <Route path="/login" element={<AuthPage mode="login" />} />
              <Route path="/signup" element={<AuthPage mode="signup" />} />
              <Route path="/forgot-password" element={<AuthRecoveryPage mode="request" />} />
              <Route path="/reset-password" element={<AuthRecoveryPage mode="reset" />} />
              <Route path="/verify-email" element={<EmailVerificationPage />} />
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route element={<AppShell />}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/periodic-table" element={<PeriodicTable />} />
                <Route path="/compounds" element={<CompoundExplorer />} />
                <Route path="/visualizer" element={<MolecularVisualizer />} />
                <Route path="/formula" element={<FormulaCalculator />} />
                <Route path="/analytical-calculator" element={<AnalyticalCalculator />} />
                <Route path="/symmetry" element={<SymmetryCalculator />} />
                <Route path="/spectroscopy" element={<SpectroscopyStudio />} />
                <Route path="/thermodynamics" element={<ThermodynamicsStudio />} />
                <Route path="/ai-chat" element={<AIChatRoom />} />
                <Route path="/reactions" element={<ReactionLaboratory />} />
                <Route path="/documentation" element={<Documentation />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/analytics" element={<AnalyticsDashboard />} />
                <Route path="/feedback" element={<BetaFeedbackPage />} />
                <Route path="/learn" element={<LearningCenter />} />
                <Route path="/learn/:slug" element={<LearningArticle />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<TermsAndConditions />} />
                <Route path="/scientific-disclaimer" element={<ScientificDisclaimer />} />
                <Route path="/cookies" element={<CookiePolicy />} />
                <Route path="/copyright" element={<CopyrightPolicy />} />
                <Route path="/contact-legal" element={<ContactLegalNotice />} />
                <Route path="/privacy-requests" element={<PrivacyRequestsPage />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
