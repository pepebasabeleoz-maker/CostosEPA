// Identidad fiscal argentina: no consulta ni modifica la base de datos.
export function identidadFiscal({cuit,tipo,puntoVenta,numero}){
  const c=String(cuit??'').trim().replace(/-/g,'');
  if(!/^\d{11}$/.test(c)) throw Error('CUIT incompleto');
  const w=[5,4,3,2,7,6,5,4,3,2];
  const d=11-w.reduce((s,v,i)=>s+v*Number(c[i]),0)%11;
  if((d===11?0:d===10?9:d)!==Number(c[10])) throw Error('CUIT inválido');
  const t=String(tipo??'').trim().toUpperCase().replace(/\s+/g,' ');
  if(!['FACTURA A','FACTURA B','FACTURA C','FACTURA M'].includes(t)) throw Error('Tipo de factura no admitido');
  const normalizar=(v,max)=>{const s=String(v??'').trim();if(!new RegExp('^\\d{1,'+max+'}$').test(s)||Number(s)===0)throw Error('Numeración inválida');return s.padStart(max,'0');};
  return [c,t,normalizar(puntoVenta,5),normalizar(numero,8)].join('|');
}
export function comprobarDuplicado(factura,existentes){
  const clave=identidadFiscal(factura);
  if(!Array.isArray(existentes)) throw Error('Historial no disponible');
  return existentes.some(f=>identidadFiscal(f)===clave);
}
