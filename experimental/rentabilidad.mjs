import {ultimoCostoVerificado} from './ultimo-costo.mjs';
// Simulación sin persistencia. Cantidades expresadas en la unidad base del ingrediente.
export function rentabilidad({lineas,rendimiento,precioVenta,historial,costosActuales={}}){
 if(!Array.isArray(lineas)||!lineas.length||!Number.isInteger(rendimiento)||rendimiento<=0||!Number.isFinite(precioVenta)||precioVenta<=0) throw Error('Receta o precio inválido');
 let costoTotal=0;
 const detalle=lineas.map(({id,cantidadBase})=>{
  if(!id||!Number.isFinite(cantidadBase)||cantidadBase<=0) throw Error('Cantidad inválida');
  const elegido=ultimoCostoVerificado(id,historial,costosActuales[id]??null);
  const costo=typeof elegido==='number'?elegido:elegido?.costo;
  if(!Number.isFinite(costo)||costo<=0) throw Error('Falta costo verificado: '+id);
  const subtotal=costo*cantidadBase;
  if(!Number.isFinite(subtotal)) throw Error('Subtotal inválido');
  costoTotal+=subtotal;
  return {id,cantidadBase,costo,subtotal};
 });
 if(!Number.isFinite(costoTotal)) throw Error('Costo total inválido');
 const costoUnitario=costoTotal/rendimiento;
 const margenBruto=precioVenta-costoUnitario;
 return {detalle,costoTotal,costoUnitario,margenBruto,margenPorcentaje:margenBruto/precioVenta*100};
}
