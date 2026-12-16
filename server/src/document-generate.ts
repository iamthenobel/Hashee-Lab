import { deflateRawSync } from 'node:zlib';

function xml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function crc32(data: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (-(crc & 1) & 0xedb88320);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function zip(files: Array<{ name: string; content: string }>): Buffer {
  const local: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name);
    const raw = Buffer.from(file.content, 'utf8');
    const compressed = deflateRawSync(raw);
    const crc = crc32(raw);
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0); header.writeUInt16LE(20, 4); header.writeUInt16LE(8, 8);
    header.writeUInt32LE(crc, 14); header.writeUInt32LE(compressed.length, 18); header.writeUInt32LE(raw.length, 22);
    header.writeUInt16LE(name.length, 26);
    local.push(header, name, compressed);
    const directory = Buffer.alloc(46);
    directory.writeUInt32LE(0x02014b50, 0); directory.writeUInt16LE(20, 4); directory.writeUInt16LE(20, 6);
    directory.writeUInt16LE(8, 10); directory.writeUInt32LE(crc, 16); directory.writeUInt32LE(compressed.length, 20);
    directory.writeUInt32LE(raw.length, 24); directory.writeUInt16LE(name.length, 28); directory.writeUInt32LE(offset, 42);
    central.push(directory, name);
    offset += header.length + name.length + compressed.length;
  }
  const directorySize = central.reduce((sum, part) => sum + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directorySize, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, ...central, end]);
}

type Block = { kind:string; text?:string; level?:number; rows?:string[][] };
function mathText(v:string):string {
 const m:Record<string,string>={'\\mathrm':'','\\mathbf':'','\\text':'','\\rightarrow':' -> ','\\leftarrow':' <- ','\\cdot':' * ','\\times':' x ','\\Delta':'Delta ','\\alpha':'alpha','\\beta':'beta','\\gamma':'gamma','\\lambda':'lambda','\\mu':'mu','\\pi':'pi','\\theta':'theta','\\Omega':'Omega','\\omega':'omega','\\,':' ','\\;':' '};
 for(const [k,x] of Object.entries(m))v=v.split(k).join(x);
 return v.replace(/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g,'($1)/($2)').replace(/_\{([^{}]*)\}/g,'_$1').replace(/\^\{([^{}]*)\}/g,'^$1').replace(/[{}]/g,'').replace(/\\([A-Za-z]+)/g,'$1').replace(/\s+/g,' ').trim();
}
function parseBlocks(md:string):Block[] {
 const lines=md.replace(/\r/g,'').split('\n'),out:Block[]=[];let i=0;
 while(i<lines.length){const v=lines[i].trim();if(!v){i++;continue;}
 if(/^\x60{3}|^~~~/.test(v)){const fence=v.slice(0,3),a:string[]=[];i++;while(i<lines.length&&!lines[i].trim().startsWith(fence))a.push(lines[i++]);if(i<lines.length)i++;out.push({kind:'code',text:a.join('\n')});continue;}
 if(v.startsWith('\\[')||v==='$$'){const close=v==='$$'?'$$':'\\]',a=[v==='$$'?'':v.slice(2)];i++;while(i<lines.length&&!lines[i].includes(close))a.push(lines[i++]);if(i<lines.length){a.push(lines[i].replace(close,''));i++;}out.push({kind:'math',text:mathText(a.join(' '))});continue;}
 const h=v.match(/^(#{1,6})\s+(.+)$/);if(h){out.push({kind:'h',level:h[1].length,text:h[2]});i++;continue;}
 if(/^([-*_])\1\1+$/.test(v)){out.push({kind:'rule'});i++;continue;}
 if(v.startsWith('|')&&i+1<lines.length&&/^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i+1])){const cell=(x:string)=>x.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(y=>y.trim().replace(/\*\*(.*?)\*\*/g,'$1'));const rows=[cell(v)];i+=2;while(i<lines.length&&lines[i].trim().startsWith('|'))rows.push(cell(lines[i++]));out.push({kind:'table',rows});continue;}
 const li=v.match(/^([-*+]|\d+[.)])\s+(.+)$/);if(li){out.push({kind:'list',text:li[2]});i++;continue;}
 const a=[v];i++;while(i<lines.length&&lines[i].trim()&&!/^(#{1,6}\s|\x60{3}|~~~|\||([-*+]|\d+[.)])\s|\\\[|\$\$)/.test(lines[i].trim()))a.push(lines[i++].trim());out.push({kind:'p',text:a.join(' ')});
 }return out;
}
function styledText(v:string):string {
 v=v.replace(/\$([^$\n]+)\$/g,(_,x:string)=>mathText(x)).replace(/\\\((.*?)\\\)/g,(_,x:string)=>mathText(x));
 const re=/(\*\*[^*]+\*\*|__[^_]+__|(?<!\*)\*[^*]+\*(?!\*)|_[^_]+_|\x60[^\x60]+\x60)/g;let out='',pos=0,m:RegExpExecArray|null;
 while((m=re.exec(v))){out+='<w:r><w:t xml:space="preserve">'+xml(v.slice(pos,m.index))+'</w:t></w:r>';const t=m[0],b=t.startsWith('**')||t.startsWith('__'),code=t.charCodeAt(0)===96;out+='<w:r><w:rPr>'+(b?'<w:b/>':code?'<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/><w:shd w:fill="F1F3F5"/>':'<w:i/>')+'</w:rPr><w:t>'+xml(t.slice(b||code?2:1,b||code?-2:-1))+'</w:t></w:r>';pos=re.lastIndex;}
 return out+'<w:r><w:t xml:space="preserve">'+xml(v.slice(pos))+'</w:t></w:r>';
}
function para(v:string,style='Normal',extra=''):string{return '<w:p><w:pPr><w:pStyle w:val="'+style+'"/>'+extra+'</w:pPr>'+styledText(v)+'</w:p>';}
function makeDocx(markdown:string):Buffer {
 const body=parseBlocks(markdown).map(b=>{
 if(b.kind==='h')return para(b.text||'','Heading'+Math.min(b.level||1,3));
 if(b.kind==='list')return para('• '+(b.text||''),'Normal','<w:ind w:left="360"/>');
 if(b.kind==='code')return (b.text||'').split('\n').map(line=>para(line,'Code')).join('');
 if(b.kind==='math')return para(b.text||'','Equation','<w:jc w:val="center"/>');
 if(b.kind==='rule')return para(' ','Normal','<w:pBdr><w:bottom w:val="single" w:sz="6" w:color="B7C3D0"/></w:pBdr>');
 if(b.kind==='table'){const rows=b.rows||[],cols=Math.max(1,...rows.map(x=>x.length));return '<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(x=>'<w:'+x+' w:val="single" w:sz="5" w:color="C8D1DC"/>').join('')+'</w:tblBorders></w:tblPr>'+rows.map((row,ri)=>'<w:tr>'+Array.from({length:cols},(_,ci)=>'<w:tc><w:tcPr><w:tcW w:w="'+Math.floor(9000/cols)+'" w:type="dxa"/>'+(ri===0?'<w:shd w:fill="E8EEF5"/>':'')+'</w:tcPr>'+para(row[ci]||'',ri===0?'TableHeader':'Normal')+'</w:tc>').join('')+'</w:tr>').join('')+'</w:tbl>';}
 return para(b.text||'');
 }).join('');
 const doc='<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>';
 const styles='<?xml version="1.0"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Aptos" w:hAnsi="Aptos"/><w:sz w:val="21"/></w:rPr><w:pPr><w:spacing w:after="140" w:line="300"/></w:pPr></w:style>'+[1,2,3].map(n=>'<w:style w:type="paragraph" w:styleId="Heading'+n+'"><w:name w:val="heading '+n+'"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="280" w:after="120"/></w:pPr><w:rPr><w:b/><w:color w:val="17365D"/><w:sz w:val="'+(n===1?34:n===2?28:24)+'"/></w:rPr></w:style>').join('')+'<w:style w:type="paragraph" w:styleId="Code"><w:name w:val="Code"/><w:basedOn w:val="Normal"/><w:pPr><w:shd w:fill="F1F3F5"/><w:ind w:left="180" w:right="180"/></w:pPr><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Equation"><w:name w:val="Equation"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/><w:spacing w:before="120" w:after="160"/></w:pPr><w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="TableHeader"><w:name w:val="Table Header"/><w:basedOn w:val="Normal"/><w:rPr><w:b/></w:rPr></w:style></w:styles>';
 return zip([{name:'[Content_Types].xml',content:'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'},{name:'_rels/.rels',content:'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'},{name:'word/_rels/document.xml.rels',content:'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'},{name:'word/styles.xml',content:styles},{name:'word/document.xml',content:doc}]);
}
function pdfEscape(value:string):string {
 return value.replace(/→/g,'->').replace(/←/g,'<-').replace(/·/g,'*').replace(/[₀-₉]/g,c=>String('₀₁₂₃₄₅₆₇₈₉'.indexOf(c))).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g,c=>String('⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))).replace(/[^\x20-\x7e]/g,'?').replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
}
function inlinePlain(value:string):string {
 return value.replace(/\$([^$\n]+)\$/g,(_,x:string)=>mathText(x)).replace(/\\\((.*?)\\\)/g,(_,x:string)=>mathText(x))
 .replace(/\*\*(.*?)\*\*/g,'$1').replace(/__(.*?)__/g,'$1').replace(/(?<!\*)\*(.*?)\*(?!\*)/g,'$1').replace(/_(.*?)_/g,'$1').replace(/\x60([^\x60]+)\x60/g,'$1');
}
function wrapText(value:string,maxChars:number):string[] {
 const words=value.split(/\s+/).filter(Boolean),lines:string[]=[];let line='';
 for(const word of words){
  if(word.length>maxChars){if(line){lines.push(line);line='';}for(let i=0;i<word.length;i+=maxChars)lines.push(word.slice(i,i+maxChars));continue;}
  if(line&&(line+' '+word).length>maxChars){lines.push(line);line=word;}else line=(line+' '+word).trim();
 }
 if(line)lines.push(line);return lines.length?lines:[''];
}
function makePdf(markdown:string):Buffer {
 const pages:string[]=[];let stream='',y=790;
 const pageBreak=(needed:number)=>{if(y-needed<48){pages.push(stream);stream='';y=790;return true;}return false;};
 const text=(value:string,size=10,font='F1',x=50,maxChars=92,lineHeight=size+5)=> {
  const source=value.replace(/\$([^$\n]+)\$/g,(_,v:string)=>mathText(v)).replace(/\\\((.*?)\\\)/g,(_,v:string)=>mathText(v));
  const token=/(\*\*[^*]+\*\*|__[^_]+__|(?<!\*)\*[^*]+\*(?!\*)|\x60[^\x60]+\x60)/g;
  const runs:Array<{value:string;font:string}>=[];let last=0,match:RegExpExecArray|null;
  while((match=token.exec(source))){if(match.index>last)runs.push({value:source.slice(last,match.index),font});const raw=match[0],bold=raw.startsWith('**')||raw.startsWith('__'),code=raw.charCodeAt(0)===96;runs.push({value:raw.slice(bold||code?2:1,bold||code?-2:-1),font:bold?'F2':code?'F3':'F1'});last=token.lastIndex;}
  if(last<source.length)runs.push({value:source.slice(last),font});
  let cursor=x,line=0;
  for(const run of runs){for(const word of run.value.split(/(\s+)/).filter(Boolean)){
   const width=Math.max(size*0.28,word.length*size*(run.font==='F3'?0.60:0.51));
   if(word.trim()&&pageBreak(lineHeight+4)){cursor=x;line++;}
   if(word.trim()&&cursor>x&&cursor+width>x+maxChars*size*0.51){pageBreak(lineHeight+4);y-=lineHeight;cursor=x;line++;}
   if(word.trim()){stream+='BT /'+run.font+' '+size+' Tf '+cursor.toFixed(1)+' '+y.toFixed(1)+' Td ('+pdfEscape(word)+') Tj ET\n';cursor+=width;}
   else cursor+=word.length*size*0.25;
  }}
  y-=lineHeight;return line+1;
 };
 const paragraph=(value:string,opts:{size?:number;font?:string;x?:number;maxChars?:number;leading?:number;gap?:number}={})=>{
  text(value,opts.size??10,opts.font??'F1',opts.x??50,opts.maxChars??Math.floor(92*10/(opts.size??10)),opts.leading??15);y-=opts.gap??5;
 };
 for(const block of parseBlocks(markdown)){
  if(block.kind==='rule'){pageBreak(18);stream+='0.6 w 50 '+y+' m 562 '+y+' l S\n';y-=18;continue;}
  if(block.kind==='h'){y-=8;paragraph(block.text||'',{size:block.level===1?19:block.level===2?15:12,font:'F2',leading:block.level===1?24:19,gap:8});continue;}
  if(block.kind==='code'||block.kind==='math'){
   const lines=(block.text||'').split('\n').flatMap(line=>wrapText(block.kind==='math'?mathText(line):line,block.kind==='math'?82:88));
   const lineHeight=block.kind==='math'?16:13;
   for(const line of lines){pageBreak(lineHeight+12);stream+='0.94 g 48 '+(y-4)+' 516 '+(lineHeight+5)+' re f 0 g\n';text(line,block.kind==='math'?10:8,block.kind==='code'?'F3':'F1',56,88,lineHeight);}
   y-=7;continue;
  }
  if(block.kind==='list'){paragraph('• '+(block.text||''),{x:64,maxChars:78,gap:2});continue;}
  if(block.kind==='table'){
   const rows=block.rows||[];const cols=Math.max(1,...rows.map(row=>row.length));const tableX=48,tableW=516,colW=tableW/cols,pad=6,fontSize=8,lineHeight=11;
   for(let ri=0;ri<rows.length;ri++){
    const cells=Array.from({length:cols},(_,ci)=>inlinePlain(rows[ri][ci]||''));
    const cellLines=cells.map(v=>wrapText(v,Math.max(9,Math.floor((colW-pad*2)/4.4))));
    const rowLines=Math.max(1,...cellLines.map(v=>v.length));const rowH=rowLines*lineHeight+pad*2;
    pageBreak(rowH+4);
    if(ri===0)stream+='0.91 g '+tableX+' '+(y-rowH+pad)+' '+tableW+' '+rowH+' re f 0 g\n';
    stream+='0.55 w\n';
    for(let ci=0;ci<cols;ci++){
     const x=tableX+ci*colW;stream+=x.toFixed(1)+' '+(y-rowH+pad).toFixed(1)+' m '+x.toFixed(1)+' '+(y+pad).toFixed(1)+' l S\n';
     for(let li=0;li<cellLines[ci].length;li++){
      const ty=y-pad-fontSize-li*lineHeight;stream+='BT /'+(ri===0?'F2':'F1')+' '+fontSize+' Tf '+(x+pad).toFixed(1)+' '+ty.toFixed(1)+' Td ('+pdfEscape(cellLines[ci][li])+') Tj ET\n';
     }
    }
    stream+=tableX+' '+(y-rowH+pad).toFixed(1)+' m '+(tableX+tableW)+' '+(y-rowH+pad).toFixed(1)+' l S\n';
    stream+=(tableX+tableW)+' '+(y-rowH+pad).toFixed(1)+' m '+(tableX+tableW)+' '+(y+pad).toFixed(1)+' l S\n';
    y-=rowH;
   }
   y-=10;continue;
  }
  paragraph(block.text||'');
 }
 if(stream||!pages.length)pages.push(stream);
 const objects:string[]=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids ['+pages.map((_,i)=>(6+i*2)+' 0 R').join(' ')+'] /Count '+pages.length+' >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>','<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>'];
 pages.forEach((content,i)=>{const id=6+i*2;objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents '+(id+1)+' 0 R >>');objects.push('<< /Length '+Buffer.byteLength(content)+' >>\nstream\n'+content+'endstream');});
 let out='%PDF-1.4\n';const offsets=[0];objects.forEach((obj,i)=>{offsets.push(Buffer.byteLength(out));out+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';});const xref=Buffer.byteLength(out);out+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n';for(let i=1;i<offsets.length;i++)out+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';out+='trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF';return Buffer.from(out,'binary');
}

export function generateDocument(content: string, format: 'docx' | 'pdf' | 'md' | 'txt'): { buffer: Buffer; mimeType: string; extension: string } {
  if (format === 'docx') return { buffer: makeDocx(content), mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', extension: 'docx' };
  if (format === 'pdf') return { buffer: makePdf(content), mimeType: 'application/pdf', extension: 'pdf' };
  if (format === 'md') return { buffer: Buffer.from(content, 'utf8'), mimeType: 'text/markdown; charset=utf-8', extension: 'md' };
  return { buffer: Buffer.from(content.replace(/^#{1,6}\s+/gm, '').replace(/\*\*(.*?)\*\*/g, '$1'), 'utf8'), mimeType: 'text/plain; charset=utf-8', extension: 'txt' };
}
