// Review-only bridge. Inputs must be explicitly parsed net row amounts and disjoint tax groups; never infer missing rates or apply discounts again.
function reconcileProjectedRows(rows, groups, totalCents, reconcileTaxSummary) {
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 const fail=reason=>({reconciled:false,requiresReview:true,reason});
 if(!Array.isArray(rows)||!rows.length||!Array.isArray(groups)||!groups.length)return fail("missing_data");
 const summary=reconcileTaxSummary(groups,totalCents);
 if(!summary?.reconciled)return fail(summary?.reason||"invalid_summary");
 const sums=new Map(groups.map(g=>[g.rateBps,0n]));
 for(const row of rows){
  if(!row||!valid(row.netCents)||!valid(row.rateBps)||!sums.has(row.rateBps))return fail("unresolved_row");
  sums.set(row.rateBps,sums.get(row.rateBps)+BigInt(row.netCents));
 }
 for(const g of groups)if(sums.get(g.rateBps)!==BigInt(g.baseCents))return fail("row_base_mismatch");
 return {reconciled:true,requiresReview:true,reason:null};
}
if(typeof module!=='undefined')module.exports={reconcileProjectedRows};
