import assert from 'node:assert/strict';
import {test} from 'node:test';
import {rentabilidad} from './rentabilidad.mjs';

// Simulación integral: sin persistencia, importes ficticios, misma base IVA que ingredientes.
export function rentabilidadIntegral({receta, manoObra, energia, embalajeUnitario, merma, comision, gastosFijosLote}) {
  const valores=[manoObra,energia,embalajeUnitario,merma,comision,gastosFijosLote];
  if (!valores.every(v=>Number.isFinite(v)&&v>=0)||merma>=1||comision>=1) throw Error('Parámetros integrales inválidos');
  const base=rentabilidad(receta);
  const unidadesVendibles=receta.rendimiento*(1-merma);
  const costoProduccion=(base.costoTotal+manoObra+energia)/unidadesVendibles+embalajeUnitario;
  const costoIntegral=costoProduccion+gastosFijosLote/unidadesVendibles;
  const ingresoNeto=receta.precioVenta*(1-comision);
  const resultado=ingresoNeto-costoIntegral;
  if (![costoProduccion,costoIntegral,resultado].every(Number.isFinite)) throw Error('Resultado inválido');
  return {unidadesVendibles,costoIngredientes:base.costoUnitario,costoProduccion,costoIntegral,resultado,margenEstimado:resultado/receta.precioVenta*100};
}
const ejemplo={receta:{lineas:[{id:'demo',cantidadBase:2}],rendimiento:10,precioVenta:100,historial:[],costosActuales:{demo:100}},manoObra:100,energia:60,embalajeUnitario:5,merma:.1,comision:.05,gastosFijosLote:90};
test('merma, gastos y comisión se imputan una sola vez',()=>{
 const r=rentabilidadIntegral(ejemplo);
 assert.equal(r.unidadesVendibles,9);
 assert.equal(r.costoIngredientes,20);
 assert.equal(r.costoProduccion,45);
 assert.equal(r.costoIntegral,55);
 assert.equal(r.resultado,40);
 assert.equal(r.margenEstimado,40);
});
test('rechaza gastos ausentes y porcentajes inválidos',()=>{
 for(const cambio of [{energia:undefined},{merma:1},{comision:-.1},{manoObra:NaN}]) assert.throws(()=>rentabilidadIntegral({...ejemplo,...cambio}));
});
test('conserva pérdida en vez de truncarla',()=>{
 assert.ok(rentabilidadIntegral({...ejemplo,gastosFijosLote:900}).resultado<0);
});
