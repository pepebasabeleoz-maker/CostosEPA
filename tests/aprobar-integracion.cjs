// Ejecutar: node --test tests/aprobar-integracion.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const source=html.slice(html.indexOf('async function revisarDuplicados('),html.indexOf('// V8: consulta de solo lectura'));
const items=[{id:1,nombre:'Harina 000',nuevo:996.759,unidad_base:'kg',fechaFactura:'2026-10-19'},{id:2,nombre:'Harina 0000',nuevo:1047.341,unidad_base:'kg',fechaFactura:'2026-10-19'}];
async function run(rows=[],error=null,confirmar=true,fecha='2026-10-19'){
 const aviso={},boton={disabled:false},calls=[];
 const db={from(){return {select(){return this},eq(){return this},order(){return this},range(a,b){return Promise.resolve({data:rows.slice(a,b+1),error})}}},async rpc(name,args){calls.push({name,args});return {data:[],error:null}}};
 const ctx={db,pendientesFactura:items.map(x=>({...x})),document:{getElementById:id=>id==='facAviso'?aviso:{value:id==='facFecha'?fecha:'Diamante'},querySelectorAll:()=>[Object.assign(boton,{getAttribute:()=> 'aprobarFactura()'})]},confirm:()=>confirmar,crypto:{randomUUID:()=> 'simulado'},formatoDinero:String,dibujarPendientesFactura(){},cargarMateriasFactura(){},cargarHistorialV8(){}};
 vm.createContext(ctx);vm.runInContext(source,ctx);await ctx.aprobarFactura();assert.equal(boton.disabled,false);return {calls,aviso:aviso.textContent};
}
test('duplicado bloquea RPC',async()=>{const r=await run([{proveedor:'Diamante',materia_prima_id:2}]);assert.equal(r.calls.length,0);assert.match(r.aviso,/bloqueado/)});
test('error historial bloquea RPC',async()=>{assert.equal((await run([],new Error('offline'))).calls.length,0)});
test('sin coincidencias permite solo RPC simulado',async()=>{const r=await run();assert.equal(r.calls.length,1);assert.equal(r.calls[0].name,'epa_registrar_compras_v7');assert.deepEqual(Array.from(r.calls[0].args.p_items,x=>x.materia_prima_id),[1,2])});
test('cancelar impide RPC',async()=>{assert.equal((await run([],null,false)).calls.length,0)});
test('fecha modificada impide RPC',async()=>{assert.equal((await run([],null,true,'2026-10-20')).calls.length,0)});
test('duplicado en segunda pagina bloquea RPC',async()=>{const rows=Array.from({length:100},()=>({proveedor:'Otro',materia_prima_id:1}));rows.push({proveedor:'Diamante',materia_prima_id:1});assert.equal((await run(rows)).calls.length,0)});
