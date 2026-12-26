// Experimental OCR geometry: preserve physical rows; never infer missing money.
// Input: Tesseract words with bbox in the same image coordinate system.
function physicalRows(words) {
  const valid = words.filter(w => w.text?.trim() && w.bbox && ['x0','x1','y0','y1'].every(k=>Number.isFinite(w.bbox[k])) && w.bbox.x1>w.bbox.x0 && w.bbox.y1>w.bbox.y0);
  const heights=valid.map(w=>w.bbox.y1-w.bbox.y0).sort((a,b)=>a-b);
  const tolerance=(heights[Math.floor(heights.length/2)]||0)*0.35;
  const center=w=>(w.bbox.y0+w.bbox.y1)/2;
  const rows=[];
  for(const w of valid.slice().sort((a,b)=>center(a)-center(b))){
    const candidates=rows.filter(r=>Math.abs(r.y-center(w))<=tolerance);
    if(candidates.length>1) return {rows:[],ambiguous:true};
    if(candidates.length===1) candidates[0].words.push(w);
    else rows.push({y:center(w),words:[w]});
  }
  return {ambiguous:false,rows:rows.map(r=>r.words.sort((a,b)=>a.bbox.x0-b.bbox.x0))};
}
function projectColumns(row, columns) {
  // Explicit, nonoverlapping column bounds established from the same image.
  const result=Object.fromEntries(columns.map(c=>[c.key,[]]));
  if(new Set(columns.map(c=>c.key)).size!==columns.length || columns.some((c,i)=>!Number.isFinite(c.left)||!Number.isFinite(c.right)||c.left>=c.right||columns.some((d,j)=>i!==j&&c.left<d.right&&d.left<c.right))) return null;
  for(const w of row){
    const matches=columns.filter(c=>w.bbox.x0>=c.left&&w.bbox.x1<=c.right);
    if(matches.length!==1)return null;
    result[matches[0].key].push(w.text);
  }
  return Object.fromEntries(Object.entries(result).map(([k,v])=>[k,v.join(' ')]));
}
if(typeof module!=='undefined')module.exports={physicalRows,projectColumns};
