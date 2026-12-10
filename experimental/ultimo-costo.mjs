// Proyección pura: solo historial previamente verificado, nunca borradores.
// Para una misma factura se ponderan los renglones por cantidad base.
export function ultimoCostoVerificado(id,historial,costoActual=null){
  if(!Array.isArray(historial)) throw Error('Historial no disponible');
  const grupos=new Map();
  for(const f of historial){
    if(f.estado!=='verificado') continue;
    if(!Array.isArray(f.lineas)) throw Error('Renglones históricos no disponibles');
    const lineas=f.lineas.filter(l=>l.id===id);
    if(!lineas.length) continue;
    if(!f.clave || !/^\d{4}-\d{2}-\d{2}$/.test(f.fecha)||!Number.isFinite(Date.parse(f.fecha))||new Date(f.fecha).toISOString().slice(0,10)!==f.fecha) throw Error('Historial inválido');
    if(grupos.has(f.clave)) throw Error('Factura repetida en historial');
    let total=0,cantidad=0;
    for(const l of lineas){
      if(![l.total,l.cantidadBase].every(v=>Number.isFinite(v)&&v>0)) throw Error('Renglón histórico inválido');
      total+=l.total; cantidad+=l.cantidadBase;
    }
    if(!Number.isFinite(total)||!Number.isFinite(cantidad)) throw Error('Acumulación histórica inválida');
    const costo=total/cantidad;
    if(!Number.isFinite(costo)||costo<=0) throw Error('Costo inválido');
    grupos.set(f.clave,{fecha:f.fecha,costo,clave:f.clave});
  }
  const orden=[...grupos.values()].sort((a,b)=>b.fecha.localeCompare(a.fecha));
  if(!orden.length) return costoActual;
  if(orden[1]?.fecha===orden[0].fecha) throw Error('Compras de igual fecha: requiere revisión');
  return orden[0];
}
