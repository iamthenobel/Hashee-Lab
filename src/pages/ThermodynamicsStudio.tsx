import { useMemo, useState } from 'react';
import { Activity, Atom, BookOpen, Flame, Gauge, Scale, Thermometer, Waves } from 'lucide-react';
import { MathEquation } from '../components/shared/MathEquation';
import { PageHeader } from '../components/layout/AppShell';
import { PHYSICAL_CONSTANTS, formatSignificant } from '../chemistry/thermodynamics';
import { calculateCalorimeterHeat, calculateFormationEnthalpy, calculateHeat, calculateHessEnthalpy, reactionEnthalpyFromCalorimetry } from '../chemistry/thermochemistry';
import { calculateCrossoverTemperature, calculateGibbsEnergy, calculateReactionEntropy } from '../chemistry/thermodynamics-state';
import { calculateReactionGibbsEnergyFromQuotient, calculateReactionQuotient, convertKcToKp, convertKpToKc, solveEquilibriumExtent, type EquilibriumSpecies } from '../chemistry/equilibrium';
import { analyzeEquilibriumSensitivity, calculateActivityReactionQuotient, simulateEquilibriumPerturbation, solveWeakAcidEquilibrium, type ChargedSpecies } from '../chemistry/equilibrium-advanced';
import { calculateArrheniusRateConstant, calculateIntegratedRateLaw, fitReactionOrder, type ReactionOrder, type KineticPoint } from '../chemistry/kinetics';

type Topic = 'overview' | 'thermochemistry' | 'thermodynamics' | 'equilibrium' | 'kinetics' | 'assistant';
type Mode = 'sample' | 'calorimeter' | 'formation' | 'hess';
const topics: Array<{id:Topic;label:string;icon:typeof Flame}> = [
 {id:'overview',label:'Overview',icon:BookOpen},{id:'thermochemistry',label:'Thermochemistry',icon:Flame},
 {id:'thermodynamics',label:'Thermodynamics',icon:Activity},{id:'equilibrium',label:'Equilibrium',icon:Scale},{id:'kinetics',label:'Kinetics',icon:Gauge},{id:'assistant',label:'AI assistant',icon:BookOpen}
];
const defaults = {mass:'100',cp:'4.184',ti:'20',tf:'25',calorimeter:'500',solutionMass:'100',solutionCp:'4.184',moles:'0.1',reactantH:'-393.5',productH1:'-527.6',hess1:'50',hess2:'20',hess3:'-10',multiplier1:'1',multiplier2:'-1',multiplier3:'2'};
type Fields = typeof defaults;
const n = (v:string) => {if(!v.trim()) throw new RangeError('Complete every required input.');const x=Number(v);if(!Number.isFinite(x))throw new RangeError('Inputs must be finite numbers.');return x;};

export function ThermodynamicsStudio() {
 const [topic,setTopic]=useState<Topic>('thermochemistry'),[mode,setMode]=useState<Mode>('sample');
 const [fields,setFields]=useState<Fields>(defaults),[figures,setFigures]=useState(4);
 const [result,setResult]=useState<{title:string;value:number;unit:string;equation:string;steps:string[];heatJ?:number}|null>(null),[error,setError]=useState('');
 const active=topics.find(t=>t.id===topic)??topics[0], set=(k:keyof Fields,v:string)=>setFields(old=>({...old,[k]:v}));
 const calculate=()=>{
  try {
   let r:typeof result;
   if(mode==='sample'){
    const x=calculateHeat(n(fields.mass),n(fields.cp),n(fields.ti),n(fields.tf));
    r={title:'Heat transferred to sample',value:x.heatKJ,unit:'kJ',heatJ:x.heatJ,equation:'q = mc\\Delta T',steps:[`ΔT = ${fields.tf} − ${fields.ti} = ${x.deltaTemperatureK} K`,`q = ${fields.mass} × ${fields.cp} × ${x.deltaTemperatureK} = ${x.heatJ} J`,'Positive q indicates heat absorbed by the sample; negative q indicates heat released.']};
   } else if(mode==='calorimeter'){
    const x=calculateCalorimeterHeat(n(fields.calorimeter),n(fields.ti),n(fields.tf)),solution=calculateHeat(n(fields.solutionMass),n(fields.solutionCp),n(fields.ti),n(fields.tf)),qSurroundings=x.heatJ+solution.heatJ,h=reactionEnthalpyFromCalorimetry(qSurroundings,n(fields.moles));
    r={title:'Molar reaction enthalpy',value:h.reactionEnthalpyKJPerMol,unit:'kJ mol⁻¹',heatJ:qSurroundings,equation:'q_{\\mathrm{cal}} = C_{\\mathrm{cal}}\\Delta T,\\quad \\Delta H_{\\mathrm{rxn}} \\approx -\\frac{q_{\\mathrm{sur}}}{n}',steps:[`q_cal = ${fields.calorimeter} × ${x.deltaTemperatureK} = ${x.heatJ} J; q_solution = ${solution.heatJ} J`,`q_surroundings = q_cal + q_solution = ${qSurroundings} J; q_rxn = ${h.reactionHeatJ} J`,`ΔH_rxn = q_rxn / n = ${h.reactionEnthalpyKJPerMol} kJ mol⁻¹`,'Assumes constant pressure, negligible heat loss, and that solution plus calorimeter account for the surroundings.']};
   } else if(mode==='formation'){
    const x=calculateFormationEnthalpy([{coefficient:1,enthalpyKJPerMol:n(fields.reactantH)}],[{coefficient:1,enthalpyKJPerMol:n(fields.productH1)}]);
    r={title:'Reaction enthalpy from formation data',value:x.reactionEnthalpyKJPerMol,unit:'kJ mol⁻¹',equation:'\\Delta_r H^\\circ = \\sum_i \\nu_i\\Delta_f H_i^\\circ(\\mathrm{products}) - \\sum_i \\nu_i\\Delta_f H_i^\\circ(\\mathrm{reactants})',steps:[`Products sum = ${x.productSum} kJ mol⁻¹`,`Reactants sum = ${x.reactantSum} kJ mol⁻¹`,`ΔrH° = ${x.productSum} − (${x.reactantSum}) = ${x.reactionEnthalpyKJPerMol} kJ mol⁻¹`,'Enter stoichiometrically weighted sums for the balanced reaction; values are summed on each side before subtraction.']};
   } else {
    const x=calculateHessEnthalpy([1,2,3].map(i=>({multiplier:n(fields[`multiplier${i}` as keyof Fields]),enthalpyKJPerMol:n(fields[`hess${i}` as keyof Fields])})));
    r={title:'Hess-law reaction enthalpy',value:x.reactionEnthalpyKJPerMol,unit:'kJ mol⁻¹',equation:'\\Delta H_{\\mathrm{target}} = \\sum_j a_j\\Delta H_j',steps:x.contributions.map((v,i)=>`Step ${i+1} contribution = ${v} kJ mol⁻¹`).concat(`Sum = ${x.reactionEnthalpyKJPerMol} kJ mol⁻¹`,'Positive multipliers retain an equation; negative multipliers reverse it. Ensure the combined equations match the target reaction.')};
   }
   setResult(r);setError('');
  } catch(e){setResult(null);setError(e instanceof Error?e.message:'Unable to calculate.');}
 };
 const value=result?.value??0,levels=useMemo(()=>({start:value<0?78:28,end:value<0?28:78}),[value]);
 const input=(key:keyof Fields,label:string,unit:string)=><label className="form-label calc-field">{label}<span className="thermo-unit">{unit}</span><input className="data-input" type="number" step="any" value={fields[key]} onChange={e=>set(key,e.target.value)}/></label>;
 return <>
 <PageHeader eyebrow="PHYSICAL CHEMISTRY" title="Thermochemistry & equilibrium" description="Calculate reaction enthalpy, entropy and standard Gibbs energy with explicit units and derivations." action={<span className="provenance provenance-neutral"><span className="provenance-dot"/>SI-FIRST WORKSPACE</span>}/>
 <section className="thermo-workspace">
  <nav className="thermo-topic-nav" aria-label="Physical chemistry modules">{topics.map(({id,label,icon:Icon})=><button key={id} type="button" className={topic===id?'active':''} onClick={()=>setTopic(id)} aria-pressed={topic===id}><Icon size={15}/><span>{label}</span></button>)}</nav>
  {topic==='thermochemistry'?<div className="thermo-calculator-layout">
   <section className="card thermo-main-panel"><div className="card-kicker">THERMOCHEMISTRY CALCULATORS</div><h2>Energy and reaction enthalpy</h2>
    <label className="form-label calc-field">Calculation<select className="analytics-select" value={mode} onChange={e=>{setMode(e.target.value as Mode);setResult(null);setError('');}}><option value="sample">Sample heat · q = mcΔT</option><option value="calorimeter">Constant-pressure calorimetry</option><option value="formation">Enthalpy of formation method</option><option value="hess">Hess’s law</option></select></label>
    <div className="thermo-input-grid">
     {mode==='sample'&&<>{input('mass','Sample mass','g')}{input('cp','Specific heat capacity','J g⁻¹ K⁻¹')}{input('ti','Initial temperature','°C')}{input('tf','Final temperature','°C')}</>}
     {mode==='calorimeter'&&<>{input('solutionMass','Solution mass','g')}{input('solutionCp','Solution specific heat capacity','J g⁻¹ K⁻¹')}{input('calorimeter','Calorimeter heat capacity','J K⁻¹')}{input('ti','Initial temperature','°C')}{input('tf','Final temperature','°C')}{input('moles','Reacted amount','mol')}</>}
     {mode==='formation'&&<>{input('reactantH','Σ ν ΔfH° reactants','kJ mol⁻¹')}{input('productH1','Σ ν ΔfH° products','kJ mol⁻¹')}</>}
     {mode==='hess'&&<>{input('hess1','Step 1 · ΔH','kJ mol⁻¹')}{input('multiplier1','Step 1 multiplier','signed')}{input('hess2','Step 2 · ΔH','kJ mol⁻¹')}{input('multiplier2','Step 2 multiplier','signed')}{input('hess3','Step 3 · ΔH','kJ mol⁻¹')}{input('multiplier3','Step 3 multiplier','signed')}</>}
    </div>
    <div className="thermo-action-row"><button type="button" className="btn btn-primary" onClick={calculate}>Calculate</button><label className="form-label thermo-sigfig">Significant figures<select className="analytics-select" value={figures} onChange={e=>setFigures(Number(e.target.value))}>{[3,4,5,6,7,8].map(x=><option key={x}>{x}</option>)}</select></label></div>
    {error&&<p className="thermo-error" role="alert">{error}</p>}
   </section>
   <section className="card thermo-main-panel thermo-result-panel"><div className="card-kicker">CALCULATION RESULT</div>{result?<><h2>{result.title}</h2><div className="thermo-result-value">{formatSignificant(result.value,figures)} <small>{result.unit}</small></div><MathEquation expression={result.equation} label="Thermochemistry equation"/><div className="thermo-steps">{result.steps.map((s,i)=><p key={i}><b>{i+1}.</b> {s}</p>)}</div>{result.heatJ!==undefined&&<p className="thermo-footnote">Unrounded heat: {result.heatJ} J</p>}<div className="thermo-diagram"><div className="card-kicker">ENTHALPY PROFILE · SCHEMATIC</div><svg viewBox="0 0 320 120" role="img" aria-label={value<0?'Exothermic profile':'Endothermic profile'}><path d={`M28 ${levels.start} H112 L208 ${levels.end} H292`} fill="none" stroke="var(--accent)" strokeWidth="3"/><path d="M28 12 V100 H300" fill="none" stroke="var(--muted)"/><text x="30" y={levels.start-8} fill="var(--text)" fontSize="9">Reactants</text><text x="208" y={levels.end-8} fill="var(--text)" fontSize="9">Products</text><text x="28" y="114" fill="var(--muted)" fontSize="9">Reaction coordinate</text></svg><p>{value<0?'Exothermic: products lower in enthalpy.':'Endothermic: products higher in enthalpy.'} Schematic, not to scale.</p></div></>:<div className="empty-state"><Thermometer size={18}/><strong>Ready to calculate</strong><p>Enter measured quantities to obtain a result and derivation.</p></div>}</section>
  </div>:topic==='thermodynamics'?<ThermodynamicsPanel />:topic==='equilibrium'?<EquilibriumPanel />:topic==='kinetics'?<KineticsPanel />:topic==='assistant'?<ThermodynamicsAssistantPanel />:<section className="card thermo-main-panel"><div className="card-kicker">{active.label.toUpperCase()}</div><h2>{active.label}</h2><p className="thermo-module-note">{topic==='overview'?'Thermochemistry, thermodynamic state functions and equilibrium solvers are available. Select a module to begin.':'This domain will be implemented in a later phase; no calculator is exposed here yet.'}</p></section>}
  <aside className="card thermo-constants-panel"><div className="card-kicker">FUNDAMENTAL CONSTANTS</div><div className="thermo-constant"><div><span>Gas constant, R</span><small>J mol⁻¹ K⁻¹</small></div><strong>{PHYSICAL_CONSTANTS.gasConstant.toFixed(6)}</strong></div><div className="thermo-constant"><div><span>Faraday constant, F</span><small>C mol⁻¹</small></div><strong>{PHYSICAL_CONSTANTS.faradayConstant.toFixed(2)}</strong></div><div className="thermo-constant"><div><span>Avogadro constant, Nₐ</span><small>mol⁻¹</small></div><strong>{PHYSICAL_CONSTANTS.avogadroConstant.toExponential(5)}</strong></div><div className="thermo-constant"><div><span>Standard pressure, p°</span><small>Pa</small></div><strong>{PHYSICAL_CONSTANTS.standardPressure.toLocaleString('en-US')}</strong></div></aside>
  <section className="card thermo-conventions-panel"><div className="card-kicker">SCIENTIFIC CONVENTIONS</div><div className="thermo-convention"><Thermometer size={15}/><span>Temperature differences have the same numerical value in K and °C.</span></div><div className="thermo-convention"><Waves size={15}/><span>Heat into the defined system is positive; heat released is negative.</span></div><div className="thermo-convention"><Atom size={15}/><span>Display rounding does not change calculation precision.</span></div></section>
 </section></>;
}

type StateMode = 'gibbs' | 'entropy';
function ThermodynamicsPanel() {
 const [mode,setMode] = useState<StateMode>('gibbs');
 const [enthalpy,setEnthalpy] = useState('-100');
 const [entropy,setEntropy] = useState('-200');
 const [temperature,setTemperature] = useState('298.15');
 const [reactants,setReactants] = useState('260');
 const [products,setProducts] = useState('210');
 const [figures,setFigures] = useState(4);
 const [result,setResult] = useState<{title:string;value:number;unit:string;equation:string;steps:string[];crossover?:number|null;classification?:string}|null>(null);
 const [error,setError] = useState('');
 const number = (value:string,label:string) => { if(!value.trim()) throw new RangeError('Enter '+label+'.'); const parsed=Number(value); if(!Number.isFinite(parsed)) throw new RangeError(label+' must be finite.'); return parsed; };
 const calculate = () => {
  try {
   if(mode==='gibbs') {
    const h=number(enthalpy,'reaction enthalpy'),s=number(entropy,'reaction entropy'),t=number(temperature,'temperature');
    const g=calculateGibbsEnergy(h,s,t),cross=calculateCrossoverTemperature(h,s);
    setResult({title:'Standard Gibbs free-energy change',value:g.gibbsKJPerMol,unit:'kJ mol⁻¹',equation:'\\Delta_r G^\\circ = \\Delta_r H^\\circ - T\\Delta_r S^\\circ',classification:g.spontaneity,crossover:cross,steps:['ΔH = '+h+' kJ mol⁻¹','TΔS = '+t+' × '+s+' / 1000 = '+g.entropyTermKJPerMol+' kJ mol⁻¹','ΔG = '+h+' − ('+g.entropyTermKJPerMol+') = '+g.gibbsKJPerMol+' kJ mol⁻¹',g.spontaneity==='standard-state-forward-favoured'?'ΔrG° < 0: the forward direction is favoured in the standard-state comparison.':g.spontaneity==='standard-state-reverse-favoured'?'ΔrG° > 0: the reverse direction is favoured in the standard-state comparison.':'ΔrG° = 0: standard-state reference condition; this alone does not establish the mixture is at equilibrium.']});
   } else {
    const sr=number(reactants,'reactant entropy sum'),sp=number(products,'product entropy sum');
    const x=calculateReactionEntropy([{coefficient:1,standardEntropyJPerMolK:sr}],[{coefficient:1,standardEntropyJPerMolK:sp}]);
    setResult({title:'Standard reaction entropy',value:x.reactionEntropyJPerMolK,unit:'J mol⁻¹ K⁻¹',equation:'\\Delta_r S^\\circ = \\sum_i \\nu_i S_{m,i}^\\circ(\\mathrm{products}) - \\sum_i \\nu_i S_{m,i}^\\circ(\\mathrm{reactants})',steps:['Products sum = '+x.productSum+' J mol⁻¹ K⁻¹','Reactants sum = '+x.reactantSum+' J mol⁻¹ K⁻¹','ΔrS° = '+x.productSum+' − '+x.reactantSum+' = '+x.reactionEntropyJPerMolK+' J mol⁻¹ K⁻¹','Enter stoichiometrically weighted sums for each side of the balanced reaction.']});
   }
   setError('');
  } catch(e) { setResult(null); setError(e instanceof Error?e.message:'Unable to calculate.'); }
 };
 return <div className="thermo-state-layout">
  <section className="card thermo-main-panel">
   <div className="card-kicker">THERMODYNAMIC STATE FUNCTIONS</div><h2>Entropy and Gibbs energy</h2>
   <div className="thermo-mode-switch"><button type="button" className={mode==='gibbs'?'active':''} onClick={()=>{setMode('gibbs');setResult(null);setError('');}}>Gibbs free energy</button><button type="button" className={mode==='entropy'?'active':''} onClick={()=>{setMode('entropy');setResult(null);setError('');}}>Reaction entropy</button></div>
   {mode==='gibbs'?<div className="thermo-input-grid">
    <label className="form-label calc-field">Standard reaction enthalpy, ΔrH°<span className="thermo-unit">kJ mol⁻¹</span><input className="data-input" type="number" step="any" value={enthalpy} onChange={e=>setEnthalpy(e.target.value)}/></label>
    <label className="form-label calc-field">Standard reaction entropy, ΔrS°<span className="thermo-unit">J mol⁻¹ K⁻¹</span><input className="data-input" type="number" step="any" value={entropy} onChange={e=>setEntropy(e.target.value)}/></label>
    <label className="form-label calc-field">Absolute temperature<span className="thermo-unit">K</span><input className="data-input" type="number" min="0" step="any" value={temperature} onChange={e=>setTemperature(e.target.value)}/></label>
   </div>:<div className="thermo-input-grid">
    <label className="form-label calc-field">Σ νSm° reactants<span className="thermo-unit">J mol⁻¹ K⁻¹</span><input className="data-input" type="number" min="0" step="any" value={reactants} onChange={e=>setReactants(e.target.value)}/></label>
    <label className="form-label calc-field">Σ νSm° products<span className="thermo-unit">J mol⁻¹ K⁻¹</span><input className="data-input" type="number" min="0" step="any" value={products} onChange={e=>setProducts(e.target.value)}/></label>
   </div>}
   <div className="thermo-action-row"><button type="button" className="btn btn-primary" onClick={calculate}>Calculate</button><label className="form-label thermo-sigfig">Significant figures<select className="analytics-select" value={figures} onChange={e=>setFigures(Number(e.target.value))}>{[3,4,5,6,7,8].map(x=><option key={x}>{x}</option>)}</select></label></div>
   {error&&<p className="thermo-error" role="alert">{error}</p>}
  </section>
  <section className="card thermo-main-panel thermo-result-panel"><div className="card-kicker">CALCULATION RESULT</div>{result?<><h2>{result.title}</h2><div className="thermo-result-value">{formatSignificant(result.value,figures)} <small>{result.unit}</small></div><MathEquation expression={result.equation} label="Thermodynamic equation"/><div className="thermo-steps">{result.steps.map((step,index)=><p key={index}><b>{index+1}.</b> {step}</p>)}</div>{result.classification&&<div className="thermo-classification"><span>Thermodynamic assessment</span><strong>{result.classification.replace(/-/g, ' ')}</strong></div>}{result.crossover!==undefined&&<p className="thermo-footnote">{result.crossover===null?'No positive finite standard-state crossover temperature for these ΔrH° and ΔrS° values.':'ΔrG° = 0 at '+formatSignificant(result.crossover,figures)+' K (assuming ΔrH° and ΔrS° are temperature-independent).'}</p>}</>:<div className="empty-state"><Activity size={18}/><strong>Ready to calculate</strong><p>Provide standard thermodynamic quantities to calculate ΔrS° or ΔrG°.</p></div>}</section>
 </div>;
}

type EquilibriumMode = 'ice' | 'quotient' | 'conversion';
const equilibriumDefaults: EquilibriumSpecies[] = [
 {name:'A',coefficient:1,side:'reactant',initialConcentrationM:1},
 {name:'B',coefficient:1,side:'reactant',initialConcentrationM:1},
 {name:'C',coefficient:1,side:'product',initialConcentrationM:0}
];
function CoreEquilibriumPanel() {
 const [mode,setMode]=useState<EquilibriumMode>('ice');
 const [species,setSpecies]=useState<EquilibriumSpecies[]>(equilibriumDefaults);
 const [kc,setKc]=useState('4'),[kp,setKp]=useState('4'),[deltaN,setDeltaN]=useState('1'),[temperature,setTemperature]=useState('298.15'),[figures,setFigures]=useState(4);
 const [result,setResult]=useState<any>(null),[error,setError]=useState('');
 const num=(v:string,label:string)=>{if(!v.trim())throw new RangeError('Enter '+label+'.');const x=Number(v);if(!Number.isFinite(x))throw new RangeError(label+' must be finite.');return x;};
 const update=(i:number,key:keyof EquilibriumSpecies,value:string)=>setSpecies(old=>old.map((x,j)=>j!==i?x:{...x,[key]:key==='name'||key==='side'?value:Number(value)}));
 const calculate=()=>{
  try {
   if(mode==='conversion') {
    const t=num(temperature,'temperature'),dn=num(deltaN,'Δn(g)');
    if(!Number.isInteger(dn))throw new RangeError('Δn(g) must be an integer stoichiometric gas-mole change.');
    const a=convertKcToKp(num(kc,'Kc'),dn,t),b=convertKpToKc(num(kp,'Kp'),dn,t);
    setResult({title:'Ideal-gas equilibrium constants',value:a.kp,unit:'Kp',equation:'K_p=K_c\\left(\\frac{RTc^\\circ}{p^\\circ}\\right)^{\\Delta n_g}',steps:['Δn(g) = '+dn,'RTc°/p° = '+a.factor,'Kp from entered Kc = '+a.kp,'Kc from entered Kp = '+b.kc],note:'Dimensionless constants use c° = 1 mol L⁻¹ and p° = 100 kPa. Ideal-gas assumption.'});
   } else {
    const q=calculateReactionQuotient(species);
    if(mode==='quotient') {
     const k=num(kc,'Kc'),direction=q.quotient<k?'forward':q.quotient>k?'reverse':'equilibrium';
     const dg=q.quotient>0?calculateReactionGibbsEnergyFromQuotient(q.quotient,k,num(temperature,'temperature')).gibbsJPerMol:null;
     setResult({title:'Reaction quotient',value:q.quotient,unit:'Qc',equation:'Q_c=\\frac{\\prod_i(a_i)^{\\nu_i}\\;(\\mathrm{products})}{\\prod_j(a_j)^{|\\nu_j|}\\;(\\mathrm{reactants})}',steps:['Qc = '+q.quotient,'Kc = '+k,'Q < K: forward direction favoured; Q > K: reverse direction favoured.','Current comparison: '+direction+(dg===null?' (Q = 0; forward direction is favoured).':' ; ΔrG = '+dg+' J mol⁻¹')],note:'Activities are aᵢ = cᵢ/c°, with c° = 1 mol L⁻¹. Enter species from the balanced reaction.'});
    } else {
     const k=num(kc,'Kc'),x=solveEquilibriumExtent(species,k);
     setResult({title:'Equilibrium composition · ICE solution',value:x.extentM,unit:'mol L⁻¹ extent',equation:'c_{i,\\mathrm{eq}}=c_{i,0}+\\nu_i\\xi,\\qquad Q_c(\\xi)=K_c',states:x.states.map(s=>({name:s.name,initial:s.initialConcentrationM,change:s.stoichiometricCoefficient*x.extentM,equilibrium:s.equilibriumConcentrationM})),steps:['Solved reaction extent ξ = '+x.extentM+' mol L⁻¹','Final Qc = '+x.quotient+'; target Kc = '+k,'Logarithmic residual = '+x.logResidual,'Bisection iterations = '+x.iterations+'; converged = '+x.converged],note:'One independent reaction, ideal concentration activities and constant volume. Non-negative concentrations are enforced.'});
    }
   }
   setError('');
  } catch(e) {setResult(null);setError(e instanceof Error?e.message:'Unable to calculate.');}
 };
 return <div className="thermo-equilibrium-layout">
  <section className="card thermo-main-panel">
   <div className="card-kicker">CHEMICAL EQUILIBRIUM</div><h2>Reaction quotient and ICE solver</h2>
   <div className="thermo-mode-switch"><button type="button" className={mode==='ice'?'active':''} onClick={()=>{setMode('ice');setResult(null);setError('');}}>ICE table</button><button type="button" className={mode==='quotient'?'active':''} onClick={()=>{setMode('quotient');setResult(null);setError('');}}>Reaction quotient</button><button type="button" className={mode==='conversion'?'active':''} onClick={()=>{setMode('conversion');setResult(null);setError('');}}>Kc / Kp</button></div>
   {mode==='conversion'?<div className="thermo-input-grid">
    <label className="form-label calc-field">Kc<span className="thermo-unit">dimensionless</span><input className="data-input" type="number" min="0" step="any" value={kc} onChange={e=>setKc(e.target.value)}/></label>
    <label className="form-label calc-field">Kp<span className="thermo-unit">dimensionless</span><input className="data-input" type="number" min="0" step="any" value={kp} onChange={e=>setKp(e.target.value)}/></label>
    <label className="form-label calc-field">Δn(g)<span className="thermo-unit">gas products − gas reactants</span><input className="data-input" type="number" step="1" value={deltaN} onChange={e=>setDeltaN(e.target.value)}/></label>
    <label className="form-label calc-field">Temperature<span className="thermo-unit">K</span><input className="data-input" type="number" min="0" step="any" value={temperature} onChange={e=>setTemperature(e.target.value)}/></label>
   </div>:<>
    <label className="form-label calc-field">Equilibrium constant, Kc<span className="thermo-unit">dimensionless · c° = 1 mol L⁻¹</span><input className="data-input" type="number" min="0" step="any" value={kc} onChange={e=>setKc(e.target.value)}/></label>
    {mode==='quotient'&&<label className="form-label calc-field">Temperature<span className="thermo-unit">K · for ΔrG</span><input className="data-input" type="number" min="0" step="any" value={temperature} onChange={e=>setTemperature(e.target.value)}/></label>}
    <div className="thermo-species-table"><div className="thermo-species-header"><strong>Species</strong><strong>Side</strong><strong>ν</strong><strong>Initial · mol L⁻¹</strong><span/></div>
    {species.map((item,index)=><div className="thermo-species-row" key={index}>
     <input aria-label={'Species '+(index+1)+' name'} value={item.name} onChange={e=>update(index,'name',e.target.value)}/>
     <select aria-label={'Species '+(index+1)+' side'} value={item.side} onChange={e=>update(index,'side',e.target.value)}><option value="reactant">Reactant</option><option value="product">Product</option></select>
     <input aria-label={'Species '+(index+1)+' coefficient'} type="number" min="0" step="any" value={item.coefficient} onChange={e=>update(index,'coefficient',e.target.value)}/>
     <input aria-label={'Species '+(index+1)+' initial concentration'} type="number" min="0" step="any" value={item.initialConcentrationM} onChange={e=>update(index,'initialConcentrationM',e.target.value)}/>
     <button type="button" aria-label={'Remove '+item.name} disabled={species.length<=2} onClick={()=>setSpecies(old=>old.filter((_,i)=>i!==index))}>×</button>
    </div>)}</div>
    <button type="button" className="btn btn-quiet" onClick={()=>setSpecies(old=>[...old,{name:'X'+(old.length+1),coefficient:1,side:'product',initialConcentrationM:0}])}>Add species</button>
   </>}
   <div className="thermo-action-row"><button type="button" className="btn btn-primary" onClick={calculate}>Calculate</button><label className="form-label thermo-sigfig">Significant figures<select className="analytics-select" value={figures} onChange={e=>setFigures(Number(e.target.value))}>{[3,4,5,6,7,8].map(x=><option key={x}>{x}</option>)}</select></label></div>
   {error&&<p className="thermo-error" role="alert">{error}</p>}
  </section>
  <section className="card thermo-main-panel thermo-result-panel"><div className="card-kicker">EQUILIBRIUM RESULT</div>{result?<><h2>{result.title}</h2><div className="thermo-result-value">{formatSignificant(result.value,figures)} <small>{result.unit}</small></div><MathEquation expression={result.equation} label="Chemical equilibrium equation"/>{result.states&&<div className="thermo-ice-table"><div className="thermo-ice-header"><span>Species</span><span>Initial</span><span>Change</span><span>Equilibrium</span></div>{result.states.map((s:any)=><div key={s.name} className="thermo-ice-row"><strong>{s.name}</strong><span>{formatSignificant(s.initial,figures)}</span><span>{formatSignificant(s.change,figures)}</span><span>{formatSignificant(s.equilibrium,figures)}</span></div>)}</div>}<div className="thermo-steps">{result.steps.map((s:string,i:number)=><p key={i}><b>{i+1}.</b> {s}</p>)}</div>{result.note&&<p className="thermo-footnote">{result.note}</p>}</>:<div className="empty-state"><Scale size={18}/><strong>Ready to calculate</strong><p>Define the balanced reaction and initial concentrations, then calculate Qc or solve the ICE table.</p></div>}</section>
 </div>;
}


type AdvancedTab = 'core' | 'lechatelier' | 'acidbase' | 'activities';
function EquilibriumPanel() {
 const [tab,setTab]=useState<AdvancedTab>('core');
 const tabs:Array<{id:AdvancedTab;label:string}>=[{id:'core',label:'ICE & constants'},{id:'lechatelier',label:'Le Chatelier'},{id:'acidbase',label:'Acid–base'},{id:'activities',label:'Activities & sensitivity'}];
 return <div className="thermo-advanced-equilibrium">
  <nav className="thermo-mode-switch" aria-label="Advanced equilibrium tools">{tabs.map(item=><button key={item.id} type="button" className={tab===item.id?'active':''} aria-pressed={tab===item.id} onClick={()=>setTab(item.id)}>{item.label}</button>)}</nav>
  {tab==='core'?<CoreEquilibriumPanel/>:tab==='lechatelier'?<LeChatelierPanel/>:tab==='acidbase'?<AcidBasePanel/>:<ActivitySensitivityPanel/>}
 </div>;
}

function LeChatelierPanel() {
 const [species,setSpecies]=useState<EquilibriumSpecies[]>(equilibriumDefaults.map(x=>({...x})));
 const [kc,setKc]=useState('4'),[mode,setMode]=useState<'concentration'|'volume'|'temperature'>('concentration');
 const [speciesIndex,setSpeciesIndex]=useState(0),[delta,setDelta]=useState('0.5'),[volumeRatio,setVolumeRatio]=useState('0.5');
 const [t1,setT1]=useState('298.15'),[t2,setT2]=useState('350'),[enthalpy,setEnthalpy]=useState('-50');
 const [figures,setFigures]=useState(4),[result,setResult]=useState<any>(null),[error,setError]=useState('');
 const number=(v:string,label:string)=>{if(!v.trim())throw new RangeError('Enter '+label+'.');const x=Number(v);if(!Number.isFinite(x))throw new RangeError(label+' must be finite.');return x;};
 const run=()=>{
  try {
   const k=number(kc,'Kc');
   const perturbation=mode==='concentration'
    ?{type:'concentration' as const,speciesIndex,deltaM:number(delta,'concentration change')}
    :mode==='volume'
     ?{type:'volume' as const,volumeRatio:number(volumeRatio,'final-to-initial volume ratio')}
     :{type:'temperature' as const,referenceTemperatureK:number(t1,'reference temperature'),targetTemperatureK:number(t2,'target temperature'),reactionEnthalpyKJPerMol:number(enthalpy,'reaction enthalpy')};
   const x=simulateEquilibriumPerturbation(species,k,perturbation);
   setResult(x);setError('');
  } catch(e){setResult(null);setError(e instanceof Error?e.message:'Unable to simulate.');}
 };
 return <div className="thermo-equilibrium-layout">
  <section className="card thermo-main-panel">
   <div className="card-kicker">LE CHATELIER RESPONSE</div><h2>Equilibrium perturbation explorer</h2>
   <p className="thermo-module-note">Define one balanced reaction. Apply a concentration, volume or temperature perturbation, then recalculate the equilibrium composition with the numerical ICE solver. Volume changes uniformly scale the entered dissolved-species concentrations.</p>
   <label className="form-label calc-field">Equilibrium constant, Kc<span className="thermo-unit">dimensionless</span><input className="data-input" type="number" min="0" step="any" value={kc} onChange={e=>setKc(e.target.value)}/></label>
   <div className="thermo-species-table"><div className="thermo-species-header"><strong>Species</strong><strong>Side</strong><strong>ν</strong><strong>Initial · mol L⁻¹</strong><span/></div>
    {species.map((item,index)=><div className="thermo-species-row" key={index}>
     <input aria-label={'Species '+(index+1)+' name'} value={item.name} onChange={e=>setSpecies(old=>old.map((x,i)=>i===index?{...x,name:e.target.value}:x))}/>
     <select aria-label={'Species '+(index+1)+' side'} value={item.side} onChange={e=>setSpecies(old=>old.map((x,i)=>i===index?{...x,side:e.target.value as 'reactant'|'product'}:x))}><option value="reactant">Reactant</option><option value="product">Product</option></select>
     <input aria-label={'Species '+(index+1)+' coefficient'} type="number" min="0" step="any" value={item.coefficient} onChange={e=>setSpecies(old=>old.map((x,i)=>i===index?{...x,coefficient:Number(e.target.value)}:x))}/>
     <input aria-label={'Species '+(index+1)+' initial concentration'} type="number" min="0" step="any" value={item.initialConcentrationM} onChange={e=>setSpecies(old=>old.map((x,i)=>i===index?{...x,initialConcentrationM:Number(e.target.value)}:x))}/>
     <button type="button" aria-label={'Remove '+item.name} disabled={species.length<=2} onClick={()=>setSpecies(old=>old.filter((_,i)=>i!==index))}>×</button>
    </div>)}
   </div>
   <button type="button" className="btn btn-quiet" onClick={()=>setSpecies(old=>[...old,{name:'X'+(old.length+1),coefficient:1,side:'product',initialConcentrationM:0}])}>Add species</button>
   <div className="thermo-mode-switch"><button type="button" className={mode==='concentration'?'active':''} onClick={()=>setMode('concentration')}>Concentration</button><button type="button" className={mode==='volume'?'active':''} onClick={()=>setMode('volume')}>Volume</button><button type="button" className={mode==='temperature'?'active':''} onClick={()=>setMode('temperature')}>Temperature</button></div>
   <div className="thermo-input-grid">
    {mode==='concentration'?<><label className="form-label calc-field">Perturbed species<select className="analytics-select" value={speciesIndex} onChange={e=>setSpeciesIndex(Number(e.target.value))}>{species.map((s,i)=><option key={i} value={i}>{s.name} · {s.side}</option>)}</select></label><label className="form-label calc-field">Concentration change<span className="thermo-unit">mol L⁻¹ · signed</span><input className="data-input" type="number" step="any" value={delta} onChange={e=>setDelta(e.target.value)}/></label></>:mode==='volume'?<label className="form-label calc-field">Final / initial volume<span className="thermo-unit">V₂ / V₁ · &gt; 0</span><input className="data-input" type="number" min="0" step="any" value={volumeRatio} onChange={e=>setVolumeRatio(e.target.value)}/></label>:<><label className="form-label calc-field">Reference temperature<span className="thermo-unit">K</span><input className="data-input" type="number" min="0" step="any" value={t1} onChange={e=>setT1(e.target.value)}/></label><label className="form-label calc-field">Target temperature<span className="thermo-unit">K</span><input className="data-input" type="number" min="0" step="any" value={t2} onChange={e=>setT2(e.target.value)}/></label><label className="form-label calc-field">Standard reaction enthalpy<span className="thermo-unit">kJ mol⁻¹</span><input className="data-input" type="number" step="any" value={enthalpy} onChange={e=>setEnthalpy(e.target.value)}/></label></>}
   </div>
   <div className="thermo-action-row"><button type="button" className="btn btn-primary" onClick={run}>Simulate response</button><label className="form-label thermo-sigfig">Significant figures<select className="analytics-select" value={figures} onChange={e=>setFigures(Number(e.target.value))}>{[3,4,5,6,7,8].map(x=><option key={x}>{x}</option>)}</select></label></div>
   {error&&<p className="thermo-error" role="alert">{error}</p>}
  </section>
  <section className="card thermo-main-panel thermo-result-panel"><div className="card-kicker">EQUILIBRIUM RESPONSE</div>{result?<><h2>Before and after</h2><div className="thermo-classification"><span>Equilibrium constant</span><strong>{formatSignificant(result.before.equilibriumConstant,figures)} → {formatSignificant(result.after.equilibriumConstant,figures)}</strong></div><div className="thermo-ice-table"><div className="thermo-ice-header"><span>Species</span><span>Before</span><span>After</span><span>Δ concentration</span></div>{result.after.states.map((s:any,i:number)=>{const before=result.before.states.find((v:any)=>v.name===s.name);const old=before?.equilibriumConcentrationM??0;return <div className="thermo-ice-row" key={s.name}><strong>{s.name}</strong><span>{formatSignificant(old,figures)}</span><span>{formatSignificant(s.equilibriumConcentrationM,figures)}</span><span>{formatSignificant(s.equilibriumConcentrationM-old,figures)}</span></div>;})}</div><MathEquation expression="\\ln\\frac{K_2}{K_1}=-\\frac{\\Delta_rH^\\circ}{R}\\left(\\frac{1}{T_2}-\\frac{1}{T_1}\\right)" label="van ’t Hoff relation"/><p className="thermo-footnote">{result.explanation}</p></>:<div className="empty-state"><Scale size={18}/><strong>Ready to simulate</strong><p>Apply a controlled perturbation to compare the resulting equilibrium composition.</p></div>}</section>
 </div>;
}

function AcidBasePanel() {
 const [concentration,setConcentration]=useState('0.1'),[ka,setKa]=useState('1.8e-5'),[kw,setKw]=useState('1e-14'),[figures,setFigures]=useState(4);
 const [result,setResult]=useState<ReturnType<typeof solveWeakAcidEquilibrium>|null>(null),[error,setError]=useState('');
 const calculate=()=>{try{const x=solveWeakAcidEquilibrium(number(concentration),number(ka),number(kw));setResult(x);setError('');}catch(e){setResult(null);setError(e instanceof Error?e.message:'Unable to solve.');}};
 const number=(v:string)=>{if(!v.trim())throw new RangeError('Complete all inputs.');const x=Number(v);if(!Number.isFinite(x))throw new RangeError('Inputs must be finite numbers.');return x;};
 const field=(label:string,value:string,onChange:(v:string)=>void,unit:string)=><label className="form-label calc-field">{label}<span className="thermo-unit">{unit}</span><input className="data-input" type="number" min="0" step="any" value={value} onChange={e=>onChange(e.target.value)}/></label>;
 return <div className="thermo-state-layout">
  <section className="card thermo-main-panel"><div className="card-kicker">WEAK ACID EQUILIBRIUM</div><h2>Monoprotic acid speciation</h2><p className="thermo-module-note">Solve HA ⇌ H⁺ + A⁻ together with water autoionization and electroneutrality. This is an equilibrium-speciation model, not a replacement for the existing general pH calculator.</p>
   <div className="thermo-input-grid">{field('Analytical acid concentration',concentration,setConcentration,'mol L⁻¹')}{field('Acid dissociation constant, Ka',ka,setKa,'dimensionless')}{field('Water ion product, Kw',kw,setKw,'dimensionless')}</div>
   <div className="thermo-action-row"><button type="button" className="btn btn-primary" onClick={calculate}>Solve speciation</button><label className="form-label thermo-sigfig">Significant figures<select className="analytics-select" value={figures} onChange={e=>setFigures(Number(e.target.value))}>{[3,4,5,6,7,8].map(x=><option key={x}>{x}</option>)}</select></label></div>
   {error&&<p className="thermo-error" role="alert">{error}</p>}
  </section>
  <section className="card thermo-main-panel thermo-result-panel"><div className="card-kicker">ACID–BASE RESULT</div>{result?<><h2>Equilibrium speciation</h2><div className="thermo-result-value">pH {formatSignificant(result.pH,figures)}</div><MathEquation expression="K_a=\\frac{[H^+][A^-]}{[HA]},\\quad K_w=[H^+][OH^-]" label="Acid and water equilibria"/><div className="thermo-ice-table"><div className="thermo-ice-header"><span>Species</span><span>Concentration</span><span>Fraction</span><span/></div><div className="thermo-ice-row"><strong>HA</strong><span>{formatSignificant(result.acidM,figures)} M</span><span>{formatSignificant(1-result.fractionDissociated,figures)}</span><span/></div><div className="thermo-ice-row"><strong>A⁻</strong><span>{formatSignificant(result.conjugateBaseM,figures)} M</span><span>{formatSignificant(result.fractionDissociated,figures)}</span><span/></div><div className="thermo-ice-row"><strong>H⁺</strong><span>{formatSignificant(result.hydrogenM,figures)} M</span><span>—</span><span/></div><div className="thermo-ice-row"><strong>OH⁻</strong><span>{formatSignificant(result.hydroxideM,figures)} M</span><span>—</span><span/></div></div><p className="thermo-footnote">Charge-balance residual: {result.chargeBalanceResidualM.toExponential(3)} mol L⁻¹. Bisection iterations: {result.iterations}. Assumes an ideal dilute solution and a single monoprotic weak acid.</p></>:<div className="empty-state"><Atom size={18}/><strong>Ready to solve</strong><p>Enter total acid concentration and Ka to calculate the equilibrium distribution.</p></div>}</section>
 </div>;
}

const activityDefaults:ChargedSpecies[]=[
 {name:'A+',concentrationM:0.01,charge:1,coefficient:1,side:'reactant'},
 {name:'B−',concentrationM:0.01,charge:-1,coefficient:1,side:'reactant'},
 {name:'AB',concentrationM:0.001,charge:0,coefficient:1,side:'product'}
];
function ActivitySensitivityPanel() {
 const [species,setSpecies]=useState<ChargedSpecies[]>(activityDefaults),[result,setResult]=useState<any>(null),[error,setError]=useState('');
 const [sensitivity,setSensitivity]=useState<any>(null),[kc,setKc]=useState('4'),[figures,setFigures]=useState(4);
 const calculate=()=>{try{const x=calculateActivityReactionQuotient(species);const k=Number(kc);if(!Number.isFinite(k)||k<=0)throw new RangeError('Sensitivity reference Kc must be finite and positive.');const s=analyzeEquilibriumSensitivity(equilibriumDefaults,k);setResult(x);setSensitivity(s);setError('');}catch(e){setResult(null);setSensitivity(null);setError(e instanceof Error?e.message:'Unable to calculate.');}};
 const update=(i:number,key:keyof ChargedSpecies,value:string)=>setSpecies(old=>old.map((x,j)=>j!==i?x:{...x,[key]:key==='name'||key==='side'?value:Number(value)}));
 return <div className="thermo-equilibrium-layout">
  <section className="card thermo-main-panel"><div className="card-kicker">NON-IDEAL SOLUTION CORRECTIONS</div><h2>Activities and sensitivity</h2><p className="thermo-module-note">Estimate aqueous activity coefficients with the Davies equation at 25 °C. Activities use aᵢ = γᵢcᵢ/c° with c° = 1 mol L⁻¹. Enter dissolved species only; pure solids and liquids are excluded from the reaction quotient.</p>
   <div className="thermo-species-table"><div className="thermo-species-header"><strong>Species</strong><strong>Side</strong><strong>ν</strong><strong>Concentration · M</strong><span/></div>{species.map((item,index)=><div className="thermo-species-row" key={index}>
    <input aria-label={'Activity species '+(index+1)} value={item.name} onChange={e=>update(index,'name',e.target.value)}/>
    <select aria-label={'Activity side '+(index+1)} value={item.side} onChange={e=>update(index,'side',e.target.value)}><option value="reactant">Reactant</option><option value="product">Product</option></select>
    <input aria-label={'Activity coefficient '+(index+1)} type="number" min="0" step="any" value={item.coefficient} onChange={e=>update(index,'coefficient',e.target.value)}/>
    <input aria-label={'Activity concentration '+(index+1)} type="number" min="0" step="any" value={item.concentrationM} onChange={e=>update(index,'concentrationM',e.target.value)}/>
    <button type="button" aria-label={'Remove '+item.name} disabled={species.length<=2} onClick={()=>setSpecies(old=>old.filter((_,i)=>i!==index))}>×</button>
   </div>)}</div>
   <div className="thermo-input-grid"><label className="form-label calc-field">Sensitivity reference Kc<span className="thermo-unit">dimensionless</span><input className="data-input" type="number" min="0" step="any" value={kc} onChange={e=>setKc(e.target.value)}/></label></div>
   <div className="thermo-species-charge-list">{species.map((item,index)=><label key={index} className="form-label calc-field">{item.name} charge<input className="data-input" type="number" step="1" value={item.charge} onChange={e=>update(index,'charge',e.target.value)}/></label>)}</div>
   <div className="thermo-action-row"><button type="button" className="btn btn-primary" onClick={calculate}>Calculate activities</button><label className="form-label thermo-sigfig">Significant figures<select className="analytics-select" value={figures} onChange={e=>setFigures(Number(e.target.value))}>{[3,4,5,6,7,8].map(x=><option key={x}>{x}</option>)}</select></label></div>
   {error&&<p className="thermo-error" role="alert">{error}</p>}
  </section>
  <section className="card thermo-main-panel thermo-result-panel"><div className="card-kicker">ACTIVITY & SENSITIVITY RESULT</div>{result?<><h2>Activity-corrected reaction quotient</h2><div className="thermo-result-value">{Number.isFinite(result.quotient)?formatSignificant(result.quotient,figures):'∞'} <small>Qa</small></div><div className="thermo-classification"><span>Ionic strength</span><strong>{formatSignificant(result.ionicStrengthM,figures)} mol L⁻¹</strong></div><div className="thermo-ice-table"><div className="thermo-ice-header"><span>Species</span><span>γᵢ</span><span>Activity</span><span>Charge</span></div>{result.species.map((s:any)=><div className="thermo-ice-row" key={s.name}><strong>{s.name}</strong><span>{formatSignificant(s.activityCoefficient,figures)}</span><span>{formatSignificant(s.activity,figures)}</span><span>{s.charge}</span></div>)}</div><div className="thermo-classification"><span>Local extent sensitivity · ∂ξ / ∂ln K</span><strong>{formatSignificant(sensitivity.extentDerivativePerLogK,figures)} M</strong></div><p className="thermo-footnote">{result.warning} Sensitivity is a local finite-difference estimate for the default one-reaction example, not a global uncertainty interval.</p></>:<div className="empty-state"><Activity size={18}/><strong>Ready to calculate</strong><p>Calculate ionic strength, Davies activity coefficients and an activity-based quotient.</p></div>}</section>
 </div>;
}


type KineticsMode = 'arrhenius' | 'integrated' | 'fit';
function KineticsPanel() {
 const [mode,setMode]=useState<KineticsMode>('arrhenius');
 const [k1,setK1]=useState('0.01'),[activation,setActivation]=useState('50'),[t1,setT1]=useState('298.15'),[t2,setT2]=useState('350');
 const [order,setOrder]=useState<ReactionOrder>(1),[initial,setInitial]=useState('1'),[rateConstant,setRateConstant]=useState('0.1'),[time,setTime]=useState('2');
 const [data,setData]=useState('0, 1.000\n1, 0.779\n2, 0.607\n3, 0.472\n4, 0.368'),[timeUnit,setTimeUnit]=useState('s');
 const [figures,setFigures]=useState(4);
 const [result,setResult]=useState<any>(null),[fitResult,setFitResult]=useState<ReturnType<typeof fitReactionOrder>|null>(null),[error,setError]=useState('');
 const number=(value:string,label:string)=>{if(!value.trim())throw new RangeError('Enter '+label+'.');const parsed=Number(value);if(!Number.isFinite(parsed))throw new RangeError(label+' must be finite.');return parsed;};
 const calculate=()=>{
  try{
   if(mode==='arrhenius'){
    const x=calculateArrheniusRateConstant(number(k1,'reference rate constant'),number(activation,'activation energy'),number(t1,'reference temperature'),number(t2,'target temperature'));
    setResult({title:'Temperature-dependent rate constant',value:x.targetRateConstant,unit:'same units as k₁',equation:'\\ln\\frac{k_2}{k_1}=-\\frac{E_a}{R}\\left(\\frac{1}{T_2}-\\frac{1}{T_1}\\right)',steps:[`Eₐ = ${x.activationEnergyJPerMol} J mol⁻¹`,`Exponent = ${x.exponent}`,`k₂ = ${k1} × exp(${x.exponent}) = ${x.targetRateConstant}`,'Assumes the same reaction mechanism and a temperature-independent activation energy over the interval.']});
    setFitResult(null);
   }else if(mode==='integrated'){
    const x=calculateIntegratedRateLaw(order,number(initial,'initial concentration'),number(rateConstant,'rate constant'),number(time,'elapsed time'));
    setResult({title:'Integrated rate-law result',value:x.concentration,unit:'mol L⁻¹',equation:x.equation,steps:[`Reaction order = ${order}`,`[A] at t = ${x.concentration} mol L⁻¹`,`Instantaneous rate = ${x.rate} mol L⁻¹ s⁻¹`,`Half-life = ${x.halfLife===null?'undefined for k = 0':x.halfLife+' s'}`,`Rate-constant unit: ${x.rateConstantUnit}`]});
    setFitResult(null);
   }else{
    const rows:KineticPoint[]=[];
    data.split(/\\r?\\n/).map(line=>line.trim()).filter(Boolean).forEach((line,index)=>{
     const parts=line.split(/[,;\\t ]+/).filter(Boolean);
     const t=Number(parts[0]),c=Number(parts[1]);
     if(parts.length<2||!Number.isFinite(t)||!Number.isFinite(c)){
      if(index===0&&rows.length===0)return;
      throw new RangeError('Each data row must contain numeric time and concentration values.');
     }
     rows.push({time:t,concentration:c});
    });
    const x=fitReactionOrder(rows);
    setFitResult(x);setResult(null);
   }
   setError('');
  }catch(e){setResult(null);setFitResult(null);setError(e instanceof Error?e.message:'Unable to calculate kinetics.');}
 };
 const modes:Array<{id:KineticsMode;label:string}>=[{id:'arrhenius',label:'Arrhenius'},{id:'integrated',label:'Integrated laws'},{id:'fit',label:'Fit experimental data'}];
 const minTime=fitResult?.points[0].time??0,maxTime=fitResult?.points[fitResult.points.length-1].time??1;
 const concentrations=fitResult?[...fitResult.points.map(p=>p.concentration),...fitResult.bestFit.nonlinear.predictions]:[0,1];
 const minC=Math.min(...concentrations),maxC=Math.max(...concentrations),rangeC=Math.max(maxC-minC,1e-12);
 const xCoord=(t:number)=>24+272*(t-minTime)/Math.max(maxTime-minTime,1e-12);
 const yCoord=(c:number)=>116-92*(c-minC)/rangeC;
 const observedLine=fitResult?fitResult.points.map(p=>xCoord(p.time)+','+yCoord(p.concentration)).join(' '):'';
 const predictedLine=fitResult?fitResult.points.map((p,i)=>xCoord(p.time)+','+yCoord(fitResult.bestFit.nonlinear.predictions[i])).join(' '):'';
 const residualMax=fitResult?Math.max(...fitResult.bestFit.nonlinear.residuals.map(Math.abs),1e-12):1;
 const fitRateUnit=fitResult?.bestOrder===0?'mol L⁻¹ '+timeUnit+'⁻¹':fitResult?.bestOrder===1?timeUnit+'⁻¹':'L mol⁻¹ '+timeUnit+'⁻¹';
 return <div className="thermo-kinetics">
  <nav className="thermo-mode-switch" aria-label="Kinetics calculators">{modes.map(item=><button type="button" key={item.id} className={mode===item.id?'active':''} aria-pressed={mode===item.id} onClick={()=>{setMode(item.id);setError('');setResult(null);setFitResult(null);}}>{item.label}</button>)}</nav>
  <div className="thermo-state-layout">
   <section className="card thermo-main-panel">
    <div className="card-kicker">CHEMICAL KINETICS</div>
    <h2>{mode==='arrhenius'?'Arrhenius temperature dependence':mode==='integrated'?'Integrated rate-law calculator':'Experimental kinetic-model fitting'}</h2>
    <p className="thermo-module-note">{mode==='arrhenius'?'Estimate how a rate constant changes with absolute temperature and activation energy.':mode==='integrated'?'Calculate concentration, instantaneous rate and half-life for zero-, first- or second-order reactions.': 'Compare zero-, first- and second-order models against measured time–concentration data. Nonlinear fitting minimizes concentration-space residuals.'}</p>
    {mode==='arrhenius'?<div className="thermo-input-grid">
     <label className="form-label calc-field">Reference rate constant, k₁<span className="thermo-unit">use consistent units for k₁ and k₂</span><input className="data-input" type="number" min="0" step="any" value={k1} onChange={e=>setK1(e.target.value)}/></label>
     <label className="form-label calc-field">Activation energy, Eₐ<span className="thermo-unit">kJ mol⁻¹</span><input className="data-input" type="number" min="0" step="any" value={activation} onChange={e=>setActivation(e.target.value)}/></label>
     <label className="form-label calc-field">Reference temperature, T₁<span className="thermo-unit">K</span><input className="data-input" type="number" min="0" step="any" value={t1} onChange={e=>setT1(e.target.value)}/></label>
     <label className="form-label calc-field">Target temperature, T₂<span className="thermo-unit">K</span><input className="data-input" type="number" min="0" step="any" value={t2} onChange={e=>setT2(e.target.value)}/></label>
    </div>:mode==='integrated'?<>
     <label className="form-label calc-field">Reaction order<select className="analytics-select" value={order} onChange={e=>setOrder(Number(e.target.value) as ReactionOrder)}><option value={0}>Zero order</option><option value={1}>First order</option><option value={2}>Second order</option></select></label>
     <div className="thermo-input-grid">
      <label className="form-label calc-field">Initial concentration, [A]₀<span className="thermo-unit">mol L⁻¹</span><input className="data-input" type="number" min="0" step="any" value={initial} onChange={e=>setInitial(e.target.value)}/></label>
      <label className="form-label calc-field">Rate constant, k<span className="thermo-unit">{order===0?'mol L⁻¹ s⁻¹':order===1?'s⁻¹':'L mol⁻¹ s⁻¹'}</span><input className="data-input" type="number" min="0" step="any" value={rateConstant} onChange={e=>setRateConstant(e.target.value)}/></label>
      <label className="form-label calc-field">Elapsed time, t<span className="thermo-unit">s</span><input className="data-input" type="number" min="0" step="any" value={time} onChange={e=>setTime(e.target.value)}/></label>
     </div>
    </>:<div className="thermo-fit-inputs"><label className="form-label calc-field">Experimental data<span className="thermo-unit">two columns: time, concentration · one observation per line</span><textarea className="data-input thermo-kinetics-data" rows={8} value={data} onChange={e=>setData(e.target.value)} spellCheck={false}/></label><label className="form-label calc-field thermo-time-unit">Time unit<select className="analytics-select" value={timeUnit} onChange={e=>setTimeUnit(e.target.value)}><option value="s">Seconds (s)</option><option value="min">Minutes (min)</option><option value="h">Hours (h)</option></select></label></div>}
    <div className="thermo-action-row"><button type="button" className="btn btn-primary" onClick={calculate}>{mode==='fit'?'Fit kinetic models':'Calculate'}</button><label className="form-label thermo-sigfig">Significant figures<select className="analytics-select" value={figures} onChange={e=>setFigures(Number(e.target.value))}>{[3,4,5,6,7,8].map(x=><option key={x}>{x}</option>)}</select></label></div>
    {error&&<p className="thermo-error" role="alert">{error}</p>}
   </section>
   <section className="card thermo-main-panel thermo-result-panel">
    <div className="card-kicker">KINETIC ANALYSIS</div>
    {result?<><h2>{result.title}</h2><div className="thermo-result-value">{formatSignificant(result.value,figures)} <small>{result.unit}</small></div><MathEquation expression={result.equation} label="Kinetics equation"/><div className="thermo-steps">{result.steps.map((step:string,index:number)=><p key={index}><b>{index+1}.</b> {step}</p>)}</div></>:fitResult?<><h2>Best-supported model: {fitResult.bestOrder === 0?'zero':fitResult.bestOrder===1?'first':'second'} order</h2><div className="thermo-result-value">{formatSignificant(fitResult.bestFit.nonlinear.rateConstant,figures)} <small>{fitRateUnit}</small></div><div className="thermo-classification"><span>Nonlinear concentration-space R²</span><strong>{formatSignificant(fitResult.bestFit.nonlinear.rSquared,figures)}</strong></div><div className="thermo-kinetics-fit-grid"><div><span>RMSE</span><strong>{formatSignificant(fitResult.bestFit.nonlinear.rmse,figures)} M</strong></div><div><span>Approx. standard error of k</span><strong>{fitResult.bestFit.nonlinear.standardError===null?'—':formatSignificant(fitResult.bestFit.nonlinear.standardError,figures)}</strong></div><div><span>Linearized R²</span><strong>{formatSignificant(fitResult.bestFit.linearized.rSquared,figures)}</strong></div></div><MathEquation expression={fitResult.bestOrder===0?'[A]=[A]_0-kt':fitResult.bestOrder===1?'[A]=[A]_0e^{-kt}':'[A]=\\frac{[A]_0}{1+k[A]_0t}'} label="Selected integrated model"/><p className="thermo-footnote">{fitResult.method}</p></>:<div className="empty-state"><Gauge size={18}/><strong>Ready for kinetic analysis</strong><p>Choose a model or paste experimental observations to calculate kinetic parameters.</p></div>}
   </section>
  </div>
  {fitResult&&<section className="card thermo-main-panel thermo-kinetics-diagnostics">
   <div className="card-kicker">MODEL COMPARISON & DIAGNOSTICS</div><h2>Reaction-order comparison</h2>
   <div className="thermo-kinetics-table"><div className="thermo-kinetics-table-head"><span>Order</span><span>k · {timeUnit}</span><span>R² · concentration</span><span>RMSE</span><span>R² · linearized</span></div>{fitResult.fits.map(f=><div className="thermo-kinetics-table-row" key={f.order}><strong>{f.order===0?'Zero':f.order===1?'First':'Second'}</strong><span>{formatSignificant(f.nonlinear.rateConstant,figures)}</span><span>{formatSignificant(f.nonlinear.rSquared,figures)}</span><span>{formatSignificant(f.nonlinear.rmse,figures)}</span><span>{formatSignificant(f.linearized.rSquared,figures)}</span></div>)}</div>
   <div className="thermo-kinetics-plots">
    <div><strong>Observed vs fitted concentration</strong><svg viewBox="0 0 320 140" role="img" aria-label="Observed and fitted concentration plot"><path d="M24 12 V116 H300" fill="none" stroke="var(--muted)"/><polyline points={observedLine} fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray="3 4"/><polyline points={predictedLine} fill="none" stroke="var(--text)" strokeWidth="2"/>{fitResult.points.map((p,i)=><circle key={i} cx={xCoord(p.time)} cy={yCoord(p.concentration)} r="3" fill="var(--accent)"/>)}</svg><small>Time on x-axis · concentration on y-axis</small></div>
    <div><strong>Residuals · observed − fitted</strong><svg viewBox="0 0 320 140" role="img" aria-label="Concentration residual plot"><path d="M24 68 H300 M24 12 V116" fill="none" stroke="var(--muted)"/>{fitResult.bestFit.nonlinear.residuals.map((r,i)=><line key={i} x1={xCoord(fitResult.points[i].time)} x2={xCoord(fitResult.points[i].time)} y1={68} y2={68-48*r/residualMax} stroke="var(--accent)" strokeWidth="2"/>)}</svg><small>Residuals should be randomly distributed around zero.</small></div>
   </div>
   <p className="thermo-footnote">{fitResult.assumptions.join(' ') } Standard error is a local one-parameter approximation; it does not include uncertainty in the measured concentrations or [A]₀.</p>
  </section>}
 </div>;
}


type AssistantDomain = 'thermochemistry' | 'thermodynamics' | 'equilibrium' | 'kinetics';
type AssistantResponse = {
 explanation:string;
 findings:Array<{title:string;detail:string;evidence:string;severity:'info'|'caution'|'warning'}>;
 checks:string[];
 nextSteps:string[];
 limitations:string[];
 provider:string;
};
function ThermodynamicsAssistantPanel() {
 const [domain,setDomain]=useState<AssistantDomain>('thermochemistry');
 const [question,setQuestion]=useState('Explain what this result means and check whether the assumptions are reasonable.');
 const [measurement,setMeasurement]=useState('100');
 const [measurementLabel,setMeasurementLabel]=useState('Sample mass');
 const [measurementUnit,setMeasurementUnit]=useState('g');
 const [context,setContext]=useState('');
 const [calculationResult,setCalculationResult]=useState('2.092');
 const [resultLabel,setResultLabel]=useState('Heat absorbed');
 const [resultUnit,setResultUnit]=useState('kJ');
 const [assumptions,setAssumptions]=useState('Specific heat capacity is constant. The sample is the defined system.');
 const [answer,setAnswer]=useState<AssistantResponse|null>(null);
 const [error,setError]=useState('');
 const [loading,setLoading]=useState(false);
 const analyze=async()=>{
  setLoading(true);setError('');setAnswer(null);
  try{
   if(!measurementLabel.trim()||!measurement.trim()||!resultLabel.trim()||!calculationResult.trim()) throw new Error('Enter the measurement and calculation result before analysis.');
   const response=await fetch('/api/thermodynamics/analyze',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
    domain,question,
    inputs:{[measurementLabel.trim()]:measurement.trim(),unit:measurementUnit.trim(),additionalContext:context.trim()},
    result:{[resultLabel.trim()]:calculationResult.trim(),unit:resultUnit.trim()},
    assumptions:assumptions.split(/\\r?\\n/).map(x=>x.trim()).filter(Boolean).slice(0,20),
    method:'User-entered calculation details'
   })});
   const contentType=response.headers.get('content-type')??'';
   if(!contentType.includes('application/json')){
    const body=await response.text();
    if(body.trimStart().startsWith('<!DOCTYPE')||body.trimStart().startsWith('<html')) throw new Error('The AI service is not connected to this deployment yet. The website is responding, but the Render backend does not have the Phase 7 AI endpoint. Deploy branch "feat/thermodynamics-phase-7-ai" to Render, or merge PR #22 and let Render redeploy, then try again.');
    throw new Error('The backend returned an unexpected response. Check the Render deployment logs.');
   }
   const payload=await response.json();
   if(!response.ok) throw new Error(payload?.message??'AI analysis failed. Please try again.');
   setAnswer(payload as AssistantResponse);
  }catch(e){setError(e instanceof Error?e.message:'Unable to analyze this calculation.');}
  finally{setLoading(false);}
 };
 return <div className="thermo-ai-layout">
  <section className="card thermo-main-panel">
   <div className="card-kicker">PHYSICAL CHEMISTRY AI TUTOR</div>
   <h2>Understand your chemistry result</h2>
   <p className="thermo-module-note">Enter the values shown in your calculation. No code or special formatting is needed. The assistant explains the result and reviews your assumptions; Hashee Lab's calculator remains the source of numerical results.</p>
   <label className="form-label calc-field">Topic<select className="analytics-select" value={domain} onChange={e=>setDomain(e.target.value as AssistantDomain)}><option value="thermochemistry">Heat and reaction enthalpy</option><option value="thermodynamics">Entropy and Gibbs energy</option><option value="equilibrium">Chemical equilibrium</option><option value="kinetics">Reaction rates and kinetics</option></select></label>
   <div className="thermo-ai-entry-grid">
    <label className="form-label calc-field">What did you measure?<input className="data-input" value={measurementLabel} onChange={e=>setMeasurementLabel(e.target.value)} placeholder="e.g. Sample mass"/><div className="thermo-ai-value-row"><input className="data-input" value={measurement} onChange={e=>setMeasurement(e.target.value)} placeholder="Value"/><input className="data-input" value={measurementUnit} onChange={e=>setMeasurementUnit(e.target.value)} placeholder="Unit"/></div></label>
    <label className="form-label calc-field">What result did the calculator give?<input className="data-input" value={resultLabel} onChange={e=>setResultLabel(e.target.value)} placeholder="e.g. Heat absorbed"/><div className="thermo-ai-value-row"><input className="data-input" value={calculationResult} onChange={e=>setCalculationResult(e.target.value)} placeholder="Result"/><input className="data-input" value={resultUnit} onChange={e=>setResultUnit(e.target.value)} placeholder="Unit"/></div></label>
   </div>
   <label className="form-label calc-field thermo-ai-question">Reaction or experiment details (optional)<textarea className="data-input" rows={3} value={context} onChange={e=>setContext(e.target.value)} placeholder="Describe the reaction, substances, conditions or any other relevant details."/></label>
   <label className="form-label calc-field thermo-ai-question">What would you like to understand?<textarea className="data-input" rows={2} value={question} onChange={e=>setQuestion(e.target.value)} maxLength={1200} placeholder="Ask a question in ordinary language."/></label>
   <label className="form-label calc-field thermo-ai-question">Assumptions (optional)<textarea className="data-input" rows={3} value={assumptions} onChange={e=>setAssumptions(e.target.value)} placeholder="List any assumptions made by your experiment or calculation."/></label>
   <div className="thermo-action-row"><button type="button" className="btn btn-primary" onClick={analyze} disabled={loading||!question.trim()}>{loading?'Reviewing your result…':'Explain my result'}</button><span className="thermo-ai-provider-note">AI explanation · numerical results are not modified</span></div>
   {error&&<p className="thermo-error" role="alert">{error}</p>}
  </section>
  <section className="card thermo-main-panel thermo-ai-output">
   <div className="card-kicker">YOUR EXPLANATION</div>
   {answer?<><h2>What the result means</h2><p className="thermo-ai-explanation">{answer.explanation}</p>
    {answer.findings.length>0&&<div className="thermo-ai-findings"><strong>What I found</strong>{answer.findings.map((item,i)=><article key={i}><div><b>{item.title}</b><span className={'thermo-ai-severity severity-'+item.severity}>{item.severity==='info'?'Note':item.severity==='caution'?'Caution':'Check this'}</span></div><p>{item.detail}</p><small>Based on: {item.evidence}</small></article>)}</div>}
    {answer.checks.length>0&&<div className="thermo-ai-list"><strong>Consistency checks</strong><ul>{answer.checks.map((x,i)=><li key={i}>{x}</li>)}</ul></div>}
    {answer.nextSteps.length>0&&<div className="thermo-ai-list"><strong>What to do next</strong><ul>{answer.nextSteps.map((x,i)=><li key={i}>{x}</li>)}</ul></div>}
    {answer.limitations.length>0&&<div className="thermo-ai-list"><strong>Important limitations</strong><ul>{answer.limitations.map((x,i)=><li key={i}>{x}</li>)}</ul></div>}
    <p className="thermo-footnote">AI provider: {answer.provider}. Review scientific interpretations before relying on them.</p>
   </>:<div className="empty-state"><BookOpen size={18}/><strong>Your explanation will appear here</strong><p>Enter a measurement and its calculated result, then select “Explain my result”.</p></div>}
  </section>
 </div>;
}
