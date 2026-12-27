const {test}=require('node:test');
const assert=require('node:assert/strict');
const {projectTable}=require('./ocr-geometry');
const w=(text,x,y,width=10)=>({text,bbox:{x0:x,x1:x+width,y0:y,y1:y+10}});
const aliases={description:['Producto'],amount:['Importe']};
const bounds={left:0,right:200,bottom:70};
const header=[w('Producto',10,10,40),w('Importe',140,10,35)];
const rows=[w('Harina 0000',10,30,55),w('100,00',140,30,35),w('Harina 0000',10,50,55),w('200,00',140,50,35)];
test('preserves repeated products and excludes totals',()=>{
 const r=projectTable([...header,...rows,w('TOTAL',10,80),w('300,00',140,80)],aliases,bounds);
 assert.deepEqual(r.rows.map(x=>x.fields),[{description:'Harina 0000',amount:'100,00'},{description:'Harina 0000',amount:'200,00'}]);
 assert.ok(r.requiresReview&&r.rows.every(x=>x.requiresReview));
});
test('requires explicit bottom',()=>assert.equal(projectTable([...header,...rows],aliases,{left:0,right:200}),null));
test('rejects row crossing bottom',()=>assert.equal(projectTable([...header,...rows,w('extra',10,65)],aliases,bounds),null));
test('rejects repeated headers',()=>assert.equal(projectTable([...header,...rows,...header.map(x=>w(x.text,x.bbox.x0,80,x.bbox.x1-x.bbox.x0))],aliases,bounds),null));
test('missing amount stays empty',()=>assert.equal(projectTable([...header,w('Producto A',10,30,50)],aliases,bounds).rows[0].fields.amount,''));
test('cross-column word is not assigned',()=>assert.equal(projectTable([...header,w('ambiguo',80,30,30)],aliases,bounds).rows[0].fields,null));
