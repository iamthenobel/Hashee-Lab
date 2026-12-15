import { describe, expect, it } from 'vitest';
import { buildStepEquation } from './step-equation';

describe('chemical step equation formatting', () => {
  it('balances duplicate radical species and formats radical dots', () => {
    const equation = buildStepEquation({
      stepEquation: { reactants: [{ name: 'Bromine', formula: 'Br2' }], products: [{ name: 'Bromine radical', formula: 'Br' }, { name: 'Bromine radical', formula: 'Br' }] }
    });
    expect(equation?.latex).toBe('\\ce{Br2 -> 2Br^{\\bullet}}');
  });

  it('formats charge, reversible arrows, and arrow conditions with mhchem syntax', () => {
    const equation = buildStepEquation({
      arrow: 'equilibrium',
      conditions: ['FeCl3 catalyst', 'room temperature'],
      stepEquation: { reactants: [{ name: 'Benzene', formula: 'C6H6' }, { name: 'Chlorine cation', formula: 'Cl+' }], products: [{ name: 'Arenium ion', formula: 'C6H6Cl+' }] }
    });
    expect(equation?.latex).toBe('\\ce{C6H6 + Cl+ <=>[\\text{FeCl3 catalyst; room temperature}] C6H6Cl+}');
  });

  it('normalizes narrow no-break spaces in equation conditions', () => {
    const equation = buildStepEquation({
      conditions: ['room\u202ftemperature'],
      stepEquation: { reactants: [{ name: 'Hydrogen', formula: 'H2' }], products: [{ name: 'Hydrogen', formula: 'H2' }] }
    });
    expect(equation?.latex).not.toContain('\u202f');
    expect(equation?.latex).toContain('room temperature');
  });

  it('omits an equation when formulas cannot be balanced', () => {
    expect(buildStepEquation({ stepEquation: { reactants: [{ name: 'Hydrogen', formula: 'H2' }], products: [{ name: 'Water', formula: 'H2O' }] } })).toBeNull();
  });
});
