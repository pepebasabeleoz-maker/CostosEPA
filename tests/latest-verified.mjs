// Isolated verified-price selection. No database writes.
// Dates are invoice dates, not upload or approval timestamps.
export function latestVerified(records) {
 const result = new Map();
 for (const r of records) {
  if (r.status !== 'verified') continue;
  if (typeof r.ingredientId !== 'string' || !r.ingredientId.trim() ||
      typeof r.invoiceDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(r.invoiceDate) ||
      !Number.isFinite(Date.parse(r.invoiceDate)) ||
      new Date(r.invoiceDate).toISOString().slice(0,10)!==r.invoiceDate ||
      typeof r.cost !== 'string' || !/^\d+\.\d{4}$/.test(r.cost) ||
      typeof r.invoiceId !== 'string' || !r.invoiceId.trim()) throw Error('Invalid verified record');
  const old = result.get(r.ingredientId);
  if (!old || r.invoiceDate > old.invoiceDate) result.set(r.ingredientId,{...r,conflict:false});
  else if (r.invoiceDate === old.invoiceDate && r.cost !== old.cost) result.set(r.ingredientId,{...old,conflict:true});
 }
 return result;
}
export function tests(){
 let n=0;
 const eq=(a,b)=>{if(a!==b)throw Error(String(a)+' != '+String(b));n++};
 const a={ingredientId:'flour-000',invoiceDate:'2026-11-01',cost:'10.0000',invoiceId:'fake-1',status:'verified'};
 const b={...a,invoiceDate:'2026-12-01',cost:'12.0000',invoiceId:'fake-2'};
 eq(latestVerified([b,a]).get(a.ingredientId).cost,'12.0000');
 eq(latestVerified([a,b]).get(a.ingredientId).cost,'12.0000');
 eq(latestVerified([a,{...b,status:'pending'}]).get(a.ingredientId).cost,'10.0000');
 eq(latestVerified([a,{...a,ingredientId:'flour-0000'}]).size,2);
 eq(latestVerified([a,{...a,cost:'11.0000'}]).get(a.ingredientId).conflict,true);
 eq(latestVerified([a,{...a,cost:'11.0000'},b]).get(a.ingredientId).conflict,false);
 eq(latestVerified([a,a]).get(a.ingredientId).conflict,false);
 eq(latestVerified([]).size,0);
 let rejected=false;try{latestVerified([{...a,invoiceDate:'2026-02-30'}])}catch{rejected=true}eq(rejected,true);
 return n;
}
if(typeof process!=='undefined' && process.argv[1]?.endsWith('latest-verified.mjs')) console.log(tests()+' checks passed');
