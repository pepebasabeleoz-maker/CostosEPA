// Review only. Expected rows must come from independently verified source evidence, never the same projection. IDs are source-row identifiers, not ingredient IDs.
const checkRowIdentity = (expected, rows) => {
 const fail=reason=>({matched:false,requiresReview:true,reason});
 if(!Array.isArray(expected)||!expected.length||!Array.isArray(rows))return fail("missing_evidence");
 const valid=r=>r&&typeof r.id==="string"&&r.id.trim()!==""&&typeof r.product==="string"&&r.product.trim()!==""&&Number.isSafeInteger(r.position)&&r.position>=0;
 if(!expected.every(valid)||!rows.every(valid))return fail("unresolved_identity");
 const unique=a=>new Set(a.map(r=>r.id)).size===a.length&&new Set(a.map(r=>r.position)).size===a.length;
 if(!unique(expected)||!unique(rows))return fail("duplicate_evidence");
 if(expected.length!==rows.length)return fail("row_count");
 const map=new Map(expected.map(r=>[r.id,r]));
 for(const r of rows){const e=map.get(r.id);if(!e||e.position!==r.position||e.product!==r.product)return fail("identity_mismatch");}
 return {matched:true,requiresReview:true,reason:null};
};
if(typeof module !== 'undefined') module.exports={checkRowIdentity};
if(typeof require !== 'undefined' && require.main===module){
const cases=[[[{"id":"a","product":"Harina 000","position":1},{"id":"b","product":"Harina 0000","position":2}],[{"id":"a","product":"Harina 000","position":1},{"id":"b","product":"Harina 0000","position":2}],true],[[{"id":"a","product":"Harina 000","position":1},{"id":"b","product":"Harina 0000","position":2}],[{"id":"a","product":"Harina 000","position":1},{"id":"a","product":"Harina 000","position":1}],false],[[{"id":"a","product":"Harina 000","position":1},{"id":"b","product":"Harina 0000","position":2}],[{"id":"a","product":"Harina 000","position":1}],false],[[{"id":"a","product":"Harina 000","position":1},{"id":"b","product":"Harina 0000","position":2}],[{"id":"a","product":"Harina 000","position":1},{"id":"b","product":"Harina 000","position":2}],false],[[{"id":"a","product":"Harina 000","position":1},{"id":"b","product":"Harina 0000","position":2}],[{"id":"a","product":"Harina 000","position":1},{"id":"b","product":"Harina 0000","position":1}],false],[[],[],false],[[{"id":"a","product":"Harina 000","position":1},{"id":"b","product":"Harina 000","position":2}],[{"id":"a","product":"Harina 000","position":1},{"id":"b","product":"Harina 000","position":2}],true]];
for(const [e,r,w] of cases) require('node:assert/strict').equal(checkRowIdentity(e,r).matched,w);
console.log('7 synthetic identity tests passed');
}
