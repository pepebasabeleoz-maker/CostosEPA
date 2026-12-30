// Experimental review-only reconciliation, integer cents. No persistence.
// Additional taxes must be explicitly classified as outside the VAT bases.
function reconcilePrintedInvoice(rows, groups, extras, totalCents) {
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 const fail=reason=>({reconciled:false,requiresReview:true,reason});
 if(!Array.isArray(rows)||!rows.length||!Array.isArray(groups)||!groups.length||!Array.isArray(extras)||!valid(totalCents))return fail("missing_data");
 const round=(base,rate)=>(base*BigInt(rate)+5000n)/10000n;
 const buckets=new Map();
 for(const g of groups){
  if(!g||!valid(g.rateBps)||g.rateBps>10000||!valid(g.baseCents)||!valid(g.taxCents)||buckets.has(g.rateBps))return fail("invalid_group");
  buckets.set(g.rateBps,{base:0n,tax:0n});
 }
 const ids=new Set();
 for(const r of rows){
  if(!r||typeof r.id!=="string"||!r.id.trim()||ids.has(r.id)||!valid(r.netCents)||!buckets.has(r.rateBps))return fail("invalid_row");
  ids.add(r.id);
  const b=buckets.get(r.rateBps); b.base+=BigInt(r.netCents); b.tax+=round(BigInt(r.netCents),r.rateBps);
 }
 let sum=0n; const methods=[];
 for(const g of groups){
  const b=buckets.get(g.rateBps), printed=BigInt(g.taxCents);
  if(b.base!==BigInt(g.baseCents))return fail("base_mismatch");
  const global=round(b.base,g.rateBps)===printed, line=b.tax===printed;
  if(!global&&!line)return fail("tax_mismatch");
  methods.push({rateBps:g.rateBps,method:global&&line?"both":global?"global":"line"});
  sum+=b.base+printed;
 }
 const extraIds=new Set();
 for(const e of extras){
  if(!e||typeof e.id!=="string"||!e.id.trim()||extraIds.has(e.id)||!["internos","percepcion"].includes(e.kind)||e.outsideVatBase!==true||!valid(e.cents))return fail("unresolved_extra");
  extraIds.add(e.id);sum+=BigInt(e.cents);
 }
 if(sum!==BigInt(totalCents))return fail("total_mismatch");
 return {reconciled:true,requiresReview:true,reason:null,methods};
}
if(typeof module!=="undefined")module.exports={reconcilePrintedInvoice};

if(typeof require!=="undefined"&&require.main===module){
 const assert=require("node:assert/strict");
 const rows=[{id:"a",netCents:3,rateBps:2100},{id:"b",netCents:3,rateBps:2100}];
 const groups=[{baseCents:6,taxCents:2,rateBps:2100}];
 assert.equal(reconcilePrintedInvoice(rows,groups,[],8).methods[0].method,"line");
 assert.equal(reconcilePrintedInvoice(rows,[{...groups[0],taxCents:1}],[],7).methods[0].method,"global");
 assert.equal(reconcilePrintedInvoice(rows,[{...groups[0],taxCents:3}],[],9).reason,"tax_mismatch");
 assert.equal(reconcilePrintedInvoice(rows,groups,[{id:"x",kind:"internos",outsideVatBase:true,cents:5}],13).reconciled,true);
 assert.equal(reconcilePrintedInvoice(rows,groups,[{id:"x",kind:"internos",cents:5}],13).reason,"unresolved_extra");
 assert.equal(reconcilePrintedInvoice([rows[0],rows[0]],groups,[],8).reason,"invalid_row");
 assert.equal(reconcilePrintedInvoice(rows,groups,[],9).reason,"total_mismatch");
 console.log("7 synthetic assertions passed");
}
