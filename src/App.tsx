import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthProvider';
import { AuthPage } from './pages/AuthPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { AuthCallbackPage } from './pages/AuthCallbackPage';
import { AppShell } from './components/layout/AppShell';
import { Dashboard } from './pages/Dashboard';
import { PeriodicTable } from './pages/PeriodicTable';
import { CompoundExplorer } from './pages/CompoundExplorer';
import { MolecularVisualizer } from './pages/MolecularVisualizer';
import { FormulaCalculator } from './pages/FormulaCalculator';
import { ReactionLaboratory } from './pages/ReactionLaboratory';
import { Documentation } from './pages/Documentation';
import { Settings } from './pages/Settings';
import { Profile } from './pages/Profile';
import { PrivacyPolicy, TermsAndConditions } from './pages/LegalPages';
import { AnalyticalCalculator } from './pages/AnalyticalCalculator';
import { SymmetryCalculator } from './pages/SymmetryCalculator';
import { SpectroscopyStudio } from './pages/SpectroscopyStudio';
import { ThermodynamicsStudio } from './pages/ThermodynamicsStudio';
import { AIChatRoom } from './pages/AIChatRoom';

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: 1 } } });

export function App() {
  return <QueryClientProvider client={queryClient}><AuthProvider><BrowserRouter><Routes>
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/signup" element={<AuthPage mode="signup" />} />
    <Route path="/onboarding" element={<OnboardingPage />} />
    <Route path="/auth/callback" element={<AuthCallbackPage />} /><Route element={<AppShell />}><Route path="/" element={<Dashboard />} /><Route path="/periodic-table" element={<PeriodicTable />} /><Route path="/compounds" element={<CompoundExplorer />} /><Route path="/visualizer" element={<MolecularVisualizer />} /><Route path="/formula" element={<FormulaCalculator />} /><Route path="/analytical-calculator" element={<AnalyticalCalculator />} /><Route path="/symmetry" element={<SymmetryCalculator />} /><Route path="/spectroscopy" element={<SpectroscopyStudio />} /><Route path="/thermodynamics" element={<ThermodynamicsStudio />} /><Route path="/ai-chat" element={<AIChatRoom />} /><Route path="/reactions" element={<ReactionLaboratory />} /><Route path="/documentation" element={<Documentation />} /><Route path="/profile" element={<Profile />} /><Route path="/settings" element={<Settings />} /><Route path="/privacy" element={<PrivacyPolicy />} /><Route path="/terms" element={<TermsAndConditions />} /></Route></Routes></BrowserRouter></AuthProvider></QueryClientProvider>;
}
