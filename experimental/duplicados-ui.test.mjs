import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const source=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const start=source.indexOf('async function revisarDuplicados(');
const end=source.indexOf('\nasync function aprobarFactura',start);
assert.ok(start>=0&&end>start);
const revisarDuplicados=eval('('+source.slice(start,end).trim()+')');
await (async function(revisarDuplicados,assert){const items=[{materia_prima_id:1,costo_unitario:996.759},{materia_prima_id:2,costo_unitario:1047.341}];const row={id:101,fecha:"2026-10-19",proveedor:" DIAMÁNTE ",materia_prima_id:2,costo_unitario:999};function mock(rows,fail=false){return {from(){return {select(){return this},eq(){return this},order(){return this},range(a,b){return Promise.resolve(fail?{error:{message:"offline"}}:{data:rows.slice(a,b+1)})}}}}} const run=(rows,fail=false)=>revisarDuplicados(mock(rows,fail),"2026-10-19","Diamante",items);assert((await run([row])).bloquear,"same supplier/date/ingredient even with different price");assert(!(await run([{...row,proveedor:"Otro"}])).bloquear,"different supplier");assert(!(await run([{...row,materia_prima_id:3}])).bloquear,"different ingredient");assert((await run([...Array.from({length:100},(_,i)=>({...row,id:i,proveedor:"Otro"})),row])).bloquear,"second page");let blocked=false;try{await run([],true)}catch{blocked=true}assert(blocked,"fail closed");})(revisarDuplicados,assert.ok);
console.log('5 controles de duplicados superados (datos simulados)');
