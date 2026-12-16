import { useMemo, useState } from 'react';
import { Activity, Atom, BookOpen, Flame, Gauge, Scale, Thermometer, Waves } from 'lucide-react';
import { MathEquation } from '../components/shared/MathEquation';
import { PageHeader } from '../components/layout/AppShell';
import { PHYSICAL_CONSTANTS, formatSignificant } from '../chemistry/thermodynamics';
import { calculateCalorimeterHeat, calculateFormationEnthalpy, calculateHeat, calculateHessEnthalpy, reactionEnthalpyFromCalorimetry } from '../chemistry/thermochemistry';
import { calculateCrossoverTemperature, calculateGibbsEnergy, calculateReactionEntropy } from '../chemistry/thermodynamics-state';
import { calculateReactionGibbsEnergyFromQuotient, calculateReactionQuotient, convertKcToKp, convertKpToKc, solveEquilibriumExtent, type EquilibriumSpecies } from '../chemistry/equilibrium';

type Topic = 'overview' | 'thermochemistry' | 'thermodynamics' | 'equilibrium' | 'kinetics';
type Mode = 'sample' | 'calorimeter' | 'formation' | 'hess';
const topics: Array<{id:Topic;label:string;icon:typeof Flame}> = [
 {id:'overview',label:'Overview',icon:BookOpen},{id:'thermochemistry',label:'Thermochemistry',icon:Flame},
 {id:'thermodynamics',label:'Thermodynamics',icon:Activity},{id:'equilibrium',label:'Equilibrium',icon:Scale},{id:'kinetics',label:'Kinetics',icon:Gauge}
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
  </div>:topic==='thermodynamics'?<ThermodynamicsPanel />:topic==='equilibrium'?<EquilibriumPanel />:<section className="card thermo-main-panel"><div className="card-kicker">{active.label.toUpperCase()}</div><h2>{active.label}</h2><p className="thermo-module-note">{topic==='overview'?'Thermochemistry and thermodynamic state-function calculators are available. Equilibrium solvers and kinetics are planned for later phases.':'This domain will be implemented in a later phase; no calculator is exposed here yet.'}</p></section>}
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
function EquilibriumPanel() {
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
