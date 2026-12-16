import { useState } from 'react';
import { Activity, Atom, BookOpen, Flame, Gauge, Scale, Thermometer, Waves } from 'lucide-react';
import { MathEquation } from '../components/shared/MathEquation';
import { PageHeader } from '../components/layout/AppShell';
import { PHYSICAL_CONSTANTS } from '../chemistry/thermodynamics';

type Topic = 'overview' | 'thermochemistry' | 'thermodynamics' | 'equilibrium' | 'kinetics';

const topics: Array<{ id: Topic; label: string; icon: typeof Flame }> = [
  { id: 'overview', label: 'Overview', icon: BookOpen },
  { id: 'thermochemistry', label: 'Thermochemistry', icon: Flame },
  { id: 'thermodynamics', label: 'Thermodynamics', icon: Activity },
  { id: 'equilibrium', label: 'Equilibrium', icon: Scale },
  { id: 'kinetics', label: 'Kinetics', icon: Gauge }
];

const referenceEquations = [
  { name: 'Heat transfer', expression: 'q = mc\\Delta T', description: 'Thermal energy transferred when a sample changes temperature.' },
  { name: 'Enthalpy and entropy', expression: '\\Delta G = \\Delta H - T\\Delta S', description: 'Gibbs energy at constant temperature and pressure.' },
  { name: 'Reaction quotient', expression: 'Q = \\prod_i a_i^{\\nu_i}', description: 'Activity-based reaction quotient for a general reaction.' },
  { name: 'Arrhenius equation', expression: 'k = A e^{-E_a/(RT)}', description: 'Temperature dependence of a rate constant.' }
];

export function ThermodynamicsStudio() {
  const [activeTopic, setActiveTopic] = useState<Topic>('overview');
  const active = topics.find((topic) => topic.id === activeTopic) ?? topics[0];

  return (
    <>
      <PageHeader
        eyebrow="PHYSICAL CHEMISTRY"
        title="Thermochemistry & equilibrium"
        description="A quantitative workspace for energy, thermodynamic state functions, chemical equilibrium and reaction kinetics."
        action={<span className="provenance provenance-neutral"><span className="provenance-dot" />SI-FIRST WORKSPACE</span>}
      />

      <section className="thermo-workspace">
        <nav className="thermo-topic-nav" aria-label="Physical chemistry modules">
          {topics.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" className={activeTopic === id ? 'active' : ''} onClick={() => setActiveTopic(id)} aria-pressed={activeTopic === id}>
              <Icon size={15} /><span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="thermo-overview-grid">
          <section className="card thermo-main-panel">
            <div className="card-kicker">WORKSPACE</div>
            <div className="thermo-heading-row">
              <div><h2>{active.label}</h2><p>{activeTopic === 'overview' ? 'Select a domain to explore its governing relationships and scientific conventions.' : 'This module is being introduced in stages. Its calculation tools will appear here as they are implemented and validated.'}</p></div>
              <span className="thermo-heading-icon"><active.icon size={20} /></span>
            </div>

            {activeTopic === 'overview' ? (
              <div className="thermo-domain-grid">
                <button type="button" onClick={() => setActiveTopic('thermochemistry')}><Flame size={18} /><strong>Thermochemistry</strong><span>Heat, calorimetry and reaction enthalpy</span></button>
                <button type="button" onClick={() => setActiveTopic('thermodynamics')}><Activity size={18} /><strong>Thermodynamics</strong><span>Entropy, Gibbs energy and spontaneity</span></button>
                <button type="button" onClick={() => setActiveTopic('equilibrium')}><Scale size={18} /><strong>Chemical equilibrium</strong><span>Equilibrium constants and composition</span></button>
                <button type="button" onClick={() => setActiveTopic('kinetics')}><Gauge size={18} /><strong>Reaction kinetics</strong><span>Rate constants and activation energy</span></button>
              </div>
            ) : (
              <div className="thermo-reference-list">
                {referenceEquations.filter((equation) => activeTopic === 'thermochemistry' ? equation.name === 'Heat transfer' : activeTopic === 'thermodynamics' ? equation.name === 'Enthalpy and entropy' : activeTopic === 'equilibrium' ? equation.name === 'Reaction quotient' : equation.name === 'Arrhenius equation').map((equation) => (
                  <article className="thermo-equation-card" key={equation.name}>
                    <div><strong>{equation.name}</strong><p>{equation.description}</p></div>
                    <MathEquation expression={equation.expression} label={equation.name} />
                  </article>
                ))}
                <div className="thermo-module-note">Calculation tools for this domain will be added in the corresponding implementation stage.</div>
              </div>
            )}
          </section>

          <aside className="thermo-side-stack">
            <section className="card thermo-constants-panel">
              <div className="card-kicker">FUNDAMENTAL CONSTANTS</div>
              <div className="thermo-constant"><div><span>Gas constant, R</span><small>J mol⁻¹ K⁻¹</small></div><strong>{PHYSICAL_CONSTANTS.gasConstant.toFixed(6)}</strong></div>
              <div className="thermo-constant"><div><span>Faraday constant, F</span><small>C mol⁻¹</small></div><strong>{PHYSICAL_CONSTANTS.faradayConstant.toFixed(2)}</strong></div>
              <div className="thermo-constant"><div><span>Avogadro constant, Nₐ</span><small>mol⁻¹</small></div><strong>{PHYSICAL_CONSTANTS.avogadroConstant.toExponential(5)}</strong></div>
              <div className="thermo-constant"><div><span>Standard pressure, p°</span><small>Pa</small></div><strong>{PHYSICAL_CONSTANTS.standardPressure.toLocaleString('en-US')}</strong></div>
            </section>
            <section className="card thermo-conventions-panel">
              <div className="card-kicker">SCIENTIFIC CONVENTIONS</div>
              <div className="thermo-convention"><Thermometer size={15} /><span>Absolute temperature is handled in kelvin for thermodynamic equations.</span></div>
              <div className="thermo-convention"><Waves size={15} /><span>SI units are used internally; display units are explicit.</span></div>
              <div className="thermo-convention"><Atom size={15} /><span>Numerical results will be calculated deterministically, with assumptions shown.</span></div>
            </section>
          </aside>
        </div>
      </section>
    </>
  );
}
