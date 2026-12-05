// Prototipo aislado. Coincidencia conservadora por fecha, proveedor e ID; no prueba identidad fiscal.
async function revisarDuplicados(db,fecha,proveedor,items){
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLowerCase();
 if(!/^\d{4}-\d{2}-\d{2}$/.test(fecha)||!norm(proveedor)||!items.length||items.some(x=>x.materia_prima_id==null||!Number.isFinite(Number(x.costo_unitario))||Number(x.costo_unitario)<=0))throw Error('Datos incompletos');
 const ids=new Set(items.map(x=>String(x.materia_prima_id)));
 const coincidencias=[];
 for(let offset=0;offset<100000;offset+=100){
  const {data,error}=await db.from('epa_historial_compras').select('id,fecha,proveedor,materia_prima_id,costo_unitario').eq('fecha',fecha).order('id',{ascending:true}).range(offset,offset+99);
  if(error||!Array.isArray(data))throw Error('No se pudo verificar historial');
  for(const h of data)if(norm(h.proveedor)===norm(proveedor)&&ids.has(String(h.materia_prima_id)))coincidencias.push(h);
  if(data.length<100)return {bloquear:coincidencias.length>0,coincidencias};
 }
 throw Error('Historial demasiado extenso para verificar');
}
const mock=(rows,fail=false)=>({from:()=>({select:()=>({eq:()=>({order:()=>({range:async(a,b)=>fail?{error:{message:'offline'}}:{data:rows.slice(a,b+1)}})})})})});
(async()=>{const rows=Array.from({length:101},(_,i)=>({id:i,proveedor:i===100?' Diamante ':'Otro',materia_prima_id:'000',costo_unitario:999})); for(const [id,expected] of [['000',true],['0000',false]]){const r=await revisarDuplicados(mock(rows),'2026-10-19','diamante',[{materia_prima_id:id,costo_unitario:996.759}]);if(r.bloquear!==expected)throw Error('Fallo '+id);}let failed=false;try{await revisarDuplicados(mock([],true),'2026-10-19','diamante',[{materia_prima_id:'000',costo_unitario:1}]);}catch{failed=true;}if(!failed)throw Error('Error no bloqueante');console.log('3 pruebas OK');})().catch(e=>{console.error(e);process.exitCode=1;});
