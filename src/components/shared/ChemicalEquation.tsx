import katex from 'katex';
import 'katex/contrib/mhchem';
import 'katex/dist/katex.min.css';
import { buildStepEquation, type StepEquationSource } from '../../chemistry/step-equation';

export function ChemicalEquation({ step, fallbackConditions = [] }: { step: StepEquationSource; fallbackConditions?: string[] }) {
  const equation = buildStepEquation(step, fallbackConditions);
  if (!equation) {
    const hasEquationData = Boolean(step.stepEquation?.reactants.length || step.structures?.some((species) => species.role === 'before'));
    return hasEquationData ? <p className="mechanism-step-equation-unavailable">Balanced equation unavailable: this step is missing formulas or the supplied species do not conserve atoms and charge.</p> : null;
  }
  const html = katex.renderToString(equation.latex, { throwOnError: false, trust: false, output: 'htmlAndMathml' });
  return <div className="mechanism-step-equation" role="img" aria-label={equation.accessibleText}>
    <span className="chemical-equation-rendered" dangerouslySetInnerHTML={{ __html: html }} />
  </div>;
}
