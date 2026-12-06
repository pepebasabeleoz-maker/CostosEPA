import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rentabilidad} from './rentabilidad.mjs';
const base={lineas:[{id:'000',cantidadBase:2},{id:'0000',cantidadBase:1}],rendimiento:2,precioVenta:500,historial:[],costosActuales:{'000':100,'0000':200}};
test('costo y margen por unidad',()=>{const r=rentabilidad(base);assert.equal(r.costoTotal,400);assert.equal(r.costoUnitario,200);assert.equal(r.margenPorcentaje,60)});
test('última compra verificada modifica costo',()=>{const r=rentabilidad({...base,historial:[{estado:'verificado',clave:'f1',fecha:'2026-01-01',lineas:[{id:'000',total:300,cantidadBase:2}]}]});assert.equal(r.costoTotal,500)});
test('borrador no modifica costo',()=>assert.equal(rentabilidad({...base,historial:[{estado:'pendiente'}]}).costoTotal,400));
test('falta costo bloquea cálculo',()=>assert.throws(()=>rentabilidad({...base,costosActuales:{}}),/Falta costo/));
test('rendimiento cero bloquea cálculo',()=>assert.throws(()=>rentabilidad({...base,rendimiento:0})));
