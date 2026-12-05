// Núcleo experimental, sin DOM ni conexión a Supabase.
export function calcularRenglon({id,bultos,contenido,precio,descuento,iva,subtotal=null}) {
  const valores=[bultos,contenido,precio,descuento,iva];
  if(id==null || !valores.every(Number.isFinite) || bultos<=0 || contenido<=0 || precio<=0 || descuento<0 || descuento>=100 || ![0,2.5,5,10.5,21,27].includes(iva)) throw Error('Renglón inválido');
  const cantidadBase=bultos*contenido, neto=bultos*precio*(1-descuento/100), total=neto*(1+iva/100), costo=total/cantidadBase;
  if(![cantidadBase,neto,total,costo].every(x=>Number.isFinite(x)&&x>0)) throw Error('Importe fuera de rango');
  if(subtotal!==null && (!Number.isFinite(subtotal)||subtotal<=0||Math.abs(neto-subtotal)>0.020000001)) throw Error('Subtotal inconsistente');
  return {id,bultos,contenido,precio,descuento,iva,cantidadBase,neto,total,costo,subtotal};
}
// Cada línea tiene identidad propia; no reemplazar por materia prima.
export function agregarLinea(lineas,linea,clave) {
  if(typeof clave!=='string'||!clave.trim()||lineas.some(x=>x.clave===clave)) throw Error('Identidad de renglón repetida');
  return [...lineas,{...calcularRenglon(linea),clave}];
}
export function resumirCantidades(lineas) {
  const mapa=new Map();
  for(const l of lineas) mapa.set(l.id,(mapa.get(l.id)||0)+l.cantidadBase);
  return mapa;
}
