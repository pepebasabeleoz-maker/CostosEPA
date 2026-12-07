import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inventarioAlCierre} from './inventario-corte.mjs';
import {rentabilidad} from './rentabilidad.mjs';
import {ultimoCostoVerificado} from './ultimo-costo.mjs';

const materias=[{id:'000',inicial:50,minimo:10},{id:'0000',inicial:8,minimo:5}];
const factura=(clave,fecha,estado,id,cantidadBase,total)=>({clave,fecha,estado,lineas:[{id,cantidadBase,total}]});
const historial=[
 factura('sim-1','2026-10-18','verificado','000',50,40000),
 factura('sim-2','2026-10-22','verificado','000',25,25000),
 factura('sim-3','2026-10-23','verificado','0000',10,12000),
 factura('sim-4','2026-10-24','pendiente','000',100,200000)
];
const movimientos=[{clave:'sim-m1',fecha:'2026-10-25',estado:'verificado',tipo:'consumo',id:'000',cantidadBase:10}];
const stock=(h=historial)=>inventarioAlCierre({materias,historial:h,movimientos,fechaCorte:'2026-10-19',fechaConsulta:'2026-10-31'});
const receta=(h=historial)=>rentabilidad({lineas:[{id:'000',cantidadBase:2},{id:'0000',cantidadBase:1}],rendimiento:10,precioVenta:800,historial:h});
test('compra verificada impacta costo, stock y margen coherentemente',()=>{
 assert.equal(ultimoCostoVerificado('000',historial).costo,1000);
 assert.equal(stock()[0].existencia,65);
 assert.equal(stock()[1].existencia,18);
 assert.equal(receta().costoUnitario,320);
 assert.equal(receta().margenPorcentaje,60);
});
test('borrador no modifica ninguna proyección',()=>{
 const verificados=historial.filter(f=>f.estado==='verificado');
 assert.deepEqual(stock(),stock(verificados));
 assert.deepEqual(receta(),receta(verificados));
});
test('compra histórica afecta costo si es la única pero no duplica stock inicial',()=>{
 const h=[historial[0]];
 assert.equal(ultimoCostoVerificado('000',h).costo,800);
 assert.equal(stock(h)[0].existencia,40);
});
test('duplicado bloquea inventario y rentabilidad',()=>{
 const h=[...historial,historial[1]];
 assert.throws(()=>stock(h));
 assert.throws(()=>receta(h));
});
test('orden de ingreso no cambia resultados',()=>{
 const h=[...historial].reverse();
 assert.deepEqual(stock(),stock(h));
 assert.deepEqual(receta(),receta(h));
});
