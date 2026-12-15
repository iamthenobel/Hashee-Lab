import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Atom, Calculator, Pause, Play, RotateCcw, Search, Sigma } from 'lucide-react';
import { searchCompound } from '../api';
import type { Compound } from '../api';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { PageHeader } from '../components/layout/AppShell';
import { MoleculeStage, Notice, Provenance } from '../components/shared/ScientificUI';
import compoundsData from '../data/symmetry-compounds.json';
import characterTablesData from '../data/symmetry-character-tables.json';

type SymmetryCompound = {name:string;formula:string;pointGroup:string;order:number|string;operations:string[];shape:string;bondAngle?:string;symmetryElements:string[];dipoleMoment?:string;hybridization?:string;polarity?:string;examples?:string[]};
type CharacterTable = {order:number;classes:string[];irreducible:Array<{symbol:string;characters:number[]}>};
const symmetryCompounds = (compoundsData as {compounds:SymmetryCompound[]}).compounds;
const characterTables = characterTablesData as Record<string,CharacterTable>;
const groups = Object.keys(characterTables);
const classMultiplicity = (label:string) => Number(label.match(/^(\d+)/)?.[1] ?? 1);
function Equation({latex,label}:{latex:string;label:string}){return <div className="equation-panel" role="img" aria-label={label}><span className="equation-label">REDUCTION FORMULA</span><div className="equation-math" dangerouslySetInnerHTML={{__html:katex.renderToString(latex,{throwOnError:false,output:'htmlAndMathml'})}}/></div>;}

type XYZ={x:number;y:number;z:number};
type SymAtom=XYZ&{elem:string};
function dot(a:XYZ,b:XYZ){return a.x*b.x+a.y*b.y+a.z*b.z;}
function cross(a:XYZ,b:XYZ):XYZ{return {x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x};}
function unit(vector:XYZ):XYZ{const length=Math.hypot(vector.x,vector.y,vector.z)||1;return {x:vector.x/length,y:vector.y/length,z:vector.z/length};}
function subtract(a:XYZ,b:XYZ):XYZ{return {x:a.x-b.x,y:a.y-b.y,z:a.z-b.z};}
function add(a:XYZ,b:XYZ):XYZ{return {x:a.x+b.x,y:a.y+b.y,z:a.z+b.z};}
function scale(a:XYZ,factor:number):XYZ{return {x:a.x*factor,y:a.y*factor,z:a.z*factor};}
function principalDirections(atoms:SymAtom[],origin:XYZ):XYZ[]{
  const matrix=[[0,0,0],[0,0,0],[0,0,0]],vectors=[[1,0,0],[0,1,0],[0,0,1]];
  atoms.forEach(atom=>{const p=[atom.x-origin.x,atom.y-origin.y,atom.z-origin.z];for(let i=0;i<3;i++)for(let j=0;j<3;j++)matrix[i][j]+=p[i]*p[j];});
  for(let pass=0;pass<24;pass++){let p=0,q=1;for(const [i,j] of [[0,1],[0,2],[1,2]])if(Math.abs(matrix[i][j])>Math.abs(matrix[p][q])){p=i;q=j;}if(Math.abs(matrix[p][q])<1e-10)break;const app=matrix[p][p],aqq=matrix[q][q],apq=matrix[p][q],tau=(aqq-app)/(2*apq),t=(tau>=0?1:-1)/(Math.abs(tau)+Math.sqrt(1+tau*tau)),c=1/Math.sqrt(1+t*t),s=t*c;matrix[p][p]=app-t*apq;matrix[q][q]=aqq+t*apq;matrix[p][q]=matrix[q][p]=0;for(let k=0;k<3;k++)if(k!==p&&k!==q){const mkp=matrix[k][p],mkq=matrix[k][q];matrix[k][p]=matrix[p][k]=c*mkp-s*mkq;matrix[k][q]=matrix[q][k]=s*mkp+c*mkq;}for(let k=0;k<3;k++){const vkp=vectors[k][p],vkq=vectors[k][q];vectors[k][p]=c*vkp-s*vkq;vectors[k][q]=s*vkp+c*vkq;}}
  return [0,1,2].sort((a,b)=>matrix[b][b]-matrix[a][a]).map(column=>unit({x:vectors[0][column],y:vectors[1][column],z:vectors[2][column]}));
}
function geometricCandidates(atoms:SymAtom[],origin:XYZ){
  const raw:XYZ[]=principalDirections(atoms,origin);atoms.forEach(atom=>raw.push(subtract(atom,origin)));const groups=new Map<string,SymAtom[]>();atoms.forEach(atom=>groups.set(atom.elem,[...(groups.get(atom.elem)??[]),atom]));
  for(const group of groups.values()){const limit=Math.min(group.length,14);for(let i=0;i<limit;i++)for(let j=i+1;j<limit;j++){const a=subtract(group[i],origin),b=subtract(group[j],origin);raw.push(add(a,b),subtract(a,b));}}
  const unique:XYZ[]=[];for(const candidate of raw){if(Math.hypot(candidate.x,candidate.y,candidate.z)<1e-7)continue;const direction=unit(candidate);if(!unique.some(item=>Math.abs(dot(item,direction))>.999))unique.push(direction);if(unique.length>=160)break;}return unique;
}
function transformedPoint(point:XYZ,origin:XYZ,axis:XYZ,angle:number,mirrorNormal?:XYZ){const relative=subtract(point,origin),cos=Math.cos(angle),sin=Math.sin(angle),d=dot(axis,relative);let result=add(add(scale(relative,cos),scale(cross(axis,relative),sin)),scale(axis,d*(1-cos)));if(mirrorNormal)result=subtract(result,scale(mirrorNormal,2*dot(mirrorNormal,result)));return add(result,origin);}
function symmetryFitScore(atoms:SymAtom[],origin:XYZ,transform:(point:XYZ)=>XYZ){const pairs:{from:number;to:number;distance:number}[]=[];atoms.forEach((atom,from)=>{const moved=transform(atom);atoms.forEach((target,to)=>{if(atom.elem===target.elem)pairs.push({from,to,distance:(moved.x-target.x)**2+(moved.y-target.y)**2+(moved.z-target.z)**2});});});pairs.sort((a,b)=>a.distance-b.distance);const fromUsed=new Set<number>(),toUsed=new Set<number>();let total=0,count=0;for(const pair of pairs){if(fromUsed.has(pair.from)||toUsed.has(pair.to))continue;fromUsed.add(pair.from);toUsed.add(pair.to);total+=pair.distance;if(++count===atoms.length)break;}return count?total/count:Infinity;}
function inferSymmetryDirection(atoms:SymAtom[],origin:XYZ,angle:number,kind:'axis'|'plane'){const candidates=geometricCandidates(atoms,origin);let best=candidates[0]??{x:0,y:0,z:1},score=Infinity;for(const candidate of candidates){const fit=symmetryFitScore(atoms,origin,point=>kind==='axis'?transformedPoint(point,origin,candidate,angle):transformedPoint(point,origin,{x:0,y:0,z:1},0,candidate));if(fit<score){best=candidate;score=fit;}}return best;}
function operationGeometry(operation:string,atoms:SymAtom[],origin:XYZ,formula:string){
  const symbol=operation.replace(/^\d+/,'').trim(),direction=symbol.match(/\(([^)]+)\)/)?.[1]?.toLowerCase()??'';
  let axis:XYZ=direction==='x'||direction==='c2(x)'?{x:1,y:0,z:0}:direction==='y'||direction==='c2(y)'?{x:0,y:1,z:0}:{x:0,y:0,z:1};
  const c=symbol.match(/C(\d+|∞)/i),improper=symbol.match(/S(\d+|∞)/i),sigma=/σ|sigma/i.test(symbol),inversion=/\bi\b/i.test(symbol)||symbol==='i';
  const orderToken=c?.[1]??improper?.[1]??'1',n=orderToken==='∞'?2:Number(orderToken);
  const angle=(c||improper)?(2*Math.PI/(Number.isFinite(n)&&n>0?n:2)):0;
  let normal:XYZ={x:0,y:1,z:0};
  const isWater=/^h2o$/i.test(formula),oxygen=atoms.find(atom=>atom.elem==='O'),hydrogens=atoms.filter(atom=>atom.elem==='H');
  if(isWater&&oxygen&&hydrogens.length>=2){
    origin={x:oxygen.x,y:oxygen.y,z:oxygen.z};
    const first=subtract(hydrogens[0],oxygen),second=subtract(hydrogens[1],oxygen),bisector=unit(add(first,second));axis=bisector;
    const molecularNormal=unit(cross(first,second)),bisectingNormal=unit(subtract(first,second));
    if(sigma){if(direction.includes('xz'))normal=molecularNormal;else if(direction.includes('yz'))normal=bisectingNormal;else if(/σh|sigma\s*h/i.test(symbol))normal=molecularNormal;else normal=molecularNormal;}
  }else if(sigma){normal=inferSymmetryDirection(atoms,origin,0,'plane');}
  else if(c||improper){axis=inferSymmetryDirection(atoms,origin,angle,'axis');}
  return {origin,axis:unit(axis),normal:unit(normal),angle,improper,sigma,inversion,symbol,transform:(point:XYZ,t:number):XYZ=>{
    const relative=subtract(point,origin),a=angle*t,cos=Math.cos(a),sin=Math.sin(a),d=dot(axis,relative),rotated=add(add(scale(relative,cos),scale(cross(axis,relative),sin)),scale(axis,d*(1-cos)));
    let result=rotated;
    if(improper){const along=dot(axis,result);result=subtract(result,scale(axis,2*along));}
    if(sigma)result=subtract(result,scale(normal,2*dot(normal,result)));
    if(inversion)result=scale(result,-1);
    return add(result,origin);
  }};
}

function SymmetryOperationViewer({sdf,formula,operation}:{sdf:string;formula:string;operation:string}){
  const host=useRef<HTMLDivElement>(null),viewerRef=useRef<any>(null),imageRef=useRef<any>(null),animationRef=useRef<number|undefined>(undefined),playingRef=useRef(false),[playing,setPlaying]=useState(false),[viewerError,setViewerError]=useState('');
  const stopFrame=()=>{if(animationRef.current!==undefined)cancelAnimationFrame(animationRef.current);animationRef.current=undefined;};
  const writeFrame=(progress:number)=>{const model=imageRef.current;const viewer=viewerRef.current;if(!model||!viewer)return;const frames=(model as any).__operationFrames as number[][][]|undefined;if(!frames)return;const frame=Math.max(0,Math.min(frames.length-1,Math.round(progress*(frames.length-1))));model.setFrame(frame,{fast:true});viewer.render();};
  const play=()=>{if(!imageRef.current)return;playingRef.current=true;setPlaying(true);stopFrame();const started=performance.now();const duration=1700;const tick=(now:number)=>{if(!playingRef.current)return;const phase=((now-started)%duration)/duration;const eased=phase<.5?(1-Math.cos(Math.PI*phase*2))/2:(1+Math.cos(Math.PI*(phase-.5)*2))/2;writeFrame(eased);animationRef.current=requestAnimationFrame(tick);};animationRef.current=requestAnimationFrame(tick);};
  const pause=()=>{playingRef.current=false;setPlaying(false);stopFrame();};
  const reset=()=>{pause();writeFrame(0);};
  useEffect(()=>{
    if(!host.current)return;
    if(!window.$3Dmol){setViewerError('The 3Dmol viewer did not load. Refresh the page and try again.');return;}
    let viewer:any;
    try{
      viewer=window.$3Dmol.createViewer(host.current,{backgroundColor:'#171b17',lowerZoomLimit:2,upperZoomLimit:180});
      const original=viewer.addModel(sdf,'sdf');original.setStyle({}, {stick:{radius:.14},sphere:{scale:.27}});
      const image=viewer.addModel(sdf,'sdf');image.setStyle({}, {stick:{radius:.11,color:'#c7f36b',opacity:.45},sphere:{scale:.24,color:'#c7f36b',opacity:.42}});
      const atoms=image.selectedAtoms({}) as SymAtom[];const center=atoms.reduce((sum,atom)=>add(sum,scale(atom,1/Math.max(atoms.length,1))),{x:0,y:0,z:0});
      const geometry=operationGeometry(operation,atoms,center,formula);const frameCount=65;const frames=Array.from({length:frameCount},(_,frameIndex)=>{const progress=frameIndex/(frameCount-1);return atoms.map(atom=>{const point=geometry.transform(atom,progress);return [point.x,point.y,point.z];});});
      const coordinateFrames=image.setCoordinates(frames,'array');if(!coordinateFrames?.length)throw new Error('Coordinate animation unavailable');(image as any).__operationFrames=frames;imageRef.current=image;
      const bounds=atoms.reduce((extent,atom)=>({x:Math.max(extent.x,Math.abs(atom.x-geometry.origin.x)),y:Math.max(extent.y,Math.abs(atom.y-geometry.origin.y)),z:Math.max(extent.z,Math.abs(atom.z-geometry.origin.z))}),{x:1,y:1,z:1});const radius=Math.max(bounds.x,bounds.y,bounds.z)*1.7;
      if(geometry.sigma){const reference=Math.abs(geometry.normal.z)<.9?{x:0,y:0,z:1}:{x:0,y:1,z:0},planeU=unit(cross(geometry.normal,reference)),planeV=unit(cross(geometry.normal,planeU));viewer.addBox({center:geometry.origin,dimensions:{w:scale(planeU,radius*2),h:scale(planeV,radius*2),d:scale(geometry.normal,.025)},color:'#e5a83b',opacity:.24,alpha:.24});}
      else if(geometry.inversion){viewer.addSphere({center:geometry.origin,radius:.16,color:'#e5a83b',opacity:.9});}
      else{
        viewer.addCylinder({start:subtract(geometry.origin,scale(geometry.axis,radius)),end:add(geometry.origin,scale(geometry.axis,radius)),radius:.035,color:'#e5a83b',opacity:.9});
        if(!geometry.improper){const tangent=unit(cross(geometry.axis,Math.abs(geometry.axis.z)<.9?{x:0,y:0,z:1}:{x:0,y:1,z:0})),radial=unit(cross(geometry.axis,tangent)),circle=Array.from({length:25},(_,index)=>add(geometry.origin,add(scale(tangent,radius*.42*Math.cos(index*2*Math.PI/24)),scale(radial,radius*.42*Math.sin(index*2*Math.PI/24)))));viewer.addCurve({points:circle,color:'#e5a83b',radius:.025});viewer.addArrow({start:circle[5],end:circle[6],color:'#e5a83b',radius:.04});}
      }
      viewer.addLabel(operation,{position:add(geometry.origin,scale(geometry.axis,radius*1.2)),fontColor:'#f0c36a',backgroundColor:'#171b17',fontSize:12});
      viewer.zoomTo();viewer.zoom(.82);viewer.render();
    }catch{viewer?.clear?.();viewer=null;setViewerError('This compound’s 3D coordinates could not be animated. Try another reference compound.');}
    viewerRef.current=viewer;
    return ()=>{pause();viewerRef.current=null;imageRef.current=null;viewer?.clear?.();};
  },[sdf,operation]);
  return <div className="symmetry-operation-viewer"><div className="symmetry-operation-viewer-head"><span><strong>{operation}</strong> · transformed conformer</span><span>{formula}</span></div><div ref={host} className="symmetry-operation-canvas" role="img" aria-label={`${formula} with the ${operation} transformed conformer overlaid on the original`}/>{viewerError&&<div className="symmetry-viewer-error">{viewerError}</div>}<div className="symmetry-animation-controls"><button className="btn btn-primary" type="button" onClick={playing?pause:play} disabled={Boolean(viewerError)}>{playing?<Pause size={14}/>:<Play size={14}/>} {playing?'Pause':'Play operation'}</button><button className="btn" type="button" onClick={reset} disabled={Boolean(viewerError)}><RotateCcw size={14}/> Reset</button><span><i className="symmetry-legend-original"/> Original <i className="symmetry-legend-transformed"/> Transformed</span></div><p className="symmetry-caveat">For water, the C₂ axis and mirror planes are aligned from the retrieved conformer. Other examples use the operation’s stated or reference coordinate axes; the view illustrates the transform and does not independently verify the curated point group.</p></div>;
}

function findSymmetryCompound(query:string){
  const q=query.trim().toLocaleLowerCase();
  return symmetryCompounds.find(item=>item.name.toLocaleLowerCase()===q||item.formula.toLocaleLowerCase()===q)
    ??symmetryCompounds.find(item=>item.name.toLocaleLowerCase().includes(q)||item.formula.toLocaleLowerCase().includes(q));
}

export function SymmetryCalculator(){
  const [tab,setTab]=useState<'compound'|'reduction'>('compound');
  const [query,setQuery]=useState('Water');
  const [submitted,setSubmitted]=useState('Water');
  const [group,setGroup]=useState('C2v');
  const [characters,setCharacters]=useState('4 2 0 2');
  const [selectedOperation,setSelectedOperation]=useState('');
  const localCompound=findSymmetryCompound(submitted);
  const structure=useQuery<Compound>({queryKey:['symmetry-structure',submitted],queryFn:()=>searchCompound(localCompound?.name??submitted),enabled:Boolean(submitted.trim()),retry:0,staleTime:300_000});
  const table=characterTables[group];
  const parsedCharacters=useMemo(()=>characters.trim().split(/[\s,]+/).filter(Boolean).map(Number),[characters]);
  const inputValid=parsedCharacters.length===table.classes.length&&parsedCharacters.every(Number.isFinite);
  const decomposition=inputValid?table.irreducible.map(ir=>{
    const terms=parsedCharacters.map((value,index)=>({multiplicity:classMultiplicity(table.classes[index]),value,character:ir.characters[index]}));
    const numerator=terms.reduce((sum,term)=>sum+term.multiplicity*term.value*term.character,0);
    const coefficient=numerator/table.order;
    return {symbol:ir.symbol,numerator,coefficient,terms};
  }):[];
  const invalidDecomposition=inputValid&&decomposition.some(item=>Math.abs(item.coefficient-Math.round(item.coefficient))>1e-8||item.coefficient<0);
  const submit=(event:FormEvent)=>{event.preventDefault();if(query.trim())setSubmitted(query.trim());};
  const selectGroup=(value:string)=>{setGroup(value);setCharacters(characterTables[value].classes.map(()=> '0').join(' '));};
  const updateCharacter=(index:number,value:string)=>{const next=[...parsedCharacters];while(next.length<table.classes.length)next.push(0);next[index]=value===''?0:Number(value);setCharacters(next.join(' '));};
  const formula=structure.data?.formula??localCompound?.formula??'';
  const moleculeName=structure.data?.iupacName??localCompound?.name??submitted;

  return <>
    <PageHeader eyebrow="MOLECULAR GROUP THEORY" title="Symmetry calculator" description="Look up documented molecular point groups, inspect interactive 3D structures, and reduce representations using character tables." action={<Provenance tone="accent">98 LOCAL EXAMPLES · PUBCHEM STRUCTURES</Provenance>} />
    <div className="symmetry-tabs" role="tablist" aria-label="Symmetry tools"><button role="tab" aria-selected={tab==='compound'} className={tab==='compound'?'active':''} onClick={()=>setTab('compound')}><Atom size={14}/> Compound symmetry</button><button role="tab" aria-selected={tab==='reduction'} className={tab==='reduction'?'active':''} onClick={()=>setTab('reduction')}><Sigma size={14}/> Representation reduction</button></div>

    {tab==='compound'?<>
      <section className="card input-panel symmetry-search-card"><form onSubmit={submit}><div className="search-field"><Search size={15}/><input className="search-input" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search by example name or formula · e.g. water, H2O" list="symmetry-examples"/><datalist id="symmetry-examples">{symmetryCompounds.map((item,index)=><option key={`${item.name}-${item.formula}-${index}`} value={item.name}>{item.formula}</option>)}</datalist></div><button className="btn btn-primary" type="submit">Find symmetry <Search size={14}/></button></form><p>Point groups come from the project’s curated reference library. Structure coordinates are fetched from PubChem when available.</p></section>
      {!localCompound&&submitted&&<div className="symmetry-notice"><Notice tone="info">No curated point-group record was found for “{submitted}”. The structure lookup may still return a molecule, but its point group is not inferred from formula alone.</Notice></div>}
      {structure.isError&&<div className="symmetry-notice"><Notice tone="info">PubChem structure data could not be loaded. Curated symmetry information remains available for known examples.</Notice></div>}
      <div className="symmetry-compound-layout">
        <section className="card symmetry-structure-card"><div className="card-title-row"><div><div className="card-kicker">INTERACTIVE CONFORMER</div><div className="card-title">{moleculeName}</div></div><Provenance>{structure.data?.source==='PubChem'?'PUBCHEM 3D':'REFERENCE'}</Provenance></div>{selectedOperation&&structure.data?.sdf?<SymmetryOperationViewer key={`${submitted}-${selectedOperation}`} sdf={structure.data.sdf} formula={formula} operation={selectedOperation}/>:selectedOperation?<Notice tone="info">A 3D conformer is required to animate this operation. Try a compound with available PubChem 3D coordinates.</Notice>:formula?<MoleculeStage formula={formula} smiles={structure.data?.canonicalSmiles} imageUrl={structure.data?.imageUrl} sdf={structure.data?.sdf} mode="3d" source="Interactive 3D conformer unavailable"/>:<div className="symmetry-empty"><Atom size={20}/><span>Enter a compound name or molecular formula.</span></div>}{!selectedOperation&&<p className="symmetry-caveat">Select a symmetry operation to compare the original molecule with its transformed conformer.</p>}</section>
        <section className="card card-pad symmetry-info-card"><div className="card-title-row"><div><div className="card-kicker">CURATED SYMMETRY RECORD</div><div className="card-title">{localCompound?.name??submitted}</div></div><Provenance>{localCompound?'LOCAL LIBRARY':'LOOKUP'}</Provenance></div>{localCompound?<><div className="symmetry-point-group"><span>POINT GROUP</span><strong>{localCompound.pointGroup}</strong><small>Group order {localCompound.order}</small></div><div className="data-list"><div className="data-field"><div className="data-label">Formula</div><div className="data-value mono">{localCompound.formula}</div></div><div className="data-field"><div className="data-label">Geometry</div><div className="data-value">{localCompound.shape}</div></div>{localCompound.bondAngle&&<div className="data-field"><div className="data-label">Bond angle</div><div className="data-value">{localCompound.bondAngle}</div></div>}{localCompound.polarity&&<div className="data-field"><div className="data-label">Polarity</div><div className="data-value">{localCompound.polarity}{localCompound.dipoleMoment?` · μ ${localCompound.dipoleMoment}`:''}</div></div>}{localCompound.hybridization&&<div className="data-field"><div className="data-label">Hybridization</div><div className="data-value">{localCompound.hybridization}</div></div>}</div><div className="symmetry-operation-list"><span className="card-kicker">SYMMETRY OPERATIONS · SELECT TO ANIMATE</span><div>{localCompound.operations.map(operation=><button type="button" aria-pressed={selectedOperation===operation} className={`symmetry-operation ${selectedOperation===operation?'selected':''}`} key={operation} onClick={()=>setSelectedOperation(selectedOperation===operation?'':operation)}>{operation}</button>)}</div></div><div className="symmetry-operation-list"><span className="card-kicker">SYMMETRY ELEMENTS</span><p>{localCompound.symmetryElements.join(' · ')}</p></div></>:<Notice tone="info">This reference library contains 98 compounds. Exact point-group information is shown only for entries in that library; formula lookup alone cannot determine 3D symmetry.</Notice>}</section>
      </div>
      <section className="card symmetry-examples"><div className="card-title-row"><div><div className="card-kicker">REFERENCE LIBRARY</div><div className="card-title">Example compounds</div></div><span className="mono">{symmetryCompounds.length} records</span></div><div className="symmetry-example-grid">{symmetryCompounds.map((item,index)=><button type="button" className={`symmetry-example ${localCompound?.name===item.name&&localCompound.formula===item.formula?'selected':''}`} key={`${item.name}-${item.formula}-${index}`} onClick={()=>{setQuery(item.name);setSubmitted(item.name);}}><strong>{item.name}</strong><span>{item.formula} · {item.pointGroup}</span></button>)}</div></section>
    </>:<>
      <div className="symmetry-reduction-layout"><section className="card card-pad"><div className="card-title-row"><div><div className="card-kicker">CHARACTER TABLE</div><div className="card-title">Select a point group</div></div><Calculator size={17} color="var(--accent)"/></div><label className="form-label symmetry-group-label">Point group<select className="analytics-select" value={group} onChange={event=>selectGroup(event.target.value)}>{groups.map(item=><option value={item} key={item}>{item}</option>)}</select></label><div className="symmetry-table-scroll"><table className="symmetry-character-table"><thead><tr><th>Irrep</th>{table.classes.map(item=><th key={item}>{item}</th>)}</tr></thead><tbody>{table.irreducible.map(ir=><tr key={ir.symbol}><th>{ir.symbol}</th>{ir.characters.map((character,index)=><td key={`${ir.symbol}-${index}`}>{character}</td>)}</tr>)}</tbody></table></div><div className="symmetry-table-meta"><span>Group order <strong>{table.order}</strong></span><span>Class multiplicities are applied automatically.</span></div></section>
        <section className="card card-pad"><div className="card-kicker">REDUCIBLE REPRESENTATION · Γ</div><h2 className="card-title symmetry-section-title">Enter characters by class</h2><p className="symmetry-help">Enter one character for each class in the order shown above. Separate values with spaces or commas.</p><div className="symmetry-character-inputs">{table.classes.map((className,index)=><label className="form-label symmetry-character-input" key={className}><span>{className}</span><input className="data-input" type="number" step="any" value={Number.isFinite(parsedCharacters[index])?parsedCharacters[index]:''} onChange={event=>updateCharacter(index,event.target.value)}/></label>)}</div><div className="symmetry-input-helper"><span>Or paste the full sequence</span><input className="data-input" value={characters} onChange={event=>setCharacters(event.target.value)} placeholder="e.g. 4 2 0 2" aria-label="Reducible representation character sequence"/></div><Equation latex={String.raw`a_i=\frac{1}{h}\sum_R n_R\,\chi^{(\Gamma)}(R)\,\chi^{(i)}(R)`} label="Reduction formula weighted by the number of operations in each class"/><p className="symmetry-help">Here, <i>n</i><sub>R</sub> is the class size and <i>h</i> is the group order. This uses the class characters in the selected table.</p></section></div>
      {!inputValid&&<div className="symmetry-notice"><Notice>Enter {table.classes.length} finite character values, one for each class in the selected table.</Notice></div>}
      {inputValid&&<section className="card symmetry-decomposition"><div className="card-title-row"><div><div className="card-kicker">DECOMPOSITION</div><div className="card-title">Irreducible components of Γ</div></div><Sigma size={17} color="var(--accent)"/></div>{invalidDecomposition&&<div className="symmetry-notice"><Notice>These values do not produce non-negative integer multiplicities. Check the representation characters and class order.</Notice></div>}<div className="symmetry-result-grid">{decomposition.map(item=><div className={`symmetry-result ${item.coefficient>0?'present':''}`} key={item.symbol}><span>{item.symbol}</span><strong>{Number.isInteger(item.coefficient)?item.coefficient:item.coefficient.toFixed(3)}</strong></div>)}</div><div className="symmetry-decomposition-line"><span>Γ =</span><strong>{decomposition.filter(item=>Math.abs(item.coefficient)>1e-8).map(item=>`${Number.isInteger(item.coefficient)?item.coefficient:item.coefficient.toFixed(3)} ${item.symbol}`).join('  +  ')||'0'}</strong></div><details className="symmetry-worked-steps"><summary>Show coefficient calculations</summary><div>{decomposition.map(item=><p key={item.symbol}><strong>{item.symbol}</strong>: ({item.terms.map(term=>`${term.multiplicity} × ${term.value} × ${term.character}`).join(' + ')}) / {table.order} = {item.coefficient.toFixed(4)}</p>)}</div></details></section>}
    </>}
  </>;
}
