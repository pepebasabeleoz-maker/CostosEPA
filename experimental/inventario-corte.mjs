import {inventario} from './inventario.mjs';
// El saldo inicial incluye todos los movimientos hasta el cierre de fechaCorte.
export function inventarioAlCierre({materias,historial,movimientos=[],fechaCorte,fechaConsulta}){
 const fechaValida=f=>typeof f==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(f)&&Number.isFinite(Date.parse(f))&&new Date(f).toISOString().slice(0,10)===f;
 if(!fechaValida(fechaCorte)||!fechaValida(fechaConsulta)||fechaConsulta<fechaCorte) throw Error('Periodo inválido');
 function seleccionar(registros){
  if(!Array.isArray(registros)) throw Error('Historial incompleto');
  const claves=new Set();
  return registros.filter(r=>{
   if(r.estado!=='verificado') return false;
   if(!fechaValida(r.fecha)||!r.clave||claves.has(r.clave)) throw Error('Registro inválido o duplicado');
   claves.add(r.clave);
   return r.fecha>fechaCorte&&r.fecha<=fechaConsulta;
  });
 }
 return inventario({materias,historial:seleccionar(historial),movimientos:seleccionar(movimientos)});
}
