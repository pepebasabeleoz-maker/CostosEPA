// Propuesta aislada: no aprueba ni escribe facturas. Netos posteriores a descuentos.
import {reconcile} from './conciliacion-aislada.mjs';
import {unitCosts} from './costeo-bonificaciones.mjs';
export function preview(rows, totals) {
  if (!rows.length) throw Error('factura vacía');
  const check = reconcile(rows, totals);
  if (!check.ok) return {ok:false, check, costs:[]};
  const groups = new Map();
  const gross = rows.map(r=>({...r,grossCents:r.net}));
  for (const [i,r] of rows.entries()) {
    const numerator = BigInt(r.net)*BigInt(r.iva);
    const base = numerator/10000n;
    const group = groups.get(r.iva)||[];
    group.push({i,base,remainder:numerator%10000n,numerator});
    groups.set(r.iva,group);
  }
  for (const group of groups.values()) {
    const target=(group.reduce((s,r)=>s+r.numerator,0n)+5000n)/10000n;
    let left=target-group.reduce((s,r)=>s+r.base,0n);
    group.sort((a,b)=>a.remainder===b.remainder?a.i-b.i:a.remainder>b.remainder?-1:1);
    for(const r of group){
      const tax=r.base+(left>0n?1n:0n);
      if(left>0n)left--;
      gross[r.i].grossCents+=Number(tax);
    }
  }
  if(gross.reduce((s,r)=>s+BigInt(r.grossCents),0n)!==BigInt(check.subtotal)+BigInt(check.iva)) throw Error('IVA no conciliado');
  return {ok:true,check,costs:unitCosts(gross),gross};
}
export function testsPreview(){
 let n=0;
 const eq=(a,b)=>{if(a!==b)throw Error(a+' != '+b);n++};
 const r=(ingredient,quantityMilli,net,iva=2100)=>({ingredient,quantityMilli,net,iva,unit:'kg'});
 const rows=[r('Chocolate',100000,100000000),r('Chocolate',10000,1)];
 const t={net:100000001,iva:21000000,extras:100,total:121000101};
 eq(preview(rows,t).ok,true);
 eq(preview(rows,t).costs[0].cost,'11000.0001');
 eq(preview(rows,{...t,total:t.total-1}).costs.length,0);
 const tiny=[r('A',1000,2),r('B',1000,2),r('C',1000,2)];
 const p=preview(tiny,{net:6,iva:1,total:7});
 eq(p.gross.reduce((s,r)=>s+r.grossCents,0),7);
 eq(p.gross[0].grossCents,3);
 eq(p.gross[1].grossCents,2);
 const mixed=preview([r('Harina 000',1000,10000,1050),r('Harina 0000',1000,10000)],{net:20000,iva:3150,total:23150});
 eq(mixed.costs.length,2);
 eq(mixed.costs[0].cost,'110.5000');
 eq(mixed.costs[1].cost,'121.0000');
 return n;
}
if(typeof process!=='undefined' && process.argv[1]?.endsWith('preview-conciliado.mjs')) console.log(testsPreview()+' comprobaciones correctas');
