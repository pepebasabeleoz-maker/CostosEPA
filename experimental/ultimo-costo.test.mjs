import test from 'node:test';
import assert from 'node:assert/strict';
import {ultimoCostoVerificado as ultimo} from './ultimo-costo.mjs';
const f=(clave,fecha,estado,lineas)=>({clave,fecha,estado,lineas});
const l=(id,total,cantidadBase)=>({id,total,cantidadBase});
test('fecha de compra, no orden de ingreso',()=>assert.equal(ultimo(1,[f('a','2026-10-20','verificado',[l(1,121,1)]),f('b','2026-10-19','verificado',[l(1,100,1)])]).costo,121));
test('ponderación y variedades separadas',()=>assert.equal(ultimo(1,[f('a','2026-10-20','verificado',[l(1,100,1),l(1,400,2),l(2,900,1)])]).costo,500/3));
test('borrador no altera costo',()=>assert.equal(ultimo(1,[f('a','2026-10-20','revisado_sin_aprobar',[l(1,100,1)])],99),99));
test('empate requiere revisión',()=>assert.throws(()=>ultimo(1,[f('a','2026-10-20','verificado',[l(1,100,1)]),f('b','2026-10-20','verificado',[l(1,200,1)])])));
test('duplicado bloqueado',()=>{const a=f('a','2026-10-20','verificado',[l(1,100,1)]);assert.throws(()=>ultimo(1,[a,a]));});

test('historial sin renglones bloqueado',()=>assert.throws(()=>ultimo(1,[f('a','2026-10-20','verificado',null)]),/Renglones históricos/));
test('desbordamiento de cantidad no genera costo falso',()=>assert.throws(()=>ultimo(1,[f('a','2026-10-20','verificado',[l(1,1,Number.MAX_VALUE),l(1,1,Number.MAX_VALUE)])]),/Acumulación histórica/));
