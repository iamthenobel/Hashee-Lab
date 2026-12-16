import {describe,expect,it} from 'vitest';
import {calculateReactionGibbsEnergyFromQuotient,calculateReactionQuotient,convertKcToKp,convertKpToKc,solveEquilibriumExtent,type EquilibriumSpecies} from './equilibrium';
const base:EquilibriumSpecies[]=[{name:'A',coefficient:1,side:'reactant',initialConcentrationM:1},{name:'B',coefficient:1,side:'reactant',initialConcentrationM:1},{name:'C',coefficient:1,side:'product',initialConcentrationM:0}];
describe('chemical equilibrium calculations',()=>{
 it('calculates dimensionless Qc',()=>{expect(calculateReactionQuotient(base).quotient).toBe(0);const q=calculateReactionQuotient(base.map(x=>({...x,initialConcentrationM:.5})));expect(q.quotient).toBeCloseTo(2);});
 it('converts Kc and Kp consistently for ideal gases',()=>{const kp=convertKcToKp(4,1,300);expect(kp.kp).toBeGreaterThan(4);expect(convertKpToKc(kp.kp,1,300).kc).toBeCloseTo(4);expect(convertKcToKp(4,0,300).kp).toBe(4);});
 it('determines direction from Q relative to K',()=>{expect(calculateReactionGibbsEnergyFromQuotient(.1,1,298).direction).toBe('forward');expect(calculateReactionGibbsEnergyFromQuotient(10,1,298).direction).toBe('reverse');expect(calculateReactionGibbsEnergyFromQuotient(1,1,298).direction).toBe('equilibrium');});
 it('solves a simple ICE table with non-negative concentrations',()=>{const x=solveEquilibriumExtent(base,4);expect(x.converged).toBe(true);expect(x.quotient).toBeCloseTo(4,7);expect(x.states.every(s=>s.equilibriumConcentrationM>=0)).toBe(true);});
 it('supports non-unit stoichiometry',()=>{const x=solveEquilibriumExtent([{name:'A',coefficient:2,side:'reactant',initialConcentrationM:1},{name:'B',coefficient:1,side:'product',initialConcentrationM:0}],1);expect(x.converged).toBe(true);expect(x.states[0].equilibriumConcentrationM).toBeCloseTo(.5,6);expect(x.states[1].equilibriumConcentrationM).toBeCloseTo(.25,6);});
 it('rejects invalid constants and species',()=>{expect(()=>convertKcToKp(0,1,300)).toThrow();expect(()=>calculateReactionQuotient([{...base[0],initialConcentrationM:-1},base[1]])).toThrow();expect(()=>solveEquilibriumExtent(base,0)).toThrow();expect(solveEquilibriumExtent(base,1e300).converged).toBe(false);});
});
