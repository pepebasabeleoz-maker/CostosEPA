// Costeo aislado por ingrediente y unidad base. Sin acceso a datos.
export function unitCosts(rows) {
  const groups = new Map();
  for (const r of rows) {
    if (!r.ingredient || !['kg','l','unidad'].includes(r.unit) ||
        !Number.isSafeInteger(r.quantityMilli) || r.quantityMilli <= 0 ||
        (r.unit === 'unidad' && r.quantityMilli % 1000 !== 0) ||
        !Number.isSafeInteger(r.grossCents) || r.grossCents < 0) throw Error('renglón inválido');
    const key = JSON.stringify([r.ingredient,r.unit]);
    const g = groups.get(key) || {ingredient:r.ingredient,unit:r.unit,q:0n,c:0n};
    g.q += BigInt(r.quantityMilli); g.c += BigInt(r.grossCents); groups.set(key,g);
  }
  return [...groups.values()].map(g => {
    // pesos por unidad, cuatro decimales; redondeo mitad hacia arriba
    const scaled = (g.c*100000n*2n+g.q)/(2n*g.q);
    return {ingredient:g.ingredient,unit:g.unit,cost:(scaled/10000n)+'.'+String(scaled%10000n).padStart(4,'0')};
  });
}
export function tests() {
 let n=0;
 const eq=(a,b)=>{if(a!==b)throw Error(a+' != '+b);n++};
 const row=(ingredient,unit,quantityMilli,grossCents)=>({ingredient,unit,quantityMilli,grossCents});
 eq(unitCosts([row('Chocolate','kg',100000,100000000),row('Chocolate','kg',10000,1)])[0].cost,'9090.9092');
 eq(unitCosts([row('Huevos','unidad',12000,240000)])[0].cost,'200.0000');
 eq(unitCosts([row('Crema','l',500,10000)])[0].cost,'200.0000');
 eq(unitCosts([row('Harina 000','kg',1000,100000),row('Harina 0000','kg',1000,120000)]).length,2);
 eq(unitCosts([row('A','kg',1000,0)])[0].cost,'0.0000');
 eq(unitCosts([row('A','kg',3000,100)])[0].cost,'0.3333');
 for(const r of [row('A','unidad',1500,100),row('A','kg',0,100),row('A','kg',1000,-1),row('A','caja',1000,100)]) {
 let rejected=false;try{unitCosts([r])}catch{rejected=true}eq(rejected,true);
 }
 return n;
}
if(typeof process!=='undefined' && process.argv[1]?.endsWith('costeo-bonificaciones.mjs')) console.log(tests()+' comprobaciones correctas');
