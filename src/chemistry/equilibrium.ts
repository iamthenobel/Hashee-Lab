import { PHYSICAL_CONSTANTS, requireFinite, requirePositive } from './thermodynamics';
export type EquilibriumSpecies = { name:string; coefficient:number; side:'reactant'|'product'; initialConcentrationM:number };
export type EquilibriumSpeciesState = EquilibriumSpecies & { stoichiometricCoefficient:number; equilibriumConcentrationM:number };
function validateSpecies(species:EquilibriumSpecies[]):EquilibriumSpeciesState[]{
 if(species.length<2)throw new RangeError('A reaction requires at least two species.');
 const names=new Set<string>();
 return species.map((item,index)=>{const name=item.name.trim();if(!name)throw new RangeError(`Species ${index+1} needs a name.`);if(names.has(name.toLowerCase()))throw new RangeError('Species names must be unique.');names.add(name.toLowerCase());requirePositive(item.coefficient,`${name} stoichiometric coefficient`);requireFinite(item.initialConcentrationM,`${name} initial concentration`);if(item.initialConcentrationM<0)throw new RangeError(`${name} initial concentration cannot be negative.`);return {...item,name,stoichiometricCoefficient:item.side==='product'?item.coefficient:-item.coefficient,equilibriumConcentrationM:item.initialConcentrationM};});
}
function logReactionQuotient(states:EquilibriumSpeciesState[],concentrations?:number[]):number{
 let logQ=0;states.forEach((item,index)=>{const c=concentrations?concentrations[index]:item.equilibriumConcentrationM;if(c<0||!Number.isFinite(c))throw new RangeError('Concentrations must be finite and non-negative.');if(c===0)return;logQ+=item.stoichiometricCoefficient*Math.log(c);});
 const zeroReactant=states.some((x,i)=>(concentrations?concentrations[i]:x.equilibriumConcentrationM)===0&&x.side==='reactant');
 const zeroProduct=states.some((x,i)=>(concentrations?concentrations[i]:x.equilibriumConcentrationM)===0&&x.side==='product');
 if(zeroReactant&&zeroProduct)throw new RangeError('Reaction quotient is indeterminate because both sides contain zero concentration.');
 if(zeroReactant)return Infinity;if(zeroProduct)return -Infinity;return logQ;
}
/** Dimensionless Qc using activities c/c°, c° = 1 mol L−1. */
export function calculateReactionQuotient(species:EquilibriumSpecies[]){const states=validateSpecies(species);const logQ=logReactionQuotient(states);const quotient=Math.exp(logQ);if(Number.isNaN(quotient))throw new RangeError('Reaction quotient is indeterminate.');requireFinite(quotient,'Reaction quotient');return {quotient,logQuotient:logQ,states};}
/** Dimensionless ideal-gas Kp conversion; c° = 1 mol L−1 and p° = 100 kPa. */
export function convertKcToKp(kc:number,deltaGasMoles:number,temperatureK:number){requirePositive(kc,'Kc');requireFinite(deltaGasMoles,'Change in gas stoichiometric amount');requirePositive(temperatureK,'Absolute temperature');const factor=PHYSICAL_CONSTANTS.gasConstant*temperatureK*1000/PHYSICAL_CONSTANTS.standardPressure;const kp=kc*Math.pow(factor,deltaGasMoles);requirePositive(kp,'Kp');return {kp,factor,deltaGasMoles};}
export function convertKpToKc(kp:number,deltaGasMoles:number,temperatureK:number){requirePositive(kp,'Kp');requireFinite(deltaGasMoles,'Change in gas stoichiometric amount');requirePositive(temperatureK,'Absolute temperature');const factor=PHYSICAL_CONSTANTS.gasConstant*temperatureK*1000/PHYSICAL_CONSTANTS.standardPressure;const kc=kp/Math.pow(factor,deltaGasMoles);requirePositive(kc,'Kc');return {kc,factor,deltaGasMoles};}
/** ΔrG = RT ln(Q/K), J mol−1, for dimensionless Q and K. */
export function calculateReactionGibbsEnergyFromQuotient(quotient:number,equilibriumConstant:number,temperatureK:number){requirePositive(quotient,'Reaction quotient Q');requirePositive(equilibriumConstant,'Equilibrium constant K');requirePositive(temperatureK,'Absolute temperature');const gibbsJPerMol=PHYSICAL_CONSTANTS.gasConstant*temperatureK*(Math.log(quotient)-Math.log(equilibriumConstant));requireFinite(gibbsJPerMol,'Reaction Gibbs energy');return {gibbsJPerMol,direction:gibbsJPerMol<0?'forward' as const:gibbsJPerMol>0?'reverse' as const:'equilibrium' as const};}
/** One-reaction ICE solver by bisection on extent ξ; ideal concentration activities and constant volume. */
export function solveEquilibriumExtent(species:EquilibriumSpecies[],equilibriumConstant:number,options:{tolerance?:number;maxIterations?:number}={}){
 requirePositive(equilibriumConstant,'Equilibrium constant Kc');const states=validateSpecies(species);const tolerance=options.tolerance??1e-10,maxIterations=options.maxIterations??250;requirePositive(tolerance,'Solver tolerance');if(!Number.isInteger(maxIterations)||maxIterations<1||maxIterations>1000)throw new RangeError('Maximum iterations must be an integer from 1 to 1000.');
 let lower=-Infinity,upper=Infinity;states.forEach(x=>{const nu=x.stoichiometricCoefficient;if(nu>0)lower=Math.max(lower,-x.initialConcentrationM/nu);else upper=Math.min(upper,x.initialConcentrationM/-nu);});
 if(!Number.isFinite(lower)||!Number.isFinite(upper)||lower>=upper)throw new RangeError('No feasible reaction-extent interval exists for these initial concentrations.');
 const logK=Math.log(equilibriumConstant),residual=(extent:number)=>logReactionQuotient(states,states.map(x=>x.initialConcentrationM+x.stoichiometricCoefficient*extent))-logK;
 const fLower=residual(lower),fUpper=residual(upper);if(fLower>0||fUpper<0)throw new RangeError('No interior equilibrium solution exists for this initial composition and Kc.');
 let mid=(lower+upper)/2,fMid=residual(mid),iterations=0;
 for(;iterations<maxIterations;iterations++){mid=(lower+upper)/2;fMid=residual(mid);if(Math.abs(fMid)<=tolerance||mid===lower||mid===upper)break;if(fMid<0)lower=mid;else upper=mid;}
 const equilibriumStates=states.map(x=>({...x,equilibriumConcentrationM:x.initialConcentrationM+x.stoichiometricCoefficient*mid}));
 if(equilibriumStates.some(x=>x.equilibriumConcentrationM< -tolerance))throw new RangeError('Solver produced a physically invalid negative concentration.');
 const finalLogQ=logReactionQuotient(equilibriumStates),quotient=Math.exp(finalLogQ),logResidual=finalLogQ-logK;
 return {extentM:mid,equilibriumConstant,quotient,logResidual,residual:quotient-equilibriumConstant,iterations:Math.min(iterations+1,maxIterations),converged:Math.abs(logResidual)<=Math.max(tolerance*10,1e-9),states:equilibriumStates};
}
