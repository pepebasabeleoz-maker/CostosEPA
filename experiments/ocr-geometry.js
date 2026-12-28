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

 // Header-based column proposals. Never infer a missing header or a money value.
 function proposeColumns(header, aliases, left, right) {
   if (!Number.isFinite(left)||!Number.isFinite(right)||left>=right) return null;
   const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');
   const hits=[];
   // Opt-in only for a verified layout: two identical price labels bracketing
   // a unique discount header. Never guess price order in generic layouts.
   const pair=aliases.priceList && aliases.priceNet && aliases.discount;
   if(pair){
     const match=names=>header.filter(w=>names.some(n=>normalize(n)===normalize(w.text)));
     const list=match(aliases.priceList), net=match(aliases.priceNet), discount=match(aliases.discount);
     if(list.length===2 && net.length===2 && list.every(w=>net.includes(w)) && discount.length===1){
       const [a,b]=list.slice().sort((x,y)=>x.bbox.x0-y.bbox.x0);
       const d=discount[0];
       if(!(a.bbox.x1<d.bbox.x0 && d.bbox.x1<b.bbox.x0))return null;
       hits.push({key:'priceList',...a.bbox},{key:'priceNet',...b.bbox});
     }
   }
   for(const [key,names] of Object.entries(aliases)){
     if(hits.some(h=>h.key===key))continue;
     const matches=header.filter(w=>names.some(n=>normalize(n)===normalize(w.text)));
     if(matches.length!==1)return null;
     hits.push({key,...matches[0].bbox});
   }
   hits.sort((a,b)=>a.x0-b.x0);
   if(hits.some((h,i)=>!Number.isFinite(h.x0)||!Number.isFinite(h.x1)||h.x0<left||h.x1>right||h.x0>=h.x1||(i&&hits[i-1].x1>=h.x0)))return null;
   return hits.map((h,i)=>({key:h.key,left:i?(hits[i-1].x1+h.x0)/2:left,right:i+1<hits.length?(h.x1+hits[i+1].x0)/2:right}));
 }
 if(typeof module!=='undefined')module.exports.proposeColumns=proposeColumns;

 // Review-only projection: require one unambiguous header and an explicit table end.
 // No monetary conversion, no merging of variants, no writes.
 function projectTable(words, aliases, bounds) {
   if (!bounds || !Number.isFinite(bounds.bottom)) return null;
   const grouped=physicalRows(words);
   if(grouped.ambiguous)return null;
   const headers=grouped.rows.map((row,index)=>({index,columns:proposeColumns(row,aliases,bounds.left,bounds.right)})).filter(h=>h.columns);
   if(headers.length===0){
     // Adjacent split headers only; require a compact vertical band and unique projection.
     for(let i=0;i+1<grouped.rows.length;i++){
       const first=grouped.rows[i], second=grouped.rows[i+1];
       const height=Math.max(...first.map(w=>w.bbox.y1-w.bbox.y0));
       const gap=Math.min(...second.map(w=>w.bbox.y0))-Math.max(...first.map(w=>w.bbox.y1));
       if(gap>height || gap < -height)continue;
       const columns=proposeColumns([...first,...second],aliases,bounds.left,bounds.right);
       if(columns)headers.push({index:i+1,columns});
     }
   }
   if(headers.length!==1)return null;
   const h=headers[0], header=grouped.rows[h.index];
   if(Math.max(...header.map(w=>w.bbox.y1))>=bounds.bottom)return null;
   const rows=[];
   for(const row of grouped.rows.slice(h.index+1)){
     if(row.every(w=>w.bbox.y0>=bounds.bottom))break;
     if(row.some(w=>w.bbox.y1>bounds.bottom))return null;
     const fields=projectColumns(row,h.columns);
     rows.push({fields,requiresReview:true});
   }
   return {columns:h.columns,rows,requiresReview:true};
 }
 if(typeof module!=='undefined')module.exports.projectTable=projectTable;
