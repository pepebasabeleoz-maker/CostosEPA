// Proyección local, sin escrituras. Todas las cantidades en unidad base.
export function inventario({materias,historial,movimientos=[]}){
 if(![materias,historial,movimientos].every(Array.isArray)) throw Error('Datos incompletos');
 const stock=new Map(), claves=new Set(), ids=new Set();
 const valido=n=>Number.isFinite(n)&&n>=0;
 for(const {id,inicial,minimo} of materias){
  if(!id||stock.has(id)||!valido(inicial)||!valido(minimo)) throw Error('Materia inválida');
  stock.set(id,{id,existencia:inicial,minimo});
 }
 function aplicar(id,cantidad){
  const s=stock.get(id);
  if(!s||!Number.isFinite(cantidad)||cantidad===0) throw Error('Movimiento inválido');
  s.existencia+=cantidad;
  if(!Number.isFinite(s.existencia)) throw Error('Existencia inválida');
 }
 for(const f of historial){
  if(f.estado!=='verificado') continue;
  if(!f.clave||claves.has(f.clave)||!Array.isArray(f.lineas)||!f.lineas.length) throw Error('Factura inválida o duplicada');
  claves.add(f.clave);
  for(const l of f.lineas){
   if(!Number.isFinite(l.cantidadBase)||l.cantidadBase<=0) throw Error('Compra inválida');
   aplicar(l.id,l.cantidadBase);
  }
 }
 for(const m of movimientos){
  if(m.estado!=='verificado') continue;
  if(!m.clave||ids.has(m.clave)||!['consumo','ajuste'].includes(m.tipo)||!Number.isFinite(m.cantidadBase)||m.cantidadBase===0||(m.tipo==='consumo'&&m.cantidadBase<=0)) throw Error('Movimiento inválido o duplicado');
  ids.add(m.clave);
  aplicar(m.id,m.tipo==='consumo'?-m.cantidadBase:m.cantidadBase);
 }
 return [...stock.values()].map(s=>({...s,reponer:s.existencia<=s.minimo,negativo:s.existencia<0}));
}
