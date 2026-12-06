// Sesión de revisión aislada: no guarda ni aprueba facturas.
import {identidadFiscal,comprobarDuplicado} from './identidad-fiscal.mjs';
import {incorporarOCR,resumenBorrador,numeroAR} from './borrador-ocr.mjs';
export function iniciarRevision(factura,historial){
  const clave=identidadFiscal(factura);
  if(comprobarDuplicado(factura,historial)) throw Error('Factura duplicada');
  const fecha=factura.fecha;
  if(typeof fecha!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(fecha)||!Number.isFinite(Date.parse(fecha))||new Date(fecha).toISOString().slice(0,10)!==fecha) throw Error('Fecha inválida');
  const proveedor=factura.proveedor?.trim();
  if(!proveedor) throw Error('Proveedor obligatorio');
  return {clave,fecha,proveedor,lineas:[]};
}
export function agregarRevision(sesion,entrada){
  return {...sesion,lineas:incorporarOCR(sesion.lineas,{...entrada,fecha:sesion.fecha,proveedor:sesion.proveedor})};
}
export function verificarTotal(sesion,totalFactura){
  if(!sesion.lineas.length) throw Error('Sin renglones');
  const resumen=resumenBorrador(sesion.lineas);
  const declarado=numeroAR(totalFactura);
  if(declarado<=0||Math.abs(resumen.total-declarado)>0.020000001) throw Error('Total de factura inconsistente');
  return {...resumen,clave:sesion.clave,estado:'revisado_sin_aprobar'};
}
