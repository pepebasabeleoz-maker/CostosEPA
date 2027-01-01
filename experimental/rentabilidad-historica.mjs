import {rentabilidad} from './rentabilidad.mjs';

function fechaValida(f) {
 return typeof f==='string' && /^\d{4}-\d{2}-\d{2}$/.test(f) && Number.isFinite(Date.parse(f)) && new Date(f).toISOString().slice(0,10)===f;
}
// Precio de venta y receta deben corresponder al cierre consultado.
// No usar costos actuales como respaldo histórico.
export function rentabilidadAlCierre({fechaConsulta,historial,lineas,rendimiento,precioVenta}) {
 if(!fechaValida(fechaConsulta)||!Array.isArray(historial)) throw Error('Fecha o historial inválido');
 const claves=new Set();
 const elegibles=[];
 for(const f of historial) {
  if(f.estado!=='verificado') continue;
  if(!fechaValida(f.fecha)||!f.clave||!Array.isArray(f.lineas)) throw Error('Historial inválido');
  if(claves.has(f.clave)) throw Error('Factura repetida en historial');
  claves.add(f.clave);
  if(f.fecha<=fechaConsulta) elegibles.push(f);
 }
 return rentabilidad({lineas,rendimiento,precioVenta,historial:elegibles});
}
